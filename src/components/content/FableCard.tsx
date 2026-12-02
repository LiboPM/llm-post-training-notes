import { BookOpenCheck, Sparkles } from 'lucide-react'
import { RichText } from './RichText'

interface FableCardProps {
  title: string
  subtitle?: string
  story: string[]
  takeaway: string
}

export function FableCard({ title, subtitle, story, takeaway }: FableCardProps) {
  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-amber-300/70 border-l-[5px] border-l-amber-400 bg-gradient-to-br from-amber-50 via-orange-50/60 to-white shadow-[0_8px_24px_-14px_rgba(217,119,6,0.45)] dark:border-amber-500/30 dark:border-l-amber-500/60 dark:shadow-sm dark:from-amber-950/35 dark:via-slate-900/90 dark:to-slate-900/95">
      <div className="flex items-center justify-between border-b border-amber-200/80 bg-amber-100/60 px-5 py-3 dark:border-amber-500/20 dark:bg-amber-900/20">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-300">
                寓言导读 · 直觉先导
              </span>
              {subtitle && (
                <span className="text-xs text-amber-700/80 dark:text-amber-200/70">
                  · {subtitle}
                </span>
              )}
            </div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-amber-50">
              {title}
            </h4>
          </div>
        </div>
      </div>
      <div className="space-y-2.5 px-5 py-4 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
        {story.map((p, idx) => (
          <p key={idx}>
            <RichText text={p} />
          </p>
        ))}
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/90 bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/25 dark:bg-amber-950/40 dark:text-amber-100">
          <BookOpenCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">映射到工程本质：</span>
            <RichText text={takeaway} />
          </div>
        </div>
      </div>
    </div>
  )
}
