import type { AlgorithmSpec } from './chapters/types'

export const RL_ALGORITHMS: AlgorithmSpec[] = [
  {
    id: 'ppo',
    name: 'PPO (Proximal Policy Optimization)',
    year: '2017 / 2022',
    category: 'on-policy',
    criticFree: false,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Token-level GAE (Critic V_φ)',
    tagline: '经典 Actor-Critic 信任域裁剪，配 GAE 逐 Token 估计优势',
    intuition:
      '不仅有一个做题的演员（Actor），还专门聘请一位随堂评估老师（Critic V_φ）预测“写到当前这半句，最终大概率能拿多少分”。每次更新限制新旧策略概率比不偏离 1±ε，稳扎稳打。',
    formula:
      '\\mathcal{J}_{\\text{PPO}}(\\theta) = \\mathbb{E}_t \\left[ \\min\\Big( r_t(\\theta)\\hat{A}_t,\\; \\mathrm{clip}(r_t(\\theta), 1-\\epsilon, 1+\\epsilon)\\hat{A}_t \\Big) \\right], \\quad r_t(\\theta)=\\frac{\\pi_\\theta(o_t|q,o_{<t})}{\\pi_{\\theta_{\\text{old}}}(o_t|q,o_{<t})}',
    formulaNote:
      '通常在 Reward 中减去 token-level KL 惩罚 r_t = -β·KL_t（末位加上 RM/Verifier 得分），再通过 GAE 计算逐 token 优势 Â_t。',
    pseudocode: `# PPO 单步更新伪代码 (verl / OpenRLHF 核心逻辑)
rewards_tok = -beta * (old_logp - ref_logp)
rewards_tok[:, -1] += outcome_reward          # 末位注入结果分
advantages = compute_gae(rewards_tok, values, gamma=1.0, lam=0.95)
advantages = whiten(advantages)               # batch 内白化稳定方差

ratio = torch.exp(new_logp - old_logp)
pg_loss1 = -advantages * ratio
pg_loss2 = -advantages * torch.clamp(ratio, 1 - eps, 1 + eps)
actor_loss = masked_mean(torch.max(pg_loss1, pg_loss2), response_mask)
critic_loss = 0.5 * masked_mean((new_values - returns) ** 2, response_mask)`,
    pros: [
      '逐 Token 信用分配（Credit Assignment）理论上最精细，特别适合长序列多轮交互中识别关键转折 Token',
      '经典工业基线稳定可靠，在通用对话 RM 对齐阶段经过充分验证',
    ],
    cons: [
      '显存与算力昂贵：Actor + Critic + Ref + RM 四模型同时驻留（尤其 Critic 通常与 Actor 同量级）',
      'Critic 前几十步往往处于冷启动未校准状态，早期容易把 Actor 带偏，需做 Critic Warmup',
    ],
    whenToUse:
      '极长多轮交互（每个中间步都有 Dense Process Reward 或环境观测反馈），且集群显存充裕时；若仅靠终局 0/1 规则打分，通常优先选 GRPO / DAPO / REINFORCE++。',
  },
  {
    id: 'dpo',
    name: 'DPO (Direct Preference Optimization)',
    year: '2023',
    category: 'off-policy',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: false,
    normalizationLevel: 'Sequence Log-Ratio Margin',
    tagline: '跳过显式 Reward Model 与在线采样，将偏好数据直接化为二元交叉熵',
    intuition:
      '利用 KL 受限 RL 目标函数的闭式最优解，把“先训奖励模型再跑 PPO”的两步合并成一步分类题：让好回答相对参考模型的对数概率涨幅，大于坏回答的涨幅。',
    formula:
      '\\mathcal{L}_{\\text{DPO}}(\\theta) = -\\mathbb{E}_{(x, y_w, y_l)\\sim\\mathcal{D}} \\left[ \\log \\sigma \\left( \\beta \\log \\frac{\\pi_\\theta(y_w|x)}{\\pi_{\\text{ref}}(y_w|x)} - \\beta \\log \\frac{\\pi_\\theta(y_l|x)}{\\pi_{\\text{ref}}(y_l|x)} \\right) \\right]',
    pseudocode: `pi_logratios = policy_chosen_logp - policy_rejected_logp
ref_logratios = ref_chosen_logp - ref_rejected_logp
logits = pi_logratios - ref_logratios
loss = -F.logsigmoid(beta * logits).mean()`,
    pros: [
      '实现极简、无需在线 Rollout 推理引擎，训练形态几乎与 SFT 一样稳定',
      '无需 Critic 与独立 RM，显存只需 Actor + 冻结的 Ref（甚至可预先离线缓存 ref_logp）',
    ],
    cons: [
      '纯 Off-policy 局限：随着模型更新，采样分布偏离静态数据集，容易出现“好坏回答对数概率同时下降”（只拉大差值却丢掉能力）的现象',
      '若偏好数据并非当前策略同分布生成，泛化上限往往低于在线 RL（GRPO/PPO）',
    ],
    whenToUse:
      '只有固定离线成对偏好数据 (chosen, rejected)、缺乏在线环境校验器，或作为 SFT 之后快速低成本的风格/安全/拒答对齐阶段。',
  },
  {
    id: 'ipo',
    name: 'IPO (Identity Preference Optimization)',
    year: '2023',
    category: 'off-policy',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: false,
    normalizationLevel: 'Sequence Squared Margin',
    tagline: '用平方回归替代 Sigmoid 对数损失，给 DPO 的间隔目标设“封顶天花板”',
    intuition:
      'DPO 里的 log σ(...) 会试图把好坏差距拉到正无穷，一旦数据里有确定性偏序或噪声，就会把模型正则化过拟合毁掉。IPO 改成回归到一个有限常数 1/(2τ)，拉够差距就停手。',
    formula:
      '\\mathcal{L}_{\\text{IPO}}(\\theta) = \\mathbb{E}_{(x, y_w, y_l)\\sim\\mathcal{D}} \\left[ \\left( \\log\\frac{\\pi_\\theta(y_w|x)\\pi_{\\text{ref}}(y_l|x)}{\\pi_{\\text{ref}}(y_w|x)\\pi_\\theta(y_l|x)} - \\frac{1}{2\\tau} \\right)^2 \\right]',
    pseudocode: `logits = (policy_chosen_logp - policy_rejected_logp) - (ref_chosen_logp - ref_rejected_logp)
loss = ((logits - 1.0 / (2.0 * tau)) ** 2).mean()`,
    pros: [
      '有效抑制 DPO 在噪声偏好或高确定性样本上的过拟合与 KL 崩溃',
      '数学性质更温和，对超参 τ 的敏感度低于 DPO 对 β 的极致拉扯',
    ],
    cons: [
      '仍属于离线静态偏好学习，无法在探索中发现新解法',
      '在复杂推理/工具调用任务中收敛上限有时略逊于带长度归一化的 SimPO 或在线 RL',
    ],
    whenToUse:
      '离线成对偏好数据标注噪声较大、DPO 容易练崩（loss 趋近 0 但生成质量下降）时的稳健替代方案。',
  },
  {
    id: 'kto',
    name: 'KTO (Kahneman-Tversky Optimization)',
    year: '2024',
    category: 'off-policy',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: false,
    normalizationLevel: 'Unpaired Binary Utility',
    tagline: '受行为经济学前景理论启发，只需单条赞/踩标签，不再需要成对数据',
    intuition:
      '现实座舱日志里往往只有“这条响应用户点赞了”或“这条调用执行报错了”，很难针对同一个 Prompt 凑齐一对好坏对比。KTO 用全批次的 KL 期望 z₀ 作为心理锚点，单条样本也能对齐。',
    formula:
      '\\mathcal{L}_{\\text{KTO}}(\\theta) = \\mathbb{E}_{(x,y)}[\\lambda_y - v(x,y)],\\; v(x,y)=\\begin{cases}\\lambda_D\\sigma(\\beta(r_\\theta - z_0)) & y \\text{ 好} \\\\ \\lambda_U\\sigma(\\beta(z_0 - r_\\theta)) & y \\text{ 坏}\\end{cases}',
    formulaNote: '其中 r_θ(x,y) = log(π_θ(y|x)/π_ref(y|x))，z₀ = KL(π_θ || π_ref) 用批内均值近似且不回传梯度。',
    pseudocode: `r = policy_logp - ref_logp
z0 = kl_estimate.detach()   # stop_grad 锚点
v = torch.where(is_desirable, lam_d * torch.sigmoid(beta * (r - z0)),
                              lam_u * torch.sigmoid(beta * (z0 - r)))
loss = (lam_y - v).mean()`,
    pros: [
      '直接利用线上点踩/点赞、工具执行成败的非成对（Unpaired）单标签数据，数据收集成本降维打击',
      '正负样本数量不均衡时可通过 λ_D / λ_U 灵活调节损失厌恶权重',
    ],
    cons: [
      '仍需保留 Reference 模型计算 r_θ 与 z₀',
      '缺少同 Prompt 的直接对比信号时，对细微表达差异的区分度不如成对偏好或组采样',
    ],
    whenToUse:
      '车端线上埋点积累了大量“单条成功/单条报错”的非成对日志，想快速做离线质量对齐而不想重新构造偏好对时。',
  },
  {
    id: 'simpo',
    name: 'SimPO (Simple Preference Optimization)',
    year: '2024',
    category: 'off-policy',
    criticFree: true,
    refModelNeeded: false,
    onlineRollout: false,
    normalizationLevel: 'Length-Normalized Avg LogP + Margin',
    tagline: '彻底扔掉 Reference 模型，用平均对数概率 + 目标 Margin γ 直接优化',
    intuition:
      '推理时决定选哪个答案的是“平均每个 Token 的对数概率”，而不是总和（总和会天然偏爱短句或被长度左右）。SimPO 直接按长度平均 log P 作为隐式奖励，并加入目标间隔 γ，连 Ref 模型都省了！',
    formula:
      '\\mathcal{L}_{\\text{SimPO}}(\\theta) = -\\mathbb{E}_{(x, y_w, y_l)} \\left[ \\log \\sigma \\left( \\frac{\\beta}{|y_w|} \\log \\pi_\\theta(y_w|x) - \\frac{\\beta}{|y_l|} \\log \\pi_\\theta(y_l|x) - \\gamma \\right) \\right]',
    pseudocode: `avg_chosen = policy_chosen_logp / chosen_len
avg_rejected = policy_rejected_logp / rejected_len
logits = beta * (avg_chosen - avg_rejected) - gamma
loss = -F.logsigmoid(logits).mean()`,
    pros: [
      'Reference-Free！直接省下一份完整模型的显存与前向计算，大尺寸模型上性价比极高',
      '长度归一化显式对齐推理指标，有效防止偏好学习后模型变得啰嗦',
    ],
    cons: [
      '因为没有 Ref 约束，学习率略大或 γ 过激进时更容易偏离基座语言分布，需搭配小 LR 与适当 NLL 正则',
    ],
    whenToUse:
      '显存受限且希望直接用高质量离线偏好对提升指令遵循与简洁度时；注意严格调小学习率（常见 5e-7 ~ 1e-6）。',
  },
  {
    id: 'orpo',
    name: 'ORPO (Odds Ratio Preference Optimization)',
    year: '2024',
    category: 'off-policy',
    criticFree: true,
    refModelNeeded: false,
    onlineRollout: false,
    normalizationLevel: 'Odds Ratio + SFT NLL',
    tagline: '把 SFT 与偏好对比融为一炉的单阶段 Reference-Free 算法',
    intuition:
      '用“胜率（Odds = P / (1 - P)）”代替概率比：当好答案的几何平均 token 概率从 0.8 升到 0.9，胜率从 4 飙升到 9，对负样本形成温和但有力的抑制；同时把 SFT 交叉熵作为主干一起训。',
    formula:
      '\\mathcal{L}_{\\text{ORPO}} = \\mathbb{E} \\left[ -\\frac{1}{|y_w|}\\log\\pi_\\theta(y_w|x) + \\lambda \\left( -\\log\\sigma\\left( \\log\\frac{\\mathrm{odds}_\\theta(y_w|x)}{\\mathrm{odds}_\\theta(y_l|x)} \\right) \\right) \\right]',
    formulaNote: '其中 P_θ(y|x) = exp((1/|y|) Σ log π_θ(y_t|x,y_<t))，odds_θ = P_θ / (1 - P_θ)。',
    pseudocode: `log_odds_w = avg_logp_w - torch.log1p(-torch.exp(avg_logp_w))
log_odds_l = avg_logp_l - torch.log1p(-torch.exp(avg_logp_l))
or_loss = -F.logsigmoid(log_odds_w - log_odds_l).mean()
loss = sft_nll_chosen + lam * or_loss`,
    pros: [
      '单阶段直接从 Base 模型出发完成“学会格式 + 避开错误”，省掉独立 SFT + DPO 两轮管线',
      '同样无需 Reference 模型，省显存、训练简单',
    ],
    cons: [
      '在强推理/多轮复杂 Agent 任务中，若与在线 RL 联合流水线相比，单阶段静态对比的上限通常不如“高质量 SFT + 在线 GRPO/DAPO”',
    ],
    whenToUse:
      '中小模型从 Base 模型出发、只有单轮对话偏好数据且想一键端到端完成对齐的场景。',
  },
  {
    id: 'grpo',
    name: 'GRPO (Group Relative Policy Optimization)',
    year: '2024',
    category: 'group-rl',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Group Z-Score + 1/|o_i| Sample Mean',
    tagline: 'DeepSeek-R1 背后的核心引擎：同一 Prompt 采样 G 条做组内相对评分，彻底砍掉 Critic',
    intuition:
      '同一个问题让模型试答 G=8 次，把 8 份答卷的得分减均值再除以标准差。高于平均分的轨迹整条拉高概率，低于平均分的压低概率，不再需要与 Actor 一样大的 Critic 模型！',
    formula:
      '\\mathcal{J}_{\\text{GRPO}}(\\theta) = \\mathbb{E}\\left[\\frac{1}{G}\\sum_{i=1}^G \\frac{1}{|o_i|}\\sum_{t=1}^{|o_i|} \\min\\big(r_{i,t}\\hat{A}_i,\\mathrm{clip}(r_{i,t},1-\\epsilon,1+\\epsilon)\\hat{A}_i\\big) - \\beta \\mathbb{D}_{\\text{KL}}^{(k_3)}(\\pi_\\theta\\|\\pi_{\\text{ref}})\\right]',
    formulaNote: '其中 Â_i = (R_i - mean(R)) / (std(R) + ε)，KL 采用非负低方差的 k₃ 估计器 r_ref - log(r_ref) - 1。',
    pseudocode: `# 对每个 prompt 采样 G 条响应，shape: [B, G]
mean_r = rewards.mean(dim=-1, keepdim=True)
std_r = rewards.std(dim=-1, keepdim=True)
adv = (rewards - mean_r) / (std_r + 1e-6)     # 组内 Z-score

# token-level PPO clip + k3 KL penalty (sample-level mean)
ratio = torch.exp(new_logp - old_logp)
pg_loss = -torch.min(ratio * adv, torch.clamp(ratio, 1-eps, 1+eps) * adv)
kl_k3 = torch.exp(ref_logp - new_logp) - (ref_logp - new_logp) - 1
loss = ((pg_loss + beta * kl_k3) * mask).sum(-1) / mask.sum(-1)
loss = loss.mean()`,
    pros: [
      '省掉整个 Critic 模型（直接省下 30%~50% 训练显存），非常适合单机 8 卡跑 Qwen3-8B / 32B 在线 RL',
      '与可验证规则奖励（RLVR：工具调用 Schema/状态、数学、代码单测）天生契合',
    ],
    cons: [
      '原始 1/|o_i| + 1/std(R) 存在长度偏置与题目难度偏置（见 Dr.GRPO）',
      '当某组 G 条回答全对或全错时，所有样本 Â_i=0 产生大量零梯度无效 Rollout',
    ],
    whenToUse:
      '车端工具调用 RLVR、数学/代码推理、需要高频在线试错与规则校验的场景首选基线。',
  },
  {
    id: 'dapo',
    name: 'DAPO (Decoupled Clip & Dynamic sAmpling Policy Optimization)',
    year: '2025',
    category: 'group-rl',
    criticFree: true,
    refModelNeeded: false,
    onlineRollout: true,
    normalizationLevel: 'Token-Level Sum / Σ|o_i| + Dynamic Filter',
    tagline: '开源复现长 CoT 推理的关键工程配方：Clip-Higher + 动态采样 + Token 级 Loss',
    intuition:
      '针对 GRPO 在长思维链训练中的四大痛点逐个爆破：(1) 放宽上裁剪上限防止低概率探索词被锁死导致熵塌缩；(2) 扔掉全对/全错的零梯度样本组；(3) 按全组总 Token 均摊 Loss 防止长句乱码逃逸；(4) 超长截断软惩罚。',
    formula:
      '\\mathcal{J}_{\\text{DAPO}}(\\theta) = \\mathbb{E}\\left[ \\frac{1}{\\sum_{i=1}^G |o_i|} \\sum_{i=1}^G \\sum_{t=1}^{|o_i|} \\min\\Big(r_{i,t}\\hat{A}_i,\\; \\mathrm{clip}(r_{i,t}, 1-\\varepsilon_{\\text{low}}, 1+\\varepsilon_{\\text{high}})\\hat{A}_i\\Big) \\right],\\; 0 < |\\text{correct}| < G',
    formulaNote: '常配合去除或极小化 KL 惩罚（以鼓励模型充分长出新推理模式）及 Overlong Reward Shaping。',
    pseudocode: `# 1. Dynamic Sampling: 过滤全对(acc=1)和全错(acc=0)组，凑满有效 batch
valid_groups = [g for g in sampled_groups if 0 < g.correct_count < G]

# 2. Asymmetric Clip-Higher (例如 eps_low=0.2, eps_high=0.28)
clipped = torch.clamp(ratio, 1.0 - eps_low, 1.0 + eps_high)
token_loss = -torch.min(ratio * adv, clipped * adv)

# 3. Token-Level Policy Gradient Loss (分母是全组总有效 token 数！)
loss = (token_loss * mask).sum() / mask.sum()`,
    pros: [
      '显著缓解熵塌缩（Entropy Collapse），保留长推理/多步工具规划里的探索多样性',
      '每批都是有效梯度（std > 0），样本梯度方差更稳定，且长文本坏模式能被精准压制',
    ],
    cons: [
      'Dynamic Sampling 会带来额外的 Rollout 过采样开销（尤其后期准确率很高时需异步采样管线配合）',
      'Token-level 平均会让较长回复天然占更多梯度比重，需合理设置超长惩罚',
    ],
    whenToUse:
      '训练 Qwen3 等长思考（<think>）或复杂多步工具链规划任务、观察到普通 GRPO 中后期熵跌破阈值或准确率卡死时。',
    uncertaintyNote:
      'DAPO 论文默认常将 β_KL 设为 0 以释放推理探索空间；但在车端垂直工具调用等强格式约束场景，建议保留少量 KL 或监控格式漂移。',
  },
  {
    id: 'drgrpo',
    name: 'Dr.GRPO (GRPO Done Right)',
    year: '2025',
    category: 'group-rl',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Unbiased Mean-Only + Constant Length Norm',
    tagline: '精准修复 GRPO 的“长度偏置”与“题目难度偏置”，告别无意义废话膨胀',
    intuition:
      '指出原版 GRPO 里 1/|o_i| 会让错的长回答被轻罚、1/std(R) 会把极难/极易题权重放太大。只要把 std(R) 删掉，并把分母 1/|o_i| 换成固定最大预算常数，就能恢复无偏蒙特卡洛梯度！',
    formula:
      '\\mathcal{J}_{\\text{Dr.GRPO}}(\\theta) = \\mathbb{E}\\left[ \\frac{1}{G \\cdot L_{\\max}} \\sum_{i=1}^G \\sum_{t=1}^{|o_i|} \\min\\Big(r_{i,t}\\hat{A}_i,\\; \\mathrm{clip}(r_{i,t}, 1-\\epsilon, 1+\\epsilon)\\hat{A}_i\\Big) \\right],\\quad \\hat{A}_i = R_i - \\mathrm{mean}(\\{R_j\\})',
    pseudocode: `# Dr.GRPO 核心两处外科手术式改动：
# 1. 优势估计去掉 std 归一化，消除难度加权偏置
adv = rewards - rewards.mean(dim=-1, keepdim=True)

# 2. Loss 归一化使用固定常数 max_gen_tokens，消除长度偏置
loss = (pg_loss * mask).sum() / (batch_size * G * max_gen_tokens)`,
    pros: [
      '大幅提升 Token 效率：在同样准确率下，生成响应显著更短、废话和无效重复更少',
      '改动仅两行代码（verl 中设 norm_adv_by_std_in_grpo=False + constant length norm），零额外开销',
    ],
    cons: [
      '去掉 std 归一化后，不同 Reward 量纲（如 [0,1] vs [-10,10]）需要与学习率协同调节',
    ],
    whenToUse:
      '车端座舱、实时 Agent 等对推理延迟和 Token 长度极其敏感的 RLVR 任务——想要推理准确但不希望模型学会“水字数”！',
  },
  {
    id: 'gspo',
    name: 'GSPO (Group Sequence Policy Optimization)',
    year: '2025',
    category: 'group-rl',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Sequence-Level Length-Normalized Ratio',
    tagline: 'Qwen 团队提出：既然奖励是打给整条序列的，重要性采样比率和裁剪也该在序列级对齐！',
    intuition:
      'GRPO 在每个 token 单独算 π_θ/π_old 并裁剪，但单步采样噪声会在长序列与 MoE 专家路由波动下放大！GSPO 先对整条序列的对数概率比求几何平均得到 s_i(θ)，再在整条序列粒度执行裁剪。',
    formula:
      's_i(\\theta) = \\left( \\frac{\\pi_\\theta(y_i|x)}{\\pi_{\\theta_{\\text{old}}}(y_i|x)} \\right)^{\\frac{1}{|y_i|}} = \\exp\\left( \\frac{1}{|y_i|} \\sum_{t=1}^{|y_i|} \\log\\frac{\\pi_\\theta(y_{i,t}|x, y_{i,<t})}{\\pi_{\\theta_{\\text{old}}}(y_{i,t}|x, y_{i,<t})} \\right)',
    formulaNote:
      '目标函数：J_GSPO = E[ (1/G) Σ min( s_i(θ) Â_i, clip(s_i(θ), 1-ε, 1+ε) Â_i ) ]。注意 GSPO 序列级裁剪阈值 ε 量级通常远小于 token 级（常见 1e-4 ~ 1e-3 量级，因是全序列几何平均比）。',
    pseudocode: `# 1. 在 log 空间求整条响应的平均 log-ratio
seq_log_ratio = ((new_logp - old_logp) * mask).sum(-1) / mask.sum(-1)
s_i = torch.exp(seq_log_ratio)                 # 长度归一化序列级重要度比率

# 2. 整条序列统一裁剪（要么全保留参与梯度，要么整体被 clip）
pg1 = s_i * adv
pg2 = torch.clamp(s_i, 1.0 - eps_seq, 1.0 + eps_seq) * adv
loss = -torch.min(pg1, pg2).mean()`,
    pros: [
      '奖励粒度（Sequence）与优化裁剪粒度（Sequence）理论一致，彻底消除长序列 Token 级裁剪噪声',
      '对 MoE（如 Qwen3-MoE）极其友好！不必再为了稳定 token 级 ratio 而费尽心思对齐路由 Replay（Routing Replay）',
    ],
    cons: [
      '裁剪区间 ε 对超参敏感且量级与传统 PPO/GRPO 的 0.2 不同，迁移配置时必须重写 eps（常见约 3e-4~4e-4 量级，具体依框架校准）',
    ],
    whenToUse:
      '训练 MoE 大模型（如 Qwen3-235B-A22B / 30B-A3B）、长 CoT 或训推引擎略有数值差异导致 token-level ratio 剧烈抖动时。',
    uncertaintyNote:
      'GSPO 论文亦给出 GSPO-token 变体（结合序列权重 stop-gradient 与单 token 梯度，在全序列同一优势下理论等价于 GSPO）。不同开源框架中 ε_low/ε_high 默认推荐值仍在迭代中。',
  },
  {
    id: 'rloo',
    name: 'RLOO (REINFORCE Leave-One-Out)',
    year: '2019 / 2024',
    category: 'group-rl',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Leave-One-Out Unbiased Group Baseline',
    tagline: '返璞归真：用同组其余 G-1 条样本均值做无偏基线，比 PPO 更简却数学严密',
    intuition:
      '为什么不能用包含自己的全组均值做严格无偏基线？因为自己会和自己的分数相关！RLOO 巧妙地对第 i 条回答，只拿“同组其余 G-1 条的均值”当基线，严格保持无偏且显著降低方差。',
    formula:
      '\\hat{A}_i = R(x, y_i) - \\frac{1}{G-1}\\sum_{j \\neq i} R(x, y_j),\\qquad \\mathcal{L}_{\\text{RLOO}}(\\theta) = -\\frac{1}{G}\\sum_{i=1}^G \\hat{A}_i \\log \\pi_\\theta(y_i | x)',
    formulaNote: '工程实现中若每批跑多个更新 step (num_iterations > 1)，同样会包上一层 PPO importance sampling + clip。',
    pseudocode: `# shape: [B, G]
sum_r = rewards.sum(dim=-1, keepdim=True)
baseline = (sum_r - rewards) / (G - 1)   # 严格排除自己！
adv = rewards - baseline
loss = -(adv * seq_logp).mean()          # 或 token-level PPO clip`,
    pros: [
      '数学上严格无偏，不需要 Critic 网络，且仅 G=2 时就等价于按分差加权的在线对比学习',
      '对超参极其鲁棒，代码简洁清晰',
    ],
    cons: [
      '必须至少采样 G ≥ 2 条才能计算留一基线，G 过小时（如 G=2）基线自身方差仍偏大',
    ],
    whenToUse:
      '追求严谨无偏估计、组大小适中（G=4~8）且不想引入 Z-score std 除零风险的在线 RL 实验。',
  },
  {
    id: 'reinforce_pp',
    name: 'REINFORCE++ / REINFORCE++-Baseline',
    year: '2025',
    category: 'group-rl',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Token KL Reward + Global Batch Whitening',
    tagline: 'OpenRLHF 提出：单条采样 (k=1) 也能训稳，靠全局 Batch 白化 + PPO 裁剪击败 Critic 开销',
    intuition:
      '把 PPO 的 Critic 删掉后，直接用“终端奖励减去未来累计 k₁ KL 惩罚”作为逐 Token 优势，再用整个 Global Batch（如 1024+ 条）的均值与标准差做白化。当 k>1 时先减组均值再做全局白化，兼具两者优势。',
    formula:
      'A_{q, o_t} = r(q, o) - \\beta \\sum_{j=t}^{T} \\log\\frac{\\pi_{\\theta_{\\text{old}}}(o_j|q,o_{<j})}{\\pi_{\\text{ref}}(o_j|q,o_{<j})}, \\qquad \\hat{A}^{\\text{norm}}_{q,o_t} = \\frac{A_{q,o_t} - \\mu_{\\text{batch}}}{\\sigma_{\\text{batch}} + \\epsilon}',
    formulaNote: 'REINFORCE++ w/ Baseline (k>1)：先计算 A\' = R - mean_group(R)，再做全局 batch 标准化，并用无偏 k₂ KL 损失 0.5·(log(π_θ/π_ref))²。',
    pseudocode: `# REINFORCE++ (k=1 高 Prompt 多样性路径)
kl_t = old_logp - ref_logp
# 从后往前累加 reward-to-go（等价 gamma=1 的 GAE 无 critic）
adv = outcome_reward_at_eos - beta * reverse_cumsum(kl_t)
adv_norm = (adv - batch_mean(adv)) / (batch_std(adv) + 1e-8)
loss = ppo_clipped_surrogate(new_logp, old_logp, adv_norm)`,
    pros: [
      '即使 k=1（每个 Prompt 只采 1 条）也能跑通，允许单步放进极大数量的不同 Prompt（超高 Prompt 多样性）',
      'Global Batch 统计量远比组内 G=4~8 的小样本统计量稳定，不怕单组退化',
    ],
    cons: [
      'k=1 版本没有同题对比基线，遇到不同题目难度差距极大的推理基准时，建议升级用 REINFORCE++-Baseline (k>1)',
    ],
    whenToUse:
      '通用对齐（k=1 跑大批量多样 Prompt）或希望比 GRPO 更平滑稳定（REINFORCE++-Baseline）的生产任务。',
  },
  {
    id: 'remax',
    name: 'ReMax',
    year: '2023 / 2024',
    category: 'on-policy',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: 'Greedy Baseline r(ŷ_greedy)',
    tagline: '只需额外跑 1 次 Greedy 贪婪解码当基线，比采样 G=8 组省推理算力',
    intuition:
      '想知道随机采样出来的回答比模型“平均最稳水平”好还是差？直接让模型按 temperature=0 贪婪解出一条参考答案，拿它的分数当基准线，不用训 Critic，也不用采 8 条！',
    formula:
      '\\hat{A}_i = R(x, y_i) - R(x, \\hat{y}_{\\text{greedy}}), \\qquad \\hat{y}_{\\text{greedy}} = \\arg\\max_{y} \\pi_\\theta(y|x)',
    formulaNote: '注意贪婪解码样本 ŷ_greedy 只用于算分减基线，本身不参与梯度回传。',
    pseudocode: `y_sample = rollout(prompt, temperature=1.0)
y_greedy = rollout(prompt, temperature=0.0)   # 仅作 baseline，不算 loss
adv = reward(y_sample) - reward(y_greedy)
loss = ppo_or_reinforce_loss(y_sample, adv)`,
    pros: [
      '每个 Prompt 只需 2 次推理（1 sample + 1 greedy），Rollout 成本远低于 G=8/16 的 GRPO',
      '完全无 Critic，显存极省',
    ],
    cons: [
      '在复杂推理/思考模型（如 Qwen3 Thinking）中，Greedy 解码容易陷入退化重复或无法体现探索均值，此时基线波动大',
    ],
    whenToUse:
      '短回复、低 Rollout 预算、且 Greedy 解码表现稳定的快速 RL 对齐验证。',
  },
  {
    id: 'rlhf-rlaif-rlvr',
    name: 'RLHF vs RLAIF vs RLVR（三大奖励范式对比）',
    year: '范式总览',
    category: 'paradigm',
    criticFree: true,
    refModelNeeded: true,
    onlineRollout: true,
    normalizationLevel: '按任务奖励源划分',
    tagline: '算法只是优化器，决定模型能力上限的是“奖励信号从哪里来、准不准、会不会被 Hack”',
    intuition:
      'RLHF 靠人类偏好训练裁判模型（主观体验好但贵且易被讨好）；RLAIF 让更强的裁判大模型打分（低成本可扩展但会继承偏见）；RLVR 直接用客观可验证规则/沙箱执行打分（确定性强、极难被 Hack，车端工具调用与推理核心）。',
    formula:
      'R(x,y) = \\begin{cases} r_\\phi(x,y) & \\text{RLHF（人类偏好训练的 Reward Model）} \\\\ r_{\\text{LLM-Judge}}(x,y) & \\text{RLAIF（强模型 / 宪法原则自动打分）} \\\\ \\mathbb{I}[\\text{Verify}(x,y)=\\text{True}] & \\text{RLVR（代码单测 / 数学判题 / 工具沙箱校验）} \\end{cases}',
    pseudocode: `# 车端座舱混合 RLVR 奖励函数示例
def compute_cockpit_reward(pred_text, gold_calls, env_state):
    format_ok = valid_think_and_tool_xml(pred_text)          # 0.1
    parsed = parse_tool_calls(pred_text)
    schema_ok = validate_json_schema(parsed, TOOLS_SPEC)     # 0.2
    exec_ok = simulate_cockpit_state(parsed) == gold_state   # 0.7
    return 0.1 * format_ok + 0.2 * schema_ok + 0.7 * exec_ok`,
    pros: [
      'RLVR 在结构化输出、工具调用、代码与数学任务中几乎免疫传统 RM 的风格讨好（Length/Sycophancy Hacking）',
      '混合模式（RLVR 保证硬准确率 + 轻量 RLAIF 评估回复口吻自然度）兼顾可用性与体验',
    ],
    cons: [
      '纯 RLVR 无法直接优化开放式创意写作、情感共情或语音播报自然度',
      '如果规则校验器写得有漏洞（例如只校验第一个 tool_call 而忽略多余幻觉调用），模型同样会 Hack 规则！',
    ],
    whenToUse:
      '车端智能体工具调用：主奖励必须用 RLVR（函数名、参数类型/枚举、多步状态转移、禁调红线），仅对最终语音安抚话术按需叠加轻量规范奖励。',
  },
]
