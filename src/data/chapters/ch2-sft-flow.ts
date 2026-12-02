import type { Chapter } from './types'

export const ch2SftFlow: Chapter = {
  id: 'ch2',
  number: 2,
  slug: 'sft-flow',
  title: 'SFT 端到端全流程：从原始语料到微调上线',
  shortTitle: 'SFT 全流程',
  englishTitle: 'SFT End-to-End Pipeline',
  subtitle: '完整拆解数据清洗、Chat Template、Loss Masking、Packing、学习率调度、LoRA 与评测避坑。',
  estimatedMinutes: 30,
  tags: ['Loss Masking', 'Sequence Packing', 'LoRA', 'Cosine/WSD', 'Tool Calling 数据'],
  keyTakeaways: [
    'SFT 质量 70% 决定于数据分布、去重与 Chat Template 的绝对一致性。',
    'Loss Masking 必须只保留 Assistant 回复体与结尾 <|im_end|>，严禁对 User 或 <tool_response> 回传梯度。',
    'Sequence Packing 必须重置 position_ids 并传递 cu_seqlens 块对角掩码，防止跨样本注意力泄漏。',
    'Eval 不能只看验证集 Loss：Tool-Calling 必须同时跑端到端可执行准确率（Schema + 参数 + 拒识）。',
  ],
  sections: [
    {
      id: 'ch2-data-template',
      title: '2.1 数据收集格式化与 Chat Template 应用',
      level: '入门',
      summary: '将原始日志转化为标准 messages 结构，并用 tokenizer.apply_chat_template 零误差拼接。',
      blocks: [
        {
          type: 'fable',
          title: '师傅手把手临摹，与“划重点的荧光笔”',
          subtitle: '理解 SFT 数据、Template 与 Loss Masking',
          story: [
            '学徒开始跟着老师傅学车机控车。老师傅拿出一本对话记录本：上面既有**车主说的话（User）**，也有**车机系统返回的传感器状态（Tool Response）**，还有**老师傅自己做出的决策和回复（Assistant）**。',
            '如果学徒把整页纸不加区分地全背下来，他就会学到“模仿车主瞎提问”或者“假装自己是系统直接伪造传感器返回”。',
            '于是老师傅拿出一支绿色荧光笔：**只在“我作为助手说的话和敲的结束符”下面画绿线**；车主的话和系统返回值全用灰色纸条盖住（只读不背、只当上下文条件）！这就是 **Loss Masking**。',
          ],
          takeaway:
            '非 Assistant 区域置为 `label = -100`（不产生梯度），只充当 Attention 的前缀条件；Assistant 的内容与终止符 `<|im_end|>` 保留真实 `token_id`，教模型“在该说话时怎么说、说完就闭嘴”。',
        },
        {
          type: 'prose',
          paragraphs: [
            '一条合格的多模态 / Tool-Calling SFT 样本在落盘（JSONL / Parquet）时，推荐使用结构化的 **OpenAI Messages + Tools** 规范，而不是把 `<|im_start|>` 硬编码拼死在数据集文本里——这样可以随时无缝切换 Qwen2.5、Qwen3 或不同系统提示词：',
          ],
        },
        {
          type: 'code',
          title: '车端座舱多轮 Tool-Calling 标准 SFT 样本（JSON 结构）',
          language: 'json',
          code: `{
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "set_climate_control",
        "description": "调节指定温区空调温度与风量",
        "parameters": {
          "type": "object",
          "properties": {
            "zone": {"type": "string", "enum": ["driver", "passenger", "rear", "all"]},
            "temperature_c": {"type": "number"}
          },
          "required": ["zone", "temperature_c"]
        }
      }
    }
  ],
  "messages": [
    {"role": "system", "content": "你是车载智能座舱助手，请结合图像与语音指令调用工具。"},
    {"role": "user", "content": "<image>主驾太热了，调低两度"},
    {
      "role": "assistant",
      "reasoning_content": "主驾当前温度未明，先看工具或直接按相对/默认参数；若需读取状态可先查询或直接下发22度...",
      "content": "",
      "tool_calls": [
        {"type": "function", "function": {"name": "set_climate_control", "arguments": {"zone": "driver", "temperature_c": 22}}}
      ]
    },
    {"role": "tool", "content": "{\\"ok\\": true, \\"temperature_c\\": 22}"},
    {"role": "assistant", "content": "已为您将主驾空调调至 22 度。"}
  ]
}`,
          caption: '注意推理与评估脚本务必调用同一个 tokenizer.apply_chat_template(messages, tools=tools)，避免多一个空格或少一个换行导致训练/推理分布分裂！',
        },
      ],
    },
    {
      id: 'ch2-mask-packing',
      title: '2.2 Tokenization、Loss Masking 与 Sequence Packing',
      level: '进阶',
      summary: '深入到 token_id 与 labels 数组内部：如何写对掩码，以及 Packing 如何让吞吐暴涨 3 倍。',
      blocks: [
        {
          type: 'interactive',
          id: 'loss-masking',
          title: 'SFT Loss Masking 与 Sequence Packing 动画演示',
          description: '切换“单轮 Tool Call”、“多轮 + Tool Response”与“Packing 防串台”三种模式观察每一个 Token 的标签变化。',
        },
        {
          type: 'prose',
          paragraphs: [
            '在构造 SFT 张量时，最经典且最容易出 Bug 的环节是 **Assistant-only Loss Masking**。特别提醒两个高频工程细节：',
            '1）**`add_special_tokens=False`**：因为 `apply_chat_template(..., tokenize=False)` 已经把 `<|im_start|>`、`<|im_end|>` 放进字符串里，调用 `tokenizer(text, add_special_tokens=False)` 才不会重复插入额外 BOS。',
            '2）**多轮对话与 `<tool_response>`**：在 Qwen 模板中，工具结果被包在 `<|im_start|>user\n<tool_response>...</tool_response><|im_end|>` 里，这整段都必须被 mask 成 `-100`，而每轮 Assistant 结尾的 `<|im_end|>` 必须保留为有效标签！',
            '3）**Padding vs Sequence Packing**：车端工具样本往往长短差异极大（短语音控车 200 tokens，长多轮带图 4,000 tokens）。如果按 batch 最长补齐 `[PAD]`，大量算力空转在无效填充上。采用 **Sequence Packing** 把多条样本拼进单条固定长度（如 `max_seq_len=4096`），配合 FlashAttention 的 `flash_attn_varlen_func`（传入 `cu_seqlens`）并重置每条子样本的 `position_ids` 从 `0` 开始，可让有效 Token 吞吐率从 ~30% 飙升至 >95%！',
          ],
        },
        {
          type: 'code',
          title: '验证 Loss Masking 是否正确的核心调试片段',
          language: 'python',
          code: `# 在正式开跑多机训练前，务必打印第 0 条样本被监督的 Token 解码结果！
supervised_ids = [tid for tid, lbl in zip(input_ids, labels) if lbl != -100]
print("=== 真正回传梯度的 Token ===")
print(tokenizer.decode(supervised_ids, skip_special_tokens=False))
# 期望看到：纯 assistant 内容（含 <think>、<tool_call>）以及结尾 <|im_end|>
# 绝不应该看到任何 system prompt、user 问题或 <tool_response>！`,
        },
      ],
    },
    {
      id: 'ch2-hparams-lora',
      title: '2.3 学习率调度、Epochs、LoRA vs 全参微调',
      level: '进阶',
      summary: '超参数调优经验法则：什么时候用 LoRA，什么时候必须全参？LR 与 Epoch 怎么定？',
      blocks: [
        {
          type: 'table',
          title: '全参微调 (Full SFT) vs LoRA vs QLoRA 工程权衡',
          headers: ['方案', '可训练参数占比', '7B/8B 显存需求 (近似)', '核心优势', '局限与建议'],
          rows: [
            ['Full SFT (BF16)', '100%', '单卡需 >112GB（需 8 卡 ZeRO-2/3）', '能力上限最高，适合大批量多领域融合与注入全新推理模式', '小数据/大 LR 易出现灾难性遗忘或通用指令退化'],
            ['LoRA (r=16~64)', '0.5% ~ 3%', '单张 24G~48G 即可训 7B', '显存极省；基座权重冻结天然抗遗忘；可多业务适配器热切换', '注入全套 Q/K/V/O + Gate/Up/Down 线性层效果最接近全参；只改 q/v 不够'],
            ['QLoRA (NF4 + LoRA)', '0.5% ~ 3%', '单张 16G~24G 可跑 7B~14B', '极致省显存，适合个人探索原型', '反量化吞吐略慢，且昇腾 CANN 对 bitsandbytes NF4 原生适配不如 CUDA 成熟，生产多卡直接跑 BF16 LoRA/Full 更稳'],
          ],
        },
        {
          type: 'bullets',
          title: '超参数经验甜点区（以 Qwen2.5 / Qwen3 7B~32B 为参考）',
          items: [
            {
              label: 'Learning Rate（最敏感超参）',
              detail:
                'Full SFT 常见 `5e-6 ~ 2e-5`（32B+ 往往低至 `3e-6 ~ 1e-5`）；LoRA 因低秩矩阵梯度尺度不同，通常需放大 **5~10 倍**（`5e-5 ~ 2e-4`）。',
            },
            {
              label: 'LR Schedule（Warmup + Cosine / WSD）',
              detail:
                '前 `3%~5%` 步数线性 Warmup 保护刚初始化的 LoRA 或过渡期 AdamW 动量，随后余弦退火降至峰值 LR 的 `0.05x~0.1x`；若持续做阶段式增量数据，**WSD (Warmup-Stable-Decay)** 允许随时接续再退火，不必重头算步数。',
            },
            {
              label: 'Epochs（千万别训太久！）',
              detail:
                '通用高质量 SFT 通常 **1~3 epochs** 即达拐点。超过 3~4 epochs 后往往 Val Loss 上升或开始死背训练句式、通用对话变僵硬。若要看领域知识记忆，宁可清洗扩容样本多样性而非盲目加 epoch。',
            },
          ],
        },
      ],
    },
    {
      id: 'ch2-eval-pitfalls',
      title: '2.4 评测体系与工程高频踩坑清单',
      level: '深入',
      summary: '为什么 Val Loss 降了但线上工具调用率反而崩了？逐条排查 SFT 隐形杀手。',
      blocks: [
        {
          type: 'callout',
          tone: 'warning',
          title: 'SFT 五大高频隐形坑（上线前必查）',
          body: [
            '1. **EOS 错配（不停止）**：`tokenizer_config.json` 中 `eos_token` 是 `<|im_end|>` (151645)，但某些框架默认拿 `<|endoftext|>` (151643) 当句子结尾拼接，导致模型训完一直吐字直到 `max_tokens`。',
            '2. **Packing 忘记重置 `position_ids` 或误用普通 2D Causal Mask**：两条样本拼在一起却没有块对角隔离，后一条样本直接偷看了前一条的无关答案，验证集 Loss 极低但实测胡言乱语。',
            '3. **数据配比失衡导致工具调用“过度触发”**：训练集里 95% 都是必调工具样本，导致闲聊“今天天气真好”模型也强行调天气工具。**负样本/无需调工具样本（No-Tool Turn）+ 通用指令混合回放**通常建议占 15%~30%。',
            '4. **训练与推理 Tool Schema 序列化不一致**：训练时 `json.dumps(..., ensure_ascii=False)` 带空格，vLLM 推理模板输出紧凑 JSON 或字段顺序相反，对脆弱边界样本准确率会掉 3~5 个点。',
            '5. **只看 Loss 不看下游指标**：交叉熵 Loss 对所有词一视同仁，但一个 JSON key 错一个字母或数值错 1 度，在 Loss 上只差 `0.001`，在车端执行上是 **0 分与 100 分的天壤之别**！',
          ],
        },
        {
          type: 'callout',
          tone: 'ascend',
          title: '昇腾 NPU / ModelArts 做 SFT Packing 提示',
          body: [
            '在昇腾 `MindSpeed` / `LLaMA-Factory` + `torch_npu` 环境下开启 Sequence Packing 时，需确认 `npu_fusion_attention`（Ascend 融合 FlashAttention 算子）所接收的 `actual_seq_qlen / actual_seq_kvlen`（类似 CUDA 的 `cu_seqlens`）累计长度数组类型与设备（常见要求 CPU list 或 int64/int32 视 CANN 版本而定），建议先跑通小规模多轮过拟合 sanity check 验证不同子样本间梯度零互扰。',
          ],
        },
      ],
    },
  ],
}
