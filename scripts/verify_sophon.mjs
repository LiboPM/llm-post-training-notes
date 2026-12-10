// 校验第 14 章（Sophon-Realtime v2 换主干 Qwen4）：
// 1. 音频维度计算、SwiGLU 参数量、SiLU/ReLU 与 KL 散度公式（src/lib/sophonMath.ts）数值精度
// 2. ch14-sophon-qwen4.ts 全部块级与行内 KaTeX 公式可严格渲染（throwOnError: true）
// 3. 第 14 章全部新增文件与 docs/ch14-sophon-sources.md 不含破折号“——”
// 运行：node scripts/verify_sophon.mjs
import fs from 'node:fs'
import path from 'node:path'
import katex from 'katex'
import {
  computeAudioPipelineShapes,
  crossEntropyOneHot,
  klDivergence,
  relu,
  silu,
  standardSwigluParams,
  ultravoxSwigluParams,
} from '../src/lib/sophonMath.ts'

const root = path.resolve(import.meta.dirname, '..')
const errors = []
const check = (cond, msg) => {
  if (!cond) errors.push(msg)
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol

// 1. Math & pipeline shape verification (10s standard example)
const s10Pad = computeAudioPipelineShapes({
  durationSec: 10,
  melBins: 128,
  llmHiddenDim: 2048,
  oddFramePolicy: 'pad',
})
check(s10Pad.numSamples === 160000, `10s samples = ${s10Pad.numSamples}`)
check(s10Pad.melFrames === 1000, `10s melFrames = ${s10Pad.melFrames}`)
check(s10Pad.encoderFrames === 125, `10s encoderFrames = ${s10Pad.encoderFrames}`)
check(s10Pad.stackedFrames === 63, `10s stackedFrames (pad) = ${s10Pad.stackedFrames}`)
check(s10Pad.stackedDim === 4096, `stackedDim = ${s10Pad.stackedDim}`)

const s10Floor = computeAudioPipelineShapes({
  durationSec: 10,
  melBins: 128,
  llmHiddenDim: 2048,
  oddFramePolicy: 'floor',
})
check(s10Floor.stackedFrames === 62, `10s stackedFrames (floor) = ${s10Floor.stackedFrames}`)

// SwiGLU parameter counts
check(
  ultravoxSwigluParams(4096, 16384, 5120) === 109051904,
  `ultravox(5120) = ${ultravoxSwigluParams(4096, 16384, 5120)}`,
)
check(
  ultravoxSwigluParams(4096, 16384, 2048) === 83886080,
  `ultravox(2048) = ${ultravoxSwigluParams(4096, 16384, 2048)}`,
)
check(
  standardSwigluParams(4096, 16384, 2048) === 167772160,
  `standard(2048) = ${standardSwigluParams(4096, 16384, 2048)}`,
)

// SiLU vs ReLU & KL
check(close(silu(0), 0), `silu(0) = ${silu(0)}`)
check(silu(-1.28) < -0.27 && silu(-1.28) > -0.29, `silu(-1.28) = ${silu(-1.28)}`)
check(relu(-1.28) === 0 && relu(2.5) === 2.5, `relu check failed`)
check(close(klDivergence([0.5, 0.5], [0.5, 0.5]), 0), `KL(p||p) != 0`)
check(klDivergence([0.8, 0.2], [0.5, 0.5]) > 0, `KL(p||q) <= 0`)
check(close(crossEntropyOneHot([0.5, 0.5], 0), Math.log(2)), `CE check failed`)

// 2. Check no em-dash ("——") in new Ch14 files
const filesToCheckNoEmDash = [
  'src/data/chapters/ch14-sophon-qwen4.ts',
  'src/lib/sophonMath.ts',
  'src/components/interactives/SophonAudioPipelineAnim.tsx',
  'src/components/interactives/SophonSwigluAnim.tsx',
  'src/components/interactives/SophonDistillationAnim.tsx',
  'src/components/interactives/SophonPlaceholderSwapAnim.tsx',
  'docs/ch14-sophon-sources.md',
]
for (const rel of filesToCheckNoEmDash) {
  const txt = fs.readFileSync(path.join(root, rel), 'utf8')
  const matches = txt.match(/——/g)
  check(!matches, `${rel} 包含 ${matches?.length ?? 0} 处破折号“——”`)
}

// 3. Strict KaTeX rendering on ch14-sophon-qwen4.ts
const { ch14SophonQwen4 } = await import('../src/data/chapters/ch14-sophon-qwen4.ts')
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

for (const sec of ch14SophonQwen4.sections) {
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
  console.error('verify_sophon.mjs 校验失败：')
  errors.forEach((e) => console.error(' -', e))
  process.exit(1)
}

console.log(`verify_sophon.mjs 校验通过：维度/参数量公式、无破折号检查与 ${formulaCount} 处 KaTeX 渲染全部无误。`)
