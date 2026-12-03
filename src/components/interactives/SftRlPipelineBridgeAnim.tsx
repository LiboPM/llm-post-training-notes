import { useState } from 'react'
import { ArrowRight, CheckCircle2, Database, FileCode2, Layers, RefreshCw, ShieldAlert } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface BridgeStage {
  id: string
  title: string
  framework: string
  badge: string
  inputs: string
  outputs: string
  detail: string
  checkPoint: string
}

const BRIDGE_STAGES: BridgeStage[] = [
  {
    id: 'sft-data',
    title: '1. LLaMA-Factory 数据与模板',
    framework: 'LLaMA-Factory (SFT)',
    badge: '已验证 (8×A800)',
    inputs: 'dataset_info.json + alpaca / sharegpt / openai',
    outputs: 'input_ids / labels (-100 mask) / 4D neat_packing',
    detail:
      '通过 converter 统一成 _prompt/_response，经 Template._encode 按消息逐段编码，最后用 greedy_knapsack 打包并在 collator 构造 4D 块对角掩码。',
    checkPoint: '核对 tags 映射（openai 必写）与 enable_thinking / mask_history 对训练 token 的影响。',
  },
  {
    id: 'sft-export',
    title: '2. 权重训练与 Export 合并',
    framework: 'llamafactory-cli train / export',
    badge: '已验证 (Qwen3-0.6B)',
    inputs: 'sft_lora.yaml / sft_full.yaml + merge.yaml',
    outputs: 'model.safetensors (bf16) + chat_template.jinja + config.json',
    detail:
      '单卡直接走 run_exp，多卡自动 fork torchrun；LoRA 微调后须跑 export 将 adapter 合并回基座（0.6B 导出 1.19 GB bf16，全参 bf16 保存为 2.38 GB fp32）。',
    checkPoint: '导出目录中的 chat_template.jinja 默认与原 Qwen3 逐字节一致（4168 B），确保后续 RL 与推理同模板。',
  },
  {
    id: 'rl-parquet',
    title: '3. verl Parquet 与 RLHFDataset',
    framework: 'verl 数据接力层',
    badge: '已验证 (gsm8k parquet)',
    inputs: 'train.parquet (data_source / prompt / reward_model / extra_info)',
    outputs: 'raw_prompt + dummy_tensor [4, 1]',
    detail:
      'verl 数据集 __getitem__ 故意不做分词，只吐出 chat 消息列表 raw_prompt；reward_model 字段携带 ground_truth 与 style 供流式奖励打分使用。',
    checkPoint: 'prompt 必须是标准 role/content 列表；data_source 决定 default_compute_score 分发到哪条规则函数。',
  },
  {
    id: 'rl-loop',
    title: '4. verl v0.10.0 V1 GRPO 闭环',
    framework: 'main_ppo (TaskRunnerV1)',
    badge: '源码 + V1 日志印证',
    inputs: 'HF 合并目录 → ActorRolloutRefWorker + vLLMHttpServer',
    outputs: 'TransferQueue 流式采样打分 → _step_once 更新 → RL checkpoint',
    detail:
      'AgentLoopWorker 在 rollout 侧用同一份 tokenizer.apply_chat_template 现拼 prompt_ids，并发 n 路采样并立刻调用 RewardLoop 打分写入 TransferQueue；随后 sleep_replicas() 腾出显存给 Actor 更新。',
    checkPoint: '必须显式设置 algorithm.adv_estimator=grpo（默认 gae）与 rollout.name=vllm；最后同步部署 vLLM。',
  },
]

const SILENT_BREAKS = [
  {
    title: '断口 A · chat_template 训推分裂',
    cause: 'LLaMA-Factory 的 openai 转换器会自动往 system 末尾追加 "detailed thinking off"，而 verl rollout 调 HF apply_chat_template 不会追加。',
    fix: '多轮/复杂推理优先用 sharegpt 格式或显式对齐 system 文本，导出后用相同样本对比两边编码的 token 序列。',
  },
  {
    title: '断口 B · EOS 停词错配',
    cause: '把 Base 模型的 <|endoftext|> (151643) 当成对话结束符，或者 SFT 时把 <|im_end|> (151645) 误 mask 成 -100。',
    fix: '确认 generation_config.json / template 的 stop_words 含 <|im_end|>，SFT 验证解码 labels!=-100 末尾必见 <|im_end|>。',
  },
  {
    title: '断口 C · 全参 BF16 主权重体积翻倍与合并漏文件',
    cause: '全参 bf16 训练时 LF 将可训练参数提升为 fp32 保存（0.6B 占 2.38 GB），LoRA 只导出 adapter；若手工拷贝漏掉 tokenizer/jinja，verl 无法分词。',
    fix: '统一用 llamafactory-cli export 生成完整 HF 目录，让 verl 的 actor_rollout_ref.model.path 直接指向 export_dir。',
  },
  {
    title: '断口 D · verl 默认仍是 GAE 而非 GRPO',
    cause: 'v0.10.0 默认 algorithm.adv_estimator=gae、rollout.name=???，忘记覆写会导致拉起无用 Critic 或启动失败。',
    fix: '启动脚本显式传 algorithm.adv_estimator=grpo、rollout.name=vllm 与 rollout.n>=4，观察日志出现 "Disabled critic"。',
  },
]

export function SftRlPipelineBridgeAnim() {
  const [step, setStep] = useState(0)
  const [viewMode, setViewMode] = useState<'flow' | 'breaks'>('flow')

  const cur = BRIDGE_STAGES[step]

  return (
    <AnimationStage
      title="SFT → RL 端到端串联总图（LLaMA-Factory → Export → verl V1）"
      subtitle="打通后训练两大主流框架的产物接口：从原始语料、SFT 合并导出，到 Parquet 与 verl V1 在线 GRPO"
      stepLabels={[
        '1. LF 数据与 Mask',
        '2. 合并导出 HF 目录',
        '3. verl Parquet 契约',
        '4. verl V1 GRPO 闭环',
      ]}
      step={step}
      onStepChange={setStep}
      controlsExtra={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('flow')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              viewMode === 'flow'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            全流程串联
          </button>
          <button
            type="button"
            onClick={() => setViewMode('breaks')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium cursor-pointer transition',
              viewMode === 'breaks'
                ? 'bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            4 大衔接断口排查
          </button>
        </div>
      }
    >
      {viewMode === 'flow' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            {BRIDGE_STAGES.map((st, idx) => {
              const icons = [Database, FileCode2, Layers, RefreshCw]
              const Icon = icons[idx]
              const isCur = idx === step
              const isDone = idx < step
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={cn(
                    'flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer',
                    isCur
                      ? 'border-sky-500 bg-sky-500/15 ring-2 ring-sky-500/25'
                      : isDone
                        ? 'border-emerald-400/60 bg-emerald-500/10'
                        : 'border-slate-200 bg-white/90 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/80',
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className={cn(
                        'h-4 w-4',
                        isCur ? 'text-sky-600 dark:text-sky-400' : isDone ? 'text-emerald-600' : 'text-slate-400',
                      )}
                    />
                    {idx < 3 && <ArrowRight className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />}
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-900 dark:text-slate-100">{st.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">{st.framework}</div>
                </button>
              )
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">{cur.title}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                {cur.badge}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 font-mono text-[11px]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="font-sans font-semibold text-slate-500">输入契约：</span>
                <div className="mt-1 text-slate-800 dark:text-slate-200">{cur.inputs}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="font-sans font-semibold text-slate-500">输出产物：</span>
                <div className="mt-1 text-sky-700 dark:text-sky-300">{cur.outputs}</div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">{cur.detail}</p>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-100">
              <strong>衔接必查点：</strong>
              {cur.checkPoint}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {SILENT_BREAKS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-rose-200/80 bg-white/95 p-3.5 text-xs space-y-1.5 dark:border-rose-500/30 dark:bg-slate-950/75"
            >
              <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                {item.title}
              </div>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>成因：</strong>
                {item.cause}
              </p>
              <p className="rounded-lg bg-emerald-50/80 px-2.5 py-1.5 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                <strong>解法：</strong>
                {item.fix}
              </p>
            </div>
          ))}
        </div>
      )}
    </AnimationStage>
  )
}
