import { RichText } from './RichText'

interface StepHeadingProps {
  id: string
  index: number
  title: string
  lead?: string
}

export function StepHeading({ id, index, title, lead }: StepHeadingProps) {
  return (
    <div id={id} className="scroll-mt-20 pt-5 first:pt-0">
      <div className="flex items-start gap-3 border-t border-dashed border-slate-200 pt-5 dark:border-slate-800">
        <span
          aria-hidden="true"
          className="flex h-9 min-w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-600 px-1.5 text-white shadow-sm dark:bg-indigo-500"
        >
          <span className="text-[9px] leading-none opacity-80">台阶</span>
          <span className="font-mono text-sm leading-tight font-bold">{index}</span>
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
            <span className="sr-only">第 {index} 级台阶：</span>
            <RichText text={title} />
          </h3>
          {lead && (
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
              <RichText text={lead} />
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
