import { ArrowLeft, ExternalLink, ShieldAlert } from 'lucide-react'
import { CompanyPill } from '@/components/interview/SourceBadges'
import { COMPANIES, QUESTIONS, SOURCES } from '@/data/interview'

export function InterviewSourcesPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const uncertainQuestions = QUESTIONS.filter((q) => q.uncertain)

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
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">来源、方法与免责说明</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          面试专区的题目来自公开可检索的面经与题库。本页列出全部 {SOURCES.length} 条来源，
          并说明收录标准、“高频”的判定方式，以及我们已知的不确定之处。
        </p>
      </header>

      <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-[13px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold">
          <ShieldAlert className="h-3.5 w-3.5" />
          收录与标注规则
        </div>
        <ul className="list-disc space-y-1 pl-5">
          <li>只登记检索时实际打开并读过正文的公开页面；URL 原样保存，不做短链或跳转。</li>
          <li>牛客等站点常只显示“月-日”而不显示年份，来源表中<strong>如实保留原始日期文案</strong>，不补年份。</li>
          <li>来源按性质分为：亲历帖、聚合站整理、汇总统计、GitHub 题库、岗位描述。后三类不能当作“某公司真题”。</li>
          <li>无法对应到单篇原帖的题目标注为<strong>综合整理</strong>，不编造出处。</li>
          <li>
            “高频”= 本站收录的来源中，去掉已知转载后仍有 <strong>3 篇及以上</strong>提到该题；
            这只反映本站样本，不代表真实出题频率。
          </li>
          <li>面经原帖的真实性无法独立核验；部分帖子带培训引流性质，内容可信度需自行判断。</li>
          <li>所有参考答案为本站基于公开技术资料的整理，不是任何公司的标准答案。</li>
        </ul>
      </section>

      {COMPANIES.map((company) => {
        const list = SOURCES.filter((s) => s.company === company)
        if (list.length === 0) return null
        return (
          <section key={company} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1424]">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <CompanyPill company={company} />
              <span>{list.length} 条来源</span>
            </h2>
            <ul className="space-y-2.5">
              {list.map((s) => (
                <li key={s.id} className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-start gap-1 text-[13px] font-medium text-sky-700 underline-offset-2 hover:underline dark:text-sky-300"
                  >
                    {s.title}
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                  </a>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{s.id}</span> · {s.platform} · {s.kind} · {s.dateNote}
                  </div>
                  {s.note && (
                    <div className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300">注：{s.note}</div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
        <h2 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
          标注了“存疑与边界”的题目（{uncertainQuestions.length} 道）
        </h2>
        <ul className="space-y-2 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
          {uncertainQuestions.map((q) => (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onNavigate(`/interview#${q.id}`)}
                className="text-left font-semibold text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-300 cursor-pointer"
              >
                {q.title}
              </button>
              <p className="text-slate-600 dark:text-slate-400">{q.uncertain}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
