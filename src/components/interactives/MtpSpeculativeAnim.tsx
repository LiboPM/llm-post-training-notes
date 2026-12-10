import { useMemo, useState } from 'react'
import { Check, Sparkles, X } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import {
  CORRECTION_TOKENS,
  MTP_PRESETS,
  SAMPLE_DRAFT_SEQUENCE,
  expectedSpeedup,
  expectedTokens,
  survivalProbs,
} from '@/lib/mtpMath'
import { cn } from '@/lib/utils'

export function MtpSpeculativeAnim() {
  const [step, setStep] = useState(2)
  const [alpha, setAlpha] = useState(0.88)
  const [gamma, setGamma] = useState(4)
  const [draftCost, setDraftCost] = useState(0.05)

  const slots = useMemo(() => {
    const active = SAMPLE_DRAFT_SEQUENCE.slice(0, gamma)
    // Deterministic illustrative accept count aligned with E[accepted draft tokens] = E[tokens] - 1
    const expectedDraftAccepted = expectedTokens(alpha, gamma) - 1
    const acceptedCount = Math.min(gamma, Math.max(0, Math.round(expectedDraftAccepted)))

    return active.map((item, idx) => {
      if (idx < acceptedCount) {
        return { ...item, status: 'accepted' as const, correction: null }
      }
      if (idx === acceptedCount) {
        return { ...item, status: 'rejected' as const, correction: CORRECTION_TOKENS[idx] ?? ' ...' }
      }
      return { ...item, status: 'discarded' as const, correction: null }
    })
  }, [alpha, gamma])

  const allAccepted = slots.every((s) => s.status === 'accepted')
  const acceptedPrefixCount = slots.filter((s) => s.status === 'accepted').length
  const netEmittedInDemo = acceptedPrefixCount + 1

  const expTokens = expectedTokens(alpha, gamma)
  const expSpeedup = expectedSpeedup(alpha, gamma, draftCost)
  const survivals = survivalProbs(alpha, gamma)

  const applyPreset = (presetId: string) => {
    const p = MTP_PRESETS.find((item) => item.id === presetId)
    if (!p) return
    setAlpha(p.alpha)
    setGamma(p.gamma)
    setDraftCost(p.draftCost)
  }

  return (
    <AnimationStage
      title="MTP 内置草稿头：起草、并行验证与加速比模拟器"
      subtitle="拖动接受率 α、草稿步数 γ 与草稿相对开销 c，观察最长前缀接受过程与理论期望加速比。"
      stepLabels={[
        '1. MTP 模块串行起草 γ 个草稿',
        '2. 主模型 1 次前向并行验货',
        '3. 接受最长正确前缀并纠偏',
        '4. 期望产出与加速比核算',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        {/* Preset Buttons */}
        <div className="flex flex-wrap gap-1.5">
          {MTP_PRESETS.map((preset) => {
            const isSelected =
              Math.abs(alpha - preset.alpha) < 0.005 &&
              gamma === preset.gamma &&
              Math.abs(draftCost - preset.draftCost) < 0.005
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                  isSelected
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>

        {/* Interactive Sliders */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/90 bg-white/95 p-3.5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/75">
          <label className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-medium text-slate-700 dark:text-slate-200">
              <span>单步接受率 α</span>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                {(alpha * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.99}
              step={0.01}
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer"
            />
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              草稿分布越贴近主模型，α 越高
            </div>
          </label>

          <label className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-medium text-slate-700 dark:text-slate-200">
              <span>草稿步数 γ</span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {gamma} 个
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              value={gamma}
              onChange={(e) => setGamma(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              每轮最多净推进 γ + 1 = {gamma + 1} 个 Token
            </div>
          </label>

          <label className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-medium text-slate-700 dark:text-slate-200">
              <span>单步草稿开销 c</span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {(draftCost * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0.02}
              max={0.25}
              step={0.01}
              value={draftCost}
              onChange={(e) => setDraftCost(Number(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              1 步 MTP 耗时 / 1 步主模型验货耗时
            </div>
          </label>
        </div>

        {/* Draft Verification Cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {slots.map((slot) => {
            const verified = step >= 1
            const decided = step >= 2
            return (
              <div
                key={slot.pos}
                className={cn(
                  'rounded-xl border p-2.5 text-xs transition-all duration-300',
                  !decided
                    ? 'border-sky-300/70 bg-white/95 dark:border-sky-500/30 dark:bg-slate-950/75'
                    : slot.status === 'accepted'
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : slot.status === 'rejected'
                        ? 'border-rose-500 bg-rose-500/15'
                        : 'border-slate-300 bg-slate-100/80 opacity-65 dark:border-slate-700 dark:bg-slate-900/60',
                )}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                  <span className="font-bold text-slate-500 dark:text-slate-400">
                    t+{slot.pos}
                  </span>
                  {decided && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold',
                        slot.status === 'accepted' &&
                          'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
                        slot.status === 'rejected' &&
                          'bg-rose-500/20 text-rose-700 dark:text-rose-300',
                        slot.status === 'discarded' &&
                          'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
                      )}
                    >
                      {slot.status === 'accepted' && (
                        <>
                          <Check className="h-2.5 w-2.5" /> 接受
                        </>
                      )}
                      {slot.status === 'rejected' && (
                        <>
                          <X className="h-2.5 w-2.5" /> 拒绝
                        </>
                      )}
                      {slot.status === 'discarded' && '作废'}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 truncate rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 font-mono text-[11px] font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  {slot.token}
                </div>

                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  <span>存活率 α^{slot.pos}</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {(survivals[slot.pos - 1] * 100).toFixed(0)}%
                  </span>
                </div>

                {verified && !decided && (
                  <div className="mt-1.5 rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                    主模型并行打分中
                  </div>
                )}

                {decided && slot.status === 'rejected' && slot.correction && (
                  <div className="mt-1.5 rounded border border-amber-400/60 bg-amber-500/15 px-1.5 py-1 text-[10px] text-amber-900 dark:text-amber-200">
                    主模型纠偏：<code className="font-mono font-bold">{slot.correction}</code>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {step >= 2 && allAccepted && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              本轮 {gamma} 个草稿全部命中，主模型并行验货顺带白送第 {gamma + 1} 个 Bonus Token，单轮净推进 {netEmittedInDemo} 个无损 Token。
            </span>
          </div>
        )}

        {/* Metrics Summary */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              期望单轮产出 E[#tokens]
            </div>
            <div className="mt-1 font-mono text-lg font-extrabold text-sky-600 dark:text-sky-400">
              {expTokens.toFixed(2)} <span className="text-xs font-normal text-slate-500">tok/轮</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              公式：(1 - α^(γ+1)) / (1 - α)
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              单轮相对耗时 (1 + γ·c)
            </div>
            <div className="mt-1 font-mono text-lg font-extrabold text-amber-600 dark:text-amber-400">
              {(1 + gamma * draftCost).toFixed(2)}×
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              1 次主模型并行验货 + {gamma} 次轻量 MTP 起草
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              理论期望加速比 Speedup
            </div>
            <div
              className={cn(
                'mt-1 font-mono text-lg font-extrabold',
                expSpeedup >= 1.0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400',
              )}
            >
              {expSpeedup.toFixed(2)}×
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {expSpeedup >= 1.0 ? '正收益（访存受限低并发区）' : '负收益：草稿开销超过命中收益'}
            </div>
          </div>
        </div>

        {/* Step Narrative */}
        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
          {step === 0 &&
            `MTP 模块复用主模型刚算出的隐状态，以极小代价（每步仅相当于主模型约 ${(draftCost * 100).toFixed(0)}% 的耗时）连续起草 ${gamma} 个候选 Token。`}
          {step === 1 &&
            `主模型把这 ${gamma} 个草稿 Token 拼到当前序列末尾，仅做 1 次并行前向计算，就像 Prefill 一样同时给出全部 ${gamma + 1} 个位置的真实目标分布 p(x)。`}
          {step === 2 &&
            (allAccepted
              ? `当前演示按期望命中长度展示：${gamma} 个草稿全部通过验货，主模型再顺手吐出第 ${gamma + 1} 个 Bonus Token，单轮推进 ${netEmittedInDemo} 个词，输出分布与直接跑主模型完全一致。`
              : `当前演示接受了前 ${acceptedPrefixCount} 个草稿，在第 ${acceptedPrefixCount + 1} 个位置发生分歧并由主模型立刻纠偏，后续草稿直接作废；本轮净推进 ${netEmittedInDemo} 个词，严格保证无损。`)}
          {step === 3 &&
            `在 α = ${(alpha * 100).toFixed(0)}%、γ = ${gamma}、c = ${(draftCost * 100).toFixed(0)}% 下，平均每轮产出 ${expTokens.toFixed(2)} 个 Token，扣除草稿开销后理论加速比约为 ${expSpeedup.toFixed(2)}×。注意：随着 k 增大，存活率 α^k 指数衰减，盲目拉大 γ 反而会被草稿耗时拖慢。`}
        </div>
      </div>
    </AnimationStage>
  )
}
