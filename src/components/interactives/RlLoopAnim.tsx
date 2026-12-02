import { useState } from 'react'
import { ArrowRight, Cpu, RefreshCw, ShieldCheck, Sparkles, Terminal } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const STAGES = [
  {
    id: 'rollout',
    title: '1. Rollout 采样生成',
    engine: 'vLLM / vLLM-Ascend',
    detail:
      '给定 Prompt Batch，推理引擎按 PagedAttention + Continuous Batching 为每个 Prompt 并行采样 G 条完整响应（如车控工具调用序列）。受限于自回归访存带宽。',
    hardwareNote: 'Co-locate 模式唤醒 KV Cache；分离模式专用推理 NPU/GPU 池持续出数',
  },
  {
    id: 'reward',
    title: '2. Scoring 奖励打分',
    engine: 'Verifier / Reward Model',
    detail:
      'RLVR 场景下由确定性校验器检查 JSON Schema、函数名、参数范围与座舱状态迁移；偏好场景下由 Reward Model 前向打分，产出 R_i。',
    hardwareNote: '规则 Verifier 跑在 CPU Worker 进程池，几乎不占加速卡算力',
  },
  {
    id: 'advantage',
    title: '3. Ref LogP & 优势估计',
    engine: 'Ref + (Critic) Forward',
    detail:
      '计算旧策略 π_old 与参考模型 π_ref 的 token-level log_prob，估计 KL 散度；GRPO 直接在组内计算相对优势 Â_i，PPO 则由 Critic 网络估计 V(s_t) 后算 GAE。',
    hardwareNote: '仅做前向推理（no_grad），可通过微批分片降低峰值激活显存',
  },
  {
    id: 'update',
    title: '4. Actor 策略反向更新',
    engine: 'FSDP / Megatron / MindSpeed',
    detail:
      'Actor 引擎执行前向 + 反向传播，根据 Clipped Surrogate Loss + KL 惩罚计算梯度，使用 AdamW 更新参数 θ。此阶段是密集矩阵计算（Compute-bound）。',
    hardwareNote: 'Co-locate 模式需先让 vLLM offload/sleep 释放 HBM 给优化器与激活',
  },
  {
    id: 'sync',
    title: '5. Weight Sync 权重同步',
    engine: 'NCCL / HCCL / NPU IPC',
    detail:
      '把刚刚更新好的 Actor 权重 θ 同步回 Rollout 推理引擎（分桶 Broadcast 或同卡 IPC 句柄），丢弃旧 KV Cache，开启下一轮 On-Policy 迭代！',
    hardwareNote: '昇腾 vLLM-Ascend RL 模式需关闭 FRACTAL_NZ 格式以支持高效参数原地覆写',
  },
]

export function RlLoopAnim() {
  const [step, setStep] = useState(0)
  const [topo, setTopo] = useState<'colocate' | 'disagg'>('colocate')

  const active = STAGES[step]

  return (
    <AnimationStage
      title="大模型 RL 端到端闭环架构 (verl / OpenRLHF 范式)"
      subtitle="点击节点或播放，观察 Rollout → 打分 → 优势 → 更新 → 权重同步的完整数据流与显存状态变化"
      stepLabels={['Rollout 采样', 'Reward 打分', 'Ref & 优势', 'Actor 更新', 'Weight Sync']}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTopo('colocate')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              topo === 'colocate'
                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            训推共卡 (Sleep Mode)
          </button>
          <button
            type="button"
            onClick={() => setTopo('disagg')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              topo === 'disagg'
                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            训推分离 (Async)
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* 5-node flow */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {STAGES.map((st, idx) => {
            const isCurrent = idx === step
            const isPast = idx < step
            const icons = [Terminal, ShieldCheck, Sparkles, Cpu, RefreshCw]
            const Icon = icons[idx]
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStep(idx)}
                className={cn(
                  'relative flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer',
                  isCurrent
                    ? 'border-sky-500 bg-sky-500/15 ring-2 ring-sky-500/30 dark:bg-sky-500/15'
                    : isPast
                      ? 'border-emerald-400/50 bg-emerald-500/10 dark:border-emerald-500/30'
                      : 'border-slate-200 bg-white/90 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/80',
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      isCurrent
                        ? 'text-sky-600 dark:text-sky-400'
                        : isPast
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400',
                    )}
                  />
                  {idx < 4 && (
                    <ArrowRight className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
                  )}
                </div>
                <div className="mt-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  {st.title}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {st.engine}
                </div>
              </button>
            )
          })}
        </div>

        {/* Active Detail + Hardware View */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="text-xs font-bold text-sky-600 dark:text-sky-400">
              当前阶段解析 · {active.title}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {active.detail}
            </p>
            <div className="mt-3 rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-200">
              <strong>底层调度提示：</strong>
              {active.hardwareNote}
            </div>
          </div>

          {/* Cluster Resource Visualization */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span>
                {topo === 'colocate' ? '8卡同节点共卡显存状态' : '训推分离集群卡池分工'}
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {topo === 'colocate' ? 'IPC / Time-Share' : 'HCCL / NCCL Broadcast'}
              </span>
            </div>

            {topo === 'colocate' ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">vLLM Rollout + KV Cache</span>
                  <span className="font-mono">{step === 0 ? '65% Active' : step === 4 ? 'Waking' : 'Sleep (Offload)'}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={cn(
                      'h-full transition-all duration-500',
                      step === 0 ? 'w-[70%] bg-sky-500' : step === 4 ? 'w-[40%] bg-amber-500' : 'w-[8%] bg-slate-400',
                    )}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-600 dark:text-slate-400">Actor FSDP + AdamW + Grads</span>
                  <span className="font-mono">{step === 3 ? '82% Training' : step === 2 ? '38% Fwd' : 'CPU Offload'}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={cn(
                      'h-full transition-all duration-500',
                      step === 3 ? 'w-[82%] bg-emerald-500' : step === 2 ? 'w-[42%] bg-indigo-500' : 'w-[12%] bg-slate-400',
                    )}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div
                  className={cn(
                    'rounded-lg border p-2.5 transition',
                    step === 0 || step === 4
                      ? 'border-sky-500 bg-sky-500/15'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="font-semibold text-sky-700 dark:text-sky-300">推理池 (Rollout GPUs)</div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {step === 0 ? '满负载生成轨迹中...' : step === 4 ? '接收 HCCL 权重广播' : '异步预取下一批 Prompt'}
                  </div>
                </div>
                <div
                  className={cn(
                    'rounded-lg border p-2.5 transition',
                    step === 2 || step === 3 || step === 4
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="font-semibold text-emerald-700 dark:text-emerald-300">训练池 (Trainer GPUs)</div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {step === 3 ? 'FSDP/Megatron 反向更新' : step === 4 ? '推送新参数桶 (2~4GB)' : '等待 Rollout Buffer'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AnimationStage>
  )
}
