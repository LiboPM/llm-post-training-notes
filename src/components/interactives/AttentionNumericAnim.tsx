import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { ATT_K, ATT_Q, ATT_TOKENS, ATT_V, attention, type Mat } from '@/data/chapters/ch1-examples'
import { cn } from '@/lib/utils'

const STEP_LABELS = ['Q / K / V', '打分 Q·K', '除以 √d', '因果掩码', 'Softmax 权重', '加权求和']
const SQRT_D = Math.sqrt(ATT_Q[0].length)

function fmt(v: number, digits = 3) {
  if (v === -Infinity) return '-∞'
  return Number.isInteger(v) ? String(v) : v.toFixed(digits)
}

function vec(v: number[], digits = 3) {
  return `[${v.map((x) => fmt(x, digits)).join(', ')}]`
}

export function AttentionNumericAnim() {
  const [step, setStep] = useState(4)
  const [row, setRow] = useState(2)
  const [causal, setCausal] = useState(true)
  const res = attention(ATT_Q, ATT_K, ATT_V, causal)
  const q = ATT_Q[row]

  const matrix: Mat | null =
    step === 1 ? res.scores : step === 2 ? res.scaled : step === 3 ? res.masked : step >= 4 ? res.weights : null

  const explain = (() => {
    switch (step) {
      case 0:
        return `每个词的向量 x 分别乘以 W_Q、W_K、W_V，得到问题卡 Q、名牌 K、笔记 V。这里直接给出乘好的结果，d_k = 2。`
      case 1:
        return ATT_K.map(
          (k, j) => `q(${ATT_TOKENS[row]})·k(${ATT_TOKENS[j]}) = ${q[0]}×${k[0]} + ${q[1]}×${k[1]} = ${res.scores[row][j]}`,
        ).join('\n')
      case 2:
        return `每个分数除以 √2 ≈ 1.414：\n${vec(res.scores[row])} → ${vec(res.scaled[row])}\n不缩放的话，维度越大分数越大，Softmax 会“一边倒”。`
      case 3:
        return causal
          ? `把右上角（看未来）的分数改成 -∞：\n${vec(res.masked[row])}\n「${ATT_TOKENS[row]}」只能看见它自己和左边的词。`
          : `掩码已关闭：每个词都能看到全部词，包括后面的“未来”。语言模型训练时必须打开掩码。`
      case 4: {
        const exps = res.masked[row].map((s) => (s === -Infinity ? 0 : Math.exp(s)))
        const sum = exps.reduce((a, b) => a + b, 0)
        return `先取 e^x：${vec(exps)}（e^-∞ = 0）\n总和 ≈ ${sum.toFixed(3)}，每项除以总和：\n权重 = ${vec(res.weights[row])}，加起来等于 1`
      }
      default:
        return `${res.weights[row]
          .map((w, j) => `${w.toFixed(3)} × ${vec(ATT_V[j], 0)}`)
          .join('\n+ ')}\n= ${vec(res.output[row])}`
    }
  })()

  return (
    <AnimationStage
      title="注意力手算逐步演示"
      subtitle="句子：小猫 喝 牛奶（d_k = 2）"
      stepLabels={STEP_LABELS}
      step={step}
      onStepChange={setStep}
      intervalMs={2600}
      controlsExtra={
        <button
          type="button"
          role="switch"
          aria-checked={causal}
          onClick={() => setCausal((c) => !c)}
          className={cn(
            'rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer',
            causal
              ? 'border-indigo-400 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
          )}
        >
          因果掩码：{causal ? '开' : '关'}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
          <span>当前查看哪个词（Query）：</span>
          {ATT_TOKENS.map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => setRow(i)}
              className={cn(
                'rounded-lg border px-3 py-1 text-sm font-semibold transition cursor-pointer',
                row === i
                  ? 'border-sky-500 bg-sky-500/15 text-sky-800 dark:text-sky-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white/90 p-3.5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-950/70">
            {step === 0 || step === 5 ? (
              <table className="w-full min-w-[320px] text-center font-mono text-xs">
                <thead>
                  <tr className="text-slate-500 dark:text-slate-400">
                    <th className="py-1 text-left font-medium">词</th>
                    <th className="py-1 font-medium">Q</th>
                    <th className="py-1 font-medium">K</th>
                    <th className="py-1 font-medium">V</th>
                    {step === 5 && <th className="py-1 font-medium">输出</th>}
                  </tr>
                </thead>
                <tbody>
                  {ATT_TOKENS.map((t, i) => (
                    <tr
                      key={t}
                      className={cn(
                        'border-t border-slate-100 dark:border-slate-800',
                        i === row ? 'bg-sky-500/10 font-bold text-sky-800 dark:text-sky-200' : 'text-slate-700 dark:text-slate-300',
                      )}
                    >
                      <td className="py-1.5 text-left font-sans">{t}</td>
                      <td className="py-1.5">{vec(ATT_Q[i], 0)}</td>
                      <td className="py-1.5">{vec(ATT_K[i], 0)}</td>
                      <td className="py-1.5">{vec(ATT_V[i], 0)}</td>
                      {step === 5 && <td className="py-1.5 text-emerald-700 dark:text-emerald-300">{vec(res.output[i])}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              matrix && (
                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {step === 1 && '打分表 QKᵀ（行 = 提问的词，列 = 被问的词）'}
                    {step === 2 && `缩放后 QKᵀ / √d（√d ≈ ${SQRT_D.toFixed(3)}）`}
                    {step === 3 && (causal ? '加上因果掩码 M（未来位置为 -∞）' : '未加掩码（每个词都能看到未来）')}
                    {step === 4 && '注意力权重热力图（每行之和 = 1）'}
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-center font-mono text-xs">
                    <div />
                    {ATT_TOKENS.map((t) => (
                      <div key={t} className="py-1 font-sans text-slate-500 dark:text-slate-400">
                        {t}
                      </div>
                    ))}
                    {matrix.map((r, i) => (
                      <div key={i} className="contents">
                        <button
                          type="button"
                          onClick={() => setRow(i)}
                          className={cn(
                            'rounded px-1 py-2 text-left font-sans cursor-pointer',
                            i === row ? 'bg-sky-500/20 font-bold text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-400',
                          )}
                        >
                          {ATT_TOKENS[i]}
                        </button>
                        {r.map((v, j) => {
                          const masked = v === -Infinity || (step === 4 && causal && j > i)
                          return (
                            <div
                              key={j}
                              className={cn(
                                'rounded py-2 transition-all duration-300',
                                masked
                                  ? 'bg-slate-100 text-slate-400 dark:bg-slate-900 dark:text-slate-600'
                                  : step === 4
                                    ? 'text-slate-900 dark:text-white'
                                    : i === row
                                      ? 'bg-sky-500/20 font-semibold text-sky-800 dark:text-sky-200'
                                      : 'bg-slate-50 text-slate-700 dark:bg-slate-900/60 dark:text-slate-300',
                                i === row && 'ring-2 ring-sky-400/70',
                              )}
                              style={
                                step === 4 && !masked
                                  ? { backgroundColor: `rgba(99, 102, 241, ${0.08 + v * 0.75})`, color: v > 0.5 ? 'white' : undefined }
                                  : undefined
                              }
                            >
                              {fmt(v)}
                            </div>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-3.5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              第 {step + 1} 步 · 「{ATT_TOKENS[row]}」这一行怎么算
            </div>
            <pre className="overflow-x-auto rounded-lg bg-slate-100/90 p-2.5 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {explain}
            </pre>
            {step >= 4 && (
              <div className="space-y-1">
                {ATT_TOKENS.map((t, j) => (
                  <div key={t} className="flex items-center gap-2 text-xs">
                    <span className="w-8 shrink-0 text-slate-600 dark:text-slate-400">{t}</span>
                    <div className="h-2.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-2.5 rounded-full bg-indigo-500 transition-all duration-500"
                        style={{ width: `${res.weights[row][j] * 100}%` }}
                      />
                    </div>
                    <span className="w-12 text-right font-mono text-slate-700 dark:text-slate-300">
                      {(res.weights[row][j] * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
