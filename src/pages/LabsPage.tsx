import { useState } from 'react'
import { ArrowRight, FlaskConical } from 'lucide-react'
import { InteractiveEmbed } from '@/components/interactives/InteractiveRegistry'
import type { InteractiveId } from '@/data/chapters/types'
import { cn } from '@/lib/utils'

interface LabMeta {
  id: InteractiveId
  title: string
  category:
    | '工具与沙盒'
    | '基础筑基'
    | 'SFT 与基础'
    | 'RL 原理与算法'
    | '系统硬件与推理'
    | '判断模型 (Jev)'
    | '框架流水线 (LF & verl)'
    | '全双工语音 (Ch12)'
    | 'Sophon v2 复现 (Ch14)'
  chapterPath: string
}

const LABS: LabMeta[] = [
  { id: 'chat-template-renderer', title: 'Qwen Chat Template 渲染器', category: '工具与沙盒', chapterPath: '/chapter/qwen-folder' },
  { id: 'memory-calculator', title: 'SFT / RL 显存计算器', category: '工具与沙盒', chapterPath: '/chapter/hardware-codesign' },
  { id: 'qwen-folder-explorer', title: 'Qwen 模型文件夹逐文件浏览器', category: '工具与沙盒', chapterPath: '/chapter/qwen-folder' },
  { id: 'algorithm-matrix', title: '13 大 RL 算法对比矩阵', category: '工具与沙盒', chapterPath: '/chapter/rl-algorithms' },
  { id: 'bpe-merge', title: 'BPE 合并逐步演算', category: '基础筑基', chapterPath: '/chapter/foundations#ch1-bpe-walkthrough' },
  { id: 'embedding-space', title: 'Embedding 查表与词语地图', category: '基础筑基', chapterPath: '/chapter/foundations#ch1-emb-similarity' },
  { id: 'attention-numeric', title: '注意力手算逐步演示', category: '基础筑基', chapterPath: '/chapter/foundations#ch1-tf-qkv-numeric' },
  { id: 'attention-flow', title: 'Attention 权重流 & BPE 合并', category: '基础筑基', chapterPath: '/chapter/foundations#ch1-tf-causal-mask' },
  { id: 'rope-rotation', title: 'RoPE 旋转表盘', category: '基础筑基', chapterPath: '/chapter/foundations#ch1-tf-position' },
  { id: 'transformer-pipeline', title: '一句话穿过整个 Transformer', category: '基础筑基', chapterPath: '/chapter/foundations#ch1-tf-full-pass' },
  { id: 'loss-masking', title: 'Loss Masking & Packing', category: 'SFT 与基础', chapterPath: '/chapter/sft-flow' },
  { id: 'exposure-bias', title: 'Teacher Forcing vs 暴露偏差', category: 'SFT 与基础', chapterPath: '/chapter/sft-principles' },
  { id: 'rl-loop', title: 'RL 闭环架构 (V1 十步动作)', category: 'RL 原理与算法', chapterPath: '/chapter/rl-flow' },
  { id: 'ppo-clipping', title: 'PPO / DAPO 裁剪曲率可视化', category: 'RL 原理与算法', chapterPath: '/chapter/rl-principles' },
  { id: 'grpo-normalization', title: 'GRPO / Dr.GRPO 组内归一化', category: 'RL 原理与算法', chapterPath: '/chapter/rl-algorithms' },
  { id: 'zero-sharding', title: 'ZeRO-1/2/3 & FSDP 分片', category: '系统硬件与推理', chapterPath: '/chapter/hardware-codesign' },
  { id: 'ring-all-reduce', title: 'Ring All-Reduce 环状通信', category: '系统硬件与推理', chapterPath: '/chapter/hardware-codesign' },
  { id: 'kv-cache', title: 'KV Cache 逐拍增长', category: '系统硬件与推理', chapterPath: '/chapter/inference' },
  { id: 'paged-attention', title: 'PagedAttention 分页与共享', category: '系统硬件与推理', chapterPath: '/chapter/inference' },
  { id: 'speculative-decoding', title: 'Speculative Decoding 投机采样', category: '系统硬件与推理', chapterPath: '/chapter/inference' },
  { id: 'mtp-speculative', title: 'MTP 内置草稿与加速比模拟', category: '系统硬件与推理', chapterPath: '/chapter/mtp#ch13-speculative-inference' },
  { id: 'jev-primitives-vs-llm', title: 'System One 与三原语 (Jev)', category: '判断模型 (Jev)', chapterPath: '/chapter/jev-system-one#ch10-system-one-fable' },
  { id: 'jev-calibration-reliability', title: '概率校准 Reliability & ECE', category: '判断模型 (Jev)', chapterPath: '/chapter/jev-system-one#ch10-primitives-calibration' },
  { id: 'jev-gating-routing', title: '置信度门控与座舱防线', category: '判断模型 (Jev)', chapterPath: '/chapter/jev-system-one#ch10-patterns-routing' },
  { id: 'jev-rlcd-training', title: '三类 RLCD 与 Proper Score', category: '判断模型 (Jev)', chapterPath: '/chapter/jev-system-one#ch10-training-rlcd-laya' },
  { id: 'sft-rl-pipeline-bridge', title: 'SFT → RL 串联总图与契约检查', category: '框架流水线 (LF & verl)', chapterPath: '/chapter/verl-llamafactory#ch11-fable-overview' },
  { id: 'lf-data-pipeline', title: 'LLaMA-Factory 6 层数据与 Mask', category: '框架流水线 (LF & verl)', chapterPath: '/chapter/verl-llamafactory#ch11-lf-callchain-data' },
  { id: 'verl-step-timeline', title: 'verl V1 _step_once 十步时序', category: '框架流水线 (LF & verl)', chapterPath: '/chapter/verl-llamafactory#ch11-verl-step-loop' },
  { id: 'hybrid-engine-resharding', title: 'Hybrid Engine 两阶段唤醒与同步', category: '框架流水线 (LF & verl)', chapterPath: '/chapter/verl-llamafactory#ch11-hybrid-engine' },
  { id: 'duplex-timeline', title: '对讲机 vs 电话时间线', category: '全双工语音 (Ch12)', chapterPath: '/chapter/full-duplex#ch12-fable-duplex' },
  { id: 'duplex-token-layout', title: '全双工序列布局可视化', category: '全双工语音 (Ch12)', chapterPath: '/chapter/full-duplex#ch12-sequence-layout' },
  { id: 'duplex-data-synth', title: '双通道对话合成器（含 DPO 负样本）', category: '全双工语音 (Ch12)', chapterPath: '/chapter/full-duplex#ch12-data' },
  { id: 'duplex-training-pipeline', title: '全双工训练流水线浏览器', category: '全双工语音 (Ch12)', chapterPath: '/chapter/full-duplex#ch12-training-pipeline' },
  { id: 'sophon-audio-pipeline', title: '音频维度全链路交互图', category: 'Sophon v2 复现 (Ch14)', chapterPath: '/chapter/sophon-qwen4#ch14-step-pipeline' },
  { id: 'sophon-swiglu', title: 'SwiGLU 结构与 SiLU/ReLU 曲线', category: 'Sophon v2 复现 (Ch14)', chapterPath: '/chapter/sophon-qwen4#ch14-step-swiglu' },
  { id: 'sophon-distillation', title: '同权重双路 KL 蒸馏示意图', category: 'Sophon v2 复现 (Ch14)', chapterPath: '/chapter/sophon-qwen4#ch14-connector-training' },
  { id: 'sophon-placeholder-swap', title: '占位符替换与 inputs_embeds 注入', category: 'Sophon v2 复现 (Ch14)', chapterPath: '/chapter/sophon-qwen4#ch14-connector-training' },
]

export function LabsPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [selectedId, setSelectedId] = useState<InteractiveId>('grpo-normalization')
  const selected = LABS.find((l) => l.id === selectedId) ?? LABS[0]

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0d1424]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <FlaskConical className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                交互动图与工程工具箱（37 合 1 录制舞台）
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                集中收录全站全部 37 个互动组件，配合顶部“演示模式”即可一键展开无干扰全屏演示与录屏
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(selected.chapterPath)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 cursor-pointer"
          >
            前往所属章节精读 <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Picker Grid */}
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {LABS.map((lab) => (
            <button
              key={lab.id}
              type="button"
              onClick={() => setSelectedId(lab.id)}
              className={cn(
                'rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer',
                selectedId === lab.id
                  ? 'border-sky-500 bg-sky-500/15 font-bold text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              <div className="text-[10px] font-normal opacity-70">{lab.category}</div>
              <div className="mt-0.5 truncate">{lab.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Stage */}
      <div>
        <InteractiveEmbed id={selectedId} />
      </div>
    </div>
  )
}
