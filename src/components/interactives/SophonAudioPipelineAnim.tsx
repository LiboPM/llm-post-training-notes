import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, AudioWaveform, Cpu, Layers, Sliders } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { computeAudioPipelineShapes } from '@/lib/sophonMath'
import { cn } from '@/lib/utils'

const DURATION_PRESETS = [
  { label: '2s 短指令', sec: 2 },
  { label: '5s 日常对话', sec: 5 },
  { label: '10s 标准例', sec: 10 },
  { label: '30s 单窗上限', sec: 30 },
]

export function SophonAudioPipelineAnim() {
  const [step, setStep] = useState(5)
  const [durationSec, setDurationSec] = useState(10)
  const [backbone, setBackbone] = useState<'qwen4' | 'qwen38'>('qwen4')
  const [melBins, setMelBins] = useState<128 | 80>(128)
  const [oddPolicy, setOddPolicy] = useState<'pad' | 'floor'>('pad')

  const llmHiddenDim = backbone === 'qwen4' ? 2048 : 5120
  const shapes = useMemo(
    () =>
      computeAudioPipelineShapes({
        durationSec,
        melBins,
        llmHiddenDim,
        oddFramePolicy: oddPolicy,
      }),
    [durationSec, melBins, llmHiddenDim, oddPolicy],
  )

  const stages = [
    {
      idx: 0,
      badge: '步骤 1',
      title: '16 kHz 一维波形',
      shape: `[${shapes.numSamples.toLocaleString()}]`,
      rate: '16,000 点/秒',
      desc: `每秒采样 16,000 个振幅点，覆盖 8 kHz 以下人声主频段；若开启处理器补零对齐（step=2560），将右补零至 ${shapes.alignedSamples.toLocaleString()} 点。`,
      accent: 'border-sky-300 bg-sky-50/80 dark:border-sky-500/40 dark:bg-sky-500/10',
      tagColor: 'text-sky-700 dark:text-sky-300',
    },
    {
      idx: 1,
      badge: '步骤 2',
      title: 'Fbank 声谱图',
      shape: `[${shapes.melFramesIdeal}（补零 ${shapes.melFramesAligned}）× ${shapes.melBins}]`,
      rate: '100 帧/秒 (10ms/帧)',
      desc: `25ms 窗、10ms 帧移做 FFT，经 ${shapes.melBins} 组 Mel 滤波器取对数能量（Sophon/Qwen3-ASR 实测 128 维）；按 token 边界补零后为 ${shapes.melFramesAligned} 帧。`,
      accent: 'border-indigo-300 bg-indigo-50/80 dark:border-indigo-500/40 dark:bg-indigo-500/10',
      tagColor: 'text-indigo-700 dark:text-indigo-300',
    },
    {
      idx: 2,
      badge: '步骤 3',
      title: 'Qwen3-ASR 编码器（冻结）',
      shape: `[${shapes.encoderFramesIdeal}–${shapes.encoderFramesActualAligned} × ${shapes.encoderDim}]`,
      rate: '12.5 理想 / 13 实测帧/秒',
      desc: `3 层卷积 + 24 层 Transformer（d_model=1024）在 ln_post 后直接输出 1024 维（代码未用 output_dim=2048）；按 100 帧分块卷积实测输出 ${shapes.encoderFramesActual}–${shapes.encoderFramesActualAligned} 帧。`,
      accent: 'border-violet-300 bg-violet-50/80 dark:border-violet-500/40 dark:bg-violet-500/10',
      tagColor: 'text-violet-700 dark:text-violet-300',
    },
    {
      idx: 3,
      badge: '步骤 4',
      title: '相邻 2 帧拼接 (Stack=2)',
      shape: `[${shapes.stackedFrames} × ${shapes.stackedDim}]`,
      rate: '6.25 理想 / 6.5 实测 tok/s',
      desc:
        oddPolicy === 'pad'
          ? `把相邻 2 帧 1024 维首尾拼成 2048 维；理想口径补零得 ${shapes.stackedFramesPad} 帧（截断 ${shapes.stackedFramesFloor} 帧），Ultravox 默认取前 ${shapes.tokensUltravoxDefault} 个 token，audio_full_length=true 时取 ${shapes.tokensFullLength} 个。`
          : `把相邻 2 帧 1024 维首尾拼成 2048 维；理想口径截断得 ${shapes.stackedFramesFloor} 帧（补零 ${shapes.stackedFramesPad} 帧），Ultravox 默认取前 ${shapes.tokensUltravoxDefault} 个 token。`,
      accent: 'border-amber-300 bg-amber-50/80 dark:border-amber-500/40 dark:bg-amber-500/10',
      tagColor: 'text-amber-700 dark:text-amber-300',
    },
    {
      idx: 4,
      badge: '步骤 5',
      title: 'SwiGLU 投影器（唯一可训）',
      shape: `[${shapes.stackedFrames} × ${shapes.llmHiddenDim}]`,
      rate: `${shapes.stackedDim} → 16384 → 8192 → ${shapes.llmHiddenDim}`,
      desc:
        backbone === 'qwen4'
          ? 'RMSNorm(2048) → Linear(2048→16384) 切半 SwiGLU 得 8192 → RMSNorm → Linear(8192→2048)，映射到 Qwen4 嵌入空间（约 50.3M 参数）。'
          : 'RMSNorm(2048) → Linear(2048→16384) 切半 SwiGLU 得 8192 → RMSNorm → Linear(8192→5120)，映射到原版 Qwen3.8 嵌入空间（约 75.5M 参数）。',
      accent: 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-500/40 dark:bg-emerald-500/10',
      tagColor: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      idx: 5,
      badge: '步骤 6',
      title: '替换 <|audio|> 并喂入 LLM',
      shape: `替换 ${shapes.stackedFrames} 个占位符 → inputs_embeds`,
      rate: `全长模式 ${shapes.tokensFullLength} Token`,
      desc: `把提示词里展开的音频占位向量原地替换为投影器输出，连同文本嵌入送入 ${backbone === 'qwen4' ? 'Qwen4-35B-A3B' : 'Qwen3.8-27B'} 第 0 层。`,
      accent: 'border-rose-300 bg-rose-50/80 dark:border-rose-500/40 dark:bg-rose-500/10',
      tagColor: 'text-rose-700 dark:text-rose-300',
    },
  ]

  const compressionRatio = Math.round(shapes.numSamples / Math.max(1, shapes.stackedFrames))

  return (
    <AnimationStage
      title="音频维度全链路交互图：从 16 kHz 波形到 Qwen4 输入向量"
      subtitle="拖动音频时长或切换主干模型，实时对照理想口径与代码实测口径下每一步的张量形状。"
      stepLabels={[
        '1. 16 kHz 波形采样',
        '2. Fbank 声谱图提取',
        '3. 编码器输出 1024 维',
        '4. 相邻 2 帧拼接成 2048 维',
        '5. SwiGLU 投影对齐 LLM',
        '6. 替换占位符送入 LLM',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        {/* Controls Bar */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/90 bg-white/95 p-3.5 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/75">
          {/* Duration slider */}
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <AudioWaveform className="h-3.5 w-3.5 text-sky-500" />
                音频时长
              </span>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                {durationSec.toFixed(1)} 秒
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              step={0.5}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {DURATION_PRESETS.map((p) => (
                <button
                  key={p.sec}
                  type="button"
                  onClick={() => setDurationSec(p.sec)}
                  className={cn(
                    'rounded-md border px-2 py-0.5 text-[11px] font-medium transition cursor-pointer',
                    Math.abs(durationSec - p.sec) < 0.01
                      ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Backbone */}
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <Cpu className="h-3.5 w-3.5 text-emerald-500" />
              目标 LLM 主干
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setBackbone('qwen4')}
                className={cn(
                  'flex-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer',
                  backbone === 'qwen4'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                Qwen4 (2048)
              </button>
              <button
                type="button"
                onClick={() => setBackbone('qwen38')}
                className={cn(
                  'flex-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer',
                  backbone === 'qwen38'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                Qwen3.8 (5120)
              </button>
            </div>
            <div className="flex gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => setMelBins(128)}
                className={cn(
                  'flex-1 rounded-md border px-2 py-0.5 text-[10px] font-medium cursor-pointer',
                  melBins === 128
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
                )}
              >
                128 维 Mel
              </button>
              <button
                type="button"
                onClick={() => setMelBins(80)}
                className={cn(
                  'flex-1 rounded-md border px-2 py-0.5 text-[10px] font-medium cursor-pointer',
                  melBins === 80
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
                )}
              >
                80 维 Mel
              </button>
            </div>
          </div>

          {/* Odd Frame Policy & Summary */}
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <Sliders className="h-3.5 w-3.5 text-amber-500" />
              奇数帧拼帧策略
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setOddPolicy('pad')}
                className={cn(
                  'flex-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer',
                  oddPolicy === 'pad'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                补零 (ceil)
              </button>
              <button
                type="button"
                onClick={() => setOddPolicy('floor')}
                className={cn(
                  'flex-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer',
                  oddPolicy === 'floor'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                截断 (floor)
              </button>
            </div>
            <div className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-mono text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              总时间压缩比 ≈ {compressionRatio.toLocaleString()} : 1
            </div>
          </div>
        </div>

        {/* Visual Pipeline Cards */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {stages.map((st, i) => {
            const active = i === step
            const passed = i <= step
            return (
              <button
                key={st.idx}
                type="button"
                onClick={() => setStep(i)}
                className={cn(
                  'relative flex flex-col justify-between rounded-xl border p-3 text-left transition cursor-pointer',
                  active
                    ? cn(st.accent, 'ring-2 ring-sky-500/60 shadow-sm')
                    : passed
                      ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70'
                      : 'border-slate-200/70 bg-slate-50/70 opacity-65 dark:border-slate-800/60 dark:bg-slate-950/50',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('text-[11px] font-bold', st.tagColor)}>{st.badge}</span>
                    <span className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-950/80 dark:text-slate-300">
                      {st.rate}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                    {st.title}
                  </div>
                  <div className="mt-1.5 rounded-lg bg-slate-900/95 px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-300 dark:bg-black/80 break-words">
                    {st.shape}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {st.desc}
                  </p>
                </div>
                {i < stages.length - 1 && (
                  <div className="mt-2 flex items-center justify-end text-[10px] text-slate-400">
                    <span className="hidden lg:inline-flex items-center gap-0.5">
                      下一站 <ArrowRight className="h-3 w-3" />
                    </span>
                    <span className="inline-flex lg:hidden items-center gap-0.5">
                      下一站 <ArrowDown className="h-3 w-3" />
                    </span>
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Compact Time-axis Comparison Bar */}
        <div className="rounded-xl border border-slate-200/90 bg-white/90 p-3 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <Layers className="h-3.5 w-3.5 text-sky-500" />
              为什么必须层层下采样？（以当前 {durationSec.toFixed(1)} 秒为例）
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {shapes.numSamples.toLocaleString()} 点 → {shapes.melFramesIdeal}（补零 {shapes.melFramesAligned}）帧 →{' '}
              {shapes.encoderFramesIdeal}–{shapes.encoderFramesActualAligned} 帧 →{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {shapes.stackedFrames} Token（全长 {shapes.tokensFullLength}）
              </strong>
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {[
              { label: '原始波形', count: shapes.numSamples, pct: 100, color: 'bg-sky-500' },
              { label: 'Fbank 帧（补零后）', count: shapes.melFramesAligned, pct: 62, color: 'bg-indigo-500' },
              { label: '编码器帧（1024 维）', count: shapes.encoderFramesActualAligned, pct: 28, color: 'bg-violet-500' },
              { label: '最终音频 Token（2048 维）', count: shapes.stackedFrames, pct: 14, color: 'bg-emerald-500' },
            ].map((bar) => (
              <div key={bar.label} className="flex items-center gap-2 text-[11px]">
                <span className="w-36 shrink-0 text-slate-600 dark:text-slate-300">{bar.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className={cn('h-full rounded-full transition-all', bar.color)} style={{ width: `${bar.pct}%` }} />
                </div>
                <span className="w-20 shrink-0 text-right font-mono font-semibold text-slate-700 dark:text-slate-200">
                  {bar.count.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
