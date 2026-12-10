# 零基础友好度审计：第 2 至第 11 章

> 审计日期：2026-12-07（随 v0.6.0 一起提交）
>
> 读者画像：只读过重写后的第 1 章，具备高中数学，没有机器学习背景。第 1 章现在已经讲清 Token、BPE、Embedding、Logits、Softmax、交叉熵、Transformer、自注意力（Q/K/V、因果掩码、多头、GQA）、RoPE、RMSNorm、FFN / SwiGLU、残差，以及预训练与后训练的区别。
>
> 本文只记录问题与建议，**没有改动第 2 章及之后的正文**。修复时请遵循 `docs/content-guide.md` 第 2.1 节“零基础友好：台阶式写作”：先具体后抽象，术语首次出现就解释，先手算小例子，再给公式，最后给代码。

## 严重度定义

| 等级 | 含义 |
| --- | --- |
| 高 | 零基础读者大概率在这里卡住、看不下去 |
| 中 | 会困惑，但借助上下文或搜索还能自己补上 |
| 低 | 打磨项：措辞、导读、交叉引用 |

## 总览

| 章节 | 高 | 中 | 低 | 最主要的问题 |
| --- | --- | --- | --- | --- |
| 第 2 章 SFT 全流程 | 2 | 5 | 1 | 2.2 与 2.3 在讲清掩码原理之前就堆出 Packing、LoRA、ZeRO、BF16 等未定义的工程词 |
| 第 3 章 SFT 数学原理 | 3 | 5 | 0 | 3.1 在没定义 KL 与 MLE 的情况下直接上公式，缺少和第 1 章交叉熵的数值衔接 |
| 第 4 章 RL 全流程 | 3 | 3 | 1 | 4.1 角色表在 Critic、GAE、PPO 讲解之前就列出一整墙算法缩写 |
| 第 5 章 RL 数学原理 | 3 | 4 | 2 | 5.2 在 Q、V、TD 误差都没铺垫时塞进 GAE 与无偏性证明 |
| 第 6 章 RL 算法全景 | 3 | 5 | 0 | 6.2 的 DPO / KTO 公式符号密集，缺少与偏好数据和 Bradley-Terry 的桥梁及数值例 |
| 第 7 章 软硬结合与分布式 | 2 | 4 | 2 | 7.2 的显存计算器要求组合 ZeRO / LoRA / 3D 并行，但这些概念要到 7.3 才讲 |
| 第 8 章 Qwen 文件夹 | 1 | 6 | 1 | 8.2 默认读者会读 Jinja 模板语法 |
| 第 9 章 推理全细节 | 2 | 4 | 2 | 9.3 量化与 9.4 约束解码引入大量没铺垫的部署侧术语 |
| 第 10 章 System One / Jev | 5 | 4 | 1 | 从第 9 章到 Jev 缺少动机衔接，10.4 与 10.5 的校准和评分规则数学没有总览与手算 |
| 第 11 章 verl / LLaMA-Factory | 5 | 5 | 0 | 11.1 与 11.2 标为“入门”，信息密度却接近源码导读，Ray、Hydra、packing 缺图解 |
| **合计** | **29** | **45** | **10** | |

### 关键发现

1. **“入门”标签名不副实。** 4.1、5.1、10.1、11.1、11.2 都标为入门，但一上来就出现大量未定义的缩写或源码级调用链。建议入门小节严格限制为“一个寓言 + 一个手算例子 + 一张总览图”，细节下沉到进阶小节。
2. **公式普遍缺少“三个数字的小例子”。** 第 1 章已经建立了“先手算，再公式”的节奏，但 3.1 的 masked NLL、3.1 的前向 KL、5.1 的 REINFORCE、5.3 的重要性比、5.4 的 $k_1/k_2/k_3$、6.2 的 DPO、6.3 的 GSPO、7.3 的 All-Reduce 通信量、9.1 的 KV Cache、10.2 的 Brier / ECE 都只有符号。这是最值得批量补齐的一类问题。
3. **RL 核心概念的引入顺序倒置。** Advantage、Critic / 价值函数、GAE 在第 4 章角色表里先出现，第 5 章才定义，而且 Q、V、TD 误差在 5.2 里一笔带过。第 4 章寓言里把“没叼到就不给奖励”标成 Advantage，也会和后面的 $A = R - b$ 冲突。
4. **训练工程术语没有统一入口。** LoRA、rank、QLoRA、BF16、ZeRO、FSDP、AdamW、warmup、epoch 在第 2、3、7 章反复出现，却从没有一处系统解释。建议在第 2 章开头增加“训练工程名词小卡片”（仿照第 1 章 1.1 的做法），并让后续章节链回去。
5. **交互组件普遍缺少“看什么”的引导。** 2.2 的 loss-masking、3.2 的 exposure-bias、5.3 的 ppo-clipping、6.1 的两个组件、7.2 与 7.3 的计算器和动图，描述都偏技术说明，没有告诉读者“先拖哪个、看哪个颜色、预期看到什么”。建议每个交互组件补 2 到 3 条观察清单。
6. **Packing 与跨样本注意力隔离讲了两次，都没有图。** 2.2 的 `cu_seqlens` 与 11.2 的 `neat_packing` / 4D 块对角掩码，都可以复用第 1 章因果掩码的热力图思路，用“两条短序列拼在一起”的玩具矩阵展示一次就够了。
7. **长代码与长表格缺少阅读顺序。** 10.5 约 200 行的 `jev_system_one.py`、11.1 的版本演进表、7.1 的 GPU 与昇腾对照表，都需要一句“初学者只看这几行 / 这几列，其余当查阅索引”。
8. **一个渲染小问题。** 5.4 小节标题 `5.4 深入视角：KL 估计器 ($k_1/k_2/k_3$) 与 Reward Hacking 防护` 在页面 h2 和右侧目录里显示的是原始 `$k_1/k_2/k_3$`（小节标题不经过 RichText 渲染）。建议标题改成纯文本 `k1/k2/k3`，或者让小节标题也支持行内公式。

## 跨章节高频未定义术语

第 1 章已经讲过的词（Token、Logits、Softmax、交叉熵、注意力、RoPE、RMSNorm 等）不再列出。

| 术语 | 首次未定义出现 | 后续还在用 | 建议 |
| --- | --- | --- | --- |
| LoRA / rank r / QLoRA | 2.3 | 7.2、8.3、11.2、11.3 | 第 2 章新增名词卡：冻结大矩阵，只训练小补丁 $\Delta W \approx BA$，r 是中间维度 |
| BF16 / 混合精度 | 2.3 | 7.2 | 一句话：16 位浮点，省一半显存，指数位和 FP32 一样宽 |
| ZeRO / FSDP | 2.3 | 4.3、7.2、7.3、11.4 | 7.2 之前给一句定义，并指向 7.3 |
| epoch / warmup / cosine / AdamW | 2.3 | 11.2、11.7 | 第 2 章名词卡统一解释 |
| Chat Template | 2.1 | 8.2、11.2、11.3 | 2.1 给一个 messages 渲染前后的字符串对照 |
| Packing / `cu_seqlens` / `neat_packing` | 2.2 | 11.2 | 用两条短序列的掩码矩阵图解释一次 |
| MLE / NLL | 3.1 | 10.2 | 明确写“最小化 NLL = 最大化似然 = 第 1 章的交叉熵” |
| KL 散度（前向 / 反向） | 3.1 | 3.3、4.1、5.4、6.x | 用 $p=[0.5,0.5]$、$q=[0.9,0.1]$ 手算一次 |
| $\pi_\theta$ / $\pi_{\mathrm{ref}}$ / $\beta$ | 3.3 | 第 4 至 6 章 | 3.3 用两句话映射到“模型输出的下一个 Token 概率”和“冻结的 SFT 副本” |
| Rollout | 1.1 表格提到，未定义 | 第 4、6、11 章 | 第 4 章开头一句话定义：模型自己把回答写出来 |
| Advantage / Critic / 价值函数 V / Q | 4.1 | 5.2、6.x、11.7 | 4.1 只给直觉，5.2 先定义 V 和 Q，再讲 GAE |
| Reward Model / Bradley-Terry | 4.2 | 6.2 | 4.2 写清 RM 的输入输出；6.2 的 DPO 回扣 BT |
| Importance Sampling / $\pi_{\mathrm{old}}$ | 5.3 | 6.x、11.5 | 5.3 加一个 $r = 0.1 / 0.01 = 10$ 的算例 |
| PagedAttention | 4.3 | 7.3、9.3 | 4.3 与 7.3 处加“见 9.3”交叉引用 |
| log σ / Sigmoid | 6.2 | 6.2 全节 | 公式旁注 $\sigma(z) = 1/(1+e^{-z})$ |
| 熵塌缩 Entropy Collapse | 6.3 | 11.7 | 一句话：输出分布过尖，探索性的词概率被压没 |
| FLOPS / 算术强度 | 7.1 | 9.1、11.7（MFU） | 7.1 给中文定义和阈值直觉 |
| safetensors | 8.1（tags） | 8.3 | 8.1 一句话：不能执行任意代码的权重容器 |
| Jinja2 | 8.2 | 11.2 | 先给“模板 = 把对话列表拼成一条字符串”的前言 |
| 量化 AWQ / GPTQ / W4A16 | 9.3 | 10.x | 表前两句话总览：用更少的位存权重或激活 |
| 约束解码 / CFG / xgrammar | 9.4 | 10.1 | 用一个极简 JSON 演示“每一步只允许合法字符” |
| NLI / Cross-Encoder | 10.1 | 10.4 | 表前脚注解释 |
| Brier / ECE / 温度缩放 | 10.2 | 10.3、10.6 | 三样本两分桶的迷你手算 |
| Hydra / Ray / Placement Group | 11.4 | 11.5、11.6 | 一张“Driver → 每卡一个 WorkerDict → 第 4 章四角色”的图 |
| MFU / `pg_clipfrac` | 11.7 | 无 | 指标表前加小词典 |

## 第 2 章 SFT 端到端全流程

亮点：2.1 的“师傅手把手临摹，与划重点的荧光笔”寓言把“只学 Assistant 部分”讲得很直观。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 2.1 数据收集格式化与 Chat Template 应用（`ch2-data-template`） | 直接进入 OpenAI Messages + Tools、JSONL / Parquet、`tokenizer.apply_chat_template`，没有交代 SFT 与第 1 章“后训练”的衔接，也没解释 Chat Template 是什么。 | 中 | 寓言前加桥接段：“SFT 就是用对话范例继续做第 1 章的交叉熵训练；Chat Template 负责把不同角色拼成统一文本”，再给一个 user / assistant 两轮消息渲染前后的字符串对照。 |
| 2.1（`ch2-data-template`） | 大段 JSON 样本含 `tools`、`reasoning_content`、`tool_calls`，没有逐字段说明哪些只是条件、哪些要计入 loss。 | 中 | 代码块下用 3 到 5 条 bullets 标出：只有 assistant 的 `content` / `tool_calls` 参与 loss，其余角色只作为条件。 |
| 2.2 Tokenization、Loss Masking 与 Sequence Packing（`ch2-mask-packing`） | 一段内连续抛出 `cu_seqlens`、`flash_attn_varlen_func`、重置 `position_ids`、块对角掩码，没有解释为何要防跨样本注意力泄漏。 | 高 | 先用两条短序列拼在一起的玩具例子说明“如果不隔离，后一条能看到前一条的答案”，复用第 1 章因果掩码热力图；再定义 `cu_seqlens` 是“每条子序列起点的累计长度”。 |
| 2.2（`ch2-mask-packing`） | 交互组件只写“切换三种模式观察标签”，没告诉读者要核对什么。 | 中 | 描述末尾加检查清单：`label = -100` 应覆盖 user / system / tool_response；Packing 时 position 应从 0 重新开始。 |
| 2.2（`ch2-mask-packing`） | 调试代码默认读者已有 `input_ids`、`labels` 和 tokenizer，没说明变量从哪来、输出怎样算对。 | 中 | 补一句“在 DataLoader 取出第一条样本后运行”，并把“期望看到 / 绝不应该看到”写成一行解码字符串的对比。 |
| 2.3 学习率调度、Epochs、LoRA vs 全参微调（`ch2-hparams-lora`） | 表格直接写 LoRA (r=16~64)、QLoRA (NF4)、ZeRO-2/3、BF16，这些在第 1 章都没出现过。 | 高 | 表前用 3 句话定义 LoRA（冻结大矩阵，只训小补丁 $\Delta W \approx BA$，r 是中间维度）；BF16、ZeRO 各一句话，并链到第 7 章。 |
| 2.3（`ch2-hparams-lora`） | Warmup + Cosine / WSD、AdamW 动量被当作常识，没有解释 epoch 是什么、为什么要 warmup。 | 中 | epoch = 把全部数据再过一遍；warmup = 学习率从 0 慢慢升到峰值，避免一开始步子太大；WSD 标为进阶可选。 |
| 2.4 评测体系与工程高频踩坑清单（`ch2-eval-pitfalls`） | 清单偏部署细节（`max_tokens`、Schema 序列化、`npu_fusion_attention`），缺少“为何验证集 loss 和工具调用成功率会脱节”的动机。 | 低 | 开头用第 1 章交叉熵打比方：“JSON 少一个括号，对平均 loss 的影响很小，但整次调用就失败了”，再列清单；昇腾提示标为可选。 |

## 第 3 章 SFT 数学原理与本质

亮点：3.2 的“扶着助步车骑车 vs 真实上路”寓言与 Teacher Forcing / Exposure Bias 对应得很清楚。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 3.1 交叉熵、最大似然估计与前向 KL 散度（`ch3-mle-kl`） | 公式中的 $\mathcal{M}$、$\mathcal{D}$、$\mathbb{E}$、$\lvert\mathcal{M}\rvert$ 没有逐个白话说明，也没有数字例子。 | 高 | 用“user + assistant 共 8 个 Token，其中 3 个属于 $\mathcal{M}$”的例子，手算一项 $-\log P_\theta$ 如何进入平均 loss。 |
| 3.1（`ch3-mle-kl`） | MLE、NLL 以缩写出现，没有先说明它们和第 1 章平均交叉熵是同一件事。 | 中 | 首段写明：“最小化 NLL = 最大化似然 = 第 1 章只在回答部分计算的交叉熵”。 |
| 3.1（`ch3-mle-kl`） | 前向 KL $D_{\mathrm{KL}}(P_{\mathrm{data}} \parallel P_\theta)$ 突然出现，还对比了反向 KL 与 Mode-Covering，读者从没学过 KL。 | 高 | 增加 $p=[0.5,0.5]$、$q=[0.9,0.1]$ 的两点分布手算；一句话说明前向 KL 惩罚“数据里有、模型却给接近 0 概率”的情况，反向 KL 放进延伸阅读。 |
| 3.2 Teacher Forcing、暴露偏差与模仿局限（`ch3-teacher-forcing-exposure`） | 交互组件只说“对比训练与推理”，没提示观察误差从哪一步开始累积。 | 中 | 描述写清：“注意推理轨从第几步开始偏离标准轨，之后偏差怎样越滚越大”。 |
| 3.2（`ch3-teacher-forcing-exposure`） | DAgger、Ross et al.、$O(\epsilon T^2)$ 一句带过，坡度过陡。 | 中 | 移到“深入”提示框；正文只保留寓言结论：开环误差会放大，SFT 不教纠错。 |
| 3.2（`ch3-teacher-forcing-exposure`） | 提示框出现 Online RL / GRPO，读者会以为自己已经学过。 | 中 | 改为“后面的 RL 章节会讲：让模型自己写回答再打分”，GRPO 加“见第 6 章”。 |
| 3.3 灾难性遗忘与分布偏移控制（`ch3-forgetting`） | Perplexity、C-Eval / IFEval、TIES / SLERP、Mode Collapse 没有定义就当作监控指标和手段。 | 中 | PPL 一句话：“模型对通用文本有多困惑，越高越懵”；Model Merging 简化为“把 SFT 前后权重按比例混合”，配一个 $\alpha = 0.1$ 的例子。 |
| 3.3（`ch3-forgetting`） | 第 4 条直接写 $\beta D_{\mathrm{KL}}(\pi_\theta \Vert \pi_{\mathrm{ref}})$，$\pi$、$\pi_{\mathrm{ref}}$、$\beta$ 在本章没有建立。 | 高 | 两句话映射：策略 = 模型给下一个 Token 的概率；$\pi_{\mathrm{ref}}$ = 冻结的 SFT 副本；$\beta$ = 偏离惩罚力度，详见第 5 章。 |

## 第 4 章 RL 端到端全流程

亮点：4.1 的训小狗寓言和 SFT 的对比很鲜明；4.2 的车端四层奖励与第 2 章的工具调用数据前后呼应。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 4.1 训小狗的艺术与 RL 系统里的四大角色（`ch4-fable-roles`） | 寓言把“没叼到就什么都不给”标成 **Advantage 对比**，和后文 $A = R - b$（相对基线）不一致。 | 中 | 改成“没叼到不给奖 = 稀疏奖励”；Advantage 留到 5.2，或写成“稍后会用的相对好坏分”。 |
| 4.1（`ch4-fable-roles`） | 角色表一次列出 GAE、PPO、GRPO、RLOO、REINFORCE++、ReMax、DAPO，等于一整墙没解释的缩写。 | 高 | 表后加一列“初学者只需记住”：Actor = 正在改的模型，Ref = 锁住的 SFT 副本，Reward = 打分器；算法名改为“第 5、6 章展开”。 |
| 4.1（`ch4-fable-roles`） | Critic、$V_\phi$ “预测期望回报”没有解释价值是什么、和标量奖励有何区别。 | 高 | 用小狗例子：Critic 估计“从现在这个姿势继续下去，大概还能拿几分”；再一句话对比 GRPO 为何不需要 Critic。 |
| 4.2 奖励工程（`ch4-reward-design`） | Bradley-Terry 与神经网络 RM 的训练方式一笔带过，读者不知道 RM 的输入输出是什么。 | 中 | 写清 RM 输入“提示 + 回答”，输出一个分数；规则奖励则是“跑校验器得到 0 / 1 或部分分”。 |
| 4.2（`ch4-reward-design`） | 四层奖励权重 0.1 / 0.2 / 0.7 缺少合成例子。 | 低 | 给一条“JSON 少括号只得 0 分；函数名对但参数错得中间分”的加总示例。 |
| 4.3 工程架构深潜（`ch4-infra-verl`） | PagedAttention、Continuous Batching、FSDP / Megatron、`old_log_prob` / `ref_log_prob`、NCCL / HCCL / IPC 连续出现，没有“这一步数据长什么样”的叙述。 | 高 | 先画 5 步白话闭环：采样、打分、算优势、反向传播更新 Actor、把权重拷回推理引擎；专有名词放进侧边“架构词典”。 |
| 4.3（`ch4-infra-verl`） | 交互组件指向第 11 章源码和“十步动作”，没告诉读者在本章该建立什么心智模型。 | 中 | 改为“先理解训练和推理两套引擎的分工，十步细节可以跳过”。 |

## 第 5 章 RL 核心数学原理

亮点：5.2 的“班主任按超出平均分发奖学金”寓言对 Advantage 的直觉很好；5.1 把 Token 生成映射到 MDP 的 bullets 结构清晰。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 5.1 大模型的 MDP 建模与策略梯度定理（`ch5-mdp-pg`） | 标为入门，但 MDP 和马尔可夫性没有白话定义，只有 State / Action 对照表。 | 中 | 补一句：“下一个状态只取决于当前状态和动作；在大模型里，状态就是已经生成的全部 Token”。 |
| 5.1（`ch5-mdp-pg`） | REINFORCE 公式里的 $\nabla_\theta$、$\sum_{t=1}^{\lvert y \rvert}$ 没有和第 1 章的梯度挂钩，也没有数值演示。 | 高 | 设回答只有 2 个 Token、$R = 1$，用假的 $\log\pi_\theta$ 数值展示“正回报就推高这两个 Token 的概率”，并点明和第 1 章交叉熵相比只多乘了一个 $R$。 |
| 5.2 Baseline、Advantage 与 GAE（`ch5-baseline-gae`） | explanation 突然引入 $Q(s_t,a_t)$、$V(s_t)$、TD 误差 $\delta_t$、GAE 与 $\lambda$，正文都没定义。 | 高 | 先定义 $V$ = “从这个前缀开始的平均得分”，$Q$ = “选了这个动作之后的得分”；GAE 可以延后，正文保留寓言里的 $A = R - b$ 和一个“90 分对 98 分”的班级例子。 |
| 5.2（`ch5-baseline-gae`） | 无偏性证明整段呈现，和寓言的“平均分”动机脱节。 | 中 | 证明移入折叠的深入提示框；正文只保留一句直觉：“减去一个和当前动作无关的数，不会改变梯度的期望”。 |
| 5.3 重要性采样与 PPO 裁剪机制（`ch5-is-clipping`） | 重要性比 $r_t(\theta) = \pi_\theta / \pi_{\mathrm{old}}$ 有叙述，但没有算例，也没说 $\varepsilon$ 的典型取值。 | 中 | 加三行算例：$\pi_{\mathrm{old}} = 0.01$、$\pi_\theta = 0.1$ 时 $r = 10$；$\varepsilon = 0.2$ 时裁剪区间是 [0.8, 1.2]。 |
| 5.3（`ch5-is-clipping`） | 交互组件写“观察梯度安全归零区”，没说明 A > 0 和 A < 0 时裁剪行为的差别。 | 中 | 描述补一句：“A > 0 时 r 再大也不再加分；A < 0 时 r 再小也不再加倍惩罚”。 |
| 5.4 深入视角：KL 估计器与 Reward Hacking 防护（`ch5-kl-hacking`） | $k_1$、$k_2$、$k_3$ 三条公式没有共用的数值例子。 | 高 | 设 $\pi_\theta = 0.2$、$\pi_{\mathrm{ref}} = 0.1$，用一张两行表对比三个估计器的取值和能否为负，再对应 PPO / GRPO 的工程选择。 |
| 5.4（`ch5-kl-hacking`） | Goodhart's Law、Exact Multiset Match 没有中文白话。 | 低 | 首句写：“指标一旦变成优化目标，就会被钻空子”；Multiset 写成“调用的工具集合必须完全一致，不能多也不能少”。 |
| 5.4（`ch5-kl-hacking`） | 小节标题里的 `$k_1/k_2/k_3$` 在页面标题和右侧目录中显示为原始文本。 | 低 | 标题改用纯文本 `k1/k2/k3`，或者让小节标题也走 RichText 渲染。 |

## 第 6 章 主流 RL 与偏好对齐算法全景

亮点：6.1 寓言把“组采样 + 相对基线”讲得形象；各算法卡片有直觉、伪代码和选型建议；6.4 对 RLHF / RLAIF / RLVR 奖励来源的对比很实用。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 6.1 组内相对评分直觉与全家族对比矩阵（`ch6-overview-fable`） | 寓言要点一口气点到 DAPO、Dr.GRPO、GSPO，本节没解释它们各自解决什么问题。 | 中 | 加两三句对照：DAPO = 丢掉全对或全错的组；Dr.GRPO = 不再除以 std(R)；GSPO = 整条序列一起裁剪；并链到 6.3。 |
| 6.1（`ch6-overview-fable`） | 两个交互组件只有技术描述，没说先点哪个、颜色和数值代表什么。 | 中 | 各加 3 条观察清单，例如“先固定一组 5 条得分，对比除以 std(R) 前后哪条轨迹的权重被放大”。 |
| 6.1（`ch6-overview-fable`） | 矩阵筛选标签 Critic-Free、Ref-Free、offline 偏好没有词汇表，读者不知道 Ref-Free 对显存意味着什么。 | 中 | 在 6.1 开头加 4 行术语表：Ref = 冻结的参考策略；Ref-Free = 训练时不需要再跑一次参考模型前向。 |
| 6.2 经典奠基与离线偏好家族（`ch6-ppo-dpo-family`） | DPO 公式直接用 `log σ(...)` 和“闭式最优解”，没说 σ 是 Sigmoid，没回扣第 4 章 Bradley-Terry，也没有 $(x, y_w, y_l)$ 的数值例。 | 高 | 开头补半段偏好数据和 BT 的直觉；公式旁标注 $\sigma(z) = 1/(1+e^{-z})$；用假的 log 概率手算一项 $\log\sigma(\beta \cdot \text{margin})$。 |
| 6.2（`ch6-ppo-dpo-family`） | KTO 公式含 $\lambda_y$、$z_0$、$\sigma(\beta(r_\theta - z_0))$，看不出“单条点赞 / 点踩”怎样进入损失。 | 高 | 每个符号一句中文；配一个“只有点赞、没有配对”的迷你批次例子，说明 $z_0$ 用批内均值锚定。 |
| 6.3 组采样与现代无 Critic 在线 RL 前沿（`ch6-group-online-family`） | GSPO 的序列级重要性比 $s_i(\theta)$（几何平均）没有口语拆解和数值例，和 PPO 的 Token 级 $r_t$ 对比不直观。 | 高 | 用 3 个 Token 的假 log 比率算一次 $s_i$：先平均 log 比率，再取 exp，整条序列共用一个裁剪。 |
| 6.3（`ch6-group-online-family`） | DAPO 部分出现 Clip-Higher、熵塌缩（Entropy Collapse）、CoT，没解释熵塌缩是什么。 | 中 | 一句话定义熵塌缩：输出分布过尖，探索性的词概率被压没；CoT 首次出现写“长思维链”。 |
| 6.4 RLHF vs RLAIF vs RLVR（`ch6-paradigms-cockpit`） | 诚实声明里“$k_1$ / $k_3$ 放在 Reward 还是 Loss”默认读者记得 5.4 的符号。 | 中 | 加脚注回顾：$k_1$ 常作逐 Token 奖励修正，$k_3$ 常作非负的 KL 损失项，见 5.4。 |

## 第 7 章 训练中的软硬结合与分布式系统

亮点：7.1 的图书馆与书桌寓言把 HBM 和片上缓存解释到位；7.2 的 16Ψ 字节静态显存账本清晰。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 7.1 HBM vs SRAM / 昇腾 UB（`ch7-hbm-sram-fable`） | 要点里的 Arithmetic Intensity、FLOPS 没有中文定义就下结论“算力增长快于带宽”。 | 中 | FLOPS = 每秒浮点运算次数；算术强度 = 计算量 ÷ 访存量，低于某个阈值就被带宽卡住。 |
| 7.1（`ch7-hbm-sram-fable`） | 对照表堆砌 SM、MMA、MTE、Ascend C Tiling 等，入门小节没有“先读哪几行”的指引。 | 中 | 表前加导读：初学者只对照“矩阵计算单元 / 片外主存 / 软件栈”三行，其余可以稍后再看。 |
| 7.2 显存四大家族账本与交互式内存计算器（`ch7-memory-calculator`） | 计算器描述出现 ZeRO 阶段、3D 并行、Full / LoRA / GRPO，本节正文都没定义，读者不会用旋钮。 | 高 | 正文末加短段：LoRA = 只训练低秩补丁；ZeRO = 把优化器状态等分片到多张卡；并指向 7.3。 |
| 7.3 分布式并行、ZeRO/FSDP 与集合通信（`ch7-parallel-zero-collectives`） | DP / TP / PP / CP 四个缩写一张表讲完，没说明为什么 TP 必须放在机内，也没和第 1 章 Transformer 的权重对应。 | 高 | 用“8B 模型、8 张卡”画一张示意图：TP 按列切注意力权重，DP 切 batch，每种并行各写一行通信成本直觉。 |
| 7.3（`ch7-parallel-zero-collectives`） | All-Reduce 通信量 $2\frac{N-1}{N}S$ 没解释 S、N，也没有小数字例。 | 中 | S = 张量字节数，N = 卡数；例如 N = 4、S = 1 GB 时，每张卡约收发 1.5 GB。 |
| 7.3（`ch7-parallel-zero-collectives`） | 提示框里 PagedAttention、Sleep Mode、RoCE、RDMA、GM-to-GM 首次出现且无解释。 | 中 | 每个术语一句中文；PagedAttention 写“见 9.3”；Sleep Mode 写“训练和推理分时复用同一张卡的显存”。 |
| 7.3（`ch7-parallel-zero-collectives`） | 1F1B、Interleaved、Bubble 只在括号里带过，读者不懂“气泡”是 GPU 空转等待。 | 低 | 用 4 个 stage 的时间条示意气泡占比，再说明 1F1B 如何靠穿插 micro-batch 缩小气泡。 |
| 7.2 / 7.3 交互组件（`memory-calculator`、`zero-sharding`） | 缺少“从 ZeRO-1 拖到 ZeRO-3 时观察权重是否还在每张卡上全量复制”的引导。 | 低 | 每个组件加 2 条“先看什么、再看什么”。 |

## 第 8 章 Qwen 模型文件夹与 Chat Template 沙盒

亮点：特殊 Token 速查表非常贴近踩坑场景；8.2 把 chat_template 拆成四个逻辑段很清楚；8.3 的视觉 Token 与 28×28 对齐规则很具体。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 8.1 逐文件透视（`ch8-folder-overview`） | 开篇罗列 Hugging Face、ModelScope、vLLM、ModelArts，没说明它们分别是模型托管、训练平台还是推理引擎。 | 中 | 加一行角色说明，并写明“本章文件格式与引擎无关”。 |
| 8.1（`ch8-folder-overview`） | `safetensors` 出现在章节标签里，8.1 正文却没解释，直到 8.3 才部分提到。 | 中 | 8.1 加一句：safetensors 是不能执行任意代码的权重容器，对比旧的 `.bin`。 |
| 8.1（`ch8-folder-overview`） | 速查表写“Hermes 解析器捕获 `<tool_call>`”，没说明 Hermes 是推理服务端的解析器名字。 | 中 | 括号注明“推理服务里的 parser 名称，不是新 Token”，并链到 9.4。 |
| 8.2 逐行精读 Qwen3 chat_template Jinja 源码（`ch8-jinja-line-by-line`） | 默认读者会读 Jinja2，直接出现 `ns.last_query_index`、`\| tojson`、`messages[::-1]`。 | 高 | 先给三轮假 messages 渲染前后的对比，说明“模板就是把对话列表拼成一条字符串”；再解释 `ns` 是 Jinja 的命名空间变量。 |
| 8.2（`ch8-jinja-line-by-line`） | ChatML、`enable_thinking` 只有工程向描述，没强调“训练时的模板必须和推理时一致”。 | 中 | 用提示框强调训推一致；`add_generation_prompt` 白话为“在末尾补上 assistant 开头，让模型接着写”。 |
| 8.3 深入多模态（`ch8-multimodal-vl`） | `merge_and_unload()`、`tie_word_embeddings`、`torch_dtype` 默认读者会 LoRA 合并。 | 中 | 列 3 步清单：合并权重、拷贝五类 json、用同一个 tokenizer 试编码；`tie_word_embeddings` 链回 1.2 的“输入输出共用一张表”。 |
| 8.3（`ch8-multimodal-vl`） | M-RoPE 讲 T / H / W 三维位置，没有衔接第 1 章的一维 RoPE。 | 中 | 一句对比：文本 RoPE 只按序列位置转角度；M-RoPE 把旋转维度分成三组，分别按时间、高、宽转。 |
| 8.3（`ch8-multimodal-vl`） | 提示框里 TTFT、KV Cache 与 GRPO G=8 耦合，TTFT 要到第 9 章才定义。 | 低 | TTFT 括注“首 Token 延迟，见 9.1”。 |

## 第 9 章 大模型推理全细节

亮点：9.1 对 Prefill 与 Decode 的计算特性对比清楚，KV 公式附了符号说明；9.2 的采样流水线结构完整。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 9.1 Prefill vs Decode 与 KV Cache（`ch9-prefill-decode-kv`） | GEMV、Compute-Bound、Memory-Bandwidth Bound 没有中文，也没和第 7 章的“书桌”比喻挂钩。 | 中 | 中文对照“矩阵乘向量 / 算力受限 / 带宽受限”，并写“延续 7.1 的书桌比喻”。 |
| 9.1（`ch9-prefill-decode-kv`） | KV Cache 公式有符号说明，但没有代入 Qwen3-8B 典型参数的数值算例。 | 中 | 手算一例：36 层、8 个 KV 头、head_dim 128、BF16、序列 4096、batch 8，得出多少 GB。 |
| 9.2 采样策略与 Stop Tokens（`ch9-sampling-stop`） | Min-p 写得较简略，初学者难以和 Top-p 区分。 | 低 | 用同一组概率，对比 Top-p = 0.9 和 Min-p = 0.05 × p_max 各自保留哪些候选。 |
| 9.3 吞吐加速器（`ch9-batching-paged-spec-quant`） | Chunked Prefill、APC（Automatic Prefix Caching）一句带过，没解释为何能避免长 prompt 饿死 decode。 | 中 | 画一条时间线：长 prefill 切块后与 decode 步交替执行；APC = 相同 system 前缀的 KV 页共享。 |
| 9.3（`ch9-batching-paged-spec-quant`） | 量化表里 AWQ、GPTQ、Hessian、W4A16、SmoothQuant 前面没有“量化是什么”的入门句。 | 高 | 表前两句话：量化 = 用更少的位数存权重或激活，换显存和速度；W4A16 = 权重 4 位、激活 16 位；Hessian 括注“衡量误差敏感度的二阶导数”。 |
| 9.3（`ch9-batching-paged-spec-quant`） | EAGLE-1/2/3、`d2t`、Training-Time Test 提示框信息过密，没先说清和标准投机采样的区别。 | 中 | 首句对比：标准做法需要另一个小模型；EAGLE 在大模型顶上加一个草稿头；其余作为延伸阅读。 |
| 9.4 Tool-Calling 解析、流式输出与约束解码（`ch9-tool-parsing`） | CFG、xgrammar、Outlines、约束解码没有定义，读者不懂“把 logits 掩成 −∞”如何由 JSON Schema 得来。 | 高 | 用极简 JSON 演示：每一步只允许合法的下一个字符（比如开头只能是 `{`），其他候选的 logit 设为 −∞，正好复用第 1 章因果掩码的思路；xgrammar / Outlines 只是实现库。 |
| 9.4（`ch9-tool-parsing`） | ReAct 与 `stop=["</tool_call>"]` 同句出现，没解释 ReAct。 | 低 | 一句话：ReAct = “先想一步、再调用工具、看结果再想”的多轮循环。 |

## 第 10 章 System One 判断模型全解

亮点：10.1 的急诊分诊寓言与“开源 vs 闭源核实边界”提示框清晰；10.5 对三类 RLCD 的纠偏实用；10.6 的评测纪律和来源清单很诚实。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 10.1 System One 判断模型（`ch10-system-one-fable`） | 读完第 9 章推理后突然进入 Jev / TypeSafe，缺少与工具解析、座舱门控的衔接动机。 | 高 | 首段加三四句：对照第 9 章“生成 JSON + 约束解码”的局限，说明什么时候用 System Two 慢慢写、什么时候用 System One 一步判断。 |
| 10.1（`ch10-system-one-fable`） | 对比表直接出现“Cross-Encoder / NLI 重排器”，没解释 NLI 和 Cross-Encoder。 | 高 | 表前脚注：NLI = 判断两句话是否蕴含；Cross-Encoder = 把查询和候选拼在一起，一次前向打分。 |
| 10.1（`ch10-system-one-fable`） | 表内写“改 `questions` / `criteria`”，但 `criteria` 要到 10.2 才定义。 | 中 | 表下给一行示例 `criteria = {"A": "…", "B": "…"}`，并指向 10.2。 |
| 10.2 三大核心原语与概率校准曲线（`ch10-primitives-calibration`） | Brier / ECE 公式中的 $p_{ik}$、$\mathbf{1}[y_i = k]$、$\mathrm{acc}(B_b)$、$\mathrm{conf}(B_b)$ 没有逐项白话。 | 中 | 公式下增加 3 个样本、2 个类别、2 个分桶的迷你手算，并一句话说明可靠性图怎么读。 |
| 10.2（`ch10-primitives-calibration`） | 同节连续出现 NLL、Reliability-Resolution 分解、LBFGS，术语墙过高。 | 高 | 先给“校准路线图”三步：算 NLL / Brier，画可靠性图，用校准集拟合温度 $T$；LBFGS 括注“一种数值优化器，这里当黑盒即可”。 |
| 10.3 架构模式与 Bayes 风险门控（`ch10-patterns-routing`） | Risk-Coverage / AURC 只有一句，没解释 Coverage 和 Selective Risk。 | 中 | 加两句定义，并给“只自动处理置信度最高的 70% 样本时错误率是多少”的数字例。 |
| 10.3（`ch10-patterns-routing`） | 车端例子里 ASR 和“幂等 `action_id`”没有白话。 | 低 | ASR 括注“语音转文字”；幂等 ID = 防止同一条指令被重复执行。 |
| 10.4 底层原理剖析（`ch10-principles-comparison`） | 三条技术路线（`[MASK]`、Set Attention、LitJev）是一大段源码级叙述，缺总览；ModernBERT、mmBERT、Banking77 首次出现无注释。 | 高 | 段首加一张三行对照表（输入形态 / 是否双向注意力 / 是否需要逐 Token 生成）；库名括注“开源 BERT 系编码器”“77 类银行意图分类基准”。 |
| 10.5 训练配方与三类 RLCD（`ch10-training-rlcd-laya`） | Proper Scoring 公式里的 Log Score、Spherical、RPS、$\mathrm{CDF}_q(k)$ 没有符号表。 | 高 | 公式前加符号表（$q$ = 预测分布，$y$ = 真实标签，RPS = 有序档位的累计概率得分），并用 3 档打分做一次数值例。 |
| 10.5（`ch10-training-rlcd-laya`） | 约 200 行的 `jev_system_one.py` 只有验证命令说明，缺阅读顺序。 | 中 | 代码前列 4 步阅读指引（置信度函数、前向、训练、温度缩放）并标出对应函数名。 |

## 第 11 章 verl 与 LLaMA-Factory 训练全流程

亮点：全章“已验证 / 推断 / 未验证”分级扎实；11.3 的 E1 至 E12 与 11.7 的 GRPO 玩具表可以对照源码；11.8 的证据审计矩阵很好地避免了“把博客当实测”。

| 小节 | 问题 | 严重度 | 建议修复 |
| --- | --- | --- | --- |
| 11.1 全局地图（`ch11-fable-overview`） | 标为入门的寓言一次堆出 TransferQueue、AgentLoop、sleep_replicas、CUDA IPC、balance_batch、old_log_prob 等，没有对应定义。 | 高 | 寓言后加“名词秒懂”小表（中文一句话 + 指向 11.4 至 11.6 的小节）；或者寓言里先用中文占位，技术名放到映射卡片。 |
| 11.1（`ch11-fable-overview`） | 框架版本演进表含 DataProto、USE_V1、CustomSeq2SeqTrainer，像一份 changelog，没有阅读建议。 | 中 | 表头下写：入门只看“训练主入口”和“在本章的位置”两列，其余当查阅索引。 |
| 11.2 LLaMA-Factory 端到端（`ch11-lf-callchain-data`） | 标为入门，实际是四层调用链 + 六层数据表，缺一张“命令行到六层流水线”的总览图。 | 高 | bullets 前放一张六层流程图，并写“第一次学请跟着交互组件 `lf-data-pipeline` 从第 0 层点到第 3 层”；或把本节等级改为进阶。 |
| 11.2（`ch11-lf-callchain-data`） | `neat_packing` / 4D 块对角注意力只说“防泄漏”，没展示为什么不能互看。 | 高 | 画一个两条短序列的掩码矩阵：块外 −∞、块内因果，复用第 1 章因果掩码热力图；与 2.2 的 Packing 讲解合并引用。 |
| 11.2（`ch11-lf-callchain-data`） | 六层表列出 Alpaca / ShareGPT / OpenAI 三种格式，却没有最小 JSON 片段。 | 中 | 每种格式各附 5 到 10 行样例，并标注 `dataset_info.json` 里 `columns` / `tags` 如何映射。 |
| 11.4 verl 架构拆解（`ch11-verl-architecture`） | 首次出现 Hydra、`@hydra.main`、`config/ppo_trainer.yaml`，没说明 Hydra 是什么。 | 高 | 一句话：Hydra = “YAML 配置 + 命令行覆盖”的框架；示例 `algorithm.adv_estimator=grpo` 如何覆盖默认值。 |
| 11.4（`ch11-verl-architecture`） | Placement Group、WorkerDict、`dispatch_mode=Scatter/Gather` 默认读者熟悉 Ray，没有和第 4 章四角色搭桥。 | 高 | 画一张“CPU 上的 Driver、每张卡一个 WorkerDict、再分出 Actor / Rollout / Ref 视图”的图，标注对应第 4 章的哪个角色。 |
| 11.5 V1 训练主循环解剖（`ch11-verl-step-loop`） | `_step_once` 十步挤在长段落里，文中没有编号总览。 | 中 | 在交互组件后插一个固定的 1 到 10 列表，每步写一句“输入是什么、输出是什么”。 |
| 11.7 GRPO 数值推演与日志指标（`ch11-grpo-config-metrics`） | 日志表出现 `perf/mfu/actor`（MFU）、`pg_clipfrac`，没有解释。 | 中 | 表前加指标小词典：MFU = 实际算力占峰值 FLOPS 的比例；pg_clipfrac = PPO 裁剪被触发的比例。 |
| 11.7（`ch11-grpo-config-metrics`） | DAPO Dynamic Sampling 过滤“全同组”只有一句，忘了第 6 章的读者会懵。 | 中 | 链回第 6 章，并一句话说明“组内奖励全相同则优势全为 0，这组样本没有学习信号，需要补采”。 |

## 建议的修复优先级

按“影响读者人数 × 卡住程度 ÷ 修改成本”排序，前十项建议优先处理：

1. **第 2 章开头新增“训练工程名词小卡片”**（LoRA、BF16、ZeRO、epoch、warmup、AdamW），其余章节链回这里。一处修改，惠及第 2、3、7、8、11 章。
2. **3.1 补 KL 散度与 masked NLL 的手算例子**，打通“第 1 章交叉熵 → SFT → KL”这条主线。
3. **第 4、5 章理顺 RL 概念顺序**：4.1 修正寓言里的 Advantage 用法，并把算法名墙改成“只需记住三个角色”；5.2 先定义 V、Q，再讲 GAE。
4. **5.1 补 REINFORCE 两 Token 数值演示**，点明它和交叉熵只差一个乘数 $R$。
5. **6.2 的 DPO 补 Sigmoid、Bradley-Terry 衔接和一项手算**，KTO 补符号说明。
6. **Packing / 跨样本隔离用一张两序列掩码图讲一次**，2.2 与 11.2 共同引用。
7. **11.1、11.2 降低入门门槛**：加名词秒懂表和六层流程图，或把 11.2 改为进阶。
8. **7.2 计算器前补 ZeRO / LoRA 一句话定义**，并把 7.3 的 DP / TP / PP 配一张“8 张卡”示意图。
9. **9.3 量化和 9.4 约束解码各补两句入门总览**，约束解码复用第 1 章“掩码设为 −∞”的直觉。
10. **所有交互组件补 2 到 3 条“观察清单”**，并顺手修复 5.4 小节标题的原始公式显示问题。
