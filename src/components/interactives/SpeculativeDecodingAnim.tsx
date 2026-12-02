import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface DraftSlot {
  pos: number
  draftToken: string
  pDraft: number
  pTarget: number
  accepted: boolean
  resampled?: string
}

const DRAFT_SLOTS: DraftSlot[] = [
  { pos: 1, draftToken: '<tool_call>', pDraft: 0.94, pTarget: 0.96, accepted: true },
  { pos: 2, draftToken: '{"name":', pDraft: 0.91, pTarget: 0.93, accepted: true },
  { pos: 3, draftToken: '"set_climate"', pDraft: 0.88, pTarget: 0.85, accepted: true },
  { pos: 4, draftToken: '"temp":24', pDraft: 0.72, pTarget: 0.14, accepted: false, resampled: '"temperature_c":22' },
]

export function SpeculativeDecodingAnim() {
  const [step, setStep] = useState(2)

  return (
    <AnimationStage
      title="投机采样 (Speculative Decoding) 起草与无损并行验证"
      subtitle="小模型一口气串行猜 γ=4 个 Token，大模型只花 1 次前向时间并行验货，数学上严格保持与原大模型完全一致的采样分布！"
      stepLabels={['1. Draft 小模型连猜 4 步', '2. Target 大模型单步并行验证', '3. 按 p_target/p_draft 接受与拒绝重采样', '4. 最终单轮净产出 4 个无损 Token']}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DRAFT_SLOTS.map((slot) => {
            const verified = step >= 1
            const decided = step >= 2
            return (
              <div
                key={slot.pos}
                className={cn(
                  'rounded-xl border p-3.5 text-xs transition-all duration-300',
                  !decided
                    ? 'border-sky-300/70 bg-white/95 dark:border-sky-500/30 dark:bg-slate-950/75'
                    : slot.accepted
                      ? 'border-emerald-500 bg-emerald-500/15 dark:bg-emerald-500/15'
                      : 'border-rose-500 bg-rose-500/15 dark:bg-rose-500/15',
                )}
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-bold text-slate-500">Draft #{slot.pos}</span>
                  {decided && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold',
                        slot.accepted
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300',
                      )}
                    >
                      {slot.accepted ? (
                        <>
                          <Check className="h-3 w-3" /> Accept
                        </>
                      ) : (
                        <>
                          <X className="h-3 w-3" /> Reject
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 font-mono text-xs font-semibold text-slate-900 dark:border-transparent dark:bg-slate-900 dark:text-slate-100">
                  {slot.draftToken}
                </div>

                <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>q (Draft):</span>
                    <span>{slot.pDraft.toFixed(2)}</span>
                  </div>
                  {verified && (
                    <div className="flex justify-between font-semibold text-indigo-700 dark:text-indigo-300">
                      <span>p (Target):</span>
                      <span>{slot.pTarget.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {decided && !slot.accepted && slot.resampled && (
                  <div className="mt-2 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2 py-1.5 text-[11px] text-amber-900 dark:text-amber-200">
                    修正重采样：<code className="font-mono font-bold">{slot.resampled}</code>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
          {step === 0 && 'Draft 模型（如 Qwen3-0.6B 或 EAGLE-3 预测头）快速自回归生成 4 个高置信度结构化片段，几乎是纯访存极小开销。'}
          {step === 1 && 'Target 大模型（如 Qwen3-32B）把这 4 个草稿 Token 拼在一起，仅执行 1 次前向计算，就像 Prefill 一样同时给出 4 个位置的真实概率 p(x)。'}
          {step === 2 && '若 p(x) ≥ q(x) 直接 100% 接收；若 p(x) < q(x) 则以概率 p(x)/q(x) 接收，一旦拒绝则在残差分布 norm(max(0, p - q)) 上重采样纠偏，保证无损等价！'}
          {step === 3 && '本轮大模型仅前向 1 次，直接安全推进 4 个 Token（若 4 个全对还会白送第 5 个 Bonus Token），JSON/代码等高确定性场景常见 2x~3x 加速！'}
        </div>
      </div>
    </AnimationStage>
  )
}
