import {
  ArrowRight,
  AudioWaveform,
  Calculator,
  CheckCircle2,
  Clock,
  Cpu,
  FlaskConical,
  Layers,
  Mic,
  PlayCircle,
  Radio,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CHAPTERS } from '@/data/chapters'
import { AnthropicLinkCard } from '@/components/anthropic/AnthropicLinkCard'
import { useProgress } from '@/components/layout/ProgressContext'
import { cn } from '@/lib/utils'

const STAGES = [
  {
    title: '第一阶段 · 基础筑基与监督微调 (Ch 1–3)',
    desc: '零基础起步：从文字接龙、Embedding、注意力手算与 RoPE 讲到 Transformer，再打通 SFT 工程流水线与 MLE / 暴露偏差本质',
    slugs: ['foundations', 'sft-flow', 'sft-principles'],
    accent: 'from-emerald-500/15 to-sky-500/10 border-emerald-500/30',
  },
  {
    title: '第二阶段 · 强化学习闭环与前沿算法 (Ch 4–6)',
    desc: '深入 verl 训推架构、Policy Gradient 第一性原理与 13 大 RL 算法全景',
    slugs: ['rl-flow', 'rl-principles', 'rl-algorithms'],
    accent: 'from-sky-500/15 to-indigo-500/10 border-sky-500/30',
  },
  {
    title: '第三阶段 · 软硬结合、Qwen 剖析与推理加速 (Ch 7–9)',
    desc: '硬核拆解 GPU/昇腾 NPU 显存通信、Qwen 模型文件夹与 vLLM 推理引擎',
    slugs: ['hardware-codesign', 'qwen-folder', 'inference'],
    accent: 'from-indigo-500/15 to-violet-500/10 border-indigo-500/30',
  },
  {
    title: '第四阶段 · System One 判断模型与校准决策 (Ch 10)',
    desc: '深入 Jev / Laya / NanoJev 与 RLCD：类型化决策原语、概率校准、工具门控与可靠评测',
    slugs: ['jev-system-one'],
    accent: 'from-amber-500/15 to-emerald-500/10 border-amber-500/30',
  },
  {
    title: '第五阶段 · 两大工业框架端到端流水线实战 (Ch 11)',
    desc: '贯通 LLaMA-Factory SFT 六层数据/导出与 verl v0.10.0 V1（TransferQueue / Hybrid Engine / GRPO）',
    slugs: ['verl-llamafactory'],
    accent: 'from-cyan-500/15 to-sky-500/10 border-cyan-500/30',
  },
  {
    title: '第六阶段 · 全双工语音对话与座舱语音 Agent (Ch 12)',
    desc: '从 Moshi、SyncLLM 到 BayLing-Duplex：听说同时的训练配方、双通道数据、时机偏好优化与评测',
    slugs: ['full-duplex'],
    accent: 'from-rose-500/15 to-amber-500/10 border-rose-500/30',
  },
  {
    title: '第七阶段 · 多 Token 预测与内置投机加速 (Ch 13)',
    desc: '从 Meta 2024 并行多头、DeepSeek-V3 顺序式 MTP 到 Qwen4-35B-A3B 权重解耦与无损投机解码',
    slugs: ['mtp'],
    accent: 'from-violet-500/15 to-sky-500/10 border-violet-500/30',
  },
  {
    title: '第八阶段 · Sophon-Realtime v2 换主干 Qwen4 复现实战 (Ch 14)',
    desc: '零基础拆解 16kHz / Fbank / SwiGLU 音频全链路，讲透双路 KL 蒸馏、占位符替换与 Qwen4-35B-A3B 主干迁移方案',
    slugs: ['sophon-qwen4'],
    accent: 'from-teal-500/15 to-emerald-500/10 border-teal-500/30',
  },
]

const QUICK_LABS = [
  {
    title: 'Qwen Chat Template 沙盒',
    desc: '真实 @huggingface/jinja 引擎实时渲染 Qwen3 <think> / 工具调用与 Loss 掩码边界',
    path: '/chapter/qwen-folder#ch8-jinja-line-by-line',
    icon: Terminal,
    badge: '第 8 章',
  },
  {
    title: 'SFT / RL 显存计算器',
    desc: '支持 Qwen3/2.5-VL + Ascend 910B/910C 与 H100，实时测算 ZeRO/3D 并行显存',
    path: '/chapter/hardware-codesign#ch7-memory-calculator',
    icon: Calculator,
    badge: '第 7 章',
  },
  {
    title: 'GRPO / Dr.GRPO / DAPO 动图',
    desc: '同题多卷组内归一化与 Dynamic Sampling 动态过滤全过程可视化',
    path: '/chapter/rl-algorithms#ch6-overview-fable',
    icon: PlayCircle,
    badge: '第 6 章',
  },
  {
    title: 'Jev 校准与门控实验室',
    desc: '拖动温度 T 观察 Reliability Diagram / ECE 变化，演练座舱“先判后调”门控边界',
    path: '/chapter/jev-system-one#ch10-primitives-calibration',
    icon: Layers,
    badge: '第 10 章',
  },
  {
    title: 'LLaMA-Factory Mask 放大镜',
    desc: '切换 qwen3 / nothink / mask_history / openai 与 neat_packing 核对实测 Token 掩码',
    path: '/chapter/verl-llamafactory#ch11-lf-callchain-data',
    icon: Terminal,
    badge: '第 11 章',
  },
  {
    title: 'verl V1 时序与 Hybrid 同步',
    desc: '逐帧对照 _step_once 十步与 ≤0.9 旧版，拆解两阶段唤醒 CUDA IPC 同步',
    path: '/chapter/verl-llamafactory#ch11-verl-step-loop',
    icon: Cpu,
    badge: '第 11 章',
  },
  {
    title: '对讲机 vs 电话时间线',
    desc: '拖动 VAD 静音阈值 τ 与外挂打断开关，直观对比半双工与全双工在停顿、打断、附和下的差异',
    path: '/chapter/full-duplex#ch12-fable-duplex',
    icon: Radio,
    badge: '第 12 章',
  },
  {
    title: '双通道对话合成器（含 DPO 负样本）',
    desc: '按 80ms 一帧生成用户与助手双通道标签，构造文本不变、只改时机的 DPO 负样本',
    path: '/chapter/full-duplex#ch12-data',
    icon: Mic,
    badge: '第 12 章',
  },
  {
    title: 'MTP 内置草稿与加速比模拟器',
    desc: '拖动接受率 α、草稿步数 γ 与草稿开销 c，观察最长前缀验货与理论期望加速比',
    path: '/chapter/mtp#ch13-speculative-inference',
    icon: Zap,
    badge: '第 13 章',
  },
  {
    title: '音频全链路维度计算器（16kHz → Qwen4）',
    desc: '拖动音频时长，实时查看 16kHz 波形、Fbank(1000/1008)、125–131×1024、62/63×2048 拼帧与 SwiGLU 维度变化',
    path: '/chapter/sophon-qwen4#ch14-step-pipeline',
    icon: AudioWaveform,
    badge: '第 14 章',
  },
]

export function HomePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { totalDone, totalSections, getChapterRatio } = useProgress()
  const pct = totalSections ? Math.round((totalDone / totalSections) * 100) : 0

  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-indigo-50 p-6 text-slate-900 shadow-[0_20px_50px_-24px_rgba(37,99,235,0.35)] sm:p-10 dark:border-slate-800 dark:from-slate-900 dark:via-[#0d1629] dark:to-[#0a1324] dark:text-white dark:shadow-xl">
        <div className="bg-stage-grid pointer-events-none absolute inset-0 opacity-60 dark:opacity-40" />
        <div className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl dark:bg-sky-500/10" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-indigo-300/25 blur-3xl dark:bg-indigo-500/10" />
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-100/80 px-3 py-1 text-xs font-semibold text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              面向大模型后训练工程师 · 寓言直觉 + 硬核公式 + 37 组交互动图
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100/80 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300">
              Qwen2.5 / Qwen3 / VL · GPU &amp; 昇腾 NPU
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl leading-[1.18]">
            大模型后训练实战图解手册
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
            从 Next-Token Prediction 与 SFT Loss Masking 出发，深入 RLVR / GRPO / DAPO / Dr.GRPO / GSPO
            算法本质、HBM 与昇腾 CANN/HCCL 软硬协同、Qwen 模型逐文件剖析与 vLLM 推理引擎——每一章都按
            <span className="font-semibold text-emerald-700 dark:text-emerald-300"> 入门</span> /
            <span className="font-semibold text-sky-700 dark:text-sky-300"> 进阶</span> /
            <span className="font-semibold text-violet-700 dark:text-violet-300"> 深入</span> 三层渐进设计。
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button size="lg" onClick={() => onNavigate('/chapter/foundations')}>
              从第 1 章系统学习
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => onNavigate('/labs')}
              className="border-slate-300 bg-white/90 text-slate-800 hover:bg-white hover:text-slate-900 dark:border-slate-600 dark:bg-slate-800/80 dark:text-white dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <FlaskConical className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              直达 37 组交互动图实验室
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={() => onNavigate('/chapter/rl-algorithms')}
              className="text-sky-700 hover:bg-sky-100/80 hover:text-sky-900 dark:text-sky-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Cpu className="h-4 w-4" />
              RL 算法对比矩阵
            </Button>
          </div>

          {/* Learning Tracker Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-200/80 bg-white/70 px-4 py-3 text-xs backdrop-blur dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                当前学习进度：{totalDone} / {totalSections} 节
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{pct}%</span>
            </div>
            <div className="h-2 w-full sm:w-56 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Anthropic 工程技术点">
        <AnthropicLinkCard onNavigate={onNavigate} testId="home-anthropic-card" />
      </section>

      {/* Quick Interactive Labs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              高频工程实验室 · 即开即用
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              适合日常排查参数、核对 Jinja 渲染边界，以及录制技术讲解短视频
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onNavigate('/labs')}>
            查看全部 37 个实验室 <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LABS.map((lab) => {
            const Icon = lab.icon
            return (
              <button
                key={lab.title}
                type="button"
                onClick={() => onNavigate(lab.path)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0d1424] dark:hover:border-sky-500/60 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    <Badge>{lab.badge}</Badge>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                    {lab.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {lab.desc}
                  </p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400">
                  立即打开 <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* 3-Stage 9-Chapter Curriculum Map */}
      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            十四章进阶学习路线图 (由浅入深)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            建议按阶段循序推进；已有基础的工程师可直接切入第 6–8 章、第 11 章框架流水线实战、第 12 章（全双工语音）、第 13 章（MTP）与第 14 章（Sophon v2 换主干 Qwen4）
          </p>
        </div>

        <div className="space-y-6">
          {STAGES.map((stage) => {
            const stageChapters = stage.slugs
              .map((slug) => CHAPTERS.find((c) => c.slug === slug))
              .filter((c): c is NonNullable<typeof c> => Boolean(c))

            return (
              <div
                key={stage.title}
                className={cn(
                  'rounded-2xl border bg-gradient-to-br p-4 sm:p-5',
                  stage.accent,
                )}
              >
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{stage.desc}</p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {stageChapters.map((ch) => {
                    const { done, total } = getChapterRatio(ch)
                    const finished = done === total && total > 0
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onNavigate(`/chapter/${ch.slug}`)}
                        className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0b1220]/95 dark:hover:border-sky-500/60 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white dark:bg-sky-500/20 dark:text-sky-300">
                              第 {ch.number} 章
                            </span>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                              <Clock className="h-3 w-3" />
                              <span>{ch.estimatedMinutes} min</span>
                              {finished && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </div>
                          </div>

                          <h4 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                            {ch.title}
                          </h4>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {ch.subtitle}
                          </p>
                        </div>

                        <div className="mt-4 space-y-2">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="beginner">入门</Badge>
                            <Badge variant="intermediate">进阶</Badge>
                            <Badge variant="advanced">深入</Badge>
                          </div>
                          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                            <span className="font-mono">
                              已完成 {done}/{total} 节
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400">
                              进入章节 <ArrowRight className="h-3 w-3" />
                            </span>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
