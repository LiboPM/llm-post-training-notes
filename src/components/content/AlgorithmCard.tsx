import { AlertCircle, CheckCircle2, HelpCircle, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { AlgorithmSpec } from '@/data/chapters/types'
import { KaTeXBlock } from './KaTeXBlock'
import { CodeBlock } from './CodeBlock'
import { RichText } from './RichText'

export function AlgorithmCard({ algo }: { algo: AlgorithmSpec }) {
  return (
    <div
      id={`algo-${algo.id}`}
      className="my-5 scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0d1424]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 bg-slate-50/90 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/75">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              {algo.name}
            </h4>
            <Badge>{algo.year}</Badge>
            {algo.criticFree && <Badge variant="beginner">Critic-Free</Badge>}
            {!algo.refModelNeeded && <Badge variant="intermediate">Ref-Free</Badge>}
            {algo.onlineRollout ? (
              <Badge variant="advanced">Online Rollout</Badge>
            ) : (
              <Badge variant="amber">Offline</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{algo.tagline}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
          {algo.normalizationLevel}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-4 p-5">
        <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 px-4 py-3 text-sm leading-relaxed text-slate-800 dark:border-amber-500/25 dark:bg-amber-950/20 dark:text-slate-200">
          <span className="font-bold text-amber-800 dark:text-amber-300">核心直觉：</span>
          <RichText text={algo.intuition} />
        </div>

        <KaTeXBlock
          title="数学目标函数 / 梯度估计"
          formula={algo.formula}
          explanation={algo.formulaNote}
        />

        <CodeBlock title={`${algo.name} 核心实现伪代码`} language="python" code={algo.pseudocode} />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-950/20">
            <div className="mb-2 flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <ThumbsUp className="h-3.5 w-3.5" />
              核心优势 (Pros)
            </div>
            <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
              {algo.pros.map((p, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>
                    <RichText text={p} />
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5 dark:border-rose-500/25 dark:bg-rose-950/20">
            <div className="mb-2 flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
              <ThumbsDown className="h-3.5 w-3.5" />
              局限与代价 (Cons)
            </div>
            <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
              {algo.cons.map((c, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span>
                    <RichText text={c} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 px-4 py-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/25 dark:bg-sky-950/25 dark:text-sky-100">
          <span className="font-bold">什么时候选它 (When to use)：</span>
          <RichText text={algo.whenToUse} />
        </div>

        {algo.uncertaintyNote && (
          <div className="flex items-start gap-2 rounded-xl border border-slate-300/80 bg-slate-100/80 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <span className="font-semibold">严谨性说明：</span>
              <RichText text={algo.uncertaintyNote} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
