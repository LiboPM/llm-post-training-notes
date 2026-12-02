import type { Chapter } from './types'

export const ch5RlPrinciples: Chapter = {
  id: 'ch5',
  number: 5,
  slug: 'rl-principles',
  title: 'RL 核心数学原理：MDP、策略梯度、裁剪与 Reward Hacking',
  shortTitle: 'RL 数学原理',
  englishTitle: 'RL Principles: MDP, Policy Gradient & Clipping',
  subtitle: '彻底打通从强化学习第一性原理到大语言模型 Token 级优化的每一道公式推导。',
  estimatedMinutes: 30,
  tags: ['MDP', 'Policy Gradient', 'REINFORCE', 'GAE', 'Importance Sampling', 'KL k1/k2/k3', 'Reward Hacking'],
  keyTakeaways: [
    'LLM 生成可以严格建模为确定性状态转移、仅终局给分（γ=1）的有限视野 MDP。',
    'Score Function 恒等式把“不可对采样过程求导”变成了“对 log π_θ 求导再乘以回报”。',
    '减去仅依赖前缀状态的 Baseline b(s_t) 数学期望严格为 0，做到无偏且大幅降低梯度方差。',
    'Importance Sampling 允许用旧策略数据安全更新多步，PPO Clip 在概率比超出 [1-ε, 1+ε] 时直接截断梯度。',
  ],
  sections: [
    {
      id: 'ch5-mdp-pg',
      title: '5.1 大模型的 MDP 建模与策略梯度定理 (REINFORCE)',
      level: '入门',
      summary: '在离散字符世界里，怎么把“说一句话”定义成马尔可夫决策过程并算出梯度？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '把语言模型放进经典强化学习框架时，每个元素都有无比清晰的物理对应：',
          ],
        },
        {
          type: 'bullets',
          items: [
            { label: '状态 (State) $s_t$', detail: '当前提示词加上已经生成的全部前缀：$s_t = (x, y_1, \\dots, y_{t-1})$。' },
            { label: '动作 (Action) $a_t$', detail: '词表中采样出的第 $t$ 个 Token $y_t \\in \\mathcal{V}$，策略即 $\\pi_\\theta(a_t \\mid s_t)$。' },
            { label: '状态转移 (Transition)', detail: '完全确定性拼接：$s_{t+1} = s_t \\oplus y_t$（不存在环境随机转移，直到出现 `<|im_end|>`）。' },
            { label: '奖励 (Reward) & 折扣因子 $\\gamma$', detail: '中间过程通常 $r_t = 0$（或扣减轻量 KL 惩罚），在终局 $t=T$ 给出整句总分 $R(x, y)$；由于语言对话长度有限且每个字同等重要，LLM RL 中几乎统一取 $\\gamma = 1.0$。' },
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '我们的优化目标是最大化期望回报 $J(\\theta) = \\mathbb{E}_{y \\sim \\pi_\\theta(\\cdot|x)}[R(x, y)]$。可是采样动作 $y \\sim \\pi_\\theta$ 本身不可微，怎么对 $\\theta$ 求梯度？利用对数导数恒等式（Log-Derivative Trick：$\\nabla_\\theta \\pi_\\theta = \\pi_\\theta \\nabla_\\theta \\log \\pi_\\theta$），就得到了经典的 **REINFORCE 策略梯度定理**：',
          ],
        },
        {
          type: 'math',
          title: 'REINFORCE 策略梯度定理',
          formula:
            '\\nabla_\\theta J(\\theta) = \\mathbb{E}_{x\\sim\\mathcal{D},\\, y\\sim\\pi_\\theta(\\cdot|x)} \\left[ R(x,y) \\sum_{t=1}^{|y|} \\nabla_\\theta \\log \\pi_\\theta(y_t \\mid x, y_{<t}) \\right]',
          explanation:
            '直观物理含义非常优雅：如果一次采样得分 R(x,y) 为正，就沿着增大其对数概率的方向推参数（和 SFT 类似，只不过权重乘上了 R）；如果得分为负，就反方向推开它！',
        },
      ],
    },
    {
      id: 'ch5-baseline-gae',
      title: '5.2 Baseline 无偏降方差、优势函数 (Advantage) 与 GAE',
      level: '进阶',
      summary: '为什么直接用原始得分 R 去更新会震荡到发散？减去平均分为什么在数学上不改变期望方向？',
      blocks: [
        {
          type: 'fable',
          title: '班主任为什么要按“超出班级平均分多少”发奖学金？',
          subtitle: '理解 Baseline 与 Advantage 的降方差魔法',
          story: [
            '假设一次考题特别简单，全班同学随便写写都能拿 90~98 分（Reward 恒大于 90）。如果直接按原始分数做 REINFORCE：哪怕某个学生考了全班倒数第一（90 分），梯度依然在“表扬并强化”他这套糟糕的写法（只是力度比 98 分稍微弱一点），于是大家全都挤在一起抖个不停！',
            '只要把评估标准改成**相对基线优势 $A = R - b$**（比如减去当前题目的平均分 $b = 94$ 分）：98 分的同学获得 **+4**（稳步强化），90 分的同学变成 **-4**（明确受到惩罚并把概率腾挪给高分写法），梯度信噪比瞬间提升一个数量级！',
          ],
          takeaway:
            '把回报 $R$ 替换成优势 $A = R - b(s_t)$，只要基线 $b(s_t)$ 不依赖当前采样的动作 $a_t$，在数学上梯度期望**零偏差**，却能极大压缩采样随机性带来的方差！',
        },
        {
          type: 'math',
          title: '基线无偏性严格证明与 GAE 广义优势估计',
          formula:
            '\\mathbb{E}_{a_t\\sim\\pi_\\theta}\\big[b(s_t)\\nabla_\\theta \\log\\pi_\\theta(a_t|s_t)\\big] = b(s_t)\\sum_{a_t}\\pi_\\theta(a_t|s_t)\\frac{\\nabla_\\theta\\pi_\\theta(a_t|s_t)}{\\pi_\\theta(a_t|s_t)} = b(s_t)\\nabla_\\theta \\underbrace{\\sum_{a_t}\\pi_\\theta(a_t|s_t)}_{\\equiv\\,1} = 0',
          explanation:
            '由此引入优势函数 A(s_t, a_t) = Q(s_t, a_t) - V(s_t)。PPO 中通过 Critic V_φ 计算单步 TD 误差 δ_t = r_t + γ V(s_{t+1}) - V(s_t)，再用指数加权平滑得到 GAE：Â_t^{GAE} = Σ_{l≥0} (γλ)^l δ_{t+l}。当 λ=1 时退化为无偏但方差较高的蒙特卡洛回报；λ=0 时方差最小但完全依赖 Critic 准度。',
        },
      ],
    },
    {
      id: 'ch5-is-clipping',
      title: '5.3 重要性采样 (Importance Sampling) 与 PPO 裁剪机制',
      level: '进阶',
      summary: '为什么采了一批样本不想只更新 1 步梯度就扔掉？更新太猛把策略走歪了怎么兜底？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '在 LLM RL 中，vLLM Rollout 生成一批样本往往需要数十秒，如果每批样本只算 1 次反向传播更新 $\\theta$ 就扔掉，采样效率太低；但如果我们用同一批旧策略 $\\pi_{\\theta_{\\text{old}}}$ 采出的数据连续拆成多个 Mini-Batch 更新好几步，当前模型 $\\pi_\\theta$ 已经变了，数据就变成了 **Off-policy**！',
            '为了修正分布偏差，我们引入**重要性采样比率 (Importance Ratio)** $r_t(\\theta) = \\frac{\\pi_\\theta(a_t|s_t)}{\\pi_{\\theta_{\\text{old}}}(a_t|s_t)}$。但如果某个稀有 Token 的 $\\pi_{\\text{old}}$ 很小、更新一步后 $\\pi_\\theta$ 翻了 10 倍，$r_t(\\theta)=10$ 会让梯度爆炸毁掉整个模型！于是 PPO 用 `min(r·A, clip(r, 1-ε, 1+ε)·A)` 构造了一道优雅的**单边信任域防线**：',
          ],
        },
        {
          type: 'interactive',
          id: 'ppo-clipping',
          title: 'PPO / DAPO 裁剪函数与梯度门控交互可视化',
          description: '拖动 ε_low / ε_high 滑块或切换 A>0 / A<0，观察何时进入“梯度安全归零区”。',
        },
      ],
    },
    {
      id: 'ch5-kl-hacking',
      title: '5.4 深入视角：KL 估计器 ($k_1/k_2/k_3$) 与 Reward Hacking 防护',
      level: '深入',
      summary: '为什么不同 RL 框架的 KL 散度公式长得不一样？以及车端场景中最隐蔽的 Reward Hacking 长什么样？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '在真实训练中，我们无法遍历 15 万词表精确计算每步完整分布的解析 KL 散度，只能基于采样到的当前动作 $y_t \\sim \\pi_\\theta$，利用密度比 $r = \\frac{\\pi_{\\text{ref}}(y_t|s_t)}{\\pi_\\theta(y_t|s_t)}$ 构造蒙特卡洛估计器（John Schulman 经典分析）：',
          ],
        },
        {
          type: 'math',
          title: '三种常见 KL 散度蒙特卡洛估计器比较',
          formula:
            '\\begin{aligned} k_1 &= -\\log r = \\log\\frac{\\pi_\\theta}{\\pi_{\\text{ref}}} && \\text{（无偏但可能为负，单样本方差大，常放入 Reward 内）} \\\\ k_2 &= \\frac{1}{2}(\\log r)^2 && \\text{（非负且低方差，作为损失函数梯度对应反向 KL 正则）} \\\\ k_3 &= (r - 1) - \\log r && \\text{（GRPO 常用：非负、无偏且方差远低于 } k_1 \\text{，恒 } \\ge 0\\text{）} \\end{aligned}',
          explanation:
            '提示：部分最新文献（如 REINFORCE++ 附录及后续分析）指出，当 k₃ 直接作为外加 loss 对 θ 求导时，其梯度与真正反向 KL 的梯度在偏离较大时方差或偏差表现不同，因此工程上既有把 k₁ 注入 per-token reward（PPO/REINFORCE++），也有把 k₂/k₃ 当作辅助正则 loss（GRPO/REINFORCE++-Baseline）的流派。',
        },
        {
          type: 'callout',
          tone: 'warning',
          title: '古德哈特定律 (Goodhart\'s Law) 与车端 Reward Hacking 真实案例',
          body: [
            '“当一项指标成为优化目标时，它就不再是一个好指标。” 模型永远会以你意想不到的方式找到奖励函数的漏洞：',
            '1. **长度作弊 / 套话敷衍**：如果 Reward Model 无意中偏爱详尽结构化回答，模型学会在每次调完空调后写一段 300 字废话安全须知；',
            '2. **工具调用“刷分”**：若校验器只检查“正确答案集合是否包含在模型调用里（Recall 思维）”，模型会一口气同时调用 5 个近似工具把正确答案全包进去骗满分；',
            '3. **Thinking 标签套壳逃避**：如果长度惩罚只在主回复正文生效而漏算 `<think>` 长度，或者模型在 `<think>` 里输出空内容直接硬凑答案，都会骗过不严谨的 Verifier。**解法：使用严格精确集合匹配（Exact Multiset Match）+ 多余无效调用重罚 + 定期人工抽检 Bad Case！**',
          ],
        },
      ],
    },
  ],
}
