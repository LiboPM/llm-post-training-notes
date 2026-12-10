export interface MtpDraftToken {
  pos: number
  token: string
  matchProb: number
}

export interface MtpPreset {
  id: string
  label: string
  desc: string
  alpha: number
  gamma: number
  draftCost: number
}

/**
 * Leviathan et al. (ICML 2023) Eq. 1:
 * Expected number of tokens generated per target forward pass when drafting
 * `gamma` tokens with i.i.d. per-token acceptance rate `alpha`.
 */
export function expectedTokens(alpha: number, gamma: number): number {
  const a = Math.max(0, Math.min(1, alpha))
  const g = Math.max(1, Math.floor(gamma))
  if (Math.abs(1 - a) < 1e-9) {
    return g + 1
  }
  return (1 - Math.pow(a, g + 1)) / (1 - a)
}

/**
 * Leviathan et al. (ICML 2023) Theorem 3.8:
 * Expected walltime speedup when one draft step costs `draftCost` (c)
 * relative to one target verification step.
 */
export function expectedSpeedup(alpha: number, gamma: number, draftCost: number): number {
  const g = Math.max(1, Math.floor(gamma))
  const c = Math.max(0, draftCost)
  return expectedTokens(alpha, g) / (g * c + 1)
}

/**
 * Probability that at least k draft tokens are accepted (k = 1..gamma).
 */
export function survivalProbs(alpha: number, gamma: number): number[] {
  const a = Math.max(0, Math.min(1, alpha))
  const g = Math.max(1, Math.floor(gamma))
  const out: number[] = []
  for (let k = 1; k <= g; k++) {
    out.push(Math.pow(a, k))
  }
  return out
}

export const MTP_PRESETS: MtpPreset[] = [
  {
    id: 'deepseek-v3',
    label: 'DeepSeek-V3 (γ=1, α=0.88)',
    desc: '单层顺序式 MTP（厂商自报第 2 个 token 接受率 85%–90%，约 1.8x TPS）',
    alpha: 0.88,
    gamma: 1,
    draftCost: 0.04,
  },
  {
    id: 'code-json',
    label: '代码 / JSON 高确定性 (γ=4, α=0.90)',
    desc: '语法模板规整，连续命中概率高，单轮可跳过多次主干前向',
    alpha: 0.9,
    gamma: 4,
    draftCost: 0.05,
  },
  {
    id: 'creative',
    label: '开放创意文本 (γ=4, α=0.55)',
    desc: '后续词分支多、接受率偏低，拉长 γ 收益递减明显',
    alpha: 0.55,
    gamma: 4,
    draftCost: 0.05,
  },
]

export const SAMPLE_DRAFT_SEQUENCE: MtpDraftToken[] = [
  { pos: 1, token: 'def', matchProb: 0.95 },
  { pos: 2, token: ' quick_sort', matchProb: 0.88 },
  { pos: 3, token: '(arr):', matchProb: 0.82 },
  { pos: 4, token: ' if len', matchProb: 0.72 },
  { pos: 5, token: '(arr) <=', matchProb: 0.61 },
  { pos: 6, token: ' 1:', matchProb: 0.52 },
]

export const CORRECTION_TOKENS = ['class', ' merge_sort', '(nums):', ' return', ' sorted', ' []']
