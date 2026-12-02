import { useState } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Flame,
  Mic,
  Terminal,
  TriangleAlert,
} from 'lucide-react'
import { RichText } from '@/components/content/RichText'
import { LevelBadge } from '@/components/content/LevelBadge'
import { useInterviewPrefs } from '@/components/layout/InterviewPrefsContext'
import { getInlineItemsForSection, isHighFrequency, questionCompanies } from '@/data/interview'
import type { CodingProblem, InterviewQuestion } from '@/data/interview'
import { cn } from '@/lib/utils'
import { CompanyPill } from './SourceBadges'

const COLLAPSED_LIMIT = 3

function HotBadge() {
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-px text-[10px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
      <Flame className="h-2.5 w-2.5" />
      高频
    </span>
  )
}

function InlineQuestion({
  question,
  onNavigate,
}: {
  question: InterviewQuestion
  onNavigate: (path: string) => void
}) {
  const [open, setOpen] = useState(false)
  const { isViewed, markViewed } = useInterviewPrefs()
  const viewed = isViewed(question.id)

  const toggle = () => {
    if (!open) markViewed(question.id)
    setOpen((v) => !v)
  }

  return (
    <div className="overflow-hidden rounded-xl border border-indigo-200/70 bg-white dark:border-indigo-500/20 dark:bg-[#0d1424]">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10 cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {isHighFrequency(question) && <HotBadge />}
            <LevelBadge level={question.difficulty} />
            {questionCompanies(question).map((c) => (
              <CompanyPill key={c} company={c} />
            ))}
          </div>
          <div className="text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {question.title}
          </div>
        </div>
        {viewed && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-label="已看过" />}
        <ChevronDown className={cn('mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="space-y-2.5 border-t border-indigo-100 px-3 py-3 dark:border-indigo-500/15">
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-500/25 dark:bg-sky-500/10">
            <div className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-800 dark:text-sky-300">
              <Mic className="h-3 w-3" />
              口述版
            </div>
            <p className="text-[13px] leading-[1.8] text-slate-800 dark:text-slate-200">
              <RichText text={question.spoken} />
            </p>
          </div>
          {question.uncertain && (
            <div className="flex gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-[12px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>本题含“存疑与边界”说明，请在完整版中查看。</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate(`/interview#${question.id}`)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300 cursor-pointer"
          >
            查看完整深入版 · 追问 · 踩坑 · 出处
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  )
}

function InlineCoding({
  problem,
  onNavigate,
}: {
  problem: CodingProblem
  onNavigate: (path: string) => void
}) {
  const [open, setOpen] = useState(false)
  const { isViewed, markViewed } = useInterviewPrefs()
  const key = `code:${problem.id}`
  const viewed = isViewed(key)

  return (
    <div className="overflow-hidden rounded-xl border border-violet-200/80 bg-white dark:border-violet-500/25 dark:bg-[#0d1424]">
      <button
        type="button"
        onClick={() => {
          if (!open) markViewed(key)
          setOpen((v) => !v)
        }}
        aria-expanded={open}
        className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition hover:bg-violet-50/60 dark:hover:bg-violet-500/10 cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <span className="inline-flex items-center gap-0.5 rounded-full border border-violet-200 bg-violet-50 px-1.5 py-px text-[10px] font-semibold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
              <Terminal className="h-2.5 w-2.5" />
              手撕
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">{problem.frequency}</span>
          </div>
          <div className="text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {problem.title}
          </div>
        </div>
        {viewed && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-label="已看过" />}
        <ChevronDown className={cn('mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-2 border-t border-violet-100 px-3 py-3 dark:border-violet-500/15">
          <p className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-[13px] leading-[1.8] text-slate-800 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-slate-200">
            <strong>题面：</strong>
            {problem.prompt}
          </p>
          <button
            type="button"
            onClick={() => onNavigate(`/interview/coding#${problem.id}`)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300 cursor-pointer"
          >
            查看参考实现 · 考点 · 高频 Bug
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  )
}

/** 章节小节末尾的内嵌面经；全局开关关闭或本节没有对应题目时不渲染任何内容。 */
export function InlineInterviewCards({
  chapterSlug,
  sectionId,
  onNavigate,
}: {
  chapterSlug: string
  sectionId: string
  onNavigate: (path: string) => void
}) {
  const { showInline } = useInterviewPrefs()
  const [expanded, setExpanded] = useState(false)
  const { questions, coding } = getInlineItemsForSection(chapterSlug, sectionId)
  const total = questions.length + coding.length
  if (!showInline || total === 0) return null

  const entries = [
    ...questions.map((q) => ({ key: q.id, node: <InlineQuestion question={q} onNavigate={onNavigate} /> })),
    ...coding.map((c) => ({ key: `code:${c.id}`, node: <InlineCoding problem={c} onNavigate={onNavigate} /> })),
  ]
  const visible = expanded ? entries : entries.slice(0, COLLAPSED_LIMIT)

  return (
    <aside
      aria-label="本节相关面经"
      className="mt-5 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-2.5 sm:p-3.5 dark:border-indigo-500/20 dark:bg-indigo-500/5"
    >
      <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 dark:text-indigo-300">
          <BriefcaseBusiness className="h-3.5 w-3.5" />
          面经 · 学到这里，面试会这样问（{total}）
        </span>
        <button
          type="button"
          onClick={() => onNavigate('/interview')}
          className="hidden text-[11px] text-slate-500 hover:text-indigo-700 sm:inline cursor-pointer dark:text-slate-400"
        >
          全部面经
        </button>
      </div>
      <div className="space-y-1.5">
        {visible.map((e) => (
          <div key={e.key}>{e.node}</div>
        ))}
      </div>
      {entries.length > COLLAPSED_LIMIT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 w-full rounded-lg py-1.5 text-center text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100/60 dark:text-indigo-300 dark:hover:bg-indigo-500/10 cursor-pointer"
        >
          {expanded ? '收起' : `再看 ${entries.length - COLLAPSED_LIMIT} 题`}
        </button>
      )}
    </aside>
  )
}
