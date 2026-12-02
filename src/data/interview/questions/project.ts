import type { InterviewQuestion } from '../types'

export const PROJECT_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q-project-contribution',
    topic: 'project',
    title: '你项目里真正和算法相关的工作是哪些？（项目拷打开场题）',
    difficulty: '入门',
    sources: ['by-ms-1', 'by-rp-1', 'tx-csdn-2'],
    spoken:
      '按“问题 → 方案 → 我的具体动作 → 量化结果 → 复盘”讲，并且只认领自己负责的部分：数据构造与配比、训练脚本与超参、评测集与指标设计、Bad Case 归因、推理部署调优等。每一条都要能往下展开到实现细节（为什么这么切数据、学习率怎么定、指标怎么算），因为面试官一定会顺着追问。把调包跑通说成算法工作、把团队成果说成个人贡献，是最容易翻车的两点。',
    deep: [
      '一个好用的结构：业务目标是什么 → 当时的瓶颈与证据（指标、Bad Case 分布）→ 你做了什么决策、为什么不选其他方案 → 收益（离线/在线、对比基线）→ 留下的问题。',
      '准备 2~3 个深度不同的版本：30 秒、3 分钟、10 分钟，面试官打断时能随时切换。',
    ],
    followups: ['这个收益怎么证明是你的改动带来的？', '如果重做一次，你会怎么改？', '方案的代价是什么？'],
    pitfalls: ['没有数字；把团队工作说成自己的；细节经不起追问。'],
    related: ['sft-flow#ch2-eval-pitfalls'],
  },
  {
    id: 'q-eval-after-finetune',
    topic: 'project',
    title: '微调完成后，你会从哪些角度评估模型效果？',
    difficulty: '入门',
    sources: ['by-ms-1', 'al-nc-2', 'tx-mst-1'],
    spoken:
      '至少三层：任务指标（领域准确率、格式合规率、工具调用成功率）、通用能力回归（防遗忘，微调前后跑同一套通用评测）、主观质量（人工或模型裁判打分，关注一致性）。此外要看 Bad Case 分布的变化、线上真实分布的表现，以及稳定性指标（不同随机种子、不同解码参数下的波动）。只报一个 accuracy 是最常见的扣分点。',
    deep: [
      '评测集构造：与训练集严格隔离并做去污染；按能力维度与难度分桶；保留一份“线上采样”集合以反映真实分布。',
      '模型裁判要校准：固定 rubric、打乱顺序消除位置偏置、与人工标注抽样对齐一致率，否则分数不可比。',
    ],
    followups: ['怎么防止评测集泄漏？', 'LLM-as-judge 的偏置怎么处理？', '离线涨了线上没涨怎么排查？'],
    pitfalls: ['没有通用回归；评测集与训练数据同源。'],
    related: ['sft-flow#ch2-eval-pitfalls'],
  },
  {
    id: 'q-badcase-attribution',
    topic: 'project',
    title: '如何判断一个 Bad Case 是数据问题、模型能力问题还是生成策略问题？',
    difficulty: '进阶',
    sources: ['by-ms-1'],
    spoken:
      '用对照实验来区分：第一，换解码策略（贪心 vs 采样、改温度、关/开思考模式），如果结果变对，多半是生成策略问题；第二，把该样本（或同类样本）加进训练集重训一小轮，如果学会了且同类泛化，说明是数据覆盖不足；第三，看模型在相似但没见过的样本上的表现，以及 pass@k——如果多次采样里有正确答案，说明能力在、稳定性不足；全都不对才判定为能力边界。还要检查 prompt/模板是否与训练一致，排除“格式不匹配”这种伪能力问题。',
    deep: [
      '批量化：把 Bad Case 按子任务、输入长度、领域术语、模态类型分桶统计，看集中在哪一类，再针对性补数据，并控制新增数据占比避免冲击其他领域。',
      '补完数据要有验证方案：同分布难例保留一部分不进训练集，用作验证。',
    ],
    followups: ['补完数据怎么验证真的修好了？', '如何构造这个对照实验？', '垂直领域 Bad Case 多怎么补数据？'],
    pitfalls: ['直接“加数据”而不做归因；忽略模板不一致。'],
    related: ['sft-flow#ch2-eval-pitfalls', 'inference#ch9-sampling-stop'],
  },
  {
    id: 'q-metric-attribution',
    topic: 'project',
    title: '业务指标上涨了，如何归因到基座、SFT、RL、Bad Case 修复还是样本分布变化？',
    difficulty: '深入',
    sources: ['tx-mst-1'],
    spoken:
      '先固定对照：同一评测集、同一解码参数、同一时间窗的流量切片。然后做消融——逐个回退变更（换回旧基座、只做 SFT 不做 RL、关掉某条规则）看指标变化；线上用 A/B 或小流量灰度隔离单一变量；同时检查分母是否变了，即样本分布漂移（新用户、新场景、季节性），用分层指标（按场景/长度/难度分桶）验证是真提升还是结构变化带来的 Simpson 悖论。最后把离线收益与线上收益对齐，差异大的地方往往是评测集不代表真实分布。',
    deep: [
      '把“变更台账”做成可追溯的：每次上线记录基座版本、数据版本、训练配置、规则变更，否则事后无法归因。',
      'Bad Case 修复的收益通常集中在特定切片，整体指标可能看不出来，要用对应切片指标验证。',
    ],
    followups: ['A/B 做不了的时候怎么办？', '如何检测样本分布漂移？'],
    pitfalls: ['一次上线改多项；只看总体均值。'],
    related: ['sft-flow#ch2-eval-pitfalls'],
  },
  {
    id: 'q-scene-datapipeline',
    topic: 'project',
    title: '场景题：从零搭建一条训练数据构造 Pipeline，你会怎么设计？',
    difficulty: '进阶',
    sources: ['by-nc-4', 'tx-mst-1', 'by-nc-7'],
    spoken:
      '我会分六段：采集（真实日志、公开数据、强模型合成、人工标注）→ 清洗（格式、去噪、安全过滤、PII 脱敏）→ 质量评估（规则 + 打分模型 + 小样本人审，给每条打质量分与能力标签）→ 去重与去污染（MinHash/SimHash 近重复、与评测集比对）→ 配比与采样（按能力维度、难度、长度分层，保留通用回放）→ 产出与回流（版本化数据集、训练后把 Bad Case 回流成新样本，形成数据飞轮）。每一环都要有可观测指标，比如各环节的保留率与抽检通过率。',
    deep: [
      '标注模型（label model）的作用是把人审能力放大：先用小批人工标注训练/校准打分模型，再用它批量打分，并定期抽检校正漂移。',
      '数据飞轮的关键是线上 Bad Case 能被自动捕获、脱敏、分类并进入待标注队列，而不是靠人工搬运。',
    ],
    followups: ['合成数据占比多少合适？', '怎么保证多样性？聚类去重怎么做？', '数据版本与训练可复现怎么保证？'],
    pitfalls: ['没有去污染；没有版本化；只讲工具不讲指标。'],
    related: ['sft-flow#ch2-data-template', 'sft-flow#ch2-eval-pitfalls'],
  },
  {
    id: 'q-scene-rl-to-business',
    topic: 'project',
    title: '场景题：如何把强化学习落到你现在的业务上？',
    difficulty: '深入',
    sources: ['by-nc-4', 'al-nc-1', 'by-rp-1'],
    spoken:
      '我会先判断三个前提：任务能否形式化成“轨迹 + 可度量结果”；能不能拿到可靠奖励（规则验证、线上反馈、人工标注）；有没有安全的试错环境。满足了才谈算法。落地顺序是：先搭评测与奖励（离线可复现的 verifier），再用 SFT 冷启动保证格式与基础能力，然后小规模 GRPO 类 RLVR 验证奖励是否真的推动目标指标，再扩规模。过程中必须保留一条不参与训练的独立评测线，并监控长度、熵、KL 与业务约束，防止奖励作弊。如果奖励不可靠或无法在线采样，就退回拒绝采样 SFT 或偏好优化。',
    deep: [
      '业务侧常见的可验证信号：工具/接口调用是否成功、下游系统状态是否达成、结构化字段是否匹配、用户是否重试或转人工。',
      '风险控制：灰度、回滚、人工接管、审计日志，以及对高风险动作的硬性拦截，这些不属于模型目标，但决定能否上线。',
    ],
    followups: ['没有 ground truth 的开放任务怎么拿 proxy reward？', '奖励与线上指标不一致怎么办？'],
    pitfalls: ['为了用 RL 而用 RL；没有独立评测；忽略安全与回滚。'],
    related: ['rl-flow#ch4-reward-design', 'rl-flow#ch4-infra-verl'],
  },
  {
    id: 'q-scene-zero-score',
    topic: 'project',
    title: '场景题：基座模型在评测集上全部得 0 分，你会怎么规划后续训练？',
    difficulty: '深入',
    sources: ['tx-nc-1'],
    spoken:
      '先排除评测本身的问题：prompt 模板、答案抽取逻辑、解码参数、是否超长截断——“全 0”经常是解析脚本的 bug 而不是模型不行。确认确实不会之后，看是格式不会还是能力不会：给 few-shot 或放宽格式还能不能得分。如果放宽后有分，说明是指令遵循/格式问题，SFT 少量数据即可；如果完全没有，说明能力缺失，这时 RL 没有可强化的信号，应该先做领域续训或构造 SFT 数据（可借助更强模型 + 验证器做拒绝采样），把 pass@k 提起来，再考虑 RL。',
    deep: [
      '评估“有没有可强化的信号”就看 pass@k：大 k 下仍为 0，RL 基本无从下手。',
      '任务拆解也常有效：把一个复合任务拆成模型能做的子步骤，先各自达标再端到端。',
    ],
    followups: ['few-shot 能得分说明什么？', '什么情况下该做继续预训练？'],
    pitfalls: ['直接上 RL；不检查评测脚本。'],
    related: ['sft-flow#ch2-eval-pitfalls', 'rl-flow#ch4-reward-design'],
  },
  {
    id: 'q-oom',
    topic: 'project',
    title: '训练时爆显存了怎么排查和解决？微调 7B / VL 模型大概要多少显存？',
    difficulty: '进阶',
    sources: ['tx-nc-2', 'al-163', 'al-ms-2'],
    spoken:
      '先把显存拆成四块：权重、梯度、优化器状态、激活（再加上碎片与框架开销）。混合精度 AdamW 下前三块约 16 字节/参数，7B 约 112GB，所以全参微调必须靠 ZeRO/FSDP 分片或 LoRA/QLoRA 把后两块降下来。激活与 batch、序列长度、层数成正比，用梯度检查点、减小 micro-batch、梯度累积、序列并行来压。排查顺序：先看是 OOM 在前向还是反向、是否长序列样本触发、是否显存碎片（分配器统计），再按上面顺序调。VL 模型还要算视觉 token 数——高分辨率图会让序列长度暴涨，这往往是 VL 微调 OOM 的真正原因。',
    deep: [
      '口算模板：权重 2Ψ + 梯度 2Ψ + Adam 状态 12Ψ（fp32 主权重 4 + 一阶矩 4 + 二阶矩 4）= 16Ψ 字节；LoRA 下梯度与优化器状态只作用在极少量参数上，主要只剩 2Ψ 的权重与激活。',
      '常用手段排序（收益/代价）：梯度检查点 → 减小 micro-batch + 梯度累积 → ZeRO/FSDP 分片 → LoRA/QLoRA → offload（最慢）。',
      'VL 的视觉 token 数要按实际分辨率与 patch 大小估算，并检查是否有动态分辨率上限设置。',
    ],
    followups: ['梯度检查点的代价是什么？', 'offload 为什么慢？', '长序列训练怎么分摊激活？'],
    pitfalls: ['只会答“减小 batch”；忽略激活与视觉 token。'],
    related: ['hardware-codesign#ch7-memory-calculator'],
    interactive: 'memory-calculator',
    uncertain: '具体显存占用随框架实现、注意力算子、是否开启重计算差异很大，上面的 16 字节/参数只是混合精度 AdamW 的常用估算口径。',
  },
  {
    id: 'q-loss-spike',
    topic: 'project',
    title: '训练 loss 突然尖峰 / 验证 loss 震荡，排查顺序是什么？',
    difficulty: '深入',
    sources: ['by-ml-3', 'x-keep-2'],
    spoken:
      '我的顺序是：先定位到具体 batch——把触发尖峰的样本 dump 出来看是不是脏数据、超长截断、编码异常或 label 全被 mask；再看数值——是否 fp16 溢出（换 bf16 或检查 loss scaling）、是否某层激活/梯度范数异常；再看优化器与超参——学习率过大、warmup 太短、梯度裁剪阈值、Adam 的 eps 与 beta2；最后看分布式一致性——某个 rank 的数据分片异常、梯度同步有问题。验证 loss 震荡则更多是学习率偏大、batch 偏小、数据配比不稳定，或验证集太小。',
    deep: [
      '工程准备：保存最近 N 步的 batch 索引与随机种子，使尖峰可复现；记录 grad norm、loss scale、各层激活范数作为常规日志。',
      '“跳过异常 batch”只是止血，要回头修数据管线，否则同类样本会反复触发。',
    ],
    followups: ['为什么 fp16 需要 loss scaling，bf16 不需要？', '梯度裁剪阈值怎么定？'],
    pitfalls: ['直接调小学习率了事，不看数据。'],
    related: ['hardware-codesign#ch7-parallel-zero-collectives', 'sft-flow#ch2-hparams-lora'],
  },
  {
    id: 'q-open-questions',
    topic: 'project',
    title: '开放题：你怎么看大模型当前的上限 / 某个模型还有哪些问题？',
    difficulty: '入门',
    sources: ['al-163', 'al-csdn-1', 'tx-csdn-1'],
    spoken:
      '这类题考的是有没有自己的判断和证据，而不是标准答案。建议结构：先给一个明确观点，再用自己实践中的两三个具体现象支撑（例如长上下文中的检索-推理差距、工具调用的稳定性、评测与真实分布的偏差），最后给出你认为可能的改进方向并承认不确定性。忌空泛复述新闻，也忌贬低某个模型却举不出实例。',
    deep: [
      '准备素材：自己跑过的对比实验、踩过的坑、读过并能讲清方法与局限的 2~3 篇论文。面试官通常会顺着追问“你怎么验证这个判断”。',
    ],
    followups: ['你最近读的论文核心亮点是什么？局限呢？', '如果给你无限算力，你会做什么？'],
    pitfalls: ['只复述公众号观点；没有可验证的个人经验。'],
    related: ['rl-algorithms#ch6-overview-fable'],
  },
  {
    id: 'q-judge-eval-survivorship',
    topic: 'project',
    title: '评估判断模型或 LLM-as-Judge 时容易出现哪些“虚高”陷阱？除准确率外，一套诚实的评测方案还要报什么？',
    difficulty: '深入',
    sources: [],
    spoken:
      '最隐蔽的三大虚高陷阱是：① **条件幸存者偏差**：把 JSON 解析失败、空概率或超时触发预算熔断的题踢出分母后算出“100% 条件准确率”，必须同时公开整体有效覆盖 `n_scorable / N` 与不可计分明细；② **不报告多数类地板**：类别不平衡时 90% 准确率可能连全猜大类都打不过；③ **数据与校准泄漏**：同一段对话拆进训练和测试（缺 `source_group_id` 隔离），或在最终测试集上调过温度/阈值。诚实评测应齐报四个维度：准确率+地板对比、NLL/Brier/ECE 校准指标、Risk-Coverage 曲线，以及冷/热延迟（p50/p95）、Token 成本与选项顺序敏感性。',
    deep: [
      '实践佐证（jev-cookbook 231 题评估快照与 Laya 基准）：在 231 题评测中曾出现对照大模型在少数幸存题上显示 100% 正确而实际总覆盖极低的假象；而在多语言跨分布场景里，英语 Laya 模型甚至在 Khmer 语样本上给出 0.000 准确率与 0.952 高置信度的极端失效——提示必须做分桶切片与语种/域外检查。',
      '如果使用多轮投票 LLM 造中文伪标签：务必标注 `needs_human_review`，仅把人工核定样本 promote 进正式金标验证与测试集。训练 reward 上涨并不代表 dev Soft CE 自动改善。',
    ],
    followups: ['如何用 `source_group_id` 防止多轮对话拆分泄漏？', '为什么还要测选项顺序调换后的翻转率？', '什么时候用条件准确率，什么时候必须看整体覆盖率？'],
    pitfalls: ['在评测脚手架里偷偷加“失败自动重试 3 次”且不把首次失败计入成本与延迟。', '只在总体准确率上选模型，上线前不做校准集切分与分层审计。'],
    related: ['jev-system-one#ch10-eval-sources', 'jev-system-one#ch10-training-rlcd-laya', 'sft-flow#ch2-eval-pitfalls'],
  },
]
