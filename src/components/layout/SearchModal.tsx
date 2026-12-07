import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BookOpen, BriefcaseBusiness, Cpu, Newspaper, Search, Sparkles, Terminal } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { CHAPTERS } from '@/data/chapters'
import { RL_ALGORITHMS } from '@/data/rlAlgorithms'
import { CODING_PROBLEMS, COMPANY_REPORTS, QUESTIONS, getTopicLabel, questionCompanies } from '@/data/interview'
import { ANTHROPIC_POSTS } from '@/data/anthropic/posts'
import { postSearchText } from '@/data/anthropic/search'
import { LevelBadge } from '@/components/content/LevelBadge'
import type { DifficultyLevel } from '@/data/chapters/types'

interface SearchItem {
  id: string
  kind: 'chapter' | 'section' | 'algorithm' | 'interactive' | 'interview' | 'coding' | 'anthropic'
  title: string
  subtitle: string
  path: string
  level?: DifficultyLevel
  keywords: string
}

const KIND_LABEL: Record<SearchItem['kind'], string> = {
  chapter: '章节',
  section: '章节',
  algorithm: '算法',
  interactive: '动图',
  interview: '面试',
  coding: '手撕',
  anthropic: 'Anthropic 工程',
}

export function SearchModal({
  open,
  onOpenChange,
  onNavigate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (path: string) => void
}) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  const index = useMemo<SearchItem[]>(() => {
    const items: SearchItem[] = []
    for (const ch of CHAPTERS) {
      items.push({
        id: ch.id,
        kind: 'chapter',
        title: `第 ${ch.number} 章：${ch.title}`,
        subtitle: ch.subtitle,
        path: `/chapter/${ch.slug}`,
        keywords: `${ch.title} ${ch.englishTitle} ${ch.tags.join(' ')} ${ch.subtitle}`,
      })
      for (const sec of ch.sections) {
        items.push({
          id: sec.id,
          kind: 'section',
          title: sec.title,
          subtitle: `第 ${ch.number} 章 · ${sec.summary}`,
          path: `/chapter/${ch.slug}#${sec.id}`,
          level: sec.level,
          keywords: `${sec.title} ${sec.summary} ${sec.level} ${ch.tags.join(' ')}`,
        })
        for (const blk of sec.blocks) {
          if (blk.type === 'step') {
            items.push({
              id: blk.id,
              kind: 'section',
              title: `${sec.title} · 第 ${blk.index} 级：${blk.title}`,
              subtitle: `第 ${ch.number} 章 · ${blk.lead ?? sec.summary}`,
              path: `/chapter/${ch.slug}#${blk.id}`,
              level: sec.level,
              keywords: `${blk.title} ${blk.lead ?? ''} ${sec.title}`,
            })
          }
          if (blk.type === 'interactive') {
            items.push({
              id: blk.variant ? `lab-${blk.id}-${blk.variant}` : `lab-${blk.id}`,
              kind: 'interactive',
              title: blk.title,
              subtitle: `第 ${ch.number} 章交互动图/工具 · ${blk.description}`,
              path: `/chapter/${ch.slug}#${sec.id}`,
              keywords: `${blk.title} ${blk.description} 动图 交互`,
            })
          }
        }
      }
    }
    for (const algo of RL_ALGORITHMS) {
      items.push({
        id: `algo-${algo.id}`,
        kind: 'algorithm',
        title: algo.name,
        subtitle: algo.tagline,
        path: `/chapter/rl-algorithms#algo-${algo.id}`,
        keywords: `${algo.name} ${algo.tagline} ${algo.whenToUse} ${algo.intuition}`,
      })
    }
    for (const q of QUESTIONS) {
      items.push({
        id: `iv-${q.id}`,
        kind: 'interview',
        title: q.title,
        subtitle: `面试题 · ${getTopicLabel(q.topic)} · ${questionCompanies(q).join(' / ')}`,
        path: `/interview#${q.id}`,
        level: q.difficulty,
        keywords: `面试 面经 ${q.title} ${q.spoken} ${q.followups.join(' ')}`,
      })
    }
    for (const p of CODING_PROBLEMS) {
      items.push({
        id: `code-${p.id}`,
        kind: 'coding',
        title: `手撕：${p.title}`,
        subtitle: p.tagline,
        path: `/interview/coding#${p.id}`,
        keywords: `手撕 代码 面试 ${p.title} ${p.tagline} ${p.prompt}`,
      })
    }
    for (const c of COMPANY_REPORTS) {
      items.push({
        id: `company-${c.slug}`,
        kind: 'interview',
        title: `${c.name}面经概览`,
        subtitle: `整理自公开帖子 · ${c.teams.join('、')}`,
        path: `/interview/company/${c.slug}`,
        keywords: `面经 面试 ${c.name} ${c.tag} ${c.teams.join(' ')}`,
      })
    }
    items.push({
      id: 'anthropic-index',
      kind: 'anthropic',
      title: 'Anthropic 工程技术点',
      subtitle: `按时间线收录 ${ANTHROPIC_POSTS.length} 篇 Anthropic 工程博客的中文技术点`,
      path: '/anthropic',
      keywords: 'anthropic 工程 技术点 工程博客 claude code 完全指南 延伸阅读',
    })
    for (const post of ANTHROPIC_POSTS) {
      items.push({
        id: `anthropic-${post.slug}`,
        kind: 'anthropic',
        title: post.pointTitle,
        subtitle: `Anthropic 工程 · ${post.date} · ${post.originalTitle}`,
        path: `/anthropic#${post.slug}`,
        keywords: `anthropic ${postSearchText(post)}`,
      })
    }
    return items
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return index.slice(0, 14)
    const matched = index.filter(
      (item) => item.keywords.toLowerCase().includes(q) || item.title.toLowerCase().includes(q),
    )
    if (matched.length <= 20) return matched
    const anthropic = matched.filter((item) => item.kind === 'anthropic')
    const others = matched.filter((item) => item.kind !== 'anthropic')
    const anthropicSlots = Math.min(anthropic.length, Math.max(6, 20 - others.length))
    return [...others.slice(0, 20 - anthropicSlots), ...anthropic.slice(0, anthropicSlots)]
  }, [index, query])

  const handleSelect = (path: string) => {
    onOpenChange(false)
    setQuery('')
    onNavigate(path)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 overflow-hidden">
        <DialogTitle className="sr-only">站内搜索知识点与算法</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索章节、公式、面试题、Anthropic 工程文章、verl / LLaMA-Factory、GRPO / DAPO..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <kbd className="hidden rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block dark:border-slate-700">
            ESC
          </kbd>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              未找到匹配结果，试试搜索 “verl”、“LLaMA-Factory”、“GRPO” 或 “Loss Masking”
            </div>
          ) : (
            results.map((item) => {
              const Icon =
                item.kind === 'interactive'
                  ? Sparkles
                  : item.kind === 'algorithm'
                    ? Cpu
                    : item.kind === 'interview'
                      ? BriefcaseBusiness
                      : item.kind === 'coding'
                        ? Terminal
                        : item.kind === 'anthropic'
                          ? Newspaper
                          : BookOpen
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.path)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-sky-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </span>
                        <span
                          className={
                            item.kind === 'anthropic'
                              ? 'shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }
                          data-testid="search-kind"
                        >
                          {KIND_LABEL[item.kind]}
                        </span>
                        {item.level && <LevelBadge level={item.level} />}
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
