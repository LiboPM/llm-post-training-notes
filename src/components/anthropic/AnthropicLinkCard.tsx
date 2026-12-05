import { ArrowRight, Newspaper } from 'lucide-react'
import { ANTHROPIC_DATA_AS_OF } from '@/data/anthropic/types'
import { ANTHROPIC_POSTS } from '@/data/anthropic/posts'

export function AnthropicLinkCard({
  onNavigate,
  testId,
}: {
  onNavigate: (path: string) => void
  testId: string
}) {
  const oldest = ANTHROPIC_POSTS[ANTHROPIC_POSTS.length - 1].date
  const newest = ANTHROPIC_POSTS[0].date
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={() => onNavigate('/anthropic')}
      className="group flex w-full flex-col gap-3 rounded-2xl border border-amber-300/70 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-amber-500/30 dark:from-amber-500/10 dark:via-[#0d1424] dark:to-[#0d1424] cursor-pointer"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
          <Newspaper className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 group-hover:text-amber-700 dark:text-slate-100 dark:group-hover:text-amber-300">
            Anthropic 工程技术点（{ANTHROPIC_POSTS.length} 篇）
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            按时间线收录 Anthropic 工程博客（{oldest} 至 {newest}）的中文技术点：Agent 架构、上下文工程、工具设计、评测、安全与基础设施，每条附原文链接。数据截至 {ANTHROPIC_DATA_AS_OF}。
          </p>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
        进入资料库 <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
      </span>
    </button>
  )
}
