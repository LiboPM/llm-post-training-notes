import { ArrowLeft, ArrowRight, Code2, Lightbulb, ListChecks, ShieldAlert, Target } from 'lucide-react'
import { RichText } from '@/components/content/RichText'
import { CompanyPill, SourceList } from '@/components/interview/SourceBadges'
import { QUESTIONS, questionCompanies } from '@/data/interview'
import type { CompanyReport } from '@/data/interview'

export function InterviewCompanyPage({
  report,
  onNavigate,
}: {
  report: CompanyReport
  onNavigate: (path: string) => void
}) {
  const relatedQuestions = QUESTIONS.filter((q) => questionCompanies(q).includes(report.tag)).slice(0, 12)

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-14">
      <button
        type="button"
        onClick={() => onNavigate('/interview')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300 cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        返回面试专区
      </button>

      <header className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1424]">
        <div className="flex flex-wrap items-center gap-2">
          <CompanyPill company={report.tag} />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            基于 {report.sources.length} 条公开来源整理
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          {report.name} · 大模型算法 / 后训练面经概览
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          涉及团队 / 方向：{report.teams.join('、')}
        </p>
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-[12px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="mb-1 inline-flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-3.5 w-3.5" />
            本页性质说明
          </div>
          以下内容全部<strong>整理自公开帖子的题面转述</strong>，不包含任何内部或非公开信息；
          轮次划分只反映这些样本，<strong>不代表该公司的统一流程或题库</strong>。
        </div>
      </header>

      {/* 轮次 */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <ListChecks className="h-4 w-4 text-indigo-500" />
          公开面经中出现的轮次与问法
        </h2>
        {report.rounds.map((round) => (
          <div
            key={round.title}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{round.title}</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
              {round.items.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-500" />
                  <RichText text={item} />
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <SourceList ids={round.sources} compact />
            </div>
          </div>
        ))}
      </section>

      {/* 考察重点 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Target className="h-4 w-4 text-sky-500" />
          考察重点（样本中的共性）
        </h2>
        <ul className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {report.focus.map((f, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{f.label}：</span>
                <RichText text={f.detail} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-500/25 dark:bg-violet-500/10">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-violet-800 dark:text-violet-300">
            <Code2 className="h-4 w-4" />
            手撕与编程题
          </h2>
          <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
            {report.codingTasks.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-500" />
                {t}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onNavigate('/interview/coding')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-300 cursor-pointer"
          >
            去手撕代码专区 <ArrowRight className="h-3 w-3" />
          </button>
        </section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/10">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
            <Lightbulb className="h-4 w-4" />
            准备建议
          </h2>
          <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
            {report.tips.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                <RichText text={t} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 相关题目 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]">
        <h2 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">本站收录的相关题目</h2>
        <div className="flex flex-wrap gap-2">
          {relatedQuestions.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onNavigate(`/interview#${q.id}`)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300 cursor-pointer"
            >
              {q.title}
            </button>
          ))}
        </div>
      </section>

      {/* 局限 */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
        <h2 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">这份整理的局限</h2>
        <ul className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
          {report.caveats.map((c, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
              <RichText text={c} />
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">全部来源</div>
          <SourceList ids={report.sources} compact />
        </div>
      </section>
    </div>
  )
}
