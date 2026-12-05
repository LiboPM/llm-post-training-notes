import { useState } from 'react'
import { BookMarked, ChevronDown, ExternalLink, TriangleAlert } from 'lucide-react'
import { CLAUDE_CODE_GUIDE } from '@/data/anthropic/guide'
import { cn } from '@/lib/utils'

const linkClass =
  'inline-flex items-center gap-1 font-medium text-sky-700 underline decoration-sky-300 underline-offset-2 hover:text-sky-900 dark:text-sky-300 dark:decoration-sky-700 dark:hover:text-sky-200'

export function GuideReferenceCard() {
  const [open, setOpen] = useState(false)
  const g = CLAUDE_CODE_GUIDE
  return (
    <section
      id="claude-code-guide"
      data-testid="claude-code-guide-card"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-[#0d1424]"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
          <BookMarked className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-300">
            延伸阅读 · 第三方资料（仅引用）
          </div>
          <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">{g.title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{g.subtitle}</p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{g.summary}</p>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a href={g.prefaceUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
          前言页 <ExternalLink className="h-3 w-3" />
        </a>
        <a href={g.homeUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
          书的首页 <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{g.disclaimer}</span>
      </div>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
      >
        章节清单（前言 · 20 篇 · 附录）
        <ChevronDown className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {g.parts.map((p) => (
              <li key={p.label} className="flex min-w-0 gap-2 leading-snug">
                <span className="w-14 shrink-0 font-mono text-[11px] text-slate-400 pt-0.5">{p.label}</span>
                {'href' in p && p.href ? (
                  <a
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(linkClass, 'min-w-0 [overflow-wrap:anywhere]')}
                  >
                    {p.title}
                  </a>
                ) : (
                  <span className="min-w-0 text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
                    {p.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{g.topicHint}</p>
        </div>
      )}
    </section>
  )
}
