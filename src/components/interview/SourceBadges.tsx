import { ExternalLink, FileQuestion } from 'lucide-react'
import { SOURCE_MAP } from '@/data/interview'
import { cn } from '@/lib/utils'

const COMPANY_STYLE: Record<string, string> = {
  字节: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
  阿里: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  腾讯: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  综合: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
}

export function CompanyPill({ company, className }: { company: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold',
        COMPANY_STYLE[company] ?? COMPANY_STYLE['综合'],
        className,
      )}
    >
      {company}
    </span>
  )
}

/** 渲染一题/一段内容的来源出处。没有来源时显示“综合整理”，不编造具体出处。 */
export function SourceList({ ids, compact = false }: { ids: string[]; compact?: boolean }) {
  if (ids.length === 0) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
        <FileQuestion className="h-3 w-3" />
        综合整理（无单一公开出处）
      </div>
    )
  }

  return (
    <ul className={cn('space-y-1.5', compact && 'space-y-1')}>
      {ids.map((id) => {
        const src = SOURCE_MAP[id]
        if (!src) return null
        return (
          <li key={id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-relaxed">
            <CompanyPill company={src.company} />
            <a
              href={src.url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 font-medium text-sky-700 underline-offset-2 hover:underline dark:text-sky-300"
            >
              {src.title}
              <ExternalLink className="h-3 w-3" />
            </a>
            <span className="text-slate-500 dark:text-slate-400">
              · {src.platform} · {src.kind} · {src.dateNote}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
