import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Filter, Flame, Search, ShieldAlert, Terminal, X } from 'lucide-react'
import { QuestionCard } from '@/components/interview/QuestionCard'
import { CompanyPill } from '@/components/interview/SourceBadges'
import {
  COMPANIES,
  COMPANY_REPORTS,
  QUESTIONS,
  TOPICS,
  isHighFrequency,
  questionCompanies,
} from '@/data/interview'
import type { CompanyTag, TopicId } from '@/data/interview'
import type { DifficultyLevel } from '@/data/chapters/types'
import { cn } from '@/lib/utils'

const LEVELS: DifficultyLevel[] = ['入门', '进阶', '深入']

export function InterviewPage({
  onNavigate,
  focusQuestionId,
}: {
  onNavigate: (path: string) => void
  focusQuestionId?: string
}) {
  const [query, setQuery] = useState('')
  const [company, setCompany] = useState<CompanyTag | '全部'>('全部')
  const [topic, setTopic] = useState<TopicId | '全部'>('全部')
  const [level, setLevel] = useState<DifficultyLevel | '全部'>('全部')
  const [hotOnly, setHotOnly] = useState(false)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return QUESTIONS.filter((item) => {
      if (company !== '全部' && !questionCompanies(item).includes(company)) return false
      if (topic !== '全部' && item.topic !== topic) return false
      if (level !== '全部' && item.difficulty !== level) return false
      if (hotOnly && !isHighFrequency(item)) return false
      if (!q) return true
      const haystack = `${item.title} ${item.spoken} ${item.deep.join(' ')} ${item.followups.join(' ')}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [query, company, topic, level, hotOnly])

  const grouped = useMemo(() => {
    return TOPICS.map((t) => ({ topic: t, items: results.filter((r) => r.topic === t.id) })).filter(
      (g) => g.items.length > 0,
    )
  }, [results])

  const hotCount = QUESTIONS.filter(isHighFrequency).length
  const filtersActive = company !== '全部' || topic !== '全部' || level !== '全部' || hotOnly || query !== ''

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-6 shadow-[0_20px_50px_-24px_rgba(79,70,229,0.35)] sm:p-8 dark:border-slate-800 dark:from-slate-900 dark:via-[#0d1629] dark:to-[#0a1324]">
        <div className="bg-stage-grid pointer-events-none absolute inset-0 opacity-50 dark:opacity-30" />
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300 bg-indigo-100/80 px-3 py-1 text-xs font-semibold text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-300">
              <BriefcaseBusiness className="h-3.5 w-3.5" />
              面试专区 · 大模型算法 / 后训练岗
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white/80 px-3 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              {QUESTIONS.length} 道题 · {hotCount} 道高频 · 8 道手撕
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            面试专区：按主题刷题、按公司复盘、按出处核对
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            题目整理自<strong>公开面经</strong>（牛客网、知乎/CSDN 等博客、面经聚合站与公开 GitHub 题库）。
            每题给出<strong>口述版</strong>与<strong>深入版</strong>两种答案、常见追问、踩坑点，并链接回本手册对应章节与交互动图。
            有具体出处的题目直接给出原帖链接；无法对应到单篇原帖的标注为<strong>综合整理</strong>，不会编造来源。
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/interview/coding')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
            >
              <Terminal className="h-3.5 w-3.5" />
              手撕代码 8 题
            </button>
            {COMPANY_REPORTS.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => onNavigate(`/interview/company/${c.slug}`)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-indigo-300 cursor-pointer"
              >
                {c.name}面经
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigate('/interview/sources')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-indigo-300 cursor-pointer"
            >
              来源与免责说明
            </button>
          </div>
        </div>
      </section>

      {/* 使用说明 */}
      <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-[13px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold">
          <ShieldAlert className="h-3.5 w-3.5" />
          怎么用这个题库（请先读）
        </div>
        <ul className="list-disc space-y-1 pl-5">
          <li>“高频”只表示<strong>本站收录的公开来源中有 3 篇及以上提到</strong>，不代表任何公司的真实出题频率。</li>
          <li>答案是本站基于公开资料的技术整理，<strong>不是标准答案</strong>；凡有版本差异或学界尚无定论的地方，都用“存疑与边界”单独标注。</li>
          <li>面经原帖的真实性无法独立核验，部分聚合站内容为二手转述；请把它当作<strong>复习线索</strong>而不是题库。</li>
          <li>先看口述版把结构说顺，再用深入版补公式与细节，最后顺着“常见追问”自测。</li>
        </ul>
      </section>

      {/* 筛选器 */}
      <section className="sticky top-14 z-20 space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-[#0d1424]/95">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索题目：GRPO、KV Cache、loss mask、reward hacking、训推不一致..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCompany('全部')
                setTopic('全部')
                setLevel('全部')
                setHotOnly(false)
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-3 w-3" />
              清空
            </button>
          )}
        </div>

        <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <FilterRow label="公司">
            <Chip active={company === '全部'} onClick={() => setCompany('全部')}>
              全部
            </Chip>
            {COMPANIES.map((c) => (
              <Chip key={c} active={company === c} onClick={() => setCompany(c)}>
                {c}
              </Chip>
            ))}
            <Chip active={hotOnly} onClick={() => setHotOnly((v) => !v)}>
              <Flame className="h-3 w-3" />
              仅看高频
            </Chip>
          </FilterRow>

          <FilterRow label="难度">
            <Chip active={level === '全部'} onClick={() => setLevel('全部')}>
              全部
            </Chip>
            {LEVELS.map((l) => (
              <Chip key={l} active={level === l} onClick={() => setLevel(l)}>
                {l}
              </Chip>
            ))}
          </FilterRow>

          <FilterRow label="主题">
            <Chip active={topic === '全部'} onClick={() => setTopic('全部')}>
              全部
            </Chip>
            {TOPICS.map((t) => (
              <Chip key={t.id} active={topic === t.id} onClick={() => setTopic(t.id)}>
                {t.label}
              </Chip>
            ))}
          </FilterRow>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <Filter className="h-3 w-3" />
          命中 {results.length} / {QUESTIONS.length} 题
        </div>
      </section>

      {/* 题目列表 */}
      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          没有命中题目，试试搜索 “GRPO”“LoRA”“KV Cache” 或清空筛选条件
        </div>
      ) : (
        grouped.map((group) => (
          <section key={group.topic.id} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {group.topic.label}
                <span className="ml-2 font-mono text-xs font-normal text-slate-500">{group.items.length} 题</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{group.topic.blurb}</p>
            </div>
            <div className="space-y-2.5">
              {group.items.map((item) => (
                <QuestionCard
                  key={item.id === focusQuestionId ? `${item.id}-focus` : item.id}
                  question={item}
                  defaultOpen={item.id === focusQuestionId}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </section>
        ))
      )}

      {/* 公司入口 */}
      <section className="grid gap-3 sm:grid-cols-3">
        {COMPANY_REPORTS.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => onNavigate(`/interview/company/${c.slug}`)}
            className="group rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0d1424] cursor-pointer"
          >
            <CompanyPill company={c.tag} />
            <h3 className="mt-2 text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300">
              {c.name} · 面经概览
            </h3>
            <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
              {c.teams.join(' / ')}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              查看轮次与考察重点 <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </section>
    </div>
  )
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-8 shrink-0 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      {children}
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
        active
          ? 'border-indigo-500 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500 dark:text-slate-950'
          : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300',
      )}
    >
      {children}
    </button>
  )
}
