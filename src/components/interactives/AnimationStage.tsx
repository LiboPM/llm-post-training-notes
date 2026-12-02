import { useEffect, useState, type ReactNode } from 'react'
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface AnimationStageProps {
  title: string
  subtitle?: string
  stepLabels: string[]
  step: number
  onStepChange: (nextStep: number) => void
  intervalMs?: number
  controlsExtra?: ReactNode
  children: ReactNode
}

export function AnimationStage({
  title,
  subtitle,
  stepLabels,
  step,
  onStepChange,
  intervalMs = 2100,
  controlsExtra,
  children,
}: AnimationStageProps) {
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<0.6 | 1 | 1.6>(1)
  const [expanded, setExpanded] = useState(false)
  const total = stepLabels.length

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      onStepChange((step + 1) % total)
    }, intervalMs / speed)
    return () => window.clearInterval(timer)
  }, [playing, speed, step, total, intervalMs, onStepChange])

  const stageBody = (isModal: boolean) => (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#0a101d]',
        isModal && 'border-0 shadow-none',
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </div>
            {subtitle && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {controlsExtra}
          {!isModal && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(true)}
              title="剧场大屏展开（适合录屏演示）"
              className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">演示大屏</span>
            </Button>
          )}
        </div>
      </div>

      {/* Canvas / Stage */}
      <div className="bg-stage-grid p-4 sm:p-6">{children}</div>

      {/* Stepper & Playback Bar */}
      <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70">
        {/* Step pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {stepLabels.map((label, i) => {
            const active = i === step
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setPlaying(false)
                  onStepChange(i)
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer',
                  active
                    ? 'bg-sky-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <span className="font-mono text-[10px] opacity-80">{i + 1}</span>
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={playing ? 'emerald' : 'default'}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  暂停
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  播放动图
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                onStepChange((step - 1 + total) % total)
              }}
              aria-label="上一步"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                onStepChange((step + 1) % total)
              }}
              aria-label="下一步"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPlaying(false)
                onStepChange(0)
              }}
              aria-label="重置"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>倍速</span>
            {([0.6, 1, 1.6] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={cn(
                  'rounded-md px-2 py-0.5 font-mono text-[11px] transition cursor-pointer',
                  speed === s
                    ? 'bg-slate-900 text-white dark:bg-sky-500/20 dark:text-sky-300'
                    : 'hover:bg-slate-200/70 dark:hover:bg-slate-800',
                )}
              >
                {s}x
              </button>
            ))}
            <span className="ml-2 font-mono text-[11px]">
              Step {step + 1}/{total}
            </span>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="my-5">{stageBody(false)}</div>
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="w-[min(96vw,1080px)] max-h-[92vh] overflow-y-auto p-1">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          {stageBody(true)}
        </DialogContent>
      </Dialog>
    </>
  )
}
