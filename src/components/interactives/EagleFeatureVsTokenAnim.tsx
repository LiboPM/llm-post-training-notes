import { useState } from 'react'
import { ArrowRight, Lock } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

type Mode = 'token' | 'feature-only' | 'eagle1'

const MODES: Record<
  Mode,
  {
    name: string
    badge: string
    speedup: string
    desc: string
    stepNotes: string[]
  }
> = {
  token: {
    name: '纯 Token 自回归（标准小草稿模型）',
    badge: 'Vicuna-7B MT-bench: 1.5x',
    speedup: '1.5x',
    desc: '只看离散 token 序列 (t_1, t_2) 猜 t_3：小模型参数太少时，难以单靠浅层 embedding 复现大模型高层语义。',
    stepNotes: [
      '仅输入嵌入向量 e_1(“I”), e_2(“always”/“am”)',
      '1 层小头直接从离散输入重建全部上下文推理，表征贫瘠',
      '预测下一个 token 分布与目标模型差距较大，接受率偏低',
    ],
  },
  'feature-only': {
    name: '仅次顶层特征 f_t（不输入错位 token）',
    badge: 'Vicuna-7B MT-bench: 1.9x',
    speedup: '1.9x',
    desc: '输入 f_1(“I”) 试图直接预测下一步特征 f_2：但目标模型在 “I” 之后随机采样了 “am” 或 “always”，两个分支对应完全不同的 f_2！',
    stepNotes: [
      '拿到目标模型在 “I” 处的次顶层特征 f_I',
      '草稿头不知道采样器刚才抽中了 “am” 还是 “always”，只能输出两者的折中均值',
      '送入 LM Head 后概率被摊平（多峰模糊），严重拉低接受率',
    ],
  },
  eagle1: {
    name: 'EAGLE-1：次顶层特征 f_t + 错位 token e_{t+1}',
    badge: 'Vicuna-7B MT-bench: 2.8x',
    speedup: '2.8x',
    desc: '把特征 f_1 与已经采样落盘的下一步 token 嵌入 e_2 拼接输入：随机分支瞬间坍缩成确定分支，精准外推 f_2！',
    stepNotes: [
      '把目标特征 f_1 与刚采样的 token 嵌入 e_2(“always”) 拼接，过 FC 降维',
      '单层 Decoder 结合已知采样结果，无歧义预测连续特征 f̂_2',
      '直接复用冻结的目标 LM Head 输出下一分布 p̂_3，并把 (f̂_2, e_3) 拼回继续自回归！',
    ],
  },
}

export function EagleFeatureVsTokenAnim() {
  const [step, setStep] = useState(2)
  const [mode, setMode] = useState<Mode>('eagle1')

  const info = MODES[mode]

  return (
    <AnimationStage
      title="EAGLE-1 核心洞察：为什么需要“特征级自回归 + 错位 Token”？"
      subtitle="复现 EAGLE-1 论文 Fig. 3 & Fig. 4：对比纯 Token、纯 Feature 与 Feature+Shifted-Token 消解采样随机性的差异"
      stepLabels={['1. 构造输入序列', '2. 单层草稿头前向', '3. 复用冻结 LM Head 产出草稿']}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          {(['token', 'feature-only', 'eagle1'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-2 py-1 font-medium cursor-pointer transition',
                mode === m
                  ? m === 'eagle1'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300',
              )}
            >
              {m === 'token' ? '仅 Token' : m === 'feature-only' ? '仅 Feature' : 'EAGLE-1 (特征+错位Token)'}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{info.name}</div>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold',
              mode === 'eagle1'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            {info.badge}
          </span>
        </div>

        {/* Diagram Row */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4 items-stretch">
          {/* Input */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">输入层（t=1 → 预测 t=3）</div>
            <div className="space-y-1.5">
              {mode !== 'token' && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-mono text-[11px] text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                  f_1 = TargetHidden("I")
                </div>
              )}
              {mode !== 'feature-only' && (
                <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-mono text-[11px] text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                  {mode === 'eagle1' ? 'e_2 = Embed("always") ⬅ 错位+1!' : 'e_1 = Embed("I")'}
                </div>
              )}
              {mode === 'feature-only' && (
                <div className="rounded-lg border border-dashed border-rose-300 bg-rose-50/70 px-2.5 py-1.5 text-[11px] text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-200">
                  缺少采样结果 t_2：不知是 “am” 还是 “always”
                </div>
              )}
            </div>
          </div>

          {/* Projection / Draft Layer */}
          <div
            className={cn(
              'rounded-xl border p-3 text-xs transition-all',
              step >= 1
                ? 'border-indigo-400 bg-indigo-50/60 dark:border-indigo-500/40 dark:bg-indigo-950/30'
                : 'border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              <span>Autoregression Head</span>
              <ArrowRight className="h-3 w-3" />
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              {mode === 'eagle1' ? (
                <>
                  <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">FC([f_1 ; e_2]): 2d → d</div>
                  <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">1 层 Transformer Decoder</div>
                </>
              ) : (
                <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">1 层轻量 Transformer Decoder</div>
              )}
            </div>
          </div>

          {/* Intermediate / Ambiguity */}
          <div
            className={cn(
              'rounded-xl border p-3 text-xs transition-all',
              step >= 1
                ? mode === 'feature-only'
                  ? 'border-rose-400 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-950/30'
                  : 'border-sky-400 bg-sky-50/60 dark:border-sky-500/40 dark:bg-sky-950/30'
                : 'border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">草稿状态输出</div>
            {mode === 'feature-only' ? (
              <div className="space-y-1 text-[11px] text-rose-800 dark:text-rose-200">
                <div className="font-mono font-bold">f̂_2 ≈ E[f_am, f_always]</div>
                <div>连续特征被两分支平均拉糊！</div>
              </div>
            ) : mode === 'token' ? (
              <div className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                <div className="font-mono font-bold">h_draft (弱语义)</div>
                <div>仅凭浅层 token 嵌入推演，信息损失大。</div>
              </div>
            ) : (
              <div className="space-y-1 text-[11px] text-emerald-800 dark:text-emerald-200">
                <div className="font-mono font-bold">f̂_2 ≈ f_always (精准!)</div>
                <div>分支确定，连续表征高度规律可外推。</div>
              </div>
            )}
          </div>

          {/* Frozen LM Head */}
          <div
            className={cn(
              'rounded-xl border p-3 text-xs transition-all',
              step >= 2
                ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                : 'border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div className="mb-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <Lock className="h-3 w-3" />
              冻结目标 LM Head
            </div>
            <div className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
              <div className="font-mono">p̂_3 = Softmax(W_head · f̂_2)</div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {mode === 'eagle1' ? '高置信采样 t_3 → 拼入 (f̂_2, e_3) 继续！' : '预测置信度与接受率明显低于 EAGLE-1'}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
          <div>
            <strong>当前步骤解析：</strong>
            {info.stepNotes[step]}
          </div>
          <div className="mt-1 text-[11px] opacity-80">{info.desc}</div>
        </div>
      </div>
    </AnimationStage>
  )
}
