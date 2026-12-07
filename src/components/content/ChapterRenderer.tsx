import type { ContentBlock } from '@/data/chapters/types'
import { FableCard } from './FableCard'
import { RichText } from './RichText'
import { KaTeXBlock } from './KaTeXBlock'
import { CodeBlock } from './CodeBlock'
import { EngineeringNote } from './EngineeringNote'
import { AlgorithmCard } from './AlgorithmCard'
import { StepHeading } from './StepHeading'
import { InteractiveEmbed } from '@/components/interactives/InteractiveRegistry'

export function ChapterBlocksRenderer({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'fable':
            return (
              <FableCard
                key={idx}
                title={block.title}
                subtitle={block.subtitle}
                story={block.story}
                takeaway={block.takeaway}
              />
            )

          case 'prose':
            return (
              <div
                key={idx}
                className="space-y-3 text-[15px] leading-[1.78] text-slate-700 dark:text-slate-300"
              >
                {block.paragraphs.map((p, pIdx) => (
                  <p key={pIdx}>
                    <RichText text={p} />
                  </p>
                ))}
              </div>
            )

          case 'math':
            return (
              <KaTeXBlock
                key={idx}
                title={block.title}
                formula={block.formula}
                explanation={block.explanation}
              />
            )

          case 'bullets':
            return (
              <div
                key={idx}
                className="my-4 rounded-xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/50"
              >
                {block.title && (
                  <div className="mb-2.5 text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
                    <RichText text={block.title} />
                  </div>
                )}
                <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {block.items.map((item, iIdx) => (
                    <li key={iIdx} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          <RichText text={item.label} />：
                        </span>
                        <RichText text={item.detail} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )

          case 'code':
            return (
              <CodeBlock
                key={idx}
                title={block.title}
                language={block.language}
                code={block.code}
                caption={block.caption}
              />
            )

          case 'callout':
            return (
              <EngineeringNote
                key={idx}
                tone={block.tone}
                title={block.title}
                body={block.body}
              />
            )

          case 'table':
            return (
              <div
                key={idx}
                className="my-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-950/60"
              >
                {block.title && (
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200">
                    <RichText text={block.title} />
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] border-collapse text-left text-xs leading-relaxed">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
                        {block.headers.map((h, hIdx) => (
                          <th key={hIdx} className="px-3.5 py-2.5 font-semibold">
                            <RichText text={h} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                      {block.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={
                                cIdx === 0
                                  ? 'px-3.5 py-2.5 font-semibold text-slate-900 dark:text-slate-100'
                                  : 'px-3.5 py-2.5 text-slate-700 dark:text-slate-300'
                              }
                            >
                              <RichText text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {block.note && (
                  <div className="border-t border-slate-200 bg-slate-50/60 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <RichText text={block.note} />
                  </div>
                )}
              </div>
            )

          case 'interactive':
            return (
              <div key={idx} className="my-5">
                <InteractiveEmbed id={block.id} variant={block.variant} />
              </div>
            )

          case 'algorithm':
            return <AlgorithmCard key={idx} algo={block.algo} />

          case 'step':
            return <StepHeading key={idx} id={block.id} index={block.index} title={block.title} lead={block.lead} />
        }
      })}
    </div>
  )
}
