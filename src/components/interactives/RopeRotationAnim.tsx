import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { ROPE_K, ROPE_Q, ROPE_TOY_THETA, dot, ropeDot, rotate2d } from '@/data/chapters/ch1-examples'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const MAX_POS = 12
const R = 110
const C = 140
const DEG = 180 / Math.PI

/** 多指针示意：d = 8 时 4 对维度的转速 theta_i = 10000^(-2i/8)。 */
const CLOCK_THETAS = [0, 1, 2, 3].map((i) => 10000 ** (-(2 * i) / 8))

function Arrow({ v, color, dashed, label }: { v: [number, number]; color: string; dashed?: boolean; label: string }) {
  const x = C + v[0] * R
  const y = C - v[1] * R
  const ang = Math.atan2(-(y - C), x - C)
  const head = 9
  const hx1 = x - head * Math.cos(ang - 0.4)
  const hy1 = y + head * Math.sin(ang - 0.4)
  const hx2 = x - head * Math.cos(ang + 0.4)
  const hy2 = y + head * Math.sin(ang + 0.4)
  return (
    <g opacity={dashed ? 0.45 : 1}>
      <line x1={C} y1={C} x2={x} y2={y} stroke={color} strokeWidth={dashed ? 2 : 3} strokeDasharray={dashed ? '5 4' : undefined} />
      <polygon points={`${x},${y} ${hx1},${hy1} ${hx2},${hy2}`} fill={color} />
      <text x={C + v[0] * (R + 18)} y={C - v[1] * (R + 18) + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={color}>
        {label}
      </text>
    </g>
  )
}

function PosSlider({ label, value, onChange, color }: { label: string; value: number; onChange: (v: number) => void; color: string }) {
  return (
    <label className="block text-xs text-slate-700 dark:text-slate-300">
      <span className="flex justify-between">
        <span className="font-semibold" style={{ color }}>
          {label}
        </span>
        <span className="font-mono">位置 {value}</span>
      </span>
      <input
        type="range"
        min={0}
        max={MAX_POS}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: color }}
        aria-label={label}
      />
    </label>
  )
}

export function RopeRotationAnim() {
  const [step, setStep] = useState(1)
  const [m, setM] = useState(2)
  const [n, setN] = useState(1)
  const [clockPos, setClockPos] = useState(3)
  const [history, setHistory] = useState<{ m: number; n: number; d: number }[]>([{ m: 2, n: 1, d: ropeDot(2, 1) }])

  const qRot = rotate2d(ROPE_Q, m * ROPE_TOY_THETA)
  const kRot = rotate2d(ROPE_K, n * ROPE_TOY_THETA)
  const score = ropeDot(m, n)

  const record = (nm: number, nn: number) => {
    setM(nm)
    setN(nn)
    setHistory((h) => [...h.slice(-4), { m: nm, n: nn, d: ropeDot(nm, nn) }])
  }

  return (
    <AnimationStage
      title="RoPE 旋转表盘"
      subtitle="玩具设定：每往后一个位置多转 θ = 30°；q = [1, 0]，k = [0.6, 0.8]"
      stepLabels={['旋转一个向量', 'Q、K 按位置旋转', '整体后移：打分不变', '多种转速的指针']}
      step={step}
      onStepChange={setStep}
      intervalMs={3000}
    >
      {step < 3 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 lg:col-span-6 dark:border-slate-800 dark:bg-slate-950/70">
            <svg viewBox="-50 -10 380 300" className="mx-auto h-auto w-full max-w-[360px]" role="img" aria-label="RoPE 旋转示意">
              <circle cx={C} cy={C} r={R} fill="none" className="stroke-slate-200 dark:stroke-slate-700" strokeDasharray="3 4" />
              <line x1={C - R - 10} y1={C} x2={C + R + 10} y2={C} className="stroke-slate-200 dark:stroke-slate-800" />
              <line x1={C} y1={C - R - 10} x2={C} y2={C + R + 10} className="stroke-slate-200 dark:stroke-slate-800" />
              <Arrow v={ROPE_Q} color="#6366f1" dashed label="q" />
              <Arrow v={qRot} color="#6366f1" label={`q·转${Math.round(m * ROPE_TOY_THETA * DEG)}°`} />
              {step > 0 && (
                <>
                  <Arrow v={ROPE_K} color="#f59e0b" dashed label="k" />
                  <Arrow v={kRot} color="#f59e0b" label={`k·转${Math.round(n * ROPE_TOY_THETA * DEG)}°`} />
                </>
              )}
            </svg>
          </div>
          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white/90 p-3.5 text-xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-950/70">
            <PosSlider label={step === 0 ? '向量 q 的位置' : 'Query 的位置 m'} value={m} onChange={(v) => record(v, n)} color="#6366f1" />
            {step > 0 && <PosSlider label="Key 的位置 n" value={n} onChange={(v) => record(m, v)} color="#f59e0b" />}

            {step === 0 ? (
              <div className="rounded-lg bg-slate-100/90 p-2.5 font-mono leading-relaxed text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                q = [1, 0] 转 {Math.round(m * ROPE_TOY_THETA * DEG)}° → [{qRot.map((x) => x.toFixed(3)).join(', ')}]
                <br />
                长度始终是 1：旋转只改方向，不改长短。
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-slate-100/90 p-2 dark:bg-slate-900">
                    <div className="text-[11px] text-slate-500">相对距离 m − n</div>
                    <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">{m - n}</div>
                  </div>
                  <div className="col-span-2 rounded-lg bg-indigo-500/10 p-2">
                    <div className="text-[11px] text-slate-500">打分 = 旋转后的 q · k</div>
                    <div className="font-mono text-lg font-bold text-indigo-700 dark:text-indigo-300">{score.toFixed(4)}</div>
                  </div>
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  未旋转时 q·k = {dot(ROPE_Q, ROPE_K).toFixed(2)}
                </div>
                {step === 2 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" onClick={() => record(Math.min(MAX_POS, m + 1), Math.min(MAX_POS, n + 1))} disabled={m >= MAX_POS || n >= MAX_POS}>
                        整体后移 +1
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => record(2, 1)}>
                        回到 (2, 1)
                      </Button>
                    </div>
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead>
                        <tr className="text-slate-500">
                          <th className="py-0.5 font-medium">(m, n)</th>
                          <th className="py-0.5 font-medium">m − n</th>
                          <th className="py-0.5 text-right font-medium">打分</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((h, i) => (
                          <tr key={i} className="border-t border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                            <td className="py-0.5">
                              ({h.m}, {h.n})
                            </td>
                            <td className="py-0.5">{h.m - h.n}</td>
                            <td className="py-0.5 text-right">{h.d.toFixed(4)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="rounded-lg bg-slate-100/90 p-2.5 leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {step === 1
                    ? '两支箭头各按自己的位置旋转。打分只取决于两支箭头的夹角，而夹角的变化只由 m − n 决定。试试 (2, 1) 和 (5, 4)。'
                    : '连续点“整体后移”：两个词一起往后挪，相对距离不变，打分一个数字都不变。'}
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block text-xs text-slate-700 dark:text-slate-300">
            <span className="flex justify-between">
              <span className="font-semibold">Token 位置 p</span>
              <span className="font-mono">{clockPos}</span>
            </span>
            <input
              type="range"
              min={0}
              max={200}
              value={clockPos}
              onChange={(e) => setClockPos(Number(e.target.value))}
              className="w-full accent-indigo-600"
              aria-label="Token 位置"
            />
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CLOCK_THETAS.map((th, i) => {
              const ang = clockPos * th
              const x = 50 + 34 * Math.sin(ang)
              const y = 50 - 34 * Math.cos(ang)
              return (
                <div key={i} className="rounded-xl border border-slate-200/80 bg-white/90 p-2 text-center dark:border-slate-800 dark:bg-slate-950/70">
                  <svg viewBox="0 0 100 100" className="mx-auto h-20 w-20">
                    <circle cx={50} cy={50} r={40} className="fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700" />
                    <line x1={50} y1={50} x2={x} y2={y} stroke={['#ef4444', '#f59e0b', '#10b981', '#6366f1'][i]} strokeWidth={3.5} strokeLinecap="round" />
                    <circle cx={50} cy={50} r={3} className="fill-slate-700 dark:fill-slate-200" />
                  </svg>
                  <div className="mt-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">第 {i} 对维度</div>
                  <div className="font-mono text-[10px] text-slate-500">θ = {th >= 0.01 ? th.toFixed(2) : th.toExponential(0)} 弧度/位</div>
                  <div className={cn('font-mono text-[10px]', 'text-slate-500')}>已转 {((ang * DEG) % 360).toFixed(1)}°</div>
                </div>
              )
            })}
          </div>
          <p className="rounded-lg bg-slate-100/90 p-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
            d = 8、base = 10000 时 4 对维度的转速依次是 1、0.1、0.01、0.001 弧度/位置。第 0 对像秒针，相邻几个位置就转出明显差别；第 3 对像时针，要上千个位置才转出可见的角度，用来分辨很远的距离。真实模型 d = 128，有 64 根“指针”。
          </p>
        </div>
      )}
    </AnimationStage>
  )
}
