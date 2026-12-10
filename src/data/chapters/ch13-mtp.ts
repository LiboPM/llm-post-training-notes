import type { Chapter } from './types'

export const ch13Mtp: Chapter = {
  id: 'ch13',
  number: 13,
  slug: 'mtp',
  title: '多 Token 预测（MTP）：从训练提前规划到推理内置草稿',
  shortTitle: 'MTP 多 Token 预测',
  englishTitle: 'Multi-Token Prediction: Training Signal & Built-in Speculative Drafting',
  subtitle:
    '训练时让模型多看几步学会提前规划，推理时顺手化身内置草稿头实现无损加速，并用 Qwen4-35B-A3B 实例看清 MTP 权重的工程边界。',
  estimatedMinutes: 35,
  tags: [
    'MTP',
    'Multi-Token Prediction',
    'Meta 2024',
    'DeepSeek-V3',
    '投机解码',
    'vLLM / SGLang',
    'Qwen4-35B-A3B',
  ],
  keyTakeaways: [
    '普通语言模型每步只预测下一个 Token（NTP）；MTP 在训练时额外要求模型预测 t+2、t+3 等更远位置，带来更密的梯度信号并迫使主干表征学会“提前规划”。',
    'Meta 2024 采用“共享主干 + n 个并行输出头”，通过逐头顺序前向/反向把峰值显存压回 O(V+d)；DeepSeek-V3 改用“顺序式 MTP 模块”，每层拼接上一深度隐状态与下一 Token 嵌入，保持完整因果链。',
    '训练结束后 MTP 模块可以完全丢弃，主模型照常工作且零推理开销；也可以留在推理阶段充当“内置草稿模型”做投机解码。',
    '因为每个草稿 Token 都必须经由主模型一次并行前向验货，标准投机解码严格保持输出分布无损；期望单轮产出为 (1 - α^(γ+1)) / (1 - α)，加速比高度依赖接受率 α 与草稿开销 c。',
    '如 Qwen4-35B-A3B 在 2026-12-07 的更新所示，只替换独立的 mtp.* 权重而不动主干，只在开启投机解码时影响生成速度，不会改变正常输出质量。',
  ],
  sections: [
    {
      id: 'ch13-intuition',
      title: '13.1 从“只看一步”到“多看几步”：什么是 MTP？',
      level: '入门',
      summary: '用下棋与打字类比建立直觉：为什么让语言模型在训练时多猜后面几个词，既能让它更聪明，又能让它说得更快？',
      blocks: [
        {
          type: 'fable',
          title: '下棋只看一步的学徒，与被逼着多看三步的学徒',
          subtitle: 'MTP（Multi-Token Prediction）的核心直觉',
          story: [
            '棋院里有两个学徒每天打谱练棋。第一位学徒（普通 Next-Token Prediction，简称 NTP）每摆出一个局面，老师只问他一个问题：“下一手应该落哪儿？”答对加分，答错扣分。时间久了，他很擅长局部定式，但遇到需要提前布阵的长远构思时，常常走一步看一步。',
            '第二位学徒（Multi-Token Prediction，简称 MTP）每摆出一个局面，老师不仅问他“下一手落哪儿”，还要求他顺手写下自己心里预判的“再下一手、再再下一手”。为了把后面几手也猜准，他在思考当前这一步时，脑子里的局面理解（内部表征）就必须自带长远规划，而不是只盯着眼前一个落点。',
            '到了正式比赛（推理阶段）时，第二位学徒有两种上场方式：第一，把练功时专门写“后手预判”的草稿本扔掉，照常一手一手下，但棋力本身已经更扎实；第二，把草稿本带进赛场，先一口气把心里最有把握的连续几手写在草稿纸上，再让自己的主脑一次性复盘验收，只要全对就一口气落好几子，出招速度翻倍，却一分棋力都不打折。',
          ],
          takeaway:
            '映射到工程本质：NTP 在每个位置 $t$ 只监督 $x_{t+1}$；MTP 在训练时额外监督 $x_{t+2}, x_{t+3}, \\dots$，既给主干网络提供更密的训练信号、倒逼表征提前规划，又让训练出来的辅助预测层在推理时天然充当“内置草稿模型”。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '新名词小卡片（本节用到）',
          body: [
            '• **NTP（Next-Token Prediction，下一词预测）**：传统自回归大模型（GPT / Llama / Qwen）的标准训练任务，给定前文 $x_{1:t}$，每步只预测紧接着的 1 个词 $x_{t+1}$。',
            '• **MTP（Multi-Token Prediction，多词预测）**：在每个位置 $t$，除了预测 $x_{t+1}$，还同时或顺序预测更远的 $x_{t+2}, \\dots, x_{t+1+D}$。',
            '• **预测深度 $D$（或头数 $n$）**：额外往后多看几步。比如 Meta 2024 常用总头数 $n=4$（一次预测未来 4 个词），DeepSeek-V3 取额外深度 $D=1$（主模型预测 $t+1$，MTP 模块预测 $t+2$）。',
            '• **投机解码（Speculative Decoding）与草稿模型（Draft Model）**：推理时先用很便宜的小模型或内置草稿头连猜 $\\gamma$ 个词，再让大模型一次性并行检查，接受最长正确前缀，从而加速生成。',
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '举个最直观的中文例子。假设模型已经读到上文 `今天天气不错，我们去公园`：在普通 NTP 训练里，这一步只拿 `散` 这一个字算交叉熵损失；而在 MTP 训练里，模型在同一位置还要试着预测后面的 `步`、`吧`。',
            '这意味着每一条训练语料都被“榨”出了更多信息：以前一个词位置只有 1 份监督梯度，现在多了 $D$ 份指向更远未来的梯度。更妙的是，这些额外长出来的“预测触手”在推理时既可以干脆拆掉不占一分显存，也可以留下来帮主模型打草稿提速。',
          ],
        },
        {
          type: 'table',
          title: '普通 NTP 与 MTP 的直观对比',
          headers: ['对比维度', '普通 NTP（Next-Token Prediction）', 'MTP（Multi-Token Prediction）'],
          rows: [
            ['训练时每步预测目标', '只预测紧邻的 $x_{t+1}$', '预测 $x_{t+1}$ 以及更远的 $x_{t+2}, \\dots, x_{t+n}$'],
            ['单条语料的监督密度', '每个位置 1 份交叉熵梯度', '每个位置多份梯度，倒逼隐状态提前规划'],
            ['推理时能否丢弃额外结构', '无额外结构', '可以完全丢弃，主模型结构与推理开销不变'],
            ['推理时能否自带加速', '需要外挂独立草稿小模型或 EAGLE 头', 'MTP 模块可直接当内置草稿模型做投机解码'],
          ],
        },
      ],
    },
    {
      id: 'ch13-architectures',
      title: '13.2 两种代表架构：Meta 并行多头 vs DeepSeek-V3 顺序式 MTP',
      level: '进阶',
      summary: '拆解工业界最具影响力的两套 MTP 设计：Meta 2024 怎么用并行头省显存，DeepSeek-V3 又为什么改成保持因果链的顺序模块？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '“让模型多预测几个词”听起来简单，但真正落到百亿、千亿参数架构上，立刻会遇到两个工程难题：第一，词表 $V$ 往往有十万甚至二十多万，如果同时算出 $n$ 份大 Logits，显存会瞬间爆炸；第二，预测 $t+2$ 时如果压根不知道 $t+1$ 到底选了什么词，模型只能把所有可能混在一起猜，质量会明显下降。',
            '针对这两个问题，业界先后演化出两套标志性方案：Meta 在 2024 年发表的并行多头方案（Gloeckle et al., ICML 2024，[arXiv:2404.19737](https://arxiv.org/abs/2404.19737)），以及 DeepSeek 在 2024 年底随 DeepSeek-V3 技术报告开源的顺序式 MTP 模块（DeepSeek-AI，[arXiv:2412.19437](https://arxiv.org/abs/2412.19437)）。',
          ],
        },
        {
          type: 'step',
          id: 'ch13-arch-meta',
          index: 1,
          title: 'Meta 2024：共享主干 + n 个并行输出头',
          lead: '先看最直观的并行设计，以及它如何巧妙避开 n 倍词表显存爆炸。',
        },
        {
          type: 'prose',
          paragraphs: [
            'Gloeckle et al.（2024）的做法非常干净：整个模型由一个**共享 Transformer 主干** $f_s$、$n$ 个**彼此独立的输出头** $f_{h_1}, \\dots, f_{h_n}$（每个头通常是一个独立的 Transformer 层），以及一个**共享的词表投影矩阵（Unembedding）** $f_u$ 组成。',
            '主干先对历史上下文 $x_{t:1}$ 算出共享隐状态 $z_{t:1} = f_s(x_{t:1})$，然后 $n$ 个输出头**并行**读取同一份 $z_{t:1}$，各自预测 $x_{t+1}, x_{t+2}, \\dots, x_{t+n}$。',
          ],
        },
        {
          type: 'math',
          title: 'Meta 2024 并行 MTP 预测与损失公式',
          formula:
            'P_{\\theta}(x_{t+i} \\mid x_{t:1}) = \\mathrm{softmax}\\!\\left(f_u\\!\\left(f_{h_i}\\!\\left(f_s(x_{t:1})\\right)\\right)\\right), \\qquad L_n = -\\sum_{t} \\sum_{i=1}^{n} \\log P_{\\theta}(x_{t+i} \\mid x_{t:1})',
          explanation:
            '其中 $i = 1, \\dots, n$；$f_{h_1}$ 负责常规的下一词预测 $x_{t+1}$，其余 $n-1$ 个头并行预测更远的未来词。训练时先跑完共享主干 $f_s$，再对每个头 $f_{h_i}$ 依次做“前向算损失 → 反向传梯度回主干 → 立即释放该头 Logits 显存”，把峰值显存从 $O(nV + d)$ 压回 $O(V + d)$。',
        },
        {
          type: 'prose',
          paragraphs: [
            'Meta 2024 在论文中报告：这种设计几乎不增加训练耗时，且模型越大收益越明显，13B 代码模型在 HumanEval 上多解出 12% 的题目、在 MBPP 上多解出 17%；使用 4-token 预测训练的模型在推理时结合自投机解码最高可提速约 $3\\times$。',
            '但并行多头也有一个天然短板：第 2 个头在猜 $x_{t+2}$ 时，只看到了 $z_{t:1}$，**看不到 $x_{t+1}$ 的真实词嵌入**。当 $x_{t+1}$ 有多个合理分支时（比如同样接在“我喜欢”后面，可以接“打篮球”也可以接“吃苹果”），第 2 个头被迫同时给“篮球”和“苹果”分摊概率，失去了词与词之间的因果链。',
          ],
        },
        {
          type: 'step',
          id: 'ch13-arch-deepseek',
          index: 2,
          title: 'DeepSeek-V3：顺序式 MTP 模块，保持完整因果链',
          lead: '为了解决并行头“各猜各的”问题，DeepSeek-V3 把多步预测改成了串接的顺序模块。',
        },
        {
          type: 'prose',
          paragraphs: [
            'DeepSeek-V3 技术报告（[arXiv:2412.19437](https://arxiv.org/abs/2412.19437)）提出**顺序式（Sequential）MTP 模块**：不再让所有深度并行地只看主干隐状态，而是设 $D$ 个按深度串接的 MTP 模块，每个深度 $k \\in \\{1, \\dots, D\\}$ 专门预测再往后第 $k$ 步的 Token。',
            '关键设计在于**输入融合**与**参数共享**：所有 MTP 模块与主模型**共享同一份 Embedding 层 $\\mathrm{Emb}(\\cdot)$ 和输出头 $\\mathrm{OutHead}(\\cdot)$**；在第 $k$ 个深度上，对于位置 $i$，模块把**上一深度的隐状态** $\\mathbf{h}_i^{k-1}$（当 $k=1$ 时就是主模型最后一层输出的隐状态 $\\mathbf{h}_i^0$）和**下一个真实 Token 的词嵌入** $\\mathrm{Emb}(t_{i+k})$ 各自过一遍 RMSNorm，沿特征维拼接成 $2d$ 维向量，经线性投影矩阵 $M_k \\in \\mathbb{R}^{d \\times 2d}$ 压回 $d$ 维，再送入该深度专属的 1 个 Transformer Block（$\\mathrm{TRM}_k$），最后送进共享输出头预测 $t_{i+1+k}$。',
          ],
        },
        {
          type: 'math',
          title: 'DeepSeek-V3 顺序式 MTP 前向传播（深度 k = 1, ..., D）',
          formula:
            '\\mathbf{h}^{\\prime k}_i = M_k\\!\\left[\\mathrm{RMSNorm}(\\mathbf{h}_i^{k-1})\\,;\\;\\mathrm{RMSNorm}(\\mathrm{Emb}(t_{i+k}))\\right], \\qquad \\mathbf{h}^k_{1:T-k} = \\mathrm{TRM}_k(\\mathbf{h}^{\\prime k}_{1:T-k}), \\qquad P^k_{i+1+k} = \\mathrm{OutHead}(\\mathbf{h}^k_i)',
          explanation:
            '因为把 $t_{i+k}$ 的词嵌入拼了进来，深度 $k$ 在预测 $t_{i+1+k}$ 时明确知道前一步到底落在了哪个词上，从而在每一层预测深度都维持了完整的因果链（Causal Chain）。',
        },
        {
          type: 'math',
          title: 'DeepSeek-V3 训练总损失（主损失 + 加权 MTP 损失）',
          formula:
            '\\mathcal{L}_{\\text{MTP}}^k = -\\frac{1}{T}\\sum_{i=2+k}^{T+1} \\log P_i^k[t_i], \\qquad \\mathcal{L}_{\\text{MTP}} = \\frac{\\lambda}{D}\\sum_{k=1}^{D}\\mathcal{L}_{\\text{MTP}}^k, \\qquad \\mathcal{L}_{\\text{total}} = \\mathcal{L}_{\\text{main}} + \\mathcal{L}_{\\text{MTP}}',
          explanation:
            '在 DeepSeek-V3 的实际训练中，预测深度取 $D = 1$（即额外多预测 1 个 Token）；损失权重 $\\lambda$ 在前 10T Token 设为 $0.3$，在后 4.8T Token 降为 $0.1$，保证训练后期更聚焦主模型下一词精度。',
        },
        {
          type: 'table',
          title: 'Meta 2024 并行多头 vs DeepSeek-V3 顺序式 MTP 对比',
          headers: ['对比项', 'Meta 2024（Gloeckle et al.）', 'DeepSeek-V3（DeepSeek-AI）'],
          rows: [
            ['模块拓扑', '共享主干 + $n$ 个并行独立 Transformer 头', '共享主干 + $D$ 个顺序串接的 MTP 模块'],
            ['共享权重', '共享主干 $f_s$ 与词表输出矩阵 $f_u$', '共享主干 Embedding 与 Output Head'],
            ['是否保留因果链', '否：各头仅看 $z_{t:1}$，互不知道前面猜了什么', '是：拼接 $\\mathbf{h}_i^{k-1}$ 与 $\\mathrm{Emb}(t_{i+k})$，因果链完整'],
            ['典型预测深度', '论文主推 $n = 4$（主头 + 3 个额外头）', '生产配置 $D = 1$（推理时可递归多步起草）'],
            ['代表性损失权重', '各头等权相加 $L_n = \\sum_{i=1}^n L^{(i)}$', '$\\mathcal{L}_{\\text{main}} + \\frac{\\lambda}{D}\\sum \\mathcal{L}_{\\text{MTP}}^k$（$\\lambda: 0.3 \\to 0.1$）'],
          ],
        },
      ],
    },
    {
      id: 'ch13-training-benefits',
      title: '13.3 训练期收益：更密信号、提前规划与“用完即丢”',
      level: '进阶',
      summary: '为什么哪怕推理时把 MTP 层直接删掉，模型本身的语言与代码能力依然能获得实打实的提升？',
      blocks: [
        {
          type: 'bullets',
          title: 'MTP 在训练阶段带来的三大核心收益',
          items: [
            {
              label: '1. 更密的训练信号（提升样本效率）',
              detail:
                '在同样 Token 数量的语料上，MTP 在每个位置提供多份监督损失。当高质量预训练语料逐渐见顶、不得不进行多轮（multi-epoch）训练时，多步目标能有效缓解过拟合，从同一份文本里榨出更高密度的结构规律。',
            },
            {
              label: '2. 促使主干表征“提前规划”（Planning Ahead）',
              detail:
                '因为主干最后一层输出的隐状态 $\\mathbf{h}_i^0$ 同时喂给了主输出头和 MTP 模块，反向传播时两路梯度会汇聚回主干。如果 $\\mathbf{h}_i^0$ 只记住了紧邻词的局部搭配，MTP 损失就会偏高；为了压低联合损失，主干被迫在隐空间里预先编码更长远的结构与意图（例如写代码时提前想到函数签名与闭合括号）。',
            },
            {
              label: '3. 推理期完全可丢弃（Zero Inference Cost）',
              detail:
                '如果部署场景是高并发算力打满、或者推理框架暂不支持 MTP，训练完成后可以直接把 MTP 模块的权重从推理图里删掉，只留主模型照常做标准自回归解码。DeepSeek-V3 技术报告中的消融实验正是丢弃 MTP 模块后对比主模型分数，在 15.7B 和 228.7B 两个规模的 MoE 基线上均观察到多数评测集得分提升。',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '一句大白话理解“丢掉 MTP 也能变强”',
          body: [
            '就像备考时老师除了让你做选择题，还要求你写出后面两步的推导草稿。真正上考场时哪怕只交答题卡（丢掉 MTP 模块），你的主干大脑在平时训练时已经被逼着学会了长远规划，答题准确率依然比只背标准答案的同学更高。',
          ],
        },
      ],
    },
    {
      id: 'ch13-speculative-inference',
      title: '13.4 推理期变身内置草稿头：投机解码、加速比公式与引擎配置',
      level: '深入',
      summary: '保留 MTP 模块做投机解码为什么严格无损？接受率 α、草稿步数 γ 与加速比如何定量计算？vLLM / SGLang 怎么一键开启？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '回忆第 9 章 [Prefill vs Decode 与投机采样](/chapter/inference#ch9-batching-paged-spec-quant)：Decode 阶段每步只算 1 个新 Token，却要把整个模型的权重从显存搬进计算单元一遍，属于典型的**访存带宽瓶颈（Memory-Bandwidth Bound）**。因此，主模型一次前向同时算 1 个 Token 和同时算 4 个 Token，在低并发下耗时几乎差不多。',
            '传统投机解码需要额外训练并维护一个独立的“草稿小模型”（例如用 0.6B 小模型帮 32B 大模型打草稿），既多占一份独立词表和 KV Cache 管理，又容易因为分布偏差导致接受率低。而带 MTP 的大模型**天生自带一个跟主模型同源训练、共享词表、参数量仅占主干一小部分的内置草稿头**。',
            '推理一轮的完整流程只有三步：第一，MTP 模块基于主模型刚算出的隐状态，低成本串行起草 $\\gamma$ 个候选 Token（若模型只有 1 层 MTP，想起草 $\\gamma > 1$ 个词时可把同一层递归多跑几步）；第二，主模型把这 $\\gamma$ 个草稿拼到末尾，**仅用 1 次前向计算**并行给出所有 $\\gamma + 1$ 个位置的真实概率分布 $p(x)$；第三，从左到右逐个验货，保留最长连续匹配前缀，在第一个被拒绝的位置用主模型的修正分布立刻纠偏（如果全部通过，主模型还会白送第 $\\gamma + 1$ 个 Bonus Token）。',
            '因为每一个最终输出的 Token 要么通过了主模型的严格接受-拒绝检验，要么直接由主模型修正采样给出，**输出分布与直接跑主模型在数学上完全一致**（Leviathan et al., ICML 2023，[arXiv:2211.17192](https://arxiv.org/abs/2211.17192)）。在贪心解码（Greedy Decoding）下，不考虑不同 batch 尺寸导致的极细微浮点舍入差异，生成结果逐字完全一致。',
          ],
        },
        {
          type: 'math',
          title: '投机解码期望单轮产出与理论加速比（Leviathan et al., 2023）',
          formula:
            '\\mathbb{E}[\\#\\text{tokens}] = \\frac{1 - \\alpha^{\\gamma+1}}{1 - \\alpha} = 1 + \\alpha + \\alpha^2 + \\dots + \\alpha^{\\gamma} \\quad (\\alpha < 1), \\qquad \\text{Speedup} = \\frac{1 - \\alpha^{\\gamma+1}}{(1 - \\alpha)(\\gamma c + 1)}',
          explanation:
            '这里 $\\alpha \\in [0, 1]$ 是单步草稿的平均接受率（当 $\\alpha = 1$ 时期望产出为 $\\gamma + 1$），$\\gamma$ 是每轮起草的 Token 数，$c = T_{\\text{draft}} / T_{\\text{target}}$ 是跑 1 步草稿相对于跑 1 次主模型验货的时间比。公式说明两个关键规律：① 第 $k$ 个草稿能存活下来的概率按 $\\alpha^k$ 指数衰减，所以 $\\alpha$ 不够高时盲目增大 $\\gamma$ 会被分母 $\\gamma c + 1$ 拖慢；② 当线上并发（batch size）很高、主模型已经从访存瓶颈进入算力瓶颈时，并行验货不再“免费”，加速比会明显收缩甚至出现负收益。',
        },
        {
          type: 'interactive',
          id: 'mtp-speculative',
          title: 'MTP 内置草稿头：起草、并行验证与加速比模拟器',
          description: '拖动接受率 α、草稿步数 γ 与草稿相对开销 c，直观查看最长前缀接受、首次拒绝纠偏与理论加速比变化。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'DeepSeek-V3 官方报告数据（厂商自报）',
          body: [
            '根据 DeepSeek-V3 技术报告（[arXiv:2412.19437](https://arxiv.org/abs/2412.19437)）**厂商自报**的数据：将其训练得到的 $D = 1$ 顺序式 MTP 模块直接用于推理期投机解码时，在不同生成主题下**第二个预测 Token 的接受率达到 85%–90%**，整体解码吞吐量（TPS）提升约 **1.8×**。',
            '用上面的公式顺手验算一下：取 $\\gamma = 1$、$\\alpha = 0.88$，每轮期望产出 $1 + 0.88 = 1.88$ 个 Token；若单步 MTP 起草开销 $c \\approx 0.04$，则理论加速比 $1.88 / 1.04 \\approx 1.81\\times$，与报告给出的 1.8× 高度吻合。',
          ],
        },
        {
          type: 'code',
          title: 'vLLM 与 SGLang 开启 MTP 投机解码官方启动示例',
          language: 'bash',
          code: `# 1. vLLM 官方 MTP 启动方式（详见 docs.vllm.ai/en/stable/features/speculative_decoding/mtp/）
# num_speculative_tokens 建议从 1 起步；大于 1 时会递归复用单层 MTP，接受率可能下降
vllm serve <model-path-with-mtp> \\
  --speculative-config '{"method":"mtp","num_speculative_tokens":1}'

# 注：部分 Qwen 系列在 vLLM 中对应专用 method（例如 Qwen3.5-35B-A3B 模型卡给出的 qwen3_next_mtp）
# --speculative-config '{"method":"qwen3_next_mtp","num_speculative_tokens":2}'

# 2. SGLang 官方 NEXTN（内置 MTP）启动方式（详见 docs.sglang.io/docs/advanced_features/speculative_decoding）
# NEXTN 直接复用模型 checkpoint 内自带的 MTP 权重，无需额外指定 --speculative-draft-model-path
python3 -m sglang.launch_server \\
  --model <model-path-with-mtp> \\
  --speculative-algorithm NEXTN \\
  --speculative-num-steps 3 \\
  --speculative-eagle-topk 1 \\
  --speculative-num-draft-tokens 4`,
          caption:
            '具体 method 名称与默认参数随 vLLM / SGLang 版本及模型家族演进，生产部署前请以对应版本官方文档与模型卡示例为准；高并发算力打满场景建议关闭或实测对比。',
        },
      ],
    },
    {
      id: 'ch13-qwen-case-study',
      title: '13.5 真实工程案例：Qwen4-35B-A3B 的 MTP 层与 12-07 权重更新',
      level: '深入',
      summary: '结合 Hugging Face 上的 Qwen/Qwen4-35B-A3B 真实配置、分片索引与提交记录，看懂为什么“只更新 MTP 权重”不影响正常输出。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '学完原理后，我们直接看一个最新且极具代表性的开源工程实例：阿里通义在 Hugging Face 发布的 **[Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B)**（35B 总参数 / 3B 激活参数的 MoE 多模态模型，另含 20B n-gram 嵌入与 1 层 MTP，原生 1M 上下文）。',
            '直接查阅该仓库的 [`config.json`](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json)，可以在 `text_config` 中看到清晰的 MTP 配置字段：`mtp_num_hidden_layers: 1`、`mtp_use_dedicated_embeddings: false`（与主干共享词嵌入，不单独存一份大词表），以及 `mtp.layer_types: ["full_attention"]`（主干 40 层里每 4 层才插 1 层全注意力，而这 1 层 MTP 直接采用全注意力结构）。',
            '再翻看权重索引文件 [`model.safetensors.index.json`](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/model.safetensors.index.json)，整套模型共 33 个 safetensors 分片，其中所有以 `mtp.` 开头的张量一共恰好 **31 个**，全部集中在最后三个分片 **`model-00031-of-00033.safetensors` 至 `model-00033-of-00033.safetensors`** 中。',
            '重点来了：查看仓库提交历史 [`commits/main`](https://huggingface.co/Qwen/Qwen4-35B-A3B/commits/main)，在 **2026-12-07** 的提交 [`e45bb95`](https://huggingface.co/Qwen/Qwen4-35B-A3B/commit/e45bb95)（提交说明 `Update MTP weights (1207)`）中，Qwen 团队**只改动了分片 31、32、33 与 `README.md`**，并在模型卡顶部明确写下公告：“The Multi-Token Prediction (MTP) module has been updated to improve generation speed; the main model weights remain unchanged, so output quality should be unaffected.”（更新了 MTP 模块以提升生成速度，主模型权重保持不变，因此输出质量不受影响。）',
          ],
        },
        {
          type: 'table',
          title: 'Qwen/Qwen4-35B-A3B 的 31 个 mtp.* 张量结构拆解（核自 model.safetensors.index.json）',
          headers: ['子模块分组', '张量数', '代表张量名称', '所在分片与职责'],
          rows: [
            [
              '输入融合与前置归一化',
              '4',
              '`mtp.fc_embedding.weight`、`mtp.fc_hidden.weight`、`mtp.pre_fc_norm_embedding.weight`、`mtp.pre_fc_norm_hidden.weight`',
              '分片 32–33；分别对主干隐状态与下一词嵌入做 RMSNorm 并线性投影融合（均为 2048×2048）',
            ],
            [
              'Hyper-Connection 混合层',
              '11',
              '`mtp.hyper_connection_mixer.*`、`mtp.layers.0.attn_hyper_connection.*`、`mtp.layers.0.mlp_hyper_connection.*`',
              '分片 31–33；沿用 Qwen4 的超连接残差混合结构，连接注意力与 MoE 子层',
            ],
            [
              '全自注意力与稀疏索引器',
              '9',
              '`mtp.layers.0.self_attn.{q,k,v,o}_proj.weight`、`{q,k}_norm.weight`、`indexer.*`',
              '分片 32–33；构成该 MTP 层专属的 1 层完整自注意力',
            ],
            [
              '独立 MoE 专家与共享专家',
              '7',
              '`mtp.layers.0.mlp.experts.{gate_up_proj,down_proj}`、`gate.weight`、`shared_expert.*`',
              '分片 31、33；拥有独立的 256 路路由专家与共享专家，占据 MTP 参数绝大部分体积',
            ],
          ],
          note: '合计 4 + 11 + 9 + 7 = 31 个张量，全部位于 model-00031 至 00033-of-00033.safetensors。',
        },
        {
          type: 'prose',
          paragraphs: [
            '这个真实案例把 MTP 的工程解耦性展现得淋漓尽致：',
            '• **如果不开启投机解码**：推理引擎根本不会执行 `mtp.*` 权重，主干语言层和视觉编码器（`model.visual.*`）一个字节都没动，模型输出与更新前完全一致，甚至连这几个分片都不用重新下载。',
            '• **如果开启投机解码**：新的 `mtp.*` 层因为接受率 $\\alpha$ 更高，单轮平均能命中的前缀更长，所以生成速度（TPS）会变快；但每一轮仍由未改动的主模型并行验货，因此**只提速、不改答卷内容**。社区里 GGUF 维护者甚至为此写了专门的 `graft_mtp.py` 嫁接脚本，只下载几百 MB 的新 MTP 层替换进原有模型文件，不必重下几十 GB 主体权重。',
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '核实范围与未核实项说明（诚实边界）',
          body: [
            '• **已直接在 Hugging Face 核实的事实**：仓库名 `Qwen/Qwen4-35B-A3B`、`config.json` 中 `mtp_num_hidden_layers: 1` 与 `mtp_use_dedicated_embeddings: false`、`model.safetensors.index.json` 中恰好 31 个 `mtp.*` 张量且全部分布在分片 31–33、2026-12-07 提交 `e45bb95` 仅修改分片 31–33 与 `README.md`，以及官方 README 声明主模型权重未变。',
            '• **未独立实测或属估算的部分**：① 分片 31–33 中还混放了部分主干、`model.visual.*` 与 `lm_head.weight`（三片 BF16 总计约 9.75 GB），本站未下载多 GB 二进制文件逐字节校验非 MTP 张量哈希，主干不变系依据官方模型卡与提交记录；② 单独剥离出的 31 个 BF16 `mtp.*` 张量体积“约 1.7 GB”为按张量形状估算值（256 个专家 `gate_up_proj` + `down_proj` 约 8.05 亿参数即约 1.61 GB，加上注意力与投影层总计约 1.68 GB；而官方模型卡概览按取整口径写作“2B MTP”）；③ Qwen 官方在 12-07 更新公告中未公布更新前后的官方 TPS 对比数字。',
            '• **延伸阅读**：关于如何把 Qwen4-35B-A3B 作为主干迁移到全双工语音系统 Sophon-Realtime v2 中，见第 14 章 [Sophon-Realtime v2 复现：把主干换成 Qwen4](/chapter/sophon-qwen4)。',
          ],
        },
      ],
    },
    {
      id: 'ch13-summary-refs',
      title: '13.6 本章小结与参考文献',
      level: '入门',
      summary: '一图串起 MTP 在训练与推理两端的双面价值，并列出全部一手论文、引擎文档与模型仓库出处。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '把整章内容压缩成一句话：**MTP 在训练时给大模型装上“多看几步的教练”，倒逼主干表征学会提前规划；到了推理时，这个教练既可以功成身退零开销卸下，也可以顺手改行当“内置草稿员”，在主模型严格把关下实现无损加速。**',
            '从 Meta 2024 的并行多头，到 DeepSeek-V3 保持因果链的顺序式 MTP，再到 Qwen4-35B-A3B 把 MTP 做成可独立热更新的加速模块，多 Token 预测已经从论文里的辅助损失成长为现代大模型训推一体的标配组件。',
          ],
        },
        {
          type: 'bullets',
          title: '一手参考文献与官方文档（完整索引见 docs/ch13-mtp-sources.md）',
          items: [
            {
              label: 'Meta 2024（并行多头 MTP）',
              detail:
                'Fabian Gloeckle, Badr Youbi Idrissi, Baptiste Rozière, David Lopez-Paz, Gabriel Synnaeve. *Better & Faster Large Language Models via Multi-token Prediction* (ICML 2024). [arXiv:2404.19737](https://arxiv.org/abs/2404.19737)',
            },
            {
              label: 'DeepSeek-V3 技术报告（顺序式 MTP）',
              detail:
                'DeepSeek-AI. *DeepSeek-V3 Technical Report* (2024). Section 2.2 Multi-Token Prediction & Section 4.2.2 Ablation / Inference. [arXiv:2412.19437](https://arxiv.org/abs/2412.19437)',
            },
            {
              label: '投机解码理论奠基（期望产出与加速比公式）',
              detail:
                'Yaniv Leviathan, Matan Kalman, Yossi Matias. *Fast Inference from Transformers via Speculative Decoding* (ICML 2023). Eq. 1 & Theorem 3.8. [arXiv:2211.17192](https://arxiv.org/abs/2211.17192)',
            },
            {
              label: 'vLLM MTP 官方文档',
              detail:
                'vLLM Documentation: *MTP (Multi-Token Prediction)*. [docs.vllm.ai/en/stable/features/speculative_decoding/mtp/](https://docs.vllm.ai/en/stable/features/speculative_decoding/mtp/)',
            },
            {
              label: 'SGLang Speculative Decoding 官方文档',
              detail:
                'SGLang Documentation: *Speculative Decoding (NEXTN / MTP)*. [docs.sglang.io/docs/advanced_features/speculative_decoding](https://docs.sglang.io/docs/advanced_features/speculative_decoding)',
            },
            {
              label: 'Qwen4-35B-A3B 模型仓库与 12-07 提交',
              detail:
                'Hugging Face: [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B)、[config.json](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json)、[model.safetensors.index.json](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/model.safetensors.index.json)、[commit e45bb95](https://huggingface.co/Qwen/Qwen4-35B-A3B/commit/e45bb95)',
            },
          ],
        },
      ],
    },
  ],
}
