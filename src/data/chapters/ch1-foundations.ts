import type { Chapter } from './types'

export const ch1Foundations: Chapter = {
  id: 'ch1',
  number: 1,
  slug: 'foundations',
  title: '基础筑基：从 Token 到 Transformer 与后训练全景',
  shortTitle: '基础筑基',
  englishTitle: 'Foundations: Tokens, Attention & Pre vs Post-Training',
  subtitle: '理解语言模型究竟在算什么，以及为什么有了强大的基座模型之后还需要后训练。',
  estimatedMinutes: 25,
  tags: ['BPE', 'Embedding', 'Self-Attention', 'Next-Token Prediction', '后训练定位'],
  keyTakeaways: [
    'LLM 本质是一个自回归条件概率分布 P(x_t | x_<t)，逐个 Token 预测下文。',
    'BPE 通过统计字节对频次平衡词表大小与序列长度，特殊控制符决定对话边界。',
    'Causal Self-Attention 让每个位置只看过去不看未来，Q·K^T 决定“关注谁”，V 决定“拿走什么信息”。',
    '预训练注入世界知识与语言规律；后训练（SFT + RL）则负责对齐交互格式、工具调用约束与推理边界。',
  ],
  sections: [
    {
      id: 'ch1-llm-ntp',
      title: '1.1 什么是大语言模型与 Next-Token Prediction',
      level: '入门',
      summary: '剥开神秘外壳：LLM 只是一台根据上文预测下一个词概率分布的自回归机器。',
      blocks: [
        {
          type: 'fable',
          title: '博览群书的“文字接龙学徒”',
          subtitle: '理解预训练与自回归生成',
          story: [
            '想象有一位记忆力超群的学徒，每天被关在藏经阁里玩同一种游戏：**遮住古书每一页的最后一个字，让他猜前面这段话后面紧接着应该写什么**。',
            '读完几万亿字之后，只要你给他半句“天气太热，帮我把副驾空调调到……”，他大脑里立刻算出最合理的下一个词分布：“22度 (45%)”、“低一点 (30%)”、“开启制冷 (15%)”。',
            '但注意一个问题：这位学徒虽然知识渊博，却**不懂规矩**——你问他“空调调到几度”，他可能会接着你的话继续续写“，用户接着又问导航怎么走……”（续写小说而不是回答你！）。教会他“停止续写、按规矩办事、调用车端工具”，正是**后训练 (Post-Training)** 的使命。',
          ],
          takeaway:
            'Pretraining 教模型“世间万物怎么接话（知识与语言概率）”；SFT 教它“作为助手该怎么按格式回答”；RL 教它在多种合法回答中“选出能把任务真正做对的最优策略”。',
        },
        {
          type: 'prose',
          paragraphs: [
            '从数学上讲，一个自回归大语言模型（Autoregressive LLM）把一段离散文本切分为长度为 $T$ 的 Token 序列 $(x_1, x_2, \\dots, x_T)$，并通过链式法则把联合概率分解为逐位置条件概率的乘积：',
          ],
        },
        {
          type: 'math',
          title: '自回归语言建模联合概率分解',
          formula: 'P_\\theta(x_1, x_2, \\dots, x_T) = \\prod_{t=1}^{T} P_\\theta(x_t \\mid x_1, \\dots, x_{t-1})',
          explanation:
            '训练时所有位置的条件概率可以并行计算（利用下三角因果掩码）；推理时则必须一步一步串行采样出 x_t，再拼接回输入去算 x_{t+1}。',
        },
        {
          type: 'table',
          title: '预训练 (Pretraining) vs 后训练 (Post-Training) 核心对比',
          headers: ['对比维度', '预训练 (Pretraining)', '监督微调 (SFT)', '强化学习 / 对齐 (RL / GRPO)'],
          rows: [
            ['数据规模与形态', '数万亿 Token 无标注网页/代码/书籍文本', '数万~数百万条高质量对话与工具调用轨迹', '数万条 Prompt + 偏好对或可执行验证器 (RLVR)'],
            ['核心目标', '最大化全语料 Next-Token 似然，压缩世界知识', '仅在 Assistant 回复位置拟合，学会角色边界与结构化格式', '探索高回报轨迹，优化准确率、推理链与安全性'],
            ['Loss / 信号来源', '全序列无差别 Cross-Entropy', 'Masked Cross-Entropy（非助手 Token 屏蔽为 -100）', '标量奖励（RM 或规则 Verifier）驱动 Policy Gradient'],
            ['算力与显存特征', '大集群千卡长期吞吐，算力密集 (Compute-bound)', '中等卡规模几小时~数天，注意 Packing 与过拟合', '同时包含推理 Rollout（访存密集）与训练更新（算力密集）'],
          ],
        },
      ],
    },
    {
      id: 'ch1-bpe-embedding',
      title: '1.2 Tokenizer (BPE) 与词嵌入 Embedding',
      level: '入门',
      summary: '字符怎么变成向量？为什么不能按单个汉字或整句话建词表？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '神经网络只能做矩阵乘法，无法直接处理汉字或英文字符。**Tokenizer** 的工作就是建立双向字典：把文本映射到整数编号（Token ID），再由词嵌入矩阵 $W_E \\in \\mathbb{R}^{V \\times d_{\\text{model}}}$ 查表取出对应的 $d_{\\text{model}}$ 维连续向量。',
            '现代开源模型（如 Qwen2.5 / Qwen3 / Llama-3）普遍采用 **Byte-level BPE (字节级字节对编码)**：先把文本按 UTF-8 拆成 256 个基础字节（保证永远不会出现 `<unk>` 未知词），再根据语料频次反复把最常相邻出现的字节/子词对合并，最终凑成大小约 $V \\approx 151,936$（Qwen 系列）的词表。',
          ],
        },
        {
          type: 'bullets',
          title: '工程中必须警惕的 Tokenizer 细节',
          items: [
            {
              label: '数字与 JSON 符号切分',
              detail:
                'Qwen2.5/Qwen3 把常见一位数字 `0`~`9` 单独拆成单数字 Token（有利于算术推理），而 JSON 里的 `": "`、`"},\\n"` 往往会合并成高频片段。切分边界变化会直接影响微调时的格式收敛速度。',
            },
            {
              label: '特殊控制符 (Added / Special Tokens)',
              detail:
                '如 `<|im_start|>` (151644)、`<|im_end|>` (151645)、`<tool_call>` (151657)、`<think>` (151667) 必须在词表层面绑定为不可再分的原子 Token，绝不能被 BPE 拆成 `<` + `|` + `im`...。',
            },
            {
              label: '中英文压缩率差异',
              detail:
                '针对中文优化较好的词表（如 Qwen 约 15 万词表）平均约 1.5~2 个汉字对应 1 个 Token；而早期纯英文为主的模型可能需要 2~3 个字节 Token 表示 1 个汉字，直接导致相同上下文窗口能塞进的中文信息少一半。',
            },
          ],
        },
      ],
    },
    {
      id: 'ch1-transformer-attention',
      title: '1.3 Transformer、自注意力与位置编码 RoPE',
      level: '进阶',
      summary: '交互式观察 Attention 权重如何流动，理解 Q/K/V、Causal Mask、GQA 与 RoPE。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '拿到了每个 Token 的初始向量 $X \\in \\mathbb{R}^{S \\times d}$ 后，每一层 Transformer Decoder 由 **RMSNorm → Causal Self-Attention (带残差) → RMSNorm → SwiGLU FFN (带残差)** 组成。其中最核心的信息路由部件就是缩放点积注意力（Scaled Dot-Product Attention）：',
          ],
        },
        {
          type: 'math',
          title: '缩放点积注意力与因果掩码',
          formula:
            '\\mathrm{Attention}(Q, K, V) = \\mathrm{softmax}\\left( \\frac{Q K^\\top}{\\sqrt{d_k}} + M_{\\text{causal}} \\right) V',
          explanation:
            'Q = X W_Q, K = X W_K, V = X W_V；除以 √d_k 是为了防止维度大时点积方差过大导致 softmax 梯度饱和；M_causal 上三角为 -∞，确保位置 t 只能看见 ≤ t 的历史。',
        },
        {
          type: 'interactive',
          id: 'attention-flow',
          title: '自注意力权重流动与 BPE 合并动图',
          description: '点击下方 Query Token 或切换 BPE Tab，一步步看清注意力计算与分词合并。',
        },
        {
          type: 'prose',
          paragraphs: [
            '现代主流架构（Qwen2.5 / Qwen3）在标准 Transformer 之上做了四项关键工程演进：',
          ],
        },
        {
          type: 'bullets',
          items: [
            {
              label: 'Pre-Norm + RMSNorm',
              detail:
                '把归一化放在残差分支入口而非主干出口，且省去减均值操作只做均方根缩放：$\\mathrm{RMSNorm}(x) = \\frac{x}{\\sqrt{\\frac{1}{d}\\sum x_i^2 + \\epsilon}} \\odot \\gamma$，大幅减少归约访存并稳定深层梯度。',
            },
            {
              label: 'GQA (Grouped-Query Attention)',
              detail:
                '例如 Qwen3-8B 有 32 个 Query 头，但只有 8 组 Key/Value 头（4 个 Q 头共享 1 组 KV）。直接把推理阶段的 KV Cache 显存与访存带宽开销砍到原本的 1/4！',
            },
            {
              label: 'RoPE (旋转位置编码)',
              detail:
                '不再把位置向量直接加到 Embedding 上，而是把每对 $(q_{2i}, q_{2i+1})$ 和 $(k_{2i}, k_{2i+1})$ 按位置 $m\\theta_i$ 在二维平面旋转。于是内积 $q_m^\\top k_n$ 自然只依赖于相对距离 $m - n$，且支持通过增大 `rope_theta`（如 1,000,000）与 YaRN 外推长上下文。',
            },
            {
              label: 'SwiGLU 前馈网络',
              detail:
                '相比经典两层 ReLU FFN，SwiGLU 引入门控线性单元：$\\mathrm{FFN}(x) = (\\mathrm{SiLU}(x W_{\\text{gate}}) \\odot (x W_{\\text{up}})) W_{\\text{down}}$，通常 `intermediate_size` 设为 `hidden_size` 的约 2.7~3 倍。',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: '为什么车端多模态座舱离不开后训练？',
          body: [
            '即使基座模型在 Pretraining 阶段背下了全世界所有的 JSON 语法和汽车说明书，遇到实车语音指令“太闷了把天窗翘起一点”时：',
            '1）基座不知道你车机端定义的精确 Function Schema（`sunroof_control(mode="tilt")` 还是 `open_window`）；',
            '2）基座很容易在 `<tool_call>` 之后自己把 `<tool_response>` 也瞎编出来（自问自答）；',
            '3）遇到模糊指令时何时该反问确认、何时直接控车、何时拒绝危险驾驶操作，必须靠 **SFT（建立格式与基础策略） + RL/GRPO（端到端优化执行正确率与多步容错）** 来塑造。',
          ],
        },
      ],
    },
    {
      id: 'ch1-deep-dive',
      title: '1.4 深入视角：Softmax 交叉熵与词表计算的尺度直觉',
      level: '深入',
      summary: '从参数分布、LM Head 计算瓶颈与 Qwen3 QK-Norm 理解模型规模与训练稳定性。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '当最后一层的隐藏状态 $h_t \\in \\mathbb{R}^{d_{\\text{model}}}$ 产出后，需要乘以输出词表矩阵 $W_{\\text{lm\\_head}} \\in \\mathbb{R}^{V \\times d_{\\text{model}}}$ 得到所有 151,936 个候选词的 Logits，再做 Softmax 采样或算 Loss。',
            '注意两个极其实际的数值事实：第一，在长序列训练中，Logits 张量形状为 `[B, S, V]`，哪怕 `B=2, S=8192, V=151936`，单单这一步的 FP32 Logits 就会瞬间吃掉 **~10 GB HBM 显存**（因此现代框架会采用 Cut Cross-Entropy / Fused Chunked Cross-Entropy 分块计算避免物化完整 Logits）；第二，Qwen3 系列在 Attention 投影后、RoPE 之前引入了 **QK-Norm**（分别对每个 Head 内的 Q 和 K 做 RMSNorm），在工程上极大抑制了深层网络与 RL 探索期 Attention Logits 爆炸导致的 NaN 与梯度震荡。',
          ],
        },
      ],
    },
  ],
}
