// 校验第 13 章（MTP）：
// 1. 投机解码期望产出与加速比公式（src/lib/mtpMath.ts）数值精度
// 2. ch13-mtp.ts 全部块级与行内 KaTeX 公式可严格渲染（throwOnError: true）
// 3. ch13-mtp.ts、MtpSpeculativeAnim.tsx 与 docs/ch13-mtp-sources.md 不含破折号“——”
// 运行：node scripts/verify_mtp.mjs
import fs from 'node:fs'
import path from 'node:path'
import katex from 'katex'
import { expectedSpeedup, expectedTokens, survivalProbs } from '../src/lib/mtpMath.ts'

const root = path.resolve(import.meta.dirname, '..')
const errors = []
const check = (cond, msg) => {
  if (!cond) errors.push(msg)
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol

// 1. Math verification
check(close(expectedTokens(0.88, 1), 1.88), `expectedTokens(0.88, 1) = ${expectedTokens(0.88, 1)}`)
check(close(expectedTokens(1.0, 4), 5.0), `expectedTokens(1.0, 4) = ${expectedTokens(1.0, 4)}`)
check(close(expectedTokens(0.0, 4), 1.0), `expectedTokens(0.0, 4) = ${expectedTokens(0.0, 4)}`)
check(
  close(expectedTokens(0.5, 3), 1 + 0.5 + 0.25 + 0.125),
  `expectedTokens(0.5, 3) = ${expectedTokens(0.5, 3)}`,
)
check(
  close(expectedSpeedup(0.88, 1, 0.04), 1.88 / 1.04),
  `expectedSpeedup(0.88, 1, 0.04) = ${expectedSpeedup(0.88, 1, 0.04)}`,
)
const surv = survivalProbs(0.5, 3)
check(
  surv.length === 3 && close(surv[0], 0.5) && close(surv[1], 0.25) && close(surv[2], 0.125),
  `survivalProbs(0.5, 3) = ${JSON.stringify(surv)}`,
)

// 2. Check no em-dash ("——") in new Ch13 files
const filesToCheckNoEmDash = [
  'src/data/chapters/ch13-mtp.ts',
  'src/components/interactives/MtpSpeculativeAnim.tsx',
  'src/lib/mtpMath.ts',
  'docs/ch13-mtp-sources.md',
]
for (const rel of filesToCheckNoEmDash) {
  const txt = fs.readFileSync(path.join(root, rel), 'utf8')
  const matches = txt.match(/——/g)
  check(!matches, `${rel} 包含 ${matches?.length ?? 0} 处破折号“——”`)
}

// 3. Strict KaTeX rendering on ch13-mtp.ts
const { ch13Mtp } = await import('../src/data/chapters/ch13-mtp.ts')
let formulaCount = 0
const renderMath = (tex, displayMode, where) => {
  formulaCount++
  try {
    katex.renderToString(tex, { displayMode, throwOnError: true })
  } catch (e) {
    errors.push(`KaTeX 渲染失败 (${where}): ${tex} -> ${e.message}`)
  }
}

const scanInlineMath = (str, where) => {
  if (typeof str !== 'string') return
  const re = /\$([^$]+)\$/g
  let m
  while ((m = re.exec(str)) !== null) {
    renderMath(m[1], false, where)
  }
}

for (const sec of ch13Mtp.sections) {
  scanInlineMath(sec.title, `${sec.id}.title`)
  scanInlineMath(sec.summary, `${sec.id}.summary`)
  for (const [bi, block] of sec.blocks.entries()) {
    const where = `${sec.id}.blocks[${bi}](${block.type})`
    if (block.type === 'math') {
      renderMath(block.formula, true, where)
      scanInlineMath(block.explanation, `${where}.explanation`)
    } else if (block.type === 'prose') {
      block.paragraphs.forEach((p, i) => scanInlineMath(p, `${where}.p[${i}]`))
    } else if (block.type === 'fable') {
      block.story.forEach((p, i) => scanInlineMath(p, `${where}.story[${i}]`))
      scanInlineMath(block.takeaway, `${where}.takeaway`)
    } else if (block.type === 'bullets') {
      scanInlineMath(block.title, `${where}.title`)
      block.items.forEach((it, i) => {
        scanInlineMath(it.label, `${where}.items[${i}].label`)
        scanInlineMath(it.detail, `${where}.items[${i}].detail`)
      })
    } else if (block.type === 'callout') {
      block.body.forEach((p, i) => scanInlineMath(p, `${where}.body[${i}]`))
    } else if (block.type === 'table') {
      scanInlineMath(block.title, `${where}.title`)
      block.rows.forEach((row, r) => row.forEach((cell, c) => scanInlineMath(cell, `${where}[${r}][${c}]`)))
      scanInlineMath(block.note, `${where}.note`)
    }
  }
}

if (errors.length > 0) {
  console.error('verify_mtp.mjs 校验失败：')
  errors.forEach((e) => console.error(' -', e))
  process.exit(1)
}

console.log(`verify_mtp.mjs 校验通过：数学公式、无破折号检查与 ${formulaCount} 处 KaTeX 渲染全部无误。`)
