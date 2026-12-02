import { BriefcaseBusiness, CheckCircle2, Circle, Flame, Terminal } from 'lucide-react'
import { LevelBadge } from '@/components/content/LevelBadge'
import { useInterviewPrefs } from '@/components/layout/InterviewPrefsContext'
import { getChapterInterviewItems, isHighFrequency, questionCompanies } from '@/data/interview'
import type { Chapter } from '@/data/chapters/types'
import { CompanyPill } from './SourceBadges'

/** 章末“本章相关面经”清单：不受内嵌开关影响，始终可见；带本机已看进度。 */
export function ChapterInterviewList({
  chapter,
  onNavigate,
}: {
  chapter: Chapter
  onNavigate: (path: string) => void
}) {
  const { isViewed, showInline } = useInterviewPrefs()
  const { sections, questionIds, codingIds } = getChapterInterviewItems(chapter.slug)
  if (questionIds.length + codingIds.length === 0) return null

  const total = questionIds.length + codingIds.length
  const seen =
    questionIds.filter((id) => isViewed(id)).length + codingIds.filter((id) => isViewed(`code:${id}`)).length
  const pct = Math.round((seen / total) * 100)

  const shown = new Set<string>()
  const groups = chapter.sections
    .map((sec) => {
      const entry = sections.find((s) => s.sectionId === sec.id)
      if (!entry) return null
      const questions = entry.items.questions.filter((q) => !shown.has(q.id))
      const coding = entry.items.coding.filter((c) => !shown.has(`code:${c.id}`))
      questions.forEach((q) => shown.add(q.id))
      coding.forEach((c) => shown.add(`code:${c.id}`))
      if (questions.length + coding.length === 0) return null
      return { sec, questions, coding }
    })
    .filter((g): g is NonNullable<typeof g> => g !== null)

  return (
    <section
      id="chapter-interview"
      className="scroll-mt-20 rounded-3xl border border-indigo-200/80 bg-white p-5 shadow-xs sm:p-7 dark:border-indigo-500/25 dark:bg-[#0d1424]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <BriefcaseBusiness className="h-5 w-5 text-indigo-500" />
            本章相关面经
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            共 {total} 题（含手撕）· 整理自公开面经，答案为本站技术整理{!showInline && ' · 正文内嵌卡片已关闭，可在页头重新打开'}
          </p>
        </div>
        <div className="min-w-[120px] text-right">
          <div className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            已看 {seen}/{total}
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {groups.map(({ sec, questions, coding }) => (
          <div key={sec.id}>
            <button
              type="button"
              onClick={() => onNavigate(`/chapter/${chapter.slug}#${sec.id}`)}
              className="mb-1.5 text-left text-xs font-bold text-slate-600 hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer"
            >
              {sec.title}
            </button>
            <ul className="space-y-1">
              {questions.map((q) => {
                const viewed = isViewed(q.id)
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/interview#${q.id}`)}
                      className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900/60 cursor-pointer"
                    >
                      {viewed ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-700" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium leading-snug text-slate-900 dark:text-slate-100">{q.title}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {isHighFrequency(q) && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-px text-[10px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                              <Flame className="h-2.5 w-2.5" />
                              高频
                            </span>
                          )}
                          <LevelBadge level={q.difficulty} />
                          {questionCompanies(q).map((c) => (
                            <CompanyPill key={c} company={c} />
                          ))}
                        </div>
                      </div>
                    </button>
                  </li>
                )
              })}
              {coding.map((p) => {
                const viewed = isViewed(`code:${p.id}`)
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/interview/coding#${p.id}`)}
                      className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900/60 cursor-pointer"
                    >
                      {viewed ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-700" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium leading-snug text-slate-900 dark:text-slate-100">
                          手撕：{p.title}
                        </div>
                        <span className="mt-1 inline-flex items-center gap-0.5 rounded-full border border-violet-200 bg-violet-50 px-1.5 py-px text-[10px] font-semibold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
                          <Terminal className="h-2.5 w-2.5" />
                          手撕代码
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onNavigate('/interview')}
        className="mt-4 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300 cursor-pointer"
      >
        查看全部面经题库 →
      </button>
    </section>
  )
}
