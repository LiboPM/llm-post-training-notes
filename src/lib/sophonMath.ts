// 第 14 章《Sophon-Realtime v2 复现：把主干换成 Qwen4》共用的纯数学与形状计算函数
// 单一计算源：被交互组件与 scripts/verify_sophon.mjs 共同引用，确保正文与图表数字逐位一致。

export interface AudioPipelineShapes {
  durationSec: number
  sampleRate: number
  numSamples: number
  hopLength: number
  nFft: number
  melFrames: number
  melBins: number
  encoderDownsample: number
  encoderFrames: number
  encoderFrameMs: number
  encoderDim: number
  stackFactor: number
  stackedFramesPad: number
  stackedFramesFloor: number
  stackedFrames: number
  stackedFrameMs: number
  stackedDim: number
  llmHiddenDim: number
}

export function computeAudioPipelineShapes(params: {
  durationSec: number
  melBins?: number
  llmHiddenDim?: number
  oddFramePolicy?: 'pad' | 'floor'
}): AudioPipelineShapes {
  const durationSec = Math.max(0.5, Math.min(30, params.durationSec))
  const sampleRate = 16000
  const hopLength = 160 // 10ms frame shift at 16kHz -> 100 frames/s
  const nFft = 400 // 25ms window at 16kHz
  const melBins = params.melBins ?? 128
  const encoderDownsample = 8 // 3x stride-2 conv -> 8x downsampling (12.5 Hz)
  const encoderDim = 2048 // Qwen3-ASR 24-layer encoder output_dim (from Sophon thinker/config.json)
  const stackFactor = 2
  const llmHiddenDim = params.llmHiddenDim ?? 2048
  const oddFramePolicy = params.oddFramePolicy ?? 'pad'

  const numSamples = Math.round(durationSec * sampleRate)
  const melFrames = Math.round(numSamples / hopLength)
  const encoderFrames = Math.floor(melFrames / encoderDownsample)
  const encoderFrameMs = (hopLength / sampleRate) * encoderDownsample * 1000 // 80ms

  const stackedFramesPad = Math.ceil(encoderFrames / stackFactor)
  const stackedFramesFloor = Math.floor(encoderFrames / stackFactor)
  const stackedFrames = oddFramePolicy === 'pad' ? stackedFramesPad : stackedFramesFloor
  const stackedFrameMs = encoderFrameMs * stackFactor // 160ms
  const stackedDim = encoderDim * stackFactor // 4096

  return {
    durationSec,
    sampleRate,
    numSamples,
    hopLength,
    nFft,
    melFrames,
    melBins,
    encoderDownsample,
    encoderFrames,
    encoderFrameMs,
    encoderDim,
    stackFactor,
    stackedFramesPad,
    stackedFramesFloor,
    stackedFrames,
    stackedFrameMs,
    stackedDim,
    llmHiddenDim,
  }
}

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x))
}

export function silu(x: number): number {
  return x * sigmoid(x)
}

export function siluDeriv(x: number): number {
  const s = sigmoid(x)
  return s * (1 + x * (1 - s))
}

export function relu(x: number): number {
  return x > 0 ? x : 0
}

/**
 * 计算 Ultravox 风格 SwiGLU 连接层参数量（不含极小的 RMSNorm 权重）：
 * linear_1: dimIn -> hiddenSize（SwiGLU 将 hiddenSize 对半拆成 gate 与 up）
 * linear_2: (hiddenSize / 2) -> dimOut
 */
export function ultravoxSwigluParams(
  dimIn: number,
  hiddenSize: number,
  dimOut: number,
): number {
  return dimIn * hiddenSize + (hiddenSize / 2) * dimOut
}

/**
 * 标准三矩阵 SwiGLU FFN 参数量（W_gate、W_up 均为 dimIn -> dFf，W_down 为 dFf -> dimOut）
 */
export function standardSwigluParams(dimIn: number, dFf: number, dimOut: number): number {
  return dimIn * dFf * 2 + dFf * dimOut
}

/**
 * 离散概率分布的前向 KL 散度：KL(P || Q) = sum_i P_i * ln(P_i / Q_i)
 */
export function klDivergence(p: number[], q: number[]): number {
  let sum = 0
  for (let i = 0; i < p.length; i++) {
    const pi = p[i]
    const qi = Math.max(q[i], 1e-12)
    if (pi > 0) {
      sum += pi * Math.log(pi / qi)
    }
  }
  return sum
}

/**
 * 交叉熵（给定 one-hot 目标索引 targetIdx）：-ln(Q[targetIdx])
 */
export function crossEntropyOneHot(q: number[], targetIdx: number): number {
  return -Math.log(Math.max(q[targetIdx], 1e-12))
}
