import { useMemo, useState } from 'react'
import { CheckCircle2, Filter, MinusCircle } from 'lucide-react'
import { RL_ALGORITHMS } from '@/data/rlAlgorithms'
import { cn } from '@/lib/utils'

type FilterMode = 'all' | 'critic-free' | 'ref-free' | 'group-rl' | 'off-policy'

export function AlgorithmMatrix() {
  const [filter, setFilter] = useState<FilterMode>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    return RL_ALGORITHMS.filter((a) => {
      if (filter === 'critic-free' && !a.criticFree) return false
      if (filter === 'ref-free' && a.refModelNeeded) return false
      if (filter === 'group-rl' && a.category !== 'group-rl') return false
      if (filter === 'off-policy' && a.onlineRollout) return false
      if (
        query.trim() &&
        !`${a.name} ${a.tagline} ${a.whenToUse}`.toLowerCase().includes(query.trim().toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [filter, query])

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1220]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Filter className="h-4 w-4 text-sky-500" />
          <span>主流后训练 RL / 偏好对齐算法全景对比表</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', '全部算法'],
              ['critic-free', '无 Critic'],
              ['ref-free', '无 Ref 模型'],
              ['group-rl', '组采样家族'],
              ['off-policy', '离线偏好 (DPO系)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer transition',
                filter === id
                  ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {label}
            </button>
          ))}
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="筛选名称/场景..."
            className="h-7 w-36 rounded-full border border-slate-200 bg-white px-3 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
              <th className="px-4 py-3 font-semibold">算法</th>
              <th className="px-3 py-3 font-semibold">年份</th>
              <th className="px-3 py-3 font-semibold text-center">需 Critic</th>
              <th className="px-3 py-3 font-semibold text-center">需 Ref</th>
              <th className="px-3 py-3 font-semibold text-center">在线采样</th>
              <th className="px-3 py-3 font-semibold">归一化 / 比率粒度</th>
              <th className="px-4 py-3 font-semibold">核心定位与典型场景</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {filtered.map((algo) => (
              <tr
                key={algo.id}
                className="transition hover:bg-sky-50/50 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                  <a href={`#algo-${algo.id}`} className="hover:text-sky-600 dark:hover:text-sky-400">
                    {algo.name}
                  </a>
                </td>
                <td className="px-3 py-3 font-mono text-slate-500">{algo.year}</td>
                <td className="px-3 py-3 text-center">
                  {algo.criticFree ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <MinusCircle className="h-3.5 w-3.5" /> 否
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 是
                    </span>
                  )}
                </td>
                <td className="px-3 py-3 text-center">
                  {algo.refModelNeeded ? (
                    <span className="text-sky-700 dark:text-sky-300">是</span>
                  ) : (
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">否</span>
                  )}
                </td>
                <td className="px-3 py-3 text-center">
                  {algo.onlineRollout ? (
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                      Online
                    </span>
                  ) : (
                    <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Offline
                    </span>
                  )}
                </td>
                <td className="px-3 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {algo.normalizationLevel}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{algo.whenToUse}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
