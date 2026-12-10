import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { runBpe } from '@/data/chapters/ch1-examples'
import { cn } from '@/lib/utils'

const NUM_MERGES = 4
const STATES = runBpe(NUM_MERGES)
const BASE_VOCAB_SIZE = STATES[0].vocab.length

export function BpeMergeAnim() {
  const [step, setStep] = useState(0)
  const state = STATES[step]
  const merged = state.merged
  const mergedToken = merged ? merged.pair[0] + merged.pair[1] : null
  const nextPair = state.pairCounts[0]

  return (
    <AnimationStage
      title="BPE 合并逐步演算"
      subtitle="语料：打开空调 ×5、关闭空调 ×3、打开车窗 ×4、关闭车窗 ×3"
      stepLabels={['按单字切分', ...STATES.slice(1).map((_, i) => `第 ${i + 1} 轮合并`)]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div
          className={cn(
            'rounded-xl border px-4 py-2.5 text-sm',
            merged
              ? 'border-emerald-300/80 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-100'
              : 'border-sky-200/80 bg-sky-50/70 text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100',
          )}
        >
          {merged ? (
            <>
              本轮合并：<b>{merged.pair[0]}</b> + <b>{merged.pair[1]}</b> → <b>「{mergedToken}」</b>（语料里一共相邻出现{' '}
              {merged.count} 次，是上一轮统计的第一名）
            </>
          ) : (
            <>起点：每个字都是一个 Token，字典里只有 {BASE_VOCAB_SIZE} 个字。先数一数哪两个字最常挨在一起。</>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3.5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">语料当前的切分结果</div>
            <div className="space-y-2">
              {state.corpus.map(({ tokens, freq }, r) => (
                <div key={r} className="flex flex-wrap items-center gap-1.5">
                  {tokens.map((t, i) => (
                    <span
                      key={i}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 font-mono text-sm transition-all duration-300',
                        t === mergedToken
                          ? 'border-emerald-400 bg-emerald-500/20 font-semibold text-emerald-800 dark:text-emerald-200'
                          : t.length > 1
                            ? 'border-indigo-300 bg-indigo-500/10 text-indigo-800 dark:border-indigo-500/40 dark:text-indigo-200'
                            : 'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200',
                      )}
                    >
                      {t}
                    </span>
                  ))}
                  <span className="ml-1 font-mono text-xs text-slate-500 dark:text-slate-400">×{freq}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-slate-100/90 px-2 py-2 dark:bg-slate-900">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">字典大小</div>
                <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">{state.vocab.length}</div>
              </div>
              <div className="rounded-lg bg-slate-100/90 px-2 py-2 dark:bg-slate-900">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">语料总 Token 数</div>
                <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">{state.totalTokens}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {state.vocab.map((v, i) => (
                <span
                  key={v}
                  className={cn(
                    'rounded-md px-1.5 py-0.5 font-mono text-[11px]',
                    i >= BASE_VOCAB_SIZE
                      ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  #{i} {v}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3.5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              相邻对出现次数（重新统计）
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-500 dark:text-slate-400">
                  <th className="py-1 font-medium">相邻对</th>
                  <th className="py-1 text-right font-medium">次数</th>
                </tr>
              </thead>
              <tbody>
                {state.pairCounts.slice(0, 7).map(({ pair, count }, i) => (
                  <tr
                    key={pair.join('+')}
                    className={cn(
                      'border-t border-slate-100 dark:border-slate-800',
                      i === 0 && step < NUM_MERGES && 'bg-amber-100/70 font-semibold dark:bg-amber-500/15',
                    )}
                  >
                    <td className="py-1 font-mono text-slate-800 dark:text-slate-200">
                      {pair[0]} + {pair[1]}
                    </td>
                    <td className="py-1 text-right font-mono text-slate-800 dark:text-slate-200">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {step < NUM_MERGES
                ? `高亮的「${nextPair.pair[0]} + ${nextPair.pair[1]}」次数最多，下一轮就合并它。`
                : `如果继续合并，下一个会是「${nextPair.pair[0]} + ${nextPair.pair[1]}」(${nextPair.count} 次)。真实词表会在海量语料上重复合并十几万次。`}
            </p>
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
