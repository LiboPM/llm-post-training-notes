import { useState } from 'react'
import { CheckCircle2, Phone, Radio, XCircle } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface IntervalBar {
  start: number
  end: number
  label: string
  tone: 'user' | 'bot' | 'overlap' | 'cut'
}

interface TrackResult {
  userBars: IntervalBar[]
  botBars: IntervalBar[]
  ok: boolean
  badge: string
  verdict: string
}

const TOTAL_SEC = 10
const STEP_LABELS = ['标准问答', '用户停顿思考', '用户打断', '用户附和']

const SCENARIO_TAKEAWAYS = [
  '半双工必须等静音超过阈值 τ 才敢开口，τ 调大必然拖慢每一轮；全双工直接结合语义与韵律判断用户说完了。',
  '阈值调小会抢话，调大每轮都慢，这是 VAD 方案躲不开的两难。全双工靠语义知道“调到……”还没说完。',
  '不外挂打断检测时，半双工完全听不见插话；外挂“听到人声就停”虽能停下，但会在“用户附和”场景误杀。',
  '全双工能区分“嗯”只是附和而不是夺麦，所以继续说完；单纯按音量触发的 VAD 停播会把附和当成打断。',
]

function pct(sec: number) {
  return `${Math.max(0, Math.min(100, (sec / TOTAL_SEC) * 100))}%`
}

function widthPct(start: number, end: number) {
  const clampedStart = Math.max(0, Math.min(TOTAL_SEC, start))
  const clampedEnd = Math.max(clampedStart, Math.min(TOTAL_SEC, end))
  return `${((clampedEnd - clampedStart) / TOTAL_SEC) * 100}%`
}

function buildScenario(
  step: number,
  tau: number,
  vadInterrupt: boolean,
): { half: TrackResult; full: TrackResult } {
  if (step === 0) {
    const botStart = Number((2.3 + tau).toFixed(1))
    const botEnd = Number((botStart + 2.9).toFixed(1))
    return {
      half: {
        userBars: [{ start: 0.3, end: 2.3, label: '今天天气怎么样', tone: 'user' }],
        botBars: [{ start: botStart, end: botEnd, label: `等静音 ${tau.toFixed(1)}s 后回答`, tone: 'bot' }],
        ok: true,
        badge: `延迟 +${tau.toFixed(1)}s`,
        verdict: '要等静音超过阈值才开口，τ 越大越慢',
      },
      full: {
        userBars: [{ start: 0.3, end: 2.3, label: '今天天气怎么样', tone: 'user' }],
        botBars: [{ start: 2.5, end: 5.4, label: '0.2s 后直接回答', tone: 'bot' }],
        ok: true,
        badge: '快速接话',
        verdict: '不靠静音阈值，模型自己判断说完了',
      },
    }
  }

  if (step === 1) {
    const bargedIn = tau < 1.2
    const halfBotStart = bargedIn ? Number((1.8 + tau).toFixed(1)) : Number((4.0 + tau).toFixed(1))
    const halfBotEnd = Number((halfBotStart + 2.0).toFixed(1))
    return {
      half: {
        userBars: [
          { start: 0.3, end: 1.8, label: '帮我把空调调到', tone: 'user' },
          { start: 3.0, end: 4.0, label: '二十四度', tone: 'user' },
        ],
        botBars: [
          {
            start: halfBotStart,
            end: halfBotEnd,
            label: bargedIn ? '抢答（与后半句撞车）' : `等到 ${halfBotStart}s 才答`,
            tone: bargedIn ? 'overlap' : 'bot',
          },
        ],
        ok: !bargedIn,
        badge: bargedIn ? '抢话' : `每轮慢 ${tau.toFixed(1)}s`,
        verdict: bargedIn
          ? `τ=${tau.toFixed(1)}s < 1.2s，助手在 ${halfBotStart}s 抢答，与用户“二十四度”重叠`
          : `τ=${tau.toFixed(1)}s ≥ 1.2s，躲过了停顿，但每一轮都要多等 ${tau.toFixed(1)}s`,
      },
      full: {
        userBars: [
          { start: 0.3, end: 1.8, label: '帮我把空调调到', tone: 'user' },
          { start: 3.0, end: 4.0, label: '二十四度', tone: 'user' },
        ],
        botBars: [{ start: 4.2, end: 6.2, label: '好的，已调至 24 度', tone: 'bot' }],
        ok: true,
        badge: '耐心等说完',
        verdict: '模型根据语义知道“调到……”没说完，等完整后 0.2s 回答',
      },
    }
  }

  if (step === 2) {
    return {
      half: {
        userBars: [{ start: 5.0, end: 6.4, label: '等一下，换个问法', tone: 'user' }],
        botBars: vadInterrupt
          ? [{ start: 3.0, end: 5.5, label: '原播报（5.5s 被 VAD 掐断）', tone: 'cut' }]
          : [{ start: 3.0, end: 9.0, label: '原播报继续说到 9.0s（听不见插话）', tone: 'overlap' }],
        ok: vadInterrupt,
        badge: vadInterrupt ? '靠外挂 VAD 停下' : '无视打断',
        verdict: vadInterrupt
          ? '外挂 VAD 在 5.5s 掐断播放，但会带来场景 4 的误停副作用'
          : '助手继续说到 9.0s，用户的话被无视',
      },
      full: {
        userBars: [{ start: 5.0, end: 6.4, label: '等一下，换个问法', tone: 'user' }],
        botBars: [
          { start: 3.0, end: 5.6, label: '原播报（5.6s 主动停）', tone: 'cut' },
          { start: 6.6, end: 8.6, label: '响应新问题', tone: 'bot' },
        ],
        ok: true,
        badge: '及时停并转答',
        verdict: '助手在 5.6s 停下，并在 6.6s 到 8.6s 回答新问题',
      },
    }
  }

  return {
    half: {
      userBars: [{ start: 5.0, end: 5.4, label: '嗯', tone: 'user' }],
      botBars: vadInterrupt
        ? [{ start: 3.0, end: 5.4, label: '5.4s 被“嗯”误停', tone: 'overlap' }]
        : [{ start: 3.0, end: 9.0, label: '原播报继续说完', tone: 'bot' }],
      ok: !vadInterrupt,
      badge: vadInterrupt ? '被附和误停' : '继续（但无法打断）',
      verdict: vadInterrupt
        ? '外挂 VAD 把“嗯”当成人声打断，助手在 5.4s 被误停'
        : '助手继续说完，但它也永远听不到真正的打断',
    },
    full: {
      userBars: [{ start: 5.0, end: 5.4, label: '嗯', tone: 'user' }],
      botBars: [{ start: 3.0, end: 9.0, label: '识别为附和，继续说完', tone: 'bot' }],
      ok: true,
      badge: '分辨出附和',
      verdict: '模型知道“嗯”只是附和不是打断，继续说完',
    },
  }
}

function SwimlaneCard({
  title,
  icon,
  result,
  accentClass,
}: {
  title: string
  icon: React.ReactNode
  result: TrackResult
  accentClass: string
}) {
  const barTone = (tone: IntervalBar['tone']) => {
    switch (tone) {
      case 'user':
        return 'border-sky-400/70 bg-sky-500/20 text-sky-900 dark:bg-sky-500/25 dark:text-sky-100'
      case 'bot':
        return 'border-emerald-400/70 bg-emerald-500/20 text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-100'
      case 'cut':
        return 'border-amber-400/70 bg-amber-500/20 text-amber-900 dark:bg-amber-500/25 dark:text-amber-100'
      case 'overlap':
        return 'border-rose-400/80 bg-rose-500/20 text-rose-900 dark:bg-rose-500/25 dark:text-rose-100'
    }
  }

  return (
    <div className={cn('min-w-0 rounded-xl border bg-white/95 p-3.5 dark:bg-slate-950/75', accentClass)}>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
          {icon}
          <span>{title}</span>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
            result.ok
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
          )}
        >
          {result.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
          {result.badge}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[540px] space-y-2">
          {/* Axis ticks */}
          <div className="flex items-center">
            <div className="w-12 shrink-0 text-[10px] font-mono text-slate-400">时间</div>
            <div className="relative h-4 flex-1 border-b border-slate-200 dark:border-slate-800">
              {[0, 2, 4, 6, 8, 10].map((t) => (
                <span
                  key={t}
                  style={{ left: pct(t) }}
                  className="absolute -translate-x-1/2 font-mono text-[10px] text-slate-400"
                >
                  {t}s
                </span>
              ))}
            </div>
          </div>

          {/* User lane */}
          <div className="flex items-center gap-2">
            <div className="w-10 shrink-0 text-[11px] font-semibold text-sky-700 dark:text-sky-300">用户</div>
            <div className="relative h-8 flex-1 rounded-lg bg-slate-100/80 dark:bg-slate-900/90">
              {result.userBars.map((bar, i) => (
                <div
                  key={i}
                  style={{ left: pct(bar.start), width: widthPct(bar.start, bar.end) }}
                  className={cn(
                    'absolute top-1 bottom-1 flex items-center overflow-hidden rounded-md border px-1.5 text-[11px] font-medium whitespace-nowrap',
                    barTone(bar.tone),
                  )}
                  title={`${bar.label} (${bar.start}s–${bar.end}s)`}
                >
                  <span className="truncate">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bot lane */}
          <div className="flex items-center gap-2">
            <div className="w-10 shrink-0 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">助手</div>
            <div className="relative h-8 flex-1 rounded-lg bg-slate-100/80 dark:bg-slate-900/90">
              {result.botBars.map((bar, i) => (
                <div
                  key={i}
                  style={{ left: pct(bar.start), width: widthPct(bar.start, bar.end) }}
                  className={cn(
                    'absolute top-1 bottom-1 flex items-center overflow-hidden rounded-md border px-1.5 text-[11px] font-medium whitespace-nowrap',
                    barTone(bar.tone),
                  )}
                  title={`${bar.label} (${bar.start}s–${bar.end}s)`}
                >
                  <span className="truncate">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{result.verdict}</p>
    </div>
  )
}

export function DuplexTimelineAnim() {
  const [step, setStep] = useState(0)
  const [tau, setTau] = useState(0.8)
  const [vadInterrupt, setVadInterrupt] = useState(false)

  const { half, full } = buildScenario(step, tau, vadInterrupt)

  return (
    <AnimationStage
      title="对讲机 vs 电话：同一段对话两种世界"
      subtitle="示意数据，非实测；拖动 VAD 静音阈值 τ 或切换外挂打断，对照半双工与全双工"
      stepLabels={STEP_LABELS}
      step={step}
      onStepChange={setStep}
      intervalMs={3200}
      controlsExtra={
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <span className="font-mono text-[11px]">VAD 阈值 τ={tau.toFixed(1)}s</span>
            <input
              type="range"
              min={0.3}
              max={1.5}
              step={0.1}
              value={tau}
              aria-label="VAD 静音阈值"
              onChange={(e) => setTau(Number(e.target.value))}
              className="w-20 accent-sky-600 cursor-pointer"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={vadInterrupt}
              onChange={(e) => setVadInterrupt(e.target.checked)}
              className="accent-sky-600 cursor-pointer"
            />
            <span>半双工外挂“检测到人声就停”的 VAD 打断</span>
          </label>
        </div>
      }
    >
      <div className="min-w-0 space-y-3.5">
        <SwimlaneCard
          title="半双工（对讲机：VAD 静音阈值控制）"
          icon={<Radio className="h-4 w-4 text-amber-500" />}
          result={half}
          accentClass="border-slate-200 dark:border-slate-800"
        />
        <SwimlaneCard
          title="全双工（电话：边听边说，模型自决时机）"
          icon={<Phone className="h-4 w-4 text-emerald-500" />}
          result={full}
          accentClass="border-emerald-200/80 dark:border-emerald-500/30"
        />

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-slate-200">
          <div className="font-semibold text-sky-800 dark:text-sky-300">
            本场景结论（{STEP_LABELS[step]}）
          </div>
          <p className="mt-0.5">{SCENARIO_TAKEAWAYS[step]}</p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            注：真实模型的停顿阈值、反应延迟各不相同，这里的数字仅为演示。
          </p>
        </div>
      </div>
    </AnimationStage>
  )
}
