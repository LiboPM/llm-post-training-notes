import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { CHAPTERS, getTotalSectionsCount } from '@/data/chapters'
import type { Chapter } from '@/data/chapters/types'

interface ProgressContextValue {
  completedIds: string[]
  isCompleted: (sectionId: string) => boolean
  toggleSection: (sectionId: string) => void
  markChapterCompleted: (chapter: Chapter) => void
  getChapterRatio: (chapter: Chapter) => { done: number; total: number }
  totalDone: number
  totalSections: number
  resetProgress: () => void
}

const STORAGE_KEY = 'llm-pt-progress-v1'

const ProgressContext = createContext<ProgressContextValue | null>(null)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedIds))
    } catch {
      // ignore
    }
  }, [completedIds])

  const isCompleted = (id: string) => completedIds.includes(id)

  const toggleSection = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const markChapterCompleted = (chapter: Chapter) => {
    const ids = chapter.sections.map((s) => s.id)
    setCompletedIds((prev) => Array.from(new Set([...prev, ...ids])))
  }

  const getChapterRatio = (chapter: Chapter) => {
    const total = chapter.sections.length
    const done = chapter.sections.filter((s) => completedIds.includes(s.id)).length
    return { done, total }
  }

  const totalSections = getTotalSectionsCount()
  const validSet = new Set(CHAPTERS.flatMap((c) => c.sections.map((s) => s.id)))
  const totalDone = completedIds.filter((id) => validSet.has(id)).length

  return (
    <ProgressContext.Provider
      value={{
        completedIds,
        isCompleted,
        toggleSection,
        markChapterCompleted,
        getChapterRatio,
        totalDone,
        totalSections,
        resetProgress: () => setCompletedIds([]),
      }}
    >
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider')
  return ctx
}
