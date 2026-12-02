import { useState } from 'react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

type ZeroStage = 'ddp' | 'zero1' | 'zero2' | 'zero3'

const ZERO_META: Record<
  ZeroStage,
  {
    name: string
    memPerCard7B: string
    commVol: string
    desc: string
  }
> = {
  ddp: {
    name: 'DDP（无分片基线）',
    memPerCard7B: '16 Bytes × Ψ ≈ 112 GB（7B 全量装不下单张 80G 卡！）',
    commVol: '2Ψ（梯度 All-Reduce）',
    desc: '每张卡都完整保存 Params(2Ψ) + Grads(2Ψ) + AdamW 状态(12Ψ)，7B 全参训练直接爆显存。',
  },
  zero1: {
    name: 'ZeRO-1（切分 Optimizer States）',
    memPerCard7B: '4Ψ + 12Ψ/N（8卡时 ≈ 38.5 GB，省下约 65% 优化器显存）',
    commVol: '2Ψ（梯度 Reduce-Scatter + 更新后参数 All-Gather）',
    desc: '优化器状态占大头（12 Bytes/参数）。ZeRO-1 将 FP32 master weight / m / v 均分到 N 张卡，通信量几乎与 DDP 相同！',
  },
  zero2: {
    name: 'ZeRO-2（切分 OS + Gradients）',
    memPerCard7B: '2Ψ + 14Ψ/N（8卡时 ≈ 26.25 GB）',
    commVol: '2Ψ（梯度逐层 Reduce-Scatter 后即刻释放非本卡分片）',
    desc: '反向传播算完一层梯度后，立即 Reduce-Scatter 归约到对应 Rank 并释放其余分片，进一步省掉近一半梯度显存。',
  },
  zero3: {
    name: 'ZeRO-3 / FSDP（全切分 Params + Grads + OS）',
    memPerCard7B: '16Ψ / N（8卡时仅 ≈ 14 GB！）',
    commVol: '3Ψ（前向 All-Gather + 反向 All-Gather + 反向 Reduce-Scatter）',
    desc: '连模型权重也切成 N 份！前向前按层 All-Gather 拼出完整权重，算完立刻丢弃；反向再 All-Gather 一次并 Reduce-Scatter 梯度。可用计算重叠通信。',
  },
}

export function ZeroShardingAnim() {
  const [stage, setStage] = useState<ZeroStage>('zero3')
  const [step, setStep] = useState(1)

  const ranks = [0, 1, 2, 3]
  const meta = ZERO_META[stage]

  return (
    <AnimationStage
      title="ZeRO-1 / ZeRO-2 / ZeRO-3 (FSDP) 显存分片与通信时序"
      subtitle="观察 4 张 GPU / Ascend NPU 上参数 (P)、梯度 (G)、优化器状态 (OS) 的驻留分布与集合通信动作"
      stepLabels={['1. 静态显存驻留', '2. Forward 前向计算', '3. Backward 反向传播', '4. Optimizer 本地更新']}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          {(['ddp', 'zero1', 'zero2', 'zero3'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStage(s)}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium uppercase cursor-pointer transition',
                stage === s
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'text-slate-600 dark:text-slate-300',
              )}
            >
              {s === 'zero3' ? 'ZeRO-3/FSDP' : s.toUpperCase()}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ranks.map((rank) => {
            const pSharded = stage === 'zero3'
            const gSharded = stage === 'zero2' || stage === 'zero3'
            const osSharded = stage !== 'ddp'
            const gatheringParams = pSharded && (step === 1 || step === 2)
            const scatterGrad = step === 2 && stage !== 'ddp'
            const allReduceGrad = step === 2 && stage === 'ddp'

            return (
              <div
                key={rank}
                className="rounded-xl border border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-950/75"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="whitespace-nowrap text-slate-900 dark:text-slate-100">Rank {rank}</span>
                  <span className="whitespace-nowrap font-mono text-[11px] text-sky-600 dark:text-sky-400">
                    {gatheringParams
                      ? 'All-Gather P'
                      : scatterGrad
                        ? 'Reduce-Scatter G'
                        : allReduceGrad
                          ? 'All-Reduce G'
                          : step === 3
                            ? 'Step Shard'
                            : 'Idle'}
                  </span>
                </div>

                <div className="space-y-2 text-[11px] font-mono">
                  {/* Params */}
                  <div className="rounded-lg border border-sky-300/60 bg-sky-500/10 p-2">
                    <div className="flex justify-between text-sky-800 dark:text-sky-300">
                      <span>Weights (2Ψ)</span>
                      <span>{pSharded ? (gatheringParams ? '临时拼全' : `分片 1/4`) : '全量 4/4'}</span>
                    </div>
                    <div className="mt-1 grid grid-cols-4 gap-1">
                      {ranks.map((r) => (
                        <div
                          key={r}
                          className={cn(
                            'h-2.5 rounded-sm transition-all',
                            !pSharded || r === rank || gatheringParams
                              ? 'bg-sky-500'
                              : 'bg-slate-200 dark:bg-slate-800',
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Grads */}
                  <div className="rounded-lg border border-emerald-300/60 bg-emerald-500/10 p-2">
                    <div className="flex justify-between text-emerald-800 dark:text-emerald-300">
                      <span>Grads (2Ψ)</span>
                      <span>{gSharded ? '分片 1/4' : '全量 4/4'}</span>
                    </div>
                    <div className="mt-1 grid grid-cols-4 gap-1">
                      {ranks.map((r) => (
                        <div
                          key={r}
                          className={cn(
                            'h-2.5 rounded-sm transition-all',
                            !gSharded || r === rank || (step === 2 && !scatterGrad)
                              ? 'bg-emerald-500'
                              : 'bg-slate-200 dark:bg-slate-800',
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Optimizer States */}
                  <div className="rounded-lg border border-violet-300/60 bg-violet-500/10 p-2">
                    <div className="flex justify-between text-violet-800 dark:text-violet-300">
                      <span>AdamW OS (12Ψ)</span>
                      <span>{osSharded ? `分片 1/4` : '全量 4/4'}</span>
                    </div>
                    <div className="mt-1 grid grid-cols-4 gap-1">
                      {ranks.map((r) => (
                        <div
                          key={r}
                          className={cn(
                            'h-3.5 rounded-sm transition-all',
                            !osSharded || r === rank
                              ? 'bg-violet-500'
                              : 'bg-slate-200 dark:bg-slate-800',
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-white/95 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/75">
          <div>
            <div className="font-semibold text-slate-500">当前策略</div>
            <div className="mt-0.5 font-bold text-slate-900 dark:text-white">{meta.name}</div>
          </div>
          <div>
            <div className="font-semibold text-slate-500">单卡静态显存（7B 模型示例）</div>
            <div className="mt-0.5 font-mono text-sky-700 dark:text-sky-300">{meta.memPerCard7B}</div>
          </div>
          <div>
            <div className="font-semibold text-slate-500">单步总通信量</div>
            <div className="mt-0.5 font-mono text-indigo-700 dark:text-indigo-300">{meta.commVol}</div>
          </div>
          <div className="sm:col-span-3 border-t border-slate-200 pt-2 text-slate-600 dark:border-slate-800 dark:text-slate-300">
            {meta.desc}
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
