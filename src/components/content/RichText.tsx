import { Fragment } from 'react'
import { KaTeXBlock } from './KaTeXBlock'

/**
 * Parses lightweight inline markdown + LaTeX tokens:
 * - `$formula$` -> inline KaTeX
 * - `` `code` `` -> inline monospace pill
 * - `**bold**` -> strong emphasis
 * - `[label](url)` -> internal hash navigation or external link
 */
function renderMathAndCode(text: string) {
  const leafTokens: Array<
    | { kind: 'text'; value: string }
    | { kind: 'math'; value: string }
    | { kind: 'code'; value: string }
  > = []
  const leafRegex = /(\$[^$\n]+\$|`[^`\n]+`)/g
  let last = 0
  let m: RegExpExecArray | null

  while ((m = leafRegex.exec(text)) !== null) {
    if (m.index > last) {
      leafTokens.push({ kind: 'text', value: text.slice(last, m.index) })
    }
    const raw = m[0]
    if (raw.startsWith('$') && raw.endsWith('$')) {
      leafTokens.push({ kind: 'math', value: raw.slice(1, -1) })
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      leafTokens.push({ kind: 'code', value: raw.slice(1, -1) })
    }
    last = leafRegex.lastIndex
  }
  if (last < text.length) {
    leafTokens.push({ kind: 'text', value: text.slice(last) })
  }

  return leafTokens.map((tok, idx) => {
    if (tok.kind === 'math') {
      return <KaTeXBlock key={idx} formula={tok.value} display={false} />
    }
    if (tok.kind === 'code') {
      return (
        <code
          key={idx}
          className="mx-0.5 rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] text-sky-700 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-sky-300"
        >
          {tok.value}
        </code>
      )
    }
    return <Fragment key={idx}>{tok.value}</Fragment>
  })
}

export function RichText({ text }: { text: string }) {
  const tokens: Array<
    | { kind: 'text'; value: string }
    | { kind: 'math'; value: string }
    | { kind: 'code'; value: string }
    | { kind: 'bold'; value: string }
    | { kind: 'link'; label: string; href: string }
  > = []

  const regex = /(\$[^$\n]+\$|`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\((?:https?:\/\/|\/|#)[^)\s\n]+\))/g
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
    } else if (raw.startsWith('[')) {
      const sep = raw.indexOf('](')
      if (sep !== -1) {
        tokens.push({
          kind: 'link',
          label: raw.slice(1, sep),
          href: raw.slice(sep + 2, -1),
        })
      } else {
        tokens.push({ kind: 'text', value: raw })
      }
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
              {renderMathAndCode(tok.value)}
            </strong>
          )
        }
        if (tok.kind === 'link') {
          const isExternal = tok.href.startsWith('http://') || tok.href.startsWith('https://')
          return (
            <a
              key={i}
              href={tok.href}
              {...(isExternal
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {
                    onClick: (e) => {
                      if (tok.href.startsWith('/')) {
                        e.preventDefault()
                        window.history.pushState(null, '', tok.href)
                        window.dispatchEvent(new PopStateEvent('popstate'))
                      }
                    },
                  })}
              className="mx-0.5 font-medium text-sky-600 underline decoration-sky-300 underline-offset-2 hover:text-sky-700 dark:text-sky-400 dark:decoration-sky-500/40 dark:hover:text-sky-300"
            >
              {tok.label}
            </a>
          )
        }
        return <Fragment key={i}>{tok.value}</Fragment>
      })}
    </>
  )
}
