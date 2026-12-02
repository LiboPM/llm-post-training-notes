import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  CornerDownRight,
  Flame,
  Link2,
  Mic,
  OctagonAlert,
  ScrollText,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { RichText } from '@/components/content/RichText'
import { LevelBadge } from '@/components/content/LevelBadge'
import { InteractiveEmbed } from '@/components/interactives/InteractiveRegistry'
import { CODING_PROBLEMS, getQuestionPlacements, getTopicLabel, isHighFrequency, questionCompanies } from '@/data/interview'
import { useInterviewPrefs } from '@/components/layout/InterviewPrefsContext'
import type { InterviewQuestion } from '@/data/interview'
import { CHAPTERS } from '@/data/chapters'
import { cn } from '@/lib/utils'
import { CompanyPill, SourceList } from './SourceBadges'

function sectionLabel(ref: string): string {
  const [slug, sectionId] = ref.split('#')
  const chapter = CHAPTERS.find((c) => c.slug === slug)
  const section = chapter?.sections.find((s) => s.id === sectionId)
  if (!chapter || !section) return ref
  return `第 ${chapter.number} 章 · ${section.title}`
}

export function QuestionCard({
  question,
  defaultOpen = false,
  onNavigate,
}: {
  question: InterviewQuestion
  defaultOpen?: boolean
  onNavigate: (path: string) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const { markViewed } = useInterviewPrefs()
  useEffect(() => {
    if (open) markViewed(question.id)
  }, [open, markViewed, question.id])
  const placements = getQuestionPlacements(question.id)
  const [showAnim, setShowAnim] = useState(false)
  const companies = questionCompanies(question)
  const hot = isHighFrequency(question)
  const coding = question.codeRef ? CODING_PROBLEMS.find((c) => c.id === question.codeRef) : undefined

  return (
    <article
      id={question.id}
      className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0d1424]"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900/50 cursor-pointer"
      >
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {hot && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                <Flame className="h-3 w-3" />
                高频
              </span>
            )}
            <LevelBadge level={question.difficulty} />
            {companies.map((c) => (
              <CompanyPill key={c} company={c} />
            ))}
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              {getTopicLabel(question.topic)}
            </span>
          </div>
          <h3 className="text-[15px] font-bold leading-snug text-slate-900 dark:text-slate-100">
            {question.title}
          </h3>
        </div>
        <ChevronDown
          className={cn('mt-1 h-4 w-4 shrink-0 text-slate-400 transition', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-200 px-4 py-4 dark:border-slate-800">
          {/* 口述版 */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-500/25 dark:bg-sky-500/10">
            <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
              <Mic className="h-3.5 w-3.5" />
              口述版（30~60 秒直接说出口）
            </div>
            <p className="text-sm leading-[1.8] text-slate-800 dark:text-slate-200">
              <RichText text={question.spoken} />
            </p>
          </div>

          {/* 深入版 */}
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <ScrollText className="h-3.5 w-3.5 text-indigo-500" />
              深入版
            </div>
            <div className="space-y-2.5 text-[14px] leading-[1.85] text-slate-700 dark:text-slate-300">
              {question.deep.map((p, i) => (
                <p key={i}>
                  <RichText text={p} />
                </p>
              ))}
            </div>
          </div>

          {question.uncertain && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold">
                <TriangleAlert className="h-3.5 w-3.5" />
                存疑与边界
              </div>
              <RichText text={question.uncertain} />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <CornerDownRight className="h-3.5 w-3.5 text-emerald-500" />
                常见追问
              </div>
              <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                {question.followups.map((f, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                    <RichText text={f} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-500/25 dark:bg-rose-500/10">
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                <OctagonAlert className="h-3.5 w-3.5" />
                踩坑点
              </div>
              <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                {question.pitfalls.map((p, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-rose-500" />
                    <RichText text={p} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 关联章节 / 动图 / 手撕题 */}
          <div className="flex flex-wrap items-center gap-2">
            {question.related.map((ref) => (
              <button
                key={ref}
                type="button"
                onClick={() => onNavigate(`/chapter/${ref}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-sky-300 cursor-pointer"
              >
                <Link2 className="h-3 w-3" />
                {sectionLabel(ref)}
                <ArrowRight className="h-3 w-3" />
              </button>
            ))}
            {coding && (
              <button
                type="button"
                onClick={() => onNavigate(`/interview/coding#${coding.id}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300 cursor-pointer"
              >
                手撕代码：{coding.title}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
            {question.interactive && (
              <button
                type="button"
                onClick={() => setShowAnim((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                {showAnim ? '收起配套动图' : '展开配套动图'}
              </button>
            )}
          </div>

          {showAnim && question.interactive && (
            <div className="pt-1">
              <InteractiveEmbed id={question.interactive} />
            </div>
          )}

          {placements.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-500/25 dark:bg-indigo-500/10">
              <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">在手册中出现的位置</span>
              {placements.map((ref) => (
                <button
                  key={ref}
                  type="button"
                  onClick={() => onNavigate(`/chapter/${ref}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:border-indigo-400 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300 cursor-pointer"
                >
                  回到：{sectionLabel(ref)}
                  <ArrowRight className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="mb-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">题目出处</div>
            <SourceList ids={question.sources} />
          </div>
        </div>
      )}
    </article>
  )
}
