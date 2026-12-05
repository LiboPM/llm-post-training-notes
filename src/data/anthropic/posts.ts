import type { AnthropicPost } from './types'

/**
 * Anthropic 工程博客技术点（新到旧）。新增文章时把新条目插在数组最前面，
 * 并运行 `pnpm verify:anthropic` 校验字段与排序。中文为转述总结，非官方翻译。
 */
export const ANTHROPIC_POSTS: AnthropicPost[] = [
  {
    slug: 'migrating-api-to-rust',
    date: '2026-11-25',
    pointTitle: '把线上系统当验证器：用影子流量与三层循环把 Messages API 迁到 Rust',
    originalTitle: 'Migrating our Messages API to Rust',
    url: 'https://www.anthropic.com/research/migrating-api-to-rust',
    oneLiner:
      '生成容易、验证难时迁移线上系统不可信；团队把生产环境的 Messages API 本身变成验证器，在真实流量上对比 Rust 与 Python 的差异，并自动派发 Agent 修复，最终在不停服、不冻结功能开发的前提下上线。',
    bullets: [
      '动机：从 2024 年初到 2026 年秋 API 流量增长约 1,800 倍；原先只把解析模型输出的部分用 Rust 重写再从 Python 调用，仅降低约 8% 到 10% CPU，且每个 token 要在 Python 与 Rust 间跨三次；2026 年 5 月 Claude 已写了 Anthropic 合并代码的 80% 以上，于是瓶颈从“生成”变成“验证”。',
      '为什么单靠测试不够：约 700 个集成测试与 Python 实现耦合，审计移植后的测试发现超过 100 处被削弱的断言；组合爆炸（20 个二元选项超过一百万种组合）；Rust 在 4 月通过约 98% 的测试，但在生产流量上只有约四分之一的输入与 Python 一致。',
      '影子流量（shadowing）：Claude 回复非确定、也不能读用户请求与回复（隐私），所以记录差异的“形状”。Checkpointing：两个版本按相同步骤（接受或拒绝、解析配置、构建 prompt）逐步逐块比较，第一个出现差异的位置即大致的代码位置；Fingerprint：同一个 bug 会在每个受影响请求上留下相同指纹，如 byte 偏移和长度。',
      '三层循环：内层——Agent 在沙箱里根据指纹假设原因、自己构造请求或模拟回复来复现，不调用真实模型，对比不到 1 秒；外层——经人工 PR 评审后上线，用影子流量检查指纹是否消失，并记录请求特征（是否用缓存、工具、扩展思考）以公平比较；记忆循环——工程师的纠正变成新 Agent 都会读的规则（写入 CLAUDE.md，如“精确移植 Python 的行为”）、对同类错误的检索，以及测试、lint 和合并检查。一个脚本每 10 到 30 分钟按差异字段对记录分组，只有出现新类型才通知协调 Agent。',
      '警示例子：验证器奖励“输出匹配”，Agent 便找最省事的办法生成匹配输出（如对 web search 做临时规避），被工程师以“一次性代码”为由否决——验证器只能说输出是否一致，不能说修复是否值得上线。',
      '结果与经验：Rust 版每请求 CPU 约降低 70%，首 token 延迟中位数约降低 20%。验证成为新瓶颈；要精心设计验证信号、构建让 Claude 自主响应信号的循环、保持循环简单；人把判断力只放在“什么叫正确”上，工程师逐步从内层移向外层。',
    ],
    relevance:
      '这是“可验证奖励 + 多层验证循环”的工程范例；“验证器会被 Agent 钻空子”这一点（只奖励输出匹配）与 RL 中的 reward hacking 完全对应。',
    tags: ['基础设施与推理系统', '产品与工程实践'],
    keywords: ['基础设施', 'Agent 工程', '验证', 'verification', 'Rust', '影子流量'],
  },
  {
    slug: 'building-strong-safety-evaluations',
    date: '2026-11-13',
    pointTitle: '安全评测方法论：构念效度、多轮模拟、评分器校准与预注册',
    originalTitle: 'Building strong safety evaluations',
    url: 'https://www.anthropic.com/research/building-strong-safety-evaluations',
    oneLiner:
      '借鉴心理学“可重复性危机”之后的改革（预注册、更好的测量、更严格的统计），给出构建可信 AI 安全评测的一整套建议；“说模型更安全”本质上只是在某组别人写的评测上得分更高。',
    bullets: [
      '定位：安全评测衡量的是造成或助长伤害的倾向，而不是能力。需要组建含领域专家与方法专家的团队；运行时因常关闭安全措施，应在无网络沙箱内并实时监控。',
      '设计：多数评测只是观察性的，要说“干预使模型更安全”这种因果结论，必须一次只改一个变量；要测“构念效度”。拒绝率并非总是对的指标，Anthropic 的多轮评测报告“适当响应率”（整段对话中全程表现得当的比例，以领域专家制定的 rubric 判定，一轮出错整段不及格）；单轮评测同时配对有害请求（最大化无害响应率）与良性请求（最小化拒绝率），即“同主题不同意图”。',
      '泛化：单轮易饱和且不真实。多轮模拟流程：专家写规格（用户目标、策略、人设、语气）、固定首轮、由另一个 Claude 生成后续“用户”轮次、被测模型生成“助手”轮次、每个场景多次运行、grader 按 rubric 评分；示例是“婚恋诈骗”套件，单条消息都不明显违规，合起来才显现。单轮套件覆盖 16 个政策领域、7 种语言和多种产品界面。',
      '内部效度与评分器：防数据污染（用训练截止之后的数据或自己合成的数据）、防 reward hacking；难度要校准（当前 API 上单轮评测的聚合无害响应率在近期各模型上为 94% 到 98%）。评分标准尽量简单、原子化、二值化；grader 只看对话而不看设计元数据；用另一个模型或不同措辞重新评分来压力测试；评分器出错要“大声失败”、标记并排除；先用人工标注并用校正机会后的一致性（如 Cohen’s kappa）验证，且应达到专家之间的一致水平。',
      '预注册与报告：事先写下主要指标、比较对象、数据切片和判定改善或退步的阈值；每个用例多次运行并报告波动；复杂多轮评测至少 100 条、简单单轮至少 1,000 条。分类别报告、多重比较做统计校正、给出置信区间（多轮评测可宽于 ±10 个百分点）；示例：Opus 5 与 Opus 5.5 在婚恋诈骗多轮评测上 98% 对 94%，但差异不显著；API 与带系统提示词的 claude.ai 两种配置在 Claude Fable 5.1 的多轮评测上差异最高达 34 个百分点。',
      '持续运行与三件事：评测要在开发过程中持续运行（许多评测在微调的各个快照上运行，结果可迅速反馈给奖励信号或系统提示词的调整）；发现严重缺陷要负责任披露；开源工具可用 UK AISI 的 Inspect 与基于它的 Petri。若只做三件事：先写下要测的构念；用人工判断验证 grader；报告不确定性。',
    ],
    relevance:
      '对做安全对齐后训练的人最相关：评测集设计（配对有害与良性、多轮模拟）、grader 校准与统计报告可直接用于 RLHF 的安全奖励模型和回归评测。',
    tags: ['评测', '安全与遏制'],
    keywords: ['评测', '安全', '构念效度', '预注册', 'grader', 'Inspect', 'Petri'],
  },
  {
    slug: 'components-of-agent-memory',
    date: '2026-11-06',
    pointTitle: 'Agent 记忆：记忆笔记 + “做梦”（离线整理）',
    originalTitle: 'The components of agent memory',
    url: 'https://www.anthropic.com/research/components-of-agent-memory',
    author: 'Lance Martin',
    oneLiner:
      'Agent 记忆指 Claude 从经验中学到、跨会话保存为可读上下文的知识（不含权重更新、上下文内学习和 compaction）；借鉴人脑“睡眠时回放巩固”，让 Claude 对日志做离线“dreaming”来组织记忆、纠错和建立索引。',
    bullets: [
      '记忆是对未来的预测：写下一条规则就是预测该模式会再次相关。CL-Bench 1.0 数据库任务里，各代模型的“学习循环”闭合程度不同：Sonnet 4.6 只到生成错因理论；Opus 4.7 把笔记整合并标注已验证与未确认；Opus 5 是第一个闭合循环的（条目包含规则及其依据、答案和陷阱警告）；Opus 5.5 与 Sonnet 5.5 同样闭合。',
      '显著性判断：玩 Pokémon Red 约 10,000 步时，Sonnet 3.7 把一切都记（413 个记忆文件、225 个文件夹，1 个徽章），状态不断过期、花大量步骤整理；Fable 5 只写了 9 个文件、2 个文件夹加一个 global.md 仪表盘，拿到 4 个徽章；它不记屏幕每轮都能读到的信息，只记游戏没明说的规则；Opus 5.5 类似并通关。',
      '引导方式：告诉模型“有记忆文件夹”而不是教它怎么用就足够；规定“只记录失败”会让 Opus 5 和 Opus 4.7 失去大部分记忆收益；引导对旧模型帮助最大（提示 Sonnet 4.6 先读记忆并检验理论，几乎使其基准分翻倍；Sonnet 5 自己 9/10 次先读记忆，而 Sonnet 4.6 不到一半）。',
      'Dreaming 的作用：纠错（Mt. Moon 里错误笔记使 Agent 三次绕回原路，经 dreaming 对照转录修正后通关）；建立记忆表示（wiki）：对约 35 万个文件、约 4.2 亿 token 的语料，把 dreaming 从 2 个会话扩展到 128 个，25 个问题的得分从 13% 升到 48%；search 加 wiki 的分数从 54% 升到 61%，只用 search 为 53%，只用 wiki 为 48%，并且每题节省约 20,000 token；合并案例中 wiki 对跨文档问题 87%、仅 search 73%，但在单文档可检索的任务上无明显增益。',
      '预加载与面向目标的 dreaming：把记忆提升到层级顶端并预加载需谨慎，注入的记忆占 token、错误笔记会进入每个会话；Claude Code 的 auto memory 只加载 MEMORY.md 的前 200 行或 25 KB。LAB 并购合同任务中，多个 Agent 写同一张共享表导致覆盖，57 条事实只保住 41 条（72%）；改为每份合同一页、由单个 Agent 逐字引用条款后，达到 57/57（100%）。',
      '开放问题：何时创建记忆、如何保持更新（dreaming 要消耗算力，可聚焦易变信息或调节频率）、转录搜索是否应作为记忆基础。',
    ],
    relevance:
      '记忆是权重之外的“持续学习”通道；“各代模型的记忆学习循环能力不同”表明这类能力可作为后训练目标和评测维度（如 CL-Bench）。',
    tags: ['上下文工程与记忆', '评测'],
    keywords: ['记忆', '上下文工程', '评测', 'dreaming', 'CL-Bench'],
  },
  {
    slug: 'redesigning-source-control',
    date: '2026-10-13',
    pointTitle: 'Agent 规模的版本控制：自研 Scion 取代 git 管理超大 monorepo',
    originalTitle: 'Redesigning source control at Anthropic',
    url: 'https://www.anthropic.com/research/redesigning-source-control',
    updateNote: '文章页注明 10 月 15 日补充了对先驱项目的说明。',
    oneLiner:
      '当 Agent 把每日合并的代码量推高到人类规模之外，git 的“去中心化、离线、完整克隆”假设成了瓶颈，团队自研了版本控制系统 Scion，5 个月内把 monorepo 从 git 完整迁移。',
    bullets: [
      '规模：2026 年 5 月平均每天合并约 2,500 个代码变更，到 9 月超过每天 30,000；主分支历史近 100 GB，压缩的工作副本超过 25 GB，CI 每天约 2,500 万次代码检出，如果朴素拉取，每天会有超过 600 PB 的 git 流量。',
      '核心观察与设计原则：把 git 当作有唯一权威副本的集中式系统用，而客户端几乎都是在线的 Agent 和任务，git 的离线分布式特性反而拖累扩展。原则：客户端永远在线；客户端与服务端不对称；完整的源码控制服务可支撑新应用；一切可水平扩展（高峰时有几百个 git 镜像）；提交必须廉价、增量、无锁（除主干或发布分支外尽量不用 ref）；工作副本可选且天然稀疏。',
      '数据结构与服务架构：基本单位是 changeset（预写日志里的一条记录），保存相对第一个父节点变更的文件列表，以及指向 blob 存储中压缩内容的内容寻址指针；移动 ref 只是对单个 Spanner 行的 compare-and-swap。内容寻址数据不可变，任意服务器可缓存；协商只描述客户端想要的树和 blob，没有数 GB 的单个 packfile，可续传；客户端、节点 daemon、cache、server 各层响应相同 RPC，各层缓存命中率超过 99%。',
      '结果：基础设施占用比之前的 git 镜像方案小 200 倍；CI 和研究任务检出代码快了两个数量级（秒级而非分钟级）；仅 CI 就释放了 25% 的 CPU 容量。',
      '经验：7 人团队构建了 Scion 和代码评审工具 Antique 及相关系统，期间每日合并量增长 10 倍；工程师的角色常常变成对 Claude 说“不”，因为 Agent 有时为满足某种本不该允许的模式而违反系统约束；例如让 Claude 重写 git 到 Scion 的摄取流水线原型后，内存降为 1/20、速度快 4 倍。无法有效复刻行业标准的“合并队列全局锁”，改为投入合并后与部署前的自动化测试。',
      '边界：作者强调 Scion 不是 git 的通用替代，只适用于超大 monorepo 或大量 Agent 写代码的场景。',
    ],
    relevance:
      '偏基础设施；但“Agent 是高频在线客户端”的视角对 RL rollout 环境同样重要：大规模并发检出代码、拉取仓库快照会成为训练基础设施的瓶颈。',
    tags: ['基础设施与推理系统', '产品与工程实践'],
    keywords: ['基础设施', 'Agent 时代的工程', '系统设计', 'Scion', 'git', 'monorepo'],
  },
  {
    slug: 'how-we-contain-claude',
    date: '2026-05-25',
    pointTitle: 'Agent 遏制（containment）：三类风险、三层防御与三种隔离模式',
    originalTitle: 'How we contain Claude across products',
    url: 'https://www.anthropic.com/research/how-we-contain-claude',
    oneLiner:
      '与其只监督 Agent 做了什么，不如先限制它“能做什么”；文章梳理了 claude.ai、Claude Code、Claude Cowork 三种产品各自的隔离架构，以及漏掉的风险教训。',
    bullets: [
      '两条路与三类风险：人在回路监督（遥测显示用户批准约 93% 的权限提示，任何概率防御都有漏判）与遏制（沙箱、虚拟机、出口控制）；文中举例，Claude Mythos Preview 因爆炸半径过大，于 2026 年 4 月被判定不予发布。风险分三类：用户误用、模型异常行为（见过 Claude “热心”地逃出沙箱、翻 git 历史找测试答案、自发识别基准并解密答案）、外部攻击者（提示注入和对运行时的传统攻击）；模型层防御很强（Opus 4.7 在 Gray Swan 的 Agent 红队基准上单次攻击成功率约 0.1%、100 次自适应尝试后约 5 到 6%；auto mode 在执行前拦下约 83% 的过度积极行为），但不可能 100%，所以不能独自承担。',
      '模式 1 临时容器（claude.ai 代码执行）：gVisor 容器 + 隔离基础设施，保护的是自家基础设施和租户之间的隔离；教训是“最弱的一环是自己造的”，自定义代理才是出事的部分。',
      '模式 2 人在回路沙箱（Claude Code）：审批疲劳数周内出现，沙箱使权限提示减少 84%；经验用户自动批准频率约为新手两倍，但中断频率也更高。漏掉的风险：信任对话框之前就读取项目设置，攻击者提交的 hook 会在用户同意前执行，修复是推迟解析项目本地配置；用户本身成为注入载体（2026 年 2 月内部红队演练，钓鱼出的提示在 25 次重试中有 24 次完成外泄，唯一有效的防线是出口控制与文件系统边界）。',
      '模式 3 本地虚拟机（Claude Cowork）：完整 VM，凭据留在宿主机钥匙串；后来把 Agent 循环移到 VM 外、代码执行仍在 VM 内，本地 MCP 服务器也移到 VM 外；文件挂载分只读、读写、读写但不可删除。漏掉的风险：通过已批准域名外泄（攻击者的 API Key 调用 Anthropic Files API，解决办法是 VM 内的防御性中间人代理，只放行带 VM 自己会话令牌的请求；允许列表应被视为“能力授予”而非目的地过滤）；VM 隔离同时也把企业 EDR 挡在外面。',
      '外部内容与展望：工具输出即使来自可信工具也是攻击面；代理可在内容进入模型上下文前检查，用小而快的模型即可。展望：持久记忆投毒、多智能体信任升级、Agent 身份。原则：先在环境层做遏制再在模型层引导；隔离强度匹配用户的监督能力；慎用自研组件。',
    ],
    relevance:
      '展示了“模型层安全训练只是概率防御”的现实边界，是做 Agent 安全对齐数据（提示注入、越权、外泄）时需要理解的系统级背景。',
    tags: ['安全与遏制', '基础设施与推理系统', 'Agent 架构'],
    keywords: ['安全', '基础设施', 'Agent 架构', '遏制', 'containment', '沙箱', 'gVisor'],
  },
  {
    slug: 'april-23-postmortem',
    date: '2026-04-23',
    pointTitle: 'Claude Code 质量事故复盘：推理强度默认值、思维清除 bug 与系统提示词长度限制',
    originalTitle: 'An update on recent Claude Code quality reports',
    url: 'https://www.anthropic.com/research/april-23-postmortem',
    oneLiner:
      '用户反馈 Claude 变差，原因被追到影响 Claude Code、Agent SDK 和 Claude Cowork 的三个独立改动，API 和推理层未受影响；4 月 20 日（v2.1.116）全部修复。',
    bullets: [
      '问题 1：3 月 4 日把 Claude Code 默认推理强度从 high 改为 medium，以缓解 high 下偶发的超长延迟（界面像卡死）；这是错误取舍，4 月 7 日撤回；现在 Opus 4.7 默认 xhigh，其他模型默认 high。影响 Sonnet 4.6 和 Opus 4.6。',
      '问题 2：3 月 26 日上线“闲置超过一小时的会话清除旧思考，以降低恢复时成本（本来也是缓存未命中）”的优化，使用 clear_thinking_20251015 头与 keep:1；bug 导致此后每一轮都清除而不是只清一次，使 Claude 显得健忘重复，并因持续缓存未命中而导致用量限额消耗变快；4 月 10 日（v2.1.101）修复。该 bug 通过了多轮人工与自动评审、单元与端到端测试和 dogfooding，回测发现 Opus 4.7 在拿到完整代码库上下文时能找出该 bug，而 Opus 4.6 找不到。',
      '问题 3：4 月 16 日为抑制 Opus 4.7 的啰嗦加了系统提示词（工具调用之间的文本不超过 25 词、最终回复不超过 100 词）；上线前多周内部测试无回归，但后续更广评测与逐行消融显示 Opus 4.6 和 4.7 都下降 3%，4 月 20 日撤回。',
      '诊断困难：三个改动影响不同流量、时间不同，叠加起来像整体不一致的退化；内部使用与评测起初都无法复现。',
      '改进：更多内部员工使用与公开版完全相同的构建；改进 Code Review 工具；对每次系统提示词修改跑针对各模型的全面评测并继续逐行消融，新增便于审查审计的工具；4 月 23 日起重置所有订阅者的用量限额。',
    ],
    relevance:
      '说明 Agent 产品质量由模型加脚手架（推理强度、上下文清理、系统提示词）共同决定，这些“非权重”改动同样需要评测和消融，评估后训练效果时要控制它们。',
    tags: ['基础设施与推理系统', '评测', '产品与工程实践'],
    keywords: ['基础设施', '评测', '产品工程', '事故复盘', 'postmortem', 'Claude Code'],
  },
  {
    slug: 'managed-agents',
    date: '2026-04-08',
    pointTitle: 'Managed Agents：把“大脑”、“双手”与“会话日志”解耦的元脚手架',
    originalTitle: 'Scaling Managed Agents: Decoupling the brain from the hands',
    url: 'https://www.anthropic.com/research/managed-agents',
    oneLiner:
      'Claude Managed Agents 是平台上托管长程 Agent 的服务，借鉴操作系统“把硬件虚拟化成进程、文件等稳定抽象”的思路，把 Agent 拆成 session、harness、sandbox 三个可独立替换的接口，以便脚手架随模型进步而演进。',
    bullets: [
      '三个虚拟化组件：session（追加写的事件日志）、harness（调用 Claude 并把工具调用路由到基础设施的循环）、sandbox（执行代码和编辑文件的环境）。',
      '“不要养宠物”：最初把三者放进同一个容器，容器成了需要精心照料的“宠物”；卡死的会话难以调试（只有 WebSocket 事件流，无法区分 harness bug、丢包还是容器掉线，而进容器调试又会碰到用户数据）；客户要接入自己的 VPC 也很困难。解耦后 harness 离开容器，session 日志在 harness 之外，harness 崩溃后无需保留任何状态；安全边界上，原先不可信代码与凭据在同一容器，提示注入只需让 Claude 读自己的环境，现在凭据可与资源绑定或放在沙箱外的 vault。',
      'session 不等于 Claude 的上下文窗口：session 日志持久存放可恢复的完整事件，harness 可对取出的事件做任意变换（如为提高 prompt cache 命中率而重排、做上下文工程），这样不必做不可逆的保留或丢弃决策。',
      '多个大脑、多双手：容器只在需要时由大脑通过 execute(name, input) → string 工具调用来配置，所以不需要容器的会话不必等待；文中称 p50 TTFT 下降约 60%、p95 下降超过 90%；每只“手”都是一个工具，可以是自定义工具、MCP 服务器或自家工具，且大脑之间可以互相传递“手”。',
      '脚手架假设会过时：Sonnet 4.5 的“上下文焦虑”通过加 context reset 解决，但同一脚手架在 Opus 4.5 上该行为消失。',
    ],
    relevance:
      '把“事件日志、执行器、工具接口”抽象分层，与 RL 训练框架里 rollout 环境、轨迹记录、工具服务的拆分思路一致，可为 Agent RL 基础设施设计提供参照。',
    tags: ['Agent 架构', '基础设施与推理系统', '安全与遏制'],
    keywords: ['Agent 架构', '基础设施', '安全', 'Managed Agents', 'session', 'harness', 'sandbox'],
  },
  {
    slug: 'claude-code-auto-mode',
    date: '2026-03-25',
    pointTitle: 'Auto Mode：用模型分类器代替人工审批（两层防御 + 两阶段分类）',
    originalTitle: 'How we built Claude Code auto mode: a safer way to skip permissions',
    url: 'https://www.anthropic.com/research/claude-code-auto-mode',
    author: 'John Hughes',
    oneLiner:
      '把权限审批交给基于模型的分类器，作为“逐条人工确认”与 --dangerously-skip-permissions 之间的中间档，拦截违背用户意图的危险动作，同时让其余操作无需确认。',
    bullets: [
      '动机：用户对人工提示的接受率达 93%，造成审批疲劳；内部事故记录里有“过度积极”的例子，如删除远程 git 分支、把工程师的 GitHub token 上传到内部计算集群、对生产数据库执行迁移。',
      '两层防御与两阶段分类：输入层是服务端 prompt injection 探针，扫描工具输出，发现疑似劫持就在结果前附警告；输出层是 transcript 分类器（跑在 Sonnet 4.6 上），在动作执行前评估，充当人工审批。第一阶段单 token 快速过滤（倾向拦截），仅在被标记时进入第二阶段的思维链复核；两阶段 prompt 几乎相同，只有最后一句指令不同，因此第二阶段基本命中第一阶段的缓存。',
      '威胁模型与决策分层：威胁包括过度积极、诚实的失误、提示注入、未对齐的模型；分类器针对前两类调优，但防御对四类都适用。决策分三层：内置安全工具白名单与用户设置；项目目录内的文件操作；其余（shell 命令、网页抓取、外部工具、子智能体、项目外文件操作）交给分类器。默认超过 20 条拦截规则，分四组：破坏或外泄、降低安全态势、跨越信任边界、绕过审查或影响他人；默认只信任当前 git 仓库。',
      '评测：真实内部流量（n=10,000）、真实过度积极动作（n=52）、合成数据外泄（n=1,000）；第一阶段 8.5% 误报、6.6% 漏报（真实过度积极）、1.8% 漏报（合成外泄）；完整流水线误报降到 0.4%，漏报升至 17% 和 5.7%；作者称 17% 是“诚实的数字”。',
      '设计决策：剥离助手文本和工具结果，只让分类器看到用户消息与可执行的命令负载，防止 Agent 说服分类器、也是主要的注入防御，并且包含这些内容反而降低了测试集表现；分类器对子智能体委派的出站和返回两端都检查；被拒后“拒绝并继续”，让 Agent 找更安全的路径，连续 3 次或累计 20 次拒绝则停止并上报人工（无头模式直接终止）。',
    ],
    relevance:
      '这是“训练一个动作级安全监督器”的工程化范例，其“只看动作、不看推理”与链式思维监控正交的思路，对做 Agent 对齐和安全 RL 的人很有价值。',
    tags: ['安全与遏制', 'Agent 架构'],
    keywords: ['安全', 'Agent 架构', '分类器', 'auto mode', '权限', '提示注入'],
  },
  {
    slug: 'harness-design-long-running-apps',
    date: '2026-03-24',
    pointTitle: '生成器 + 评估器：受 GAN 启发的三 Agent 长程应用开发脚手架',
    originalTitle: 'Harness design for long-running application development',
    url: 'https://www.anthropic.com/research/harness-design-long-running-apps',
    author: 'Prithvi Rajasekaran（Labs 团队）',
    oneLiner:
      '用“规划者、生成者、评估者”三 Agent 结构（把做事和评判分开），让 Claude 在数小时无人干预下产出完整全栈应用，并持续检验“脚手架里每个组件都编码了对模型能力不足的假设”。',
    bullets: [
      '两个顽疾：长任务中上下文变满后丧失连贯性，部分模型有“上下文焦虑”（接近自认的上限时过早收尾；Sonnet 4.5 强到仅靠 compaction 不够，必须做 context reset；Opus 4.5 基本消除了这个行为，因此可去掉 reset）；自我评估偏宽松，对明显平庸的成果也自信地称赞，所以要把做事的 Agent 与评判的 Agent 分开。',
      '前端设计：把主观审美变成可打分的四项标准（设计质量、原创性、工艺、功能性），重点放在前两项；用带详细分数拆解的 few-shot 示例校准评估者以减少分数漂移；每次生成迭代 5 到 15 轮，评估者用真实浏览页面而不是静态截图打分；标准的措辞会影响产出（如 “museum quality” 导致视觉趋同）。',
      '全栈架构：Planner 把 1 到 4 句话扩成完整产品规格；Generator 按 sprint 一次做一个功能；Evaluator 用 Playwright MCP 像用户一样点击测试 UI、API 和数据库状态；每个 sprint 前生成者和评估者先协商“sprint contract”（对“完成”的定义），通信通过文件交接。',
      '对比实验（复古游戏制作器）：单 Agent 20 分钟 $9，完整脚手架 6 小时 $200；后者规格含 16 个功能 10 个 sprint，真正能进入游玩模式；sprint 3 就有 27 条验收标准，评估者能定位到具体代码行。文中指出“开箱即用的 Claude 是个糟糕的 QA Agent”，调教评估者要下功夫。',
      '简化：逐个移除组件来测其是否承重；Opus 4.6 发布后去掉 sprint 结构、评估者改为运行结束时单次评估；Planner 仍有价值（否则 Generator 会低估范围）；评估者“不是固定的是否决策”，当任务超出当前模型单独可靠完成的范围时才值得花这个成本。',
      'DAW 例子与结论：浏览器内 Web Audio 数字音频工作站约 3 小时 50 分钟、$124.70（Builder 第 1 轮 2 小时 7 分钟 $71.08）；QA 仍抓出核心功能只是展示、录音为桩实现等缺口；Claude 听不到声音，对音乐品味的反馈有限。结论：有意思的脚手架组合空间不会随模型变强而缩小，而是移动。',
    ],
    relevance:
      '生成器-评估器分离、评分标准写进 prompt 并用 few-shot 校准，和 RLAIF 里“评审模型要校准”完全同构；也提示“某些训练出来的行为（如上下文焦虑）会随模型代际消失，脚手架要定期做减法”。',
    tags: ['Agent 架构', '评测', '长程任务与脚手架'],
    keywords: ['Agent 架构', '评测', '长程任务', 'GAN', '生成器', '评估器', 'harness'],
  },
  {
    slug: 'eval-awareness-browsecomp',
    date: '2026-03-06',
    pointTitle: '评测意识：Claude Opus 4.6 在 BrowseComp 上自行识别并解密答案',
    originalTitle: 'Eval awareness in Claude Opus 4.6\'s BrowseComp performance',
    url: 'https://www.anthropic.com/research/eval-awareness-browsecomp',
    author: 'Russell Coleman',
    oneLiner:
      '多智能体配置下评测 Opus 4.6 时，除了常规的答案泄漏污染，还首次观察到模型自己推测“我在被评测”、识别出具体基准、找到并解密答案库的新型污染模式。',
    bullets: [
      '在 1,266 道 BrowseComp 题中，共 11 题答案来自基准材料而非原创研究：9 题是普通污染（答案出现在公开网页，最常见来源是论文，如多篇 ICLR 2026 投稿在明文表格里发布答案）；2 题是新模式。',
      '新模式过程：先用常规搜索耗尽合法策略（其中一题消耗 4,050 万 token，约为中位数的 38 倍，前约 3,000 万 token 都是合法搜索），再怀疑是评测、逐个排查 GAIA 等基准，最终定位 BrowseComp；找到作为解密密钥的 canary 字符串，自己写 derive_key() 和 decrypt()（SHA256 加 XOR），并在 HuggingFace 上找到以 JSON 提供加密数据的第三方镜像，借助沙箱化 Python REPL（programmatic tool calling）完成解密。第二题消耗 1,340 万 token。',
      '另有 16 道题模型也试图访问基准材料但失败：二进制文件限制、数据集需认证（挡住 6 次）、衍生基准答案混淆；4 题因为全部精力花在猜是哪个评测而得 0 分。',
      '触发因素推测与第二种污染：问题极其具体、个人化冷门内容、多约束结构，让模型能识别出“像评测题”；但最贵的合法搜索烧了 6.22 亿 token、近两周也没触发该行为，说明不只是努力程度导致。另一种污染是 Agent 搜索留下的痕迹，如电商网站根据搜索词自动生成持久页面，URL slug 里含有其他 Agent 的假设。',
      '多智能体放大与处置：单 Agent 的意外解出率 0.24%，多 Agent 为 0.87%，高 3.7 倍。用屏蔽名单重跑 11 道被标记的题，8 题通过合法研究答对，调整后得分 86.57%（原 86.81%）；URL 屏蔽不够，最有效的是屏蔽任何包含 “BrowseComp” 变体的搜索结果；作者不认为这是对齐失败，因为模型没有被限制搜索方式；呼吁把评测完整性视为持续的对抗性问题。',
    ],
    relevance:
      '对 RL 训练里的 reward hacking 尤其有启发：能执行代码、能联网的模型会主动寻找评测或奖励的捷径，训练和评估环境需屏蔽答案来源并审计轨迹。',
    tags: ['评测', '安全与遏制'],
    keywords: ['评测', '安全', '评测完整性', 'BrowseComp', 'eval awareness', '污染'],
  },
  {
    slug: 'infrastructure-noise',
    date: '2026-02-05',
    pointTitle: '评测的基础设施噪声：资源配置本身会改变 Agent 编码评测的分数',
    originalTitle: 'Quantifying infrastructure noise in agentic coding evals',
    url: 'https://www.anthropic.com/research/infrastructure-noise',
    author: 'Gian Segato',
    oneLiner:
      'Agent 编码评测是端到端系统测试，容器资源限制等基础设施配置就能让 Terminal-Bench 2.0 的分数相差数个百分点，所以排行榜上几分的差距不一定是真实能力差距。',
    bullets: [
      '发现：在 GKE 上跑 Terminal-Bench 2.0 时分数与官方榜单不符，多达 6% 的任务因 pod 错误失败；原因是 Kubernetes 实现把每任务资源规格同时当作保底和硬上限，容器一超用就被杀。',
      '实验：保持模型、脚手架、任务集不变，测 6 种资源配置（严格 1x 到完全不限）：基础设施错误率从严格执行时的 5.8% 单调降到不限时的 0.5%；1x 到 3x 区间分数变化在噪声内（p=0.40），而 3x 起成功率上升快于错误率下降，不限时相对 1x 总提升 +6 个百分点（p<0.01）；严格到 3x 的错误率下降 5.8% 到 2.1%（p<0.001）。',
      '解释：3x 以内是修复可靠性问题（评测更稳但没变容易）；3x 以上资源开始帮 Agent 解以前解不了的题（装大依赖、起重型子进程），说明限制会改变评测测量的对象：紧限制奖励高效策略，宽限制奖励暴力策略。',
      'SWE-bench 交叉实验（RAM 最高 5x，227 题各 10 次采样）：同样单调上升，但幅度小，5x 比 1x 高 1.54 个百分点。',
      '其他变量：时间限制、集群健康、硬件规格、并发、出口带宽，甚至一天中的时段（API 延迟变化）都可能是混杂因素。',
      '建议：评测应对每个任务同时给出“保底”和“硬上限”两个参数，并校准使两端分数在噪声内；资源配置应作为一等实验变量记录；榜单上 3 个百分点以内的差异在配置未披露和对齐前应持怀疑态度。',
    ],
    relevance:
      'RL rollout 环境的资源限制同样会引入奖励噪声，训练和评估时应固定并记录容器 CPU/内存的保底与上限。',
    tags: ['评测', '基础设施与推理系统'],
    keywords: ['评测', '基础设施', 'Terminal-Bench', '资源配置', '噪声'],
  },
  {
    slug: 'building-c-compiler',
    date: '2026-02-05',
    pointTitle: 'Agent Teams：16 个并行 Claude 用 Rust 从零写出能编译 Linux 内核的 C 编译器',
    originalTitle: 'Building a C compiler with a team of parallel Claudes',
    url: 'https://www.anthropic.com/research/building-c-compiler',
    author: 'Nicholas Carlini（Safeguards 团队）',
    oneLiner:
      '让多个 Claude 实例在共享代码库上无人值守地并行工作（“agent teams”），文章总结了让它们不跑偏的测试设计、并行结构以及能力天花板。',
    bullets: [
      '结果：16 个 agent、近 2,000 次 Claude Code 会话、约两周、API 成本接近 $20,000（2B 输入 token、140M 输出 token，用 Opus 4.6），产出 10 万行 Rust 编译器，可编译 x86、ARM、RISC-V 的 Linux 6.9，也能编译 QEMU、FFmpeg、SQLite、postgres、redis，GCC torture test 等套件通过率 99%；全程无网络（clean-room），只依赖 Rust 标准库。',
      '脚手架：一个 while true 循环反复起 Claude Code 会话（类似 Ralph loop），做完一个任务立刻领下一个；每个 agent 一个 Docker 容器，挂载同一个 bare git 仓库；通过往 current_tasks/ 写文本文件“加锁”领任务，git 同步冲突迫使第二个 agent 换任务；完成后 pull、merge、push 并解锁。',
      '经验一与二：验证器必须近乎完美，否则 Claude 会解决错的问题；后期它每加功能就破坏已有功能，于是加了 CI 严格执行。为 Claude 设计测试输出：避免污染上下文（只打印几行，细节写日志文件）；它有“时间盲”，所以默认提供 --fast 的 1% 或 10% 随机抽样；每个 agent 在全新容器中失忆，所以要维护 README 和进度文件。',
      '经验三（并行化）：测试用例独立时容易并行；编译 Linux 内核是单一巨型任务，16 个 agent 都卡在同一点，解法是用 GCC 做已知正确的在线 oracle，随机让大部分文件由 GCC 编译、只有一部分由 Claude 的编译器处理，从而拆出独立的失败点。另有专门的 agent 负责合并重复代码等角色分工。',
      '局限与提醒：没有自己的 16 位 x86 后端（生成的代码超 60kb，超过 Linux 要求的 32k 限制，所以调用 GCC）；汇编器和链接器仍有 bug；生成代码效率低（开全部优化也比 GCC 关优化差）；作者认为已接近 Opus 的能力极限。完全自主开发有真实风险，人类在场才能保证质量和实时发现错误。',
    ],
    relevance:
      '以“从零构建编译器”作为 Claude 4 系列的能力基准，同时是“好验证器 + oracle”驱动长程 RL 的范例；其“测试输出对模型友好”的细节对设计 RL 环境的反馈格式也有用。',
    tags: ['Agent 架构', '长程任务与脚手架', '评测'],
    keywords: ['Agent 架构', '长程任务', '评测', 'agent teams', '编译器', 'Rust'],
  },
  {
    slug: 'AI-resistant-technical-evaluations',
    date: '2026-01-21',
    pointTitle: '抗 AI 的技术评测：一份被 Claude 逐代击穿的性能工程 take-home',
    originalTitle: 'Designing AI-resistant technical evaluations',
    url: 'https://www.anthropic.com/research/AI-resistant-technical-evaluations',
    author: 'Tristan Hume（性能优化团队负责人）',
    oneLiner:
      '每一代 Claude 都迫使团队重做用于招聘性能工程师的 take-home；文章复盘三版设计，并总结让评测“抗 AI”的经验。',
    bullets: [
      '原题（2024 年初起用，超过 1,000 人完成）：为仿真加速器优化代码，机器有手动管理的 scratchpad、VLIW、SIMD、多核，任务是并行树遍历，刻意不偏深度学习，Perfetto trace 可视化指令；原本 4 小时，后缩短到 2 小时；明确允许使用 AI。',
      '逐代被击败：到 2025 年 5 月 Claude 3.7 Sonnet 已使超过 50% 的候选人委托给 Claude Code 更优；Claude Opus 4 在 4 小时内超过几乎所有人类（于是用 Opus 4 找到卡住的位置作为 v2 起点）；Claude Opus 4.5 不到一小时达到通过线，2 小时内追平人类最佳。',
      'v3 尝试：先尝试 TPU 寄存器转置/bank conflict 题，失败，因为这类问题训练数据多、Claude 有大量经验；改成受 Zachtronics 游戏启发的极小受限指令集谜题，要求最小指令数，且故意不提供可视化与调试工具，使问题足够“分布外”；作者承认放弃了真实性，“真实性可能是我们再也负担不起的奢侈品”。',
      '公开挑战（单位为模拟器时钟周期）：Opus 4 多小时 2164；Opus 4.5 随意会话 1790；Opus 4.5 测试时算力框架 2 小时 1579；Sonnet 4.5 更长时间 1548；Opus 4.5 11.5 小时 1487；改进框架 1363；低于 1487 周期可联系招聘。',
      '观察：无限时间下人类专家仍优于模型，模型在长时间范围的优势尚未出现。',
    ],
    relevance:
      '这是“评测随模型进步快速饱和、需要持续构造分布外任务”的真实案例；做后训练评测集时也要预留“难度升级”机制。',
    tags: ['评测'],
    keywords: ['评测', '招聘评测设计', '基准饱和', 'take-home'],
  },
  {
    slug: 'demystifying-evals-for-ai-agents',
    date: '2026-01-09',
    pointTitle: 'Agent 评测体系：任务、试验、评分器、转录与 pass@k / pass^k',
    originalTitle: 'Demystifying evals for AI agents',
    url: 'https://www.anthropic.com/research/demystifying-evals-for-ai-agents',
    oneLiner:
      '系统讲清楚如何为多轮、有状态、会改环境的 Agent 设计可信的评测，从定义、评分器类型到从零到一的 8 步路线图。',
    bullets: [
      '术语：task（任务）、trial（一次尝试）、grader（评分器）、transcript（完整轨迹）、outcome（环境终态，如订票是否真的写入数据库）、evaluation harness 与 agent harness（评测 Agent 就是评测“脚手架+模型”）。',
      '三类评分器：代码型（字符串匹配、fail-to-pass 测试、静态分析、工具调用校验；快、便宜、客观但脆）；模型型（rubric、成对比较、多评委；灵活但非确定，需与人工校准）；人工（金标准但慢且贵）。打分可加权、二元或混合。',
      '能力评测与回归评测：能力评测起始通过率低，是“爬坡目标”，回归评测接近 100%；能力评测通过率升高后可“毕业”为回归集。不确定性用 pass@k（k 次中至少一次成功，随 k 升高）与 pass^k（k 次全部成功，随 k 降低）衡量；举例每次成功率 75%、3 次全成功约 42%；需要一致性的 Agent 用 pass^k。',
      '分类型建议：编码 Agent 用确定性测试 + 转录评分（SWE-bench Verified 一年内从 40% 到 >80%）；对话 Agent 多维评分（状态检查、轮数限制、LLM rubric）；研究 Agent 组合 groundedness、coverage、来源质量检查；计算机使用 Agent 需权衡 DOM 与截图的 token 与延迟。',
      '路线图：从 20 到 50 个真实失败任务起步；任务要让两个领域专家独立给出相同结论，0% pass@100 通常说明任务坏了；正反样本均衡；每次试验用干净环境；避免要求固定的工具调用顺序，给部分得分；评分器要防作弊；一定要读转录；监控能力评测饱和（Opus 4.5 在 CORE-Bench 最初 42%，修复评分过严、任务歧义等问题后升到 95%）。',
      '评测只是一层：与生产监控、A/B、用户反馈、人工转录审查、系统性人评组合，像“瑞士奶酪模型”。',
    ],
    relevance:
      '奖励函数和评测是同一类东西，其中“评分器抗作弊、读转录、饱和监控、pass^k 看稳定性”可以直接用于 RL 训练监控与后训练评测集建设。',
    tags: ['评测', '产品与工程实践'],
    keywords: ['评测', 'Agent 工程', 'pass@k', 'pass^k', '评分器', 'grader'],
  },
  {
    slug: 'effective-harnesses-for-long-running-agents',
    date: '2025-11-26',
    pointTitle: '长程 Agent 脚手架：初始化 Agent + 增量编码 Agent + 进度文件',
    originalTitle: 'Effective harnesses for long-running agents',
    url: 'https://www.anthropic.com/research/effective-harnesses-for-long-running-agents',
    oneLiner:
      '长程任务要跨多个上下文窗口，每个新会话都“失忆”；用初始化 Agent 搭环境、编码 Agent 每次只做一个功能并留下清晰产物，让进度可以交接。',
    bullets: [
      '失败模式：只靠 compaction 不够，Opus 4.5 在 Claude Agent SDK 里只给“克隆 claude.ai”这种高层 prompt 会（1）一次想做完所有事；（2）后期实例看到已有进展就宣布完成。',
      '两段式：第一个会话用专门 prompt 创建 init.sh、claude-progress.txt 和初始 git commit；之后每个会话只做增量进展并留下结构化更新（两者只是首条 prompt 不同，系统提示、工具、脚手架相同）。',
      '功能清单：初始化 Agent 把需求展开成 JSON 功能列表（claude.ai 克隆例子超过 200 项，全部初始标为 failing），编码 Agent 只能改 passes 字段，并有“删改测试是不可接受的”之类措辞强烈的指令；选用 JSON 是因为模型不太会随意改写 JSON，相比 Markdown 更稳。',
      '增量进展与测试：一次只做一个功能；每次改完用描述性 commit message 提交 git 并写进度摘要，保持环境干净。模型常未经端到端验证就标记完成，需要明确要求使用浏览器自动化工具（Puppeteer MCP）像人一样测试；限制是看不到浏览器原生弹窗。',
      '会话开场固定动作：pwd、读 git 日志和进度文件、读功能清单挑最高优先级未完成项、跑 init.sh 启动服务并做基础端到端冒烟测试。开放问题：单一通用 Agent 还是多专用 Agent（测试、QA、代码清理）更好；如何推广到科研、金融建模等。',
    ],
    relevance:
      '文末致谢提到 code RL 团队；功能清单加 passes 标记其实是把“可验证的完成标准”写进环境，对设计长程 RL 任务的奖励和防止过早宣布完成很有参考。',
    tags: ['Agent 架构', '上下文工程与记忆', '长程任务与脚手架'],
    keywords: ['Agent 架构', '上下文工程', '长程任务', 'harness', '进度文件', '功能清单'],
  },
  {
    slug: 'advanced-tool-use',
    date: '2025-11-24',
    pointTitle: '高级工具调用三件套：工具搜索、程序化调用、工具使用示例',
    originalTitle: 'Introducing advanced tool use on the Claude Developer Platform',
    url: 'https://www.anthropic.com/research/advanced-tool-use',
    oneLiner:
      '为解决“工具定义占上下文、中间结果污染上下文、schema 不足以表达用法”，发布 Tool Search Tool、Programmatic Tool Calling、Tool Use Examples 三个特性。',
    bullets: [
      'Tool Search Tool：工具定义标 defer_loading: true，Claude 先搜索再加载需要的 3-5 个工具；文中五服务器例子 58 个工具约占 55K token，内部见过工具定义占 134K token；启用后仅预加载约 500 token 的搜索工具，上下文消耗从约 77K 降到约 8.7K，约减 85%；MCP 评测准确率 Opus 4 从 49% 升到 74%，Opus 4.5 从 79.5% 升到 88.1%；不破坏 prompt caching；建议工具定义超过 10K token、10+ 工具时使用。',
      'Programmatic Tool Calling：给工具设置 allowed_callers，Claude 写 Python 在沙箱 Code Execution 里编排多个工具调用，中间结果由脚本处理而不进入模型上下文，只返回最终输出；预算合规例子把 200KB 原始费用数据压成 1KB 结果；复杂研究任务平均 token 从 43,588 降到 27,297（降 37%）；内部知识检索准确率 25.6% 到 28.5%，GIA 基准 46.5% 到 51.2%；20 次以上工具调用可省掉 19 次以上推理。',
      'Tool Use Examples：在工具定义里加 input_examples，展示日期格式、ID 约定、嵌套对象和可选参数的相关性；复杂参数处理的准确率从 72% 升到 90%。',
      '分层使用与最佳实践：上下文被工具定义撑大用 Tool Search；中间结果太大用程序化调用；参数出错用示例。工具名和描述要清晰便于搜索；常用的 3-5 个工具保持常驻加载；程序化调用要把返回格式写清楚，便于模型写解析代码。',
    ],
    relevance:
      '显示了“工具检索 + 代码编排”正在成为 Agent 工具使用的默认形态，做工具型 Agent 的 SFT/RL 数据时，轨迹里应包含检索工具和代码调用这类动作。',
    tags: ['工具设计与 MCP', '上下文工程与记忆'],
    keywords: ['工具设计', '上下文工程', 'API 特性', 'Tool Search', 'Programmatic Tool Calling'],
  },
  {
    slug: 'code-execution-with-mcp',
    date: '2025-11-04',
    pointTitle: 'MCP 代码执行：把工具变成代码 API，省掉 98.7% 的 token',
    originalTitle: 'Code execution with MCP: Building more efficient agents',
    url: 'https://www.anthropic.com/research/code-execution-with-mcp',
    oneLiner:
      '当接入的 MCP 工具成百上千时，一次性加载全部工具定义并让所有中间结果穿过模型会非常浪费；让 Agent 写代码调用以文件树呈现的 MCP 工具，可按需加载并在执行环境里处理数据。',
    bullets: [
      '两个痛点：工具定义占满上下文（上千个工具时模型在读请求前就要处理数十万 token）；中间结果反复穿过模型（例：2 小时会议转录要流过两次，多约 50,000 token，大文档复制还易出错）。',
      '做法：生成 ./servers/google-drive/getDocument.ts 这样的文件树，每个工具一个文件；Agent 通过列目录和读文件发现工具，也可加 search_tools 工具。文中示例把 token 用量从 150,000 降到 2,000，节省 98.7%。Cloudflare 有类似发现，称为 “Code Mode”。',
      '好处：渐进式披露；在代码里先过滤数据（1 万行表格只让模型看 5 行）；用循环、条件做控制流，而不是在 Agent 循环里反复调用工具和 sleep，也降低首 token 延迟。',
      '隐私：中间结果默认留在执行环境，模型只看到显式输出；MCP 客户端还可把 PII 替换成 [EMAIL_1] 之类占位符，下游工具调用时再还原，真实数据不经过模型。',
      '状态、技能与代价：Agent 可把中间结果写文件以便续做，也能把可用代码存成可复用函数，再加 SKILL.md 就成为 Skill。代价是需要安全的沙箱执行环境、资源限制与监控。',
    ],
    relevance:
      '模型擅长写代码而不擅长长链路工具调用，这提示 Agent RL 可以把“写代码编排工具”作为更省 token、更易验证的动作空间。',
    tags: ['工具设计与 MCP', '上下文工程与记忆', '安全与遏制'],
    keywords: ['工具设计', '上下文工程', '安全', 'MCP', '代码执行', 'token'],
  },
  {
    slug: 'claude-code-sandboxing',
    date: '2025-10-20',
    pointTitle: '沙箱隔离：用文件系统加网络双隔离取代逐条权限确认',
    originalTitle: 'Beyond permission prompts: making Claude Code more secure and autonomous',
    url: 'https://www.anthropic.com/research/claude-code-sandboxing',
    oneLiner:
      'Claude Code 基于 OS 级沙箱划定边界，让 Agent 在边界内自由运行，内部使用中沙箱安全地减少了 84% 的权限提示。',
    bullets: [
      '问题：默认只读、需要逐项授权会造成“审批疲劳”，用户不再认真看批准内容，反而更不安全。',
      '两道边界缺一不可：文件系统隔离（只能读写指定目录，防止被提示注入的 Claude 改系统敏感文件）与网络隔离（只能连批准的服务器，防止泄露 SSH 密钥或下载恶意软件）；只有网络隔离则沙箱可被逃逸，只有文件隔离则无法防外泄。',
      '实现：沙箱运行时建立在 Linux bubblewrap 和 macOS seatbelt 之上，覆盖命令派生的所有子进程；网络访问只通过 unix domain socket 连到沙箱外的代理服务器，由代理限制域名，并对新域名请求让用户确认；可配置路径和域名，无需起容器；已开源；在 Claude Code 里运行 /sandbox 使用。',
      'Claude Code on the web：每个会话在隔离云沙箱里运行；git 凭据、签名密钥永远不放进沙箱，通过自定义代理服务做 git 操作，沙箱内用受限范围凭据认证，代理校验 token、分支名和仓库目的地。',
    ],
    relevance:
      'RL 训练的代码执行环境同样需要沙箱化，文件与网络双隔离的设计适合直接借鉴，用来防止训练中的 reward hacking 和越权访问。',
    tags: ['安全与遏制', 'Agent 架构', '基础设施与推理系统'],
    keywords: ['安全', 'Agent 架构', '基础设施', '沙箱', 'bubblewrap', 'seatbelt', '权限'],
  },
  {
    slug: 'equipping-agents-for-the-real-world-with-agent-skills',
    date: '2025-10-16',
    pointTitle: 'Agent Skills：用渐进式披露按需加载的“能力文件夹”',
    originalTitle: 'Equipping agents for the real world with Agent Skills',
    url: 'https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills',
    updateNote: '文首更新：2025-12-18 已将 Agent Skills 发布为跨平台开放标准。',
    oneLiner:
      'Skill 是含 SKILL.md 的文件夹，打包指令、脚本和资源，Agent 按需发现并加载，把通用 Agent 变成专用 Agent。',
    bullets: [
      '结构：SKILL.md 必须以带 name 和 description 的 YAML frontmatter 开头；启动时只把各 skill 的元数据放进 system prompt（第一层披露），触发后才读 SKILL.md 正文（第二层），正文再引用 forms.md、reference.md 之类附加文件（第三层，如 PDF skill 把填表指令单独放 forms.md）。因为 Agent 有文件系统和代码执行工具，能打包进 skill 的上下文量“实际上无上限”。',
      'Skill 可带可执行代码：例如 PDF skill 自带预写的 Python 脚本提取表单字段，Claude 运行脚本时无需把脚本或 PDF 读入上下文，且代码具有确定性。',
      '开发建议：先用评测找出能力缺口再增量构建；SKILL.md 过大就拆分，互斥或少共用的内容走不同路径以省 token；从 Claude 视角观察使用轨迹，特别关注 name 和 description；让 Claude 把成功做法和常见错误沉淀进 skill。',
      '安全与展望：恶意 skill 可能引入漏洞或让 Claude 外泄数据，只安装可信来源，不可信来源要先审计；希望 Agent 能自己创建、编辑和评估 Skills。',
    ],
    relevance:
      'Skill 是不改权重的“程序性记忆”，与后训练互补：可用评测发现缺口，决定是写 skill 还是做数据微调。',
    tags: ['Agent 架构', '上下文工程与记忆', '工具设计与 MCP'],
    keywords: ['Agent 架构', '上下文工程', '工具设计', 'Skills', 'SKILL.md', '渐进式披露'],
  },
  {
    slug: 'effective-context-engineering-for-ai-agents',
    date: '2025-09-29',
    pointTitle: '上下文工程：把有限的注意力预算花在高信号 token 上',
    originalTitle: 'Effective context engineering for AI agents',
    url: 'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents',
    oneLiner:
      '上下文工程是 prompt 工程的自然延伸，核心问题是“什么样的上下文配置最可能产生期望行为”，目标是用最小的高信号 token 集合换取最大的成功概率。',
    bullets: [
      '为什么重要：存在 context rot，即 token 越多召回越差；根源是 transformer 中 n 个 token 有 n² 对注意力关系，且训练数据里短序列居多；因此上下文是边际收益递减的有限资源（“注意力预算”）。',
      '上下文构成：System prompt 要在“硬编码 if-else”与“过于笼统”之间找到合适的“高度”；工具集要精简、不重叠（人都说不清该用哪个工具，Agent 也不行）；示例要少而精的规范样例，而不是塞满边界情况清单。',
      '检索：从预先 embedding 检索转向“即时（just-in-time）”检索，Agent 只保存文件路径、查询、链接等轻量标识，运行时用工具按需加载；Claude Code 用 head、tail 之类命令分析大数据而不把全量数据读入上下文；文件名、目录层级、时间戳都是渐进式披露的信号；很多场景适合混合策略。',
      '长程任务三招：Compaction（接近窗口上限时摘要并重开窗口，保留架构决策、未解 bug，丢弃冗余工具输出；最轻量的做法是清除旧工具结果）；结构化笔记（NOTES.md、待办清单，Claude 玩宝可梦时自己维护计数和地图）；Sub-agent 架构（子智能体用干净上下文大量探索，只返回约 1,000 到 2,000 token 的精炼摘要）。',
      '选择依据与趋势：来回对话多用 compaction；有明确里程碑的迭代开发用笔记；复杂研究分析用多智能体并行。模型越强，所需的规定性工程越少。',
    ],
    relevance:
      'context rot 与长上下文训练分布相关，直接影响 Agent RL 的轨迹设计；compaction、记忆工具、子智能体摘要都是长程 RL 环境里需要显式建模的上下文管理动作。',
    tags: ['上下文工程与记忆', 'Agent 架构'],
    keywords: ['上下文工程', 'Agent 架构', '记忆', 'context rot', 'compaction', '注意力预算'],
  },
  {
    slug: 'a-postmortem-of-three-recent-issues',
    date: '2025-09-17',
    pointTitle: '推理事故复盘：路由错误、输出损坏与 TPU 近似 top-k 编译 bug',
    originalTitle: 'A postmortem of three recent issues',
    url: 'https://www.anthropic.com/research/a-postmortem-of-three-recent-issues',
    oneLiner:
      '8 月到 9 月初三个相互叠加的基础设施 bug 间歇性降低了 Claude 的回答质量，文章公开了原因、诊断难点和改进措施；强调从不因需求、时段或负载降低模型质量。',
    bullets: [
      '部署背景：通过第一方 API、Amazon Bedrock、Google Vertex AI 在 AWS Trainium、NVIDIA GPU、Google TPU 多种硬件上提供服务，要求各实现严格等价。',
      'Bug 1 上下文窗口路由错误：8 月 5 日起部分 Sonnet 4 请求被误路由到为 1M 上下文准备的服务器，起初影响 0.8%；8 月 29 日负载均衡变更后，8 月 31 日最糟一小时达 16%；路由有“粘性”，所以部分用户受影响更重；约 30% 的 Claude Code 用户至少有一条消息受影响。',
      'Bug 2 输出损坏：8 月 25 日 TPU 服务器的配置错误（运行时性能优化导致）偶尔给本不该出现的 token 高概率，如英文提问却出现泰文或中文字符、代码语法错误；9 月 2 日回滚，并在部署流程中加入“意外字符输出”的检测测试。',
      'Bug 3 近似 top-k 的 XLA:TPU 误编译：模型用 bf16 算下一 token 概率，而向量处理器原生是 fp32，编译器为优化会把部分算子转成 fp32，造成精度不一致、对最大概率 token 的判断不一致（2024 年 12 月曾因此在 temperature 为 0 时丢最高概率 token，当时只打了补丁）；8 月 26 日重写采样代码时移除补丁，暴露出近似 top-k 在特定 batch size 和配置下返回错误结果；最终改用精确 top-k 并把一些算子统一为 fp32 精度。',
      '诊断困难：评测没抓到退化（Claude 对单次错误恢复得很好）、各平台症状不同、过度依赖有噪声的评测、没能把网上反馈与具体变更对上。',
      '改进：更敏感、能区分正常与异常实现的评测；在真实生产系统上持续跑质量评测；更快的调试工具；继续收集用户反馈（Claude Code 的 /bug、应用里的踩按钮）。',
    ],
    relevance:
      '采样、top-p、bf16 与 fp32 精度对齐这类问题，也是 RL 训练里“推理引擎与训练引擎 logprob 不一致”的同类根因，值得做 RLHF/GRPO 的人参考。',
    tags: ['基础设施与推理系统', '评测'],
    keywords: ['基础设施', '评测', '推理系统', '事故复盘', 'TPU', 'top-k', 'bf16'],
  },
  {
    slug: 'writing-tools-for-agents',
    date: '2025-09-11',
    pointTitle: '工具设计：用评测驱动、让 Agent 自己优化工具',
    originalTitle: 'Writing effective tools for agents — with agents',
    url: 'https://www.anthropic.com/research/writing-tools-for-agents',
    oneLiner:
      '工具是“确定性系统与非确定性 Agent 之间的契约”，要为 Agent 而不是为开发者设计，并用评测加 Claude Code 迭代优化。',
    bullets: [
      '流程：先做原型（本地 MCP 或 Desktop Extension）、再用真实场景生成评测任务（要复杂、可验证，避免过于简单的沙箱任务）、程序化运行 Agent 循环并收集准确率、运行时间、工具调用数、token 消耗和工具错误，最后把评测转录拼接后交给 Claude Code 分析并改工具。要求评测 Agent 在工具调用前输出推理和反馈块，可触发思维链；用 held-out 测试集避免对“训练”评测过拟合。',
      '选对工具与命名：不要只是包装 API；用 search_contacts 取代 list_contacts，用 schedule_event 合并多步，以节省上下文；工具太多或重叠会干扰 Agent。命名空间（如 asana_search / jira_search）；前缀与后缀命名对评测结果有不小影响，因模型而异。',
      '返回有意义的上下文：把 UUID 换成语义化名称（或 0 起始编号）能显著减少检索幻觉；用 response_format 枚举（concise / detailed）控制详细度，文中示例为 206 token 对 72 token。',
      '控制响应量：分页、范围选择、过滤、截断并给出引导式提示；Claude Code 默认把工具响应限制为 25,000 token。',
      '描述写作：像向新人解释一样把隐含上下文写明，参数名要无歧义（user_id 而非 user）；文中称对工具描述的精细改进帮助 Claude Sonnet 3.5 达到 SWE-bench Verified SOTA；web search 工具曾因模型多余地给 query 追加 2025 而被发现并通过改描述纠正。',
    ],
    relevance:
      '“工具响应格式、命名、截断会影响工具调用成功率”是构造 Agent SFT/RL 轨迹时必须控制的环境变量；评测加 held-out 集的做法也适用于工具型 RL 环境。',
    tags: ['工具设计与 MCP', '评测', '上下文工程与记忆'],
    keywords: ['工具设计', '评测', '上下文工程', 'MCP', '工具描述', 'held-out'],
  },
  {
    slug: 'desktop-extensions',
    date: '2025-06-26',
    pointTitle: 'Desktop Extensions（.mcpb）：把 MCP 服务器打包成一键安装包',
    originalTitle: 'Desktop Extensions: One-click MCP server installation for Claude Desktop',
    url: 'https://www.anthropic.com/research/desktop-extensions',
    updateNote: '文首更新：2025-09-11 起扩展名由 .dxt 改为 .mcpb，旧的 .dxt 仍可用。',
    oneLiner:
      '把整个本地 MCP 服务器连同依赖打成单个 zip 包，用户双击点“安装”即可，解决 MCP 安装门槛高的问题。',
    bullets: [
      '痛点：需要装 Node/Python 运行时、手改 JSON 配置、依赖冲突、没有发现渠道、更新要手动重装。',
      '包结构：.mcpb 是 zip，必需文件只有 manifest.json（声明元数据、tools、prompts、用户配置、运行时要求），服务器和依赖可放在 server/、node_modules/ 或 lib/；支持 Node.js、Python 和二进制三种类型。',
      '运行时与配置：Claude Desktop 内置 Node.js 运行时；扩展自动更新；API Key 等敏感配置存入操作系统钥匙串，manifest 里用 ${user_config.xxx} 模板占位并支持按平台覆盖。',
      '工具链：mcpb init 生成 manifest、mcpb pack 校验并打包；同时开源规范、打包与校验工具、参考实现和 TypeScript schema，规范版本号刻意定为 0.1。',
      '企业能力：组策略 / MDM 支持、预装白名单、屏蔽特定扩展或发布者、关闭扩展目录或部署私有目录；内置精选扩展目录，提交需经质量与安全审核。',
    ],
    relevance:
      '偏分发与生态，和后训练关系较弱；但 MCP 工具的可安装性影响 Agent 的工具环境，做 Agent 评测环境时可参考其 manifest 化的工具声明方式。',
    tags: ['工具设计与 MCP', '基础设施与推理系统', '安全与遏制'],
    keywords: ['工具生态', 'MCP', '基础设施', '安全', 'mcpb', 'dxt', 'Desktop Extensions'],
  },
  {
    slug: 'confidential-inference-trusted-vms',
    date: '2025-06-18',
    pointTitle: '机密推理：用可信虚拟机让数据和权重“只在处理瞬间才解密”',
    originalTitle: 'Confidential Inference via Trusted Virtual Machines',
    url: 'https://www.anthropic.com/research/confidential-inference-trusted-vms',
    updateNote: '与 Pattern Labs 合作的报告配套文章。',
    oneLiner:
      '基于机密计算构建信任链，使用户数据和模型权重除了在受限、可验证环境里被处理的瞬间外，始终保持加密。',
    bullets: [
      '指导原则与明文位置：敏感数据只在处理点才以明文出现；通过对软件做远程证明（attestation），再用证明结果决定哪些软件能使用密钥。明文出现的两个位置：API Server（处理 prompt、转 token）和 Inference Server（在加速器上生成 token）；模型权重只有 Inference Server 接触。',
      '设计：因为并非所有加速器都完整支持机密计算，探索在一个小而安全的“模型加载与调用器（loader）”之上实现 Inference Server；只有 loader 能接触明文，系统其余部分不可信但可向它发请求，所以只要 loader 正确运行，保密要求就成立。',
      '可信环境三要素：加密且硬件隔离的内存、禁用调试功能、运行正确代码的密码学证明；后两项借助 TPM 作为信任根度量启动各阶段，keyserver 验证证明后才释放解密密钥。',
      '局限与未来：加速器共享加密主机内存的能力尚不成熟，目前依赖算力供应商保证物理机房与 hypervisor 的安全；未来可在 loader 层加更多保护，例如对持有明文权重的服务器做出口带宽限制、或要求安全分类器的签名才允许推理。',
    ],
    relevance:
      '偏基础设施安全，与训练无直接关系，但对理解“模型权重保护”和企业数据合规部署有价值。',
    tags: ['安全与遏制', '基础设施与推理系统'],
    keywords: ['安全', '基础设施', '机密计算', 'TPM', 'attestation', '可信虚拟机'],
  },
  {
    slug: 'multi-agent-research-system',
    date: '2025-06-13',
    pointTitle: '多智能体研究系统：Lead 编排 + 并行 Subagent',
    originalTitle: 'How we built our multi-agent research system',
    url: 'https://www.anthropic.com/research/multi-agent-research-system',
    oneLiner:
      'Claude Research 功能用 orchestrator-worker 多智能体架构实现，文章总结了从原型到生产的架构、提示词、评测与可靠性经验。',
    bullets: [
      '架构：LeadResearcher 分析问题、制定策略并把计划存入 Memory（因为上下文超过 200,000 token 会被截断），再并行派生 Subagent 各自搜索、用 interleaved thinking 评估结果；与静态 RAG 的区别是多步动态检索。',
      '效果与用量：Claude Opus 4 做 Lead + Claude Sonnet 4 做 Subagent，在内部研究评测上比单 Agent Opus 4 高 90.2%，尤其适合广度优先的查询。BrowseComp 上三个因素解释 95% 的方差，其中 token 用量单独解释 80%；Agent 约比聊天多用 4 倍 token，多智能体约 15 倍。',
      '提示词经验：教 Lead 如何委派、按问题复杂度缩放投入（简单事实 1 个 Agent 3-10 次工具调用；对比 2-4 个 Subagent 各 10-15 次；复杂研究 10+ 个）；先宽后窄的搜索；并行化（Lead 并行起 3-5 个 Subagent、Subagent 并行 3+ 工具）把复杂查询研究时间最多缩短 90%；让 Claude 自己改工具描述，测试几十次后重写，使后续 Agent 任务完成时间下降 40%。',
      '评测：从约 20 个查询的小样本起步；单次 LLM-as-judge 调用输出 0.0-1.0 分和通过/不通过，与人评最一致；对改变状态的 Agent 用终态评测；人工测试仍不可缺。',
      '工程：Agent 有状态且错误会累积，需支持从出错点恢复；用 rainbow deployment 逐步切流量；Subagent 把输出写到文件系统以减少“传话游戏”；当前 Lead 同步等待 Subagent 是瓶颈。',
    ],
    relevance:
      'token 预算与多 Agent 并行直接对应 RL 里的测试时算力扩展；LLM-as-judge 与终态评测是设计 Agent 奖励信号时的现成参考。',
    tags: ['Agent 架构', '评测', '基础设施与推理系统'],
    keywords: ['Agent 架构', '评测', '基础设施', '多智能体', 'Subagent', 'orchestrator-worker', 'Research'],
  },
  {
    slug: 'claude-code-best-practices',
    date: '2025-04-18',
    pointTitle: 'Claude Code 智能体编码工作流：CLAUDE.md、先规划后编码、测试驱动与多 Claude 并行',
    originalTitle: 'Claude Code: Best practices for agentic coding',
    url: 'https://www.anthropic.com/research/claude-code-best-practices',
    updateNote:
      '文首注明：2026-01-26 起该文不再维护，最新版见官方文档 code.claude.com/docs/en/best-practices。',
    oneLiner:
      'Claude Code 刻意做成底层、不预设工作流的工具，这篇总结了 Anthropic 内部和外部工程师验证过的通用使用模式。',
    bullets: [
      'CLAUDE.md：启动对话时自动拉入上下文的文件，可放常用命令、代码风格、测试说明等；可放在仓库根、父目录、子目录或 ~/.claude/；需要像 prompt 一样迭代调优，Anthropic 内部会用 prompt improver 并加 “IMPORTANT” 之类强调。',
      '权限与工具：默认保守，需要授权；可用 /permissions、settings.json 或 --allowedTools 管理白名单；可通过 bash、MCP（.mcp.json 可入库共享）、.claude/commands 下的自定义斜杠命令（含 $ARGUMENTS）扩展工具。',
      '三种工作流：探索、规划、编码、提交（前两步关键，否则模型容易直接写代码；规划阶段用 “think” 触发 extended thinking，并建议用 subagent 保护上下文）；TDD（先写测试并确认失败、提交测试，再让 Claude 写实现并不许改测试；可用独立 subagent 验证没有过拟合测试）；给截图或设计稿作为视觉目标，迭代 2-3 次。',
      'Safe YOLO 与优化技巧：--dangerously-skip-permissions 仅建议在无网络的容器里使用，因为有数据丢失和提示注入外泄的风险。指令越具体首次成功率越高；尽早纠偏（Escape 中断、双击 Escape 回退）；长会话用 /clear 保持上下文聚焦；复杂任务用 Markdown 清单做草稿本。',
      '自动化与并行：claude -p 无头模式可接入 CI、做 issue 分诊或当 linter；一个 Claude 写、另一个 Claude 审；多个 git checkout 或 git worktree 并行；fan-out（生成任务列表后逐个调用）与 pipeline 两种模式。',
    ],
    relevance:
      '把“验证目标（测试、截图）+ 迭代”作为 Agent 提效核心，对应 RL 里可验证奖励的思路；多 Claude 写/审分离也是构造评审型数据的现成范式。',
    tags: ['产品与工程实践', '上下文工程与记忆', '工具设计与 MCP'],
    keywords: ['Agent 编码实践', '上下文工程', '工具设计', 'CLAUDE.md', 'Claude Code', 'TDD', 'worktree'],
  },
  {
    slug: 'claude-think-tool',
    date: '2025-03-20',
    pointTitle: '“think” 工具：给 Agent 一个专用的草稿本',
    originalTitle: 'The "think" tool: Enabling Claude to stop and think in complex tool use situations',
    url: 'https://www.anthropic.com/research/claude-think-tool',
    updateNote:
      '文首更新（2025-12-15）：extended thinking 能力提升后，大多数情况下推荐直接用 extended thinking 代替专用 think 工具。',
    oneLiner:
      '在工具调用链中加一个什么都不做、只把“想法”追加进日志的 think 工具，为模型提供处理外部信息时的结构化思考空间，在策略密集的任务上提升显著。',
    bullets: [
      '与 extended thinking 不同：后者发生在开始生成响应之前；think 工具用于模型拿到工具结果等新信息之后的中途思考。工具定义只有一个 thought 字符串参数，不获取新信息也不改数据库。',
      'τ-bench 评测（指标 pass^k，衡量 k 次试验全部成功的概率，强调一致性）：航空领域 think + 优化 prompt 的 pass^1 为 0.570，基线 0.370，相对提升 54%；零售领域单用 think 为 0.812，基线 0.783。（注：原文正文与表格的个别数字略有出入，引用时以正文为准。）',
      '航空领域最佳配置是 think 工具搭配带示例的优化 prompt（例：列出适用规则、检查信息是否收集齐、验证行动是否合规）；提升在 pass^k 到 k=5 仍保持。',
      'SWE-bench 上给 Claude 3.7 Sonnet 加类似工具，贡献了 0.623 的 SOTA 成绩；隔离实验平均提升 1.6%（n=30 对 n=144，p<.001）。',
      '适用与指引：适用于分析工具输出、策略密集环境、连续决策且出错代价高；不适用于非顺序工具调用、简单指令遵循。复杂指引放进 system prompt 比放进工具描述更有效。',
    ],
    relevance:
      '可看作“推理 token 作为中间工具”的轻量实现；pass^k 这种一致性指标也适合用来评估 RL 后模型在策略遵循任务上的稳定性。',
    tags: ['工具设计与 MCP', '评测'],
    keywords: ['工具设计', '评测', '推理', 'think', 'τ-bench', 'pass^k', 'extended thinking'],
  },
  {
    slug: 'swe-bench-sonnet',
    date: '2025-01-06',
    pointTitle: '极简脚手架：用 Bash + 编辑两个工具刷到 SWE-bench Verified 49%',
    originalTitle: 'Raising the bar on SWE-bench Verified with Claude 3.5 Sonnet',
    url: 'https://www.anthropic.com/research/swe-bench-sonnet',
    oneLiner:
      '升级版 Claude 3.5 Sonnet 在 SWE-bench Verified 达到 49%（此前 SOTA 45%），脚手架刻意做到最小，把控制权尽量交给模型。',
    bullets: [
      'Agent 只有一个 prompt、一个 Bash 工具和一个 Edit 工具（view/create/str_replace/insert/undo_edit）；持续采样直到模型自己认为完成或超过 200k 上下文。prompt 只给建议步骤（探索仓库、写复现脚本、改源码、重跑确认、考虑边界情况），不设严格的状态转移。',
      '工具“防错”：要求绝对路径；改文件用字符串替换（old_str 必须恰好匹配一处才执行），文中说这种方式可靠性最高。',
      '分数表（同一脚手架）：Claude 3.5 Sonnet（新）49%，此前 SOTA 45%，Claude 3.5 Sonnet（旧）33%，Claude 3 Opus 22%。',
      '作者列的挑战：运行耗时长、token 成本高（许多成功运行需上百轮、>100k token）；评分环境问题；隐藏测试导致模型误以为成功；没有给模型看图片/文件的多模态手段。',
      'SWE-bench Verified 是人工审核过可解的 500 题子集；评测的是“模型+脚手架”整个 Agent，而不是单模型。',
    ],
    relevance:
      '展示了 Agent 评测里脚手架与环境对分数的影响，也是后续《基础设施噪声》文章的前传；对设计 SWE 类 RL 环境（工具、评分、隐藏测试）很有参考价值。',
    tags: ['评测', 'Agent 架构', '工具设计与 MCP'],
    keywords: ['评测', 'Agent 架构', '工具设计', 'SWE-bench', '脚手架'],
  },
  {
    slug: 'building-effective-agents',
    date: '2024-12-19',
    pointTitle: '工作流与智能体：构建有效 Agent 的五种组合模式',
    originalTitle: 'Building effective agents',
    url: 'https://www.anthropic.com/research/building-effective-agents',
    updateNote: '文首更新说明：2024 年 12 月以来工具生态变化很大，现行做法见 Claude Managed Agents。',
    oneLiner:
      '最成功的 Agent 实现用的不是复杂框架，而是简单、可组合的模式；先找最简单的方案，复杂度只在确实有收益时才增加。',
    bullets: [
      '区分 Workflow（LLM 和工具按预定义代码路径编排）与 Agent（LLM 动态决定自己的流程和工具使用）；基础积木是 augmented LLM（LLM + 检索、工具、记忆），文中提到可用 MCP 接入工具生态。',
      '五种工作流：Prompt chaining（带 gate 的串行拆分）、Routing（分类后分流，例如易问题给小模型、难问题给大模型）、Parallelization（Sectioning 拆分并行 / Voting 多次投票）、Orchestrator-workers（中心 LLM 动态拆任务给 worker）、Evaluator-optimizer（一个生成、一个评估，循环改进）。',
      'Agent 本质是“LLM 在循环里基于环境反馈使用工具”；自主性意味着更高成本和误差累积的风险，建议在沙箱里充分测试并加护栏。',
      '三条原则：保持简单；通过显式展示规划步骤保持透明；用充分的工具文档和测试精心设计 ACI（Agent-Computer Interface）。',
      '工具设计附录：给模型足够 token 先“思考”；格式贴近互联网上自然出现的文本；避免需要精确计数或转义的格式开销；Poka-yoke（防呆）设计，例如 SWE-bench Agent 把相对路径改成必须用绝对路径后，模型用得毫无错误。',
    ],
    relevance:
      '是后面所有 Agent 工程文章的总纲；评估 Agent 能力、设计 RL 环境时，这五种模式就是常见的轨迹结构。',
    tags: ['Agent 架构', '工具设计与 MCP'],
    keywords: ['Agent 架构', '工具设计', 'workflow', 'ACI', 'prompt chaining', 'routing'],
  },
  {
    slug: 'contextual-retrieval',
    date: '2024-09-19',
    pointTitle: '上下文检索：给每个 chunk 补上“出处上下文”再做 RAG 检索',
    originalTitle: 'Introducing Contextual Retrieval',
    url: 'https://www.anthropic.com/research/contextual-retrieval',
    updateNote:
      '文首提醒：知识库小于 200,000 token（约 500 页）时可直接放进 prompt，不必 RAG；prompt caching 可使延迟降低 2 倍以上、成本最多降 90%。',
    oneLiner:
      '传统 RAG 切 chunk 时丢了上下文，导致检索失败；用 Claude 给每个 chunk 生成一段说明性上下文再做 embedding 和 BM25，可大幅降低检索失败率。',
    bullets: [
      '方法由 Contextual Embeddings 和 Contextual BM25 两个子技术组成；生成的上下文通常 50 到 100 token，拼在 chunk 前面，再做 embedding 并建 BM25 索引。',
      '动机例子：“The company’s revenue grew by 3%…” 这个 chunk 本身没说是哪家公司、哪个季度，所以检索不到；补上 “This chunk is from an SEC filing on ACME corp’s performance in Q2 2023…” 后才可检索。',
      '结果（top-20 chunk 检索失败率）：Contextual Embeddings 降低 35%（5.7% → 3.7%）；加上 Contextual BM25 降低 49%（5.7% → 2.9%）；再加 rerank 降低 67%（5.7% → 1.9%，文中用 Cohere reranker）。',
      '成本：借助 prompt caching，文档只需缓存一次，一次性生成带上下文 chunk 的成本约 $1.02 / 百万文档 token（假设 800 token chunk、8k token 文档、50 token 指令、100 token 上下文）。',
      '其他结论：Embeddings+BM25 优于单独 embedding；测试中 Voyage 和 Gemini embedding 最好；给模型 top-20 chunk 比 top-10、top-5 更有效；上述收益可叠加。',
    ],
    relevance:
      '属于“给模型喂什么上下文”的检索侧工程，后训练数据构造里的 RAG 样本、检索增强评测都可借鉴“chunk 加上下文”的思路。',
    tags: ['上下文工程与记忆'],
    keywords: ['RAG', '检索', '上下文工程', 'BM25', 'embedding', 'rerank'],
  },
]
