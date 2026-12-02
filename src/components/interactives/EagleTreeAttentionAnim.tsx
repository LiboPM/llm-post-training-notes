import { useState } from 'react'
import { GitBranch } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface TreeNode {
  id: number
  label: string
  parent: number
  depth: number
  conf: number
  value: number
  expandedInStep1?: boolean
  keptInRerank: boolean
  acceptedPath?: boolean
}

const NODES: TreeNode[] = [
  { id: 0, label: 'root ("=")', parent: -1, depth: 0, conf: 1.0, value: 1.0, keptInRerank: true, acceptedPath: true },
  { id: 1, label: '"1"', parent: 0, depth: 1, conf: 0.90, value: 0.90, expandedInStep1: true, keptInRerank: true, acceptedPath: true },
  { id: 2, label: '"2"', parent: 0, depth: 1, conf: 0.08, value: 0.08, expandedInStep1: false, keptInRerank: false },
  { id: 3, label: '"2"', parent: 1, depth: 2, conf: 0.85, value: 0.77, expandedInStep1: true, keptInRerank: true, acceptedPath: true },
  { id: 4, label: '"0"', parent: 1, depth: 2, conf: 0.12, value: 0.11, expandedInStep1: false, keptInRerank: true },
  { id: 5, label: '"\\n"', parent: 3, depth: 3, conf: 0.72, value: 0.55, keptInRerank: true, acceptedPath: true },
  { id: 6, label: '"."', parent: 3, depth: 3, conf: 0.24, value: 0.18, keptInRerank: true },
]

function ancestorsOf(id: number): Set<number> {
  const s = new Set<number>()
  let cur: number | undefined = id
  while (cur !== undefined && cur !== -1) {
    s.add(cur)
    cur = NODES.find((n) => n.id === cur)?.parent
  }
  return s
}

export function EagleTreeAttentionAnim() {
  const [step, setStep] = useState(3)
  const [hoverId, setHoverId] = useState<number>(5)

  const keptNodes = NODES.filter((n) => n.keptInRerank)
  const hoverAncestors = ancestorsOf(hoverId)

  return (
    <AnimationStage
      title="EAGLE-2 动态草稿树扩展、全局重排与 Tree Attention 验证"
      subtitle="复现 EAGLE-2 论文 Fig. 7：基于草稿置信度近似接受率，用累计路径价值 V_i 动态建树，并用树形掩码一次并行验证"
      stepLabels={[
        '1. 第 1 层按置信度扩展',
        '2. 仅取 Top-k 节点继续深挖',
        '3. 全局重排 Rerank 剪枝保留 Top-m',
        '4. 展平 1D + Tree Attention 验证',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Left: Dynamic Tree Layers */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/75">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5 text-indigo-500" />
                动态草稿树（输入上下文：“10 + 2 =”）
              </span>
              <span className="font-mono text-[10px] text-slate-500">V_i = ∏ c_j</span>
            </div>

            {[0, 1, 2, 3].map((depth) => {
              if (depth === 2 && step < 1) return null
              if (depth === 3 && step < 1) return null
              const layer = NODES.filter((n) => n.depth === depth)
              return (
                <div key={depth} className="space-y-1">
                  <div className="text-[10px] font-mono text-slate-400">Depth {depth}</div>
                  <div className="flex flex-wrap gap-2">
                    {layer.map((n) => {
                      const pruned = step >= 2 && !n.keptInRerank
                      const isAccepted = step >= 3 && n.acceptedPath
                      const isSelected = hoverId === n.id
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setHoverId(n.id)}
                          className={cn(
                            'rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition cursor-pointer',
                            isAccepted
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                              : pruned
                                ? 'border-dashed border-slate-300 bg-slate-100/70 text-slate-400 line-through dark:border-slate-700 dark:bg-slate-800/40'
                                : n.expandedInStep1 && step === 1
                                  ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200'
                                  : 'border-sky-300 bg-sky-50/70 text-slate-800 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-slate-200',
                            isSelected && 'ring-2 ring-indigo-500',
                          )}
                        >
                          <div className="font-mono font-bold">
                            #{n.id} {n.label}
                          </div>
                          <div className="font-mono text-[10px] opacity-80">
                            c={n.conf.toFixed(2)} · V={n.value.toFixed(2)}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right: Flattened Tree Attention Mask */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/75">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>Tree Attention 祖先掩码（点击左侧节点可高亮）</span>
              <span className="font-mono text-[10px] text-slate-500">m = {keptNodes.length} 个送检节点</span>
            </div>
            <p className="mb-2.5 text-[11px] text-slate-500 dark:text-slate-400">
              把重排留下的树节点展平为 1D 序列，只允许每个节点看见自己的祖先路径，兄弟分支互相屏蔽（-∞）。
            </p>
            <div className="overflow-x-auto">
              <table className="mx-auto border-collapse font-mono text-[10px]">
                <thead>
                  <tr>
                    <th className="p-1 text-slate-400">Q \ K</th>
                    {keptNodes.map((k) => (
                      <th key={k.id} className="px-1.5 py-1 text-slate-600 dark:text-slate-300">
                        #{k.id}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {keptNodes.map((q) => {
                    const anc = ancestorsOf(q.id)
                    const rowActive = q.id === hoverId
                    return (
                      <tr key={q.id} className={cn(rowActive && 'bg-indigo-50/70 dark:bg-indigo-950/30')}>
                        <td className="px-1.5 py-1 font-bold text-slate-700 dark:text-slate-200">#{q.id}</td>
                        {keptNodes.map((k) => {
                          const canSee = anc.has(k.id)
                          const hi = rowActive && hoverAncestors.has(k.id)
                          return (
                            <td key={k.id} className="p-0.5 text-center">
                              <span
                                className={cn(
                                  'inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold',
                                  canSee
                                    ? hi
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-slate-100 text-slate-300 dark:bg-slate-800 dark:text-slate-600',
                                )}
                              >
                                {canSee ? '1' : '·'}
                              </span>
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
          {step === 0 &&
            '扩展第 1 层：EAGLE-2 发现草稿概率 c_j 和真实接受率高度校准，所以把节点价值设为根到当前路径的乘积 V_i = ∏ c_j。节点 #1 (“1”, V=0.90) 远高于 #2 (“2”, V=0.08)。'}
          {step === 1 &&
            'Top-k 选择性扩展：不再盲目把所有叶子都继续展开，只挑 V_i 最高的 Top-k 节点往前算下一步，避免预算浪费在低概率死分支上。'}
          {step === 2 &&
            '全局重排 Rerank：浅层未被扩展的节点（如 #4 “0”, V=0.11）可能仍高于某些极深分支，因此在全部已生成节点里取 V_i 最高的 Top-m（同分优先浅层以保证仍是连通树），剪掉 #2 (“2”)。'}
          {step === 3 &&
            'Tree Attention 一次并行验货：把 6 个入选节点按深度配置 position_ids 并附上祖先掩码，Target 大模型只跑 1 次前向即可并行校验整棵树，本轮直接采纳绿色最长路径 #0 → #1 → #3 → #5！'}
        </div>
      </div>
    </AnimationStage>
  )
}
