import { useMemo } from 'react'
import katex from 'katex'
import { cn } from '@/lib/utils'
import { RichText } from './RichText'

interface KaTeXBlockProps {
  formula: string
  display?: boolean
  title?: string
  explanation?: string
  className?: string
}

export function KaTeXBlock({
  formula,
  display = true,
  title,
  explanation,
  className,
}: KaTeXBlockProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(formula, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      })
    } catch {
      return formula
    }
  }, [formula, display])

  if (!display) {
    return (
      <span
        className={cn('inline-block align-middle', className)}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }

  return (
    <div
      className={cn(
        'my-4 rounded-xl border border-slate-200/90 bg-slate-50/80 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/70',
        className,
      )}
    >
      {title && (
        <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-sky-700 uppercase dark:text-sky-400">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          {title}
        </div>
      )}
      <div
        className="overflow-x-auto text-slate-900 dark:text-slate-100"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {explanation && (
        <p className="mt-2 border-t border-slate-200/80 pt-2 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <RichText text={explanation} />
        </p>
      )}
    </div>
  )
}
