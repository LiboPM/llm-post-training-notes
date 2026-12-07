import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const TOKENS = ['打开', '副驾', '座椅', '加热']

// Causal attention weights matrix (row = query token, col = attended key <= row)
const CAUSAL_WEIGHTS: number[][] = [
  [1.0, 0, 0, 0],
  [0.24, 0.76, 0, 0],
  [0.12, 0.56, 0.32, 0],
  [0.28, 0.14, 0.42, 0.16],
]

const BPE_STEPS = [
  {
    label: 'UTF-8 字符/字节切分',
    tokens: ['打', '开', '副', '驾', '空', '调', '2', '4', '度'],
    note: '初始状态按最小粒度拆分为 9 个基础单元；此时模型需要预测更多步，序列长。',
  },
  {
    label: '统计最高频相邻对',
    tokens: ['打', '开', '副', '驾', '空+调', '2', '4', '度'],
    note: '语料统计发现 ("空", "调") 频次最高，准备执行 BPE Merge #1。',
  },
  {
    label: '合并高频词根',
    tokens: ['打开', '副驾', '空调', '2', '4', '度'],
    note: '经过多轮合并后，"打开"、"副驾"、"空调" 成为单个 Token ID，压缩上下文长度。',
  },
  {
    label: '特殊控制 Token 注入',
    tokens: ['<|im_start|>', 'user\\n', '打开', '副驾', '空调', '24', '度', '<|im_end|>'],
    note: '在词表末尾注册特殊控制符（如 Qwen 的 151644/151645），不被 BPE 拆碎。',
  },
]

export function AttentionFlowAnim({ initialMode = 'attention' }: { initialMode?: 'attention' | 'bpe' }) {
  const [mode, setMode] = useState<'attention' | 'bpe'>(initialMode)
  const [step, setStep] = useState(initialMode === 'bpe' ? 0 : 2)
  const [focusQuery, setFocusQuery] = useState(3)

  const stepLabels =
    mode === 'attention'
      ? ['Embedding + Q/K/V', '因果掩码点积', 'Softmax 注意力流', '加权汇聚输出']
      : BPE_STEPS.map((s) => s.label)

  const weights = CAUSAL_WEIGHTS[focusQuery]

  return (
    <AnimationStage
      title={mode === 'attention' ? '自注意力权重流动 (Causal Self-Attention)' : 'BPE 分词合并演进'}
      subtitle={
        mode === 'attention'
          ? '点击下方任意 Query Token，观察其如何通过因果掩码读取上文 Key/Value'
          : '从单字/字节逐步合并出高频词根与完整词表'
      }
      stepLabels={stepLabels}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('attention')
              setStep(2)
            }}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              mode === 'attention'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            Attention 流动
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('bpe')
              setStep(0)
            }}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              mode === 'bpe'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            BPE 合并
          </button>
        </div>
      }
    >
      {mode === 'attention' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* SVG Flow Diagram */}
            <div className="lg:col-span-8 rounded-xl border border-slate-200/80 bg-white/90 p-3 dark:border-slate-800 dark:bg-slate-950/70">
              <svg viewBox="0 0 600 250" className="w-full h-auto">
                {/* Top row: Keys/Values */}
                {TOKENS.map((tok, j) => {
                  const x = 90 + j * 140
                  const active = j <= focusQuery
                  const w = weights[j]
                  return (
                    <g key={`k-${j}`}>
                      <rect
                        x={x - 44}
                        y={18}
                        width={88}
                        height={44}
                        rx={10}
                        className={cn(
                          'transition-all duration-300',
                          active
                            ? 'fill-sky-500/15 stroke-sky-500'
                            : 'fill-slate-200/40 stroke-slate-400/40 dark:fill-slate-800/40 dark:stroke-slate-700',
                        )}
                        strokeWidth={active ? 2 : 1}
                      />
                      <text
                        x={x}
                        y={38}
                        textAnchor="middle"
                        className="fill-slate-800 text-[13px] font-semibold dark:fill-slate-100"
                      >
                        {tok}
                      </text>
                      <text
                        x={x}
                        y={54}
                        textAnchor="middle"
                        className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                      >
                        {step === 0 ? `K${j + 1}, V${j + 1}` : active ? `α=${w.toFixed(2)}` : 'Masked (-∞)'}
                      </text>
                    </g>
                  )
                })}

                {/* Connecting Attention Bezier Flows */}
                {TOKENS.map((_, j) => {
                  const kx = 90 + j * 140
                  const qx = 90 + focusQuery * 140
                  const w = weights[j]
                  const visible = j <= focusQuery && step >= 1
                  if (!visible) return null
                  const strokeWidth = step >= 2 ? Math.max(1.5, w * 11) : 2
                  const opacity = step >= 2 ? Math.max(0.25, w + 0.2) : 0.45
                  return (
                    <g key={`edge-${j}`}>
                      <path
                        d={`M ${kx} 62 C ${kx} 128, ${qx} 122, ${qx} 182`}
                        fill="none"
                        stroke={step >= 3 ? '#10b981' : '#38bdf8'}
                        strokeWidth={strokeWidth}
                        strokeOpacity={opacity}
                        strokeDasharray={step === 1 ? '5 4' : undefined}
                        className="transition-all duration-500"
                      />
                      {step >= 2 && (
                        <circle
                          cx={(kx + qx) / 2}
                          cy={122}
                          r={13}
                          className="fill-white stroke-sky-500 dark:fill-slate-900"
                          strokeWidth={1.5}
                        />
                      )}
                      {step >= 2 && (
                        <text
                          x={(kx + qx) / 2}
                          y={126}
                          textAnchor="middle"
                          className="fill-sky-600 font-mono text-[10px] font-bold dark:fill-sky-300"
                        >
                          {Math.round(w * 100)}%
                        </text>
                      )}
                    </g>
                  )
                })}

                {/* Bottom row: Queries (clickable) */}
                {TOKENS.map((tok, i) => {
                  const x = 90 + i * 140
                  const isFocus = i === focusQuery
                  return (
                    <g
                      key={`q-${i}`}
                      onClick={() => setFocusQuery(i)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x - 44}
                        y={184}
                        width={88}
                        height={48}
                        rx={10}
                        className={cn(
                          'transition-all duration-300',
                          isFocus
                            ? step >= 3
                              ? 'fill-emerald-500/20 stroke-emerald-500'
                              : 'fill-indigo-500/20 stroke-indigo-500'
                            : 'fill-slate-100 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700',
                        )}
                        strokeWidth={isFocus ? 2.5 : 1}
                      />
                      <text
                        x={x}
                        y={205}
                        textAnchor="middle"
                        className="fill-slate-900 text-[13px] font-semibold dark:fill-slate-100"
                      >
                        Q: {tok}
                      </text>
                      <text
                        x={x}
                        y={222}
                        textAnchor="middle"
                        className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
                      >
                        {isFocus ? (step >= 3 ? 'Output O' + (i + 1) : '当前聚焦') : '点击切换'}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>

            {/* Causal Matrix + Explanation */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  下三角因果掩码矩阵 (Causal Mask)
                </div>
                <div className="grid grid-cols-5 gap-1 text-center font-mono text-[11px]">
                  <div />
                  {TOKENS.map((t, idx) => (
                    <div key={idx} className="truncate py-1 text-slate-500 dark:text-slate-400">
                      {t}
                    </div>
                  ))}
                  {CAUSAL_WEIGHTS.map((row, rIdx) => (
                    <div key={`row-${rIdx}`} className="contents">
                      <button
                        type="button"
                        onClick={() => setFocusQuery(rIdx)}
                        className={cn(
                          'truncate rounded px-1 py-1 text-left cursor-pointer',
                          rIdx === focusQuery
                            ? 'bg-sky-500/20 font-bold text-sky-700 dark:text-sky-300'
                            : 'text-slate-600 dark:text-slate-400',
                        )}
                      >
                        {TOKENS[rIdx]}
                      </button>
                      {row.map((val, cIdx) => {
                        const masked = cIdx > rIdx
                        return (
                          <div
                            key={`${rIdx}-${cIdx}`}
                            className={cn(
                              'rounded py-1 transition',
                              masked
                                ? 'bg-slate-100 text-slate-400 dark:bg-slate-900 dark:text-slate-600'
                                : rIdx === focusQuery
                                  ? 'bg-sky-500 text-white font-semibold'
                                  : 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
                            )}
                            style={
                              !masked && rIdx === focusQuery
                                ? { opacity: Math.max(0.35, val + 0.25) }
                                : undefined
                            }
                          >
                            {masked ? '-∞' : val.toFixed(2)}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-slate-100/90 p-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {step === 0 && '每个 Token 经过 Embedding 后，分别乘以 W_Q、W_K、W_V 生成查询、键、值向量。'}
                {step === 1 && '计算当前 Query 与历史 Key 的点积，并把未来位置（上三角）强制设为 -∞ 防止偷看答案。'}
                {step === 2 && `Softmax 后，"加热" 的注意力集中在 "座椅"(42%) 与 "打开"(28%)，精准绑定动作与部位。`}
                {step === 3 && '用注意力权重对 V 向量加权求和，输出融入上下文语义的新表示 O_t，用于预测下一 Token。'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-950/70">
            {BPE_STEPS[step].tokens.map((tok, i) => {
              const isSpecial = tok.startsWith('<|')
              const isMerged = tok.includes('+') || (step >= 2 && tok.length >= 2 && !isSpecial)
              return (
                <div
                  key={i}
                  className={cn(
                    'flex flex-col items-center rounded-xl border px-3 py-2 font-mono text-sm transition-all duration-300',
                    isSpecial
                      ? 'border-violet-400/60 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : isMerged
                        ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200',
                  )}
                >
                  <span className="font-semibold">{tok}</span>
                  <span className="mt-0.5 text-[10px] opacity-65">#{151000 + i * 17}</span>
                </div>
              )
            })}
          </div>
          <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-sm text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
            {BPE_STEPS[step].note}
          </div>
        </div>
      )}
    </AnimationStage>
  )
}
