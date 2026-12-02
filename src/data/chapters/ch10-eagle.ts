import type { Chapter } from './types'
import eagleStepCode from './code/eagle_step.py?raw'

export const ch10Eagle: Chapter = {
  id: 'ch10',
  number: 10,
  slug: 'eagle-speculative',
  title: 'EAGLE 投机采样与草稿头全解：从拒绝采样到 EAGLE-3 与 Qwen3 落地',
  shortTitle: 'EAGLE 投机采样',
  englishTitle: 'EAGLE Speculative Decoding: From Rejection Sampling to EAGLE-3',
  subtitle:
    '既要 3×~6× 吞吐加速，又要求输出分布与原模型一字不差——系统拆解无损拒绝采样、特征级自回归、动态树 Attention、TTT 训练与 Qwen3/vLLM/SGLang 实战。',
  estimatedMinutes: 40,
  tags: [
    'Speculative Decoding',
    'EAGLE-1 / 2 / 3',
    'Tree Attention',
    'Training-Time Test',
    'SpecForge',
    'vLLM / SGLang',
  ],
  keyTakeaways: [
    '标准投机采样通过 $\\min(1, p/q)$ 接受与 $\\mathrm{norm}(\\max(0, p-q))$ 残差重采样，从数学上保证随机采样 ($T>0$) 与贪心 ($T=0$) 下均严格分布无损。',
    'EAGLE-1 发现：目标模型次顶层特征 $f_t$ 比离散 Token 更规律；再拼入错位一步的 Token Embedding $e_{t+1}$，即可彻底消解采样分支随机性。',
    'EAGLE-2 无需重训，利用草稿置信度校准性做动态草稿树扩展、全局重排（Top-$m$ 连通子树）与 Tree Attention 一次并行验货。',
    'EAGLE-3 去掉特征回归损失、引入三层特征融合与 Training-Time Test（TTT）多步自展开，并用 $d2t$ 草稿词表压缩解决 Qwen3 15 万大词表瓶颈，在大 Batch 下仍保持正向加速。',
  ],
  sections: [
    {
      id: 'ch10-sd-fable-basics',
      title: '10.1 投机采样第一性原理：草稿-验证、无损拒绝采样与加速公式',
      level: '入门',
      summary:
        '为什么单卡 Decode 算力闲着却跑不快？快嘴助教如何替老主编先草拟半行字，并靠一套精妙抽检规则保证期刊质量一模一样？',
      blocks: [
        {
          type: 'fable',
          title: '寓言：老主编审书稿、快嘴助教与“绝不降质”的抽检台',
          subtitle: '读懂 Speculative Decoding + EAGLE 特征错位设计的底层直觉',
          story: [
            '杂志社有位德高望重的老主编（Target LLM）。他每写一个字，都要把整间图书馆的藏书（几十 GB 模型权重与 KV Cache）从仓库搬到书桌上翻一遍（HBM 访存瓶颈），因此每秒只能慢吞吞憋出几十个字；可他的眼力其实很惊人——书搬上桌之后，无论是看 1 个字还是顺带审完 5 个字，花费的时间几乎一样（Compute-Bound 并行验证）。',
            '于是主编雇了一位手脚麻利的助教（Draft Model）先往前草拟 $\\gamma$ 个字，再整段递给主编一次性批改。可普通助教（独立小模型 / 纯 Token 草稿）只能盯着白纸硬猜，遇到分岐（比如“我”后面到底接“一直”还是“是”）经常猜偏，主编看一眼就得打回重写，白忙一场。',
            '后来有位叫 EAGLE 的聪明助教想出了两招：第一，他不再瞎猜字面，而是直接偷瞄主编落笔前刚整理好的半成品草稿笔记（次顶层隐藏特征 $f_t$）；第二，每次主编真的敲定并写下一个字 $t_{t+1}$ 后，助教立刻把这个“刚落盘的字”（错位嵌入 $e_{t+1}$）和主编前一刻的笔记 $f_t$ 拼到一起，一下就把多条脑补分支坍缩成唯一方向！',
            '至于大家最担心的“助教是不是拉低了杂志文风？”，主编台前摆了一台无损验钞机：助教猜中了 $x$（概率 $q(x)$），若主编本意也很喜欢它（$p(x) \\ge q(x)$）就直接盖章通过；若助教过分自信（$q(x) > p(x)$），就按 $p(x)/q(x)$ 概率放行，一旦打回就严格按“主编想要但助教漏估的差值 $\\max(0, p-q)$”补抽一个字。这样整本杂志的用词分布，竟与老主编一个字一个字手写完全等价！',
          ],
          takeaway:
            '投机采样用“闲置的矩阵算力”换“更少次数的 HBM 权重搬运”；EAGLE 的绝招是偷看目标模型内部连续特征，再用错位一步的 Token 消解采样随机性。',
        },
        {
          type: 'prose',
          paragraphs: [
            '在[第 9 章 9.3 节](/chapter/inference#ch9-batching-paged-spec-quant)和面试题[「投机解码为什么能加速」](/interview#q-speculative)中，我们从推理引擎视角概览过投机采样。这一章我们把数学推导、EAGLE-1/2/3 架构演进、训练管线与生产参数彻底拆透。',
            '一次标准的 **Draft-then-Verify（草稿-验证）** 周期包含两步：（1）轻量的草稿模型 $M_q$ 连续自回归生成 $\\gamma$ 个候选 Token $\\tilde{x}_1, \\dots, \\tilde{x}_\\gamma$ 并记录每步分布 $q_1, \\dots, q_\\gamma$；（2）目标大模型 $M_p$ 将前缀与这 $\\gamma$ 个候选打包做 **1 次并行前向传播**，同时算出 $\\gamma+1$ 个位置的真实分布 $p_1, \\dots, p_{\\gamma+1}$。',
          ],
        },
        {
          type: 'math',
          title: 'Leviathan et al. (2022) 无损拒绝采样与总概率恒等式',
          formula:
            '\\text{Accept } \\tilde{x} \\text{ w.p. } \\min\\!\\left(1, \\frac{p(\\tilde{x})}{q(\\tilde{x})}\\right), \\qquad \\text{On reject, sample } x \\sim p_{\\text{res}}(x) = \\frac{\\max(0,\\, p(x) - q(x))}{\\sum_{x\'} \\max(0,\\, p(x\') - q(x\'))}',
          explanation:
            '记单步整体接受概率 $\\beta = \\sum_{x\'} \\min(p(x\'), q(x\')) = 1 - D_{LK}(p, q)$，则分母恰好等于 $1 - \\beta$。对任意词表 Token $x$ 分类讨论：(1) 若 $q(x) \\le p(x)$，它被直接接受的概率为 $q(x) \\cdot 1$，加上被拒后从残差补抽到的 $(1-\\beta)\\cdot \\frac{p(x)-q(x)}{1-\\beta}$，总概率精确等于 $p(x)$；(2) 若 $q(x) > p(x)$，残差为 $0$，直接接受概率为 $q(x)\\cdot \\frac{p(x)}{q(x)} = p(x)$。',
        },
        {
          type: 'math',
          title: '期望产出 Token 数、理论加速比与盈亏平衡条件（Theorem 3.8 / 3.9）',
          formula:
            '\\mathbb{E}[\\tau] = \\frac{1 - \\alpha^{\\gamma+1}}{1 - \\alpha}, \\qquad \\text{Speedup} = \\frac{1 - \\alpha^{\\gamma+1}}{(1 - \\alpha)(\\gamma c + 1)} \\quad (\\text{Gain iff } \\alpha > c)',
          explanation:
            '其中 $\\alpha = \\mathbb{E}[\\beta]$ 为期望每步接受率，$\\gamma$ 为单轮草稿步数，$c = T_{\\text{draft}} / T_{\\text{target}}$ 为草稿单步延迟与目标单步延迟之比（假定验证 $\\gamma$ 个并行 Token 与目标单步耗时接近）。当且仅当接受率 $\\alpha > c$ 时存在严格加速；注意总算术运算量（FLOPs）会上升为原来的 $\\frac{(1-\\alpha)(\\gamma \\hat{c} + \\gamma + 1)}{1 - \\alpha^{\\gamma+1}}$ 倍，本质是以冗余算力换取 HBM 访存次数锐减。',
        },
        {
          type: 'interactive',
          id: 'sd-rejection-sampling',
          title: '无损拒绝采样与残差重采样过程动图',
          description:
            '交互切换“直接接受”与“草稿过自信被拒”两种情况，直观验证 min(1, p/q) 与 norm(max(0, p-q)) 如何保证输出分布严格等于 p(x)。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '与第 9 章推理引擎的衔接',
          body: [
            '如果不了解 Prefill（算力密集）与 Decode（访存密集）的物理差异，请先回看 [第 9 章 9.1 KV Cache 显存账本](/chapter/inference#ch9-prefill-decode-kv) 与 [9.3 投机采样概览](/chapter/inference#ch9-batching-paged-spec-quant)。',
          ],
        },
      ],
    },
    {
      id: 'ch10-landscape-eagle1',
      title: '10.2 从 Medusa / Lookahead / Hydra 到 EAGLE-1：特征级 + 错位 Token 的破局',
      level: '进阶',
      summary:
        '为什么直接挂并行 MLP 头（Medusa）会撞上“独立性假设”天花板？EAGLE-1 用哪些极其克制的改动拿到 ICML 2024 高倍无损加速？',
      blocks: [
        {
          type: 'table',
          title: '主流免训练/轻量草稿投机解码路线横向对比（均以原始论文设定为准）',
          headers: ['方法（论文/年份）', '草稿输入来源', '草稿步间依赖', '需训练/额外参数', '随机采样 ($T>0$) 是否严格无损'],
          rows: [
            [
              'Speculative Sampling ([arXiv:2211.17192](https://arxiv.org/abs/2211.17192), 2022)',
              '独立小草稿模型 Token 自回归',
              '串行自回归',
              '需一套同词表小模型（如 68M/160M）',
              '是（经典拒绝采样）',
            ],
            [
              'Medusa ([arXiv:2401.10774](https://arxiv.org/abs/2401.10774), 2024.01)',
              '目标模型最后一层隐藏态 $h_t$',
              '多头各自独立并行预测 $t+2, t+3\\dots$',
              'Medusa-1 冻主干训多 MLP 头；Medusa-2 联合微调主干',
              '默认 Typical Acceptance 属有损近似（配拒绝采样可无损但树优势缩水）',
            ],
            [
              'Lookahead Decoding ([arXiv:2402.02057](https://arxiv.org/abs/2402.02057), 2024.02)',
              '历史 N-gram 缓存 + Jacobi 并行迭代',
              '无额外模型，靠窗口滑动迭代',
              '0 额外训练参数',
              '仅支持 Greedy 解码（$T=0$）',
            ],
            [
              'Hydra ([arXiv:2402.05109](https://arxiv.org/abs/2402.05109), 2024.02)',
              '目标隐藏态 + 前序草稿 Token 嵌入',
              '顺序条件依赖草稿头（打破 Medusa 独立假设）',
              '额外顺序草稿头 / 可选联合微调',
              '可用典型接受或拒绝采样',
            ],
            [
              'EAGLE-1 ([arXiv:2401.15077](https://arxiv.org/abs/2401.15077), ICML 2024)',
              '目标次顶层特征 $f_t$ + 错位嵌入 $e_{t+1}$',
              '单层 Transformer 自回归 + 树验证',
              '仅 1 个 Decoder 层 + FC（7B 模型约 0.24B 参数，目标主干完全冻结）',
              '是（论文在 $T=0$ 与 $T=1$ 均验证严格无损）',
            ],
          ],
          note: 'Hydra 原论文报告最高比 Medusa 快 1.31×、比自回归快 2.70×；Medusa 树宽大且并行头之间彼此看不见，同一分支高概率词组合容易互相冲突。',
        },
        {
          type: 'prose',
          paragraphs: [
            '**EAGLE-1（Extrapolation Algorithm for Greater Language-model Efficiency）** 由李宇航等人于 2024 年 1 月提出（ICML 2024）。作者在论文 Figure 3 与 Figure 4 中用一组非常干净的对照实验揭示了两点本质规律（以 Vicuna-7B、MT-bench、$T=0$ 为例）：',
            '1. **特征级自回归比 Token 级更有规律**：如果草稿模型只看离散 Token（1.5× 加速），小头从头推理能力有限；改用目标模型倒数第二层（即进入 `lm_head` 之前）的连续隐藏特征 $f_t$ 做自回归，即使只有一个 Decoder 层，加速比也能跳升至 1.9×。',
            '2. **错位 Token Embedding 消解“采样不确定性（Sampling Uncertainty）”**：单靠特征预测特征（`f_t -> f_{t+1}`）为什么卡在 1.9×？因为在句首词 `I` 之后，目标模型按概率可能采样出 `am` 也可能采样出 `always`。这两种采样结果对应的下一步特征 $f_{\\text{am}}$ 和 $f_{\\text{always}}$ 截然不同！草稿头不知道刚才随机抽中了哪个词，只能输出一团模糊平均值。EAGLE-1 把 **当前特征 $f_t$** 与 **已经采样确定的下一步 Token 嵌入 $e_{t+1}$** 拼接过一个线性投影 $\\mathrm{FC}(2d \\to d)$，再送入单层 Transformer Decoder 预测 $\\hat{f}_{t+1}$——随机分支立刻坍缩为确定路径，加速比直接跃升至 **2.8×**！',
          ],
        },
        {
          type: 'interactive',
          id: 'eagle-feature-vs-token',
          title: 'EAGLE-1 特征级自回归与错位 Token 消解采样随机性动图',
          description:
            '切换对比「仅 Token」「仅 Feature」「EAGLE-1 (f_t + e_{t+1})」三种构造，观察多峰模糊如何被 e_{t+1} 精准坍缩。',
        },
        {
          type: 'math',
          title: 'EAGLE-1 双重训练目标（回归 + 软分类蒸馏）',
          formula:
            '\\mathcal{L}_{\\text{EAGLE-1}} = \\underbrace{\\mathrm{SmoothL1}(f_{t+1},\\, \\hat{f}_{t+1})}_{\\mathcal{L}_{\\text{reg}}} + w_{\\text{cls}} \\underbrace{\\mathrm{CE}\\!\\left(\\mathrm{Softmax}(W_{\\text{head}} f_{t+1}),\\; \\mathrm{Softmax}(W_{\\text{head}} \\hat{f}_{t+1})\\right)}_{\\mathcal{L}_{\\text{cls}}}',
          explanation:
            '其中 $W_{\\text{head}}$ 与 Embedding 层完全复用冻结的目标大模型权重（不额外训分类头）；官方仓库 `v1/eagle/train/main.py` 默认取 $w_{\\text{cls}} = 0.1$，并在训练特征上加入均匀随机噪声（`std=0.2`）以缓解多步自回归时的误差累积。',
        },
        {
          type: 'bullets',
          title: 'EAGLE-1 关键工程细节与实测消融（论文 Table 3 / 5 / 6 / 7）',
          items: [
            {
              label: '极轻量参数量',
              detail:
                '因为复用了目标模型 `embed_tokens` 和 `lm_head`，EAGLE-1 仅需训练 1 层带 GQA/MHA 的 Decoder + `2d->d` FC：在 LLaMA2/Vicuna 7B/13B/33B/70B 上分别只有 **0.24B / 0.37B / 0.56B / 0.99B** 可训参数（Mixtral 8x7B 仅 0.28B）。',
            },
            {
              label: '静态草稿树带来的增益（Table 5）',
              detail:
                '从单链草稿升级为 SpecInfer 式静态 Tree Attention 并行校验后，Vicuna-7B 单轮平均接受长度 $\\tau$ 从 3.20 升至 3.94，LLaMA2-Chat 70B 从 3.12 升至 3.81。',
            },
            {
              label: '目标模型重生成数据（Table 6）',
              detail:
                '训练时不直接用原始 ShareGPT 回复，而是让目标模型对 ShareGPT Prompt 重新自采样生成回复（保留目标分布特性），LLaMA2-Chat 7B 加速比从 2.78×（$\\tau=3.62$）稳步提升至 2.88×（$\\tau=3.75$）。',
            },
            {
              label: 'MoE 模型的天然摩擦（Table 3）',
              detail:
                '在 Mixtral 8x7B 上 EAGLE-1 虽然仍有 $\\tau = 3.25$ 的高接受长度，但墙钟加速比降到 **1.50×**——原因是每步并行验证多条树分支时，原本每次只激活 2 个专家的路由层会同时被不同草稿 Token 触发，激活专家数飙升，削弱了验证阶段“几乎免费”的前提。',
            },
          ],
        },
      ],
    },
    {
      id: 'ch10-eagle2-tree',
      title: '10.3 EAGLE-2：上下文感知动态草稿树与 Tree Attention 并行验证',
      level: '进阶',
      summary:
        '不改一行训练权重，为什么把静态草稿树换成基于置信度动态扩展与重排的树结构，就能把平均加速比再拉高一截？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '在 EAGLE-1 和 Medusa 中，每次起草的树形状都是写死的（Static Draft Tree）。但 **EAGLE-2**（[arXiv:2406.16858](https://arxiv.org/abs/2406.16858), EMNLP 2024）敏锐地指出了静态树的浪费：**接受率高度依赖当前上下文，而非只取决于深度位置**！比如上文是 `"10 + 2 ="` 时，下一个字符几乎必是 `"1"`，根本没必要分叉去猜其他数字；而上文刚写到 `"10 + 2"` 时，后面可能是 `"="`、`","`、`"is"`，才值得多留分支。',
            '更关键的是，论文通过大量实测证明：**EAGLE-1 草稿模型本身就是很好的校准置信度估计器**——草稿预测概率低于 `0.05` 的节点真实接受率仅约 `0.04`，而置信度高于 `0.95` 的节点真实接受率高达 `~0.98`！于是 EAGLE-2 **零重训** 直接复用 EAGLE-1 权重，把建树拆成**两阶段动态算法**：',
          ],
        },
        {
          type: 'math',
          title: 'EAGLE-2 累计路径价值与两阶段动态建树规则',
          formula:
            'V_i = \\prod_{t_j \\in \\mathrm{Path}(\\mathrm{root},\\, t_i)} c_j \\approx \\prod_{t_j \\in \\mathrm{Path}(\\mathrm{root},\\, t_i)} p_j',
          explanation:
            '其中 $c_j$ 是节点 $t_j$ 的草稿概率。因为所有概率 $c_j \\in (0, 1]$，子节点的路径价值永远满足 $V_{\\text{child}} \\le V_{\\text{parent}}$。这保证全局重排（Reranking）选取 Top-$m$ 节点（同分取浅层）后，选出来的点集天然构成一棵**连通有根子树**，可以直接做 Tree Attention 验证而不出现断层孤立节点！',
        },
        {
          type: 'bullets',
          title: '动态扩展（Expansion）+ 全局重排（Reranking）+ 树形验证三步走',
          items: [
            {
              label: 'Phase 1 · 按层 Top-k 扩展',
              detail:
                '草稿自回归共展开若干层（论文典型配置深度 6），每一层只挑当前边界里累计价值 $V_i$ 最高的 **Top-$k$**（如 $k=10$）个节点并行跑一次带树掩码的草稿层前向，产出下一层候选。',
            },
            {
              label: 'Phase 2 · 全局 Top-m 重排剪枝',
              detail:
                '有些浅层落选节点虽然未继续扩展，但其 $V_i$ 仍可能高于某些第 5、6 层的细枝末节。于是在**所有层生成过的全部节点**里按 $V_i$ 排序，只挑出最终 **Top-$m$** 个节点（论文针对 7B/13B/70B 典型送检预算分别为 60 / 50 / 48 个节点）。',
            },
            {
              label: 'Phase 3 · 1D 展平 + Tree Attention 并行验货',
              detail:
                '把这 $m$ 个入选节点展平成一维序列，把每个节点的 RoPE `position_ids` 设为它在树里的实际深度，并构造一个 $m \\times m$ 祖先可见掩码（每个节点只能 attend 自己到根的路径及共享前缀，兄弟节点间填 $-\\infty$）。目标大模型只跑 **1 次 Forward** 就吐出全部 $m$ 个节点的精确 Logits，随后逐层按树结构做无损验证并沿最长被接受路径提交！',
            },
          ],
        },
        {
          type: 'interactive',
          id: 'eagle-tree-attention',
          title: 'EAGLE-2 动态草稿树扩展、全局重排与 Tree Attention 掩码动图',
          description:
            '点击树节点实时查看其在 1D 展平后的 Tree Attention 祖先掩码行，完整走一遍 Expansion → Rerank → Verify。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'EAGLE-2 实测表现（论文基准）',
          body: [
            '在完全沿用 EAGLE-1 权重的条件下，EAGLE-2 在 6 类任务上拿到 **3.05× ~ 4.26×** 加速（比 EAGLE-1 再快 20%~40%），其中 MT-bench Vicuna-13B 达 **4.26×**（$\\tau=4.83$），HumanEval 代码生成最高达 **5.00×**，且同时保持 $T=0$ 与 $T=1$ 的分布严格无损。',
          ],
        },
      ],
    },
    {
      id: 'ch10-eagle3-variants',
      title: '10.4 EAGLE-3 与 2025–2026 前沿演进：去掉特征损失、TTT 与多层融合',
      level: '深入',
      summary:
        '为什么 EAGLE-1/2 把训练数据放大 8 倍几乎不再涨点？EAGLE-3 用哪三板斧打破瓶颈？HASS、GRIFFIN、GTO、VSD 等后续研究又补齐了哪些拼图？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '**EAGLE-3**（[arXiv:2503.01840](https://arxiv.org/abs/2503.01840), NeurIPS 2025）直面了一个困扰投机采样训练的关键现象：把训练语料从 1× ShareGPT 扩到 8× 数据时，小草稿头按理说该持续变强，但 EAGLE-1/2 却几乎停滞不前。论文剖析出了两大根源：',
            '1. **特征回归损失锁死了容量**：强迫单层小头去拟合高维目标顶层隐藏状态 $f_{t+1}$（$\\mathcal{L}_{\\text{reg}}$），等于让小模型把有限容量全消耗在模仿目标特征的每个通道几何上，而不是去学怎么猜对下一个 Token 分布；\n2. **单用顶层隐藏态丢掉了前瞻线索**：目标模型最顶层 $f_t$ 已经高度特化为“预测 $t+1$”，对于连续预测 $t+2, t+3, \\dots$ 反而缺乏浅/中层的句法与长程语义细节。',
            '但作者发现，**如果只是简单删掉 $\\mathcal{L}_{\\text{reg}}$，第 2 步起草率（`1-α`, `2-α`）会瞬间崩塌**！因为不再约束草稿输出 $\\hat{a}_{t+1}$ 对齐目标特征 $f_{t+1}$，草稿头自己吐出来的向量 $a_{t+1}$ 根本不在目标特征分布里，导致第 2 步训练与推理完全脱节！',
          ],
        },
        {
          type: 'bullets',
          title: 'EAGLE-3 破局四大设计（结合 SafeAILab/EAGLE 与 SpecForge 源码拆解）',
          items: [
            {
              label: '1. 去掉特征损失，只监督软标签分布',
              detail:
                '彻底移除 $\\mathrm{SmoothL1}$ 特征回归，直接用草稿头输出经 `draft_lm_head` 对齐目标模型 Softmax 分布做交叉熵蒸馏，释放在大容量数据集上的拟合自由度。',
            },
            {
              label: '2. 多层特征融合（Multi-Layer Feature Fusion）',
              detail:
                '从冻结目标模型抓取低、中、高三层隐藏状态拼接为 $[h_{\\text{low}}; h_{\\text{mid}}; h_{\\text{high}}] \\in \\mathbb{R}^{3d}$（例如 SpecForge 预设 `qwen3-8b-eagle3.yaml` 提取第 `[1, 17, 32]` 层），过 `fc(3d -> d)` 得到融合表征 $g_t$。',
            },
            {
              label: '3. Training-Time Test（TTT 多步自展开训练）',
              detail:
                '在训练循环内部真实展开 $K$ 步（默认 `ttt_length=7`，步权重按 $0.8^j$ 衰减）。第 0 步吃融合特征 $g_t$；**第 $j \\ge 1$ 步把草稿自己上一步输出的自由向量 $a_{t+j}$ 与错位 $e_{t+j+1}$ 喂回自身**（`LlamaDecoderLayeremb` 将 `[LN(emb); LN(hidden)]` 拼为 $2d$ 后做 $2d \\to d$ QKV 投影），同时把每步的 KV 存进 `cache_hidden` 保证注意力对齐目标前缀与前序草稿步。',
            },
            {
              label: '4. 面向大词表的草稿词表压缩（`d2t` / `t2d`）',
              detail:
                'Qwen3 词表高达 151,936，如果单层草稿头也要做 `4096 -> 151936` 投影与 Softmax，光输出头就能吃掉近半算力与延迟！EAGLE-3 统计训练语料最常出现的 $N=32{,}000$ 个高频 Token 建小词表（`draft_vocab_size: 32000`），用布尔掩码 `t2d` 过滤目标分布并用偏移数组 `d2t`（`target_id = i + d2t[i]`）在验证时无损映射回原词表。',
            },
          ],
        },
        {
          type: 'interactive',
          id: 'eagle3-ttt-fusion',
          title: 'EAGLE-3 多层特征融合、去特征损失与 TTT 训练动图',
          description:
            '逐步查看低/中/高层融合、TTT 第 0~K 步如何把草稿自身隐藏态喂回下一步，以及与 EAGLE-1 的训练-推理脱节对比。',
        },
        {
          type: 'prose',
          paragraphs: [
            '论文对 **LLaMA-3.1-8B（MT-bench）** 的逐项消融清楚印证了每一块的贡献：EAGLE-2 基线为 **3.16×**（$\\tau=4.05$）→ 加入去特征损失与 TTT 提升到 **3.82×**（$\\tau=5.37$）→ 再叠加三层特征融合跃升至 **4.40×**（$\\tau=6.13$）；扩展至约 8× 数据规模（ShareGPT + UltraChat-200K，由目标模型重生成）后，在 HumanEval 上最高实现 **6.5×** 加速（$\\tau=7.5$，树深 8）。',
          ],
        },
        {
          type: 'table',
          title: '2024–2026 EAGLE 相关后续研究与工程变体速览（均已核对原始论文/官方源码）',
          headers: ['工作与链接', '核心痛点定位', '关键机制', '与 EAGLE-3 的异同 / 适用边界'],
          rows: [
            [
              'HASS ([arXiv:2408.15766](https://arxiv.org/abs/2408.15766))',
              'EAGLE-1 多步对齐失真 + 输出分布排名漂移',
              'Top-$K$ 概率蒸馏 + 3 步协调上下文对齐训练',
              '仍保留特征回归损失 $\\mathcal{L}_{\\text{fea}}$ 与顶层特征；EAGLE-3 则彻底去掉特征损失并融合多层',
            ],
            [
              'GRIFFIN ([arXiv:2502.11018](https://arxiv.org/abs/2502.11018))',
              '指出除特征偏差外还存在 **Token 对齐偏差**',
              'Token-Guided Fusion (TGF)、预测/回归双头 (TEH)、Top-$k$ 累计屏蔽掩码',
              '在 Qwen2-7B 与 Mixtral-8x7B 等模型验证，重点缓解多步自回归时输入 token 与草稿分布错位',
            ],
            [
              'GTO ([arXiv:2509.22134](https://arxiv.org/abs/2509.22134), 2026.02)',
              '训练按链式/局部误差优化，与线上“动态树解码”目标不对齐',
              '基于 PPO 风格的 Group Tree Optimization（Draft Tree Reward + 组优势）',
              '把树结构接受总长度直接纳入强化学习奖励，代表 RL-aligned drafting 方向',
            ],
            [
              'VSD ([arXiv:2602.05774](https://arxiv.org/abs/2602.05774), 2026.02)',
              '逐 token 条件蒸馏未直接最大化整条多步路径的边缘接受率',
              'Variational Speculative Decoding（把潜在草稿路径视作隐变量做 EM 优化）',
              '理论上直接对齐全序列接受期望，属较新的训练目标探索，工业框架普及尚需时间验证',
            ],
            [
              'SpecForge / FR-Spec / Block Verify',
              '大词表（Qwen3 151K）开销、随机采样块级接受率与在线数据同步',
              '高频词表压缩 (`d2t`/FR-Spec)、Block Verification 保留最长合法前缀、SGLang+Mooncake 在线蒸馏',
              '当前 SGLang / SpecForge 生态主力工程方案；注意 `SafeAILab/EAGLE` 仓库截至目前 EAGLE-4 仍为待办未发布',
            ],
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '版本边界与数据谨慎性说明（必读）',
          body: [
            '1. 论文里的 **3×~6.5×** 极限加速比大多是在 **Batch Size = 1、特定硬件（A100/H100/H200）及代码/数学类高确定性子集** 下测得的；开放式闲聊或知识问答任务的平均接受长度 $\\tau$ 会明显低于代码任务。',
            '2. 截至 2026 年底，HuggingFace 上的 Qwen3 EAGLE-3 权重（如 AngelSlim、Tengyunw、lmsys、nvidia、Zjcxy-SmartAI 等）主要来自开源社区与框架团队训练发布，并非 SafeAILab 官方统一发布；不同权重因训练语料配比、Chat Template 和 `d2t` 词表差异，跨领域接受率可能相差甚远。',
            '3. 同一权重在 vLLM 与 SGLang 间的吞吐差异，除了算法差异（Chain vs Dynamic Tree）外，还常受 Chat Template、KV/Prefix Cache 命中及采样配置影响（参考 `vllm#42508` 排查经验）。',
          ],
        },
      ],
    },
    {
      id: 'ch10-train-deploy-qwen',
      title: '10.5 端到端训练与部署实战：Qwen3 + SpecForge、vLLM/SGLang 参数与 Batch Size 瓶颈',
      level: '深入',
      summary:
        '给出可跑通验证的 EAGLE-1 / EAGLE-3 PyTorch 核心实现，拆解为 Qwen3-8B 训练 EAGLE-3 的完整管线、vLLM/SGLang 启动参数与并发缩放曲线。',
      blocks: [
        {
          type: 'code',
          title: '可运行验证代码：EAGLE-1 / EAGLE-3(TTT+d2t) 训练步 + Tree Mask + 无损拒绝采样',
          language: 'python',
          code: eagleStepCode,
          caption:
            '源码直接同步自 `src/data/chapters/code/eagle_step.py`，已通过 `scripts/verify_eagle_step.py` 在 PyTorch 极小张量上验证：冻结权重无梯度、EAGLE-1 与 EAGLE-3 TTT 损失稳定下降、Tree Mask 隔离兄弟分支、拒绝采样 TV 散度 < 0.015。',
        },
        {
          type: 'bullets',
          title: '从零为 Qwen3-8B 训练一个 EAGLE-3 草稿头（SpecForge / SafeAILab 官方实操路径）',
          items: [
            {
              label: 'Step 1 · 准备与目标模型重生成数据',
              detail:
                '典型配方为 **ShareGPT（~68K）+ UltraChat-200K（~464K）**；若服务推理/数学或中文场景，务必加入 **OpenThoughts-114k-math** 及目标域中文/工具调用对话（EAGLE 仓库明确提醒英文为主的预训权重在纯中文场景接受率会明显回落）。切记用**冻结的 Qwen3-8B 目标模型**配合标准 Chat Template（`bf16`，SafeAILab 特别警示 Qwen 系列用 `fp16` 易溢出）重生成回答作为蒸馏数据源，不要只用原始第三方文本。',
            },
            {
              label: 'Step 2 · 词表压缩映射与三层特征提取',
              detail:
                '按 `SpecForge` 预设 `qwen3-8b-eagle3.yaml`：`vocab_size: 151936`、`draft_vocab_size: 32000`、`target_layer_ids: [1, 17, 32]`（Qwen3-8B 共 36 层）、`hidden_size: 4096`、`num_attention_heads: 32`、`num_key_value_heads: 8`。构建训练集高频 32K Token 映射文件（包含 `d2t` 与 `t2d`）；离线模式先抽特征落盘，或用 SpecForge **Online Disaggregated 模式**（SGLang + Mooncake 在线吐隐藏态，省去 TB 级磁盘占用）。',
            },
            {
              label: 'Step 3 · 启动 TTT 训练与超参基准',
              detail:
                'SpecForge 命令：`specforge train --config examples/configs/online/disaggregated/external/qwen3-8b-eagle3.yaml`。常用超参：`ttt_length=7`、步衰减 `0.8^j`、AdamW `(0.9, 0.95)`、梯度裁剪 `0.5`、`lr` 典型为 `5e-5`（SafeAILab 论文）至 `1e-4`（SpecForge Qwen3 预设）、`attention_backend=flex_attention`。算力参考：EAGLE-1 在 68K 数据上约 4×A100 或 8×3090 训 1~2 天；EAGLE-3 8× 大规模数据通常建议 8×A100/H100 节点分布式运行。',
            },
            {
              label: 'Step 4 · 导出与词表映射一致性大坑',
              detail:
                '训练完毕用 `specforge export --converter sglang ...` 导出。如果二次微调已有 EAGLE-3 权重，切记沿用原 checkpoint 绑定的 `vocab_mapping_path`——误用 `--regenerate-vocab-mapping` 会打乱 `d2t` 下标导致草稿吐出乱码、接受率暴跌至 0！',
            },
          ],
        },
        {
          type: 'code',
          title: 'vLLM 与 SGLang 生产部署 EAGLE-3 关键命令与参数对照',
          language: 'bash',
          code: `# 1. vLLM V1 引擎部署 Qwen3-8B + EAGLE-3（Chain 验证常用 num_speculative_tokens=3）
vllm serve Qwen/Qwen3-8B \\
  --speculative-config '{"method":"eagle3","model":"<your-eagle3-ckpt>","num_speculative_tokens":3}' \\
  --max-model-len 16384

# 2. vLLM 并发自适应投机（Dynamic Speculative Decoding，高并发自动缩减草稿步数）
vllm serve Qwen/Qwen3-8B \\
  --speculative-config '{"method":"eagle3","model":"<your-eagle3-ckpt>","num_speculative_tokens_per_batch_size":[[8,3],[32,2],[64,1]]}'

# 3. SGLang 部署 EAGLE-3（链式无损拒绝采样模式：topk=1）
python3 -m sglang.launch_server --model-path Qwen/Qwen3-8B \\
  --speculative-algorithm EAGLE3 \\
  --speculative-draft-model-path <your-eagle3-ckpt> \\
  --speculative-num-steps 3 \\
  --speculative-eagle-topk 1 \\
  --speculative-num-draft-tokens 4 \\
  --speculative-use-rejection-sampling

# 4. SGLang 低并发极端延迟模式（开启 EAGLE-2 动态树：topk=4, 共 16 个树节点）
python3 -m sglang.launch_server --model-path Qwen/Qwen3-8B \\
  --speculative-algorithm EAGLE3 \\
  --speculative-draft-model-path <your-eagle3-ckpt> \\
  --speculative-num-steps 5 \\
  --speculative-eagle-topk 4 \\
  --speculative-num-draft-tokens 16`,
          caption:
            'SGLang 注意：`--speculative-token-map`（FR-Spec 词表映射）仅针对 EAGLE-2 生效，EAGLE-3 自带 checkpoint 内置 `d2t` 映射会自动忽略该参数；`--speculative-use-rejection-sampling` 目前要求 `topk=1` 链式模式。',
        },
        {
          type: 'callout',
          tone: 'ascend',
          title: '昇腾 Ascend NPU（910B / vLLM-Ascend）训练与推理约束',
          body: [
            '**训练侧**：SpecForge 已提供 Ascend 910B3 训练教程（将配置切换为 `training.attention_backend=sdpa` 并配合 `torch_npu` 环境）；务必检查实际 CANN 与 PyTorch NPU 算子版本对高维 Flex/SDPA 掩码的支持情况。',
            '**推理侧（vLLM-Ascend）**：支持 `--speculative-config \'{"method":"eagle3",...}\'`。需特别注意两大硬件/图捕获约束：(1) 融合注意力算子 `npu_fused_infer_attention_score` 限制每步送检长度 `num_speculative_tokens + 1 <= 16`；(2) 若启用 ACLGraph/CUDAGraph 静态图捕获，`cudagraph_capture_sizes` 必须设为 `K + 1` 的整数倍（如 `K=3` 时需为 4 的倍数），否则会回退到低效 Eager 执行。',
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '**为什么 Batch Size 一大，投机采样就变慢甚至反降？** 这是大厂推理面经必考的算术强度（Arithmetic Intensity）问题：',
            '在 `Batch Size = 1` 时，标准自回归 Decode 每次只算 1 个 Token 向量，却要把几十 GB 权重完整读一遍，GPU/NPU 的 Tensor Core 绝大部分周期都在等 HBM 搬运数据。此时让大模型并行验证 $m$ 个草稿节点，就像“卡车本来就空跑一趟，顺路多拉 15 箱货”，总耗时几乎和 1 个 Token 相同！',
            '但随着并发 Batch Size $B$ 增大，标准 Decode 的算术强度 $\\propto B$ 不断向右逼近硬件 Roofline 拐点（进入 **Compute-Bound 算力受限区**）。此时验证 $m$ 个草稿节点会把前向矩阵乘的 Token 维直接放大到 $B \\times m$，让已经吃满算力的矩阵单元硬生生多跑 $m$ 倍计算量！再加上草稿头自身前向次数（$K$ 步小模型也要跟着跑 $B$ 并发）和树状 KV Cache 拷贝开销，一旦并发超过临界点，加速比就会掉破 `1.0×`！',
          ],
        },
        {
          type: 'table',
          title: '实测 Batch Size 缩放曲线（摘自 EAGLE-3 论文 Table 3 & Table 5，LLaMA-3.1-8B / MT-bench）',
          headers: ['并发 Batch Size', 'SGLang v0.4.4 · H100（链长 3）EAGLE-1 vs EAGLE-3', 'vLLM · A100（链长 2）EAGLE-1 vs EAGLE-3', '工程调度启示'],
          rows: [
            ['bs = 1（极低延迟）', '158 → 244 (EAGLE-2) / **373 tok/s** (EAGLE-3)', '单并发均处于带宽受限区，可放心开 Tree 模式', '端侧、单路语音助手、Coding Agent 主战场'],
            ['bs = 8 ~ 16（中小并发）', 'EAGLE-1 开始滑落；EAGLE-3 仍维持明显正收益', '建议关闭多分支树改用 `topk=1` 短链', '减少多余候选验证，优先保吞吐'],
            ['bs = 24 ~ 32', 'H100 下 EAGLE-1 跌至 **0.93×**（已负优化）', 'A100 下 EAGLE-1 跌至 **0.93×**（正负拐点）', '传统 EAGLE-1 必须降步长或摘掉草稿头'],
            ['bs = 56 ~ 64（高并发吞吐）', 'EAGLE-3 在 bs=64 仍保持 **1.38×** 正向提速', 'bs=56 时 EAGLE-1 跌至 **0.71×**；EAGLE-3 守住 **1.01×**', '开启 Dynamic SD 按批大小把 $K$ 从 3→2→1→0 平滑退火'],
          ],
          note: 'EAGLE-3 能在更高 Batch 下守住正收益，是因为其单步接受长度显著高于 EAGLE-1，且工程部署通常在多并发下只用 `topk=1`（3~4 个草稿）而非几十个树节点。',
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: '车端/端侧 Qwen 语音与工具调用实战体会',
          body: [
            '端侧与车端场景天然是 **`bs = 1`~`4` 的低并发、高 TPOT 敏感型负载**，而且工具调用频繁输出固定 JSON 键名（如 `<tool_call>{"name": "climate_control", "arguments": {"temp":`）——这类结构化字符可预测度极高，EAGLE-2/3 的单步接受长度 $\\tau$ 往往显著高于开放闲聊，在完全不损失原模型精度与格式遵从率的条件下即可成倍压缩端到端语音起播前的等待延迟。',
          ],
        },
      ],
    },
  ],
}
