import { useState } from 'react'
import { FileCode2, FileJson, FileText, FolderOpen, Layers } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnnotatedField {
  key: string
  val: string
  meaning: string
}

interface QwenFileSpec {
  name: string
  sizeHint: string
  kind: 'json' | 'text' | 'weights'
  summary: string
  snippet: string
  fields: AnnotatedField[]
}

const FILES: QwenFileSpec[] = [
  {
    name: 'config.json',
    sizeHint: '~730 B',
    kind: 'json',
    summary: '模型架构与超参“基因图纸”，AutoModel.from_pretrained() 首先读取它来搭建 PyTorch 网络拓扑。',
    snippet: `{
  "architectures": ["Qwen3ForCausalLM"],
  "model_type": "qwen3",
  "hidden_size": 4096,
  "intermediate_size": 12288,
  "num_hidden_layers": 36,
  "num_attention_heads": 32,
  "num_key_value_heads": 8,
  "head_dim": 128,
  "hidden_act": "silu",
  "max_position_embeddings": 40960,
  "rope_theta": 1000000,
  "rope_scaling": null,
  "rms_norm_eps": 1e-06,
  "tie_word_embeddings": false,
  "torch_dtype": "bfloat16",
  "vocab_size": 151936,
  "bos_token_id": 151643,
  "eos_token_id": 151645
}`,
    fields: [
      { key: 'num_attention_heads / num_key_value_heads', val: '32 / 8 (GQA 4:1)', meaning: 'Grouped-Query Attention：4 个 Q 头共享 1 组 K/V 头，KV Cache 直接缩小为 MHA 的 1/4！注意 Qwen3-8B 里 32 × 128 = 4096，而 Qwen3-0.6B 里 hidden_size=1024 但 head_dim=128 × 16 = 2048（显式指定 head_dim）。' },
      { key: 'rope_theta', val: '1,000,000', meaning: '旋转位置编码基频（远高于早期的 10,000），配合长窗语料原生支持 32K~40K 上下文。' },
      { key: 'rope_scaling', val: 'null / {"rope_type":"yarn","factor":4.0}', meaning: '启用 YaRN 外推至 128K 时会写入此字段；SFT 若扩窗别忘了同步修改并对齐推理端。' },
      { key: 'tie_word_embeddings', val: 'false (8B+) / true (小尺寸)', meaning: '是否让输入词嵌入 embed_tokens 与输出头 lm_head 共享权重矩阵。小模型共享可省 15万×H 约 3~6 亿参数。' },
      { key: 'vocab_size', val: '151,936', meaning: '词表矩阵行数（注意：实际 BPE+特殊 token 约 151,669，凑整到 151,936 即 128 的倍数以对齐 Tensor Core / Cube Core 阵型！）。' },
    ],
  },
  {
    name: 'generation_config.json',
    sizeHint: '~240 B',
    kind: 'json',
    summary: '推理采样默认超参。vLLM / Transformers 调用 generate() 若未显式传参，会读这里。',
    snippet: `{
  "bos_token_id": 151643,
  "eos_token_id": [151645, 151643],
  "pad_token_id": 151643,
  "do_sample": true,
  "temperature": 0.6,
  "top_p": 0.95,
  "top_k": 20,
  "transformers_version": "4.51.0"
}`,
    fields: [
      { key: 'eos_token_id', val: '[151645, 151643]', meaning: '极其关键！数组里同时包含 <|im_end|>(151645) 与 <|endoftext|>(151643)，确保对话轮次终止和文档结束都能停下来。' },
      { key: 'temperature / top_p / top_k', val: '0.6 / 0.95 / 20', meaning: 'Qwen3 Thinking 模式官方推荐采样参数；若强行用 Greedy (temperature=0) 容易在长思考中陷入死循环复读！' },
    ],
  },
  {
    name: 'tokenizer_config.json',
    sizeHint: '~9.7 KB',
    kind: 'json',
    summary: '分词器行为开关 + added_tokens_decoder 特殊控制符表 + 决定整个对话生死存亡的 chat_template Jinja 源码！',
    snippet: `{
  "tokenizer_class": "Qwen2Tokenizer",
  "clean_up_tokenization_spaces": false,
  "eos_token": "<|im_end|>",
  "pad_token": "<|endoftext|>",
  "added_tokens_decoder": {
    "151643": {"content": "<|endoftext|>", "special": true},
    "151644": {"content": "<|im_start|>",  "special": true},
    "151645": {"content": "<|im_end|>",    "special": true},
    "151652": {"content": "<|vision_start|>","special": true},
    "151653": {"content": "<|vision_end|>",  "special": true},
    "151655": {"content": "<|image_pad|>",   "special": true},
    "151657": {"content": "<tool_call>",    "special": false},
    "151658": {"content": "</tool_call>",   "special": false},
    "151665": {"content": "<tool_response>","special": false},
    "151666": {"content": "</tool_response>","special": false},
    "151667": {"content": "<think>",        "special": false},
    "151668": {"content": "</think>",       "special": false}
  },
  "chat_template": "{%- if tools %}..."
}`,
    fields: [
      { key: 'special: true vs false', val: '151644/45(true) vs 151657/67(false)', meaning: '极易忽略的细节！<|im_start|>/<|im_end|> 是 special=true，decode(skip_special_tokens=True) 会去掉它们；而 <tool_call>、<think> 是 special=false，所以跳过特殊 token 解码时它们依然保留在字符串里，才能被 vLLM hermes/qwen3 parser 用正则或标签解析器识别！' },
      { key: 'chat_template', val: 'Jinja2 模板', meaning: '定义了 system/tools 注入、多轮工具调用、Qwen3 Rolling Checkpoint 历史思考裁剪以及 enable_thinking=False 空 <think> 预填。' },
    ],
  },
  {
    name: 'tokenizer.json / vocab.json / merges.txt',
    sizeHint: '~11 MB / 2.7 MB / 1.6 MB',
    kind: 'text',
    summary: 'Byte-level BPE 词表与合并规则。tokenizer.json 给 Rust tokenizers (Fast) 用，vocab.json + merges.txt 给 Python SlowTokenizer 兼容用。',
    snippet: `// vocab.json (token string -> id):
{ "!": 0, "\\"": 1, ..., "Ġthe": 279, ..., "车": 100342 }

// merges.txt (按优先级依次执行的 BPE 合并规则):
#version: 0.2
Ġ t
h e
i n
...`,
    fields: [
      { key: 'tokenizer.json', val: 'Rust 引擎单文件', meaning: '包含 Normalizer、ByteLevel PreTokenizer、BPE Model、AddedTokens 与 PostProcessor，C++/Rust 多线程分词比纯 Python 快 10 倍以上。' },
      { key: 'vocab.json + merges.txt', val: '传统双文件', meaning: '当设置 use_fast=False 或部分自定义工具读取词表时使用；SFT 扩词表后务必同时保存完整 tokenizer。' },
    ],
  },
  {
    name: 'model.safetensors.index.json & shards',
    sizeHint: '索引 ~30 KB + 分片 ~15 GB',
    kind: 'weights',
    summary: '安全零拷贝权重分片映射表（替代存在任意代码执行风险的 pickle .bin）。',
    snippet: `{
  "metadata": {
    "total_size": 16381329408
  },
  "weight_map": {
    "model.embed_tokens.weight": "model-00001-of-00005.safetensors",
    "model.layers.0.self_attn.q_proj.weight": "model-00001-of-00005.safetensors",
    "model.layers.0.self_attn.q_norm.weight": "model-00001-of-00005.safetensors",
    ...
    "lm_head.weight": "model-00005-of-00005.safetensors"
  }
}`,
    fields: [
      { key: 'q_norm / k_norm (Qwen3 特色)', val: 'Head-wise RMSNorm', meaning: '注意看 Qwen3 的 weight_map：多出了 q_norm.weight 与 k_norm.weight（对 Q/K 按 head_dim 做 QK-Norm 稳定深层/RL 训练！）。' },
      { key: 'safetensors 格式优势', val: 'mmap 零拷贝 + 防 RCE', meaning: '文件头直接写 Tensor Shape/Dtype/Offset，支持内存映射快速加载，防止 PyTorch pickle 反序列化木马。' },
    ],
  },
  {
    name: 'preprocessor_config.json (Qwen2.5-VL 多模态)',
    sizeHint: '~520 B',
    kind: 'json',
    summary: '多模态视觉前端配置文件，决定车载摄像头图像如何动态分辨率切 Patch，再映射到 <|image_pad|> 占位符数量。',
    snippet: `{
  "image_processor_type": "Qwen2VLImageProcessor",
  "processor_class": "Qwen2_5_VLProcessor",
  "min_pixels": 3136,
  "max_pixels": 12845056,
  "patch_size": 14,
  "temporal_patch_size": 2,
  "merge_size": 2,
  "do_resize": true,
  "do_rescale": true,
  "do_normalize": true,
  "image_mean": [0.48145466, 0.4578275, 0.40821073],
  "image_std": [0.26862954, 0.26130258, 0.27577711]
}`,
    fields: [
      { key: 'patch_size=14, merge_size=2', val: '28×28 像素 = 1 视觉 Token', meaning: 'ViT 先以 14×14 切 patch，再通过 2×2 PatchMerger 合并，因此每 28×28=784 像素变成 1 个 <|image_pad|> Token！一张 1080p 环视图若不限制 max_pixels 会产生数千个视觉 Token！' },
      { key: 'min_pixels / max_pixels', val: '如 256*28*28 ~ 1024*28*28', meaning: '车端低延时场景务必调小 max_pixels（如 512*28*28 或 768*28*28），直接决定 Prefill TTFT 延时与 ViT 显存峰值！' },
    ],
  },
]

export function QwenFolderExplorer() {
  const [selected, setSelected] = useState(FILES[0].name)
  const file = FILES.find((f) => f.name === selected) ?? FILES[0]

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1220]">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <FolderOpen className="h-4 w-4 text-amber-500" />
          <span>Qwen/Qwen3-8B &amp; Qwen2.5-VL 模型文件夹逐文件透视</span>
        </div>
        <span className="font-mono text-xs text-slate-500">点击左侧文件查看逐字段解析</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* File Tree */}
        <div className="border-b border-slate-200 bg-slate-50/50 p-3 lg:col-span-4 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="space-y-1">
            {FILES.map((f) => {
              const Icon =
                f.kind === 'json'
                  ? FileJson
                  : f.kind === 'weights'
                    ? Layers
                    : FileText
              const active = f.name === selected
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setSelected(f.name)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition cursor-pointer',
                    active
                      ? 'bg-sky-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
                      : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/80',
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate font-mono font-medium">{f.name}</span>
                  </div>
                  <span className="ml-2 shrink-0 font-mono text-[10px] opacity-75">
                    {f.sizeHint}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* File Inspector */}
        <div className="p-4 lg:col-span-8 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/70 bg-sky-50/70 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-500/25 dark:bg-sky-950/30 dark:text-sky-100">
            <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <div>{file.summary}</div>
          </div>

          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#060911] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
            <code>{file.snippet}</code>
          </pre>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              关键字段逐条拆解
            </div>
            {file.fields.map((field) => (
              <div
                key={field.key}
                className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono font-bold text-sky-700 dark:text-sky-300">
                    {field.key}
                  </code>
                  <span className="rounded bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {field.val}
                  </span>
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                  {field.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
