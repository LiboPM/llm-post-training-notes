import { useMemo, useState, type ReactNode } from 'react'
import { Check, Copy, FileCode2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RichText } from './RichText'

interface CodeBlockProps {
  title?: string
  language?: string
  code: string
  caption?: string
  className?: string
}

const PY_KEYWORDS = new Set([
  'def', 'return', 'for', 'in', 'if', 'elif', 'else', 'while', 'import', 'from', 'as', 'class',
  'with', 'not', 'and', 'or', 'is', 'None', 'True', 'False', 'lambda', 'yield', 'pass', 'break',
  'continue', 'try', 'except', 'raise', 'assert', 'await', 'async',
])

const TOKEN_RE =
  /(#[^\n]*|\/\/[^\n]*)|("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g

function highlight(code: string, language: string): ReactNode[] {
  const lang = language.toLowerCase()
  const isPyLike = ['python', 'py', 'bash', 'sh', 'yaml', 'yml', 'text', 'pseudo', 'js', 'javascript'].includes(lang)
  const isJson = lang === 'json'
  if (!isPyLike && !isJson) return [code]

  const out: ReactNode[] = []
  let last = 0
  let key = 0
  for (const m of code.matchAll(TOKEN_RE)) {
    const idx = m.index ?? 0
    if (idx > last) out.push(code.slice(last, idx))
    const [text, comment, str, num, word] = m
    if (comment) {
      out.push(<span key={key++} className="text-slate-500 italic dark:text-slate-500">{text}</span>)
    } else if (str) {
      const isJsonKey = isJson && /^\s*:/.test(code.slice(idx + text.length, idx + text.length + 4))
      out.push(
        <span
          key={key++}
          className={isJsonKey ? 'text-sky-700 dark:text-sky-300' : 'text-emerald-700 dark:text-emerald-300'}
        >
          {text}
        </span>,
      )
    } else if (num) {
      out.push(<span key={key++} className="text-amber-700 dark:text-amber-300">{text}</span>)
    } else if (word && !isJson && PY_KEYWORDS.has(word)) {
      out.push(<span key={key++} className="font-semibold text-violet-700 dark:text-violet-300">{text}</span>)
    } else {
      out.push(text)
    }
    last = idx + text.length
  }
  if (last < code.length) out.push(code.slice(last))
  return out
}

export function CodeBlock({
  title,
  language = 'python',
  code,
  caption,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const highlighted = useMemo(() => highlight(code, language), [code, language])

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
        'my-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 text-slate-800 shadow-sm',
        'dark:border-slate-800/90 dark:bg-[#070b13] dark:text-slate-100',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
        <div className="flex items-center gap-2 font-mono">
          <FileCode2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
          <span className="font-medium text-slate-800 dark:text-slate-200">{title || language}</span>
          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 uppercase dark:bg-slate-800 dark:text-slate-400">
            {language}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-600 dark:text-emerald-400">已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto border-l-[3px] border-l-sky-400/70 p-4 font-mono text-[13px] leading-relaxed text-slate-800 dark:border-l-transparent dark:text-slate-200">
        <code>{highlighted}</code>
      </pre>
      {caption && (
        <div className="border-t border-slate-200 bg-white/70 px-4 py-2 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-slate-900/50 dark:text-slate-400">
          <RichText text={caption} />
        </div>
      )}
    </div>
  )
}
