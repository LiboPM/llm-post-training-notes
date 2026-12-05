import { useMemo, useState } from 'react'
import { ChevronDown, ExternalLink, Info, Newspaper, PenLine, Search, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { GuideReferenceCard } from '@/components/anthropic/GuideReferenceCard'
import { ANTHROPIC_POSTS } from '@/data/anthropic/posts'
import { postSearchText } from '@/data/anthropic/search'
import {
  ANTHROPIC_DATA_AS_OF,
  ANTHROPIC_SOURCE_INDEX,
  ANTHROPIC_TAGS,
  type AnthropicPost,
  type AnthropicTag,
} from '@/data/anthropic/types'
import { cn } from '@/lib/utils'

const YEARS = Array.from(new Set(ANTHROPIC_POSTS.map((p) => p.date.slice(0, 4)))).sort().reverse()

function chipClass(active: boolean) {
  return cn(
    'inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer',
    active
      ? 'border-amber-500 bg-amber-500 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
      : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
  )
}

function PostCard({
  post,
  open,
  onToggle,
  highlighted,
}: {
  post: AnthropicPost
  open: boolean
  onToggle: () => void
  highlighted: boolean
}) {
  const panelId = `panel-${post.slug}`
  return (
    <article
      id={post.slug}
      data-testid="anthropic-post"
      data-date={post.date}
      className={cn(
        'scroll-mt-20 rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 dark:bg-[#0d1424]',
        highlighted
          ? 'border-amber-400 ring-2 ring-amber-300/60 dark:border-amber-500'
          : 'border-slate-200 dark:border-slate-800',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <time dateTime={post.date} className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
          {post.date}
        </time>
        {post.tags.map((t) => (
          <Badge key={t} variant="amber">
            {t}
          </Badge>
        ))}
      </div>

      <h3 className="mt-2 text-[15px] font-bold leading-snug text-slate-900 sm:text-base dark:text-white">
        {post.pointTitle}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{post.oneLiner}</p>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-400 hover:text-amber-800 dark:border-slate-700 dark:text-slate-200 dark:hover:text-amber-300 cursor-pointer"
      >
        {open ? '收起' : `展开 ${post.bullets.length} 条技术要点与编者解读`}
        <ChevronDown className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} />
      </button>

      {open && (
        <div id={panelId} className="mt-4 space-y-4">
          {post.updateNote && (
            <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/80 p-3 text-xs leading-relaxed text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>原文页面备注：{post.updateNote}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">技术要点</div>
            <ol className="space-y-2.5">
              {post.bullets.map((b, i) => (
                <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {i + 1}
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{b}</span>
                </li>
              ))}
            </ol>
          </div>

          <div
            data-testid="editor-note"
            className="rounded-xl border border-dashed border-violet-300 bg-violet-50/70 p-3 dark:border-violet-500/40 dark:bg-violet-500/10"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-violet-800 dark:text-violet-300">
              <PenLine className="h-3.5 w-3.5" />
              编者解读
              <span className="font-normal text-violet-700/80 dark:text-violet-300/80">
                · 本站编者的理解，非 Anthropic 原文观点
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <span className="font-semibold">与后训练 / Agent 的关联：</span>
              {post.relevance}
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-start gap-x-2 gap-y-1 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400">原文：</span>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="original-link"
          className="inline-flex min-w-0 items-start gap-1 font-medium text-sky-700 underline decoration-sky-300 underline-offset-2 hover:text-sky-900 dark:text-sky-300 dark:decoration-sky-700"
        >
          <span className="min-w-0 [overflow-wrap:anywhere]">{post.originalTitle}</span>
          <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
        </a>
        {post.author && <span className="text-slate-400">（作者：{post.author}）</span>}
      </div>
    </article>
  )
}

export function AnthropicPage({ focusSlug }: { onNavigate: (path: string) => void; focusSlug?: string }) {
  const [tags, setTags] = useState<AnthropicTag[]>([])
  const [year, setYear] = useState<string>('全部')
  const [query, setQuery] = useState('')
  const [openSlugs, setOpenSlugs] = useState<Set<string>>(() => new Set())

  const [seenFocus, setSeenFocus] = useState<string | undefined>(undefined)
  if (focusSlug !== seenFocus) {
    setSeenFocus(focusSlug)
    if (focusSlug && ANTHROPIC_POSTS.some((p) => p.slug === focusSlug)) {
      setTags([])
      setYear('全部')
      setQuery('')
      setOpenSlugs((prev) => new Set(prev).add(focusSlug))
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ANTHROPIC_POSTS.filter((p) => {
      if (year !== '全部' && !p.date.startsWith(year)) return false
      if (tags.length > 0 && !tags.some((t) => p.tags.includes(t))) return false
      if (q && !postSearchText(p).includes(q)) return false
      return true
    })
  }, [tags, year, query])

  const groups = useMemo(() => {
    const out: { month: string; posts: AnthropicPost[] }[] = []
    for (const p of filtered) {
      const month = p.date.slice(0, 7)
      const last = out[out.length - 1]
      if (last && last.month === month) last.posts.push(p)
      else out.push({ month, posts: [p] })
    }
    return out
  }, [filtered])

  const tagCount = (t: AnthropicTag) => ANTHROPIC_POSTS.filter((p) => p.tags.includes(t)).length
  const filtering = tags.length > 0 || year !== '全部' || query.trim() !== ''
  const toggleTag = (t: AnthropicTag) =>
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
  const toggleOpen = (slug: string) =>
    setOpenSlugs((prev) => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  const allOpen = filtered.length > 0 && filtered.every((p) => openSlugs.has(p.slug))
  const setAll = (open: boolean) =>
    setOpenSlugs((prev) => {
      const next = new Set(prev)
      for (const p of filtered) {
        if (open) next.add(p.slug)
        else next.delete(p.slug)
      }
      return next
    })

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12" data-testid="anthropic-page">
      <header className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5 sm:p-8 dark:border-slate-800 dark:from-slate-900 dark:via-[#0d1629] dark:to-[#0a1324]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300">
            <Newspaper className="h-3.5 w-3.5" />
            资料库 · 持续追加
          </span>
          <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 font-mono text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
            {ANTHROPIC_POSTS.length} 篇
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Anthropic 工程技术点
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          按发布时间（新到旧）收录 Anthropic 工程博客（Team = Engineering）文章的中文技术点：每条给出一句话核心、
          3–6 条技术要点和原文链接。它是一份“资料库”，不是有教学顺序的章节。
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          数据截至 {ANTHROPIC_DATA_AS_OF}，来源{' '}
          <a
            href={ANTHROPIC_SOURCE_INDEX}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-sky-700 underline underline-offset-2 dark:text-sky-300"
          >
            anthropic.com/engineering
          </a>
          。发布日期范围 {ANTHROPIC_POSTS[ANTHROPIC_POSTS.length - 1].date} 至 {ANTHROPIC_POSTS[0].date}。
        </p>
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-white/70 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            免责声明：中文内容为转述总结，非官方翻译；数字与结论均摘自原文，如有出入以原文为准。标注“编者解读”的部分是本站编者的理解，不代表
            Anthropic 的观点。
          </span>
        </div>
      </header>

      <section aria-label="筛选" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="在本页内搜索标题、要点、标签…"
            aria-label="页内关键词过滤"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <div className="mb-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase">年份</div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="按年份筛选">
            {['全部', ...YEARS].map((y) => (
              <button
                key={y}
                type="button"
                aria-pressed={year === y}
                onClick={() => setYear(y)}
                className={chipClass(year === y)}
              >
                {y}
                {y !== '全部' && (
                  <span className="ml-1 opacity-70">
                    {ANTHROPIC_POSTS.filter((p) => p.date.startsWith(y)).length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
            标签（可多选，命中任一即显示）
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="按标签筛选">
            {ANTHROPIC_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tags.includes(t)}
                onClick={() => toggleTag(t)}
                className={chipClass(tags.includes(t))}
              >
                {t}
                <span className="ml-1 opacity-70">{tagCount(t)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span data-testid="result-count" className="text-slate-600 dark:text-slate-400">
            显示 <span className="font-mono font-bold text-amber-700 dark:text-amber-300">{filtered.length}</span> /{' '}
            {ANTHROPIC_POSTS.length} 篇
          </span>
          <div className="flex items-center gap-2">
            {filtered.length > 0 && (
              <button
                type="button"
                onClick={() => setAll(!allOpen)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                {allOpen ? '全部收起' : '全部展开'}
              </button>
            )}
            {filtering && (
              <button
                type="button"
                onClick={() => {
                  setTags([])
                  setYear('全部')
                  setQuery('')
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3 w-3" />
                清除筛选
              </button>
            )}
          </div>
        </div>
      </section>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700">
          没有符合当前筛选条件的文章，试试清除筛选。
        </div>
      ) : (
        <ol className="relative space-y-8 border-l-2 border-amber-200 pl-4 sm:pl-6 dark:border-amber-500/30" data-testid="timeline">
          {groups.map((g) => (
            <li key={g.month} className="relative">
                <span className="absolute top-1 -left-[25px] h-3 w-3 rounded-full border-2 border-amber-500 bg-white sm:-left-[33px] dark:bg-slate-950" />
                <h2 className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {g.month.replace('-', ' 年 ')} 月
                  <span className="ml-2 text-xs font-normal text-slate-400">{g.posts.length} 篇</span>
                </h2>
                <div className="mt-3 space-y-3">
                  {g.posts.map((p) => (
                    <PostCard
                      key={p.slug}
                      post={p}
                      open={openSlugs.has(p.slug)}
                      onToggle={() => toggleOpen(p.slug)}
                      highlighted={focusSlug === p.slug}
                    />
                  ))}
                </div>
            </li>
          ))}
        </ol>
      )}

      <GuideReferenceCard />
    </div>
  )
}
