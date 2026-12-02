import type { Chapter } from './types'
import jevDemoCode from './code/jev_system_one.py?raw'

export const ch10Jev: Chapter = {
  id: 'ch10',
  number: 10,
  slug: 'jev-system-one',
  title: 'System One 判断模型全解：Jev、类型化原语、概率校准与 RLCD / Laya 实战',
  shortTitle: 'System One 与 Jev',
  englishTitle: 'System One Judgment Models: Jev, Calibration & Laya/RLCD',
  subtitle: '为什么大模型不该什么事都“先写一段作文再正则抽取”？拆解 Jev 的类型化决策契约、概率校准科学、车端门控架构与开源复现。',
  estimatedMinutes: 45,
  tags: ['System One', 'Jev', 'Choice/Score/Noul', '概率校准', 'ECE / Brier', 'Laya', 'NanoJev', 'RLCD', '工具门控'],
  keyTakeaways: [
    'System One 判断模型把“开放文本生成 + 字符串解析”替换为“共享 State + 类型化问题 → 校准概率与置信度”，零生成 Token、零 Schema 语法越界。',
    '三大核心原语 Choice / Score / Noul 各司其职；Score 采用基于峰值距离的置信度惩罚以识别首尾两极分裂，Choice 常配伴随 Noul 防范“被迫选一个”闭世界陷阱。',
    'Top-1 准确率高不等于概率可信：风险敏感路由与 Bayes 最小期望损失依赖 Reliability Diagram、ECE、Brier Score 与独立 calibration 集温度缩放。',
    '严密区分三类同名“RLCD”：学术对比蒸馏 (arXiv:2307.12950) 优化生成式对话 PPO；TypeSafe 闭源 RLCD 细节未公开；Laya 开源配方用严格适当评分规则 + 零均值高斯扰动 + Soft CE 优化判别分布。',
    '在车端座舱语音代理中，System One 负责语义判别与不确定性分流，但权限白名单、行车挡位联锁与间接提示注入防御 (arXiv:2609.28613) 必须由确定性代码兜底。',
  ],
  sections: [
    {
      id: 'ch10-system-one-fable',
      title: '10.1 System One 判断模型：从“先写病历再抽取”到一拍即决',
      level: '入门',
      summary: '为什么海量系统内决策不需要语言模型吐出几百个 Token？理解 Kahneman 双系统视角下的 Jev 契约。',
      blocks: [
        {
          type: 'fable',
          title: '急诊分诊台的 0.2 秒拍板 vs 实习医生的两千字病历',
          subtitle: '同样是救护车刚到的伤员，为什么分诊台永远不让你等一篇长篇大论？',
          story: [
            '深夜的急诊分诊台外同时停下三辆车。台前坐着一位从业二十年的值班老护士（**System One**），旁边工位坐着刚轮转来的新晋住院医（**System Two**）。',
            '住院医坚持一套严谨流程：先铺开标准病历纸，从头到脚写两千字《症状与鉴别诊断综述》，在最后一行按固定格式写上 `{"去向": "抢救室"}`。只要格式多了一个逗号或者写歪了括号，分诊系统就得打回去让他重写一遍。',
            '老护士看一眼心电监护和面色（共享 **State**），几乎瞬间按亮台面上的三个实体按钮：**去向选抢救室（把握 0.94）**、**紧急程度 4.7/5**、**是否需要立刻通知麻醉科（是，概率 0.89；若把握低于 0.70 则亮黄灯请住院医复核）**。她一个字废话也没写，但系统立刻按按钮信号把不同伤员准确分流进不同通道。',
          ],
          takeaway:
            '在路由、风控、过滤、工具前置校验等机器间决策里，我们真正要的不是一段优美的自然语言，而是绑定到固定选项的校准概率；System One 模型省去全部自回归文本生成与 JSON 解析环节，让代码用“确定性阈值 + 概率”直接接管流转。',
        },
        {
          type: 'prose',
          paragraphs: [
            '2026 年 9 月，TypeSafe AI（由 Diogo Almeida 创立）发布早期预览版商用模型 **Jev**，提出 **System One 模型**概念。命名灵感来自两处：心理学家 Daniel Kahneman《思考，快与慢》中的 **System 1（快直觉、低能耗）vs System 2（慢推理、高能耗）**，以及经济学家 William Stanley Jevons 的 **Jevons 悖论（Jevons Paradox）**——当单次语义判断的延迟与成本下降一两个数量级后，工程系统会在每条链路里嵌入多得多的细粒度判断，而非减少总调用量。',
            '与普通大语言模型“输入 Prompt、逐 Token 自回归吐出文本、再由调用方解析 JSON/正则提取答案”的契约完全不同，Jev 的请求-响应契约极为克制：调用方一次性提交共享上下文 **`state`**（支持文本、JSON 对象/数组或图像）与一组带 ID 的**类型化问题字典 `questions`**，服务端在**单次响应**中并行返回每个问题对应的类型化答案、完整概率分布与置信度，**不生成任何自由文本 Token（`output_tokens = 0`）**，从结构上杜绝 Schema 越界与 JSON 解析错误。',
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '开源 vs 闭源核实边界：Jev 自身内部结构未公开',
          body: [
            'TypeSafe 官方公开的 `POST https://api.typesafe.ai/v1/systemone`（如 `jev`、`jev-1.14.0`）属于闭源商用 API：**其真实参数量、网络骨架（编码器还是解码器）、训练语料配比以及所谓 RLCD 奖励函数与采样器均未公开**。官方文档公布的参考定价为 `$0.042 / MTok` 输入、`$0` 输出，典型延迟约 `70ms–500ms`，并在 4 个自家工作流评测上声称达到最高 `193.6x` 加速与 `444.6x` 降本（同时明确标注为美西端点上界收益，并非所有任务都有相同倍数）。',
            '因此本章严格区分两件事：**官方 API 契约与数学置信度公式**以 TypeSafe 文档为准；**底层网络结构与可复现训练方案**则基于开源社区独立复现项目 **Laya**（322M–421M 双向编码器 + 决策头）、**NanoJev**（基于 `Qwen3-0.6B` 的轻量判断头）及公开论文，绝不把开源复现当成 Jev 的官方内部机密。',
          ],
        },
        {
          type: 'table',
          title: '四种语义判别范式工程对比',
          headers: ['范式', '输出形式', '新增标签/问题是否重训', '概率校准与不确定性', '主要工程痛点'],
          rows: [
            [
              'System One（Jev / Laya / NanoJev）',
              '原生类型化字段 + 完整概率分布 + 置信度',
              '无需重训，改请求中 `questions` / `criteria` 即可',
              '训练目标与后处理直接围绕概率校准设计',
              '长步规划/复杂数学推导不适合单步直觉；高选项数受限于候选窗口或词表',
            ],
            [
              '生成式 LLM-as-Judge（GPT / Qwen 等）',
              '自回归文本或约束 JSON（`xgrammar`）',
              '无需重训，修改 Prompt 即可',
              '直接读表面词或口头置信度普遍偏高，极度依赖额外校准',
              'Decode 访存带宽受限导致延迟/费用高；同提示词问多题易互相干扰',
            ],
            [
              '传统有监督分类器 / 专用头',
              '固定类别 Softmax 向量',
              '必须重标数据并重训或扩充分类头',
              '经典方法可用温度缩放校准',
              '每新增一个业务标签或阈值规则都要重新迭代数据集与模型版本',
            ],
            [
              'Cross-Encoder / NLI 重排器',
              '单维度相关性分数或 3 类蕴含概率',
              '只能套在固定模板里使用',
              '通常仅作相对排序，跨任务概率不具一致含义',
              '无法一个请求混合异构的选择、多档打分与布尔门控原语',
            ],
          ],
        },
        {
          type: 'interactive',
          id: 'jev-primitives-vs-llm',
          title: 'System One vs System Two 与三大原语（Choice / Score / Noul）',
          description: '对比自回归文本解析与并行类型化判别，并实时试算 Choice / Score 置信度差异与伴随 Noul 防线。',
        },
      ],
    },
    {
      id: 'ch10-primitives-calibration',
      title: '10.2 三大核心原语、原子问题纪律与概率校准曲线',
      level: '进阶',
      summary: '深入 Choice / Score / Noul 的字段契约、TypeSafe 官方置信度精确公式，以及 Reliability Diagram、Brier 与 ECE 校准方法。',
      blocks: [
        {
          type: 'bullets',
          title: 'System One 问题设计原语与契约纪律',
          items: [
            {
              label: '`Choice`（2~255 互斥选项分类）',
              detail:
                '传入选项字典或列表 `criteria`，返回选中项 `choice`、全选项概率 `probabilities` 与 `confidence`。注意 **Softmax 永远把概率加和强行压到 1**——即使输入完全无关，也必有一项得分最高。工程上与其塞入含糊的 `"other"` 选项抢占概率，不如搭配一个**伴随 `Noul`**（`Companion Noul`）先判“上述选项是否真有适用项”。',
            },
            {
              label: '`Score`（有序等级打分）',
              detail:
                '传入按顺序排列的描述性档位 `criteria`（如低/中/高严重度，官方文档说明通常为 2~10 档），返回期望连续得分 `score` $= \\sum_i i \\cdot p_i$（可落在两档之间）、图例 `legend`、各档概率与距离惩罚置信度 `confidence`。',
            },
            {
              label: '`Noul`（是/否布尔命题）',
              detail:
                '判断一句话/条件是否成立，返回标量真概率 `noul` $\\in [0, 1]$（即 $P(\\text{true})$），**不单独附带 `confidence` 字段**（若需统一确定度尺度可用 $|2p-1|$）。默认起步阈值带为 `>0.7` 肯定、`<0.3` 否定、`[0.3, 0.7]` 不确定转澄清或升级。',
            },
            {
              label: '`Box`（视觉目标框扩展，Jev 1.14+ 引入）',
              detail:
                '当 `state` 含图像时，返回归一化坐标 `[top, bottom, left, right]` 与 `confidence`；因 `Box` 一定会输出坐标，同样需配一个 `Noul` 询问目标是否确实存在于画面中。',
            },
            {
              label: '原子问题纪律（Atomic Question Discipline）',
              detail:
                '① 一个原语只问一个“老练工程师 1 秒能直觉判断”的焦点问题；② **Question ID 仅归代码识别，不会发给模型**，完整语义与 JSON 路径引用（如 `` `ticket.messages[0].text` ``）必须写进 `instructions`；③ 同次请求内的多个问题**彼此独立**、互不泄漏上下文；④ 遇到多因素权衡或先后依赖时，把权重和二次请求编排留在确定性业务代码中。',
            },
          ],
        },
        {
          type: 'code',
          title: '【接口形态示意】System One API 调用形制（TypeSafe SDK / 本地兼容服务通用结构）',
          language: 'python',
          code: `# 注意：本段展示官方 SDK / 本地兼容接口的调用契约形态，
# 需配置真实 TYPESAFE_API_KEY 或启动本地 Laya 服务端点后方可在线调用。
from typesafe_sdk import Choice, Noul, Score, TypeSafeClient

state = {
    "driver_utterance": "后备箱里面太暗了，帮我看看怎么搞",
    "vehicle": {"gear": "D", "speed_kmh": 62, "trunk_light": "off"},
}

with TypeSafeClient() as client:
    resp = client.system_one(
        state=state,
        questions={
            # Question ID (如 "in_scope") 模型不可见，完整问题必须写在 instructions 中
            "in_scope": Noul(
                instructions="Does \`driver_utterance\` map to any supported cabin control action?",
            ),
            "target_action": Choice(
                instructions="Which cabin action best matches \`driver_utterance\`?",
                criteria={
                    "toggle_trunk_light": "Turn on or adjust the interior trunk/cargo lamp.",
                    "open_trunk": "Physically unlatch and raise the rear tailgate.",
                    "toggle_reading_light": "Turn on cabin overhead reading lamps.",
                },
            ),
            "driving_risk": Score(
                instructions="How risky is executing the inferred action given \`vehicle\` telemetry?",
                criteria=[
                    "Benign interior convenience action safe while driving.",
                    "Distracting action requiring voice confirmation while driving.",
                    "Unsafe mechanical hazard if actuated in gear D.",
                ],
            ),
        },
    )

print(resp.answers["in_scope"].noul)            # e.g. 0.91
print(resp.answers["target_action"].choice)     # "toggle_trunk_light"
print(resp.answers["driving_risk"].score)       # 0.18
print(resp.answers["driving_risk"].confidence)  # e.g. 0.88`,
          caption: '接口形态按 docs.typesafe.ai/primitives 文档核对；后文 10.5 节提供完全不依赖外部密钥、PyTorch CPU 本地直接跑通并验算的完整代码。',
        },
        {
          type: 'math',
          title: 'TypeSafe 官方 Choice 与 Score 置信度精确公式',
          formula:
            '\\text{conf}_{\\text{Choice}} = \\frac{p_{\\max} - 1/n}{1 - 1/n}, \\qquad \\text{conf}_{\\text{Score}} = \\max\\!\\left(0,\\; 1 - \\frac{\\sum_{i=0}^{n-1} p_i |i - m|}{\\text{MAD}_{\\text{unif}}}\\right)',
          explanation:
            '其中 $m = \\arg\\max_i p_i$ 为分布峰值下标，$\\text{MAD}_{\\text{unif}} = \\frac{1}{n}\\sum_{i=0}^{n-1} |i - \\frac{n-1}{2}|$ 为均匀分布到中点的平均绝对偏差。举一个精妙边界：三档打分下，相邻犹豫 $(0, 0.5, 0.5)$ 算出 $\\text{conf}_{\\text{Score}} = 0.25$；而首尾两极对立 $(0.5, 0, 0.5)$ 虽然最大概率也是 $0.5$，距离惩罚直接把它拉到 $0$！注意开源 Laya 推理客户端采用基于归一化熵的 $1 - H(p)/\\ln K$ 估算置信度，工程对接时需留意公式口径差异。',
        },
        {
          type: 'prose',
          paragraphs: [
            '有了概率分布，为什么还必须反复校验**概率校准（Probability Calibration）**？因为未经校准的模型往往患上“**高精度却过度自信**”毛病：模型自信报出 `0.95` 的概率，实际统计却只有 `70%` 命中率。当你把概率直接接入“超过 `0.90` 自动执行不可逆动作”或接入 **Bayes 最小期望损失**决策时，虚高概率会把风险系统性放大。',
            '衡量概率质量不能只看 Top-1 Accuracy，而要同时盯住三条曲线与指标：**NLL（负对数似然）**、**Multi-class Brier Score** 与 **Reliability Diagram / ECE（期望校准误差）**。1973 年 Murphy 的经典分解定理揭示了一个常被忽略的事实：Brier Score 等于 **Reliability（校准误差，越小越好） − Resolution（预测分布离开先验基率的分辨力，越大越好） + Uncertainty（数据固有不可约熵）**。换句话说，Brier 分低未必代表毫无校准偏差，必须搭配**可靠性直方图（Reliability Diagram）**观察每个置信度分桶柱顶是否贴近对角线 $y=x$。',
          ],
        },
        {
          type: 'math',
          title: 'Brier Score、ECE 与独立校准集温度缩放 (Guo et al., 2017)',
          formula:
            '\\mathrm{BS} = \\frac{1}{N}\\sum_{i=1}^N \\sum_{k=1}^K (p_{ik} - \\mathbf{1}[y_i = k])^2, \\qquad \\mathrm{ECE} = \\sum_{b=1}^B \\frac{|B_b|}{N}\\bigl|\\mathrm{acc}(B_b) - \\mathrm{conf}(B_b)\\bigr|, \\qquad \\hat{p}_i = \\mathrm{softmax}\\!\\left(\\frac{z_i}{T}\\right)',
          explanation:
            '温度缩放（Temperature Scaling）是极其稳健的事后校准手段：只在绝不参与训练、也不属于最终锁死测试集的独立 `calibration` 切分上，用 LBFGS 最小化 NLL 拟合正标量 $T > 0$。由于正缩放严格单调保序，**修改 $T$ 绝对不会改变每个样本的 $\\arg\\max$ 预测结果（Top-1 Accuracy 丝毫无损）**，却能把过度尖锐的 Logits 温和抚平，显著降低 ECE 与 Brier Score。提醒：ECE 对分桶数 $B$ 和小样本量敏感，报告 ECE 时务必附带样本数与分桶方案。',
        },
        {
          type: 'interactive',
          id: 'jev-calibration-reliability',
          title: '概率校准实验室：Reliability Diagram、Brier / ECE 与温度缩放',
          description: '拖动温度滑块 T，亲眼验证 Top-1 Accuracy 丝毫未变的同时，ECE 与 Brier 如何剧烈改善。',
        },
      ],
    },
    {
      id: 'ch10-patterns-routing',
      title: '10.3 架构模式、Bayes 风险门控与车端座舱“先判后调”实践',
      level: '进阶',
      summary: '用 Speculative Fan-Out、Companion Noul、置信度门控与代码侧确定性联锁，打造高可靠的智能座舱 Tool-Calling 防线。',
      blocks: [
        {
          type: 'table',
          title: 'TypeSafe System One 五大核心架构模式',
          headers: ['模式名称', '核心做法', '解决的工程问题', '落地实操注意'],
          rows: [
            [
              'Speculative Fan-Out（推测性扇出）',
              '把可能用到甚至“仅某些分支才用得上”的问题一次性打包进同个 `state + questions` 请求',
              '消除多轮网络往返；TypeSafe Cookbook 实测 13 题合包比拆成 13 次调用便宜 12.2×、快 11.8×',
              '总负载和单题上下文仍有成本上限，需按题数实测延迟而非盲目塞上百题',
            ],
            [
              'Screen with a Noul / Companion Noul',
              '先用廉价布尔问题初筛（值不值得走大模型），或随 `Choice` 并发一个“是否真有适用项”的伴随 `Noul`',
              '阻断无关流量节省算力；彻底治愈 Choice 的“闭世界强制必选”幻觉',
              '把伴随 `Noul < 0.5` 的样本统一路由到拒识/澄清兜底分支',
            ],
            [
              'Confidence Gating（置信度门控）',
              '对 `Score` 或 `Choice` 既看预测结果也检查 `confidence`，落在模糊中带则转人工复核或向用户反问',
              '拦截 `[0.5, 0, 0.5]` 这类表面平均分居中、实则模型极度分裂的高危样本',
              '用选择性预测的风险-覆盖率曲线（Risk–Coverage / AURC）选定运行工作点',
            ],
            [
              'Probability Routing & Bayes 决策',
              '按动作失误代价分层设定概率门槛；直接最小化条件期望损失 $a^* = \\arg\\min_a \\sum_y p(y\\mid x)L(a,y)$',
              '例如查余额允许 $p>0.70$ 放行，不可逆转账要求 $p>0.93$；即使风险概率仅 $0.20$，若漏报代价 100 远大于复核成本 4，依然应拦截',
              '绝不能把 `argmax` 或 `0.50` 硬门槛一刀切套在全部业务动作上',
            ],
            [
              'Composite Scoring & 代码编排',
              '把多维度主观评估拆成多个独立 `Score`/`Noul`，由应用代码按显式权重加权与流转',
              '业务优先级调整只需改代码里的权重数字，无需冒着漂移风险重写 Prompt',
              '仅当后续问题需要前一次答案去拉取新数据或拼装新 `state` 时，才拆成两次串行请求',
            ],
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '把这些模式直接放进**车载智能座舱语音 Agent**（对接 `jev-cookbook` 第 5 章智能家居实验与第 9 章工具门控思路）：假设我们已经在第 8–9 章部署了一个 Qwen3-8B 座舱助手，用户一句自然语音经过 ASR 转写后进入调度层。与其每句话都直接扔给 Qwen3 走全套 `<think>` 思考再拼 `<tool_call>` JSON，可以在前排架设一层极低延迟的 System One 门控（或者用其判定多步骤依赖与权限前置风险）：',
            '1）**多动作依赖与竞态防范**：用户说“先把副驾窗关上，然后打开后备箱”。System One 只需识别“存在两个独立动作且有先后约束”，由应用代码构建有向部分序图 $A \\to B$，为每个动作签发幂等 `action_id`，并在**执行动作 $B$ 之前重新读取最新车端状态版本号**（因为车速或挡位可能在几百毫秒内已经切出 `P` 挡）。',
            '2）**“可能想打开后备箱” $\\neq$ “允许打开后备箱”**：这是最容易被忽视的工程边界。即便分类置信度高达 `0.98`，只要汽车处在 `D` 挡且车速 $>0$，执行 `open_trunk` 的许可也必须由应用层的**确定性安全联锁（Deterministic Policy & Allowlist）**直接否决——模型只输出概率信号，最终授权、权限边界与幂等控制权永远留在业务代码侧。',
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: '安全防线警告：Schema 零错误 ≠ 抗提示词注入（arXiv:2609.28613）',
          body: [
            '2026 年论文 *Decision Hijacking*（[arXiv:2609.28613](https://arxiv.org/abs/2609.28613)）专门研究了针对类型化 System One 判断模型的**间接提示注入（Indirect Prompt Injection）**风险：即便模型不能输出自由文本，被污染的 `state`（例如车载终端朗读到的外部短信、陌生微信消息或未过滤的 POI 网页描述中藏入诱导指令）依然会系统性偏移 `Choice / Score / Noul` 的输出概率分布！',
            '工程底线：**类型化原语封杀了语法与格式解析漏洞，却没有消灭语义层面受不可信文本操纵的风险**。凡是涉及车门解锁、转账、外部写操作的高危工具，必须把“消息来源不可信字段隔离”、“用户语音物理按键确认”以及“行车硬联锁”全部放在代码侧强校验，不能把概率门控当成免死金牌。',
          ],
        },
        {
          type: 'interactive',
          id: 'jev-gating-routing',
          title: '置信度门控、Bayes 最小期望损失与车端工具安全边界',
          description: '在正常调温、模糊指令、行车开尾门、外部文本间接提示注入四种场景下，逐步观察门控决策如何与代码联锁协同收口。',
        },
      ],
    },
    {
      id: 'ch10-principles-comparison',
      title: '10.4 底层原理剖析：如何一步输出校准概率？与 RM / 约束解码有何不同？',
      level: '深入',
      summary: '结合 Laya、NanoJev、LitJev 等开源架构，看透“单次前向读选项打分”为何绕开 Decode 访存瓶颈，并与奖励模型、XGrammar 彻底划清界限。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '前面反复提到：Jev 本身闭源，我们无法核验其内部权重形态；但开源生态里已经跑通三条清晰的技术路线，足以把“System One 模型到底怎么做到零解码吐概率”的机理彻底看透（对照 [第 9 章 9.1 Prefill vs Decode](/chapter/inference#ch9-prefill-decode-kv)）：',
            '• **路线 A · 双向编码器 + `[MASK]` 候选槽位 + 决策头（Laya / openJev）**：Laya 把输入拼成 `[CLS] <type> 指令 [SEP] [MASK] opt_0 [MASK] opt_1 ... [SEP] state [SEP]`，喂给 322M~421M 的双向 Transformer（英文用 `ModernBERT-large`，中文用 22 层 `mmBERT-base`）。因为全序列可见，每个 `[MASK]` 位置在**一次前向传播**内就已经双向交互吸收了问题与全部状态语义；顶部仅再叠加一个 2 层 Transformer 决策头（让选项之间互相比较竞争）和 `LayerNorm -> Linear -> GELU -> Linear(d, 1)` 打分器，直接把 $K$ 个槽位隐藏向量射成 $K$ 个 Logits 做 Softmax！唯一已知代价是所有选项描述共享输入长度预算，在类似 Banking77（77 个细粒度选项）的高基数任务上会出现拥挤截断（文档记录 Laya 在 Banking77 上准确率 `0.425`，须先粗召回缩窄候选再精判）。',
            '• **路线 B · 轻量解码器骨架 + 集合注意力/独立路径打分（NanoJev / kev）**：如开源项目 `NanoJev` 基于 `Qwen3-0.6B` 构造特征读取头，保证不同问题间输入完全隔离（通过 `test_question_contract.py` 在 Token 层验证删改 Question ID 或并发其他问题时当前叶子 Token 零变化），Choice 路径加 Set Attention 归一、Boolean 路径接 Sigmoid、Score 路径求各档期望位置。',
            '• **路线 C · 直接读取大模型受限候选 Token 的首步 Logits（LitJev 等）**：对于 27B 级别解码器 LLM，把回答约束为单个或极短候选标识符（如 A/B/C 或 Yes/No），只跑 1 次 Prefill 前向直接切片提取候选 Token IDs 对应的原始 Logits 做 Softmax（+ 温度缩放），同样**零 Decode 循环**！',
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '为什么这种设计天生更快更省？回忆 [第 9 章 9.1](/chapter/inference#ch9-prefill-decode-kv) 的硬件账本：生成式 LLM 吐 80 个 JSON 字符或 CoT Token 时，虽然第 1 步 Prefill 能跑满 Tensor Core / 昇腾 Cube 算力，但随后 **79 步 Decode 全部沦为 HBM 显存带宽瓶颈（Memory-Bandwidth Bound）**，每吐 1 个字都要把全模型权重和越来越长的 KV Cache 从显存搬进计算核一遍！而 System One 判断模型**只有一次计算密集前向、零 Decode 访存拖尾**，外加开源主力模型仅 150M~600M 量级且免除了 JSON 解析失败重试，端到端延迟与单位 Token 成本自然拉开代差。',
          ],
        },
        {
          type: 'table',
          title: '深度辨析：System One 判断模型 vs 奖励模型 (RM) vs LLM-as-Judge vs 约束解码',
          headers: ['对比对象（与本手册关联章）', '数学输出性质', '是否天然输出校准概率？', '关键局限与适用分工'],
          rows: [
            [
              'Bradley-Terry 奖励模型 ([第 4 章](/chapter/rl-flow#ch4-reward-design) / [第 6 章](/chapter/rl-algorithms#ch6-ppo-dpo-family))',
              '无界实数标量 $r_\\phi(x, y) \\in \\mathbb{R}$',
              '否。BT 损失 $\\log\\sigma(r(y_w)-r(y_l))$ 对常数平移 $r+c$ 完全不变，只刻画成对相对偏好排序，不对应真实事件发生概率。',
              '适合做 RLHF 阶段相对优劣打分；若直接拿阈值卡控高风险动作，分数值域跨分布极不稳定。',
            ],
            [
              '受控解码 LLM-as-Judge ([第 9 章 XGrammar](/chapter/inference#ch9-tool-parsing))',
              '强制符合 JSON Schema 的 Token 序列',
              '否。有限状态机掩码（Outlines/XGrammar）只把非法语法 Token 设为 $-\\infty$，保证 **100% 语法合法**，但不对语义概率分布做校准。',
              '此外口头输出的 `"confidence": 0.95` 与真实概率无关；而复杂多步推理型裁判仍应交给 System Two。',
            ],
            [
              'System One 判断模型 (Jev / Laya / NanoJev)',
              '绑定到枚举/有序档位/布尔的概率向量 + 置信度',
              '是核心训练与校准目标（严格适当评分规则 + 独立集温度缩放）。',
              '只做“一秒直觉判别”；复杂数学推理、代码生成与长程规划仍须由业务代码路由给 System Two LLM。',
            ],
          ],
        },
      ],
    },
    {
      id: 'ch10-training-rlcd-laya',
      title: '10.5 训练配方、三类 RLCD 深度辨析与本地 Laya / PyTorch 实战',
      level: '深入',
      summary: '理清学术 RLCD、TypeSafe RLCD 与 Laya Proper Scoring Rule 训练的真实面貌，掌握中文 ShareGPT 数据流与零误差本地可运行校准验证代码。',
      blocks: [
        {
          type: 'callout',
          tone: 'warning',
          title: '高频术语纠偏：学术界与工程界同时存在三个同名“RLCD”！',
          body: [
            '阅读资料或技术面试时，遇到 `RLCD` 务必立刻追问上下文指的是哪一种，切忌张冠李戴：',
            '1）**学术 ICLR 2024 论文 RLCD（[arXiv:2307.12950](https://arxiv.org/abs/2307.12950)，Yang et al.）**：全称 **Reinforcement Learning from Contrastive Distillation**。面向**生成式对话模型对齐**——用尽量相似的正反对比提示词 $(p_+, p_-)$ 从基础模型采样出方向鲜明的合成偏好对 $(o_+, o_-)$（缓解 RLAIF 同提示词采样区分度差、标签噪音高的问题），再训练 Preference Model 并用 PPO 微调语言模型。它产出的是会自由聊天的文本模型，并非 System One 判别器。',
            '2）**TypeSafe AI 的 RLCD（2026-09 博客）**：展开为 **Reinforcement Learning for Calibrated Decisions**（部分媒体报道曾拼为 from），指代 Jev 在 RLHF/RLVR 之外以“校准决策概率”为目标的专有后训练框架——但官方**未公开具体奖励函数、基座或训练代码**。',
            '3）**Laya 开源项目实现的 RLCD 风格配方（`NandhaKishorM/laya` & `jev-cookbook` 第 10 章）**：核心并非对比提示词生成，而是用 **严格适当评分规则（Strictly Proper Scoring Rules, Gneiting & Raftery 2007）** 奖励概率分布，在有效选项 Logits 上注入零均值投影高斯扰动执行 REINFORCE 策略梯度（带组内基线），并叠加 Soft CE 稳定项与独立校准集温度缩放。',
          ],
        },
        {
          type: 'interactive',
          id: 'jev-rlcd-training',
          title: '三类 RLCD 辨析与 Laya Proper Scoring Rule 训练闭环',
          description: '在“Laya 严格适当评分规则 RL+CE”、“学术 arXiv:2307.12950 对比蒸馏 PPO”与“边界对照表”间切换演示。',
        },
        {
          type: 'math',
          title: 'Laya 严格适当评分规则奖励（Proper Scoring Rule）与策略梯度 + Soft CE 目标',
          formula:
            'R(q, y) = \\underbrace{\\sum_k y_k \\log q_k}_{\\text{Log Score}} + w_{\\text{sph}}\\underbrace{\\frac{\\langle y, q \\rangle}{\\|q\\|_2}}_{\\text{Spherical}} - w_{\\text{rps}}\\mathbf{1}_{\\text{score}}\\underbrace{\\frac{1}{K-1}\\sum_{k=1}^{K-1}(\\mathrm{CDF}_q(k)-\\mathrm{CDF}_y(k))^2}_{\\text{RPS}}, \\qquad \\mathcal{L} = \\mathcal{L}_{\\text{PG}} + \\lambda_{\\text{CE}}\\,\\mathrm{CE}(y, p_\\theta)',
          explanation:
            '数学上，“严格适当评分规则（Strictly Proper Scoring Rule）”保证：**当且仅当模型预测分布 $q$ 完全等于真实分布 $y$ 时，期望得分 $\\mathbb{E}_{Y\\sim y}[R(q, Y)]$ 才取得唯一全局最大值**！Laya 对每道题采集 $M=4$ 组零均值投影高斯扰动 $\\epsilon_j \\leftarrow \\epsilon_j - \\bar{\\epsilon}_j$（$\\sigma$ 从 `0.4` 退火至 `0.1`），组内归一化优势 $A_{ij} = (R_{ij}-\\bar{R}_i)/(\\mathrm{std}+\\varepsilon)$ 算 REINFORCE 梯度（无长序列参考 KL，理念可对比 [第 6 章 GRPO 组内基线](/chapter/rl-algorithms#ch6-group-online-family)），再叠加 $\\lambda_{\\mathrm{CE}}=1.0$ 的 Soft CE 防止方差漂移。代码中典型权重：`w_sph = 0.5`（实验脚本亦有 `0.75`）、`w_rps = 1.0`。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'NanoJev 对照实验的关键实证提醒：不要迷信“叫 RL 就必然赢过直接损失”',
          body: [
            '`TianyuCodings/NanoJev`（`docs/RLCD_EXPERIMENT.md`）在 `Qwen3-0.6B` 决策头和 3 组受控实验上实现了无偏成对 Brier 策略梯度估计器（通过浮点枚举将精确梯度误差验证到 `1.39e-16`），并与直接观测交叉熵（Observed CE）和直接向量 Brier 损失同台比武：在单步全候选集已知的事件概率任务上，**Observed CE、Direct Brier 与成对适当评分 PG 都能准确还原真实分布 $q$**，反而是只奖励命中的 `correctness-only REINFORCE`（奖励线性于 $p$）会摧毁校准并产生显著退化！在单跳有明确监督信号时，先上 CE + Direct Brier 作强基线，往往比引入高方差采样器更踏实；多步延迟信用分配（如 `TD(λ)`）才是策略梯度真正发力的场景。',
          ],
        },
        {
          type: 'bullets',
          title: '中文数据构造、诚实训练边界与本地 `POST /v1/systemone` 服务（jev-cookbook Ch 10）',
          items: [
            {
              label: '两条合规数据流',
              detail:
                '① 从任务规范模板生成合成 JSONL；② 从公开中文对话集（如 `sharegpt_zh_38K_format.jsonl`）抽取多轮前缀与当前用户输入拼入 `state`（**严格不把原始助手回复拿来当正确答案**，且先脱敏 PII），再用多轮投票生成器产生初始伪标签，但必须打上 `train_candidate` 与 `needs_human_review` 标记，经人工抽检核定（`promote`）再用于正式训练。',
            },
            {
              label: '严格防泄漏切分（`source_group_id` 隔离）',
              detail:
                '同一段对话衍生出的多条样本必须绑定相同的 `source_group_id`，确保 `train`（如 1200）/ `dev`（200）/ `calibration`（100）/ `test`（400）**零对话重叠**；所有超参、选 checkpoint 都在 `dev` 上完成，所有温度 $T$ 仅在 `calibration` 集拟合，`test` 集全程只看一次。',
            },
            {
              label: '2026-09-25 公开实验日志给我们的警钟',
              detail:
                '`jev-cookbook` Ch 10 坦诚记录了一组 ShareGPT 伪标签全量实验：训练过程中 train reward 虽然从 `-0.189` 一路涨到 `+0.098`，但未经人工精修的伪标签下第 1 轮之后 `dev` Soft CE 反而从 `1.708` 恶化到 `2.147`；直到后续在 `calibration` 集引入温度缩放后，测试伪标签交叉熵才从 `1.633` 压到 `0.570`。这证明：**训练奖励上涨绝不自动代表验证概率变好，独立校准集与人工金标缺一不可**。',
            },
            {
              label: '兼容 Jev 的本地服务化（`serve.py`）',
              detail:
                '将训练好的权重（`model.safetensors`、`rl_agent_config.json`、`encoder/`、`tokenizer/`）由单进程常驻加载至回环端点 `127.0.0.1:8811`，对外暴露 `GET /healthz`、`GET /v1/models` 与同构接口 `POST /v1/systemone`，让上层门控与车端路由代码无需改动调用形态即可在闭源 Jev 与本地 Laya / NanoJev 间切换。',
            },
          ],
        },
        {
          type: 'code',
          title: '【本地可运行验证代码】Masked 候选打分器 + Proper Scoring RL/CE + LBFGS 温度缩放（PyTorch CPU）',
          language: 'python',
          code: jevDemoCode,
          caption: '单一代码源（`src/data/chapters/code/jev_system_one.py`），已通过 `pnpm verify:jev` 逐行验证公式精度、Proper Score 全局最优性及校准前后 Argmax 准确率严格不变。',
        },
      ],
    },
    {
      id: 'ch10-eval-sources',
      title: '10.6 诚实评测方法论、关联开源项目与参考来源清单',
      level: '深入',
      summary: '评测判断模型不仅看准确率，更要核对多数类地板、概率校准、Risk-Coverage 有效覆盖与失败计费，严守开源协议与来源可核查底线。',
      blocks: [
        {
          type: 'bullets',
          title: '判断模型四大评测维度与防踩坑纪律',
          items: [
            {
              label: '1. 任务准确率 + 随机 / 多数类地板（Floor Check）',
              detail:
                '类别极度不平衡时，“90% 准确率”可能连全猜多数类的地板（Majority-Class Floor）都没跑过。Laya 公开基准报告也给出过极佳反例：在多语种测试里，英语模型在 Khmer 语上竟然报出 `0.000` 准确率却伴随 `0.952` 的平均置信度——不做语言/域外覆盖检验极易线上静默崩坏。',
            },
            {
              label: '2. 概率质量（NLL、Brier、ECE、Reliability Diagram）',
              detail:
                'NLL 惩处极端自信误判，Brier 综合校准与分辨力，ECE + 分桶直方图直接暴露过自信与欠自信形状。此外须检测**选项排列顺序敏感度**（在 20 个候选项基准下，调换顺序曾观测到约 `0.13–0.23` 的预测翻转率，高风险路由应做随机排列稳健性检验）。',
            },
            {
              label: '3. 选择性预测（Risk–Coverage / AURC, Geifman & El-Yaniv 2019）',
              detail:
                '判断模型真正上线不是硬扛 `100%` 样本，而是按置信度排序画 **覆盖率（Coverage）– 选择性风险（Selective Risk）** 曲线：在只自动处理 `70%` 最高置信度样本时，错误率能压到多少？覆盖率曲线下面积 **AURC** 越低越好。',
            },
            {
              label: '4. 工程代价与真实有效覆盖（吞吐、p50/p95 延迟、禁用条件幸存者偏差）',
              detail:
                '`jev-cookbook` 第 6 章 2026-09-26 的 231 题多模型快照是最生动的教科书案例：当时有 4 个对照大模型算出了 `100%` 的“条件准确率”，一查日志才发现是因为中途遇到大量空概率解析报错或触发预算上限提前停跑，只剩寥寥几题进入分母！Jev 当次跑通 `120/231` 题（条件正确率 `96.7%`、整体覆盖总计 `50.2%`、`p50=0.77s`、Brier `0.052`、ECE `4.39%`），而 Kimi K3 跑出 `139/231`（整体 `60.2%`）。**诚实评测必须同时报告整体产出率 `n_scorable / N`，严禁静默重试或剔除失败请求。**',
            },
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '在 `jev-cookbook` 与 TypeSafe 生态周边，还涌现出一批专注不同切面的开源工程与基准实验，值得进阶工程师对照阅读：',
            '• **`NanoJev` (`TianyuCodings/NanoJev`)**：基于 `Qwen3-0.6B` 复现 TypeSafe 契约的轻量实验项目，公开了 `18,760` 题的多游戏统一决策基准（ViZDoom Basic / Predict Position、Maze、Snake）、输入隔离与 ID 无关性自动化合约测试（`test_question_contract.py`），以及 Paired Proper-Reward PG 对 CE / Direct Brier 的消融分析。',
            '• **`JevBench`**：把 System One 决策能力拆解到标准离散/序数分类、置信度门控与多任务可复现脚手架上的评测工程（选型时注意核对每个榜单任务对应的样本切分与版本日期）。',
            '• **`Jev-Mem`**：探索在 Agent 记忆管理中引入轻量 System One 判断原语——对新事实“是否值得写入长期记忆 / 是否与旧记忆矛盾需要覆盖”先行做 `Noul` 与 `Choice` 门控，避免所有对话流水账一股脑塞进向量库或上下文窗口。',
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '存疑与知识边界清单（写给认真工程落地的你）',
          body: [
            '1. **Jev 闭源边界**：TypeSafe AI 商业模型的模型尺寸、基座家族、RLCD 专有损失与训练数据配比目前均未公开，本章所有机理推导与可运行代码均对应开源实现（`Laya` / `NanoJev` / `LitJev` 文献公开机制），不代表 TypeSafe 官方内部实现细节。',
            '2. **基准数字时效性**：文中引述的 API 价格（`$0.042/MTok`）、延迟区间（`70–500ms`）与 `231` 题快照、`NanoJev` 消融数据均系特定日期版本（2026 年 9 月前后）与特定配置下的快照，随服务版本与提示/候选变化而浮动，上线前请务必在冻结的本地验证集重新实测。',
            '3. **开源“RLCD”配方仍处快速实验期**：如 `jev-cookbook` Ch 10 与 `NanoJev` 各自实验所示，带高斯扰动的策略梯度相比直接 CE / Direct Brier 在单步已知全候选集上并未体现普遍压倒性优势，其核心价值须结合有噪声软标签或跨步长信用分配场景具体验证。',
          ],
        },
        {
          type: 'bullets',
          title: '参考来源与开源协议致谢（Original Explanations · Sources Cited）',
          items: [
            {
              label: 'TypeSafe AI 官方文档与发布文章',
              detail:
                '[docs.typesafe.ai](https://docs.typesafe.ai)（[Primitives](https://docs.typesafe.ai/primitives.md)、[Patterns](https://docs.typesafe.ai/patterns.md)、Confidence、State）、[Introducing System One Models and Jev](https://typesafe.ai/blog/introducing-system-one-models-and-jev)（2026-09-15 发布说明）。',
            },
            {
              label: 'Datawhale Jev Cookbook（CC BY-NC-SA 4.0，本章均为独立原创撰写，未复制原书图文）',
              detail:
                '[github.com/datawhalechina/jev-cookbook](https://github.com/datawhalechina/jev-cookbook) · 在线阅读 [datawhalechina.github.io/jev-cookbook/](https://datawhalechina.github.io/jev-cookbook/)（重点对照第 3 章架构模式、第 5 章智能家居实验、第 6 章评估方法论、第 9 章 Agent 集成与第 10 章本地模型 Laya 实操与中文数据集构造）。',
            },
            {
              label: '关联开源项目与实现仓库',
              detail:
                'Laya 模型与配方 [github.com/NandhaKishorM/laya](https://github.com/NandhaKishorM/laya)；NanoJev [github.com/TianyuCodings/NanoJev](https://github.com/TianyuCodings/NanoJev)（`TYPESAFE_CONTRACT.md`、`RLCD_EXPERIMENT.md`）；生态延伸工程 JevBench 与 Jev-Mem。',
            },
            {
              label: '核心理论与安全学术文献',
              detail:
                'Yang et al., *RLCD: Reinforcement Learning from Contrastive Distillation for LM Alignment*, ICLR 2024 ([arXiv:2307.12950](https://arxiv.org/abs/2307.12950))；*Decision Hijacking* 间接提示注入研究 ([arXiv:2609.28613](https://arxiv.org/abs/2609.28613))；Guo et al., *On Calibration of Modern Neural Networks*, ICML 2017；Gneiting & Raftery, *Strictly Proper Scoring Rules, Prediction, and Estimation*, JASA 2007；Geifman & El-Yaniv, *SelectiveNet*, ICML 2019；Murphy (1973) Brier Score 分解。',
            },
          ],
        },
      ],
    },
  ],
}
