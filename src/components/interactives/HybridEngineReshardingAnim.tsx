import { useState } from 'react'
import { ArrowRight, Cpu, HardDrive, Layers, RefreshCw, Server } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

const COLOCATE_STEPS = [
  {
    title: '1. 同池合并 WorkerDict',
    vramActor: 42,
    vramWeights: 25,
    vramKv: 30,
    phase: '初始化阶段',
    detail:
      'create_colocated_worker_cls 把 Actor / Ref / Rollout ServerAdapter 合并成同一个 Ray Actor (WorkerDict) 部署到 global_pool；每个 replica 另起 async vLLMHttpServer，并先 sleep_replicas() 腾空显存。',
  },
  {
    title: '2. Rollout 全速生成 + Sleep',
    vramActor: 12,
    vramWeights: 32,
    vramKv: 48,
    phase: 'Rollout → on_sample_end',
    detail:
      'vLLM 持有完整 TP 切分权重与 KV Cache 并发运行 AgentLoop；样本取齐后 V1 sync 立刻调用 sleep_replicas()（sleep_level 默认受 VLLM_SLEEP_LEVEL 控制，LoRA/layered_summon 为 1）释放权重与 KV 显存。',
  },
  {
    title: '3. Actor FSDP 训练更新',
    vramActor: 84,
    vramWeights: 5,
    vramKv: 0,
    phase: 'old_log_prob → ref → update_actor',
    detail:
      '训练侧独享绝大部分 HBM：FSDP 训练分片按需 all-gather 完成前向、反向与 AdamW 更新；此时 vLLM 权重和 KV Cache 均已休眠释放。',
  },
  {
    title: '4. Phase 1 唤醒：仅 Weights',
    vramActor: 56,
    vramWeights: 30,
    vramKv: 0,
    phase: 'rollout.resume(tags=["weights"])',
    detail:
      '两阶段唤醒的第一阶段！此时先不申请动辄数十 GB 的 KV Cache，只把推理权重缓冲区唤醒，给接下来的参数聚合与 IPC 传输留出充裕显存空间。',
  },
  {
    title: '5. 流式重分片与 CUDA IPC 推送',
    vramActor: 40,
    vramWeights: 35,
    vramKv: 0,
    phase: 'get_per_tensor_param() + BucketedWeightSender',
    detail:
      '训练引擎通过生成器逐张量吐出完整 HF 命名权重（FSDP 在这里按层 all-gather），ServerAdapter 按 update_weights_bucket_megabytes=2048 分桶通过 CUDA IPC + ZMQ (ipc:///tmp/rl-colocate-zmq-...) 推给 vLLM update_weights_from_ipc（不支持 IPC 时回退共享内存），随后 clear_kv_cache。',
  },
  {
    title: '6. Phase 2 唤醒：恢复 KV Cache',
    vramActor: 12,
    vramWeights: 32,
    vramKv: 48,
    phase: 'rollout.resume(tags=["kv_cache"])',
    detail:
      '可选把训练模型 offload 到 CPU 并执行 aggressive_empty_cache() 后，第二阶段才唤醒 vLLM 的 KV Cache，直接开启下一轮 on-policy Rollout！',
  },
]

const DISAGG_STEPS = [
  { title: '1. 训练完成 + abort_replicas', desc: '训推分属不同物理节点/GPU 池；同步前先中止推理池正在排队的旧版本请求，保证一致性。' },
  { title: '2. release_kv_cache 释放缓冲', desc: '推理池清空旧 KV Cache，释放可复用的通信缓冲区（仅保留权重槽位）。' },
  { title: '3. build_process_group 建通信域', desc: 'CheckpointEngineManager 按 backend（nccl / hccl / nixl / mooncake / kimi_ckpt_engine）建立跨池通信组。' },
  { title: '4. send / receive_weights 分桶广播', desc: '训练引擎流式吐出 HF 张量并按桶（默认 2048 MB）广播至推理池，vLLM 按自身 TP 切分原地覆写权重。' },
  { title: '5. resume_kv_cache 恢复 KV 池', desc: '权重覆盖完成后重建 PagedAttention KV 块池。' },
  { title: '6. resume_generation 继续流式生成', desc: '推理池无缝恢复下一轮生成与流式打分，与训练侧流水并行。' },
]

export function HybridEngineReshardingAnim() {
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'colocate' | 'disagg'>('colocate')

  const cur = COLOCATE_STEPS[step] ?? COLOCATE_STEPS[0]

  return (
    <AnimationStage
      title="verl Hybrid Engine 权重重分片与两阶段唤醒机制"
      subtitle="源码演进实情：FSDPVLLMShardingManager 已被统一引擎 + CheckpointEngineManager 取代，rollout 始终为 async server"
      stepLabels={[
        '1. WorkerDict 合并',
        '2. Rollout → Sleep',
        '3. FSDP 训练更新',
        '4. 唤醒 Weights',
        '5. HF 流式 + IPC 推送',
        '6. 唤醒 KV Cache',
      ]}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('colocate')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              mode === 'colocate'
                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            共卡 (backend=naive · IPC)
          </button>
          <button
            type="button"
            onClick={() => setMode('disagg')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              mode === 'disagg'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            训推分离 (nccl/hccl/nixl)
          </button>
        </div>
      }
    >
      {mode === 'colocate' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left: Architecture diagram */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white/95 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {cur.title} · {cur.phase}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                  推断（读源码得，未在 GPU trace）
                </span>
              </div>

              {/* Flow boxes */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 items-center text-xs">
                <div
                  className={cn(
                    'min-w-0 rounded-xl border p-3 transition',
                    step === 2 || step === 4 ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    Actor Engine
                  </div>
                  <div className="mt-1 break-all font-mono text-[10px] text-slate-600 dark:text-slate-400">
                    FSDP / Megatron 分片
                    <br />
                    get_per_tensor_param()
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center gap-1 text-center font-mono text-[10px]">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 font-semibold border transition',
                      step === 4
                        ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900',
                    )}
                  >
                    2048MB 桶 · CUDA IPC + ZMQ
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400 rotate-90 sm:rotate-0" />
                </div>

                <div
                  className={cn(
                    'min-w-0 rounded-xl border p-3 transition',
                    step === 1 || step === 3 || step === 5
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <Server className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                    vLLMHttpServer
                  </div>
                  <div className="mt-1 break-all font-mono text-[10px] text-slate-600 dark:text-slate-400">
                    Rollout TP 独立切分
                    <br />
                    update_weights_from_ipc()
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">{cur.detail}</p>
            </div>

            {/* Right: HBM Memory Bars */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white/95 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-sky-500" />
                  单卡 HBM 分时占用意象图
                </span>
                <span className="font-mono text-[10px] text-slate-500">两阶段唤醒</span>
              </div>

              {[
                { label: 'Actor FSDP + Grad + AdamW', val: cur.vramActor, cls: 'bg-emerald-500' },
                { label: 'vLLM Rollout Weights (TP)', val: cur.vramWeights, cls: 'bg-sky-500' },
                { label: 'vLLM Paged KV Cache', val: cur.vramKv, cls: 'bg-indigo-500' },
              ].map((bar) => (
                <div key={bar.label} className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-600 dark:text-slate-300">{bar.label}</span>
                    <span className="font-bold">{bar.val}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={cn('h-full rounded-full transition-all duration-500', bar.cls)} style={{ width: `${bar.val}%` }} />
                  </div>
                </div>
              ))}

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-100">
                <Layers className="mr-1 inline h-3.5 w-3.5 text-amber-600" />
                <strong>重要纠偏：</strong>v0.8+96 与 v0.10.0 源码检索确认旧博客里的{' '}
                <code className="font-mono">FSDPVLLMShardingManager</code> 已不存在；重分片由{' '}
                <code className="font-mono">get_per_tensor_param()</code> 流式吐出完整 HF 参数、再由 vLLM 按自身 TP 切分加载完成。
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {DISAGG_STEPS.map((st, idx) => (
              <div
                key={st.title}
                className={cn(
                  'rounded-xl border p-3.5 text-xs transition',
                  idx === step
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/25'
                    : 'border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/75',
                )}
              >
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <RefreshCw className={cn('h-3.5 w-3.5', idx === step ? 'text-sky-600' : 'text-slate-400')} />
                  {st.title}
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">{st.desc}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/25 dark:text-indigo-100">
            <strong>后端注册表与验证边界：</strong>源码确认 <code className="font-mono">CheckpointEngineRegistry</code> 含{' '}
            <code className="font-mono">naive / nccl / hccl / nixl / mooncake / kimi_ckpt_engine</code>（V1 sync 下非{' '}
            <code className="font-mono">vllm_ipc</code> 强制走 <code className="font-mono">naive</code>）；其中昇腾{' '}
            <code className="font-mono">hccl</code> 分支在本 8×A800 集群上未作实机验证。
          </div>
        </div>
      )}
    </AnimationStage>
  )
}
