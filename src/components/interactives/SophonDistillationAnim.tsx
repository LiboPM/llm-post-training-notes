import { useState } from 'react'
import { Flame, Lock, Sparkles } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { crossEntropyOneHot, klDivergence } from '@/lib/sophonMath'
import { cn } from '@/lib/utils'

type DistillScenario = 'transcribe' | 'continue' | 'paralinguistic'

const SCENARIOS: Record<
  DistillScenario,
  {
    label: string
    teacherInput: string
    studentInput: string
    targetDesc: string
    tokens: string[]
    teacherProbs: number[]
    studentProbs: number[]
    note: string
  }
> = {
  transcribe: {
    label: '转写任务（y = 标注转写）',
    teacherInput: '文字输入：“请帮我把空调调到 24 度”',
    studentInput: '音频输入：16kHz 波形 → 编码器 → MLP 连接层',
    targetDesc: '在回答位置 y（标注转写文本）上对齐整个词表分布',
    tokens: ['请', '帮', '把', '空', '调'],
    teacherProbs: [0.74, 0.14, 0.06, 0.04, 0.02],
    studentProbs: [0.62, 0.19, 0.1, 0.05, 0.04],
    note: 'KL 不仅要求学生猜中“请”，还把老师给“帮/把”等近义候选项的概率形状一起传给学生，避免过拟合单一标准答案。',
  },
  continue: {
    label: '续写任务（y = 老师自生成回复）',
    teacherInput: '文字输入：“17 乘以 23 等于多少？”',
    studentInput: '音频输入：朗读上述问题的 16kHz 语音',
    targetDesc: '让老师先读文字生成回复 y，学生听语音去对齐老师在 y 每个位置的分布',
    tokens: ['391', '大约', '先算', '等于', '其他'],
    teacherProbs: [0.58, 0.05, 0.24, 0.1, 0.03],
    studentProbs: [0.46, 0.09, 0.28, 0.12, 0.05],
    note: '因为老师与学生共用同一份冻结的 Qwen4 权重，只要音频嵌入能触发和文字几乎一样的激活，模型原有的逻辑与知识能力几乎不掉（DuplexJev 论文 qa100：听音频 90% vs 读文字 91%）。',
  },
  paralinguistic: {
    label: '局限演示：问语气 / 性别',
    teacherInput: '文字输入：“我没事。” + 问：说话人是男是女？',
    studentInput: '音频输入：带明显女性声线与叹气的“我没事。”',
    targetDesc: '老师只看文字根本听不到声音，只能给出接近 50/50 的文字先验！',
    tokens: ['A. 男', 'B. 女'],
    teacherProbs: [0.52, 0.48],
    studentProbs: [0.51, 0.49],
    note: 'DuplexJev 论文（arXiv:2610.02638 §4.3）实验证明：即使编码器末层线性探针能以 97.5% 准确率读出性别，纯蒸馏 6k 步后学生仍停在随机水平（53%）。必须靠后续单 token 选项交叉熵（Answer-token CE）才能教会模型听语气和性别。',
  },
}

export function SophonDistillationAnim() {
  const [step, setStep] = useState(2)
  const [scenario, setScenario] = useState<DistillScenario>('continue')

  const sc = SCENARIOS[scenario]
  const klVal = klDivergence(sc.teacherProbs, sc.studentProbs)
  const ceVal = crossEntropyOneHot(sc.studentProbs, 0)

  return (
    <AnimationStage
      title="连接层对齐：同权重冻结老师 / 学生双路 KL 蒸馏"
      subtitle="老师读文字、学生听语音，二者共用同一份冻结的 Qwen4，梯度只回传给 SwiGLU MLP 连接层。"
      stepLabels={[
        '1. 老师支路：读文字产软分布 p_老师',
        '2. 学生支路：听音频过 MLP 产 p_学生',
        '3. 计算 KL(p_老师 || p_学生) 并仅回传给 MLP',
      ]}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        {/* Scenario switcher */}
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(SCENARIOS) as DistillScenario[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setScenario(key)}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                scenario === key
                  ? key === 'paralinguistic'
                    ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
              )}
            >
              {SCENARIOS[key].label}
            </button>
          ))}
        </div>

        {/* Dual-path Architecture Diagram */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Teacher Branch */}
          <div
            className={cn(
              'rounded-xl border p-3.5 transition lg:col-span-5',
              step === 0
                ? 'border-sky-500 bg-sky-50/80 ring-2 ring-sky-500/30 dark:bg-sky-950/40'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
                老师支路（无梯度 · 读文字）
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Lock className="h-3 w-3" /> 全程冻结
              </span>
            </div>
            <div className="mt-2.5 space-y-2 text-[11px]">
              <div className="rounded-lg border border-sky-200 bg-white px-2.5 py-2 dark:border-sky-800 dark:bg-slate-950">
                <div className="font-semibold text-slate-800 dark:text-slate-100">{sc.teacherInput}</div>
              </div>
              <div className="text-center text-slate-400">↓ 查词嵌入表 embed_tokens</div>
              <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-slate-100/90 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800/80">
                <span className="font-bold text-slate-800 dark:text-slate-100">Qwen4-35B-A3B</span>
                <span className="font-mono text-[10px] text-slate-500">stop_grad</span>
              </div>
              <div className="text-center text-slate-400">↓ 回复位置 y 输出软概率分布</div>
              <div className="rounded-lg bg-sky-600/10 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
                p_老师(y_t | 文字, y_&lt;t)
              </div>
            </div>
          </div>

          {/* Center KL Loss & Grad Backprop */}
          <div
            className={cn(
              'flex flex-col items-center justify-center rounded-xl border p-3 text-center transition lg:col-span-2',
              step === 2
                ? 'border-emerald-500 bg-emerald-50/90 ring-2 ring-emerald-500/30 dark:bg-emerald-950/40'
                : 'border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/50',
            )}
          >
            <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-1 text-xs font-extrabold text-slate-900 dark:text-white">
              Token 级 KL
            </div>
            <div className="mt-1 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              KL(p_师 ‖ p_生)
            </div>
            <div className="mt-2 rounded-md bg-white/90 px-2 py-1 font-mono text-[10px] text-slate-700 dark:bg-slate-950 dark:text-slate-200">
              当前 KL = {klVal.toFixed(3)}
            </div>
            <div className="mt-1 rounded-md bg-white/90 px-2 py-1 font-mono text-[10px] text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              单点 CE = {ceVal.toFixed(3)}
            </div>
            <div className="mt-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              反向梯度只更新 MLP
            </div>
          </div>

          {/* Student Branch */}
          <div
            className={cn(
              'rounded-xl border p-3.5 transition lg:col-span-5',
              step === 1
                ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/30 dark:bg-amber-950/40'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                学生支路（听语音 · 仅训连接层）
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                <Flame className="h-3 w-3" /> MLP 可训练
              </span>
            </div>
            <div className="mt-2.5 space-y-2 text-[11px]">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                <span className="text-slate-700 dark:text-slate-200">Qwen3-ASR 编码器</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                  <Lock className="h-2.5 w-2.5" /> 冻结
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border-2 border-amber-400 bg-amber-50 px-2.5 py-2 dark:border-amber-500 dark:bg-amber-950/60">
                <span className="font-bold text-amber-900 dark:text-amber-200">
                  SwiGLU MLP 连接层（唯一更新权重）
                </span>
                <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  ∇θ 更新
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-slate-100/90 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800/80">
                <span className="font-bold text-slate-800 dark:text-slate-100">同一份 Qwen4-35B-A3B</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                  <Lock className="h-2.5 w-2.5" /> 冻结
                </span>
              </div>
              <div className="rounded-lg bg-amber-600/10 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                p_学生(y_t | 音频, y_&lt;t)
              </div>
            </div>
          </div>
        </div>

        {/* Distribution Comparison Bars */}
        <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              当前场景候选词分布对比：{sc.targetDesc}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sc.tokens.map((tok, idx) => {
              const tp = sc.teacherProbs[idx]
              const sp = sc.studentProbs[idx]
              return (
                <div
                  key={tok}
                  className="rounded-lg border border-slate-100 bg-slate-50/70 p-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-700 dark:text-slate-200">
                    <span className="font-mono">{tok}</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      师 {(tp * 100).toFixed(0)}% / 生 {(sp * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-sky-500" style={{ width: `${tp * 100}%` }} />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-amber-500" style={{ width: `${sp * 100}%` }} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <p
            className={cn(
              'mt-3 rounded-lg px-3 py-2 text-xs leading-relaxed',
              scenario === 'paralinguistic'
                ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                : 'bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200',
            )}
          >
            {sc.note}
          </p>
        </div>
      </div>
    </AnimationStage>
  )
}
