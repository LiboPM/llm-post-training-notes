import { useState } from 'react'
import { ArrowRight, Layers } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

export function Eagle3TttFusionAnim() {
  const [step, setStep] = useState(2)
  const [compareV1, setCompareV1] = useState(false)

  return (
    <AnimationStage
      title="EAGLE-3 核心升级：多层特征融合 + 去掉特征损失 + Training-Time Test"
      subtitle="理解 EAGLE-3 为何能突破数据 Scaling 瓶颈，把单次平均接受长度推高到 5~7+ token"
      stepLabels={[
        '1. 融合低/中/高层目标特征',
        '2. Step 0：丢弃特征回归，只算软标签 CE',
        '3. Step 1..K (TTT)：自喂隐藏态多步训练',
        '4. 推理对齐与词表压缩 d2t',
      ]}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <button
          type="button"
          onClick={() => setCompareV1((v) => !v)}
          className={cn(
            'rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer',
            compareV1
              ? 'border-amber-400 bg-amber-500/15 text-amber-800 dark:text-amber-300'
              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
          )}
        >
          {compareV1 ? '已开启 EAGLE-1 对比' : '对比 EAGLE-1 瓶颈'}
        </button>
      }
    >
      <div className="space-y-4">
        {compareV1 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>EAGLE-1 / EAGLE-2 的瓶颈：</strong>
            (1) 只复用目标模型<strong>最顶层特征 f_t</strong>（该特征已被 LM Head 高度特化到只猜下一个词，丢失了预测 t+2/t+3 所需的中浅层句法语义）；
            (2) 强加特征回归损失 <code className="font-mono">SmoothL1(f̂, f)</code>，把极小的单层头死死锁在复现目标隐藏态上——所以把训练数据放大 8 倍几乎不再涨分；
            (3) 训练时只看真实特征 f，推理第 2 步起却只能吃自己吐出的粗糙特征，产生特征暴露偏差。
          </div>
        )}

        {/* EAGLE-3 Pipeline */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          {/* 1. Multi-layer Fusion */}
          <div className="rounded-xl border border-indigo-300 bg-indigo-50/60 p-3 text-xs dark:border-indigo-500/35 dark:bg-indigo-950/30">
            <div className="mb-2 flex items-center gap-1.5 font-bold text-indigo-800 dark:text-indigo-300">
              <Layers className="h-3.5 w-3.5" />
              目标多层特征融合
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              <div className="rounded bg-white/80 px-2 py-1 dark:bg-slate-900">h_low (如 Layer 1)</div>
              <div className="rounded bg-white/80 px-2 py-1 dark:bg-slate-900">h_mid (如 Layer 17)</div>
              <div className="rounded bg-white/80 px-2 py-1 dark:bg-slate-900">h_high (如 Layer 32)</div>
              <div className="mt-1 rounded bg-indigo-600 px-2 py-1 text-center font-bold text-white">
                g_t = FC([l; m; h]) : 3d → d
              </div>
            </div>
          </div>

          {/* 2. TTT Step 0 */}
          <div
            className={cn(
              'rounded-xl border p-3 text-xs transition-all',
              step >= 1
                ? 'border-sky-400 bg-sky-50/70 dark:border-sky-500/40 dark:bg-sky-950/30'
                : 'border-slate-200 bg-slate-50/60 opacity-55 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div className="mb-2 flex items-center justify-between font-bold text-sky-800 dark:text-sky-300">
              <span>TTT Step 0</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">输入: [LN(e_2); LN(g_1)]</div>
              <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">产出自由隐藏态 a_2（不拟合 f_2!）</div>
              <div className="rounded bg-emerald-500/15 px-2 py-1 font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                Loss_0 = CE(p_target, p̂_2)
              </div>
            </div>
          </div>

          {/* 3. TTT Step 1..K */}
          <div
            className={cn(
              'rounded-xl border p-3 text-xs transition-all',
              step >= 2
                ? 'border-violet-400 bg-violet-50/70 dark:border-violet-500/40 dark:bg-violet-950/30'
                : 'border-slate-200 bg-slate-50/60 opacity-55 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div className="mb-2 flex items-center justify-between font-bold text-violet-800 dark:text-violet-300">
              <span>TTT Step 1 … K (如 K=7)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">
                输入: [LN(e_3); LN(<strong>a_2</strong>)] ⬅ 吃自己输出!
              </div>
              <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">
                掩码：看目标前缀 + 自身前 j 步
              </div>
              <div className="rounded bg-violet-500/15 px-2 py-1 font-mono font-semibold text-violet-800 dark:text-violet-300">
                权重衰减: ∑ 0.8^j · Loss_j
              </div>
            </div>
          </div>

          {/* 4. Serving & d2t */}
          <div
            className={cn(
              'rounded-xl border p-3 text-xs transition-all',
              step >= 3
                ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                : 'border-slate-200 bg-slate-50/60 opacity-55 dark:border-slate-800 dark:bg-slate-900/40',
            )}
          >
            <div className="mb-2 font-bold text-emerald-800 dark:text-emerald-300">推理与大词表压缩</div>
            <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">
                Qwen3: 151,936 → 32,000 高频草稿词表
              </div>
              <div className="rounded bg-white/80 px-2 py-1 font-mono dark:bg-slate-900">
                d2t / t2d 映射回目标词表 ID
              </div>
              <div className="rounded bg-emerald-500/15 px-2 py-1 font-semibold text-emerald-800 dark:text-emerald-300">
                多 8× 数据持续涨点（Scaling Law 成立）
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-100">
          {step === 0 &&
            '第 1 步（多层特征融合）：一旦放弃对顶层特征 f_t 的回归约束，输入就不必绑死在顶层。EAGLE-3 从目标模型浅、中、深三层提取隐藏状态拼接过 FC，给单层草稿头提供更长期的句法与语义线索。'}
          {step === 1 &&
            '第 2 步（去掉特征损失）：草稿头输出向量 a 不再被逼迫去拟合目标隐藏态，只通过草稿 LM Head 对齐目标模型的软概率分布（Cross-Entropy）。表达自由度大幅释放，扩大训练语料开始持续见效。'}
          {step === 2 &&
            '第 3 步（Training-Time Test）：如果不加约束只训 1 步，草稿自己的输出 a_2 会偏离 g_2 分布导致第 2 步塌陷。TTT 在训练期直接把 a_2 喂回第 2 步、a_3 喂回第 3 步……并保持与目标前缀的因果注意力对齐，让多步接受率几乎不随步数衰减！'}
          {step === 3 &&
            '第 4 步（工程部署与词表映射）：面向 Qwen3 这类 15 万词表模型，EAGLE-3 仅在语料高频 3.2 万词上建草稿 LM Head（d2t 映射回目标 ID），大幅减轻最后一层线性投影与 Softmax 开销，推理时完全兼容 EAGLE-2 动态树！'}
        </div>
      </div>
    </AnimationStage>
  )
}
