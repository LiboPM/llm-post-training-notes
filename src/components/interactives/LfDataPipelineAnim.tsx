import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Layers, Package } from 'lucide-react'
import { AnimationStage } from './AnimationStage'
import { cn } from '@/lib/utils'

interface SpanItem {
  text: string
  trained: boolean
  role: string
}

interface PresetSpec {
  id: string
  label: string
  format: 'alpaca' | 'sharegpt' | 'openai'
  template: string
  flags: string
  totalLen: number
  trainedTokens: number
  spans: SpanItem[]
  datasetInfoSnippet: string
  converterNote: string
  pitfall?: string
}

const PRESETS: PresetSpec[] = [
  {
    id: 'alpaca_think_on',
    label: 'E1 · alpaca + qwen3 (思考开)',
    format: 'alpaca',
    template: 'qwen3 (ReasoningTemplate)',
    flags: 'enable_thinking=True (默认)',
    totalLen: 27,
    trainedTokens: 9,
    spans: [
      { text: '<|im_start|>user\\n把下面的英文翻译成中文\\nHello world<|im_end|>\\n<|im_start|>assistant\\n', trained: false, role: 'prompt' },
      { text: '<think>\\n\\n</think>\\n\\n你好，世界<|im_end|>\\n', trained: true, role: 'response' },
    ],
    datasetInfoSnippet: '{"toy_alpaca": {"file_name": "toy_alpaca.json"}}  // formatting 默认 alpaca',
    converterNote: 'instruction 与 input 用一个换行拼接；因 qwen3 无 default_system 且 dataset_info 未映射 system 列，样本里自带的 system 字段被静默忽略！',
    pitfall: '空思考块 <think>\\n\\n</think>\\n\\n 与末尾 \\n 均被计入 loss（共 9 个 token）；若不需要思考请切关思考或 qwen3_nothink。',
  },
  {
    id: 'alpaca_think_off',
    label: 'E2 · alpaca + qwen3 (思考关)',
    format: 'alpaca',
    template: 'qwen3 (ReasoningTemplate)',
    flags: 'enable_thinking=False',
    totalLen: 27,
    trainedTokens: 5,
    spans: [
      { text: '<|im_start|>user\\n把下面的英文翻译成中文\\nHello world<|im_end|>\\n<|im_start|>assistant\\n<think>\\n\\n</think>\\n\\n', trained: false, role: 'prompt' },
      { text: '你好，世界<|im_end|>\\n', trained: true, role: 'response' },
    ],
    datasetInfoSnippet: '{"toy_alpaca": {"file_name": "toy_alpaca.json"}}  // yaml: enable_thinking: false',
    converterNote: '同样长度 27，enable_thinking=False 把空思考块 <think>\\n\\n</think>\\n\\n 从 response 移进 prompt，仅剩答案参与训练。',
  },
  {
    id: 'alpaca_nothink',
    label: 'E3 · alpaca + qwen3_nothink',
    format: 'alpaca',
    template: 'qwen3_nothink',
    flags: '无 <think> 槽位',
    totalLen: 23,
    trainedTokens: 5,
    spans: [
      { text: '<|im_start|>user\\n把下面的英文翻译成中文\\nHello world<|im_end|>\\n<|im_start|>assistant\\n', trained: false, role: 'prompt' },
      { text: '你好，世界<|im_end|>\\n', trained: true, role: 'response' },
    ],
    datasetInfoSnippet: '{"toy_alpaca": {"file_name": "toy_alpaca.json"}}  // yaml: template: qwen3_nothink',
    converterNote: '彻底去掉空思考块，序列长度由 27 缩为 23，trained_tokens=5；而若改用 template: qwen (Qwen2.5) 会自动补默认 system（len 升至 44/40）。',
  },
  {
    id: 'sharegpt_multi',
    label: 'E5 · sharegpt 多轮 + 工具',
    format: 'sharegpt',
    template: 'qwen3 (ReasoningTemplate)',
    flags: 'mask_history=False (默认)',
    totalLen: 202,
    trainedTokens: 37,
    spans: [
      { text: '<|im_start|>system\\n\\n# Tools ... <tools>{"name": "get_weather"...}</tools><|im_end|>\\n<|im_start|>user\\n查一下上海天气<|im_end|>\\n<|im_start|>assistant\\n', trained: false, role: 'turn1_prompt' },
      { text: '<think>\\n\\n</think>\\n\\n<tool_call>\\n{"name": "get_weather", "arguments": {"city": "上海"}}\\n</tool_call><|im_end|>\\n', trained: true, role: 'turn1_tool_call' },
      { text: '<|im_start|>user\\n<tool_response>\\n{"temp": 12}\\n</tool_response><|im_end|>\\n<|im_start|>assistant\\n', trained: false, role: 'observation_masked' },
      { text: '<think>\\n\\n</think>\\n\\n上海现在12度。<|im_end|>\\n', trained: true, role: 'turn2_reply' },
    ],
    datasetInfoSnippet: '"formatting": "sharegpt", "columns": {"messages": "conversations", "tools": "tools"}',
    converterNote: 'tools 经 ToolFormatter 注入 system 段；多轮默认每轮 assistant（含第 1 轮 <tool_call> 与第 2 轮回复）全部训练；observation 渲染为 user 的 <tool_response> 且被 mask。',
  },
  {
    id: 'sharegpt_mask_history',
    label: 'E6 · mask_history=True',
    format: 'sharegpt',
    template: 'qwen3 (ReasoningTemplate)',
    flags: 'mask_history=True (row0 两轮对比)',
    totalLen: 55,
    trainedTokens: 11,
    spans: [
      { text: '<|im_start|>system\\n你是一个助手<|im_end|>\\n<|im_start|>user\\n你好<|im_end|>\\n<|im_start|>assistant\\n你好！有什么可以帮你？<|im_end|>\\n', trained: false, role: 'history_dropped_think' },
      { text: '<|im_start|>user\\n今天上海天气如何<|im_end|>\\n<|im_start|>assistant\\n', trained: false, role: 'last_prompt' },
      { text: '<think>\\n\\n</think>\\n\\n我需要查询天气。<|im_end|>\\n', trained: true, role: 'last_response' },
    ],
    datasetInfoSnippet: '"formatting": "sharegpt"  // yaml: mask_history: true',
    converterNote: 'mask_history=True 倒序轮次只训练最后一轮，并将历史轮 assistant 的 <think>...</think> 剥离！row0 trained_tokens 由默认的 26 降至 11（而 train_on_prompt=True 会变成 55/55）。',
  },
  {
    id: 'openai_pitfall',
    label: 'E8 · openai 格式与双坑',
    format: 'openai',
    template: 'qwen3 (ReasoningTemplate)',
    flags: 'OpenAIDatasetConverter 实测陷阱',
    totalLen: 36,
    trainedTokens: 5,
    spans: [
      { text: '<|im_start|>system\\n你是助手\\ndetailed thinking off<|im_end|>\\n', trained: false, role: 'injected_system' },
      { text: '<|im_start|>user\\n说一个字<|im_end|>\\n<|im_start|>assistant\\n<think>\\n\\n</think>\\n\\n', trained: false, role: 'prompt' },
      { text: '好<|im_end|>\\n', trained: true, role: 'response' },
    ],
    datasetInfoSnippet: '"formatting": "openai", "columns": {"messages": "messages"}, "tags": {"role_tag": "role", "content_tag": "content", "user_tag": "user", "assistant_tag": "assistant", "system_tag": "system"}',
    converterNote: '坑1：不写 tags 会直接抛 KeyError: \'from\'（默认沿用 sharegpt 的 from/value/human/gpt）！坑2：无 tools 时会在 system 后自动追加 "\\ndetailed thinking off"，与 HF apply_chat_template 不一致。',
    pitfall: '对比 E10：同一条样本喂给 HF 原生 apply_chat_template 只有纯 "你是助手"；只有 LLaMA-Factory 的 openai 转换器会悄悄注入 detailed thinking off。',
  },
]

const LAYER_LABELS = [
  '1. dataset_info.json',
  '2. Converter 对齐',
  '3. Template._encode',
  '4. Label Mask (-100)',
  '5. Packing + neat_packing',
]

export function LfDataPipelineAnim() {
  const [step, setStep] = useState(3)
  const [presetId, setPresetId] = useState<string>('alpaca_think_on')

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0]

  return (
    <AnimationStage
      title="LLaMA-Factory 六层数据流水线与 Mask / Packing 逐层放大镜"
      subtitle="全部数值均由 Qwen3-0.6B 在 8×A800 集群 CPU 离线实验 (E1–E9) 实测记录"
      stepLabels={LAYER_LABELS}
      step={step}
      onStepChange={setStep}
    >
      <div className="space-y-4">
        {/* Experiment Preset Selector */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPresetId(p.id)}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
                presetId === p.id
                  ? 'border-sky-500 bg-sky-500/15 font-bold text-sky-800 dark:text-sky-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Metadata Strip */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 bg-white/95 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/75">
          <div className="min-w-0">
            <div className="text-[10px] text-slate-500">formatting</div>
            <div className="break-words font-mono font-bold text-slate-900 dark:text-white">{preset.format}</div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-slate-500">template</div>
            <div className="break-words font-mono font-bold text-sky-700 dark:text-sky-300">{preset.template}</div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-slate-500">关键参数</div>
            <div className="break-all font-mono font-semibold text-indigo-700 dark:text-indigo-300">{preset.flags}</div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-slate-500">实测 Token 统计</div>
            <div className="break-words font-mono font-bold text-emerald-700 dark:text-emerald-300">
              len={preset.totalLen} · trained={preset.trainedTokens}
            </div>
          </div>
        </div>

        {step === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Layers className="h-4 w-4 text-sky-500" />
              Layer 0 · dataset_info.json 映射配置
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {preset.datasetInfoSnippet}
            </pre>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">{preset.converterNote}</p>
          </div>
        )}

        {step === 1 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Layer 1 · align_dataset() 统一六字段中间表示
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="font-bold text-sky-700 dark:text-sky-300">_prompt</span>
                <p className="mt-1 font-sans text-slate-600 dark:text-slate-400">奇数长度列表，末位为 user / observation</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">_response</span>
                <p className="mt-1 font-sans text-slate-600 dark:text-slate-400">长度固定为 1 的 assistant / function 消息</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="font-bold text-indigo-700 dark:text-indigo-300">_system / _tools</span>
                <p className="mt-1 font-sans text-slate-600 dark:text-slate-400">由 columns 显式映射；openai 无 tools 会注入 detailed thinking off</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{preset.converterNote}</p>
          </div>
        )}

        {step === 2 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Layer 2 · Template._encode 逐条消息单独 tokenize 再拼接
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              LLaMA-Factory 并未调用 HF Tokenizer 的 <code className="font-mono">apply_chat_template</code>，而是由{' '}
              <code className="font-mono">Template._encode()</code> 对每条消息套用{' '}
              <code className="font-mono">format_system / format_user / format_assistant / format_observation</code>{' '}
              后分别分词再拼出 <code className="font-mono">(prompt_ids_t, response_ids_t)</code> 轮次列表。
            </p>
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 text-xs text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/25 dark:text-sky-100">
              <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-sky-600" />
              实测（E12）：即便训练期用 LF 模板，保存到输出目录的 <code className="font-mono">chat_template.jinja</code>{' '}
              仍与原 Qwen3 逐字节一致（4168 字节），除非使用 <code className="font-mono">replace_jinja_template</code>。
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Layer 3 · 实测解码标签着色（labels == -100 vs 真实 token_id）
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                总长 {preset.totalLen} · 计入梯度 {preset.trainedTokens} tokens
              </span>
            </div>
            <div className="space-y-2">
              {preset.spans.map((sp, i) => (
                <div
                  key={i}
                  className={cn(
                    'rounded-xl border px-3 py-2 font-mono text-[11px] leading-relaxed break-all',
                    sp.trained
                      ? 'border-emerald-500/70 bg-emerald-500/12 text-emerald-950 dark:text-emerald-100'
                      : 'border-slate-300/80 bg-slate-100/80 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400',
                  )}
                >
                  <span
                    className={cn(
                      'mr-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase',
                      sp.trained
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'bg-slate-300 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
                    )}
                  >
                    {sp.trained ? 'TRAINED' : 'MASKED -100'}
                  </span>
                  {sp.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                <Package className="h-4 w-4 text-emerald-600" />
                Layer 4–5 · E9 实测 Packing (cutoff_len=256) 与 neat_packing=True 4D 隔离
              </span>
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                4 条样本 → greedy_knapsack → 2 个包 (每包恰长 256)
              </span>
            </div>

            <div className="space-y-2 text-[11px] font-mono">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="font-sans font-bold text-slate-700 dark:text-slate-200">
                  Pack 0 (总长 256，含 3 条样本 + 末尾 &lt;|endoftext|&gt; pad)
                </div>
                <div className="mt-2 grid grid-cols-12 gap-1 text-center">
                  <div className="col-span-4 rounded bg-sky-500/20 py-1.5 text-sky-900 dark:text-sky-200">
                    seg=1 · pos=0..54
                  </div>
                  <div className="col-span-5 rounded bg-emerald-500/20 py-1.5 text-emerald-900 dark:text-emerald-200">
                    seg=2 · pos=0..201
                  </div>
                  <div className="col-span-2 rounded bg-indigo-500/20 py-1.5 text-indigo-900 dark:text-indigo-200">
                    seg=3 · pos=0..
                  </div>
                  <div className="col-span-1 rounded bg-slate-200 py-1.5 text-slate-500 dark:bg-slate-800">
                    seg=0
                  </div>
                </div>
              </div>
              <div className="text-xs font-sans leading-relaxed text-slate-600 dark:text-slate-300">
                • <strong>cutoff_len -= 1</strong>：<code className="font-mono">data_args.py</code> 开启 packing 时先将{' '}
                <code className="font-mono">cutoff_len</code> 减 1 再补一位，保证最终张量长度恰为用户配置的{' '}
                <code className="font-mono">256</code>。<br />
                • <strong>neat_packing=True</strong>：<code className="font-mono">attention_mask</code> 写入子序列编号{' '}
                <code className="font-mono">[0, 1, 2, 3]</code>（row0）与 <code className="font-mono">[0, 1, 2]</code>（row1），由{' '}
                <code className="font-mono">SFTDataCollatorWith4DAttentionMask</code> 转成 4D 块对角因果掩码防止跨样本注意力泄漏。
              </div>
            </div>
          </div>
        )}

        {preset.pitfall && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-300/80 bg-rose-50/70 p-3 text-xs leading-relaxed text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/25 dark:text-rose-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{preset.pitfall}</span>
          </div>
        )}
      </div>
    </AnimationStage>
  )
}
