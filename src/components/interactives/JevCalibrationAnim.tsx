import { useMemo, useState } from 'react'
import { Activity, AlertTriangle, CheckCircle2, SlidersHorizontal } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface SampleLogits {
  logits: [number, number, number]
  label: 0 | 1 | 2
}

// 15 条固定合成样本：原始未缩放时整体过度自信（ECE ~17.4%，T=2.45 时 ECE 降至 ~3.1%），
// 调整温度 T > 1 可显著压低 ECE/Brier/NLL，且严格保持 100% 相同的 Top-1 Argmax 准确率。
const SAMPLE_SET: SampleLogits[] = [
  { logits: [4.9, 0.2, 0.0], label: 0 },
  { logits: [4.8, 0.3, 0.0], label: 0 },
  { logits: [5.0, 0.2, -0.1], label: 0 },
  { logits: [4.7, 0.1, 0.0], label: 0 },
  { logits: [4.8, 0.2, 0.1], label: 1 },
  { logits: [2.4, 0.4, 0.0], label: 0 },
  { logits: [2.5, 0.5, 0.0], label: 0 },
  { logits: [2.3, 0.3, 0.1], label: 0 },
  { logits: [2.4, 0.4, 0.1], label: 1 },
  { logits: [2.2, 0.4, 0.0], label: 1 },
  { logits: [0.8, 0.1, -0.3], label: 0 },
  { logits: [0.9, 0.2, -0.2], label: 0 },
  { logits: [0.7, 0.1, -0.2], label: 1 },
  { logits: [0.8, 0.2, -0.1], label: 1 },
  { logits: [0.85, 0.15, -0.2], label: 2 },
]

function softmaxWithTemp(logits: readonly number[], temp: number): number[] {
  const scaled = logits.map((z) => z / temp)
  const maxZ = Math.max(...scaled)
  const exps = scaled.map((z) => Math.exp(z - maxZ))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

interface BinStat {
  idx: number
  rangeLabel: string
  count: number
  avgConf: number
  avgAcc: number
  midX: number
}

export function JevCalibrationAnim() {
  const [step, setStep] = useState(1)
  const [temp, setTemp] = useState(1.0)

  const stats = useMemo(() => {
    const preds = SAMPLE_SET.map((s) => {
      const probs = softmaxWithTemp(s.logits, temp)
      const maxP = Math.max(...probs)
      const pred = probs.indexOf(maxP)
      const correct = pred === s.label ? 1 : 0
      const brier = probs.reduce((acc, p, k) => acc + (p - (k === s.label ? 1 : 0)) ** 2, 0)
      const nll = -Math.log(Math.max(1e-8, probs[s.label]))
      return { maxP, correct, brier, nll }
    })

    const n = preds.length
    const accuracy = preds.reduce((a, x) => a + x.correct, 0) / n
    const brier = preds.reduce((a, x) => a + x.brier, 0) / n
    const nll = preds.reduce((a, x) => a + x.nll, 0) / n

    // 5 bins across [0.33, 1.0] (for 3 classes, min max-prob is 1/3)
    const edges = [0.3, 0.45, 0.6, 0.75, 0.88, 1.01]
    const bins: BinStat[] = []
    let ece = 0
    for (let i = 0; i < edges.length - 1; i++) {
      const lo = edges[i]
      const hi = edges[i + 1]
      const items = preds.filter((p) => p.maxP >= lo && p.maxP < hi)
      const count = items.length
      const avgConf = count ? items.reduce((a, x) => a + x.maxP, 0) / count : (lo + Math.min(hi, 1)) / 2
      const avgAcc = count ? items.reduce((a, x) => a + x.correct, 0) / count : 0
      if (count > 0) {
        ece += (count / n) * Math.abs(avgAcc - avgConf)
      }
      bins.push({
        idx: i,
        rangeLabel: `${lo.toFixed(2)}–${Math.min(hi, 1).toFixed(2)}`,
        count,
        avgConf,
        avgAcc,
        midX: (lo + Math.min(hi, 1)) / 2,
      })
    }
    return { accuracy, brier, nll, ece, bins }
  }, [temp])

  const svgW = 360
  const svgH = 220
  const padL = 42
  const padR = 16
  const padT = 16
  const padB = 34
  const plotW = svgW - padL - padR
  const plotH = svgH - padT - padB
  const xCoord = (val: number) => padL + val * plotW
  const yCoord = (val: number) => padT + (1 - val) * plotH

  return (
    <AnimationStage
      title="概率校准实验室：Reliability Diagram、Brier / ECE 与温度缩放"
      subtitle="拖动温度 T 滑块观察：正温度缩放严密保持 Top-1 准确率不变，却能大幅降低 ECE、Brier 与过度自信风险"
      stepLabels={[
        '1. 未校准的过度自信陷阱',
        '2. Reliability Diagram & ECE',
        '3. Brier 与 Murphy 分解',
        '4. 独立校准集拟合温度 T',
      ]}
      step={step}
      onStepChange={(next) => {
        setStep(next)
        if (next === 0) setTemp(1.0)
        if (next === 3) setTemp(2.45)
      }}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <SlidersHorizontal className="h-4 w-4 text-sky-500" />
            <span>温度缩放 T = {temp.toFixed(2)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '未校准过度自信 (T=1.00)', val: 1.0 },
              { label: '最佳独立集温度 (T=2.45)', val: 2.45 },
              { label: '过度平缓 (T=3.40)', val: 3.4 },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => setTemp(btn.val)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                  Math.abs(temp - btn.val) < 0.06
                    ? 'border-sky-500 bg-sky-500/15 text-sky-800 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <input
            type="range"
            min={0.6}
            max={3.5}
            step={0.05}
            value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
            aria-label="调整温度缩放系数 T"
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>Reliability Diagram（可靠性直方图）</span>
              <span className="font-mono text-[10px] text-slate-500">虚线 y = x 为完美校准</span>
            </div>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto max-h-64">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={yCoord(v)}
                    x2={svgW - padR}
                    y2={yCoord(v)}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 6}
                    y={yCoord(v) + 3}
                    textAnchor="end"
                    className="fill-slate-400 font-mono text-[9px]"
                  >
                    {v.toFixed(2)}
                  </text>
                </g>
              ))}
              {/* Diagonal y=x */}
              <line
                x1={xCoord(0)}
                y1={yCoord(0)}
                x2={xCoord(1)}
                y2={yCoord(1)}
                stroke="#0284c7"
                strokeWidth="1.75"
                strokeDasharray="4 3"
              />
              {/* Bins */}
              {stats.bins.map((b) => {
                if (b.count === 0) return null
                const barW = 28
                const bx = xCoord(b.avgConf) - barW / 2
                const accY = yCoord(b.avgAcc)
                const confY = yCoord(b.avgConf)
                const baseY = yCoord(0)
                const gap = Math.abs(b.avgAcc - b.avgConf)
                const isWell = gap < 0.08
                return (
                  <g key={b.idx}>
                    {/* Actual accuracy bar */}
                    <rect
                      x={bx}
                      y={accY}
                      width={barW}
                      height={Math.max(2, baseY - accY)}
                      rx={3}
                      className={isWell ? 'fill-emerald-500/80' : 'fill-sky-500/80'}
                    />
                    {/* Calibration gap highlight */}
                    <rect
                      x={bx}
                      y={Math.min(accY, confY)}
                      width={barW}
                      height={Math.max(1, Math.abs(accY - confY))}
                      rx={2}
                      className={isWell ? 'fill-emerald-400/35 stroke-emerald-600' : 'fill-rose-500/35 stroke-rose-500'}
                      strokeWidth="1"
                    />
                    <text
                      x={bx + barW / 2}
                      y={accY - 4}
                      textAnchor="middle"
                      className="fill-slate-700 dark:fill-slate-200 font-mono text-[8.5px]"
                    >
                      n={b.count}
                    </text>
                  </g>
                )
              })}
              <text x={svgW / 2} y={svgH - 6} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
                预测置信度 conf (Bin Mean)
              </text>
              <text
                x={12}
                y={svgH / 2}
                textAnchor="middle"
                transform={`rotate(-90 12 ${svgH / 2})`}
                className="fill-slate-500 font-mono text-[9.5px]"
              >
                真实准确率 acc
              </text>
            </svg>
          </div>

          <div className="lg:col-span-2 grid grid-cols-2 gap-2.5 content-start">
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="text-[11px] text-slate-500">Top-1 Accuracy</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                {(stats.accuracy * 100).toFixed(1)}%
              </div>
              <div className="mt-1 text-[10px] text-emerald-700 dark:text-emerald-400">
                随温度 T 变化严格保持不变
              </div>
            </div>

            <div
              className={cn(
                'rounded-xl border p-3',
                stats.ece < 0.08
                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/25'
                  : 'border-rose-300 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-950/25',
              )}
            >
              <div className="text-[11px] text-slate-600 dark:text-slate-300">ECE (期望校准误差)</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                {(stats.ece * 100).toFixed(1)}%
              </div>
              <div className="mt-1 text-[10px]">
                {stats.ece < 0.08 ? '概率接近真实命中率' : '红框差距越大越过度自信'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="text-[11px] text-slate-500">Brier Score (↓更好)</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-sky-700 dark:text-sky-300">
                {stats.brier.toFixed(3)}
              </div>
              <div className="mt-1 text-[10px] text-slate-500">Reliability - Resolution + Unc.</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="text-[11px] text-slate-500">NLL / Log Loss (↓更好)</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-indigo-700 dark:text-indigo-300">
                {stats.nll.toFixed(3)}
              </div>
              <div className="mt-1 text-[10px] text-slate-500">严格适当评分规则惩罚过度自信</div>
            </div>

            <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {step === 0 && (
                <span className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>仅看 Top-1 Accuracy (60.0%) 会掩盖系统性过度自信：未校准前高分桶报出均值 p=0.98 时实际命中仅 80%，中低分桶也普遍虚高，直接门控必然频繁误动作。</span>
                </span>
              )}
              {step === 1 && (
                <span className="flex items-start gap-2">
                  <Activity className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                  <span>ECE 把置信度分桶计算 |acc - conf| 的样本加权均值（注意分桶数和样本量会影响数值，评测时需固定分桶协议并报告样本数）。</span>
                </span>
              )}
              {step === 2 && (
                <span>
                  Brier Score 既是严格适当评分规则，但记住 Murphy 分解：<strong>BS = Reliability − Resolution + Uncertainty</strong>——单纯低 Brier 不等于零校准误差，仍须配合 Reliability Diagram 同看。
                </span>
              )}
              {step === 3 && (
                <span className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>切记在独立 <code className="font-mono">calibration</code> 切分上用 LBFGS 拟合温度 T（绝不在 <code className="font-mono">test</code> 集上调 T），可把本例 ECE 从 17.4% 压到 3.1%，同时 Top-1 Accuracy 60.0% 丝毫无损！</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
