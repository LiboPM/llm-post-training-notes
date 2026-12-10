import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  BriefcaseBusiness,
  Layers,
  ListChecks,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CHAPTERS } from '@/data/chapters'
import type { Chapter, DifficultyLevel } from '@/data/chapters/types'
import { LevelBadge } from '@/components/content/LevelBadge'
import { ChapterBlocksRenderer } from '@/components/content/ChapterRenderer'
import { RichText } from '@/components/content/RichText'
import { useProgress } from '@/components/layout/ProgressContext'
import { useInterviewPrefs } from '@/components/layout/InterviewPrefsContext'
import { InlineInterviewCards } from '@/components/interview/InlineInterview'
import { AnthropicLinkCard } from '@/components/anthropic/AnthropicLinkCard'
import { ChapterInterviewList } from '@/components/interview/ChapterInterviewList'
import { getChapterInterviewItems } from '@/data/interview'
import { useTheme } from '@/components/layout/ThemeContext'
import { cn } from '@/lib/utils'

export function ChapterPage({
  chapter,
  onNavigate,
}: {
  chapter: Chapter
  onNavigate: (path: string) => void
}) {
  const [levelFilter, setLevelFilter] = useState<'全部' | DifficultyLevel>('全部')
  const { isCompleted, toggleSection, markChapterCompleted, getChapterRatio } = useProgress()
  const { focusMode } = useTheme()
  const { showInline, toggleInline } = useInterviewPrefs()
  const interviewCount = (() => {
    const it = getChapterInterviewItems(chapter.slug)
    return it.questionIds.length + it.codingIds.length
  })()

  const idx = CHAPTERS.findIndex((c) => c.id === chapter.id)
  const prevChapter = idx > 0 ? CHAPTERS[idx - 1] : null
  const nextChapter = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null
  const { done, total } = getChapterRatio(chapter)

  const visibleSections =
    levelFilter === '全部'
      ? chapter.sections
      : chapter.sections.filter((s) => s.level === levelFilter)

  return (
    <div className="mx-auto flex max-w-6xl gap-8 pb-16">
      {/* Main Article Column */}
      <article className="min-w-0 flex-1 space-y-8">
        {/* Chapter Header */}
        <header className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-[#0d1424]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer"
              >
                首页
              </button>
              <span>/</span>
              <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                第 {chapter.number} 章
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> 预计 {chapter.estimatedMinutes} 分钟
              </span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {done}/{total} 节已学
              </span>
            </div>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {chapter.title}
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-400">{chapter.englishTitle}</p>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {chapter.subtitle}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {chapter.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </div>

          {/* Key Takeaways */}
          <div className="mt-5 rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-500/25 dark:bg-sky-950/25">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
                <ListChecks className="h-4 w-4" />
                本章核心收获 (TL;DR)
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => markChapterCompleted(chapter)}
                className="h-7 text-[11px]"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                整章标记已学
              </Button>
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {chapter.keyTakeaways.map((k, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                  <span>
                    <RichText text={k} />
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Difficulty Filter Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Layers className="h-3.5 w-3.5 text-indigo-500" />
              <span className="font-semibold">按难度分层筛选：</span>
            </div>
            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-slate-700 dark:bg-slate-900">
              {(['全部', '入门', '进阶', '深入'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-medium cursor-pointer transition',
                    levelFilter === lvl
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {interviewCount > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <BriefcaseBusiness className="h-3.5 w-3.5 text-indigo-500" />
                <span className="font-semibold">正文内嵌面经卡片：</span>
                <span className="text-slate-500 dark:text-slate-400">本章 {interviewCount} 题</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showInline}
                onClick={toggleInline}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pr-3 pl-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <span
                  className={cn(
                    'relative h-4 w-7 rounded-full transition',
                    showInline ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all',
                      showInline ? 'left-3.5' : 'left-0.5',
                    )}
                  />
                </span>
                {showInline ? '已显示' : '已隐藏'}
              </button>
            </div>
          )}
        </header>

        {/* Sections */}
        {visibleSections.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            当前难度筛选下暂无小节，请切换回“全部”。
          </div>
        ) : (
          visibleSections.map((sec) => {
            const doneSec = isCompleted(sec.id)
            return (
              <section
                key={sec.id}
                id={sec.id}
                className="scroll-mt-20 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-[#0d1424]"
              >
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <LevelBadge level={sec.level} />
                      <span className="font-mono text-xs text-slate-400">#{sec.id}</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {sec.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      {sec.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                      doneSec
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300',
                    )}
                  >
                    {doneSec ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        已完成
                      </>
                    ) : (
                      <>
                        <Circle className="h-3.5 w-3.5" />
                        标记本节已学
                      </>
                    )}
                  </button>
                </div>

                <ChapterBlocksRenderer blocks={sec.blocks} />
                <InlineInterviewCards chapterSlug={chapter.slug} sectionId={sec.id} onNavigate={onNavigate} />
              </section>
            )
          })
        )}

        <ChapterInterviewList chapter={chapter} onNavigate={onNavigate} />

        {chapter.slug === 'verl-llamafactory' && (
          <section aria-label="延伸阅读" className="space-y-2">
            <div className="text-xs font-bold tracking-wide text-slate-500 uppercase">延伸阅读</div>
            <AnthropicLinkCard onNavigate={onNavigate} testId="ch11-anthropic-card" />
          </section>
        )}

        {/* Bottom Prev / Next Chapter Navigation */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
          {prevChapter ? (
            <button
              type="button"
              onClick={() => onNavigate(`/chapter/${prevChapter.slug}`)}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-sky-400 dark:border-slate-800 dark:bg-[#0d1424] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">上一章</div>
                <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  第 {prevChapter.number} 章 · {prevChapter.shortTitle}
                </div>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextChapter && (
            <button
              type="button"
              onClick={() => onNavigate(`/chapter/${nextChapter.slug}`)}
              className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-sky-400 dark:border-slate-800 dark:bg-[#0d1424] cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">下一章</div>
                <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  第 {nextChapter.number} 章 · {nextChapter.shortTitle}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-sky-500" />
            </button>
          )}
        </div>
      </article>

      {/* Right Sticky TOC */}
      {!focusMode && (
        <aside className="hidden xl:block w-60 shrink-0">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-[#0b1220]/80">
            <div className="mb-3 text-xs font-bold tracking-wide text-slate-500 uppercase">
              本章小节目录
            </div>
            <div className="space-y-1.5">
              {chapter.sections.map((sec) => {
                const doneSec = isCompleted(sec.id)
                const steps = sec.blocks.flatMap((b) => (b.type === 'step' ? [b] : []))
                return (
                  <div key={sec.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/chapter/${chapter.slug}#${sec.id}`)}
                      className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white cursor-pointer"
                    >
                      <CheckCircle2
                        className={cn(
                          'mt-0.5 h-3.5 w-3.5 shrink-0',
                          doneSec ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-700',
                        )}
                      />
                      <span className="leading-snug">{sec.title}</span>
                    </button>
                    {steps.length > 0 && (
                      <div className="mt-0.5 mb-1 ml-[22px] space-y-0.5 border-l border-slate-200 pl-2 dark:border-slate-800">
                        {steps.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => onNavigate(`/chapter/${chapter.slug}#${st.id}`)}
                            className="flex w-full items-start gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-500 dark:hover:bg-slate-800/70 dark:hover:text-white cursor-pointer"
                          >
                            <span className="font-mono text-indigo-500">{st.index}</span>
                            <span className="leading-snug">{st.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
              {interviewCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate(`/chapter/${chapter.slug}#chapter-interview`)}
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-500/10 cursor-pointer"
                >
                  <BriefcaseBusiness className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="leading-snug">本章相关面经（{interviewCount}）</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  )
}
