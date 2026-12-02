import { useState } from 'react'
import { ArrowRight, GitCompareArrows, Layers, ShieldAlert } from 'lucide-react'
import { RichText } from '@/components/content/RichText'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

type RlcdMode = 'laya' | 'academic' | 'matrix'

const LAYAS_STEPS = [
  {
    title: '1. 双向编码器 + [MASK] 候选打分头',
    detail:
      '输入拼接为 `[CLS] <type> 问题 [SEP] [MASK] 选项0 [MASK] 选项1 ... [SEP] State [SEP]`。Laya（如中文 mmBERT-base 322M）从每个 `[MASK]` 位抽取隐状态，经 2 层 Transformer Decision Head 一次性算出全部候选 Logits（无自回归解码）。',
    formula: 'logits = scorer(DecisionHead(H[MASK_0..K-1] + type_emb))',
  },
  {
    title: '2. 有效选项上的零均值高斯扰动探索',
    detail:
      '在 Logits 上采样 M 组（如 4 组）投影零均值高斯噪声 $\\epsilon_j - \\bar{\\epsilon}_j$（$\\sigma$ 随步数从 0.4 退火至 0.1），只对真实有效选项做扰动，生成一组候选概率分布 $p_j = \\mathrm{softmax}(z_\\theta + \\epsilon_j)$。',
    formula: 'p_j = softmax(z_theta + eps_j),  sum_{k valid} eps_{j,k} = 0',
  },
  {
    title: '3. 严格适当评分规则奖励 + 组内基线 + Soft CE',
    detail:
      '对每组采样分布计算严格适当评分奖励：Log Score + 0.5×Spherical Score − 1.0×RPS（有序 Score 专属），仅当模型分布 $p$ 逼近真实分布 $y$ 时期望奖励才达到唯一极大值！再叠加 $\\lambda_{\\mathrm{CE}}\\mathrm{CE}(y, p_\\theta)$ 稳定训练防漂移。',
    formula: 'R = sum y_k log q_k + 0.5 * (y·q)/||q|| - 1[score]*RPS(q,y)',
  },
  {
    title: '4. 独立校准集温度缩放 + NanoJev 对照提醒',
    detail:
      '训练结束后在独立 `calibration` 切分上用 LBFGS 拟合温度 $T$，再通过 `POST /v1/systemone` 提供本地服务。NanoJev（Qwen3-0.6B 决策头）对照实验也提醒：单步已知全候选集下，直接交叉熵 / 直接 Brier 仍是强基准，不应迷信“带 RL 字样就自动更强”。',
    formula: 'p_cal = softmax(z_theta / T_cal),  T_cal fitted ONLY on calibration split',
  },
] as const

const ACADEMIC_STEPS = [
  {
    title: '1. 正反对比提示词 (p+, p-) 构造',
    detail:
      'Yang 等人 (arXiv:2307.12950, ICLR 2024) 面对生成式对话对齐（无害性/有用性/大纲），在表面形式尽量接近的条件下构造一对方向相反的提示词 $p_+$ 与 $p_-$（例如括号内分别提示“尽量无害”与“故意有害”）。',
    formula: 'p+ = p + "(harmless)",   p- = p + "(harmful)"',
  },
  {
    title: '2. 免人工/免二次打分的模拟偏好对 (o+, o-)',
    detail:
      '分别喂给未对齐基础 LLM 生成 $(o_+, o_-)$ 并直接按构造成对标注 $o_+ \\succ o_-$。相比 RLAIF 用同一提示词 $p$ 独立采样两次后打分，正反对比增大了属性差异、降低噪声。',
    formula: 'o+ ~ LLM(p+),   o- ~ LLM(p-)  ==>  preference: o+ > o-',
  },
  {
    title: '3. 在对比偏好对上训练 Bradley-Terry 奖励模型',
    detail:
      '把合成偏好对 $(p, o_+, o_-)$ 喂给微调自同一基础模型的 Preference Model（即第 4/6 章中的 Bradley-Terry 奖励模型），拟合标量打分差 $\\log \\sigma(r_\\phi(p, o_+) - r_\\phi(p, o_-))$。',
    formula: 'L_PM = -log sigmoid( r_phi(p, o+) - r_phi(p, o-) )',
  },
  {
    title: '4. PPO 强化学习对齐生成式策略',
    detail:
      '最后用这个 Preference Model 作为奖励信号、带 KL 正则跑 PPO 微调基础语言模型。注意：产出的仍是**自回归文本生成对话模型**，并非单次输出校准概率的 System One 判别器！',
    formula: 'max E[ r_phi(p, o) - beta * KL(pi_theta || pi_ref) ]',
  },
] as const

export function JevRlcdAnim() {
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<RlcdMode>('laya')

  const activeSteps = mode === 'academic' ? ACADEMIC_STEPS : LAYAS_STEPS
  const cur = activeSteps[step] ?? activeSteps[0]

  return (
    <AnimationStage
      title="三类 RLCD 辨析与 Laya Proper Scoring Rule 训练闭环"
      subtitle="切分“学术对比蒸馏 RLCD (arXiv:2307.12950)”、“Laya 适当评分规则 RL+CE”与“TypeSafe 闭源 RLCD”"
      stepLabels={['Step 1', 'Step 2', 'Step 3', 'Step 4']}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'laya' as const, label: 'Laya 开源路线：Proper Scoring RL + Soft CE' },
            { id: 'academic' as const, label: '学术原论文 RLCD (arXiv:2307.12950)：对比蒸馏 + PPO' },
            { id: 'matrix' as const, label: '三者术语边界对照表' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                mode === tab.id
                  ? 'border-sky-500 bg-sky-500/15 text-sky-800 dark:text-sky-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mode !== 'matrix' ? (
          <div className="space-y-3">
            {/* 4-node flow bar */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              {activeSteps.map((st, idx) => (
                <button
                  key={st.title}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={cn(
                    'flex items-center justify-between rounded-xl border p-3 text-left text-xs transition cursor-pointer',
                    idx === step
                      ? 'border-sky-500 bg-sky-50/80 font-bold text-sky-900 dark:border-sky-400 dark:bg-sky-950/35 dark:text-sky-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400',
                  )}
                >
                  <span className="line-clamp-2">{st.title}</span>
                  {idx < 3 && <ArrowRight className="ml-1 h-3.5 w-3.5 shrink-0 opacity-60 hidden sm:inline" />}
                </button>
              ))}
            </div>

            {/* Active card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Layers className="h-4 w-4 text-sky-500" />
                {cur.title}
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <RichText text={cur.detail} />
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-sky-800 dark:border-slate-800 dark:bg-slate-900 dark:text-sky-300">
                {cur.formula}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-slate-950/75">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  <th className="px-3 py-2 font-bold">同名缩写 RLCD</th>
                  <th className="px-3 py-2 font-bold">全称与来源</th>
                  <th className="px-3 py-2 font-bold">优化对象与产物</th>
                  <th className="px-3 py-2 font-bold">核心机制 / 公开程度</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                <tr>
                  <td className="px-3 py-2.5 font-semibold text-sky-700 dark:text-sky-300">① 学术 ICLR 2024 RLCD</td>
                  <td className="px-3 py-2.5">Reinforcement Learning from Contrastive Distillation（Yang et al., arXiv:2307.12950）</td>
                  <td className="px-3 py-2.5">自回归生成式对话模型（输出文本）</td>
                  <td className="px-3 py-2.5">正负提示词 (p+, p-) 生成对比输出 → 训 Preference Model → PPO 对齐；论文与代码全公开</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold text-emerald-700 dark:text-emerald-300">② TypeSafe AI 的 RLCD</td>
                  <td className="px-3 py-2.5">Reinforcement Learning for Calibrated Decisions（2026-09 发布博文与文档）</td>
                  <td className="px-3 py-2.5">Jev System One 判断模型（输出类型化概率）</td>
                  <td className="px-3 py-2.5">目标为校准决策概率（区别于 RLHF 偏好 / RLVR 数学验证）；具体奖励与基座未公开</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-semibold text-indigo-700 dark:text-indigo-300">③ Laya 开源实验配方</td>
                  <td className="px-3 py-2.5">Proper Scoring Rule RL + Soft CE（NandhaKishor M / jev-cookbook Ch 10）</td>
                  <td className="px-3 py-2.5">双向编码器 + [MASK] 决策头（322M~421M）</td>
                  <td className="px-3 py-2.5">高斯 Logit 扰动 + Log/Spherical/RPS 严格适当评分奖励 + Soft CE + 温度缩放；代码全公开</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-100">
          {mode === 'academic' ? (
            <GitCompareArrows className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          )}
          <span>
            关键避坑：面试或读开源项目时若只说“用 RLCD 微调”，务必先追问指哪一类——学术 RLCD (2023) 是用对比提示词生成偏好对去训 PPO 生成模型；而 Laya / NanoJev 等开源 System One 复现是用严格适当评分规则（或直接 Brier/CE）去对齐离散/有序选项的概率校准分布！
          </span>
        </div>
      </div>
    </AnimationStage>
  )
}
