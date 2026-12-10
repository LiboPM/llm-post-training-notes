import { useState } from 'react'
import { CheckCircle2, Layers } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface StageItem {
  t: string
  params: string
  data: string
  obj: string
  duplex: boolean
  note: string
}

interface PipelineModel {
  name: string
  stages: StageItem[]
}

export const PIPELINES: Record<string, PipelineModel> = {
  moshi: {
    name: 'Moshi',
    stages: [
      {
        t: '① 音频预训练',
        params: '全参（Temporal 由 Helium 初始化，Depth 随机初始化）；一半时间混入纯文本 batch 防遗忘',
        data: '约 700 万小时无标注音频（Whisper-large-v3 转写，单流，类型 A）',
        obj: '文本 + 音频码本的下一 token 预测；padding 权重减半',
        duplex: false,
        note: '100 万步，batch 16 小时（每条 5 分钟）',
      },
      {
        t: '② 模拟多流后训练',
        params: '全参',
        data: '同一批数据，用 PyAnnote 说话人分离，随机选一人当 Moshi、其余当“用户”',
        obj: '同上',
        duplex: true,
        note: '10 万步，batch 8 小时；无真实重叠',
      },
      {
        t: '③ Fisher 微调',
        params: '全参',
        data: 'Fisher 约 2000 小时真实双通道电话对话（类型 C）',
        obj: '同上',
        duplex: true,
        note: '1 万个 batch，每个 40 分钟音频',
      },
      {
        t: '④ 指令微调',
        params: '全参',
        data: '超过 2 万小时合成对话（Helium 写脚本 + 多流 TTS；用户流加增益 / 噪声 / 回声 / 混响）',
        obj: '同上',
        duplex: true,
        note: '3 万步，batch 2.7 小时',
      },
    ],
  },
  minmo: {
    name: 'MinMo',
    stages: [
      {
        t: '① 语音到文本对齐',
        params: '编码器 + 适配器 + LLM（LoRA）',
        data: '约 120 万小时语音文本，约 130 万样本任务（类型 A / B）',
        obj: '多任务 SFT',
        duplex: false,
        note: 'Pre-align 用约 1/10 数据，随后 Full-align 与 SFT',
      },
      {
        t: '② 文本到语音对齐',
        params: '输出投影 + 语音 token LM',
        data: '含约 1000 小时指令控制的语音合成数据',
        obj: '语音 token 预测',
        duplex: false,
        note: '',
      },
      {
        t: '③ 语音到语音对齐',
        params: '同上',
        data: '约 1 万小时配对音频（类型 B）',
        obj: '端到端语音问答',
        duplex: false,
        note: '',
      },
      {
        t: '④ 双工交互对齐',
        params: '只训练 Full Duplex Predictor（一层 Transformer + 线性 softmax，随机初始化）',
        data: '4000 小时长对话：约 3000 小时真实（Alimeeting、Fisher、内部数据）+ 约 1000 小时模拟（MOSS 等合成）；启发式规则自动标注',
        obj: '二分类：回应 / 等待；打断 / 附和',
        duplex: true,
        note: '用户轮次起点间隔 T ~ N(0.6, 0.4²) 秒',
      },
    ],
  },
  omniflatten: {
    name: 'OmniFlatten',
    stages: [
      {
        t: '① 模态对齐',
        params: '全参（Qwen2-0.5B，不改架构）',
        data: '约 10 万小时 ASR + TTS（约 30% 开源、70% 私有）',
        obj: 'ASR / TTS 多任务 SFT',
        duplex: false,
        note: '',
      },
      {
        t: '② 半双工对话训练',
        params: '全参',
        data: '约 39 万条合成多轮对话（CosyVoice）',
        obj: '四流（用户语音 / 用户文本 / 助手文本 / 助手语音）按真实轮次拍平',
        duplex: false,
        note: '',
      },
      {
        t: '③a 全双工（三流）',
        params: '全参',
        data: '约 2000 小时多通道合成对话（模拟打断、沉默、噪声）',
        obj: '去掉用户文本流；文本块 2 token、语音块 10 token',
        duplex: true,
        note: '',
      },
      {
        t: '③b 全双工（两流）',
        params: '全参',
        data: '同上',
        obj: '再去掉助手文本流，只剩用户语音与助手语音',
        duplex: true,
        note: '降低延迟，摆脱对文本的依赖',
      },
    ],
  },
  syncllm: {
    name: 'SyncLLM',
    stages: [
      {
        t: '① 轮流式 + 文本 / 语音混合',
        params: '全参（Llama3-8B，词表加 501 个 HuBERT 单元与 [S0][S1]）',
        data: '合成对话（Bark TTS，10 个说话人预置）；每个句子随机用文本或语音单元',
        obj: '轮流式对话 + 文本语音对齐',
        duplex: false,
        note: '语音占比服从截断正态，随训练升高',
      },
      {
        t: '② 无重叠的全双工',
        params: '全参',
        data: '约 2 万小时更短轮次的合成对话；一方说另一方静音',
        obj: '学会分块格式与块内时间',
        duplex: true,
        note: '',
      },
      {
        t: '③ 真实数据',
        params: '全参',
        data: 'Fisher 约 2000 小时（98:1:1 划分）',
        obj: '学会重叠、打断、附和等真实轮次线索',
        duplex: true,
        note: '总计 212k 小时合成 + 约 2k 小时真实',
      },
    ],
  },
  freezeomni: {
    name: 'Freeze-Omni',
    stages: [
      {
        t: '输入 ① 流式编码器做 ASR',
        params: '编码器',
        data: 'ASR 数据',
        obj: 'CTC',
        duplex: false,
        note: '',
      },
      {
        t: '输入 ② 与 LLM 对接',
        params: '编码器 + 适配器 + 可训练提示 embedding；LLM 冻结',
        data: 'ASR 数据',
        obj: '让冻结 LLM 理解语音',
        duplex: false,
        note: '',
      },
      {
        t: '输入 ③ 多轮问答 + 双工状态',
        params: '仅可训练的特殊 token 与状态分类头；编码器与 LLM 冻结',
        data: '6 万条多轮问答（moss-003-sft-data 抽样）语音化',
        obj: '文本回答 CE + 3 状态分类 CE（多任务）',
        duplex: true,
        note: '状态标签只在每块最后一帧有效；输出侧另有 3 阶段（codec / TTS / prefix 解码器）',
      },
    ],
  },
  bayling: {
    name: 'BayLing-Duplex',
    stages: [
      {
        t: '① SFT',
        params: '全参（GLM-4-Voice 检查点；LLaMA-Factory）',
        data: '40 万合成全双工样本：20 万轮次 + 20 万打断，1:1；底座 InstructS2S-200K（Alpaca、UltraChat 改写，CosyVoice 合成）',
        obj: '加权交叉熵，只在文本通道与助手语音位置计损失',
        duplex: true,
        note: '轮次：0.8s 间隔；打断：反应延迟 U(0.8,2.0)s',
      },
      {
        t: '② DPO',
        params: '全参，参考模型 = 阶段 ① 检查点',
        data: '正样本 = SFT 数据；负样本只改助手时机（间隔 U(2,5)s / 反应延迟 U(3,5)s）',
        obj: 'DPO + λ·SFT 正则',
        duplex: true,
        note: '200 步',
      },
    ],
  },
  personaplex: {
    name: 'PersonaPlex',
    stages: [
      {
        t: '单阶段微调',
        params: '全参，从 Moshi 初始化；Depth LR 4e-6，Temporal LR 2e-6',
        data: '论文实验：合成 2250 小时（客服 1840h / 105,410 段 + 问答 410h / 39,322 段）；发布检查点另加 Fisher 1217 小时 / 7,303 段（LLM 事后补写人设提示）',
        obj: '混合文本角色提示 + 语音提示作为系统提示',
        duplex: true,
        note: '24,576 步，batch 32，序列 2048（约 163.84 秒），8×A100 约 6 小时',
      },
    ],
  },
}

const MODEL_KEYS = Object.keys(PIPELINES)

function paramBadge(params: string): { label: string; cls: string } {
  if (params.includes('只训练 Full Duplex Predictor')) {
    return { label: '仅预测头', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' }
  }
  if (params.includes('LLM 冻结')) {
    return { label: '冻结 LLM', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' }
  }
  if (params.includes('LoRA')) {
    return { label: '含 LoRA', cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' }
  }
  if (params.includes('全参')) {
    return { label: '全参', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' }
  }
  return { label: '局部模块', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' }
}

export function DuplexTrainingPipelineExplorer() {
  const [modelKey, setModelKey] = useState<string>('moshi')
  const [step, setStep] = useState(0)

  const current = PIPELINES[modelKey]
  const safeStep = Math.min(step, current.stages.length - 1)
  const stepLabels = current.stages.map((s) => s.t)

  return (
    <AnimationStage
      title="训练流水线浏览器"
      subtitle="数据来自各论文，以论文为准；切换代表模型，逐阶段查看训练参数、数据规模与双工对齐位置"
      stepLabels={stepLabels}
      step={safeStep}
      onStepChange={setStep}
      intervalMs={3000}
    >
      <div className="min-w-0 space-y-4">
        {/* Model selector chips */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="选择训练流水线模型">
          {MODEL_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={modelKey === key}
              onClick={() => {
                setModelKey(key)
                setStep(0)
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                modelKey === key
                  ? 'border-sky-500 bg-sky-600 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              {PIPELINES[key].name}
            </button>
          ))}
        </div>

        {/* Stage cards */}
        <div
          className={cn(
            'grid grid-cols-1 gap-3',
            current.stages.length === 1
              ? 'md:grid-cols-1'
              : current.stages.length === 2
                ? 'md:grid-cols-2'
                : current.stages.length === 3
                  ? 'md:grid-cols-3'
                  : 'md:grid-cols-2 lg:grid-cols-4',
          )}
        >
          {current.stages.map((st, idx) => {
            const active = idx === safeStep
            const badge = paramBadge(st.params)
            return (
              <button
                key={st.t}
                type="button"
                onClick={() => setStep(idx)}
                className={cn(
                  'flex flex-col justify-between rounded-xl border p-3.5 text-left transition cursor-pointer',
                  active
                    ? 'border-sky-500 bg-sky-50/70 ring-2 ring-sky-400/40 dark:bg-sky-950/30'
                    : 'border-slate-200 bg-white/95 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/75 dark:hover:border-slate-700',
                )}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{st.t}</span>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', badge.cls)}>
                        {badge.label}
                      </span>
                      {st.duplex && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          双工相关
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">训练参数：</span>
                      {st.params}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">数据：</span>
                      {st.data}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">目标 / 损失：</span>
                      {st.obj}
                    </div>
                  </div>
                </div>

                {st.note && (
                  <div className="mt-2.5 border-t border-slate-200/80 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {st.note}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </AnimationStage>
  )
}
