import { useState } from 'react'
import { Check, Copy, FileCode2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CodeBlockProps {
  title?: string
  language?: string
  code: string
  caption?: string
  className?: string
}

export function CodeBlock({
  title,
  language = 'python',
  code,
  caption,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard unavailable in restricted contexts
    }
  }

  return (
    <div
      className={cn(
        'my-4 overflow-hidden rounded-xl border border-slate-800/90 bg-[#070b13] text-slate-100 shadow-sm',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-mono">
          <FileCode2 className="h-3.5 w-3.5 text-sky-400" />
          <span className="font-medium text-slate-200">{title || language}</span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
            {language}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-400">已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-slate-200">
        <code>{code}</code>
      </pre>
      {caption && (
        <div className="border-t border-slate-800/80 bg-slate-900/50 px-4 py-2 text-xs text-slate-400">
          {caption}
        </div>
      )}
    </div>
  )
}
