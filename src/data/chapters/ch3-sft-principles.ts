import type { Chapter } from './types'

export const ch3SftPrinciples: Chapter = {
  id: 'ch3',
  number: 3,
  slug: 'sft-principles',
  title: 'SFT 数学原理与本质：为什么它只是模仿，以及它的天花板',
  shortTitle: 'SFT 原理本质',
  englishTitle: 'SFT Principles: MLE, Exposure Bias & Forgetting',
  subtitle: '从最大似然与前向 KL 散度出发，看清 Teacher Forcing、暴露偏差与灾难性遗忘，明白何时必须交棒给 RL。',
  estimatedMinutes: 22,
  tags: ['交叉熵', 'MLE', 'Forward KL', 'Teacher Forcing', 'Exposure Bias', '灾难性遗忘'],
  keyTakeaways: [
    'SFT 的交叉熵最小化在信息论上完全等价于最小化前向 KL 散度 D_KL(P_data || P_θ)（具备 Mode-Covering 特性）。',
    'Teacher Forcing 训练高效，却制造了“训练喂真值、推理吃自己输出”的 Exposure Bias。',
    'SFT 是行为克隆（Behavior Cloning），无法超越标注数据的最优路径，也很难自发学会“出错后如何自我纠偏”。',
    '灾难性遗忘源于参数在狭窄新分布上移动过远；可通过混合通用数据、小 LR、LoRA 或 KL 正则缓解。',
  ],
  sections: [
    {
      id: 'ch3-mle-kl',
      title: '3.1 交叉熵、最大似然估计与前向 KL 散度',
      level: '入门',
      summary: '为什么最小化 Cross-Entropy Loss 就是在逼近标注数据的分布？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '给定训练数据集中的提示词 $x$ 和标准回复序列 $y = (y_1, \\dots, y_T)$，SFT 仅对监督集合 $\\mathcal{M}$（即 Assistant Token 索引）计算负对数似然（Negative Log-Likelihood, NLL），等价于标准交叉熵损失：',
          ],
        },
        {
          type: 'math',
          title: 'SFT 目标函数（Masked NLL / MLE）',
          formula:
            '\\mathcal{L}_{\\text{SFT}}(\\theta) = -\\mathbb{E}_{(x, y) \\sim \\mathcal{D}} \\left[ \\frac{1}{|\\mathcal{M}|} \\sum_{t \\in \\mathcal{M}} \\log P_\\theta(y_t \\mid x, y_{<t}) \\right]',
        },
        {
          type: 'prose',
          paragraphs: [
            '如果我们把数据分布写作 $P_{\\text{data}}(y|x)$，在期望意义下，最小化交叉熵 $H(P_{\\text{data}}, P_\\theta)$ 等价于最小化**前向 KL 散度 (Forward KL)**：',
          ],
        },
        {
          type: 'math',
          title: '交叉熵与前向 KL 散度的恒等关系',
          formula:
            'D_{\\text{KL}}(P_{\\text{data}} \\parallel P_\\theta) = \\sum_y P_{\\text{data}}(y|x) \\log \\frac{P_{\\text{data}}(y|x)}{P_\\theta(y|x)} = \\underbrace{-H(P_{\\text{data}})}_{\\text{与 } \\theta \\text{ 无关常数}} \\;+\\; \\underbrace{\\left(-\\mathbb{E}_{P_{\\text{data}}}[\\log P_\\theta(y|x)]\\right)}_{\\mathcal{L}_{\\text{SFT}}(\\theta)}',
          explanation:
            '只要数据中出现过某个好答案 y（P_data(y|x) > 0），若模型给它的概率 P_θ(y|x) → 0，KL 散度就会爆炸到 +∞！因此 SFT 天然呈现“覆盖所有模式 (Mode-Covering)”的特性——哪怕数据里混杂不同风格的多解，模型倾向于铺平概率去兼顾它们，而不是像反向 KL 那样果断只押注最高分那一个解。',
        },
      ],
    },
    {
      id: 'ch3-teacher-forcing-exposure',
      title: '3.2 Teacher Forcing、暴露偏差 (Exposure Bias) 与模仿局限',
      level: '进阶',
      summary: '为什么“考前做标准卷 99 分”，一到真实开环多轮推理就容易一路跑偏？',
      blocks: [
        {
          type: 'fable',
          title: '扶着助步车骑车 vs 真实上路',
          subtitle: '理解 Teacher Forcing 与 Exposure Bias',
          story: [
            '小骑手学骑两轮车时，教练用双手一直扶着车尾（**Teacher Forcing**）：不管小骑手上一秒车把稍微歪了 2 度，教练每半秒就强行把他摆正到标准中线，只考察他“在完美姿态下下一秒该怎么蹬脚踏”。',
            '结果练了一个月，每次只看单步评分都是 99 分！但真撤掉教练独自上路时，第 3 秒小骑手稍微晃偏了一点点——此时身边没有教练拉回来，第 4 秒他只能基于“已经歪掉的车身”继续做决策，结果越歪越厉害直接摔进草丛（**Exposure Bias**）。',
            '更糟糕的是，因为训练时从未见过“车身快倒了该怎么反打方向救回来”，他根本没有纠错能力！而 **RL (强化学习)** 恰恰就是让他自己真骑出去摔几次，只有在自己走出来的完整轨迹终点拿到奖励或惩罚，才能学会“偏了怎么救回来”。',
          ],
          takeaway:
            'Teacher Forcing 让 SFT 能把整条序列并行算一次前向就完成训练，极其高效；但它导致模型从未经历过“以自己生成的错误前缀为条件”的状态分布。在长链路 Tool Calling 中，一旦某步写错参数或漏了括号，后面很容易全盘崩坏。',
        },
        {
          type: 'interactive',
          id: 'exposure-bias',
          title: 'Teacher Forcing vs 自回归推理漂移动图',
          description: '对比训练期“强行喂入标准前缀”与推理期“自己踩着自己的错误步子越偏越远”。',
        },
        {
          type: 'prose',
          paragraphs: [
            '理论上，如果在每一步 $t$ 的单步错误概率为 $\\epsilon$：在完美 Teacher Forcing（同分布）下，累计预期错误是线性的 $O(\\epsilon T)$；而在自回归开环推理（分布偏移）下，一旦进入训练集未覆盖的陌生前缀，后续每一步都可能以高概率出错，经典 DAgger/Ross et al. 结论表明累计误差上界会恶化至二次方 **$O(\\epsilon T^2)$**！',
          ],
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: 'SFT 在车端 Agent 中的真实定位：“校准起跑线”，而非“终点线”',
          body: [
            '对于一个复杂车端多模态助手：如果某个冷门需求（例如“同时调空调+关副驾车窗+避开收费站导航”，但其中某传感器报错需降级语音提示），SFT 语料里往往只有**唯一的静态示范轨迹**。',
            'SFT 能够以极低成本教会模型基本语法、`<tool_call>` 协议和领域常识（常称之为 Cold-start SFT）；但真正把多工具组合泛化率、参数容错率、拒识边界推向 95%+，需要后续进入 **Online RL / GRPO** 阶段让模型自己在模拟器里“摸爬滚打”试错优化。',
          ],
        },
      ],
    },
    {
      id: 'ch3-forgetting',
      title: '3.3 深入视角：灾难性遗忘与分布偏移控制',
      level: '深入',
      summary: '为什么做完垂直领域 SFT 后，模型不会写代码、也不会正常闲聊了？如何用数学与工程手段稳住它？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '预训练基座在全网几万亿 Token 上学到了极其庞大且相互交织的流形表征（通用逻辑、世界常识、代码能力）。而垂直业务 SFT 数据通常只有几万条，分布高度狭窄。若学习率过高或步数过多，梯度会剧烈拉扯注意力投影层与 FFN 权重，使模型参数迅速漂离原来的通用权重邻域，表现为**灾难性遗忘 (Catastrophic Forgetting)**，同时常伴有生成多样性坍塌（Mode Collapse）。',
          ],
        },
        {
          type: 'bullets',
          title: '四大实战抗遗忘机制',
          items: [
            {
              label: '1. 通用数据混训 / 经验回放 (Data Replay)',
              detail:
                '最有效且直接的方法：在垂直车控/工具 SFT 数据中按 1:1~1:3 混入高质量通用指令、代码、数学与安全对齐样本，保持梯度在全局能力方向上始终有锚定拉力。',
            },
            {
              label: '2. 严格限制迭代步数与学习率 + 余弦衰减',
              detail:
                '监控通用验证集（如 C-Eval / IFEval / 通用闲聊盲测）Perplexity，一旦出现“业务 Loss 仍在微降、通用 PPL 开始抬头”立刻早停（Early Stopping）。',
            },
            {
              label: '3. 低秩微调 (LoRA) 或参数插值融合 (Model Merging)',
              detail:
                'LoRA 通过低秩瓶颈限制参数更新自由度；此外在 SFT 完成后对 `θ_final = (1 - α)θ_base + α θ_sft` 做线性插值（或 TIES/SLERP 融合），常能以极小业务指标代价换回大量通用能力。',
            },
            {
              label: '4. 从 SFT 切换到 On-Policy RL (带 KL 惩罚)',
              detail:
                '对比 SFT 死记固定写法，RL（如 GRPO）利用模型自己采出来的正确路径增强权重，天然贴近模型原分布（On-policy），配合 $\\beta D_{\\text{KL}}(\\pi_\\theta \\| \\pi_{\\text{ref}})$ 正则，遗忘通用能力的程度通常远低于暴力多轮 SFT！',
            },
          ],
        },
      ],
    },
  ],
}
