import { useMemo, useState } from 'react'
import { AnimationStage } from './AnimationStage'
import {
  relu,
  sigmoid,
  silu,
  siluDeriv,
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

  const paramsQwen38 = ultravoxSwigluParams(2048, 16384, 5120, true)
  const paramsQwen4 = ultravoxSwigluParams(2048, 16384, 2048, true)

  const activeHighlight = (idx: number) =>
    step === idx
      ? 'stroke-sky-600 dark:stroke-sky-400 stroke-[2.5]'
      : 'stroke-slate-300 dark:stroke-slate-700 stroke-[1.5]'

  return (
    <AnimationStage
      title="SwiGLU 投影器实际结构与 SiLU / ReLU 激活曲线对比"
      subtitle="左侧按实测权重展示“单 Linear 输出 16384 再切两半”结构，右侧拖动 x 观察 SiLU 与 ReLU 曲线差异。"
      stepLabels={[
        '1. 输入拼帧特征 x (2048) + RMSNorm',
        '2. 单层 Linear (2048 → 16384, 无 bias)',
        '3. chunk(2) 切两半：a ⊙ SiLU(g) 得 8192',
        '4. RMSNorm(8192) + Linear (8192 → H)',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left: Actual Ultravox/Sophon SwiGLU Structure SVG */}
          <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                投影器实测结构（无 bias，核自 shard 14 权重头）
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
                    H = {d}
                  </button>
                ))}
              </div>
            </div>

            <svg
              viewBox="0 0 400 225"
              className="w-full h-auto"
              role="img"
              aria-label="Sophon SwiGLU 投影器实际结构示意图"
            >
              {/* Input x + ln_pre */}
              <rect
                x="8"
                y="84"
                width="68"
                height="56"
                rx="10"
                className={cn('fill-sky-50 dark:fill-sky-950/60', activeHighlight(0))}
              />
              <text x="42" y="103" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-bold">
                x (2048)
              </text>
              <text x="42" y="118" textAnchor="middle" className="fill-sky-700 dark:fill-sky-300 text-[9px] font-mono">
                RMSNorm
              </text>
              <text x="42" y="131" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px]">
                ln_pre
              </text>

              <path d="M76 112 L92 112" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />

              {/* Single linear_1 */}
              <rect
                x="92"
                y="76"
                width="82"
                height="72"
                rx="10"
                className={cn('fill-indigo-50 dark:fill-indigo-950/50', activeHighlight(1))}
              />
              <text x="133" y="96" textAnchor="middle" className="fill-indigo-800 dark:fill-indigo-300 text-[10px] font-bold">
                linear_1
              </text>
              <text x="133" y="112" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-mono">
                2048 → 16384
              </text>
              <text x="133" y="128" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px]">
                单线性层 · 无 bias
              </text>
              <text x="133" y="140" textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-400 text-[8.5px] font-mono">
                chunk(2) 切两半
              </text>

              {/* Split from linear_1 into a and g */}
              <path d="M174 96 L192 96 L192 48 L206 48" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
              <path d="M174 128 L192 128 L192 174 L206 174" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />

              {/* Top half: a (8192) */}
              <rect
                x="206"
                y="24"
                width="76"
                height="48"
                rx="9"
                className={cn('fill-sky-50 dark:fill-sky-950/50', activeHighlight(2))}
              />
              <text x="244" y="44" textAnchor="middle" className="fill-sky-800 dark:fill-sky-300 text-[10px] font-bold">
                前半 a（水流）
              </text>
              <text x="244" y="60" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-mono">
                8192 维
              </text>

              {/* Bottom half: g -> SiLU(g) */}
              <rect
                x="206"
                y="148"
                width="76"
                height="52"
                rx="9"
                className={cn('fill-amber-50 dark:fill-amber-950/50', activeHighlight(2))}
              />
              <text x="244" y="168" textAnchor="middle" className="fill-amber-800 dark:fill-amber-300 text-[10px] font-bold">
                后半 g（阀门）
              </text>
              <text x="244" y="184" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-mono">
                SiLU(g) · 8192
              </text>

              {/* Multiply node */}
              <path d="M282 48 L298 48 L298 96" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
              <path d="M282 174 L298 174 L298 128" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
              <circle
                cx="298"
                cy="112"
                r="16"
                className={cn('fill-violet-50 dark:fill-violet-950/60', activeHighlight(2))}
              />
              <text x="298" y="117" textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-[15px] font-bold">
                ⊙
              </text>

              {/* Arrow to ln_mid + linear_2 */}
              <path d="M314 112 L326 112" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.6" />

              <rect
                x="326"
                y="74"
                width="68"
                height="76"
                rx="10"
                className={cn('fill-emerald-50 dark:fill-emerald-950/60', activeHighlight(3))}
              />
              <text x="360" y="93" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[9px] font-mono">
                RMSNorm
              </text>
              <text x="360" y="106" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px]">
                ln_mid (8192)
              </text>
              <text x="360" y="122" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
                linear_2
              </text>
              <text x="360" y="138" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[9.5px] font-mono font-bold">
                8192 → {targetDim}
              </text>
            </svg>
            <div className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              把 <code className="font-mono">linear_1</code> 一次输出 16384 再 <code className="font-mono">chunk(2)</code> 切半，在数学上严格等价于两个独立的 <code className="font-mono">2048 → 8192</code> 线性层（<code className="font-mono">W_u</code> 与 <code className="font-mono">W_g</code>）；与 LLaMA / Qwen 标准 FFN 的区别在于合并了一次 GEMM 并在乘积后额外插了一层 <code className="font-mono">ln_mid</code>。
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
            <div className="text-[11px] font-semibold text-slate-500">原版 Sophon v2（H = 5120，含 Norm）</div>
            <div className="mt-1 font-mono text-sm font-extrabold text-slate-900 dark:text-white">
              {(paramsQwen38 / 1e6).toFixed(2)}M（约 75.5M）
            </div>
            <div className="mt-1 font-mono text-[10px] text-slate-500">
              2048×16384 + 8192×5120 + 2048 + 8192
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              换主干 Qwen4（H = 2048，含 Norm）
            </div>
            <div className="mt-1 font-mono text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
              {(paramsQwen4 / 1e6).toFixed(2)}M（约 50.3M）
            </div>
            <div className="mt-1 font-mono text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
              2048×16384 + 8192×2048 + 2048 + 8192
            </div>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs dark:border-sky-500/30 dark:bg-sky-500/10">
            <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
              对照 DuplexJev v1 论文（arXiv:2610.02638）
            </div>
            <div className="mt-1 font-mono text-sm font-extrabold text-sky-800 dark:text-sky-200">
              17.8M（更窄连接层）
            </div>
            <div className="mt-1 font-mono text-[10px] text-sky-700/80 dark:text-sky-300/80">
              可按数据量在 17.8M–50.3M 间权衡
            </div>
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
