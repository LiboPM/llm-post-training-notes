// 校验第 1 章：交互动图共用数据（ch1-examples.ts）的计算结果、正文中引用的数字、
// 全部 KaTeX 公式可无错误渲染，以及新写正文不使用“——”作标点。
// 运行：node scripts/verify_ch1_examples.mjs（需 Node 22.18+，原生 TypeScript 类型剥离）
import fs from 'node:fs'
import path from 'node:path'
import katex from 'katex'
import {
  ATT_K,
  ATT_Q,
  ATT_V,
  EMB_MAP,
  EMB_TABLE,
  EMB_VOCAB,
  NEXT_TOKEN_CANDIDATES,
  attention,
  cosine,
  ropeDot,
  rotate2d,
  runBpe,
  softmax,
} from '../src/data/chapters/ch1-examples.ts'

const root = path.resolve(import.meta.dirname, '..')
const chapterSrc = fs.readFileSync(path.join(root, 'src/data/chapters/ch1-foundations.ts'), 'utf8')
const errors = []
const check = (cond, msg) => {
  if (!cond) errors.push(msg)
}
const close = (a, b, tol = 5e-4) => Math.abs(a - b) <= tol
const r3 = (x) => x.toFixed(3)

// 1. BPE
const states = runBpe(4)
const merges = states.slice(1).map((s) => `${s.merged.pair.join('+')}:${s.merged.count}`)
check(
  JSON.stringify(merges) === JSON.stringify(['打+开:9', '空+调:8', '车+窗:7', '关+闭:6']),
  `BPE 合并顺序不符：${merges}`,
)
check(
  JSON.stringify(states.map((s) => s.totalTokens)) === JSON.stringify([60, 51, 43, 36, 30]),
  `BPE 总 token 数不符：${states.map((s) => s.totalTokens)}`,
)
check(
  JSON.stringify(states.map((s) => s.vocab.length)) === JSON.stringify([8, 9, 10, 11, 12]),
  'BPE 词表大小不符',
)
for (const s of states.slice(1)) {
  const top = s.pairCounts[0]?.count
  const second = s.pairCounts[1]?.count
  check(top !== second, 'BPE 出现并列第一，例子会因实现不同而产生歧义')
}
const ids = states[4].vocab
check(ids.indexOf('打开') === 8 && ids.indexOf('空调') === 9, '玩具词表中“打开”“空调”的编号应为 8、9')

// 2. Embedding
const E = (w) => EMB_TABLE[EMB_VOCAB.indexOf(w)]
const cosPairs = [
  ['猫', '狗', 0.96],
  ['汽车', '卡车', 0.98],
  ['猫', '汽车', 0.13],
  ['猫', '苹果', 0.13],
]
for (const [a, b, v] of cosPairs) {
  check(close(cosine(E(a), E(b)), v, 0.005), `cos(${a},${b}) = ${cosine(E(a), E(b))}，正文写的是 ${v}`)
}
const h = [0.85, 0.3, 0.05, 0.1]
const tied = EMB_TABLE.map((row) => row.reduce((s, x, i) => s + x * h[i], 0))
const tiedExpect = [0.835, 0.815, 0.255, 0.31, 0.12]
tied.forEach((v, i) => check(close(v, tiedExpect[i]), `权重共享 logits[${EMB_VOCAB[i]}] = ${v}`))
for (const p of EMB_MAP) {
  const sameGroup = EMB_MAP.filter((q) => q.word !== p.word)
    .map((q) => ({ q, d: Math.hypot(q.end[0] - p.end[0], q.end[1] - p.end[1]) }))
    .sort((a, b) => a.d - b.d)[0]
  check(sameGroup.q.group === p.group, `词语地图：训练后离「${p.word}」最近的应是同类词，实际是 ${sameGroup.q.word}`)
}

// 3. Attention
const masked = attention(ATT_Q, ATT_K, ATT_V, true)
const unmasked = attention(ATT_Q, ATT_K, ATT_V, false)
check(JSON.stringify(masked.scores) === JSON.stringify([[2, 2, 1], [4, 0, 2], [2, 4, 1]]), '打分矩阵不符')
const expectW = [
  [1, 0, 0],
  [0.944, 0.056, 0],
  [0.178, 0.734, 0.088],
]
masked.weights.forEach((row, i) => row.forEach((v, j) => check(close(v, expectW[i][j]), `掩码权重[${i}][${j}] = ${v}`)))
check(close(masked.output[2][0], 0.266) && close(masked.output[2][1], 0.822), `“牛奶”输出 = ${masked.output[2]}`)
const noMaskRow = unmasked.weights[1].map(r3).join(',')
check(noMaskRow === '0.768,0.045,0.187', `“喝”不加掩码权重 = ${noMaskRow}`)
const exps = masked.scaled[2].map((s) => Math.exp(s))
check(exps.map(r3).join(',') === '4.113,16.919,2.028', `e^x = ${exps.map(r3)}`)
check(close(exps.reduce((a, b) => a + b, 0), 23.06, 0.005), 'e^x 之和应约为 23.06')

// 4. Softmax 饱和与输出层例子
check(softmax([2, 1, 0]).map(r3).join(',') === '0.665,0.245,0.090', 'softmax([2,1,0])')
const sat = softmax([16, 8, 0])
check(sat[0].toFixed(5) === '0.99966' && sat[1].toFixed(5) === '0.00034', `softmax([16,8,0]) = ${sat}`)
const probs = softmax(NEXT_TOKEN_CANDIDATES.map((c) => c.logit)).map(r3).join(',')
check(probs === '0.532,0.323,0.119,0.026', `下一个词概率 = ${probs}`)
check(close(-Math.log(0.532), 0.631, 0.001), '-ln 0.532')

// 5. RoPE
const r30 = rotate2d([1, 0], Math.PI / 6)
check(close(r30[0], 0.866) && close(r30[1], 0.5), '[1,0] 转 30°')
const r90 = rotate2d([1, 0], Math.PI / 2)
check(close(r90[0], 0) && close(r90[1], 1), '[1,0] 转 90°')
check(ropeDot(2, 1).toFixed(4) === '0.9196', `ropeDot(2,1) = ${ropeDot(2, 1)}`)
check(ropeDot(5, 4).toFixed(4) === '0.9196', `ropeDot(5,4) = ${ropeDot(5, 4)}`)
check(ropeDot(1, 2).toFixed(4) === '0.1196', `ropeDot(1,2) = ${ropeDot(1, 2)}`)
for (let s = 0; s < 8; s++) check(close(ropeDot(2 + s, 1 + s), ropeDot(2, 1), 1e-9), `平移 ${s} 后打分应不变`)

// 6. 正文必须引用与上面一致的数字
const mustAppear = [
  '0.0036', '0.105', '0.511', '4.605', '60', '51', '43', '36', '30',
  '0.96', '0.98', '0.13', '0.835', '0.815', '0.31', '0.255', '0.12',
  '[0.178, 0.734, 0.088]', '[0.266, 0.822]', '[1.414, 2.828, 0.707]', '4.113', '16.919', '2.028', '23.06',
  '[0.768, 0.045, 0.187]', '[0.944, 0.056, 0]', '[0.665, 0.245, 0.090]', '[0.99966, 0.00034, 0.0000001]',
  '[0.802, 0.599]', '0.9196', '0.1196', '[0.866, 0.5]', '[0.849, 1.131]', '3.536',
  '0.532、0.323、0.119、0.026', '0.63', '9.96', '9.27',
]
for (const s of mustAppear) check(chapterSrc.includes(s), `正文缺少数字 ${s}`)

// 7. 不使用“——”作标点
check(!chapterSrc.includes('——'), '第 1 章正文中出现了“——”')
const audit = path.join(root, 'docs/beginner-audit.md')
if (fs.existsSync(audit)) check(!fs.readFileSync(audit, 'utf8').includes('——'), 'docs/beginner-audit.md 中出现了“——”')

// 8. KaTeX：把第 1 章所有单引号字符串取出，块级公式与行内 $...$ 全部严格渲染
let formulaCount = 0
const literalRe = /(formula:\s*)?'((?:[^'\\\n]|\\.)*)'/g
const renderOrError = (tex, displayMode, where) => {
  formulaCount++
  try {
    katex.renderToString(tex, { displayMode, throwOnError: true, strict: false })
  } catch (e) {
    errors.push(`KaTeX 渲染失败（${where}）：${tex}\n  ${e.message}`)
  }
}
for (const m of chapterSrc.matchAll(literalRe)) {
  const value = Function(`"use strict"; return '${m[2]}'`)()
  if (m[1]) {
    renderOrError(value, true, 'formula')
  } else {
    for (const im of value.matchAll(/\$([^$\n]+)\$/g)) renderOrError(im[1], false, 'inline')
  }
}
check(formulaCount > 60, `只找到 ${formulaCount} 处公式，提取逻辑可能失效`)

if (errors.length) {
  console.error(`第 1 章校验失败（${errors.length} 项）：\n- ${errors.join('\n- ')}`)
  process.exit(1)
}
console.log(`第 1 章校验通过：BPE / Embedding / Attention / RoPE / Softmax 数字一致，${mustAppear.length} 个正文数字均已核对，${formulaCount} 处 KaTeX 公式严格渲染 0 错误。`)
