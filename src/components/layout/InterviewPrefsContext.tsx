import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

interface InterviewPrefsValue {
  /** 章节正文中是否内嵌显示面经卡片（默认开启，记住选择） */
  showInline: boolean
  toggleInline: () => void
  /** 已展开过口述版的条目 id；手撕题以 `code:` 前缀区分 */
  viewedIds: string[]
  isViewed: (id: string) => boolean
  markViewed: (id: string) => void
  resetViewed: () => void
}

const INLINE_KEY = 'llm-pt-iv-inline-v1'
const VIEWED_KEY = 'llm-pt-iv-viewed-v1'

const InterviewPrefsContext = createContext<InterviewPrefsValue | null>(null)

export function InterviewPrefsProvider({ children }: { children: ReactNode }) {
  const [showInline, setShowInline] = useState<boolean>(() => {
    try {
      return localStorage.getItem(INLINE_KEY) !== 'off'
    } catch {
      return true
    }
  })
  const [viewedIds, setViewedIds] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(VIEWED_KEY) ?? '[]')
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(VIEWED_KEY, JSON.stringify(viewedIds))
    } catch {
      // ignore storage failure
    }
  }, [viewedIds])

  const toggleInline = useCallback(() => {
    setShowInline((prev) => {
      const next = !prev
      try {
        localStorage.setItem(INLINE_KEY, next ? 'on' : 'off')
      } catch {
        // ignore storage failure
      }
      return next
    })
  }, [])

  const markViewed = useCallback((id: string) => {
    setViewedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const resetViewed = useCallback(() => setViewedIds([]), [])

  const value = useMemo<InterviewPrefsValue>(
    () => ({
      showInline,
      toggleInline,
      viewedIds,
      isViewed: (id) => viewedIds.includes(id),
      markViewed,
      resetViewed,
    }),
    [showInline, toggleInline, viewedIds, markViewed, resetViewed],
  )

  return <InterviewPrefsContext.Provider value={value}>{children}</InterviewPrefsContext.Provider>
}

export function useInterviewPrefs() {
  const ctx = useContext(InterviewPrefsContext)
  if (!ctx) throw new Error('useInterviewPrefs must be used inside InterviewPrefsProvider')
  return ctx
}
