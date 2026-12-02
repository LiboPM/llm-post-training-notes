import type { InterviewQuestion } from '../types'

export const AGENT_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q-agent-loop',
    topic: 'agent',
    title: '单 Agent 的 runtime loop 是什么？如何避免无限循环？',
    difficulty: '进阶',
    sources: ['tx-mst-2', 'by-nc-8', 'tx-nc-3'],
    spoken:
      '一个最小循环是：观察（拼装上下文与工具返回）→ 决策（模型输出思考与工具调用）→ 执行（schema 校验、权限检查后调用工具）→ 验证（判断状态是否前进、是否达成终止条件），然后回到第一步。防无限循环靠多重限制：最大步数、最大 token、最大耗时、单工具最大调用次数、相同参数重复调用检测、状态哈希无变化检测、失败类型熔断。触发后不要直接把最后一次输出当答案，而是重规划、换工具、缩小问题范围或明确失败转人工。',
    deep: [
      '每一轮都应产生“可验证的状态变化”：新增证据、完成子任务、改变外部系统状态或缩小候选集；没有变化就应判定为无进展。',
      '工程上要把状态机放在程序侧而不是 prompt 侧：模型负责在允许的动作空间内决策，程序负责状态流转、超时、重试、幂等与终止。',
    ],
    followups: ['什么该做成 tool，什么该做成 skill 或 subagent？', '失败重试如何保证幂等？', '如何记录可观测的 trace？'],
    pitfalls: ['只靠 prompt 约束轮数；没有幂等控制就并行调用有副作用的工具。'],
    related: ['inference#ch9-tool-parsing', 'rl-flow#ch4-reward-design'],
  },
  {
    id: 'q-agent-rl-reward',
    topic: 'agent',
    title: '多轮对话 / Agent 做 RL 时 reward 怎么设计？工具调用失败、参数错误怎么计分？',
    difficulty: '深入',
    sources: ['by-mds-1', 'al-ms-1', 'by-nc-3', 'by-mds-2'],
    spoken:
      '把奖励分三层：主奖励是轨迹级的任务是否真的完成，最好由环境或验证器判定，而不是模型自称完成；第二层是过程奖励——正确澄清、选对工具、参数 schema 合法、读懂返回后更新计划、失败后能恢复，权重要小且有上限；第三层是成本与安全惩罚——无效轮次、重复调用、编造工具结果、越权操作、超预算。工具调用失败要区分“可恢复”（重试、换参数，轻微扣分）与“不可恢复”（如实说明并终止，不扣太重，否则模型会学会硬撑）；参数错误按 schema 不合法、语义不匹配分级扣分。',
    deep: [
      '信用分配：轨迹级奖励要落到 token，常见做法是整条轨迹共享优势（GRPO 风格），或对每个 turn/step 给过程奖励后做折扣回传；只对 assistant 生成的 token 计损失，工具返回的 token 要 mask 掉。',
      '防止“拖长对话刷分”：显式加入轮次、token、工具调用成本项，并在评测里看平均有效轮次与无效工具率，而不是只看成功率。',
      '评测切片：长对话、工具异常、信息缺失、权限受限、目标变更等分桶看真实成功率、误成功率、恢复失败率。',
    ],
    followups: ['轮次惩罚会不会让 Agent 不敢澄清？', '如何识别成功率虚高？', '用户模拟器过拟合怎么办？'],
    pitfalls: ['相信模型自报完成；过程奖励权重过大；只看平均 reward。'],
    related: ['rl-flow#ch4-reward-design', 'rl-principles#ch5-kl-hacking'],
    interactive: 'rl-loop',
  },
  {
    id: 'q-function-call-data',
    topic: 'agent',
    title: 'Function Call 的训练数据怎么构建？负样本和难例怎么造？',
    difficulty: '进阶',
    sources: ['by-mds-2', 'by-nc-8'],
    spoken:
      '一条完整样本要包含：用户请求、可用工具列表与 schema、工具调用（名称 + 参数）、工具返回、以及基于返回的最终回答；多轮要保留 action-observation 轨迹。数据分三类：正样本覆盖常规场景；负样本教“什么时候不调用”——闲聊、信息不足要澄清、权限不足要拒绝；难例是关键——相似工具混淆、必填参数缺失、枚举值/单位/日期边界、口语化与模糊地名、工具超时与空结果。来源是合成数据 + 真实日志 + 规则生成的边界样本 + Bad Case 回流，形成闭环。',
    deep: [
      '训练目标要覆盖“拿到工具结果之后怎么用”，否则模型只会生成调用 JSON 却不会整合结果。',
      '错误样本不要直接作为训练目标，而应以对比形式（偏好对、纠错轨迹）出现，否则会污染格式。',
      '评测：工具选择准确率、参数精确/语义匹配率、schema 通过率、执行成功率、无必要调用率、任务成功率。',
    ],
    followups: ['SFT 和 GRPO 在工具调用上的分工？', '工具很多时如何做分层路由？', '如何避免模型滥用工具？'],
    pitfalls: ['只训练 JSON 格式，不训练结果使用；缺少“不调用”的样本。'],
    related: ['sft-flow#ch2-data-template', 'inference#ch9-tool-parsing', 'qwen-folder#ch8-jinja-line-by-line'],
    interactive: 'chat-template-renderer',
  },
  {
    id: 'q-agent-memory',
    topic: 'agent',
    title: 'Agent 的长期记忆与短期记忆怎么区分和维护？上下文压缩何时触发？',
    difficulty: '进阶',
    sources: ['tx-nc-3', 'al-ms-1', 'tx-mst-2'],
    spoken:
      '短期记忆是当前任务窗口内的对话与工具观测，随任务结束失效；长期记忆是跨会话仍然有用的事实、偏好与技能，需要显式抽取、去重、加时间戳并支持更新与失效。维护上长期记忆通常不是原文存储，而是摘要化/结构化后入库，检索时按相关性召回而不是全量塞进上下文。压缩触发一般按上下文占用阈值、轮次阈值或任务阶段切换；要评估压缩的信息损失——保留决策相关的事实、约束与未完成项，丢弃冗余寒暄与重复工具输出，并用“压缩前后任务成功率”来验证阈值。',
    deep: [
      '过时信息的处理往往比压缩更重要：同一事实的新旧版本要能覆盖，否则模型会引用过期结论。常见做法是带时间戳与来源，检索时偏好最新。',
      '检索式记忆优于“淘汰”：与其 FIFO 丢弃，不如下沉到向量库/结构化存储，需要时召回。',
    ],
    followups: ['压缩与检索如何取舍？', '为什么删除部分上下文后仍可能命中 KV 前缀缓存？', '记忆写入由谁触发？'],
    pitfalls: ['把长期记忆当成“全量历史”；FIFO 淘汰丢掉关键约束。'],
    related: ['inference#ch9-prefill-decode-kv', 'inference#ch9-tool-parsing'],
    uncertain: '面经里出现的“Claude Code 三层压缩 / MicroCompact”等说法来自候选人复述，本站无法核实其为厂商官方术语，仅作为思路参考。',
  },
  {
    id: 'q-agent-paradigm',
    topic: 'agent',
    title: 'ReAct、Plan-and-Execute、Reflection 几种范式的差异与适用场景？',
    difficulty: '进阶',
    sources: ['tx-nc-1', 'by-nc-6'],
    spoken:
      'ReAct 是“边想边做”：每步思考后立即行动并观察，适合环境反馈密集、路径不确定的任务，缺点是容易绕路、步数多。Plan-and-Execute 先整体规划再分步执行，步数可控、便于并行和审批，适合流程相对确定的长任务，缺点是计划一旦错了纠偏慢，需要重规划机制。Reflection 是在执行后让模型自评并修正，能提升质量但依赖自评可靠性，容易自我说服，最好配合外部验证器。实践中常混用：先粗规划，执行时用 ReAct，关键节点加反思与校验。',
    deep: [
      '选择标准：环境是否可验证、单步成本、是否需要人工审批、失败代价。高风险操作应走“计划 + 审批 + 执行 + 校验”的 SOP，而不是让模型自由循环。',
      '无论哪种范式，终止条件、预算与可观测 trace 都要由程序保证。',
    ],
    followups: ['自评为什么不可靠？怎么补？', '多 Agent 编排何时优于单 Agent + 工具？'],
    pitfalls: ['把范式当银弹，不谈验证与终止。'],
    related: ['rl-flow#ch4-reward-design', 'inference#ch9-tool-parsing'],
  },
  {
    id: 'q-vlm-arch',
    topic: 'agent',
    title: 'VLM 的典型结构与训练阶段是怎样的？投影层为什么可能成为瓶颈？',
    difficulty: '进阶',
    sources: ['tx-mst-1', 'al-nc-2', 'by-nc-7', 'al-csdn-2'],
    spoken:
      '主流是“视觉编码器 + 连接器 + LLM”三段式：ViT（常用 CLIP/SigLIP 初始化）出视觉特征，连接器（MLP 投影或 Q-Former/重采样器）把它映射到语言空间作为视觉 token，与文本 token 拼在一起送进 LLM 做自回归。训练通常分阶段：先用图文对只训连接器做模态对齐，再解冻部分或全部参数做多任务预训练，最后用指令数据做 SFT，必要时再做偏好对齐。投影层成为瓶颈，是因为它要把高维、信息密集的视觉特征压到有限数量的 token，压缩比过大或容量不足就会丢失细粒度信息（文字、小目标），表现为 OCR 与细节问答错误。',
    deep: [
      'MLP 投影简单、保留 token 数、易扩展但 token 多（长上下文压力大）；Q-Former/重采样器用固定数量的 query 压缩 token、省算力，但压缩损失大且更难训。Qwen-VL 系列采用动态分辨率，视觉 token 数随图像尺寸变化，并用 M-RoPE 处理二维/时序位置。',
      '微调时常见选择是冻结 ViT、只训连接器与 LLM，理由是视觉编码器已经很强且数据量不足以安全更新它；若任务域与预训练差异大（如医学影像），才考虑解冻。',
      '视频：帧采样策略（均匀 vs 关键帧）、时序位置编码、冗余帧去重是核心问题，均匀抽帧容易漏掉关键事件。',
    ],
    followups: ['视觉 token 远多于文本 token 时如何避免模态主导？', '高分辨率图像怎么处理？', '多模态幻觉的成因？'],
    pitfalls: ['只背三段式名词，说不出每阶段训练什么、冻结什么。'],
    related: ['qwen-folder#ch8-multimodal-vl'],
    uncertain: '各家 VLM（Qwen-VL 各版本等）的具体阶段划分与冻结策略随版本变化，请以对应技术报告为准。',
  },
  {
    id: 'q-choice-score-noul-confidence',
    topic: 'agent',
    title: 'Jev 的 Choice / Score / Noul 三类原语怎么选？为什么 Choice 常配“伴随 Noul”，Score 的置信度不能直接用 Choice 公式？',
    difficulty: '进阶',
    sources: [],
    spoken:
      '三者分别对应“无序互斥多选”（Choice）、“有序多档光谱评估”（Score）和“是/否布尔命题”（Noul）。Choice 必须搭配伴随 Noul 是为了对抗 Softmax 闭世界陷阱：Softmax 强制全选项之和为 1，就算用户输入风马牛不相及，也会硬选出最高分；与其硬塞含糊的 `"other"` 抢占概率，不如并发一个问“以上选项是否真有适用项”的 Noul 来兜底拒识。而 Score 不能套用 Choice 公式 $(p_{\\max}-1/n)/(1-1/n)$ 是因为 Score 选项有序：三档下相邻犹豫 `[0, 0.5, 0.5]` 与首尾对立 `[0.5, 0, 0.5]` 的最大概率都是 0.5，TypeSafe 用基于峰值距离的平均绝对偏差惩罚远端分散，能把后者置信度拉到 0 发出人工复核警报。',
    deep: [
      '此外还有三条契约细节：Noul 没有单独的 `confidence` 字段，概率本身就是信号（等价确定度可用 $|2p-1|$ 映射，默认不确定带常见 `[0.3, 0.7]`）；Question ID 仅归调用方代码索引，模型看不见，因此完整语义与 JSON 路径必须写进 `instructions`；同次请求内的问题互相独立，不要把有依赖的两个步骤硬塞同一次调用。',
    ],
    followups: ['如果把 `"none_of_above"` 放进 Choice 字典会发生什么？', 'Laya 开源客户段是用什么公式算 confidence 的，与 TypeSafe 官方有何差异？', '图像定位原语 `Box` 为什么同样要配一个 Noul？'],
    pitfalls: ['把 Score 当成普通无序 Choice 处理，放过了首尾两极撕裂的高风险样本。', '把核心判断条件只写在 Question ID 名字里而不写进 `instructions`。'],
    related: ['jev-system-one#ch10-primitives-calibration', 'jev-system-one#ch10-patterns-routing'],
    interactive: 'jev-primitives-vs-llm',
  },
  {
    id: 'q-bayes-gating-tool-security',
    topic: 'agent',
    title: '高风险工具（如智能座舱控车 / 资金操作）做前置概率门控时，阈值如何按风险设定？它能防住提示词注入吗？',
    difficulty: '深入',
    sources: [],
    spoken:
      '高风险动作绝不能用 0.50 或简单的 argmax 放行，而应依据 **Bayes 最小期望损失** $a^* = \\arg\\min_a \\sum_y p(y\\mid x)L(a,y)$ 设定非对称门槛——比如漏判高危动作代价 $L_{\\mathrm{FN}}=100$、语音二次确认代价 $L_{\\mathrm{confirm}}=4$，那么只要风险概率刚过 `0.04`（远低于 `0.50`）就该触发确认或拦截。更重要的是：即便采用类型化原语让 JSON 解析错误归零，也**防不住间接提示词注入**（如 Decision Hijacking `arXiv:2609.28613` 所示，外部短信或网页脏文本会偏移输出概率）；因此高危工具的真正安全边界必须是应用代码里的权限白名单、不可信字段隔离、版本校验与行车挡位联锁。',
    deep: [
      '车端多动作编排（如“关副驾窗，然后开后备箱”）：模型只提供动作与先后顺序信号，程序侧必须建立有向部分序依赖图、签发幂等 `action_id`，并在执行下一步前重新读取最新车速与挡位快照，防止检查与执行之间（TOCTOU）状态变化。',
      '上线门槛调优工具：用校准后的概率跑选择性预测 **Risk–Coverage 曲线（AURC）**，量化不同阈值下的自动处理覆盖率与剩余错误率权衡。',
    ],
    followups: ['什么叫 TOCTOU 状态过期问题？在语音控车里怎么防？', 'Companion Noul、Confidence Gating 与 Probability Routing 三层怎么串起来？', '怎么监控线上的提示词注入概率偏移？'],
    pitfalls: ['以为“不会输出多余文本”就天然免疫提示词注入。', '用模型返回的“高意图概率”跳过后台代码权限和挡位联锁检查。'],
    related: ['jev-system-one#ch10-patterns-routing', 'inference#ch9-tool-parsing'],
    interactive: 'jev-gating-routing',
  },
]
