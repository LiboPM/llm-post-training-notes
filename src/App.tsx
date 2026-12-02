import { useCallback, useEffect, useState } from 'react'
import { ThemeProvider } from '@/components/layout/ThemeContext'
import { ProgressProvider } from '@/components/layout/ProgressContext'
import { AppShell } from '@/components/layout/AppShell'
import { HomePage } from '@/pages/HomePage'
import { ChapterPage } from '@/pages/ChapterPage'
import { LabsPage } from '@/pages/LabsPage'
import { getChapterBySlug } from '@/data/chapters'

function getCurrentFullPath(): string {
  return window.location.pathname + window.location.hash
}

export function App() {
  const [fullPath, setFullPath] = useState<string>(() => getCurrentFullPath())

  const scrollToHash = useCallback((hash: string) => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const id = hash.replace(/^#/, '')
    window.setTimeout(() => {
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, 60)
  }, [])

  const navigate = useCallback(
    (targetPath: string) => {
      const normalized = targetPath.startsWith('/') ? targetPath : `/${targetPath}`
      if (normalized !== getCurrentFullPath()) {
        window.history.pushState(null, '', normalized)
        setFullPath(normalized)
      }
      const [, hash] = normalized.split('#')
      scrollToHash(hash ? `#${hash}` : '')
    },
    [scrollToHash],
  )

  useEffect(() => {
    const onPop = () => {
      const next = getCurrentFullPath()
      setFullPath(next)
      const [, hash] = next.split('#')
      scrollToHash(hash ? `#${hash}` : '')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [scrollToHash])

  // Initial hash scroll on mount
  useEffect(() => {
    if (window.location.hash) {
      scrollToHash(window.location.hash)
    }
  }, [scrollToHash])

  const [pathname] = fullPath.split('#')

  let pageView = <HomePage onNavigate={navigate} />
  if (pathname === '/labs') {
    pageView = <LabsPage onNavigate={navigate} />
  } else if (pathname.startsWith('/chapter/')) {
    const slug = pathname.replace('/chapter/', '').replace(/\/$/, '')
    const chapter = getChapterBySlug(slug)
    if (chapter) {
      pageView = <ChapterPage key={chapter.id} chapter={chapter} onNavigate={navigate} />
    }
  }

  return (
    <ThemeProvider>
      <ProgressProvider>
        <AppShell currentPath={fullPath} onNavigate={navigate}>
          {pageView}
        </AppShell>
      </ProgressProvider>
    </ThemeProvider>
  )
}

export default App
