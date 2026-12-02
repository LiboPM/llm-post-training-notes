import { AlertTriangle, CarFront, Cpu, HelpCircle, Lightbulb } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RichText } from './RichText'

type Tone = 'cockpit' | 'ascend' | 'warning' | 'tip' | 'uncertain'

const TONE_META: Record<
  Tone,
  {
    label: string
    icon: typeof CarFront
    container: string
    badge: string
  }
> = {
  cockpit: {
    label: '车端多模态座舱实战',
    icon: CarFront,
    container:
      'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/20',
    badge: 'text-emerald-700 dark:text-emerald-300',
  },
  ascend: {
    label: '昇腾 NPU / ModelArts 适配',
    icon: Cpu,
    container:
      'border-indigo-200 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-950/25',
    badge: 'text-indigo-700 dark:text-indigo-300',
  },
  warning: {
    label: '工程高频踩坑警告',
    icon: AlertTriangle,
    container:
      'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-950/20',
    badge: 'text-rose-700 dark:text-rose-300',
  },
  tip: {
    label: '工程经验法则',
    icon: Lightbulb,
    container:
      'border-sky-200 bg-sky-50/70 dark:border-sky-500/30 dark:bg-sky-950/20',
    badge: 'text-sky-700 dark:text-sky-300',
  },
  uncertain: {
    label: '版本差异与存疑说明',
    icon: HelpCircle,
    container:
      'border-slate-300 bg-slate-100/80 dark:border-slate-600/70 dark:bg-slate-800/50',
    badge: 'text-slate-700 dark:text-slate-300',
  },
}

export function EngineeringNote({
  tone,
  title,
  body,
}: {
  tone: Tone
  title: string
  body: string[]
}) {
  const meta = TONE_META[tone]
  const Icon = meta.icon

  return (
    <div className={cn('my-4 rounded-xl border px-4 py-3.5', meta.container)}>
      <div className={cn('mb-1.5 flex items-center gap-2 text-xs font-bold tracking-wide', meta.badge)}>
        <Icon className="h-4 w-4 shrink-0" />
        <span>{meta.label}</span>
        <span className="opacity-50">·</span>
        <span className="font-semibold text-slate-900 dark:text-slate-100">{title}</span>
      </div>
      <div className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {body.map((line, i) => (
          <p key={i}>
            <RichText text={line} />
          </p>
        ))}
      </div>
    </div>
  )
}
