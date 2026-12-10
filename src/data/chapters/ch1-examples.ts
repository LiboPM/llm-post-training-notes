// 第 1 章正文手算例子与交互动图共用的玩具数据。
// 与 src/data/chapters/code/ch1_*.py 保持逐数一致，由 scripts/verify_ch1_examples.{mjs,py} 校验。
// 本文件不能引入 '@/...' 别名或非类型模块，校验脚本会用 Node 直接加载它。

export type Vec = number[]
export type Mat = number[][]

export function dot(a: Vec, b: Vec): number {
  return a.reduce((s, x, i) => s + x * b[i], 0)
}

export function norm(a: Vec): number {
  return Math.sqrt(dot(a, a))
}

export function cosine(a: Vec, b: Vec): number {
  return dot(a, b) / (norm(a) * norm(b))
}

export function softmax(xs: number[]): number[] {
  const finite = xs.filter((x) => Number.isFinite(x))
  const m = Math.max(...finite)
  const e = xs.map((x) => (Number.isFinite(x) ? Math.exp(x - m) : 0))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}

// ---------- 1.2 BPE ----------

export const BPE_TEXTS: { text: string; freq: number }[] = [
  { text: '打开空调', freq: 5 },
  { text: '关闭空调', freq: 3 },
  { text: '打开车窗', freq: 4 },
  { text: '关闭车窗', freq: 3 },
]

export interface BpeState {
  corpus: { tokens: string[]; freq: number }[]
  pairCounts: { pair: [string, string]; count: number }[]
  vocab: string[]
  totalTokens: number
  merged?: { pair: [string, string]; count: number }
}

function countPairs(corpus: BpeState['corpus']) {
  const counts = new Map<string, { pair: [string, string]; count: number }>()
  for (const { tokens, freq } of corpus) {
    for (let i = 0; i + 1 < tokens.length; i++) {
      const key = `${tokens[i]}\u0000${tokens[i + 1]}`
      const prev = counts.get(key)
      if (prev) prev.count += freq
      else counts.set(key, { pair: [tokens[i], tokens[i + 1]], count: freq })
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)
}

/** 返回 0..numMerges 每一步的状态：第 0 步按字切分，第 k 步是完成第 k 次合并之后。 */
export function runBpe(numMerges: number): BpeState[] {
  let corpus = BPE_TEXTS.map(({ text, freq }) => ({ tokens: [...text], freq }))
  const vocab = [...new Set(BPE_TEXTS.flatMap(({ text }) => [...text]))]
  const total = (c: BpeState['corpus']) => c.reduce((s, x) => s + x.tokens.length * x.freq, 0)
  const states: BpeState[] = [
    { corpus, pairCounts: countPairs(corpus), vocab: [...vocab], totalTokens: total(corpus) },
  ]
  for (let k = 0; k < numMerges; k++) {
    const best = countPairs(corpus)[0]
    const [a, b] = best.pair
    corpus = corpus.map(({ tokens, freq }) => {
      const out: string[] = []
      for (let i = 0; i < tokens.length; i++) {
        if (i + 1 < tokens.length && tokens[i] === a && tokens[i + 1] === b) {
          out.push(a + b)
          i++
        } else out.push(tokens[i])
      }
      return { tokens: out, freq }
    })
    vocab.push(a + b)
    states.push({
      corpus,
      pairCounts: countPairs(corpus),
      vocab: [...vocab],
      totalTokens: total(corpus),
      merged: best,
    })
  }
  return states
}

// ---------- 1.2 Embedding ----------

export const EMB_VOCAB = ['猫', '狗', '汽车', '卡车', '苹果']

export const EMB_TABLE: Mat = [
  [0.9, 0.2, 0.0, 0.1],
  [0.8, 0.4, 0.1, 0.1],
  [0.0, 0.7, 0.9, 0.0],
  [0.0, 0.9, 0.8, 0.0],
  [0.0, 0.1, 0.0, 0.9],
]

/** 只为画在平面上而设的 2 维示意坐标：start 是训练前的随机位置，end 是训练后的位置。 */
export const EMB_MAP: { word: string; group: '动物' | '交通工具' | '食物'; start: [number, number]; end: [number, number] }[] = [
  { word: '猫', group: '动物', start: [0.62, -0.55], end: [-0.72, 0.62] },
  { word: '狗', group: '动物', start: [-0.35, -0.2], end: [-0.58, 0.74] },
  { word: '老虎', group: '动物', start: [0.15, 0.7], end: [-0.82, 0.42] },
  { word: '汽车', group: '交通工具', start: [-0.75, 0.55], end: [0.66, 0.6] },
  { word: '卡车', group: '交通工具', start: [0.5, 0.35], end: [0.8, 0.44] },
  { word: '自行车', group: '交通工具', start: [-0.1, -0.8], end: [0.5, 0.78] },
  { word: '苹果', group: '食物', start: [0.82, 0.05], end: [0.05, -0.68] },
  { word: '香蕉', group: '食物', start: [-0.6, -0.65], end: [-0.12, -0.8] },
  { word: '牛奶', group: '食物', start: [0.3, -0.1], end: [0.2, -0.52] },
]

// ---------- 1.3 Attention ----------

export const ATT_TOKENS = ['小猫', '喝', '牛奶']
export const ATT_Q: Mat = [
  [1, 1],
  [2, 0],
  [1, 2],
]
export const ATT_K: Mat = [
  [2, 0],
  [0, 2],
  [1, 0],
]
export const ATT_V: Mat = [
  [1, 0],
  [0, 1],
  [1, 1],
]

export interface AttentionResult {
  scores: Mat
  scaled: Mat
  masked: Mat
  weights: Mat
  output: Mat
}

export function attention(Q: Mat, K: Mat, V: Mat, causal: boolean): AttentionResult {
  const dk = Q[0].length
  const scores = Q.map((q) => K.map((k) => dot(q, k)))
  const scaled = scores.map((row) => row.map((s) => s / Math.sqrt(dk)))
  const masked = scaled.map((row, i) => row.map((s, j) => (causal && j > i ? -Infinity : s)))
  const weights = masked.map((row) => softmax(row))
  const output = weights.map((w) => V[0].map((_, c) => w.reduce((s, wj, j) => s + wj * V[j][c], 0)))
  return { scores, scaled, masked, weights, output }
}

// ---------- 1.3 RoPE ----------

export function rotate2d(v: [number, number], angle: number): [number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [c * v[0] - s * v[1], s * v[0] + c * v[1]]
}

export const ROPE_Q: [number, number] = [1, 0]
export const ROPE_K: [number, number] = [0.6, 0.8]
export const ROPE_TOY_THETA = Math.PI / 6

export function ropeDot(m: number, n: number, theta = ROPE_TOY_THETA): number {
  const q = rotate2d(ROPE_Q, m * theta)
  const k = rotate2d(ROPE_K, n * theta)
  return dot(q, k)
}

// ---------- 1.3 / 1.4 输出层 ----------

export const NEXT_TOKEN_CANDIDATES: { token: string; logit: number }[] = [
  { token: '牛奶', logit: 2.0 },
  { token: '水', logit: 1.5 },
  { token: '。', logit: 0.5 },
  { token: '汽油', logit: -1.0 },
]
