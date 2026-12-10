// 第 14 章《Sophon-Realtime v2 复现：把主干换成 Qwen4》共用的纯数学与形状计算函数
// 单一计算源：被交互组件与 scripts/verify_sophon.mjs 共同引用，确保正文与图表数字逐位一致。

export interface AudioPipelineShapes {
  durationSec: number
  sampleRate: number
  numSamples: number
  alignedSamples: number
  hopLength: number
  nFft: number
  melFramesIdeal: number
  melFramesAligned: number
  melBins: number
  encoderDownsample: number
  encoderFramesIdeal: number
  encoderFramesActual: number
  encoderFramesActualAligned: number
  encoderFrameMs: number
  encoderDim: number
  stackFactor: number
  stackedFramesPad: number
  stackedFramesFloor: number
  stackedFrames: number
  tokensUltravoxDefault: number
  tokensFullLength: number
  stackedFrameMs: number
  stackedDim: number
  llmHiddenDim: number
}

/**
 * 复现 djv/duplexjev_vllm/modeling_qwen3_asr_encoder.py 中的 _get_feat_extract_output_lengths
 * 每 100 帧（1 秒）chunk 经 3 层 stride=2, padding=1 卷积后输出 13 帧。
 */
export function qwen3AsrEncoderOutputLen(melFrames: number, nWindow = 50): number {
  const chunkLen = nWindow * 2
  const leave = melFrames % chunkLen
  const fullChunks = Math.floor(melFrames / chunkLen)
  if (leave === 0) return fullChunks * 13
  const f1 = Math.floor((leave - 1) / 2) + 1
  const f2 = Math.floor((f1 - 1) / 2) + 1
  const f3 = Math.floor((f2 - 1) / 2) + 1
  return f3 + fullChunks * 13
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
  const encoderDownsample = 8 // 3x stride-2 conv
  const encoderDim = 1024 // 核自 modeling_qwen3_asr_encoder.py 与 shard 1 safetensors：ln_post 后直接输出 d_model=1024
  const stackFactor = 2
  const llmHiddenDim = params.llmHiddenDim ?? 2048
  const oddFramePolicy = params.oddFramePolicy ?? 'pad'

  const numSamples = Math.round(durationSec * sampleRate)
  const alignStep = hopLength * encoderDownsample * stackFactor // 2560 samples = 16 mel frames
  const alignedSamples = Math.ceil(Math.max(numSamples, 2 * hopLength) / alignStep) * alignStep

  const melFramesIdeal = Math.round(numSamples / hopLength)
  const melFramesAligned = Math.round(alignedSamples / hopLength)

  const encoderFramesIdeal = Math.floor(melFramesIdeal / encoderDownsample)
  const encoderFramesActual = qwen3AsrEncoderOutputLen(melFramesIdeal)
  const encoderFramesActualAligned = qwen3AsrEncoderOutputLen(melFramesAligned)
  const encoderFrameMs = (hopLength / sampleRate) * encoderDownsample * 1000 // 80ms (理想口径)

  const stackedFramesPad = Math.ceil(encoderFramesIdeal / stackFactor)
  const stackedFramesFloor = Math.floor(encoderFramesIdeal / stackFactor)
  const stackedFrames = oddFramePolicy === 'pad' ? stackedFramesPad : stackedFramesFloor
  const tokensUltravoxDefault = Math.ceil(melFramesAligned / (encoderDownsample * stackFactor))
  const tokensFullLength = Math.ceil(encoderFramesActual / stackFactor)
  const stackedFrameMs = encoderFrameMs * stackFactor // 160ms
  const stackedDim = encoderDim * stackFactor // 1024 * 2 = 2048

  return {
    durationSec,
    sampleRate,
    numSamples,
    alignedSamples,
    hopLength,
    nFft,
    melFramesIdeal,
    melFramesAligned,
    melBins,
    encoderDownsample,
    encoderFramesIdeal,
    encoderFramesActual,
    encoderFramesActualAligned,
    encoderFrameMs,
    encoderDim,
    stackFactor,
    stackedFramesPad,
    stackedFramesFloor,
    stackedFrames,
    tokensUltravoxDefault,
    tokensFullLength,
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
 * 核实后的 Ultravox / Sophon v2 投影器参数量（无 bias，含 ln_pre 与 ln_mid 两个 RMSNorm）：
 * RMSNorm(dimIn) -> linear_1(dimIn -> hiddenSize) -> chunk(2) SwiGLU -> RMSNorm(hiddenSize/2) -> linear_2(hiddenSize/2 -> dimOut)
 */
export function ultravoxSwigluParams(
  dimIn: number,
  hiddenSize: number,
  dimOut: number,
  includeNorms = true,
): number {
  const mid = hiddenSize / 2
  const linearParams = dimIn * hiddenSize + mid * dimOut
  const normParams = includeNorms ? dimIn + mid : 0
  return linearParams + normParams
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
