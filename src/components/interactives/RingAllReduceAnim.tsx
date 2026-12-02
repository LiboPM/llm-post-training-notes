import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const CHUNKS = ['A', 'B', 'C', 'D']

// Simulate 4-rank Ring All-Reduce state per step (0..5)
// Steps 0..2: Reduce-Scatter (3 hops)
// Steps 3..5: All-Gather (3 hops)
function getRankChunkStatus(step: number, rank: number, chunkIdx: number) {
  // Final owner of reduced chunk `c` is rank c
  const owner = chunkIdx
  const distFromOwner = (owner - rank + 4) % 4
  if (step <= 2) {
    // Reduce-Scatter: chunk `c` starts at (c+1)%4 and accumulates toward `c`
    const progressStep = (rank - ((owner + 1) % 4) + 4) % 4
    if (progressStep <= step) {
      if (rank === owner && step === 2) return 'full'
      if (progressStep === step) return 'receiving'
      return 'partial'
    }
    return 'local'
  }
  // All-Gather: chunk `c` starts full at `c`, propagates to `(c+1)%4` at step 3, `(c+2)%4` at step 4, `(c+3)%4` at step 5
  const gatherHop = (rank - owner + 4) % 4
  if (gatherHop === 0) return 'full'
  if (gatherHop <= step - 2) return 'full'
  if (gatherHop === step - 1) return 'receiving'
  return distFromOwner >= 0 ? 'stale' : 'local'
}

export function RingAllReduceAnim() {
  const [step, setStep] = useState(0)

  const phase = step <= 2 ? 'Phase 1 · Reduce-Scatter (规约分散)' : 'Phase 2 · All-Gather (全收集广播)'
  const stepDescriptions = [
    'Reduce-Scatter 第 1 跳：Rank i 把分片发送给 Rank (i+1)%4 并做本地累加。',
    'Reduce-Scatter 第 2 跳：累加和沿逻辑环继续前传 1 跳。',
    'Reduce-Scatter 完成：每张卡各自持有 1/4 张量的完整全局求和（如 Rank 0 持有完整 ΣA）。',
    'All-Gather 第 1 跳：各卡把已经汇总好的那 1/4 分片沿环发送给下一张卡（只覆写不累加）。',
    'All-Gather 第 2 跳：完整分片继续沿环接力广播。',
    'All-Gather 完成！全部 4 张卡都拿到了完整的全局梯度和 [ΣA, ΣB, ΣC, ΣD]！',
  ]

  return (
    <AnimationStage
      title="Ring All-Reduce 双阶段通信原理 (NCCL / HCCL)"
      subtitle="N 张卡连成逻辑环，总通信量 2·(N-1)/N·S 与卡数 N 基本无关，完美打满 NVLink / HCCS 带宽"
      stepLabels={['RS Hop 1', 'RS Hop 2', 'RS 完成', 'AG Hop 1', 'AG Hop 2', 'All-Reduce 完成']}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/75">
          <span className="font-bold text-sky-700 dark:text-sky-300">{phase}</span>
          <span className="font-mono text-slate-600 dark:text-slate-400">
            数据流向：Rank 0 → Rank 1 → Rank 2 → Rank 3 → Rank 0
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((rank) => (
            <div
              key={rank}
              className="relative rounded-xl border border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75"
            >
              <div className="mb-2.5 flex items-center justify-between text-xs font-bold">
                <span className="text-slate-900 dark:text-slate-100">GPU / NPU {rank}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
                  发送至 R{(rank + 1) % 4}
                  <ArrowRight className="h-3 w-3 text-sky-500" />
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                {CHUNKS.map((ch, cIdx) => {
                  const status = getRankChunkStatus(step, rank, cIdx)
                  return (
                    <div
                      key={ch}
                      className={cn(
                        'rounded-lg border px-2 py-2 text-center transition-all duration-300',
                        status === 'full'
                          ? 'border-emerald-500 bg-emerald-500/20 font-bold text-emerald-800 dark:text-emerald-200'
                          : status === 'receiving'
                            ? 'border-sky-500 bg-sky-500/20 font-semibold text-sky-800 dark:text-sky-200'
                            : status === 'partial'
                              ? 'border-indigo-400/50 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400',
                      )}
                    >
                      <div>{status === 'full' ? `Σ${ch}` : ch}</div>
                      <div className="text-[9px] opacity-80">
                        {status === 'full'
                          ? '完整和'
                          : status === 'receiving'
                            ? step <= 2
                              ? '累加中'
                              : '接收中'
                            : status === 'partial'
                              ? '部分和'
                              : '本地分片'}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-100">
          {stepDescriptions[step]}
        </div>
      </div>
    </AnimationStage>
  )
}
