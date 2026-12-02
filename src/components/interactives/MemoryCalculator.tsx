import { useMemo, useState } from 'react'
import { Calculator, Cpu, HardDrive, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ModelPreset {
  id: string
  name: string
  paramsB: number
  activeParamsB: number
  layers: number
  hiddenSize: number
  heads: number
  kvHeads: number
  headDim: number
  note?: string
}

const MODEL_PRESETS: ModelPreset[] = [
  { id: 'qwen3-0.6b', name: 'Qwen3-0.6B', paramsB: 0.6, activeParamsB: 0.6, layers: 28, hiddenSize: 1024, heads: 16, kvHeads: 8, headDim: 128 },
  { id: 'qwen2.5-7b', name: 'Qwen2.5-7B', paramsB: 7.6, activeParamsB: 7.6, layers: 28, hiddenSize: 3584, heads: 28, kvHeads: 4, headDim: 128 },
  { id: 'qwen3-8b', name: 'Qwen3-8B', paramsB: 8.2, activeParamsB: 8.2, layers: 36, hiddenSize: 4096, heads: 32, kvHeads: 8, headDim: 128 },
  { id: 'qwen2.5-vl-7b', name: 'Qwen2.5-VL-7B (含ViT)', paramsB: 8.3, activeParamsB: 8.3, layers: 28, hiddenSize: 3584, heads: 28, kvHeads: 4, headDim: 128, note: '含约 0.7B 视觉编码器，长图输入会显著增加 ViT 激活显存' },
  { id: 'qwen3-32b', name: 'Qwen3-32B', paramsB: 32.8, activeParamsB: 32.8, layers: 64, hiddenSize: 5120, heads: 64, kvHeads: 8, headDim: 128 },
  { id: 'qwen3-235b-moe', name: 'Qwen3-235B-A22B (MoE)', paramsB: 235, activeParamsB: 22, layers: 94, hiddenSize: 4096, heads: 64, kvHeads: 4, headDim: 128, note: 'MoE 模型全量参数需按 235B 切分，但激活按 ~22B + 路由负载估算' },
]

interface HardwarePreset {
  id: string
  name: string
  hbmGb: number
  vendor: 'NVIDIA' | 'Ascend'
}

const HARDWARE_PRESETS: HardwarePreset[] = [
  { id: '910b-64', name: 'Ascend 910B (64G)', hbmGb: 64, vendor: 'Ascend' },
  { id: '910c-128', name: 'Ascend 910C (128G 参考)', hbmGb: 128, vendor: 'Ascend' },
  { id: 'a100-80', name: 'A100 / H100 (80G)', hbmGb: 80, vendor: 'NVIDIA' },
  { id: 'h20-96', name: 'NVIDIA H20 (96G)', hbmGb: 96, vendor: 'NVIDIA' },
  { id: 'h200-141', name: 'NVIDIA H200 (141G)', hbmGb: 141, vendor: 'NVIDIA' },
]

export function MemoryCalculator() {
  const [modelId, setModelId] = useState('qwen3-8b')
  const [hwId, setHwId] = useState('910b-64')
  const [mode, setMode] = useState<'full-sft' | 'lora-sft' | 'qlora' | 'grpo-rl'>('full-sft')
  const [zero, setZero] = useState<'none' | 'zero1' | 'zero2' | 'zero3'>('zero3')
  const [dp, setDp] = useState(8)
  const [tp, setTp] = useState(1)
  const [pp, setPp] = useState(1)
  const [ckpt, setCkpt] = useState<'none' | 'selective' | 'full'>('full')
  const [seqLen, setSeqLen] = useState(4096)
  const [microBatch, setMicroBatch] = useState(1)

  const model = MODEL_PRESETS.find((m) => m.id === modelId) ?? MODEL_PRESETS[2]
  const hw = HARDWARE_PRESETS.find((h) => h.id === hwId) ?? HARDWARE_PRESETS[0]

  const breakdown = useMemo(() => {
    const P = model.paramsB * 1e9 // params
    const toGB = (bytes: number) => bytes / 1024 ** 3
    const modelParallel = tp * pp

    // Static trainable ratio
    const isLora = mode === 'lora-sft' || mode === 'qlora'
    const trainableRatio = isLora ? 0.02 : 1.0 // ~2% LoRA adapters across all linear layers

    // Bytes per param for base weights
    const baseWeightBytesPerParam = mode === 'qlora' ? 0.55 : 2 // NF4 + scale ~0.55B, BF16 = 2B
    const gradBytesPerParam = 2 * trainableRatio
    const optBytesPerParam = 12 * trainableRatio // AdamW fp32 master + m + v

    const weightTotalBytes = P * baseWeightBytesPerParam
    const gradTotalBytes = P * gradBytesPerParam
    const optTotalBytes = P * optBytesPerParam

    const perCardWeights =
      zero === 'zero3'
        ? weightTotalBytes / (dp * modelParallel)
        : weightTotalBytes / modelParallel

    const perCardGrads =
      zero === 'zero2' || zero === 'zero3'
        ? gradTotalBytes / (dp * modelParallel)
        : gradTotalBytes / modelParallel

    const perCardOpt =
      zero !== 'none'
        ? optTotalBytes / (dp * modelParallel)
        : optTotalBytes / modelParallel

    // Activation memory approximation (Korthikanti et al. Megatron selective/full ckpt formula simplified)
    // Full ckpt stores only layer boundary hidden state: ~ 2 * B * S * H * L bytes (+ temporary 1-layer workspace)
    // Selective ckpt removes attention softmax/dropout, keeps linear activations: ~ 10-16 * B * S * H * L / TP
    // None keeps full ~ 34 * B * S * H * L / TP (with FlashAttention removing S^2 term!)
    const b = microBatch
    const s = seqLen
    const h = model.hiddenSize
    const l = model.layers / pp
    const ckptFactor = ckpt === 'full' ? 2.8 : ckpt === 'selective' ? 12 : 30
    // Add a 1-layer recompute peak workspace when checkpointing
    const oneLayerTemp = 34 * b * s * h * (1 / tp)
    const activationBytes = (ckptFactor * b * s * h * l) / tp + (ckpt === 'full' ? oneLayerTemp : 0)

    // RL Extra overhead (GRPO co-locate ref model weights or vLLM KV Cache / workspace)
    let rlExtraBytes = 0
    if (mode === 'grpo-rl') {
      // Reference model (BF16, sharded across FSDP/DP*TP*PP) + KV cache buffer during rollout (say 4 seqs * seqLen)
      const refShardBytes = zero === 'zero3' ? (P * 2) / (dp * modelParallel) : (P * 2) / modelParallel
      const kvPerTokBytes = 2 * model.layers * model.kvHeads * model.headDim * 2
      const rolloutKvBytes = (4 * seqLen * kvPerTokBytes) / tp
      rlExtraBytes = refShardBytes + rolloutKvBytes
    }

    // Framework + HCCL/NCCL comm buffer (~ 1.5 - 3.0 GB)
    const runtimeOverheadGb = mode === 'grpo-rl' ? 3.5 : 2.0

    const weightsGb = toGB(perCardWeights)
    const gradsGb = toGB(perCardGrads)
    const optGb = toGB(perCardOpt)
    const actGb = toGB(activationBytes)
    const rlGb = toGB(rlExtraBytes)
    const totalGb = weightsGb + gradsGb + optGb + actGb + rlGb + runtimeOverheadGb

    return {
      weightsGb,
      gradsGb,
      optGb,
      actGb,
      rlGb,
      runtimeOverheadGb,
      totalGb,
      totalCards: dp * tp * pp,
      pct: (totalGb / hw.hbmGb) * 100,
    }
  }, [model, hw, mode, zero, dp, tp, pp, ckpt, seqLen, microBatch])

  const segments = [
    { label: '模型权重 (Weights)', val: breakdown.weightsGb, color: 'bg-sky-500' },
    { label: '梯度 (Gradients)', val: breakdown.gradsGb, color: 'bg-emerald-500' },
    { label: '优化器状态 (AdamW)', val: breakdown.optGb, color: 'bg-violet-500' },
    { label: '激活值 (Activations)', val: breakdown.actGb, color: 'bg-amber-500' },
    { label: 'RL Ref + KV缓冲', val: breakdown.rlGb, color: 'bg-rose-500' },
    { label: '框架与通信缓冲', val: breakdown.runtimeOverheadGb, color: 'bg-slate-400' },
  ].filter((s) => s.val > 0.01)

  const isOom = breakdown.totalGb > hw.hbmGb
  const isTight = !isOom && breakdown.pct > 85

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1220]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              大模型 SFT / RL 显存与 HBM 交互式计算器
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              实时估算 Weights / Grads / AdamW / Activations / RL 缓冲区（支持昇腾 910B/910C 与 NVIDIA 卡型）
            </div>
          </div>
        </div>
        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
          总卡数 = DP({dp}) × TP({tp}) × PP({pp}) ={' '}
          <span className="font-bold text-slate-900 dark:text-white">{breakdown.totalCards} 卡</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">目标模型</span>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {MODEL_PRESETS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.paramsB}B)
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">硬件卡型</span>
              <select
                value={hwId}
                onChange={(e) => setHwId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {HARDWARE_PRESETS.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">训练范式</span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(
                [
                  ['full-sft', '全参 SFT'],
                  ['lora-sft', 'LoRA SFT'],
                  ['qlora', 'QLoRA 4-bit'],
                  ['grpo-rl', 'GRPO RL'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={cn(
                    'rounded-lg border py-1.5 font-medium cursor-pointer transition',
                    mode === id
                      ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">ZeRO / FSDP 分片级别</span>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['none', '无 (DDP)'],
                  ['zero1', 'ZeRO-1'],
                  ['zero2', 'ZeRO-2'],
                  ['zero3', 'ZeRO-3 / FSDP'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setZero(id)}
                  className={cn(
                    'rounded-lg border py-1.5 font-medium cursor-pointer transition',
                    zero === id
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Parallelism */}
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">DP 度: {dp}</span>
              <select
                value={dp}
                onChange={(e) => setDp(Number(e.target.value))}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {[1, 2, 4, 8, 16, 32, 64].map((v) => (
                  <option key={v} value={v}>
                    DP = {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">TP 度: {tp}</span>
              <select
                value={tp}
                onChange={(e) => setTp(Number(e.target.value))}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {[1, 2, 4, 8].map((v) => (
                  <option key={v} value={v}>
                    TP = {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">PP 度: {pp}</span>
              <select
                value={pp}
                onChange={(e) => setPp(Number(e.target.value))}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {[1, 2, 4, 8].map((v) => (
                  <option key={v} value={v}>
                    PP = {v}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">序列长度: {seqLen}</span>
              <select
                value={seqLen}
                onChange={(e) => setSeqLen(Number(e.target.value))}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {[1024, 2048, 4096, 8192, 16384, 32768].map((v) => (
                  <option key={v} value={v}>
                    {v} tok
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Micro Batch: {microBatch}</span>
              <select
                value={microBatch}
                onChange={(e) => setMicroBatch(Number(e.target.value))}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {[1, 2, 4, 8].map((v) => (
                  <option key={v} value={v}>
                    mbs = {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-slate-700 dark:text-slate-300">激活重计算 (Activation Checkpointing)</span>
              <select
                value={ckpt}
                onChange={(e) => setCkpt(e.target.value as 'none' | 'selective' | 'full')}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="full">Full (全重计算，极省显存)</option>
                <option value="selective">Selective (仅重算 Attention)</option>
                <option value="none">关闭 (高速但显存高)</option>
              </select>
            </label>
          </div>
        </div>

        {/* Visual Output */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-4 rounded-xl border border-sky-200/70 bg-gradient-to-br from-sky-50/80 to-indigo-50/60 p-4 dark:border-slate-800 dark:from-slate-950/75 dark:to-slate-950/75 dark:bg-slate-950/75">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <HardDrive className="h-4 w-4 text-sky-500" />
                <span>单卡预估显存峰值</span>
              </div>
              <div
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold',
                  isOom
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : isTight
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                )}
              >
                {isOom ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                {breakdown.totalGb.toFixed(1)} GB / {hw.hbmGb} GB ({breakdown.pct.toFixed(0)}%)
              </div>
            </div>

            {/* Stacked Progress Bar */}
            <div className="mt-3 relative h-9 w-full overflow-hidden rounded-xl bg-slate-200 shadow-inner ring-1 ring-slate-300/70 dark:bg-slate-800 dark:ring-slate-700">
              <div className="flex h-full w-full">
                {segments.map((seg) => {
                  const widthPct = Math.min(100, (seg.val / hw.hbmGb) * 100)
                  return (
                    <div
                      key={seg.label}
                      title={`${seg.label}: ${seg.val.toFixed(2)} GB`}
                      style={{ width: `${widthPct}%` }}
                      className={cn('h-full transition-all duration-300 border-r border-white/20', seg.color)}
                    />
                  )
                })}
              </div>
            </div>

            {/* Breakdown Table */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-sm', seg.color)} />
                    <span className="text-slate-700 dark:text-slate-300">{seg.label}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {seg.val.toFixed(2)} GB
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white/90 p-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <Cpu className="h-3.5 w-3.5 text-indigo-500" />
              估算说明与实战建议
            </div>
            {model.note && <p className="text-amber-700 dark:text-amber-300">• {model.note}</p>}
            <p>
              • {isOom
                ? '单卡显存已超出硬件上限！建议：开启 ZeRO-3/FSDP、启用 Full Activation Checkpointing、增大 DP/TP 或切换 LoRA/QLoRA。'
                : isTight
                  ? '单卡负载较高（>85%），实际运行可能因碎片或 PyTorch/torch_npu CachingAllocator 波动触发 OOM，建议预留 15% 安全余量。'
                  : '显存余量健康！可适当提升 micro_batch_size 或取消部分重计算以换取更高吞吐（TGS）。'}
            </p>
            <p className="opacity-85">
              • 注：激活值与框架缓冲为工程近似公式（未计入极端长词表交叉熵峰值 logits = B·S·151936 拆分优化差异）；昇腾 CANN 与 CUDA 显存碎片行为略有差异，以实测为准。
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
