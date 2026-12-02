import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const RATIO_PRESETS = [0.65, 0.85, 1.0, 1.15, 1.38]

export function PpoClippingAnim() {
  const [step, setStep] = useState(2)
  const [advSign, setAdvSign] = useState<'pos' | 'neg'>('pos')
  const [epsLow, setEpsLow] = useState(0.2)
  const [epsHigh, setEpsHigh] = useState(0.2)

  const ratio = RATIO_PRESETS[step]
  const advantage = advSign === 'pos' ? 1.0 : -1.0

  // Map ratio r in [0.4, 1.6] -> SVG x in [50, 390]
  // Map objective L in [-1.8, 1.8] -> SVG y in [220, 20]
  const mapX = (r: number) => 50 + ((r - 0.4) / 1.2) * 340
  const mapY = (val: number) => 120 - (val / 1.7) * 95

  const unclippedVal = ratio * advantage
  const clippedRatio = Math.min(1 + epsHigh, Math.max(1 - epsLow, ratio))
  const clippedVal = clippedRatio * advantage
  const surrogateVal = Math.min(unclippedVal, clippedVal)

  // Check whether gradient wrt theta is non-zero or zeroed by clipping!
  const isClippedOut =
    (advantage > 0 && ratio > 1 + epsHigh) || (advantage < 0 && ratio < 1 - epsLow)

  // Build polyline points
  const rGrid = Array.from({ length: 61 }, (_, i) => 0.4 + i * 0.02)
  const unclippedPts = rGrid.map((r) => `${mapX(r).toFixed(1)},${mapY(r * advantage).toFixed(1)}`).join(' ')
  const surrogatePts = rGrid
    .map((r) => {
      const u = r * advantage
      const c = Math.min(1 + epsHigh, Math.max(1 - epsLow, r)) * advantage
      return `${mapX(r).toFixed(1)},${mapY(Math.min(u, c)).toFixed(1)}`
    })
    .join(' ')

  return (
    <AnimationStage
      title="PPO / GRPO Clipped Surrogate 裁剪曲率与梯度门控"
      subtitle="理解为什么超过 [1-ε_low, 1+ε_high] 时目标函数变平（梯度为 0），以及 DAPO 为何单独放宽 ε_high"
      stepLabels={['r=0.65 (概率大幅下降)', 'r=0.85 (轻微下降)', 'r=1.00 (On-Policy)', 'r=1.15 (信任域内提升)', 'r=1.38 (触发上界裁剪)']}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setAdvSign('pos')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              advSign === 'pos'
                ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            A &gt; 0 (鼓励动作)
          </button>
          <button
            type="button"
            onClick={() => setAdvSign('neg')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              advSign === 'neg'
                ? 'bg-rose-600 text-white dark:bg-rose-500'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            A &lt; 0 (惩罚动作)
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* SVG Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-950/75">
          <svg viewBox="0 0 440 245" className="w-full h-auto">
            {/* Shaded Trust Region */}
            <rect
              x={mapX(1 - epsLow)}
              y={18}
              width={mapX(1 + epsHigh) - mapX(1 - epsLow)}
              height={204}
              className="fill-sky-500/8 dark:fill-sky-400/10"
            />
            {/* Axes */}
            <line x1={45} y1={120} x2={400} y2={120} className="stroke-slate-300 dark:stroke-slate-700" strokeWidth={1} />
            <line x1={mapX(1)} y1={18} x2={mapX(1)} y2={222} className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" />
            <line x1={mapX(1 - epsLow)} y1={18} x2={mapX(1 - epsLow)} y2={222} className="stroke-amber-500/60" strokeDasharray="4 3" />
            <line x1={mapX(1 + epsHigh)} y1={18} x2={mapX(1 + epsHigh)} y2={222} className="stroke-violet-500/60" strokeDasharray="4 3" />

            {/* Labels */}
            <text x={mapX(1 - epsLow)} y={236} textAnchor="middle" className="fill-amber-600 font-mono text-[10px] dark:fill-amber-400">
              1-ε_low ({(1 - epsLow).toFixed(2)})
            </text>
            <text x={mapX(1)} y={236} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
              r=1.0
            </text>
            <text x={mapX(1 + epsHigh)} y={236} textAnchor="middle" className="fill-violet-600 font-mono text-[10px] dark:fill-violet-400">
              1+ε_high ({(1 + epsHigh).toFixed(2)})
            </text>

            {/* Unclipped dashed line */}
            <polyline
              fill="none"
              stroke="#94a3b8"
              strokeWidth={1.6}
              strokeDasharray="5 4"
              points={unclippedPts}
            />

            {/* Clipped Surrogate solid curve */}
            <polyline
              fill="none"
              stroke={advSign === 'pos' ? '#10b981' : '#f43f5e'}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={surrogatePts}
            />

            {/* Current Ratio Marker */}
            <line
              x1={mapX(ratio)}
              y1={20}
              x2={mapX(ratio)}
              y2={220}
              stroke="#38bdf8"
              strokeWidth={1.5}
              strokeDasharray="2 2"
            />
            <circle
              cx={mapX(ratio)}
              cy={mapY(surrogateVal)}
              r={6.5}
              fill={isClippedOut ? '#f59e0b' : '#38bdf8'}
              stroke="#ffffff"
              strokeWidth={2}
            />
            <text
              x={Math.min(350, Math.max(85, mapX(ratio)))}
              y={Math.max(32, mapY(surrogateVal) - 12)}
              textAnchor="middle"
              className="fill-slate-900 font-mono text-[11px] font-bold dark:fill-white"
            >
              L={surrogateVal.toFixed(2)}
            </text>
          </svg>
        </div>

        {/* Sliders & Live Readout */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-600 dark:text-slate-300">下界 ε_low</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">{epsLow.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.35}
                step={0.02}
                value={epsLow}
                onChange={(e) => setEpsLow(Number(e.target.value))}
                className="mt-1 w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-600 dark:text-slate-300">上界 ε_high（DAPO 可调至 0.28）</span>
                <span className="font-mono text-violet-600 dark:text-violet-400">{epsHigh.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.4}
                step={0.02}
                value={epsHigh}
                onChange={(e) => setEpsHigh(Number(e.target.value))}
                className="mt-1 w-full accent-violet-500 cursor-pointer"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEpsLow(0.2)
                  setEpsHigh(0.2)
                }}
                className="rounded-md border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                标准 PPO (0.2 / 0.2)
              </button>
              <button
                type="button"
                onClick={() => {
                  setEpsLow(0.2)
                  setEpsHigh(0.28)
                }}
                className="rounded-md border border-violet-300 bg-violet-500/10 px-2 py-1 text-[11px] text-violet-700 dark:border-violet-500/40 dark:text-violet-300 cursor-pointer"
              >
                DAPO Clip-Higher (0.2 / 0.28)
              </button>
            </div>
          </div>

          <div
            className={cn(
              'rounded-xl border p-3 text-xs leading-relaxed transition',
              isClippedOut
                ? 'border-amber-400/70 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                : 'border-emerald-400/60 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200',
            )}
          >
            <div className="font-bold">
              {isClippedOut
                ? '状态：已被裁剪截断 · ∂L/∂θ = 0'
                : '状态：信任域内 · 梯度正常导通'}
            </div>
            <div className="mt-1 opacity-90">
              当前 r_t = {ratio.toFixed(2)}，A_t = {advantage > 0 ? '+1.0' : '-1.0'}。
              {isClippedOut
                ? '由于继续推高/压低概率已超出安全区间，min() 取到平直的 clip 常数段，梯度的导数直接归零，防止单步策略崩塌！'
                : '策略仍在信任域内移动，或者当前方向正好是在“改过自新”（如 A>0 但 r<1 时仍允许拉回）。'}
            </div>
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
