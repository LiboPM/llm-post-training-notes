import { Fragment, type ReactNode } from 'react'
import { KaTeXBlock } from './KaTeXBlock'

function navigateInternal(href: string) {
  const current = window.location.pathname + window.location.hash
  if (href !== current) {
    window.history.pushState(null, '', href)
  }
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function renderLink(label: string, href: string, key: string) {
  const isInternal = href.startsWith('/')
  return (
    <a
      key={key}
      href={href}
      target={isInternal ? undefined : '_blank'}
      rel={isInternal ? undefined : 'noopener noreferrer'}
      onClick={
        isInternal
          ? (e) => {
              e.preventDefault()
              navigateInternal(href)
            }
          : undefined
      }
      className="font-medium text-sky-700 underline decoration-sky-400/70 underline-offset-2 transition hover:text-sky-900 dark:text-sky-300 dark:decoration-sky-400/50 dark:hover:text-sky-100"
    >
      {label}
    </a>
  )
}

function renderInlineAtom(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const regex = /(\$[^$\n]+\$|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/|\/)[^)\s]+\))/g
  let last = 0
  let idx = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(<Fragment key={`${keyPrefix}-t-${idx++}`}>{text.slice(last, match.index)}</Fragment>)
    }
    const raw = match[0]
    if (raw.startsWith('$') && raw.endsWith('$')) {
      nodes.push(<KaTeXBlock key={`${keyPrefix}-m-${idx++}`} formula={raw.slice(1, -1)} display={false} />)
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="mx-0.5 rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] text-sky-700 [overflow-wrap:anywhere] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-sky-300"
        >
          {raw.slice(1, -1)}
        </code>,
      )
    } else {
      const linkMatch = /^\[([^\]\n]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)$/.exec(raw)
      if (linkMatch) {
        nodes.push(renderLink(linkMatch[1], linkMatch[2], `${keyPrefix}-l-${idx++}`))
      } else {
        nodes.push(<Fragment key={`${keyPrefix}-r-${idx++}`}>{raw}</Fragment>)
      }
    }
    last = regex.lastIndex
  }
  if (last < text.length) {
    nodes.push(<Fragment key={`${keyPrefix}-e-${idx++}`}>{text.slice(last)}</Fragment>)
  }
  return nodes
}

/**
 * Parses lightweight inline markdown + LaTeX tokens:
 * - `$formula$` -> inline KaTeX
 * - `` `code` `` -> inline monospace pill
 * - `[label](url)` -> SPA internal link (`/chapter/...`) or external target-blank link
 * - `**bold**` -> strong emphasis (allowing nested inline math/code/links)
 */
export function RichText({ text }: { text: string }) {
  const tokens: Array<
    | { kind: 'text'; value: string }
    | { kind: 'math'; value: string }
    | { kind: 'code'; value: string }
    | { kind: 'link'; label: string; href: string }
    | { kind: 'bold'; value: string }
  > = []

  const regex = /(\$[^$\n]+\$|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/|\/)[^)\s]+\)|\*\*[^*\n]+\*\*)/g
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
    } else if (raw.startsWith('[')) {
      const linkMatch = /^\[([^\]\n]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)$/.exec(raw)
      if (linkMatch) {
        tokens.push({ kind: 'link', label: linkMatch[1], href: linkMatch[2] })
      } else {
        tokens.push({ kind: 'text', value: raw })
      }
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
              className="mx-0.5 rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] text-sky-700 [overflow-wrap:anywhere] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-sky-300"
            >
              {tok.value}
            </code>
          )
        }
        if (tok.kind === 'link') {
          return renderLink(tok.label, tok.href, `lnk-${i}`)
        }
        if (tok.kind === 'bold') {
          return (
            <strong key={i} className="font-semibold text-slate-900 dark:text-white">
              {renderInlineAtom(tok.value, `b-${i}`)}
            </strong>
          )
        }
        return <Fragment key={i}>{tok.value}</Fragment>
      })}
    </>
  )
}
