import { useMemo, useState } from 'react'
import { AnimationStage } from './AnimationStage'
import {
  relu,
  sigmoid,
  silu,
  siluDeriv,
  standardSwigluParams,
  ultravoxSwigluParams,
} from '@/lib/sophonMath'
import { cn } from '@/lib/utils'

function buildCurvePath(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  width: number,
  height: number,
  pad: number,
): string {
  const pts: string[] = []
  const steps = 120
  for (let i = 0; i <= steps; i++) {
    const x = xMin + (i / steps) * (xMax - xMin)
    const y = fn(x)
    const px = pad + ((x - xMin) / (xMax - xMin)) * (width - 2 * pad)
    const py = height - pad - ((y - yMin) / (yMax - yMin)) * (height - 2 * pad)
    pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`)
  }
  return pts.join(' ')
}

const X_MIN = -5
const X_MAX = 5
const Y_MIN = -1.2
const Y_MAX = 5.2
const SVG_W = 360
const SVG_H = 210
const SVG_PAD = 28

export function SophonSwigluAnim() {
  const [step, setStep] = useState(3)
  const [probeX, setProbeX] = useState(-1.28)
  const [targetDim, setTargetDim] = useState<2048 | 5120>(2048)

  const toSvgX = (x: number) => SVG_PAD + ((x - X_MIN) / (X_MAX - X_MIN)) * (SVG_W - 2 * SVG_PAD)
  const toSvgY = (y: number) => SVG_H - SVG_PAD - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (SVG_H - 2 * SVG_PAD)

  const reluPath = useMemo(
    () => buildCurvePath(relu, X_MIN, X_MAX, Y_MIN, Y_MAX, SVG_W, SVG_H, SVG_PAD),
    [],
  )
  const siluPath = useMemo(
    () => buildCurvePath(silu, X_MIN, X_MAX, Y_MIN, Y_MAX, SVG_W, SVG_H, SVG_PAD),
    [],
  )

  const probeRelu = relu(probeX)
  const probeSilu = silu(probeX)
  const probeSig = sigmoid(probeX)
  const probeDeriv = siluDeriv(probeX)

  const ultravoxParamsQwen4 = ultravoxSwigluParams(4096, 16384, 2048)
  const ultravoxParamsQwen38 = ultravoxSwigluParams(4096, 16384, 5120)
  const standardParamsQwen4 = standardSwigluParams(4096, 16384, 2048)

  const activeHighlight = (idx: number) =>
    step === idx
      ? 'stroke-sky-600 dark:stroke-sky-400 stroke-[2.5]'
      : 'stroke-slate-300 dark:stroke-slate-700 stroke-[1.5]'

  return (
    <AnimationStage
      title="SwiGLU 连接层结构与 SiLU / ReLU 激活曲线对比"
      subtitle="左侧拆解“阀门（Gate）× 水流（Up）”的双路结构，右侧拖动 x 观察 SiLU 为什么比 ReLU 更平滑。"
      stepLabels={[
        '1. 输入拼接特征 x (4096)',
        '2. Gate 路：Linear + SiLU（阀门）',
        '3. Up 路与逐元素相乘 ⊙',
        '4. Down 投影到 LLM 维度',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left: SwiGLU Structure SVG */}
          <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                SwiGLU 连接层数据流（LLaMA / Qwen 同款 FFN 结构）
              </span>
              <div className="flex gap-1">
                {([2048, 5120] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setTargetDim(d)}
                    className={cn(
                      'rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold cursor-pointer',
                      targetDim === d
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
                    )}
                  >
                    输出 {d}
                  </button>
                ))}
              </div>
            </div>

            <svg
              viewBox="0 0 380 230"
              className="w-full h-auto"
              role="img"
              aria-label="SwiGLU 结构示意图"
            >
              {/* Input x */}
              <rect
                x="14"
                y="90"
                width="68"
                height="48"
                rx="10"
                className={cn(
                  'fill-sky-50 dark:fill-sky-950/60',
                  activeHighlight(0),
                )}
              />
              <text x="48" y="110" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-bold">
                输入 x
              </text>
              <text x="48" y="126" textAnchor="middle" className="fill-sky-700 dark:fill-sky-300 text-[10px] font-mono">
                4096 维
              </text>

              {/* Split arrows */}
              <path d="M82 114 L104 114 L104 52 L120 52" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />
              <path d="M82 114 L104 114 L104 176 L120 176" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />

              {/* Gate branch */}
              <rect
                x="120"
                y="22"
                width="108"
                height="60"
                rx="10"
                className={cn(
                  'fill-amber-50 dark:fill-amber-950/50',
                  activeHighlight(1),
                )}
              />
              <text x="174" y="42" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[10px] font-bold">
                Gate 路（阀门）
              </text>
              <text x="174" y="58" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono">
                SiLU(W_g · x)
              </text>
              <text x="174" y="73" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px]">
                决定哪些特征放行
              </text>

              {/* Up branch */}
              <rect
                x="120"
                y="146"
                width="108"
                height="60"
                rx="10"
                className={cn(
                  'fill-indigo-50 dark:fill-indigo-950/50',
                  activeHighlight(2),
                )}
              />
              <text x="174" y="166" textAnchor="middle" className="fill-indigo-800 dark:fill-indigo-300 text-[10px] font-bold">
                Up 路（水流）
              </text>
              <text x="174" y="182" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono">
                W_u · x
              </text>
              <text x="174" y="197" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px]">
                线性升维承载信息
              </text>

              {/* Multiply node */}
              <path d="M228 52 L254 52 L254 96" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />
              <path d="M228 176 L254 176 L254 132" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />
              <circle
                cx="254"
                cy="114"
                r="18"
                className={cn(
                  'fill-violet-50 dark:fill-violet-950/60',
                  activeHighlight(2),
                )}
              />
              <text x="254" y="119" textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-[16px] font-bold">
                ⊙
              </text>
              <text x="254" y="146" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px]">
                逐元素相乘
              </text>

              {/* Arrow to Down */}
              <path d="M272 114 L294 114" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />

              {/* Down projection */}
              <rect
                x="294"
                y="82"
                width="74"
                height="64"
                rx="10"
                className={cn(
                  'fill-emerald-50 dark:fill-emerald-950/60',
                  activeHighlight(3),
                )}
              />
              <text x="331" y="102" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-bold">
                Down 投影
              </text>
              <text x="331" y="118" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono">
                W_down
              </text>
              <text x="331" y="135" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[10px] font-mono font-bold">
                → {targetDim} 维
              </text>
            </svg>
            <div className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              Ultravox 工程实现把 W_g 与 W_u 合并成一层 <code className="font-mono">linear_1 (4096 → 16384)</code>，随后 <code className="font-mono">chunk(2)</code> 切成两路各 8192 维，再经 <code className="font-mono">ln_mid</code> 与 <code className="font-mono">linear_2 (8192 → {targetDim})</code>。
            </div>
          </div>

          {/* Right: SiLU vs ReLU Curve */}
          <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                SiLU(x) = x · σ(x) 与 ReLU(x) 曲线对比
              </span>
              <div className="flex items-center gap-3 text-[10px]">
                <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-sky-500" /> SiLU
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-amber-500" /> ReLU
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-auto"
              role="img"
              aria-label="SiLU 与 ReLU 激活函数曲线对比"
            >
              {/* Axes */}
              <line
                x1={SVG_PAD}
                y1={toSvgY(0)}
                x2={SVG_W - SVG_PAD}
                y2={toSvgY(0)}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <line
                x1={toSvgX(0)}
                y1={SVG_PAD}
                x2={toSvgX(0)}
                y2={SVG_H - SVG_PAD}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              {/* Tick labels */}
              {[-4, -2, 0, 2, 4].map((t) => (
                <text
                  key={t}
                  x={toSvgX(t)}
                  y={toSvgY(0) + 13}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  {t}
                </text>
              ))}
              {[2, 4].map((t) => (
                <text
                  key={t}
                  x={toSvgX(0) - 8}
                  y={toSvgY(t) + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  {t}
                </text>
              ))}

              {/* Curves */}
              <path d={reluPath} fill="none" className="stroke-amber-500" strokeWidth="2" strokeDasharray="5 3" />
              <path d={siluPath} fill="none" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.5" />

              {/* Probe guide line */}
              <line
                x1={toSvgX(probeX)}
                y1={SVG_PAD}
                x2={toSvgX(probeX)}
                y2={SVG_H - SVG_PAD}
                className="stroke-slate-400/70"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle cx={toSvgX(probeX)} cy={toSvgY(probeRelu)} r="4" className="fill-amber-500" />
              <circle cx={toSvgX(probeX)} cy={toSvgY(probeSilu)} r="4.5" className="fill-sky-600 dark:fill-sky-400" />
            </svg>

            {/* Probe slider */}
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-300">拖动探针观察负半轴与零点平滑度：</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">x = {probeX.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-4.5}
                max={4.5}
                step={0.02}
                value={probeX}
                onChange={(e) => setProbeX(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400">ReLU(x)</div>
                  <div className="font-mono font-bold text-amber-600 dark:text-amber-400">{probeRelu.toFixed(3)}</div>
                </div>
                <div className="rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400">SiLU(x)</div>
                  <div className="font-mono font-bold text-sky-600 dark:text-sky-400">{probeSilu.toFixed(3)}</div>
                </div>
                <div className="rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400">门控 σ(x)</div>
                  <div className="font-mono font-bold text-slate-700 dark:text-slate-200">{probeSig.toFixed(3)}</div>
                </div>
                <div className="rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-900">
                  <div className="text-[10px] text-slate-400">SiLU&apos;(x) 梯度</div>
                  <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{probeDeriv.toFixed(3)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Parameter Count Comparison Strip */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="text-[11px] font-semibold text-slate-500">原版 Sophon v2（Ultravox 口径）</div>
            <div className="mt-1 font-mono text-sm font-extrabold text-slate-900 dark:text-white">
              {(ultravoxParamsQwen38 / 1e6).toFixed(1)}M（约 1.09 亿）
            </div>
            <div className="mt-1 font-mono text-[10px] text-slate-500">
              4096×16384 + 8192×5120
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              换 Qwen4（沿用 Ultravox chunk 拆半）
            </div>
            <div className="mt-1 font-mono text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
              {(ultravoxParamsQwen4 / 1e6).toFixed(1)}M（约 0.84 亿）
            </div>
            <div className="mt-1 font-mono text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
              4096×16384 + 8192×2048
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              换 Qwen4（标准 3 矩阵 d_ff=16384）
            </div>
            <div className="mt-1 font-mono text-sm font-extrabold text-amber-800 dark:text-amber-200">
              {(standardParamsQwen4 / 1e6).toFixed(1)}M（约 1.68 亿）
            </div>
            <div className="mt-1 font-mono text-[10px] text-amber-700/80 dark:text-amber-300/80">
              4096×16384×2 + 16384×2048
            </div>
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
