import { useEffect, useState } from 'react'
import { ArrowLeft, CheckCircle2, CornerDownRight, Link2, OctagonAlert, Terminal } from 'lucide-react'
import { CodeBlock } from '@/components/content/CodeBlock'
import { RichText } from '@/components/content/RichText'
import { InteractiveEmbed } from '@/components/interactives/InteractiveRegistry'
import { SourceList } from '@/components/interview/SourceBadges'
import { CODING_PROBLEMS, getCodingPlacements } from '@/data/interview'
import { useInterviewPrefs } from '@/components/layout/InterviewPrefsContext'
import { CHAPTERS } from '@/data/chapters'
import { cn } from '@/lib/utils'

function sectionLabel(ref: string): string {
  const [slug, sectionId] = ref.split('#')
  const chapter = CHAPTERS.find((c) => c.slug === slug)
  const section = chapter?.sections.find((s) => s.id === sectionId)
  if (!chapter || !section) return ref
  return `第 ${chapter.number} 章 · ${section.title}`
}

export function InterviewCodingPage({
  onNavigate,
  initialId,
}: {
  onNavigate: (path: string) => void
  initialId?: string
}) {
  const [activeId, setActiveId] = useState(
    CODING_PROBLEMS.find((p) => p.id === initialId)?.id ?? CODING_PROBLEMS[0].id,
  )
  const active = CODING_PROBLEMS.find((p) => p.id === activeId) ?? CODING_PROBLEMS[0]
  const { markViewed } = useInterviewPrefs()
  useEffect(() => {
    markViewed(`code:${active.id}`)
  }, [active.id, markViewed])
  const placements = getCodingPlacements(active.id)

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-14">
      <button
        type="button"
        onClick={() => onNavigate('/interview')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300 cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        返回面试专区
      </button>

      <section className="rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-[#0d1629] dark:to-[#0a1324]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
            <Terminal className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              手撕代码 · {CODING_PROBLEMS.length} 道经典题
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              每题给出可直接运行的 PyTorch 参考实现、考点拆解、复杂度、追问与踩坑点
            </p>
          </div>
        </div>
        <div className="mt-4 inline-flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[12px] leading-relaxed text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            这些代码存放在 <code className="font-mono">src/data/interview/code/*.py</code>，并由{' '}
            <code className="font-mono">scripts/verify_interview_code.py</code> 与 PyTorch 官方算子（
            <code className="font-mono">F.scaled_dot_product_attention</code>、
            <code className="font-mono">F.cross_entropy</code>、<code className="font-mono">F.rms_norm</code> 等）逐一对拍；页面展示的就是被校验过的那一份源码。
          </span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CODING_PROBLEMS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActiveId(p.id)}
            className={cn(
              'rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer',
              activeId === p.id
                ? 'border-violet-500 bg-violet-500/15 font-bold text-violet-700 dark:text-violet-300'
                : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800',
            )}
          >
            <div className="text-[10px] font-normal opacity-70">{p.frequency}</div>
            <div className="mt-0.5">{p.title}</div>
          </button>
        ))}
      </div>

      <article id={active.id} className="space-y-4 scroll-mt-20">
        <header className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{active.title}</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{active.tagline}</p>
          <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-sm leading-relaxed text-slate-800 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-slate-200">
            <strong>题面：</strong>
            {active.prompt}
          </p>
        </header>

        <CodeBlock title={`${active.title} · PyTorch 参考实现`} language="python" code={active.code} />

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]">
          <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">考点拆解</div>
          <ul className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {active.keyPoints.map((k, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
                <div>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{k.label}：</span>
                  <RichText text={k.detail} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">复杂度：</span>
            <RichText text={active.complexity} />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <CornerDownRight className="h-3.5 w-3.5 text-emerald-500" />
              常见追问 / 变形
            </div>
            <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
              {active.followups.map((f, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                  <RichText text={f} />
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-500/25 dark:bg-rose-500/10">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
              <OctagonAlert className="h-3.5 w-3.5" />
              高频 Bug
            </div>
            <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
              {active.pitfalls.map((p, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-rose-500" />
                  <RichText text={p} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        {placements.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-500/25 dark:bg-indigo-500/10">
            <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">在手册中出现的位置</span>
            {placements.map((ref) => (
              <button
                key={ref}
                type="button"
                onClick={() => onNavigate(`/chapter/${ref}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:border-indigo-400 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300 cursor-pointer"
              >
                回到：{sectionLabel(ref)}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {active.related.map((ref) => (
            <button
              key={ref}
              type="button"
              onClick={() => onNavigate(`/chapter/${ref}`)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
            >
              <Link2 className="h-3 w-3" />
              {sectionLabel(ref)}
            </button>
          ))}
        </div>

        {active.interactive && (
          <div>
            <InteractiveEmbed id={active.interactive} />
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">该题出现的公开面经</div>
          <SourceList ids={active.sources} />
        </div>
      </article>
    </div>
  )
}
