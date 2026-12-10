import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Compass,
  FlaskConical,
  Menu,
  Moon,
  Newspaper,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { CHAPTERS } from '@/data/chapters'
import { ANTHROPIC_POSTS } from '@/data/anthropic/posts'
import { useTheme } from './ThemeContext'
import { useProgress } from './ProgressContext'
import { SearchModal } from './SearchModal'
import { cn } from '@/lib/utils'

const INTERVIEW_LINKS = [
  { path: '/interview', label: '题库总览与筛选' },
  { path: '/interview/coding', label: '手撕代码（8 道）' },
  { path: '/interview/company/bytedance', label: '字节跳动面经概览' },
  { path: '/interview/company/alibaba', label: '阿里巴巴面经概览' },
  { path: '/interview/company/tencent', label: '腾讯面经概览' },
  { path: '/interview/sources', label: '来源与免责说明' },
]

interface AppShellProps {
  currentPath: string
  onNavigate: (path: string) => void
  children: ReactNode
}

export function AppShell({ currentPath, onNavigate, children }: AppShellProps) {
  const { theme, toggleTheme, focusMode, toggleFocusMode } = useTheme()
  const { totalDone, totalSections, getChapterRatio, resetProgress } = useProgress()
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const progressPct = totalSections ? Math.round((totalDone / totalSections) * 100) : 0
  const cleanPath = currentPath.split('#')[0] || '/'

  const navClick = (path: string) => {
    setMobileMenuOpen(false)
    onNavigate(path)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Progress Card */}
      <div className="m-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-700 dark:text-slate-200">学习路径进度</span>
          <span className="font-mono text-sky-600 dark:text-sky-400">
            {totalDone}/{totalSections} 节 ({progressPct}%)
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {totalDone > 0 && (
          <button
            type="button"
            onClick={resetProgress}
            className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            重置进度
          </button>
        )}
      </div>

      {/* Main Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-1">
        <button
          type="button"
          onClick={() => navClick('/')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            cleanPath === '/'
              ? 'bg-sky-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70',
          )}
        >
          <Compass className="h-4 w-4 shrink-0" />
          <span>全景路线图与首页</span>
        </button>

        <button
          type="button"
          onClick={() => navClick('/labs')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            cleanPath === '/labs'
              ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-slate-950'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70',
          )}
        >
          <FlaskConical className="h-4 w-4 shrink-0" />
          <span>交互动图与工程工具箱 (37)</span>
        </button>

        <button
          type="button"
          onClick={() => navClick('/interview')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            cleanPath.startsWith('/interview')
              ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500 dark:text-slate-950'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70',
          )}
        >
          <BriefcaseBusiness className="h-4 w-4 shrink-0" />
          <span>面试专区（面经 · 手撕代码）</span>
        </button>

        {cleanPath.startsWith('/interview') && (
          <div className="ml-5 border-l border-slate-200 pl-2.5 py-1 space-y-1 dark:border-slate-800">
            {INTERVIEW_LINKS.map((link) => (
              <button
                key={link.path}
                type="button"
                onClick={() => navClick(link.path)}
                className="block w-full truncate rounded-md px-2 py-1 text-left text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100 cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          data-testid="nav-anthropic"
          onClick={() => navClick('/anthropic')}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            cleanPath === '/anthropic'
              ? 'bg-amber-500 text-white shadow-sm dark:bg-amber-400 dark:text-slate-950'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70',
          )}
        >
          <Newspaper className="h-4 w-4 shrink-0" />
          <span>Anthropic 工程技术点 ({ANTHROPIC_POSTS.length})</span>
        </button>

        <div className="pt-3 pb-1 px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
          十四大核心章节 · 由浅入深
        </div>

        {CHAPTERS.map((ch) => {
          const active = cleanPath === `/chapter/${ch.slug}`
          const { done, total } = getChapterRatio(ch)
          const allDone = done === total && total > 0
          return (
            <div key={ch.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => navClick(`/chapter/${ch.slug}`)}
                className={cn(
                  'group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer',
                  active
                    ? 'bg-sky-500/15 font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60',
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold',
                      active
                        ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                        : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
                    )}
                  >
                    {ch.number}
                  </span>
                  <span className="truncate">{ch.shortTitle}</span>
                </div>
                {allDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <span className="font-mono text-[10px] text-slate-400">
                    {done}/{total}
                  </span>
                )}
              </button>

              {active && (
                <div className="ml-5 border-l border-slate-200 pl-2.5 py-1 space-y-1 dark:border-slate-800">
                  {ch.sections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => navClick(`/chapter/${ch.slug}#${sec.id}`)}
                      className="block w-full truncate rounded-md px-2 py-1 text-left text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100 cursor-pointer"
                    >
                      {sec.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 h-14 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#070b14]/90">
        <div className="mx-auto flex h-full max-w-[1480px] items-center justify-between gap-3 px-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-slate-800 dark:text-slate-200 cursor-pointer"
              aria-label="打开导航菜单"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navClick('/')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img src="/favicon.svg" alt="Logo" className="h-8 w-8 rounded-lg shadow-xs" />
              <div className="leading-tight">
                <div className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  <span>大模型后训练实战图解</span>
                  <span className="hidden rounded-full bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-600 sm:inline-block dark:text-sky-400">
                    v0.9.0
                  </span>
                </div>
                <div className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
                  SFT · verl/LLaMA-Factory · GRPO/RLVR · 软硬结合 · Qwen 文件全解
                </div>
              </div>
            </button>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500 transition hover:border-sky-400 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-sky-500/60 dark:hover:text-slate-200 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">搜索章节 / 算法 / 公式...</span>
              <span className="sm:hidden">搜索</span>
              <kbd className="hidden rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] md:inline-block dark:border-slate-700">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleFocusMode}
              title="切换演示/录屏专注模式（收起侧边栏聚焦主舞台）"
              className={cn(
                'hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition cursor-pointer',
                focusMode
                  ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
              )}
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>{focusMode ? '退出演示' : '演示模式'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="切换深浅主题"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="mx-auto flex w-full max-w-[1480px] flex-1">
        {/* Desktop Sidebar */}
        {!focusMode && (
          <aside className="hidden lg:block w-72 shrink-0 border-r border-slate-200/90 bg-white/50 dark:border-slate-800/80 dark:bg-[#090e1a]/70 sticky top-14 h-[calc(100vh-3.5rem)]">
            {sidebarContent}
          </aside>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-[#0a101d]">
              <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
                <span className="flex items-center gap-2 text-sm font-bold">
                  <BookOpen className="h-4 w-4 text-sky-500" />
                  课程目录导航
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="关闭菜单"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
            </aside>
          </div>
        )}

        {/* Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:px-10">{children}</main>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white/50 py-5 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:bg-[#070b14] dark:text-slate-400">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 sm:px-8">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-sky-500" />
            大模型后训练实战图解手册 v0.9.0 · 纯本地静态构建（KaTeX 与字体均已内嵌，无需外部 CDN）
          </span>
          <span>覆盖 LLaMA-Factory / verl v0.10.0 V1 · GRPO / DAPO / GSPO · System One (Jev) · 全双工语音 · MTP · Sophon v2 / Qwen4</span>
        </div>
      </footer>

      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} onNavigate={onNavigate} />
    </div>
  )
}
