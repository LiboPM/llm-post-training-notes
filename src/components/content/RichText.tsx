import { Fragment } from 'react'
import { KaTeXBlock } from './KaTeXBlock'

/**
 * Parses lightweight inline markdown + LaTeX tokens:
 * - `$formula$` -> inline KaTeX
 * - `` `code` `` -> inline monospace pill
 * - `**bold**` -> strong emphasis
 */
export function RichText({ text }: { text: string }) {
  const tokens: Array<
    | { kind: 'text'; value: string }
    | { kind: 'math'; value: string }
    | { kind: 'code'; value: string }
    | { kind: 'bold'; value: string }
  > = []

  const regex = /(\$[^$\n]+\$|`[^`\n]+`|\*\*[^*\n]+\*\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: text.slice(lastIndex, match.index) })
    }
    const raw = match[0]
    if (raw.startsWith('$') && raw.endsWith('$')) {
      tokens.push({ kind: 'math', value: raw.slice(1, -1) })
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ kind: 'code', value: raw.slice(1, -1) })
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ kind: 'bold', value: raw.slice(2, -2) })
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', value: text.slice(lastIndex) })
  }

  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.kind === 'math') {
          return <KaTeXBlock key={i} formula={tok.value} display={false} />
        }
        if (tok.kind === 'code') {
          return (
            <code
              key={i}
              className="mx-0.5 rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] text-sky-700 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-sky-300"
            >
              {tok.value}
            </code>
          )
        }
        if (tok.kind === 'bold') {
          return (
            <strong key={i} className="font-semibold text-slate-900 dark:text-white">
              {tok.value}
            </strong>
          )
        }
        return <Fragment key={i}>{tok.value}</Fragment>
      })}
    </>
  )
}
