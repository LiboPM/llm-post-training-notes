import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const PROMPT_TOKENS = ['把', '空调', '温度', '调到']
const GEN_TOKENS = ['2', '2', '度', '<|im_end|>']

export function KvCacheAnim() {
  const [step, setStep] = useState(1)

  const decodedCount = step // 0 = prefill only, 1..4 = decode tokens
  const totalTokens = PROMPT_TOKENS.length + decodedCount
  const activeTokens = [...PROMPT_TOKENS, ...GEN_TOKENS.slice(0, decodedCount)]

  // Compute real Qwen3-8B KV cache math for visualization:
  // 2 (K+V) * 36 layers * 8 kv_heads * 128 head_dim * 2 bytes (bf16) = 147,456 bytes/token (~144 KB/token)
  const kbPerTok = (2 * 36 * 8 * 128 * 2) / 1024

  return (
    <AnimationStage
      title="推理 Prefill vs Decode 与 KV Cache 逐拍增长动图"
      subtitle="Prefill 阶段一次性并行填满 Prompt 历史 KV；Decode 阶段每步只算 1 个新 Token 的 Q，却必须从 HBM 读回全部历史 K/V"
      stepLabels={['0. Prefill 并行预填充', '1. Decode Step 1 ("2")', '2. Decode Step 2 ("2")', '3. Decode Step 3 ("度")', '4. Decode Step 4 (<|im_end|> 停止)']}
      step={step}
      onStepChange={setStep}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {step === 0 ? 'Prefill 阶段 · Compute-Bound (算力受限)' : `Decode 阶段 第 ${step} 步 · Memory-BW Bound (访存受限)`}
            </span>
            <span className="font-mono text-sky-600 dark:text-sky-400">
              当前 KV 长度: {totalTokens} tokens
            </span>
          </div>

          {/* KV Cache Columns */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono text-slate-500">HBM 中的 K/V Cache 槽位（按时间步追加）</div>
            <div className="grid grid-cols-8 gap-1.5">
              {[...PROMPT_TOKENS, ...GEN_TOKENS].map((tok, idx) => {
                const isPrompt = idx < PROMPT_TOKENS.length
                const filled = idx < totalTokens
                const isNew = (step === 0 && isPrompt) || idx === totalTokens - 1
                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex flex-col items-center justify-between rounded-xl border p-2 font-mono text-xs transition-all duration-300',
                      !filled
                        ? 'border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600'
                        : isNew
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-800 ring-2 ring-emerald-500/30 dark:text-emerald-200'
                          : isPrompt
                            ? 'border-sky-400/60 bg-sky-500/15 text-sky-800 dark:text-sky-200'
                            : 'border-indigo-400/60 bg-indigo-500/15 text-indigo-800 dark:text-indigo-200',
                    )}
                  >
                    <span className="font-bold">{filled ? tok : '?'}</span>
                    <div className="mt-1.5 flex flex-col gap-0.5 w-full text-[9px] text-center">
                      <span className={cn('rounded px-1', filled ? 'bg-sky-500/25' : 'bg-slate-200/50 dark:bg-slate-800')}>
                        {filled ? `K${idx}` : '—'}
                      </span>
                      <span className={cn('rounded px-1', filled ? 'bg-indigo-500/25' : 'bg-slate-200/50 dark:bg-slate-800')}>
                        {filled ? `V${idx}` : '—'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-lg bg-slate-100/90 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
            {step === 0
              ? 'Prefill：4 个 Prompt Token 构成矩阵乘法（GEMM），充分喂饱 Tensor Core / Ascend Cube，算出全部 K₀..K₃, V₀..V₃ 写入 HBM。'
              : `Decode Step ${step}：只计算 1 个新 Query 向量 q_${totalTokens - 1}，但必须把前 ${totalTokens} 个 K/V 向量从 HBM 搬进片上 SRAM 算注意力，算术强度极低，速度几乎完全取决于 HBM 带宽！`}
          </div>
        </div>

        {/* Memory Readout */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75 text-xs">
          <div className="space-y-2.5">
            <div className="font-bold text-slate-900 dark:text-slate-100">
              KV Cache 精确显存账本 (以 Qwen3-8B GQA=8 为例)
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] dark:border-slate-800 dark:bg-slate-900">
              2 × L(36) × n_kv(8) × d_head(128) × 2B(BF16)
              <div className="mt-1 font-bold text-sky-600 dark:text-sky-400">
                = {kbPerTok.toFixed(0)} KB / token （≈ 0.141 MB/tok）
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">当前演示序列 ({totalTokens} tokens):</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {(totalTokens * kbPerTok).toFixed(0)} KB
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">若长对话 S = 32,768 tokens (单并发):</span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {((32768 * kbPerTok) / 1024 / 1024).toFixed(2)} GB
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">若并发 Batch = 32, S = 8,192:</span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                {((32 * 8192 * kbPerTok) / 1024 / 1024).toFixed(2)} GB
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 text-[11px] text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-200">
            已生成序列：<span className="font-mono font-bold">{activeTokens.join(' ')}</span>
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
