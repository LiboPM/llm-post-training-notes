import { useState } from 'react'
import { Cpu, Database, RefreshCw, Scale, ShieldCheck, Sparkles, Terminal, Zap } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const STAGES = [
  {
    id: 'rollout',
    title: '1. Rollout 采样',
    engine: 'vLLMHttpServer (Async)',
    detail:
      'Driver 通过 AgentLoopManager 向每个 Prompt 并发发起 n 路采样。在 verl v0.10.0 中 Rollout 已统一为 async server 模式，利用 PagedAttention 与 Continuous Batching 高速生成响应。',
    hardwareNote: 'Co-locate 模式唤醒 KV Cache；分离模式专用推理池持续生成',
  },
  {
    id: 'reward',
    title: '2. 流式 Reward 打分',
    engine: 'RewardLoopWorker / Verifier',
    detail:
      'V1 架构下每条响应在 rollout 侧一完成便立刻调 RewardLoop 规则/模型校验器打分（如 JSON Schema、座舱状态机或 gsm8k 正则），并将带 rm_scores 的样本写入 TransferQueue。',
    hardwareNote: '规则 Verifier 跑在独立 CPU/Reward Worker 进程，几乎不占训练卡算力',
  },
  {
    id: 'sleep',
    title: '3. Sleep 释放显存',
    engine: 'sleep_replicas()',
    detail:
      'Sync 模式下取齐本步样本后立刻调用 on_sample_end() → sleep_replicas()，释放推理侧权重与 KV Cache 显存，把整张加速卡 HBM 还给即将执行的训练引擎。',
    hardwareNote: '分离架构无需释放训练池外资源；共卡模式防止 FSDP 训练 OOM 的关键一步',
  },
  {
    id: 'balance',
    title: '4. Balance 长度均衡',
    engine: 'seqlen_balancing',
    detail:
      'Driver 调用 _balance_batch 按总 token 数重排样本到各 DP Rank，消除因长尾响应导致的算力等待气泡（集群日志实测可把 Rank 间极差从万级压到个位数）。',
    hardwareNote: '改变 batch 内排列顺序；GRPO 优势仍按 uid 聚合，因此数学等价',
  },
  {
    id: 'old_logp',
    title: '5. Old LogP 重算',
    engine: 'Actor TrainingWorker',
    detail:
      '由 Actor 训练引擎对采样轨迹执行一次无梯度前向，重算与训练算子/精度完全对齐的 old_log_probs 以及策略熵 entropy，缓解与推理引擎之间的数值偏差。',
    hardwareNote: '独立前向 pass（no_grad）；与下一步的 Ref 前向分开执行',
  },
  {
    id: 'ref_logp',
    title: '6. Ref LogP 前向',
    engine: 'Reference Policy',
    detail:
      '当开启 use_kl_loss 或 use_kl_in_reward 时，冻结的参考模型执行一次前向计算 ref_log_prob，用于计算相对参考策略的 KL 散度惩罚（LoRA 可关 adapter 复用底座）。',
    hardwareNote: '若设置关闭 KL（如部分 DAPO 配方）可直接跳过本步节省前向耗时',
  },
  {
    id: 'advantage',
    title: '7. Advantage 优势计算',
    engine: 'TaskRunner (CPU Driver)',
    detail:
      '在 Driver CPU 上计算优势：GRPO 按 uid 对同题 G 条样本算均值与无偏标准差并广播到 response_mask；PPO 则先由 Critic 计算 values 再走 GAE。',
    hardwareNote: '纯标量/张量轻量聚合，通常仅占单步耗时约 1%',
  },
  {
    id: 'update',
    title: '8. Actor 反向更新',
    engine: 'FSDP / Megatron / MindSpeed',
    detail:
      '（若为 PPO 先更新 Critic，随后）Actor 按 ppo_mini_batch_size × rollout.n 切分执行前向 + 反向传播与 AdamW 更新，计算 Clipped Surrogate Loss 与低方差 KL。',
    hardwareNote: '全步最密集的 Compute-bound 阶段，靠前面 sleep_replicas 腾出的显存运行',
  },
  {
    id: 'wake_sync',
    title: '9. Wake Weights & Sync',
    engine: 'CheckpointEngineManager',
    detail:
      '两阶段唤醒第一步：rollout.resume(tags=["weights"]) 仅唤醒权重槽位；Actor 经 get_per_tensor_param() 流式吐出 HF 张量，按 2048 MB 桶经 CUDA IPC/ZMQ（共卡）或 NCCL/HCCL（分离）覆盖推理权重并清旧 KV。',
    hardwareNote: '昇腾 vLLM-Ascend 社区文档提示需关注 FRACTAL_NZ 与 HCCL 映射（未在本 NVIDIA 集群实测）',
  },
  {
    id: 'wake_kv',
    title: '10. Wake KV & 下一轮',
    engine: 'rollout.resume(["kv_cache"])',
    detail:
      '两阶段唤醒第二步：权重安全到位后，再唤醒/重建 PagedAttention KV Cache 显存池，清理本步 TransferQueue 条目，开启下一轮 On-Policy 迭代！',
    hardwareNote: '把大块 KV 显存申请推迟到参数 all-gather 之后，显著降低同步峰值 OOM 风险',
  },
]

export function RlLoopAnim() {
  const [step, setStep] = useState(0)
  const [topo, setTopo] = useState<'colocate' | 'disagg'>('colocate')

  const active = STAGES[step]

  const vllmPct =
    step === 0 || step === 1 ? 72 : step === 8 ? 38 : step === 9 ? 76 : step === 2 ? 12 : 6
  const actorPct =
    step === 7 ? 84 : step === 4 || step === 5 ? 46 : step === 8 ? 36 : step === 0 || step === 9 ? 12 : 24

  return (
    <AnimationStage
      title="大模型 RL 端到端闭环架构 (verl V1 十步拆解)"
      subtitle="在“训推共卡 (Sleep Mode)”与“训推分离 (Async)”之间切换，逐步跟踪完整 10 个调度动作与显存切换"
      stepLabels={[
        '1. Rollout',
        '2. Reward',
        '3. Sleep',
        '4. Balance',
        '5. OldLogP',
        '6. RefLogP',
        '7. Adv',
        '8. Update',
        '9. Sync权重',
        '10. Wake KV',
      ]}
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
        {/* 10-node 2x5 flow */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STAGES.map((st, idx) => {
            const isCurrent = idx === step
            const isPast = idx < step
            const icons = [
              Terminal,
              ShieldCheck,
              Zap,
              Scale,
              Database,
              Database,
              Sparkles,
              Cpu,
              RefreshCw,
              Zap,
            ]
            const Icon = icons[idx]
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStep(idx)}
                className={cn(
                  'relative flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer',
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
                      'h-3.5 w-3.5',
                      isCurrent
                        ? 'text-sky-600 dark:text-sky-400'
                        : isPast
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400',
                    )}
                  />
                  <span className="font-mono text-[10px] text-slate-400">{idx + 1}/10</span>
                </div>
                <div className="mt-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                  {st.title}
                </div>
                <div className="mt-0.5 truncate w-full font-mono text-[10px] text-slate-500 dark:text-slate-400">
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
                {topo === 'colocate' ? '8 卡同节点共卡显存状态' : '训推分离集群卡池分工'}
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {topo === 'colocate' ? 'CUDA IPC / Two-Phase Wake' : 'NCCL / HCCL / NIXL'}
              </span>
            </div>

            {topo === 'colocate' ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">vLLM Rollout + KV Cache</span>
                  <span className="font-mono">
                    {step <= 1
                      ? `${vllmPct}% Active`
                      : step === 8
                        ? 'Wake Weights'
                        : step === 9
                          ? 'Wake KV Cache'
                          : 'Sleep (Offload)'}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={cn(
                      'h-full transition-all duration-500',
                      step <= 1 || step === 9
                        ? 'bg-sky-500'
                        : step === 8
                          ? 'bg-amber-500'
                          : 'bg-slate-400',
                    )}
                    style={{ width: `${vllmPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-600 dark:text-slate-400">Actor FSDP + AdamW + Grads</span>
                  <span className="font-mono">
                    {step === 7
                      ? '84% Backward'
                      : step === 4 || step === 5
                        ? '46% Forward'
                        : step === 8
                          ? '36% All-Gather'
                          : 'Standby / Offload'}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={cn(
                      'h-full transition-all duration-500',
                      step === 7
                        ? 'bg-emerald-500'
                        : step === 4 || step === 5 || step === 8
                          ? 'bg-indigo-500'
                          : 'bg-slate-400',
                    )}
                    style={{ width: `${actorPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div
                  className={cn(
                    'rounded-lg border p-2.5 transition',
                    step <= 1 || step >= 8
                      ? 'border-sky-500 bg-sky-500/15'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="font-semibold text-sky-700 dark:text-sky-300">推理池 (Rollout GPUs)</div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {step <= 1
                      ? '满负载生成 + 流式打分'
                      : step === 8
                        ? 'abort → release_kv → 接收广播'
                        : step === 9
                          ? 'resume_kv → resume_gen'
                          : '异步预取下一批 Prompt'}
                  </div>
                </div>
                <div
                  className={cn(
                    'rounded-lg border p-2.5 transition',
                    step >= 4 && step <= 8
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="font-semibold text-emerald-700 dark:text-emerald-300">训练池 (Trainer GPUs)</div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {step === 7
                      ? 'FSDP/Megatron 反向更新'
                      : step === 8
                        ? '流式推送 2048MB 参数桶'
                        : step === 4 || step === 5
                          ? '重算 old / ref log_prob'
                          : '等待 TransferQueue'}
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
