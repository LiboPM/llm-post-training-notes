import { useMemo, useState } from 'react'
import { RotateCcw, Shuffle, Volume2 } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { Button } from '@/components/ui/button'
import {
  FRAME,
  buildInterruption,
  buildTurnTaking,
  countFrameStats,
  createSeededRng,
  durationStats,
  frameLabels,
  timingOnlyNegative,
  type BotFrameLabel,
  type Seg,
  type UserFrameLabel,
} from '@/lib/duplexSynth'
import { cn } from '@/lib/utils'

const STEP_LABELS = ['标准轮次（正 vs 负）', '用户打断（正 vs 负）']

function SampleCard({
  title,
  badge,
  badgeTone,
  segs,
  usr,
  bot,
  mode,
  noisy,
}: {
  title: string
  badge: string
  badgeTone: 'pos' | 'neg'
  segs: Seg[]
  usr: UserFrameLabel[]
  bot: BotFrameLabel[]
  mode: 'turn' | 'interrupt'
  noisy: boolean
}) {
  const stats = countFrameStats(usr, bot)
  const firstUser = segs.find((s) => s.who === 'user')
  const lastUser = segs.filter((s) => s.who === 'user').at(-1)
  const botSeg = segs.find((s) => s.who === 'assistant')

  const timingMetric =
    mode === 'turn' && firstUser
      ? `响应间隔 ${durationStats(segs, firstUser.end).response_gap.toFixed(2)}s`
      : lastUser && botSeg
        ? `被打断后继续说 ${Math.max(0, botSeg.end - lastUser.start).toFixed(2)}s`
        : ''

  return (
    <div
      className={cn(
        'min-w-0 rounded-xl border p-3.5 transition',
        noisy
          ? 'border-amber-300/80 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-950/15'
          : 'border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/75',
      )}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{title}</div>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
            badgeTone === 'pos'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
          )}
        >
          {badge}
        </span>
      </div>

      {/* Text summary showing identical text */}
      <div className="mb-2.5 flex flex-wrap gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
        {segs.map((s, idx) => (
          <span
            key={idx}
            className={cn(
              'rounded-md border px-1.5 py-0.5',
              s.who === 'user'
                ? 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/40 dark:text-sky-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200',
            )}
          >
            {s.who === 'user' ? '用户' : '助手'}：“{s.text}”
          </span>
        ))}
      </div>

      {/* 80ms frame bars */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[360px] space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[10px] font-semibold text-sky-700 dark:text-sky-300">用户帧</span>
            <div className="flex flex-1 gap-[1px] rounded bg-slate-100 p-0.5 dark:bg-slate-900">
              {usr.map((u, i) => {
                const isOverlap = u === 'talk' && bot[i] === 'SPEAK'
                return (
                  <div
                    key={i}
                    title={`帧 ${i} (${(i * FRAME).toFixed(2)}s): ${u}`}
                    className={cn(
                      'h-4 flex-1 min-w-[2px] rounded-[1px]',
                      isOverlap
                        ? 'bg-rose-500'
                        : u === 'talk'
                          ? 'bg-sky-500'
                          : 'bg-slate-200/80 dark:bg-slate-800',
                    )}
                  />
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">助手帧</span>
            <div className="flex flex-1 gap-[1px] rounded bg-slate-100 p-0.5 dark:bg-slate-900">
              {bot.map((b, i) => {
                const isOverlap = usr[i] === 'talk' && b === 'SPEAK'
                return (
                  <div
                    key={i}
                    title={`帧 ${i} (${(i * FRAME).toFixed(2)}s): ${b}`}
                    className={cn(
                      'h-4 flex-1 min-w-[2px] rounded-[1px]',
                      b === 'EPAD'
                        ? 'bg-amber-500'
                        : isOverlap
                          ? 'bg-rose-500'
                          : b === 'SPEAK'
                            ? 'bg-emerald-500'
                            : 'bg-slate-200/80 dark:bg-slate-800',
                    )}
                  />
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Legend + Stats */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-50 p-2 text-[11px] dark:bg-slate-900/70">
        <div>
          <div className="text-[10px] text-slate-400">助手 SPEAK</div>
          <div className="font-mono font-bold text-slate-800 dark:text-slate-100">{stats.botSpeakFrames} 帧</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">重叠帧 / 秒</div>
          <div className="font-mono font-bold text-rose-600 dark:text-rose-400">
            {stats.overlapFrames} 帧 / {stats.overlapSec.toFixed(2)}s
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">关键时机</div>
          <div className="font-mono font-bold text-sky-700 dark:text-sky-300">{timingMetric}</div>
        </div>
      </div>

      {noisy && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300">
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
          <span>已叠加背景噪声示意（如 MUSAN / 混响 / 回声增强），仅增强声学鲁棒性，不改变帧级状态标签。</span>
        </div>
      )}
    </div>
  )
}

export function DuplexDataSynthAnim() {
  const [step, setStep] = useState(0)
  const [gap, setGap] = useState(0.8)
  const [interruptAt, setInterruptAt] = useState(2.0)
  const [reactDelay, setReactDelay] = useState(1.2)
  const [noisy, setNoisy] = useState(false)
  const [negSeed, setNegSeed] = useState(1)
  const [negOverrideTurn, setNegOverrideTurn] = useState<number | undefined>(3.2)
  const [negOverrideInt, setNegOverrideInt] = useState<number | undefined>(3.8)

  const mode: 'turn' | 'interrupt' = step === 0 ? 'turn' : 'interrupt'

  const { posSegs, negSegs, posFrames, negFrames } = useMemo(() => {
    const rng = createSeededRng(42)
    if (mode === 'turn') {
      const pos = buildTurnTaking([['今天天气怎么样', 1.6, '晴，二十五度。', 1.4]], gap, [0.5, 3.0], rng)
      const neg = timingOnlyNegative(pos, 'turn', createSeededRng(negSeed), negOverrideTurn)
      const total = Math.max(...pos.map((s) => s.end), ...neg.map((s) => s.end)) + FRAME
      return {
        posSegs: pos,
        negSegs: neg,
        posFrames: frameLabels(pos, total),
        negFrames: frameLabels(neg, total),
      }
    }
    const pos = buildInterruption('讲个故事', 1.2, '从前有座山……', 6.0, interruptAt, '等一下', 0.8, reactDelay, gap)
    const neg = timingOnlyNegative(pos, 'interrupt', createSeededRng(negSeed), negOverrideInt)
    const total = Math.max(...pos.map((s) => s.end), ...neg.map((s) => s.end)) + FRAME
    return {
      posSegs: pos,
      negSegs: neg,
      posFrames: frameLabels(pos, total),
      negFrames: frameLabels(neg, total),
    }
  }, [mode, gap, interruptAt, reactDelay, negSeed, negOverrideTurn, negOverrideInt])

  const randomizeNeg = () => {
    const nextSeed = negSeed + 1
    setNegSeed(nextSeed)
    if (mode === 'turn') {
      setNegOverrideTurn(Number((2.0 + Math.random() * 3.0).toFixed(2)))
    } else {
      setNegOverrideInt(Number((3.0 + Math.random() * 2.0).toFixed(2)))
    }
  }

  const resetAll = () => {
    setGap(0.8)
    setInterruptAt(2.0)
    setReactDelay(1.2)
    setNoisy(false)
    setNegSeed(1)
    setNegOverrideTurn(3.2)
    setNegOverrideInt(3.8)
  }

  return (
    <AnimationStage
      title="双通道对话合成器（含 DPO 负样本）"
      subtitle="示意数据，非实测；每帧 80ms，核心逻辑与 duplex_synth_demo.py 完全一致"
      stepLabels={STEP_LABELS}
      step={step}
      onStepChange={setStep}
      intervalMs={4000}
    >
      <div className="min-w-0 space-y-4">
        {/* Controls bar */}
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white/90 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setStep(0)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition',
                mode === 'turn' ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white' : 'text-slate-500',
              )}
            >
              轮次
            </button>
            <button
              type="button"
              onClick={() => setStep(1)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition',
                mode === 'interrupt'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500',
              )}
            >
              打断
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5">
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">轮次间隔 {gap.toFixed(1)}s</span>
            <input
              type="range"
              min={0}
              max={5}
              step={0.1}
              value={gap}
              aria-label="轮次间隔"
              onChange={(e) => setGap(Number(e.target.value))}
              className="w-20 accent-sky-600 cursor-pointer"
            />
          </label>

          {mode === 'interrupt' && (
            <>
              <label className="inline-flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  打断时刻 {interruptAt.toFixed(1)}s
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={4.0}
                  step={0.1}
                  value={interruptAt}
                  aria-label="打断时刻"
                  onChange={(e) => setInterruptAt(Number(e.target.value))}
                  className="w-20 accent-sky-600 cursor-pointer"
                />
              </label>

              <label className="inline-flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  反应延迟 {reactDelay.toFixed(1)}s
                </span>
                <input
                  type="range"
                  min={0.8}
                  max={5.0}
                  step={0.1}
                  value={reactDelay}
                  aria-label="反应延迟"
                  onChange={(e) => setReactDelay(Number(e.target.value))}
                  className="w-20 accent-sky-600 cursor-pointer"
                />
              </label>
            </>
          )}

          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={noisy}
              onChange={(e) => setNoisy(e.target.checked)}
              className="accent-amber-600 cursor-pointer"
            />
            <span>叠加噪声</span>
          </label>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={randomizeNeg} className="h-7 text-[11px]">
              <Shuffle className="h-3 w-3" />
              生成随机 DPO 负样本
            </Button>
            <Button size="sm" variant="ghost" onClick={resetAll} className="h-7 text-[11px]">
              <RotateCcw className="h-3 w-3" />
              重置
            </Button>
          </div>
        </div>

        {/* Color legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> 用户 talk
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> 助手 SPEAK
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> 结束帧 EPAD
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> 重叠帧
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-700" /> quiet / SILENCE
          </span>
        </div>

        {/* Side-by-side comparison */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <SampleCard
            title="正样本（SFT 数据）"
            badge={mode === 'turn' ? '及时接话' : '及时停止'}
            badgeTone="pos"
            segs={posSegs}
            usr={posFrames.usr}
            bot={posFrames.bot}
            mode={mode}
            noisy={noisy}
          />
          <SampleCard
            title="负样本（只改时机）"
            badge={mode === 'turn' ? '过度沉默 U(2,5)s' : '不肯停 U(3,5)s'}
            badgeTone="neg"
            segs={negSegs}
            usr={negFrames.usr}
            bot={negFrames.bot}
            mode={mode}
            noisy={noisy}
          />
        </div>

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-sky-500/25 dark:bg-sky-950/25 dark:text-slate-300">
          两者的用户音频与助手文本完全一致，所以 DPO 的梯度会集中在“什么时候说 / 什么时候停”上。
        </div>
      </div>
    </AnimationStage>
  )
}
