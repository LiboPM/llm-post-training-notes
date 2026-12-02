import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface Trajectory {
  id: string
  summary: string
  tokens: number
  reward: number
}

const MIXED_GROUP: Trajectory[] = [
  { id: 'o₁', summary: '直接正确调用 set_climate(22°C)', tokens: 42, reward: 1.0 },
  { id: 'o₂', summary: '冗长自我纠结后调用成功', tokens: 168, reward: 1.0 },
  { id: 'o₃', summary: '格式正确但参数 zone 写错', tokens: 56, reward: 0.2 },
  { id: 'o₄', summary: 'JSON 括号未闭合解析失败', tokens: 38, reward: 0.0 },
  { id: 'o₅', summary: '长篇废话且漏调工具', tokens: 210, reward: 0.0 },
]

const ALL_CORRECT_GROUP: Trajectory[] = [
  { id: 'o₁', summary: '成功调用 set_climate(22°C)', tokens: 40, reward: 1.0 },
  { id: 'o₂', summary: '成功调用 set_climate(22°C)', tokens: 48, reward: 1.0 },
  { id: 'o₃', summary: '成功调用 set_climate(22°C)', tokens: 52, reward: 1.0 },
  { id: 'o₄', summary: '成功调用 set_climate(22°C)', tokens: 45, reward: 1.0 },
  { id: 'o₅', summary: '成功调用 set_climate(22°C)', tokens: 61, reward: 1.0 },
]

export function GrpoNormalizationAnim() {
  const [step, setStep] = useState(3)
  const [algo, setAlgo] = useState<'grpo' | 'drgrpo' | 'dapo'>('grpo')
  const [groupPreset, setGroupPreset] = useState<'mixed' | 'all1'>('mixed')

  const group = groupPreset === 'mixed' ? MIXED_GROUP : ALL_CORRECT_GROUP
  const mean = group.reduce((s, g) => s + g.reward, 0) / group.length
  const variance =
    group.reduce((s, g) => s + (g.reward - mean) ** 2, 0) / group.length
  const std = Math.sqrt(variance)
  const isDegenerate = std < 1e-6

  const calcAdv = (r: number) => {
    if (algo === 'drgrpo') {
      return r - mean // Dr.GRPO removes std division!
    }
    return isDegenerate ? 0 : (r - mean) / (std + 1e-6)
  }

  // Per-token loss weight factor illustration
  const calcTokenScale = (tokens: number) => {
    if (algo === 'grpo') return 1 / tokens
    if (algo === 'drgrpo') return 1 / 256 // constant budget denominator
    // DAPO token-level sum / sum(|o_i|)
    const totalTokens = group.reduce((s, g) => s + g.tokens, 0)
    return 1 / (totalTokens / group.length)
  }

  return (
    <AnimationStage
      title="GRPO / Dr.GRPO / DAPO 组内相对优势归一化动图"
      subtitle="寓言直觉：同一道考题让 5 个学生各答一卷，不请外援批改老师（无需 Critic），按班级平均分拉开赏罚"
      stepLabels={['1. 组内采样 G=5', '2. 规则校验打分 R_i', '3. 计算组均值 μ 与 σ', '4. 组内相对优势 Â_i', '5. 单 Token 梯度权重差异']}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
            {(
              [
                ['grpo', 'GRPO'],
                ['drgrpo', 'Dr.GRPO'],
                ['dapo', 'DAPO'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setAlgo(k)}
                className={cn(
                  'rounded-md px-2 py-1 font-medium cursor-pointer transition',
                  algo === k
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setGroupPreset((p) => (p === 'mixed' ? 'all1' : 'mixed'))}
            className={cn(
              'rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition',
              groupPreset === 'all1'
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            {groupPreset === 'mixed' ? '切换：全对退化组(All=1)' : '切换：混合表现组'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Group Header Stats */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/75">
          <div>
            <span className="font-semibold text-slate-500">Prompt: </span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              “把主驾空调调到22度”
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono">
            {step >= 2 && (
              <>
                <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                  μ = {mean.toFixed(2)}
                </span>
                <span className="rounded bg-violet-500/15 px-2 py-0.5 text-violet-700 dark:text-violet-300">
                  σ = {std.toFixed(3)}
                </span>
              </>
            )}
            {isDegenerate && algo === 'dapo' && (
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-sans font-bold text-amber-700 dark:text-amber-300">
                DAPO Dynamic Sampling：准确率=100%，直接整组丢弃重采！
              </span>
            )}
          </div>
        </div>

        {/* Trajectory Rows */}
        <div className="space-y-2">
          {group.map((item) => {
            const adv = calcAdv(item.reward)
            const scale = calcTokenScale(item.tokens)
            const barWidth = Math.min(100, Math.abs(adv) * 58)
            return (
              <div
                key={item.id}
                className={cn(
                  'grid grid-cols-1 gap-2 rounded-xl border p-3 sm:grid-cols-12 sm:items-center transition-all',
                  isDegenerate && algo === 'dapo'
                    ? 'border-amber-400/50 bg-amber-500/5 opacity-55'
                    : 'border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/75',
                )}
              >
                <div className="sm:col-span-4">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-bold dark:bg-slate-800">
                      {item.id}
                    </span>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
                      {item.summary}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    长度 |o_i| = {item.tokens} tokens
                  </div>
                </div>

                {/* Reward */}
                <div className="sm:col-span-2 font-mono text-xs">
                  {step >= 1 ? (
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2 py-0.5 font-bold',
                        item.reward >= 0.9
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : item.reward > 0
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                      )}
                    >
                      R = {item.reward.toFixed(1)}
                    </span>
                  ) : (
                    <span className="text-slate-400">生成中...</span>
                  )}
                </div>

                {/* Advantage Bar */}
                <div className="sm:col-span-4">
                  {step >= 3 ? (
                    <div className="flex items-center gap-2">
                      <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-400/70" />
                        <div
                          className={cn(
                            'absolute top-0.5 bottom-0.5 rounded-full transition-all duration-500',
                            adv >= 0 ? 'left-1/2 bg-emerald-500' : 'right-1/2 bg-rose-500',
                          )}
                          style={{ width: `${barWidth / 2}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          'w-16 text-right font-mono text-xs font-bold',
                          adv > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : adv < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-400',
                        )}
                      >
                        {adv >= 0 ? '+' : ''}
                        {adv.toFixed(2)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">等待归一化...</span>
                  )}
                </div>

                {/* Per-token gradient weight */}
                <div className="sm:col-span-2 text-right font-mono text-[11px]">
                  {step >= 4 ? (
                    <span className="text-slate-700 dark:text-slate-300">
                      w/tok: {(scale * 100).toFixed(2)}%
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Takeaway Banner */}
        <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
          {algo === 'grpo' && (
            <>
              <strong>GRPO 特点与隐患：</strong>
              除以长度 <code className="font-mono">|o_i|</code> 导致正确短句（o₁: 42 tok）单 Token 权重是长错句（o₅: 210 tok）的 <strong>5 倍</strong>；换句话说，长错句受到的单 Token 惩罚被稀释，可能诱发“废话变长”（Length Bias）。同时除以 <code className="font-mono">σ</code> 会放大极简单或极难题的权重（Difficulty Bias）。
            </>
          )}
          {algo === 'drgrpo' && (
            <>
              <strong>Dr.GRPO 修正：</strong>
              去掉组内 <code className="font-mono">std(R)</code> 分母并改用固定最大长度常数做归一化，每条回答里每个 Token 的梯度基准完全一致，避免无意义的推理冗余膨胀！
            </>
          )}
          {algo === 'dapo' && (
            <>
              <strong>DAPO 组合拳：</strong>
              (1) <strong>Dynamic Sampling</strong> 过滤掉全对/全错的零梯度组；(2) <strong>Token-Level Loss</strong> 按全组总 Token 数均摊，避免长 CoT 信号被稀释；(3) <strong>Clip-Higher</strong> 防止熵塌缩。
            </>
          )}
        </div>
      </div>
    </AnimationStage>
  )
}
