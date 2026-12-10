import type { Chapter } from './types'

export const ch9Inference: Chapter = {
  id: 'ch9',
  number: 9,
  slug: 'inference',
  title: '大模型推理全细节：Prefill/Decode、PagedAttention、投机采样与 Tool 解析',
  shortTitle: '推理引擎全细节',
  englishTitle: 'Inference Engine: KV Cache, PagedAttention & Parsing',
  subtitle: '不仅关乎线上延迟 (TTFT / TPOT)，更直接决定 RL Rollout 阶段的吞吐天花板。',
  estimatedMinutes: 35,
  tags: ['Prefill vs Decode', 'KV Cache', 'Sampling', 'Continuous Batching', 'PagedAttention', 'Speculative Decoding', '量化', 'xgrammar'],
  keyTakeaways: [
    'Prefill 是计算密集（决定首字延迟 TTFT）；Decode 是访存密集（决定吐字速度 TPOT）。',
    'KV Cache 显存 = 2 · L · n_kv · d_head · S · B · bytes，GQA 与 FP8 KV 量化是压缩核心手段。',
    'Continuous Batching（迭代级调度）+ PagedAttention（显存分页与 Prefix Sharing）是 vLLM 高吞吐的双引擎。',
    'Speculative Decoding 在数学上严格保持输出分布无损，在 JSON / 工具调用高确定性格式中加速尤为显著。',
  ],
  sections: [
    {
      id: 'ch9-prefill-decode-kv',
      title: '9.1 Prefill vs Decode 与 KV Cache 精确显存账本',
      level: '入门',
      summary: '为什么首字延迟 TTFT 看算力，后面每个字的速度 TPOT 却完全卡死在 HBM 带宽上？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '把一次完整的 LLM 生成切开来看，它实际经历了两个物理性质截然相反的阶段：',
            '• **Prefill（预填充阶段）**：一次性把用户的全部输入（如 1500 Token 的 System + Tools + 图像 + 语音文本）并行做矩阵乘法，算完第一遍 Attention 并把每一层的 $K$、$V$ 矩阵存进 HBM，同时吐出第 1 个回答 Token。因为并行度等于序列长 $S$，Tensor Core / Ascend Cube 吃得很饱，属于 **Compute-Bound（算力密集型）**，直接决定 **TTFT（Time To First Token）**。',
            '• **Decode（自回归解码阶段）**：从第 2 个 Token 开始，每次只有 $1$ 个新 Token 进来，却必须把模型全部权重和前面攒下的整个 KV Cache 从 HBM 读进片上算一遍矩阵-向量乘（GEMV）！算术强度极低，彻底受限于显存带宽（**Memory-Bandwidth Bound**），决定 **TPOT（Time Per Output Token）**。',
          ],
        },
        {
          type: 'math',
          title: 'KV Cache 显存占用精确公式',
          formula:
            '\\text{KV Cache Bytes} = 2 \\times n_{\\text{layers}} \\times n_{\\text{kv\\_heads}} \\times d_{\\text{head}} \\times S \\times B \\times \\text{bytes\\_per\\_elem}',
          explanation:
            '系数 2 代表 Key 与 Value 两份张量；采用 GQA 时使用 num_key_value_heads（如 Qwen3-8B 为 8）而非 num_attention_heads（32）。若开 FP8 KV Cache，bytes_per_elem 从 2 降到 1。',
        },
        {
          type: 'interactive',
          id: 'kv-cache',
          title: 'Prefill vs Decode 与 KV Cache 逐拍增长动图',
          description: '逐步查看 Prefill 填充与 Decode 每一步如何读取全部历史 K/V 并追加新列。',
        },
      ],
    },
    {
      id: 'ch9-sampling-stop',
      title: '9.2 采样策略、Greedy vs Beam Search 与 Stop Tokens',
      level: '进阶',
      summary: 'Temperature、Top-k、Top-p、Min-p、重复惩罚，以及为什么思考模型严禁 Greedy 解码？',
      blocks: [
        {
          type: 'bullets',
          title: '解码采样流水线（Logits → 概率 → 截断 → 采样）',
          items: [
            {
              label: 'Temperature ($T$)',
              detail:
                '将原始 Logits 缩放为 $z_i / T$ 再做 Softmax。$T < 1$ 让分布更尖锐确定（适合结构化工具参数），$T > 1$ 拉平分布增加创造力与探索多样性（RL Rollout 常用 $T=0.7\\sim 1.0$）。',
            },
            {
              label: 'Top-k & Top-p (Nucleus Sampling) & Min-p',
              detail:
                '`Top-k` 硬截断只保留概率前 $k$ 个词；`Top-p` 累加概率至阈值 $p$（如 `0.95`）动态决定候选集大小；`Min-p` 过滤掉低于最高概率 Token 一定比例（如 `0.05 × p_max`）的长尾噪音，防止高温时胡言乱语。',
            },
            {
              label: 'Repetition / Presence Penalty',
              detail:
                '对已经在历史上下文中出现过的 Token 扣除 Logit 惩罚，打破长思考或 JSON 生成中的无限复读循环。注意在代码/JSON 里 `repetition_penalty` 设太高可能会压制合法重复字段名（如连续两次出现 `"zone"`）。',
            },
            {
              label: 'Greedy vs Beam Search（为何 Qwen3 不推荐）',
              detail:
                'Greedy 每步只选 `argmax`，Beam Search 维护 $k$ 条最高累计对数概率路径（曾常用于翻译，但内存成倍增长且偏向保守平庸）。Qwen3 官方明确提醒 Thinking 模式禁用 `temperature=0` Greedy，因为思考链一旦在局部陷入高概率重复循环，缺少随机扰动极难跳出！',
            },
            {
              label: 'Stop Tokens vs Stop Strings',
              detail:
                '必须传入 `stop_token_ids = [151645, 151643]`（`<|im_end|>` 与 `<|endoftext|>`）；若做 ReAct 工具拦截，常额外配置 `stop=["</tool_call>"]` 在工具调用闭合瞬间立刻暂停推理、执行车端函数，再把 `<tool_response>` 续接到上下文里继续推理！',
            },
          ],
        },
      ],
    },
    {
      id: 'ch9-batching-paged-spec-quant',
      title: '9.3 吞吐加速器：Continuous Batching、PagedAttention、投机采样与量化',
      level: '深入',
      summary: '现代推理引擎（vLLM / SGLang / vLLM-Ascend）如何榨干每一字节 HBM 与每一次前向算力？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '**Continuous Batching（迭代级连续批处理）**：传统 Static Batching 必须等同一个 Batch 里最慢那条长样本吐完最后一个字，才能统一释放整批显存接新请求，短请求白白陪跑。Continuous Batching 在**每一个 Decode Step 边界**做调度：谁遇到 `<|im_end|>` 立刻踢出队列释放 KV 页，新来的请求立刻插队填补空位（或利用 Chunked Prefill 把大 Prefill 拆片混跑以免卡顿正在吐字的流式用户）。',
            '**PagedAttention（vLLM 核心创新）**：过去系统必须为每条请求按 `max_model_len` 预先连续分配一块巨大 KV Cache，导致 60%~80% 的预留碎片浪费。PagedAttention 借用操作系统**虚拟内存分页**思想，把 KV Cache 切分成固定大小 Block（如每页 16 Tokens），通过 **Block Table** 映射到离散的物理显存页，更支持 **Automatic Prefix Caching (APC)**——所有并发请求共享同一段车端 System + Tools 定义的物理 KV 页！',
          ],
        },
        {
          type: 'interactive',
          id: 'paged-attention',
          title: 'PagedAttention 逻辑映射与物理前缀共享动图',
          description: '观察 Req A 与 Req B 如何零拷贝共享 System/Tools 前缀页，并在回答分叉时按需分配离散物理页。',
        },
        {
          type: 'interactive',
          id: 'speculative-decoding',
          title: '投机采样 (Speculative Decoding) 起草-并行验证动图',
          description: '查看 Draft 小模型如何一次草拟 γ 步、Target 大模型单步并行验货并实现严格分布无损加速。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '工程延伸：无需独立小模型的轻量草稿头（EAGLE-1/2/3）',
          body: [
            '在标准双模型投机采样之外，vLLM / SGLang 工程里最常用的轻量化路线是 **EAGLE 系列**（[arXiv:2401.15077](https://arxiv.org/abs/2401.15077)、[arXiv:2406.16858](https://arxiv.org/abs/2406.16858)、[arXiv:2503.01840](https://arxiv.org/abs/2503.01840)）：仅在目标大模型顶部挂一个单层 Transformer 草稿头，在特征层融合前一步语义与下一步 Token 嵌入做树状起草，并将验证后的隐状态或特征通过线性投影复用到下一步（EAGLE-3 采用多步 Training-Time Test 与高频词表映射 `d2t` 进一步压缩草稿头开销），无需单独维护第二个异构 Draft 模型显存与词表对齐。',
            '另一条从预训练阶段就内建草稿能力的路线是 **MTP（Multi-Token Prediction，多 Token 预测）**，详见第 13 章 [多 Token 预测（MTP）](/chapter/mtp)。',
          ],
        },
        {
          type: 'table',
          title: '推理量化方案对比（面向边缘车端与云端部署）',
          headers: ['量化方案', '权重 / 激活位宽', '核心思想', '典型加速/省显存效果与适用场景'],
          rows: [
            ['AWQ', 'W4A16 (INT4 权重)', '识别 1% 显著权重通道做缩放保护，校准需求小，反量化算子融合度高', '显存降 ~3.5x，低并发 Decode 吞吐大幅上升，边缘/单卡跑大模型首选'],
            ['GPTQ', 'W4A16 (INT4 权重)', '基于二阶 Hessian 逐列量化并补偿误差', '同样大幅省显存，精度略依赖校准集与 group_size (如 128)'],
            ['SmoothQuant / W8A8', 'W8A8 (INT8 权重+激活)', '将激活中的离群大值平滑迁移给权重，开启 TensorCore/Cube INT8 GEMM', '高并发 Prefill 算力密集型场景吞吐提升显著；昇腾 W8A8 支持度高'],
            ['FP8 (E4M3)', 'W8A8 / FP8 KV Cache', '动态 per-tensor/block 缩放的 8 位浮点格式，几乎免校准', 'H100/H20 等原生 FP8 算力硬件下近乎无损提速；需确认硬件与 CANN 版本是否原生支持'],
          ],
        },
      ],
    },
    {
      id: 'ch9-tool-parsing',
      title: '9.4 推理端 Tool-Calling 解析、流式输出与约束解码',
      level: '深入',
      summary: '从原始 Token 流中安全剥离 <think> 与 <tool_call>，并用状态机/CFG 语法彻底封杀 JSON 解析失败。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '即便经过 SFT 与 GRPO 训练，模型在线上高并发采样时仍面临两大工程挑战：**如何边流式输出边正确解析出思考内容与工具调用**，以及**如何保证 100% 不输出非法 JSON**。',
            '1）**多段标签状态机解析（Qwen3 / Hermes Parser）**：回忆第 8 章看到的现象——`<think>`、`</think>`、`<tool_call>`、`</tool_call>` 的 `special` 均为 `false`。推理服务端（如 `vLLM --enable-auto-tool-choice --tool-call-parser hermes --reasoning-parser qwen3`）会在增量文本流里维护一个轻状态机：处于 `<think>...</think>` 内的字符转发到 `reasoning_content` 流字段；一旦捕获 `<tool_call>`，暂缓向用户播报 TTS 语音，待 `</tool_call>` 闭合后执行 `json.loads()` 抽出 `name` 与 `arguments` 触发车端执行；只有闭合标签之外的正文才送给语音合成流式播报！',
            '2）**结构化约束解码 (Constrained Decoding：xgrammar / Outlines)**：把 Tool JSON Schema 编译成有限状态机或上下文无关文法掩码。在 Decode 采样每一步，直接把违背当前 JSON 语法的 Token Logits 设为 `-∞`，做到语法层 0 失误！注意：**若使用 Qwen3 Thinking 模式，约束掩码只能在 `</think>` 出现之后再激活**，否则会误杀模型自由思考过程。',
          ],
        },
        {
          type: 'code',
          title: 'vLLM / vLLM-Ascend 启动 Qwen3 工具+思考服务关键参数示例',
          language: 'bash',
          code: `vllm serve Qwen/Qwen3-8B \\
  --enable-auto-tool-choice \\
  --tool-call-parser hermes \\
  --reasoning-parser qwen3 \\
  --enable-prefix-caching \\
  --max-model-len 16384`,
          caption: '实际线上参数名（如 qwen3_xml vs hermes 随 vLLM / vLLM-Ascend 版本略有演进，请以部署版本 `--help` 或发行说明为准）。',
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: '延伸阅读：当约束解码遇上“判断先于行动”',
          body: [
            '如我们在第 10 章 [Jev System One 判断模型](/chapter/jev-system-one#ch10-principles-comparison) 中进一步讨论的：`xgrammar` / Outlines 等约束解码能保证输出 **100% 语法合法的 JSON**，却**不能自动校准 Token 概率**，也无法在动作执行前代替系统判断“当前语音意图是否模糊或带有间接注入风险”。高风险座舱工具链往往先由轻量 System One 门控输出校准置信度，再决定是否放行生成或工具执行。',
          ],
        },
      ],
    },
  ],
}
