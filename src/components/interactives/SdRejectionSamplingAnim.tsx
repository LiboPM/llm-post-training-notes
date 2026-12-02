import { useState } from 'react'
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface DistRow {
  token: string
  q: number
  p: number
}

const SCENARIOS = {
  accept: {
    label: '场景 A：草稿较准（命中高接受率路径）',
    draftTok: 'return',
    u: 0.42,
    rows: [
      { token: 'return', q: 0.58, p: 0.64 },
      { token: 'yield', q: 0.18, p: 0.14 },
      { token: 'pass', q: 0.14, p: 0.12 },
      { token: 'raise', q: 0.10, p: 0.10 },
    ] as DistRow[],
  },
  reject: {
    label: '场景 B：草稿过自信（触发拒绝 + 残差重采样）',
    draftTok: 'pass',
    u: 0.61,
    rows: [
      { token: 'return', q: 0.16, p: 0.52 },
      { token: 'yield', q: 0.14, p: 0.24 },
      { token: 'pass', q: 0.56, p: 0.14 },
      { token: 'raise', q: 0.14, p: 0.10 },
    ] as DistRow[],
  },
}

export function SdRejectionSamplingAnim() {
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'reject' | 'accept'>('reject')

  const sc = SCENARIOS[mode]
  const chosen = sc.rows.find((r) => r.token === sc.draftTok) ?? sc.rows[0]
  const ratio = Math.min(1, chosen.p / chosen.q)
  const isAccepted = sc.u < ratio

  const rawResidual = sc.rows.map((r) => ({ ...r, res: Math.max(0, r.p - r.q) }))
  const resSum = rawResidual.reduce((s, r) => s + r.res, 0) || 1
  const residuals = rawResidual.map((r) => ({ ...r, normRes: r.res / resSum }))

  return (
    <AnimationStage
      title="投机采样无损拒绝采样与残差重采样过程"
      subtitle="对比草稿分布 q(x) 与目标分布 p(x)：为何按 min(1, p/q) 接受并在拒绝时从 norm(max(0, p-q)) 重采样，输出分布严格等于 p(x)"
      stepLabels={[
        '1. 草稿分布采样 x̂ ~ q',
        '2. 目标模型并行给出 p(x)',
        '3. 投币 u < min(1, p/q) 判别',
        '4. 接受继续 / 残差重采样纠偏',
      ]}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          {(['reject', 'accept'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
                mode === m ? 'bg-indigo-600 text-white dark:bg-indigo-500' : 'text-slate-600 dark:text-slate-300',
              )}
            >
              {m === 'reject' ? '拒绝重采样演示' : '直接接受演示'}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{sc.label}</span>
          <span className="rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
            草稿提议 token: {sc.draftTok}
          </span>
        </div>

        {/* Distribution bars */}
        <div className="space-y-2.5">
          {residuals.map((row) => {
            const isDraft = row.token === sc.draftTok
            return (
              <div
                key={row.token}
                className={cn(
                  'rounded-xl border p-3 transition-all',
                  isDraft
                    ? 'border-sky-400 bg-sky-50/70 dark:border-sky-500/50 dark:bg-sky-950/30'
                    : 'border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/70',
                )}
              >
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                      {row.token}
                    </code>
                    {isDraft && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        草稿采样选中
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px]">
                    <span className="text-sky-700 dark:text-sky-300">q={row.q.toFixed(2)}</span>
                    {step >= 1 && <span className="text-indigo-700 dark:text-indigo-300">p={row.p.toFixed(2)}</span>}
                    {step >= 3 && !isAccepted && (
                      <span className="font-bold text-amber-700 dark:text-amber-300">
                        p_res={row.normRes.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-10 text-[10px] font-mono text-slate-500">q(x)</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${row.q * 100}%` }} />
                    </div>
                  </div>
                  {step >= 1 && (
                    <div className="flex items-center gap-2">
                      <span className="w-10 text-[10px] font-mono text-slate-500">p(x)</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${row.p * 100}%` }} />
                      </div>
                    </div>
                  )}
                  {step >= 3 && !isAccepted && (
                    <div className="flex items-center gap-2">
                      <span className="w-10 text-[10px] font-mono text-amber-700 dark:text-amber-300">残差</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${row.normRes * 100}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Decision Box */}
        <div
          className={cn(
            'rounded-xl border p-3.5 text-xs leading-relaxed',
            step < 2
              ? 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
              : isAccepted
                ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-amber-300 bg-amber-50/80 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200',
          )}
        >
          {step === 0 && (
            <>
              第 1 步：草稿头给出概率分布 q(x)，随机采样提出候选 token <strong>{sc.draftTok}</strong>（概率 q = {chosen.q.toFixed(2)}）。
            </>
          )}
          {step === 1 && (
            <>
              第 2 步：目标大模型对整串草稿执行 <strong>1 次并行前向</strong>，一次性得到真实目标分布 p(x)。在 <strong>{sc.draftTok}</strong> 处，p/q = {chosen.p.toFixed(2)} / {chosen.q.toFixed(2)} = {(chosen.p / chosen.q).toFixed(2)}。
            </>
          )}
          {step === 2 && (
            <div className="flex items-start gap-2">
              {isAccepted ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <div>
                第 3 步：接受阈值 <code className="font-mono font-bold">min(1, p/q) = {ratio.toFixed(2)}</code>，均匀随机数{' '}
                <code className="font-mono font-bold">u = {sc.u.toFixed(2)}</code>。
                {isAccepted
                  ? ` 因为 u < ${ratio.toFixed(2)}，直接接受 ${sc.draftTok}，继续检验下一个草稿位置！`
                  : ` 因为 u ≥ ${ratio.toFixed(2)}，草稿在 ${sc.draftTok} 处过于自信（q=0.56 > p=0.14），拒绝它并丢弃其后的草稿！`}
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="flex items-start gap-2">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <div>
                {isAccepted ? (
                  <>
                    <strong>无损证明直觉</strong>：当 <code className="font-mono">p(x) ≥ q(x)</code> 时，草稿选中的概率 q(x) 被 100% 保留，缺少的 <code className="font-mono">p(x)-q(x)</code> 恰好由其他位置被拒绝后的残差分布补足，最终边缘输出分布严格等于 <code className="font-mono">p(x)</code>！
                  </>
                ) : (
                  <>
                    <strong>残差重采样纠偏</strong>：把所有 <code className="font-mono">p(x) &lt; q(x)</code> 的 token（如 pass）的残差归零，把概率质量集中补给被草稿低估的 token（return 占 0.78、yield 占 0.22）。这样 return 最终总命中概率 = q(return) + (1-β)·p_res(return) = 0.16 + 0.36 = <strong>0.52 = p(return)</strong>，一分不差！
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AnimationStage>
  )
}
