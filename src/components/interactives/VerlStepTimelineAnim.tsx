import { useState } from 'react'
import { Activity, BarChart3, Clock, GitCompareArrows } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface StepPhase {
  stepNum: number
  label: string
  v1Action: string
  legacyAction: string
  carrier: string
  actorLocation: string
  timingSec?: number
  note: string
}

const V1_PHASES: StepPhase[] = [
  {
    stepNum: 1,
    label: 'prepare_step 提交',
    v1Action: 'prepare_step(): _next_train_batch → agent_loop_manager.generate_sequences (给每个 prompt 绑 uid=uuid4)',
    legacyAction: 'gen_batch.repeat(rollout.n, interleave=True) 整批传入 async_rollout_manager.generate_sequences',
    carrier: 'V1: Prompt 推入异步生成 | 旧版: DataProto',
    actorLocation: 'Driver (TaskRunner CPU) → vLLMHttpServer',
    note: 'V1 在 AgentLoopWorkerTQ._run_prompt 并发起 n 个 session ({uid}_{session_id}_{index})，并在 rollout 侧现场调 apply_chat_template。',
  },
  {
    stepNum: 2,
    label: 'gen + 流式 Reward',
    v1Action: 'replay_buffer.sample() 从 TransferQueue 取回“已生成且已流式打分”的样本；on_sample_end() 触发 sleep_replicas()',
    legacyAction: '等整批生成结束 → sleep_replicas() → batch.union(gen_batch_output) → compute_response_mask',
    carrier: 'V1: TransferQueue (KVBatchMeta) | 旧版: DataProto TensorDict',
    actorLocation: 'vLLM Rollout GPUs + RewardLoopWorker',
    timingSec: 8.53,
    note: 'V1 关键变化：AgentLoopWorkerTQ._agent_loop_postprocess 每生成完一条就调 RewardLoop 打分写 rm_scores，无需等全 batch 才打分。',
  },
  {
    stepNum: 3,
    label: 'reward (可选共卡)',
    v1Action: '仅当 reward_loop_worker_handles is None（如共卡神经 RM）才在 trainer 侧补算 _compute_reward_colocate',
    legacyAction: '集中调用 reward_loop / reward_fn 提取并写入 token_level_scores',
    carrier: 'TransferQueue rm_scores / token_level_scores',
    actorLocation: 'CPU Reward Worker 或 Colocate RM',
    note: '对于 gsm8k 等 RLVR 规则奖励，V1 在步骤 2 已经流式算完（需严格匹配 "#### 数字"）。',
  },
  {
    stepNum: 4,
    label: 'balance_batch',
    v1Action: '_balance_batch(): 按序列长度把样本重排分配给各 DP Rank（trainer.balance_batch=true 默认）',
    legacyAction: '_balance_batch()：相同逻辑（get_seqlen_balanced_partitions）',
    carrier: '重排后的 batch 序列',
    actorLocation: 'Driver (CPU) → 各 DP Rank',
    note: '实测 r02 日志：均衡前 global_seqlen 极差 10552 (7518~18070)，均衡后缩至 8 (13551~13559)！会改变 batch 顺序，但不影响按 uid 分组的优势计算。',
  },
  {
    stepNum: 5,
    label: 'old_log_prob',
    v1Action: 'actor_rollout_wg.compute_log_prob(batch) 在 Actor 训练引擎重算 old_log_probs 与 actor/entropy',
    legacyAction: '_compute_old_log_prob()：相同，通过 @register(dispatch_mode) 分发各 DP Rank',
    carrier: 'old_log_probs + entropy',
    actorLocation: 'Actor TrainingWorker (FSDP/Megatron)',
    timingSec: 3.75,
    note: '必须在训练引擎重算一遍而非直接信任 vLLM logprob，以对齐算子与精度口径、降低训推不一致偏差。',
  },
  {
    stepNum: 6,
    label: 'ref_log_prob',
    v1Action: 'ref_policy_wg.compute_ref_log_prob()（仅当 use_kl_loss 或 use_kl_in_reward 为真时执行）',
    legacyAction: '_compute_ref_log_prob()：与 old_log_prob 同样是两次独立前向',
    carrier: 'ref_log_prob',
    actorLocation: 'Ref TrainingWorker（或 LoRA 关 adapter 共用底座）',
    timingSec: 1.06,
    note: '不是和 old_log_prob 合并成一次前向！关闭 KL 损失且不使用奖中 KL 时（如部分 DAPO 设置）可整步跳过。',
  },
  {
    stepNum: 7,
    label: 'values (仅 PPO)',
    v1Action: '仅当 adv_estimator == gae 时由 Critic 前向计算 values',
    legacyAction: 'critic_wg.compute_values()（GRPO 时同样跳过）',
    carrier: 'values',
    actorLocation: 'Critic TrainingWorker',
    note: 'GRPO 启动时日志会提示 "Disabled critic as algorithm.adv_estimator != gae"，该步骤耗时为 0。',
  },
  {
    stepNum: 8,
    label: 'adv 优势估计',
    v1Action: '_compute_advantage()：在 Driver CPU 上按 uid 分组算 GRPO 优势或 GAE；多轮仅取 {uid}_{session_id} 末输出再广播',
    legacyAction: 'compute_advantage()：在 Driver 上直接对 DataProto 张量做 uid 分组计算',
    carrier: 'advantages & returns',
    actorLocation: 'Driver (TaskRunner CPU Actor)',
    timingSec: 0.27,
    note: '仅占 ~0.27 s（1%），极其轻量；组内使用无偏 std（n-1），全对或全错组优势严格为 0。',
  },
  {
    stepNum: 9,
    label: 'update_actor (+critic)',
    v1Action: 'update_critic (仅 GAE) → actor_rollout_wg.update_actor() 按 ppo_mini_batch_size * rollout.n 切分做 ppo_epochs 轮更新',
    legacyAction: 'update_critic → update_actor → _save_checkpoint',
    carrier: '梯度更新后的 Actor 权重（FSDP 分片）',
    actorLocation: 'Actor TrainingWorker (compute-bound)',
    timingSec: 1.94,
    note: '注意实际 mini-batch 样本数 = ppo_mini_batch_size * rollout.n；内含 PPO clip（与 A<0 dual-clip）+ low_var_kl。',
  },
  {
    stepNum: 10,
    label: 'on_step_end: 权重同步',
    v1Action: 'checkpoint_manager.update_weights(global_steps)：wake weights → CUDA IPC 分桶推送 → clear_kv_cache → wake kv_cache；清理 tq.kv_clear',
    legacyAction: 'checkpoint_manager.update_weights(global_steps) 同步后进入下一个 epoch/step',
    carrier: 'HF 命名全量张量（2048 MB 桶）',
    actorLocation: 'Actor → ServerAdapter → vLLMHttpServer',
    timingSec: 1.25,
    note: '同步完成后进入下一步验证/保存或下一轮 Rollout；r02 第 1 步含调度/初始化开销总耗时 26.4 s（第 2、3 步降为 17 s、14 s）。',
  },
]

const TIMING_BARS = [
  { key: 'timing_s/gen', val: 8.53, color: 'bg-sky-500', label: 'Rollout 生成 + 流式打分' },
  { key: 'timing_s/old_log_prob', val: 3.75, color: 'bg-indigo-500', label: 'Actor old_log_prob 重算' },
  { key: 'timing_s/update_actor', val: 1.94, color: 'bg-emerald-500', label: 'Actor 反向更新' },
  { key: 'timing_s/update_weights', val: 1.25, color: 'bg-amber-500', label: 'IPC 权重同步' },
  { key: 'timing_s/ref', val: 1.06, color: 'bg-violet-500', label: 'Ref 前向算 KL 基准' },
  { key: 'timing_s/adv', val: 0.27, color: 'bg-slate-500', label: 'Driver CPU 算优势' },
]

export function VerlStepTimelineAnim() {
  const [step, setStep] = useState(0)
  const [tab, setTab] = useState<'timeline' | 'timing' | 'balance'>('timeline')

  const active = V1_PHASES[step]

  return (
    <AnimationStage
      title="verl v0.10.0 V1 一个 Step 的 10 步时序与耗时分解"
      subtitle="主线：PPOTrainer._step_once + TransferQueue（v0.10.0 默认）｜ 对照：旧版 RayPPOTrainer.fit（≤ v0.9）"
      stepLabels={V1_PHASES.map((p) => `${p.stepNum}. ${p.label}`)}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('timeline')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              tab === 'timeline' ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950' : 'text-slate-600 dark:text-slate-300',
            )}
          >
            10 步时序 + V0 对照
          </button>
          <button
            type="button"
            onClick={() => setTab('timing')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              tab === 'timing' ? 'bg-indigo-600 text-white dark:bg-indigo-500' : 'text-slate-600 dark:text-slate-300',
            )}
          >
            实测耗时分布
          </button>
          <button
            type="button"
            onClick={() => setTab('balance')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              tab === 'balance' ? 'bg-emerald-600 text-white dark:bg-emerald-500' : 'text-slate-600 dark:text-slate-300',
            )}
          >
            balance_batch 效果
          </button>
        </div>
      }
    >
      {tab === 'timeline' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-sky-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                  Step {active.stepNum}/10
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{active.label}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {active.actorLocation}
                </span>
                {active.timingSec !== undefined && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                    r02 第1步实测 {active.timingSec}s
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-500/30 dark:bg-sky-950/25">
                <div className="font-bold text-sky-800 dark:text-sky-300">v0.10.0 V1 主线（_step_once + TransferQueue）</div>
                <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200">
                  {active.v1Action}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-950/25">
                <div className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  旧版 RayPPOTrainer.fit 对照（≤ v0.9 + DataProto）
                </div>
                <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200">
                  {active.legacyAction}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <strong>数据载体：</strong>
              <code className="font-mono text-sky-700 dark:text-sky-300">{active.carrier}</code>
              <span className="mx-2 opacity-40">|</span>
              {active.note}
            </div>
          </div>
        </div>
      )}

      {tab === 'timing' && (
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-indigo-500" />
              只读引述集群 V1 日志 r02_4node_pre8780.log（Qwen3-0.6B · 4 节点 32 卡 · bs=128, n=4）
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              Step 1 总耗时 timing_s/step = 26.4s（后续 Step 2/3 降至 17s / 14s）
            </span>
          </div>

          <div className="space-y-2">
            {TIMING_BARS.map((item) => {
              const pct = (item.val / 26.4) * 100
              return (
                <div key={item.key} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-slate-700 dark:text-slate-300">
                      {item.key} <span className="font-sans text-slate-500">({item.label})</span>
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {item.val.toFixed(2)}s ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={cn('h-full rounded-full', item.color)} style={{ width: `${Math.max(4, (item.val / 8.53) * 100)}%` }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            注：以上 6 个阶段计时之和为 16.80s；与总步耗 26.4s 的差值来自 <code className="font-mono">sleep/wake</code> 显存切换、
            Ray RPC 调度、TransferQueue 读写、序列均衡与首步 CUDA 编译/预热开销（第 2、3 步总耗时即下降到 17s 与 14s）。
          </div>
        </div>
      )}

      {tab === 'balance' && (
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 space-y-4 dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <BarChart3 className="h-4 w-4 text-emerald-600" />
            balance_batch 序列长度均衡实测效果
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 space-y-2 dark:border-rose-500/30 dark:bg-rose-950/20">
              <div className="font-bold text-rose-800 dark:text-rose-300">均衡前（r02 日志第 1 步实测）</div>
              <div className="font-mono text-[11px] space-y-1">
                <div>global_seqlen/min = <strong>7,518</strong> tokens</div>
                <div>global_seqlen/max = <strong>18,070</strong> tokens</div>
                <div className="text-rose-700 dark:text-rose-300 font-bold">极差 = 10,552 tokens（长尾卡拖垮全同步点）</div>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2 dark:border-emerald-500/30 dark:bg-emerald-950/20">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">均衡后（balance_batch=true）</div>
              <div className="font-mono text-[11px] space-y-1">
                <div>balanced_min = <strong>13,551</strong> tokens</div>
                <div>balanced_max = <strong>13,559</strong> tokens</div>
                <div className="text-emerald-700 dark:text-emerald-300 font-bold">极差仅 8 tokens（负载几乎绝对拉平！）</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/25 dark:text-sky-100">
            <Activity className="mr-1 inline h-3.5 w-3.5 text-sky-600" />
            <strong>CPU 离线实测复现：</strong>对长度 <code className="font-mono">[10, 900, 20, 800, 30, 700, 40, 600]</code> 切分到{' '}
            <code className="font-mono">k=2</code> 个 DP Rank 时，<code className="font-mono">get_seqlen_balanced_partitions(..., equal_size=True)</code>{' '}
            输出 <code className="font-mono">[[2, 3, 4, 5], [0, 1, 6, 7]]</code>，两个 Rank 负载和恰为 <strong>1550 vs 1550</strong>！
            注意它会改变 batch 内样本排列顺序：GRPO 优势按 <code className="font-mono">uid</code> 聚合不受影响，但会改变随后的 mini-batch 划分子集。
          </div>
        </div>
      )}
    </AnimationStage>
  )
}
