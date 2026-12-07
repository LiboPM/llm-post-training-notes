import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { EMB_MAP, EMB_TABLE, EMB_VOCAB, cosine } from '@/data/chapters/ch1-examples'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const GROUP_COLOR: Record<string, string> = {
  动物: '#0ea5e9',
  交通工具: '#f59e0b',
  食物: '#10b981',
}

const COLUMN_HINTS = ['像动物', '个头大', '能载人', '能吃']

function lerp(a: [number, number], b: [number, number], t: number): [number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

export function EmbeddingSpaceAnim() {
  const [step, setStep] = useState(0)
  const [selectedId, setSelectedId] = useState(0)
  const [mapWord, setMapWord] = useState('猫')
  const [progress, setProgress] = useState(0)
  const [training, setTraining] = useState(false)
  useEffect(() => {
    if (!training) return
    if (progress >= 1) {
      setTraining(false)
      return
    }
    const id = window.setTimeout(() => setProgress((p) => Math.min(1, p + 0.04)), 60)
    return () => window.clearTimeout(id)
  }, [training, progress])

  const t = step === 3 ? progress : 1
  const points = EMB_MAP.map((p) => ({ ...p, pos: lerp(p.start, p.end, t) }))
  const focus = points.find((p) => p.word === mapWord) ?? points[0]
  const neighbors = points
    .filter((p) => p.word !== focus.word)
    .map((p) => ({ word: p.word, dist: Math.hypot(p.pos[0] - focus.pos[0], p.pos[1] - focus.pos[1]) }))
    .sort((a, b) => a.dist - b.dist)
  const toSvg = ([x, y]: [number, number]) => [160 + x * 135, 160 - y * 135] as const

  return (
    <AnimationStage
      title="Embedding：从编号到“词语地图”"
      subtitle="玩具词表 5 个词、d_model = 4；地图为 2 维示意"
      stepLabels={['编号没有含义', '按编号查表', '画成词语地图', '训练让相似词靠拢']}
      step={step}
      onStepChange={(s) => {
        setStep(s)
        if (s === 3) {
          setProgress(0)
          setTraining(false)
        }
      }}
      intervalMs={3200}
    >
      {step <= 1 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {EMB_VOCAB.map((w, i) => (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedId(i)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-sm font-medium transition cursor-pointer',
                  selectedId === i
                    ? 'border-sky-500 bg-sky-500/15 text-sky-800 dark:text-sky-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                {w} <span className="font-mono text-xs opacity-70">id={i}</span>
              </button>
            ))}
          </div>

          {step === 0 ? (
            <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                如果直接把编号当成数值，排在数轴上是这样：
              </div>
              <div className="relative mx-2 h-16">
                <div className="absolute top-8 right-0 left-0 h-0.5 bg-slate-300 dark:bg-slate-700" />
                {EMB_VOCAB.map((w, i) => (
                  <div
                    key={w}
                    className="absolute flex -translate-x-1/2 flex-col items-center"
                    style={{ left: `${(i / (EMB_VOCAB.length - 1)) * 100}%` }}
                  >
                    <span
                      className={cn(
                        'text-sm font-semibold',
                        i === selectedId ? 'text-sky-600 dark:text-sky-300' : 'text-slate-700 dark:text-slate-300',
                      )}
                    >
                      {w}
                    </span>
                    <span className="mt-1.5 h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-500" />
                    <span className="mt-1 font-mono text-[11px] text-slate-500">{i}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                “卡车 (3)” 和 “苹果 (4)” 只差 1，看起来很近；“猫 (0)” 和 “苹果 (4)” 差 4，看起来最远。可这只是字典的排列顺序，跟意思毫无关系。编号只能用来<b>查找</b>，不能拿来<b>计算</b>。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white/90 p-3 lg:col-span-8 dark:border-slate-800 dark:bg-slate-950/70">
                <table className="w-full min-w-[360px] text-center font-mono text-xs">
                  <thead>
                    <tr className="text-slate-500 dark:text-slate-400">
                      <th className="py-1 text-left font-medium">id · 词</th>
                      {COLUMN_HINTS.map((h) => (
                        <th key={h} className="py-1 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {EMB_TABLE.map((row, i) => (
                      <tr
                        key={i}
                        onClick={() => setSelectedId(i)}
                        className={cn(
                          'cursor-pointer border-t border-slate-100 transition dark:border-slate-800',
                          i === selectedId ? 'bg-sky-500/15 font-bold text-sky-800 dark:text-sky-200' : 'text-slate-700 dark:text-slate-300',
                        )}
                      >
                        <td className="py-1.5 text-left">
                          {i} · {EMB_VOCAB[i]}
                        </td>
                        {row.map((v, j) => (
                          <td key={j} className="py-1.5">
                            {v.toFixed(1)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white/90 p-3.5 text-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="font-semibold text-slate-700 dark:text-slate-300">查表过程</div>
                <div className="text-slate-600 dark:text-slate-400">
                  「{EMB_VOCAB[selectedId]}」的 id = <b className="font-mono">{selectedId}</b> → 取第 {selectedId} 行（从 0 数）
                </div>
                <div className="font-mono text-slate-600 dark:text-slate-400">
                  one-hot = [{EMB_VOCAB.map((_, i) => (i === selectedId ? 1 : 0)).join(', ')}]
                </div>
                <div className="rounded-lg bg-sky-500/10 p-2 font-mono text-sky-800 dark:text-sky-200">
                  向量 = [{EMB_TABLE[selectedId].map((v) => v.toFixed(1)).join(', ')}]
                </div>
                <div className="pt-1 font-semibold text-slate-700 dark:text-slate-300">与其他词的余弦相似度</div>
                {EMB_VOCAB.map((w, i) =>
                  i === selectedId ? null : (
                    <div key={w} className="flex items-center gap-2">
                      <span className="w-8 shrink-0 text-slate-600 dark:text-slate-400">{w}</span>
                      <div className="h-2 flex-1 rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-2 rounded-full bg-sky-500"
                          style={{ width: `${Math.max(0, cosine(EMB_TABLE[selectedId], EMB_TABLE[i])) * 100}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono text-slate-700 dark:text-slate-300">
                        {cosine(EMB_TABLE[selectedId], EMB_TABLE[i]).toFixed(2)}
                      </span>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {step >= 2 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 lg:col-span-7 dark:border-slate-800 dark:bg-slate-950/70">
            <svg viewBox="0 0 320 320" className="mx-auto h-auto w-full max-w-[380px]" role="img" aria-label="词向量二维示意图">
              <line x1={20} y1={160} x2={300} y2={160} className="stroke-slate-200 dark:stroke-slate-800" />
              <line x1={160} y1={20} x2={160} y2={300} className="stroke-slate-200 dark:stroke-slate-800" />
              {neighbors.slice(0, 2).map((n) => {
                const p = points.find((q) => q.word === n.word)!
                const [x1, y1] = toSvg(focus.pos)
                const [x2, y2] = toSvg(p.pos)
                return (
                  <line key={n.word} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#6366f1" strokeWidth={1.5} strokeDasharray="4 3" />
                )
              })}
              {points.map((p) => {
                const [x, y] = toSvg(p.pos)
                const active = p.word === focus.word
                return (
                  <g key={p.word} onClick={() => setMapWord(p.word)} className="cursor-pointer">
                    <circle cx={x} cy={y} r={active ? 9 : 7} fill={GROUP_COLOR[p.group]} fillOpacity={active ? 1 : 0.8} stroke={active ? '#312e81' : 'white'} strokeWidth={active ? 2 : 1.5} />
                    <text x={x} y={y - 12} textAnchor="middle" className="fill-slate-800 text-[12px] font-semibold dark:fill-slate-100">
                      {p.word}
                    </text>
                  </g>
                )
              })}
            </svg>
            <div className="mt-1 flex flex-wrap justify-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
              {Object.entries(GROUP_COLOR).map(([g, c]) => (
                <span key={g} className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                  {g}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white/90 p-3.5 text-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/70">
            {step === 3 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">训练进度：{Math.round(progress * 100)}%</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setProgress(0)
                      setTraining(true)
                    }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    播放训练
                  </Button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(progress * 100)}
                  onChange={(e) => {
                    setTraining(false)
                    setProgress(Number(e.target.value) / 100)
                  }}
                  className="w-full accent-indigo-600"
                  aria-label="训练进度"
                />
              </div>
            )}
            <div className="font-semibold text-slate-700 dark:text-slate-300">离「{focus.word}」最近的词（点地图上的点切换）</div>
            <ol className="space-y-1">
              {neighbors.slice(0, 4).map((n, i) => (
                <li key={n.word} className="flex justify-between font-mono text-slate-700 dark:text-slate-300">
                  <span>
                    {i + 1}. {n.word}
                  </span>
                  <span>距离 {n.dist.toFixed(2)}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-lg bg-slate-100/90 p-2.5 leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
              {step === 2
                ? '训练好之后，同一类的词住在同一个“街区”：动物在左上，交通工具在右上，食物在下方。真实模型是几千维空间，这里压成 2 维只为能画出来。'
                : progress < 0.3
                  ? '训练刚开始：Embedding 表是随机数，“猫”离“苹果”可能比离“狗”还近。'
                  : progress < 1
                    ? '每一步梯度下降都把经常出现在相似上下文里的词往一起挪一点。'
                    : '训练结束：相似的词聚成了街区，这就是“意思相近 → 向量相近”。'}
            </p>
          </div>
        </div>
      )}
    </AnimationStage>
  )
}
