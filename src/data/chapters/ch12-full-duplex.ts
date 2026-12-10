import duplexSynthCode from './code/duplex_synth_demo.py?raw'
import type { Chapter } from './types'

const REF_ROWS: string[][] = [
  ['S1', 'Generative Spoken Dialogue Language Modeling (dGSLM)', '[arXiv:2203.16502](https://arxiv.org/abs/2203.16502)', '2022-03-30'],
  ['S2', 'Moshi: a speech-text foundation model for real-time dialogue', '[arXiv:2410.00037](https://arxiv.org/abs/2410.00037)', '2024-09-17'],
  ['S3', 'Beyond Turn-Based Interfaces: Synchronous LLMs as Full-Duplex Dialogue Agents (SyncLLM)', '[arXiv:2409.15594](https://arxiv.org/abs/2409.15594)', '2024-09-23'],
  ['S4', 'Language Model Can Listen While Speaking (LSLM)', '[arXiv:2408.02622](https://arxiv.org/abs/2408.02622)', '2024-08-05'],
  ['S5', 'Freeze-Omni: A Smart and Low Latency Speech-to-speech Dialogue Model with Frozen LLM', '[arXiv:2411.00774](https://arxiv.org/abs/2411.00774)', '2024-11-01'],
  ['S6', 'MinMo: A Multimodal Large Language Model for Seamless Voice Interaction', '[arXiv:2501.06282](https://arxiv.org/abs/2501.06282)', '2025-01-10'],
  ['S7', 'Mini-Omni: Language Models Can Hear, Talk While Thinking in Streaming', '[arXiv:2408.16725](https://arxiv.org/abs/2408.16725)', '2024-08-29'],
  ['S8', 'Mini-Omni2: Towards Open-source GPT-4o with Vision, Speech and Duplex Capabilities', '[arXiv:2410.11190](https://arxiv.org/abs/2410.11190)', '2024-10-15'],
  ['S9', 'VITA: Towards Open-Source Interactive Omni Multimodal LLM', '[arXiv:2408.05211](https://arxiv.org/abs/2408.05211)', '2024-08-09'],
  ['S10', 'VITA-1.5: Towards GPT-4o Level Real-Time Vision and Speech Interaction', '[arXiv:2501.01957](https://arxiv.org/abs/2501.01957)', '2025-01-03'],
  ['S11', 'OmniFlatten: An End-to-end GPT Model for Seamless Voice Conversation', '[arXiv:2410.17799](https://arxiv.org/abs/2410.17799)', '2024-10-23'],
  ['S12', 'SALMONN-omni: A Codec-free LLM for Full-duplex Speech Understanding and Generation', '[arXiv:2411.18138](https://arxiv.org/abs/2411.18138)', '2024-11-27'],
  ['S13', 'Qwen2.5-Omni Technical Report', '[arXiv:2503.20215](https://arxiv.org/abs/2503.20215)', '2025-03-26'],
  ['S14', 'Qwen3-Omni Technical Report', '[arXiv:2509.17765](https://arxiv.org/abs/2509.17765)', '2025-09-22'],
  ['S15', 'Qwen3.5-Omni Technical Report', '[arXiv:2604.15804](https://arxiv.org/abs/2604.15804)', '2026-04-17'],
  ['S16', 'GLM-4-Voice: Towards Intelligent and Human-Like End-to-End Spoken Chatbot', '[arXiv:2412.02612](https://arxiv.org/abs/2412.02612)', '2024-12-03'],
  ['S17', 'Step-Audio: Unified Understanding and Generation in Intelligent Speech Interaction', '[arXiv:2502.11946](https://arxiv.org/abs/2502.11946)', '2025-02-17'],
  ['S18', 'Step-Audio 2 Technical Report', '[arXiv:2507.16632](https://arxiv.org/abs/2507.16632)', '2025-07-22'],
  ['S19', 'RoboEgo System Card: An Omnimodal Model with Native Full Duplexity', '[arXiv:2506.01934](https://arxiv.org/abs/2506.01934)', '2025-06-02'],
  ['S20', 'FLM-Audio: Natural Monologues Improve Native Full-Duplex Chatbots via Dual Training', '[arXiv:2509.02521](https://arxiv.org/abs/2509.02521)', '2025-09-02'],
  ['S21', 'NTPP: Generative Speech Language Modeling for Dual-Channel Spoken Dialogue via Next-Token-Pair Prediction', '[arXiv:2506.00975](https://arxiv.org/abs/2506.00975)', '2025-06-01'],
  ['S22', 'Fun-Audio-Chat Technical Report', '[arXiv:2512.20156](https://arxiv.org/abs/2512.20156)', '2025-12-23'],
  ['S23', 'Covo-Audio Technical Report', '[arXiv:2602.09823](https://arxiv.org/abs/2602.09823)', '2026-02-10'],
  ['S24', 'MiniCPM-o 4.5: Towards Real-Time Full-Duplex Omni-Modal Interaction', '[arXiv:2604.27393](https://arxiv.org/abs/2604.27393)', '2026-04-30'],
  ['S25', 'PersonaPlex: Voice and Role Control for Full Duplex Conversational Speech Models', '[arXiv:2602.06053](https://arxiv.org/abs/2602.06053)', '2026-01-14'],
  ['S25b', 'NVIDIA PersonaPlex 项目页', '[research.nvidia.com](https://research.nvidia.com/labs/adlr/personaplex/)', '2026-01-15'],
  ['S26', 'NemotronLabs VoiceChat: An Open Full-duplex Speech-to-Speech Model with Tool Calling Capabilities', '[arXiv:2609.21967](https://arxiv.org/abs/2609.21967)', '2026-09-18'],
  ['S27', 'BayLing-Duplex: Native Full-Duplex Speech Dialogue with a Single Autoregressive LLM', '[arXiv:2606.14528](https://arxiv.org/abs/2606.14528)', '2026-06-12'],
  ['S28', 'D2: High-Capability Full-Duplex Spoken Language Models from Half-Duplex Backbones', '[arXiv:2610.17124](https://arxiv.org/abs/2610.17124)', '2026-10-12'],
  ['S29', 'ASPIRin: Action Space Projection for Interactivity-Optimized Reinforcement Learning in Full-Duplex Speech Language Models', '[arXiv:2604.10065](https://arxiv.org/abs/2604.10065)', '2026-04-11'],
  ['S30', 'Decoupling Conversational Dynamics in Full-Duplex Spoken Models through Reinforcement Learning (DuplexPO)', '[arXiv:2607.07148](https://arxiv.org/abs/2607.07148)', '2026-07-08'],
  ['S30b', 'DuplexPO 官方代码仓库', '[GitHub](https://github.com/LiYuxin44/DuplexPO_official)', '2026（读取于 2026-12-10）'],
  ['S31', "Integrate the Reward, Don't Sample It: Window Likelihood for Interruptions and Backchannels in Full-Duplex Speech Models", '[arXiv:2610.35581](https://arxiv.org/abs/2610.35581)', '2026-10-26'],
  ['S32', 'Full-Duplex-Bench: A Benchmark to Evaluate Full-Duplex Spoken Dialogue Models on Turn-taking Capabilities', '[arXiv:2503.04721](https://arxiv.org/abs/2503.04721)', '2025-03-06'],
  ['S33', 'Full-Duplex-Bench v1.5: Evaluating Overlap Handling for Full-Duplex Speech Models', '[arXiv:2507.23159](https://arxiv.org/abs/2507.23159)', '2025-07-30'],
  ['S34', 'Full-Duplex-Bench-v2: A Multi-Turn Evaluation Framework for Duplex Dialogue Systems with an Automated Examiner', '[arXiv:2510.07838](https://arxiv.org/abs/2510.07838)', '2025-10-09'],
  ['S35', 'A Survey of Full-Duplex Spoken Dialogue Systems: Architectural Hierarchy, Interaction Ontology, and Decision State Machine', '[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)', '2026-06-17'],
  ['S36', 'Speaking While Listening: A Survey and Empirical Audit of Full-Duplex Spoken Dialogue Systems（EMNLP 2026，仅见摘要片段）', '[ACL Anthology](https://aclanthology.org/2026.emnlp-main.1126/)', '2026'],
  ['S37', 'Easy Turn: Integrating Acoustic and Linguistic Modalities for Robust Turn-Taking in Full-Duplex Spoken Dialogue Systems', '[arXiv:2509.23938](https://arxiv.org/abs/2509.23938)', '2025-09-28'],
  ['S38', 'HumDial Challenge Track 2: Full-Duplex Interaction（仅赛事页面摘要）', '[HumDial Track 2](https://aslp-lab.github.io/HumDial-Challenge/track2/description/)', '2026'],
  ['S39', 'Introducing Seed Full-Duplex Speech LLM（Seeduplex，字节 Seed 官方博客）', '[ByteDance Seed](https://seed.bytedance.com/en/blog/introducing-seed-full-duplex-speech-llm-attentive-listening-robust-interference-suppression-enabling-more-natural-interaction)', '2026-04-09'],
  ['S40', 'Interaction Models: A Scalable Approach to Human-AI Collaboration（Thinking Machines Lab）', '[Thinking Machines](https://thinkingmachines.ai/blog/interaction-models/)', '2026-05-11'],
  ['S41', 'QwenCloud 文档：WebSocket interaction flow（Qwen-Omni-Realtime）', '[QwenCloud Docs](https://docs.qwencloud.com/api-reference/real-time-multimodal/interaction-process)', '读取于 2026-12-10'],
  ['S42', 'Qwen-Omni 系列的技术演进（第三方博客，仅作旁证，正文不引用其数字）', '[yuange250 Blog](https://yuange250.github.io/2026/07/12/Qwen-Omni-Evolution/)', '2026-07-12'],
]

export const ch12FullDuplex: Chapter = {
  id: 'ch12',
  number: 12,
  slug: 'full-duplex',
  title: '全双工语音对话模型是怎么训出来的：从对讲机到 Moshi、状态 Token 与时机偏好优化',
  shortTitle: '全双工语音对话',
  englishTitle: 'How Full-Duplex Spoken Dialogue Models Are Trained',
  subtitle:
    '语音助手为什么总在你话没说完时抢答，或者你想打断它时它停不下来？从“对讲机 vs 电话”的寓言出发，一步步拆开 Moshi、SyncLLM、MinMo、OmniFlatten 等模型：语音怎么变成 token、听和说怎么排进同一条序列、双通道数据从哪来、控制 token 与损失怎么设计、DPO / GRPO 怎么教模型“什么时候闭嘴”，最后落回车端 omni 座舱 Agent。',
  estimatedMinutes: 50,
  tags: [
    '全双工',
    'Full-Duplex',
    'Moshi',
    'SyncLLM',
    'MinMo',
    'Barge-in',
    'Backchannel',
    'Turn-taking',
    '语音 Codec',
    'DPO / GRPO',
    'Full-Duplex-Bench',
    '座舱语音',
  ],
  keyTakeaways: [
    '全双工 = 一边听一边说：模型在输出语音的同时持续消费输入音频流，“该说、该停、该等、该附和”变成每个时间步自己要预测的事，而不是由 VAD 静音阈值决定。半双工（对讲机）则按轮次切分音频。',
    '三条路线：L0 外挂守门人（VAD / 轮次检测器），L1 在 LLM 隐状态上挂预测头（MinMo、Freeze-Omni），L2 把“说 / 停”写进 token 流（Moshi、SyncLLM、OmniFlatten、MiniCPM-o 4.5 等）。L0–L3 是 2026 年一篇综述作者的归纳框架，不是业界标准术语。',
    '时间的两种排法：并行多流（Moshi：每 80ms 一帧，三条流同一时间步一起预测）与分块交错 / 时分复用（SyncLLM、OmniFlatten、MiniCPM-o 4.5、Thinking Machines：固定时长的“输入块”和“输出块”交替排进一条序列）。',
    '主流训练配方高度趋同：文本 LLM 底座 → 语音理解对齐（ASR 类）→ 语音生成对齐（TTS 类）→ 半双工对话 SFT → 双通道对话数据微调（Fisher 真实数据 + TTS 合成 + 规则模拟打断 / 重叠）→（2026 年起）针对“时机”的 DPO / GRPO。',
    '数据是真正的瓶颈：只有“双通道、时间对齐”的对话才能直接教会抢话、附和和等待，公开数据总量约 5k 小时量级，所以几乎都靠合成放大；Moshi 用 Fisher 2000 小时，SyncLLM 用 212k 小时合成 + 2k 小时真实，MinMo 用 4000 小时（3000 真实 + 1000 模拟）。',
    '后训练的共识是把“何时说”和“说什么”解耦：BayLing-Duplex 用只改时机的负样本做 DPO，ASPIRin 把词表投影成“说 / 不说”二元动作做 GRPO，DuplexPO 用窗口级、分解的会话动态奖励，否则 RL 会把语义练崩。',
    'Qwen-Omni 系列的论文并没有把自己定义为 Moshi 式全双工：Qwen2.5-Omni / Qwen3-Omni 是流式输入输出的 Thinker-Talker；Qwen3.5-Omni 摘要里提到语义打断但未公开训练细节；官方实时 API 的轮次检测是 VAD 或手动模式。评估车控 Agent 时要分清自己测的是“回合制 + VAD”还是“原生全双工”。',
  ],
  sections: [
    // 12.1
    {
      id: 'ch12-fable-duplex',
      title: '12.1 打电话 vs 对讲机：到底什么是“全双工”',
      level: '入门',
      summary:
        '先用一个对讲机与电话的寓言听懂“半双工”和“全双工”的区别，再看清打断、附和、轮次切换三个核心行为，以及为什么级联流水线做不到。',
      blocks: [
        {
          type: 'fable',
          title: '对讲机里的两位队员，与电话里的两位老友',
          subtitle: '为什么今天的语音助手常常像对讲机，而不像电话？',
          story: [
            '山里有两队人。第一队用对讲机，规矩是：想说话先按住按钮，说完要喊一声“over”，对面听到“over”才能按下自己的按钮。队员甲说到一半发现路线报错了，队员乙却没法打断他，只能等他喊 over。甲喊完 over，乙想了三秒才回话，甲只能干等，他分不清乙是在思考，还是信号断了。',
            '第二队用电话，两位老友一边走一边聊。一个人说“前面路口往左……”，另一个人同时“嗯嗯”两声，说话的人不会停，反而知道对方在听。说着说着对方突然插一句“等等，左边是悬崖！”，说话的人立刻刹住。没人喊 over，也没人看表，对方停顿是在想还是说完了，靠的是语气、内容，再加一点点预判。',
            '今天大多数语音助手其实是对讲机：门口有个叫 VAD（语音端点检测）的守门人，听到你安静了一小会儿，就当作你说完了，才把你的话交给后面“转文字、问大模型、再念出来”的流水线。全双工想做的，是让模型自己变成电话里的那位老友。',
          ],
          takeaway:
            '映射到工程本质：半双工 = 按轮次切分音频，由 VAD / 端点检测决定“何时回答”；全双工 = 模型在输出语音的同时持续消费输入音频流，“该说、该停、该等、该附和”都变成模型每个时间步自己要预测的东西。',
        },
        {
          type: 'table',
          title: '三种形态一眼看懂',
          headers: ['形态', '怎么工作', '谁决定“何时说”', '能被打断吗', '典型问题', '例子'],
          rows: [
            [
              '级联半双工 (ASR → LLM → TTS)',
              '先把语音转成文字，再让文本 LLM 回答，最后 TTS 念出来',
              'VAD / 端点检测 + 对话管理',
              '靠外部模块检测并停止 TTS',
              '各模块延迟叠加，[Moshi](https://arxiv.org/abs/2410.00037) 论文说整体延迟可达数秒；文字作中间介质会丢掉情绪、非语言声音；依赖说话人轮次切分，无法建模重叠',
              '传统语音助手、FireRedChat 这类模块化系统（综述归为 L0）',
            ],
            [
              '端到端半双工',
              '一个模型直接听语音、直接出语音，但仍然“听完再说”',
              '外部 VAD 标记用户轮次结束',
              '通常需要外部模块',
              '不会在说话时“听”，打断和附和处理不好',
              '[GLM-4-Voice](https://arxiv.org/abs/2412.02612)（[BayLing-Duplex](https://arxiv.org/abs/2606.14528) 论文称它仍是回合制、依赖外部 VAD）、Qwen-Omni 系列（论文未宣称全双工）',
            ],
            [
              '全双工',
              '模型在输出语音的同时持续接收输入音频流',
              '模型自己（隐状态预测头或 token 流）',
              '可以，且可以区分“真打断”和“附和”',
              '数据稀缺、时机难训、容易被噪声 / 回声 / 旁人说话误触发',
              '[Moshi](https://arxiv.org/abs/2410.00037)、[SyncLLM](https://arxiv.org/abs/2409.15594)、[OmniFlatten](https://arxiv.org/abs/2410.17799)、[MiniCPM-o 4.5](https://arxiv.org/abs/2604.27393)、[Covo-Audio-FD](https://arxiv.org/abs/2602.09823) 等',
            ],
          ],
          note: '来源：[Moshi](https://arxiv.org/abs/2410.00037) 论文引言；[SyncLLM](https://arxiv.org/abs/2409.15594) 论文引言；[BayLing-Duplex](https://arxiv.org/abs/2606.14528) 论文引言；综述 [arXiv:2606.19453](https://arxiv.org/abs/2606.19453)。“L0 / L1 / L2”是该综述作者的分类，不是业界标准。',
        },
        {
          type: 'bullets',
          title: '全双工要处理的三件事',
          items: [
            {
              label: '打断 (barge-in)',
              detail:
                '用户在助手说话时插话，助手要尽快停下并响应新输入。评测里最关键的指标是“从用户开口到助手停下来用了多久”（stop latency）。',
            },
            {
              label: '附和 (backchannel)',
              detail:
                '“嗯”“对”“好的”这类短反馈，不是要夺走话轮。助手作为听者应能适时发出；作为说话者则要分辨“用户在附和”和“用户在打断”，别一听到声音就闭嘴。',
            },
            {
              label: '轮次切换 (turn-taking)',
              detail:
                '何时开口、何时让出。包含两个对立的难点：用户停顿思考时别抢话（pause handling），用户说完了要快速接上（smooth turn-taking）。',
            },
          ],
        },
        {
          type: 'interactive',
          id: 'duplex-timeline',
          title: '对讲机 vs 电话：同一段对话两种世界',
          description: '拖动 VAD 静音阈值或切换外挂打断，对照半双工与全双工在 4 个场景里的表现。',
        },
        {
          type: 'prose',
          paragraphs: [
            '人类对话的参照点：[Moshi](https://arxiv.org/abs/2410.00037) 论文引用的跨 10 种语言的统计，自然对话里轮次间隔平均约 230ms；[SyncLLM](https://arxiv.org/abs/2409.15594) 论文提到人类轮次间隔可以小到约 200ms，而生成一句话的语言延迟约 600ms，这说明人并不是“听完再想”，而是边听边预测对方要说什么。',
            '一个常见误解：“流式”不等于“全双工”。流式输出只是边生成边播放；全双工要求在播放的同时仍在“听”，并且能据此改变自己的行为。',
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '别把“流式”当成“全双工”',
          body: [
            '[Qwen2.5-Omni](https://arxiv.org/abs/2503.20215) 与 [Qwen3-Omni](https://arxiv.org/abs/2509.17765) 的论文里都是“流式输入 + 流式输出”的 Thinker-Talker，全文没有出现 duplex、interrupt、barge-in 这些词；它们是低延迟的，但并没有自称是 Moshi 那样的“同时说和听”。详见 [12.2](/chapter/full-duplex#ch12-three-routes) 的判断。',
          ],
        },
      ],
    },

    // 12.2
    {
      id: 'ch12-three-routes',
      title: '12.2 三条路线与模型全家福：外挂守门人、隐状态预测头、把“说 / 停”写进 token',
      level: '入门',
      summary:
        '综述把“双工决策发生在模型栈的哪一层”分成 L0 / L1 / L2 三类，再看 16 个代表模型各属哪一类，以及 Qwen-Omni 到底算不算全双工。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '先说一个提醒：下面的 L0 到 L3 分层，来自 2026 年 6 月一篇综述（[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)）的归纳，是作者的分析框架，不是行业标准。它的价值是帮我们回答一个问题：“该不该说话”这个决定，到底是在模型外面做的，还是模型自己做的？',
          ],
        },
        {
          type: 'table',
          title: '三条路线',
          headers: ['路线', '一句话', '谁来决定说 / 停', '代表', '优点', '代价'],
          rows: [
            [
              'L0 外挂模块',
              '在 LLM 外面挂 VAD、轮次检测器、对话管理',
              '外部小模型或规则',
              'FireRedChat、FlexDuo、[Easy Turn](https://arxiv.org/abs/2509.23938)（轮次检测模块）、[Step-Audio](https://arxiv.org/abs/2502.11946) 的状态机',
              '好换、好调、可解释、成本低',
              '综述指出存在结构性延迟下限：即使决策模块约 100ms 触发，LLM 前向加 TTS 首包也会把响应推到约 500ms 量级',
            ],
            [
              'L1 隐状态预测头',
              '保留“LLM + 语音解码”的结构，在 LLM 隐状态上接一个小预测器，输出“该回答 / 继续等 / 打断 / 附和”',
              '一个轻量二分类头，读 LLM 的语义',
              '[MinMo](https://arxiv.org/abs/2501.06282)、[Freeze-Omni](https://arxiv.org/abs/2411.00774)（还要配合 VAD）',
              '复用 LLM 的语义理解，训练便宜（MinMo 只训预测器）',
              '只做“决策”，不能真的在重叠语音中同时建模',
            ],
            [
              'L2 token 级',
              '把“谁在说话、该不该说”直接编码进 token 序列',
              '模型自己，每个时间步都在预测',
              '[Moshi](https://arxiv.org/abs/2410.00037)、[SyncLLM](https://arxiv.org/abs/2409.15594)、[LSLM](https://arxiv.org/abs/2408.02622)、[OmniFlatten](https://arxiv.org/abs/2410.17799)、[Covo-Audio-FD](https://arxiv.org/abs/2602.09823)、[MiniCPM-o 4.5](https://arxiv.org/abs/2604.27393)、[NemotronLabs VoiceChat](https://arxiv.org/abs/2609.21967) 等',
              '最像“电话”：重叠、附和、沉默都能表达',
              '需要双通道时间对齐数据，训练最难',
            ],
          ],
          note: 'L3（共享连续隐空间，用户与助手不可分）综述认为尚未实现，属于未来方向。',
        },
        {
          type: 'table',
          title: '16 个代表模型对照（均来自各自论文 / 官方资料，时间为 arXiv 首版或官方发布日期）',
          headers: ['模型', '时间', '路线', '谁决定“何时说”', '双工相关训练数据', '是否真全双工 / 备注'],
          rows: [
            ['[dGSLM](https://arxiv.org/abs/2203.16502)（Meta）', '2022-03', 'L2（非 LLM）', '双塔 Transformer + 交叉注意力', 'Fisher 约 2000 小时双通道，无文本无标注', '是（单元级）；不是基于 LLM'],
            ['[LSLM](https://arxiv.org/abs/2408.02622)', '2024-08', 'L2', 'IRQ（打断）token', 'LibriTTS 585h + 噪声 + 命令词', '是，但属小规模验证：命令式 / 语音式打断'],
            ['[Moshi](https://arxiv.org/abs/2410.00037)（Kyutai）', '2024-09', 'L2 并行多流', '模型自身，每 80ms 一帧', '700 万小时单流 + 模拟双流 + Fisher 2000h + 超 2 万小时合成指令对话', '是，原生全双工；理论延迟 160ms，实测约 200ms'],
            ['[SyncLLM](https://arxiv.org/abs/2409.15594)（Meta）', '2024-09', 'L2 分块交错', '模型自身，块长 160–240ms', '212k 小时合成 + 约 2k 小时真实（Fisher）', '是；给 LLM 一个“时钟”'],
            ['[Mini-Omni2](https://arxiv.org/abs/2410.11190)', '2024-10', '命令式打断', 'irq / n-irq 状态 token', '合成“Stop Omni”口令 + 噪声', '否，论文明确说通用全双工训练“还不够稳定”，只做了命令式打断 demo'],
            ['[OmniFlatten](https://arxiv.org/abs/2410.17799)（通义）', '2024-10', 'L2 拍平', '模型自身', '约 2000 小时合成（39 万对话 + 模拟打断 / 沉默 / 噪声）', '是，Qwen2-0.5B 小模型'],
            ['[Freeze-Omni](https://arxiv.org/abs/2411.00774)', '2024-11', 'L1 + VAD', '顶层 3 状态分类头', '6 万条多轮问答的多任务', '偏“流式 + 打断检测”，LLM 全程冻结'],
            ['[SALMONN-omni](https://arxiv.org/abs/2411.18138)（字节 / 清华）', '2024-11', 'L2 无 codec', 'start_speak / end_speak 状态 token + think 机制', '合成轮次与打断数据', '早期原型，论文称完整报告待发布'],
            ['[VITA 1.0](https://arxiv.org/abs/2408.05211)', '2024-08', '工程拼装', '两个模型实例互换角色 + VAD', '状态 token 训练免唤醒', '“伪双工”；[VITA-1.5](https://arxiv.org/abs/2501.01957) 论文未描述双工训练'],
            ['[MinMo](https://arxiv.org/abs/2501.06282)（通义）', '2025-01', 'L1', 'Full Duplex Predictor', '4000h（3000 真实 + 1000 模拟）', '是（L1 意义下）；理论 600ms / 实测约 800ms'],
            ['[Step-Audio](https://arxiv.org/abs/2502.11946)', '2025-02', 'L0 工程', 'VAD + 状态机 + 推测式回复', '无专门双工训练描述', '工程型；约 40% 推测回复被提交，平均省约 500ms'],
            ['[Fun-Audio-Chat-Duplex](https://arxiv.org/abs/2512.20156)', '2025-12', 'L2 并行输入流', '模型自身', '半双工对话增强成模拟全双工', '是；论文自报 turn-taking 成功率 100%（30B-A3B）'],
            ['[Covo-Audio-FD](https://arxiv.org/abs/2602.09823)（腾讯）', '2026-02', 'L2 1:4 块交错', 'THINK / SHIFT / BREAK token', '双通道化 + 打断与附和，预训练即含全双工', '是'],
            ['[MiniCPM-o 4.5](https://arxiv.org/abs/2604.27393)', '2026-04', 'L2 时分复用', '[listen] token，1 秒窗口', '网络音视频 + 人工任务数据', '是，视觉 + 音频 + 文本，支持主动行为'],
            ['[PersonaPlex](https://arxiv.org/abs/2602.06053)（NVIDIA）', '2026-01', 'L2（Moshi 初始化）', '模型自身', '约 2250h 合成（论文实验）；发布的检查点另加 1217h Fisher 真实对话', '是；加了角色与声音控制'],
            ['[BayLing-Duplex](https://arxiv.org/abs/2606.14528)', '2026-06', 'L2（GLM-4-Voice 改造）', 'SILENCE / ASSISTANT / PAD / EPAD token', '40 万合成全双工样本 + DPO', '是；把回合制模型改成全双工的“配方级”案例'],
          ],
          note: '另外值得一提：Thinking Machines Lab 的 [Interaction Models](https://thinkingmachines.ai/blog/interaction-models/)（2026-05，研究预览，200ms 微轮次）、字节 [Seeduplex](https://seed.bytedance.com/en/blog/introducing-seed-full-duplex-speech-llm-attentive-listening-robust-interference-suppression-enabling-more-natural-interaction)（2026-04，豆包 App 已上线，仅官方博客）、[NemotronLabs VoiceChat](https://arxiv.org/abs/2609.21967)（2026-09，带函数调用通道）。三者的数字均为厂商自报，未独立复现。',
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Qwen-Omni 算不算全双工？先看它自己怎么说',
          body: [
            '1. [Qwen2.5-Omni](https://arxiv.org/abs/2503.20215)（2025-03）：Thinker-Talker，Thinker 生成文本，Talker 是双轨自回归模型，边收边出音频 token；论文全文没有 duplex / interrupt / barge-in 字样。结论：流式输入输出，但没有自称 Moshi 式“同时说和听”。',
            '2. [Qwen3-Omni](https://arxiv.org/abs/2509.17765)（2025-09）：同样是 Thinker-Talker，理论端到端首包延迟 234ms（纯音频、无上文的冷启动场景）；论文同样没有 duplex 描述。',
            '3. [Qwen3.5-Omni](https://arxiv.org/abs/2604.15804)（2026-04）：摘要里新增“通过原生 turn-taking intent recognition 实现语义打断”，但论文没有给出它是如何训练出来的，所以训练方式只能写“未公开”。',
            '4. 官方实时 API 文档（[QwenCloud](https://docs.qwencloud.com/api-reference/real-time-multimodal/interaction-process)，2026-12-10 读取）：轮次检测模式是 `server_vad`（默认，服务端做语音活动检测，检测到说完就回应）或手动模式（客户端自己提交音频并请求回复，适合按键说话）。所以从接口形态看，是“VAD 或手动 + 回合”。',
            '5. 注意：[Step-Audio 2](https://arxiv.org/abs/2507.16632) 论文引言说“Qwen2.5-Omni 用 Thinker-Talker 实现了 full-duplex I/O”，与 Qwen 自己论文不一致。本站以 Qwen 论文为准。综述（[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)）也把 Qwen-Omni 归为“非全双工、L1 形状”的参照系统。',
          ],
        },
      ],
    },

    // 12.3
    {
      id: 'ch12-speech-tokens',
      title: '12.3 地基：声音怎么变成 LLM 读得懂的 token',
      level: '进阶',
      summary:
        'LLM 只会预测离散 token，所以语音要先被“拍成照片、再查字典”。理解帧率、码本数和语义 / 声学 token，就能看懂后面所有序列布局。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '先打个比方：把一段声音想成一部电影。codec（编解码器）做的事，是每隔固定时间拍一张“照片”（一帧），每张照片再用几本“字典”（码本）各查一个编号，于是一秒钟的声音就变成了 帧率 × 码本数 个整数。LLM 要做的，就是像预测下一个字一样，预测下一个编号。',
            '这里有两个直接决定成败的数字：帧率（每秒多少帧）和码本数（每帧多少个编号）。它们的乘积就是“每秒要预测多少个 token”。',
          ],
        },
        {
          type: 'math',
          title: '每秒 token 数',
          formula: '\\text{tokens/s} = f_{\\text{frame}} \\times N_{\\text{codebook}}',
          explanation:
            '以 Moshi 的 Mimi 为例：12.5 Hz × 8 个码本 = 100 token/s。作为对照（纯算术示例，不是某个模型）：若帧率是 50 Hz、同样 8 个码本，则 400 token/s，序列长 4 倍，延迟与算力压力同步放大。',
        },
        {
          type: 'table',
          title: '几种常见的“语音 → token”方案',
          headers: ['方案', '代表', '怎么做', '关键数字', '备注'],
          rows: [
            [
              '离散语义单元',
              '[dGSLM](https://arxiv.org/abs/2203.16502)、[SyncLLM](https://arxiv.org/abs/2409.15594)',
              'HuBERT 提特征，再 k-means 聚类成离散单元',
              'SyncLLM 词表新增 501 个 HuBERT 单元；每个单元约 40ms；去重后每 token 语义密度约翻倍',
              '只保留“说了什么”，丢失音色等声学细节',
            ],
            [
              '神经音频 codec',
              '[Moshi](https://arxiv.org/abs/2410.00037)（Mimi）',
              '编码器 + 残差向量量化（RVQ）；第一层码本用 WavLM 蒸馏出“语义 token”，其余层是“声学 token”',
              '24kHz 音频 → 12.5Hz × 8 码本，1.1 kbps；因果、可流式',
              '论文 Table 4：仅用对抗损失训练的主观 MUSHRA 得分 81.0，混合重建损失为 58.8（以论文为准）',
            ],
            [
              '单码本语义 token',
              '[GLM-4-Voice](https://arxiv.org/abs/2412.02612)、[Freeze-Omni](https://arxiv.org/abs/2411.00774)',
              '在 ASR 编码器里加向量量化瓶颈（GLM-4-Voice），或单码本 codec（Freeze-Omni）',
              'GLM-4-Voice 12.5Hz 单码本',
              '序列短、好预测，声学细节靠独立的解码器补回',
            ],
            [
              '双分辨率',
              '[Fun-Audio-Chat](https://arxiv.org/abs/2512.20156)',
              'LLM 主干按 5Hz 处理（语音 token 分组），一个 Speech Refined Head 以 25Hz 生成语音 token',
              '论文称 GPU 小时减少近 50%',
              '用“粗时间尺度做推理、细时间尺度做发声”平衡成本与音质',
            ],
            [
              '连续 embedding（codec-free）',
              '[SALMONN-omni](https://arxiv.org/abs/2411.18138)',
              '流式编码器 + LLM + 流式合成器，之间用连续向量连接，不量化',
              '对话切成固定时长的时间块',
              '省掉量化损失，但训练与对齐更复杂',
            ],
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '为什么低帧率对全双工特别重要',
          body: [
            '全双工要求模型每过一个时间步就“看一眼输入、吐一点输出”。帧率越低，每秒前向次数越少、序列越短，延迟与算力压力越小。[Moshi](https://arxiv.org/abs/2410.00037) 论文指出，12.5Hz 的 Mimi token 本身就带来 80ms 的最小延迟；再加 1 步声学延迟，理论延迟就是 160ms。综述（[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)）把“每帧 K 个 token”称为 L2 路线的核心矛盾。',
          ],
        },
      ],
    },

    // 12.4
    {
      id: 'ch12-sequence-layout',
      title: '12.4 时间怎么排：并行多流 vs 分块交错',
      level: '进阶',
      summary: '听和说两路信号，要怎样摆进 Transformer 的一条序列里？两大类做法，各有取舍。',
      blocks: [
        {
          type: 'fable',
          title: '合唱团与接龙游戏',
          subtitle: '同一首歌，两种排练方式',
          story: [
            '合唱团：每个声部各站一排，指挥每打一拍，所有声部同时唱下一个音。这就是 Moshi 的做法：每 80 毫秒一拍，“用户的声音”“Moshi 的声音”“Moshi 的内心独白文字”几条流在同一拍里一起往前走。你什么时候开口，只是你那一排在某一拍从静音变成有声。',
            '接龙：两个人轮流念，规则是每人念一小段（比如 200 毫秒的长度），念完拍一下手（同步 token）。这样所有人都按同一个节拍器走。SyncLLM、OmniFlatten、MiniCPM-o 4.5、Thinking Machines 都是这种“你一小段我一小段”的排法，只是小段的长度和拍手的方式不同。',
            '两种方式都能表达“同时说话”：合唱团是同一拍里两排都有声音；接龙是相邻两小段几乎首尾相接，小段切得越短，就越接近同时。',
          ],
          takeaway:
            '映射到工程本质：并行多流（[Moshi](https://arxiv.org/abs/2410.00037)，[FLM-Audio](https://arxiv.org/abs/2509.02521) 称 native）把各通道的 token 在每个时间步相加或并列输入，序列长度 = 时间步数；分块交错（TDM，时分复用）把不同通道的块依次拼进同一条序列，序列更长，但可以直接复用普通 decoder-only LLM。FLM-Audio 论文指出 TDM 的注意力是 $O(n^2)$，会拖慢响应。',
        },
        {
          type: 'table',
          title: '五种序列布局（可对照下面的可视化组件）',
          headers: ['布局', '一个时间单位里包含什么', '时间粒度', '怎么表示“沉默”', '论文'],
          rows: [
            [
              'Moshi 并行多流',
              '同一个 80ms 时间步里：1 个文本 token（内心独白）+ Moshi 的 8 个音频码本 token + 用户的 8 个音频码本 token；Depth Transformer 在步内按码本顺序预测',
              '80ms（12.5Hz）',
              '文本流用 PAD 占位；EPAD 标记“填充结束、下一个词开始”',
              '[Moshi](https://arxiv.org/abs/2410.00037) 2024-09',
            ],
            [
              'SyncLLM 分块交错',
              '`[S0]` 我的一块 HuBERT 单元 → `[S1]` 用户的一块 → `[S0]` … 周期性同步 token 当“节拍器”；单元先去重再还原',
              '块长 160–240ms',
              '去重后用块内长度还原；用户的块先预测估计值，再被真实输入替换',
              '[SyncLLM](https://arxiv.org/abs/2409.15594) 2024-09',
            ],
            [
              'OmniFlatten 拍平',
              '每个块内顺序：输入语音（10 个 token）→ 输出文本（2 个 token）→ 输出语音（10 个 token），整条拍成一维',
              '以块为单位，不要求逐 token 严格对齐',
              '`silent_text_token` / `silent_speech_token` 补齐',
              '[OmniFlatten](https://arxiv.org/abs/2410.17799) 2024-10',
            ],
            [
              'MiniCPM-o 4.5 Omni-Flow',
              '每个窗口：`[视觉 tokens][音频 tokens][输出 tokens 或 [listen]]`',
              '1.0 秒窗口（论文消融：0.2s / 0.1s 更差）',
              '本窗口没有输出时，输出部分只有 `[listen]` token',
              '[MiniCPM-o 4.5](https://arxiv.org/abs/2604.27393) 2026-04',
            ],
            [
              'Thinking Machines 微轮次',
              '`input₀ output₀ input₁ output₁ …`，每个微轮次处理 200ms 输入并生成 200ms 输出',
              '200ms',
              '沉默、重叠、打断都留在上下文里，不需要额外的 harness',
              '[TML 博客](https://thinkingmachines.ai/blog/interaction-models/) 2026-05',
            ],
          ],
          note: '[MinMo](https://arxiv.org/abs/2501.06282) / [Freeze-Omni](https://arxiv.org/abs/2411.00774) 属于 L1，不改序列布局，而是在 LLM 隐状态上接一个预测头；[NemotronLabs VoiceChat](https://arxiv.org/abs/2609.21967) 则是每 80ms 一帧，agent 文本与函数调用通道并行输出。',
        },
        {
          type: 'interactive',
          id: 'duplex-token-layout',
          title: '序列布局可视化',
          description: '在 Moshi、SyncLLM、OmniFlatten、MiniCPM-o 4.5、MinMo 五种架构间切换，逐步看懂前向预测内容。',
        },
        {
          type: 'bullets',
          title: 'Moshi 的几个关键设计（小白版）',
          items: [
            {
              label: '内心独白 (Inner Monologue)',
              detail:
                'Moshi 在“说”之前，先在文本流里写出自己这句话的文字，再预测语义 token，再预测声学 token。就像人说话前心里先过一遍词。文字按 Whisper 的词级时间戳对齐到 12.5Hz：一个词开始时放它的文本 token，之后用 PAD 填空，下一个词前放一个 EPAD。论文的消融显示它对语音质量的影响很大。只对自己的话写独白，不转写用户的话（否则就依赖外部 ASR 了）。',
            },
            {
              label: '声学延迟 (Acoustic delay)',
              detail: '让声学 token 比语义 token 晚 1 到 2 步预测，质量更好。1 步延迟对应理论延迟 160ms。',
            },
            {
              label: 'Depth Transformer',
              detail:
                '每个时间步有 8 个码本，如果全部摊平到一条长序列，序列会长 8 倍。Moshi 用一个小的 Depth Transformer 在时间步内部按码本顺序预测，大 Transformer（Temporal）只按时间步往前走。',
            },
          ],
        },
      ],
    },

    // 12.5
    {
      id: 'ch12-training-pipeline',
      title: '12.5 训练流水线：从文本 LLM 到会“抢话”的模型',
      level: '进阶',
      summary: '不同论文的细节不同，但骨架高度趋同。先看共性的四阶段，再逐家对比数据量、哪些参数训练、哪些冻结。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '综述（[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)）总结了一个收敛的四阶段模式：(1) 通用文本 LLM 预训练（常直接复用 Qwen / LLaMA / GLM）；(2) 语音到文本对齐（ASR 目标）；(3) 文本到语音对齐（TTS 目标）；(4) 在全双工对话数据上做“双工交互对齐”；(4b) 可选：用交互质量奖励做强化学习。核心约束在第 4 阶段：数据太少。',
            '如果你已经读过[第 2 章](/chapter/sft-flow)、[第 3 章](/chapter/sft-principles)（SFT 流程与原理），这里的每一步都是熟悉的东西：对齐阶段本质是 SFT，对话阶段是多轮 SFT，只是“序列”变成了语音 token 序列，“Loss Mask”变成了决定哪些位置参与损失。[第 11 章](/chapter/verl-llamafactory) 的 LLaMA-Factory 也真的被用过：[BayLing-Duplex](https://arxiv.org/abs/2606.14528) 论文说两个阶段的训练都基于 LLaMA-Factory。',
          ],
        },
        {
          type: 'table',
          title: '逐家对比：双工能力是在哪一步、用什么数据训出来的',
          headers: ['模型', '底座', '阶段', '训练的参数', '数据（以论文为准）', '双工数据占比 / 来源'],
          rows: [
            [
              '[Moshi](https://arxiv.org/abs/2410.00037)',
              'Helium 7B（自训，2.1T tokens 文本）',
              '①音频预训练 ②模拟多流后训练 ③Fisher 微调 ④指令微调',
              '全参；Temporal 从 Helium 初始化，Depth 随机初始化；预训练一半时间混入纯文本 batch 防遗忘',
              '①约 700 万小时无标注音频（Whisper-large-v3 转写，单流）②同一批数据用 PyAnnote 做说话人分离，造模拟双流 ③Fisher 2000h ④超 2 万小时合成指令对话（用 Helium 写脚本 + 多流 TTS 合成）',
              '②模拟 + ③真实 + ④合成',
            ],
            [
              '[MinMo](https://arxiv.org/abs/2501.06282)',
              'Qwen2.5-7B-Instruct',
              '①语音→文本 ②文本→语音 ③语音→语音 ④双工交互对齐',
              '前三阶段更新编码器 / 适配器 / LLM（LoRA）；第④阶段只训练 Full Duplex Predictor',
              '①约 120 万小时语音文本 ②含约 1000h 指令语音合成 ③约 1 万小时配对音频 ④4000h 长对话',
              '④3000h 真实（Alimeeting、Fisher、内部）+ 1000h 模拟，启发式规则自动标注',
            ],
            [
              '[OmniFlatten](https://arxiv.org/abs/2410.17799)',
              'Qwen2-0.5B',
              '①模态对齐 ②半双工对话 ③全双工（先三流再两流）',
              '不改架构，全参后训练',
              '①约 10 万小时 ASR+TTS ②③39 万条文本对话经 CosyVoice 合成，生成 2000h 多通道对话',
              '合成 + 模拟打断 / 沉默 + MUSAN 噪声',
            ],
            [
              '[SyncLLM](https://arxiv.org/abs/2409.15594)',
              'Llama3-8B',
              '①轮流式对话 + 句子级文本 / 语音随机交错 ②无重叠全双工 ③真实数据',
              '全参，词表扩充',
              '①②212k 小时合成（Bark TTS，10 个说话人）③Fisher 约 2k 小时',
              '前两阶段用合成对话学会块格式与时间，最后用真实数据学重叠、打断、附和',
            ],
            [
              '[Freeze-Omni](https://arxiv.org/abs/2411.00774)',
              'Qwen2-7B-Instruct（全程冻结）',
              '输入侧 3 阶段 + 输出侧 3 阶段，双工与最后一阶段多任务联合',
              '只训编码器、适配器、解码器与分类头',
              '6 万条多轮问答（moss-003-sft-data 抽样）语音化 + ASR/TTS 数据',
              '双工 = 在 LLM 最后一层加 3 状态分类头，与 LLM 的 CE 多任务训练',
            ],
            [
              '[Covo-Audio-FD](https://arxiv.org/abs/2602.09823)',
              '7B',
              '预训练含全双工 → 半双工 + 全双工数据一步训练',
              '全参',
              '把半双工对话数据转成双通道并加入打断与附和',
              '作者称一步训练比多阶段渐进式更好',
            ],
            [
              '[BayLing-Duplex](https://arxiv.org/abs/2606.14528)',
              'GLM-4-Voice',
              '①SFT ②DPO',
              '全参（LLaMA-Factory）',
              '40 万合成全双工样本（20 万轮次 + 20 万打断），DPO 200 步',
              '全合成，用“只改时机”的负样本做偏好',
            ],
            [
              '[PersonaPlex](https://arxiv.org/abs/2602.06053)',
              'Moshi 初始化',
              '单阶段混合微调',
              'Depth Transformer LR 4e-6，Temporal 2e-6；24,576 步；batch 32；8×A100 约 6 小时',
              '论文实验：合成 2250h（客服 1840h / 105,410 段 + 问答 410h / 39,322 段，Qwen3-32B 与 GPT-OSS-120B 写脚本）；发布检查点另加 1217h / 7,303 段 Fisher（用 GPT-OSS-120B 事后补写人设提示）',
              '真实 Fisher 提供自然的附和与重叠，合成提供任务遵循',
            ],
          ],
        },
        {
          type: 'interactive',
          id: 'duplex-training-pipeline',
          title: '训练流水线浏览器',
          description: '在 7 个代表模型间切换，逐阶段查看训练参数、数据规模、目标函数与双工对齐位置。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '三种“怎么对待 LLM 参数”的取舍',
          body: [
            '冻结 LLM（Freeze-Omni）：最保护原有智能，缺点是双工只是“流式 + 打断检测”；只训预测头（MinMo 第④阶段）：便宜、稳，但只能决策不能真重叠建模；全参 / 大比例训练（Moshi、SyncLLM、OmniFlatten、Covo）：表达力最强，需要最多的双工数据，并要小心把文本智能练丢（Moshi 的做法是预训练时一半时间混入纯文本 batch）。',
          ],
        },
      ],
    },

    // 12.6
    {
      id: 'ch12-data',
      title: '12.6 双工数据从哪来：真人双通道、TTS 合成与规则标注',
      level: '进阶',
      summary: '能教会模型“抢话、附和、等待”的只有双通道、时间对齐的对话。真人数据稀缺，业界靠合成放大。',
      blocks: [
        {
          type: 'table',
          title: '三类数据（综述的划分）',
          headers: ['类型', '是什么', '例子', '能教什么'],
          rows: [
            ['A 单流语音', '单声道音频，没有对话结构，ASR 类语料', 'LibriSpeech、WenetSpeech 等', '对齐阶段：让 LLM 认识语音 token，不教双工'],
            ['B 单流对话 / 指令', '问答式语音数据，一问一答', 'VoiceAssistant-400K、InstructS2S-200K', '教“用语音回答”，不教时机'],
            [
              'C 双流时间对齐对话',
              '两个人各占一个通道的录音，帧级时间对齐',
              'Fisher、Switchboard、CANDOR、[Easy Turn](https://arxiv.org/abs/2509.23938)，企业内部呼叫中心录音',
              '唯一能直接教全双工的数据；公开总量约 5k 小时，工业私有更多但不公开',
            ],
          ],
          note: '来源：综述 [arXiv:2606.19453](https://arxiv.org/abs/2606.19453) §7。该综述同时指出 Fisher 是最大的连续公开双通道英文电话语料；CANDOR（Zoom 通话）、MagicData-RAMC（普通话手机对话）、Easy Turn（1145 小时的轮次标注语料）是较新的补充。小时数以各数据集官方说明为准。',
        },
        {
          type: 'table',
          title: '五种合成配方（综述 §7.4，按表达力从低到高）',
          headers: ['配方', '怎么做', '能覆盖', '例子 / 局限'],
          rows: [
            [
              '双角色 TTS',
              'LLM 写“用户 / 助手”的轮流脚本，多说话人 TTS 合成两个通道',
              '只有干净的标准轮次，没有重叠',
              '[Moshi](https://arxiv.org/abs/2410.00037) 的合成指令数据（超 2 万小时）、[PersonaPlex](https://arxiv.org/abs/2602.06053) 的客服 / 问答合成',
            ],
            [
              '重叠注入',
              '在双角色 TTS 基础上，在轮次边界随机加入重叠与打断',
              '抢话、打断的一部分',
              '[MinMo](https://arxiv.org/abs/2501.06282)：助手起点 = 用户终点，用户起点 = 助手结束后间隔 $T \\sim \\mathcal{N}(0.6, 0.4^2)$ 秒；[BayLing](https://arxiv.org/abs/2606.14528)：轮次间隔 0.8s，打断反应延迟 $U(0.8, 2.0)$s；[PersonaPlex](https://arxiv.org/abs/2602.06053)：拼接时插入“负时长静音”模拟抢话',
            ],
            [
              '附和插入',
              '在助手说话时，随机插入用户的短“嗯”声',
              '附和',
              '需要源数据里本来就有附和，存在“要有真数据才能造假数据”的循环依赖',
            ],
            [
              '静音 token 增强',
              '在序列里用专门的静音 token 明确标出“此处应沉默”',
              '等待、犹豫',
              '[OmniFlatten](https://arxiv.org/abs/2410.17799) 的 `silent_text_token` / `silent_speech_token`',
            ],
            [
              '时间锚自监督',
              '在块边界插入同步 token',
              '让 LLM 有“时钟”',
              '[SyncLLM](https://arxiv.org/abs/2409.15594) 的 `[S0]` / `[S1]`（更像架构支持，不增加新的交互类型）',
            ],
          ],
          note: '综述指出，持续并发语音（两人同时说一整句）与第三方人声这两类交互，目前靠这些配方仍无法合成，因为合成两段连贯的同时独白本身就没解决。',
        },
        {
          type: 'bullets',
          title: '几个具体的构造细节（都来自论文原文）',
          items: [
            {
              label: '[Moshi](https://arxiv.org/abs/2410.00037)',
              detail:
                '用 PyAnnote 对海量单流音频做说话人分离，随机选一个人当 Moshi，其余当“用户”，造出模拟的两路流；指令微调时对用户流随机增益（-24 到 +15 dB，50% 概率）、加噪声（30% 概率）、把 Moshi 自己的声音缩小后以 100 到 500ms 延迟叠回用户流模拟回声、再叠混响。',
            },
            {
              label: '[OmniFlatten](https://arxiv.org/abs/2410.17799)',
              detail:
                '过滤掉含代码、公式、超过 200 词和生僻符号的样本，保留约 39 万条多轮对话，CosyVoice 合成语音（用户音色取自 Librispeech 与 3D-Speaker，助手固定音色），再模拟三种交互：用户问完助手立即答；用户试图打断助手突然停；助手说完保持安静等用户，最后叠加 MUSAN 噪声，共 2000 小时。',
            },
            {
              label: '[BayLing-Duplex](https://arxiv.org/abs/2606.14528)',
              detail:
                '以 InstructS2S-200K（Alpaca 与 UltraChat 经 Llama3.3-70B 改写，CosyVoice 零样本克隆合成）为底，转成两种场景各 20 万条：轮次（用户说完后 0.8s 助手开口，助手说完到下一个用户 $U(0.5, 3.0)$s）、打断（用户在助手回复中随机时刻插入，助手经 $U(0.8, 2.0)$s 反应延迟后停止），1:1 混合。',
            },
            {
              label: '[D2](https://arxiv.org/abs/2610.17124)',
              detail: '把顺序对话轮次拼成至少 720 秒的长序列，加入打断、轮次切换与沉默，一半样本再叠加噪声与信道失真。',
            },
            {
              label: '[NemotronLabs VoiceChat](https://arxiv.org/abs/2609.21967)',
              detail:
                '把纯文本切成伪对话（句子交替分配给用户和助手，80% 概率一句结束一轮），为用户与助手分别合成不同音色，对齐拼成同步双流音频，用来做继续预训练。',
            },
          ],
        },
        {
          type: 'interactive',
          id: 'duplex-data-synth',
          title: '双通道对话合成器（含 DPO 负样本）',
          description: '拖动轮次间隔、打断时刻与反应延迟，观察 80ms 帧标签与只改时机的 DPO 负样本。',
        },
        {
          type: 'code',
          title: 'duplex_synth_demo.py：时机相关的合成与负样本构造（教学示意）',
          language: 'python',
          code: duplexSynthCode,
          caption:
            '这段代码是本站为教学写的示意，不是任何论文的官方实现。思路参考 BayLing-Duplex（arXiv:2606.14528）的数据构造与 DPO 负样本：保持用户音频与助手文本不变，只改助手的时机。运行 pnpm verify:fullduplex 可自检。',
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '合成数据的天花板',
          body: [
            '合成对话里的重叠、打断位置，是人为按分布规则放进去的，与真人对话的自然分布并不相同；[PersonaPlex](https://arxiv.org/abs/2602.06053) 论文也明确说，Fisher 的真实对话提供了“当前 TTS 模拟不好”的自然交互模式，而合成数据提供任务遵循能力，两者要搭配着用。',
          ],
        },
      ],
    },

    // 12.7
    {
      id: 'ch12-control-tokens-loss',
      title: '12.7 状态 / 控制 token 与损失设计',
      level: '深入',
      summary: '模型怎么“知道”该停还是该说？答案是把这个决策变成一个要预测的 token，并且要给稀有的控制 token 足够的损失权重。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '一个统一视角：所有 L2 模型本质上都是在每个时间步多预测了一个“状态”，只是写法不同：有的显式放进词表（`IRQ`、`SHIFT`、`BREAK`、`[listen]`），有的用 padding 的“有无”来表达（Moshi 的文本流 `PAD`、Nemotron VoiceChat 的逐帧 padding）。',
          ],
        },
        {
          type: 'table',
          title: '控制信号对照表',
          headers: ['模型', '控制信号', '含义', '训练细节'],
          rows: [
            [
              '[Moshi](https://arxiv.org/abs/2410.00037)',
              '文本流 `PAD` / `EPAD`',
              '`PAD` 填空；`EPAD` 表示一个词的填充结束',
              '损失里文本与全部音频 token 同等重要；语义 token 权重 $\\alpha=100$，声学 token $\\alpha=1$；预训练时 padding 权重减半',
            ],
            [
              '[LSLM](https://arxiv.org/abs/2408.02622)',
              '`IRQ`（interruption）、`EOS`',
              '被打断时提前终止',
              '发生 turn-taking 时该位置目标换成 `IRQ`，否则为正常 token；要求打断开始后 $\\mu$ 秒内停',
            ],
            [
              '[Freeze-Omni](https://arxiv.org/abs/2411.00774)',
              '状态 `0` / `1` / `2`（顶层分类头）',
              '0 继续接收；1 或 2 表示本块是用户语音结尾，其中 1 表示用户会打断、LLM 开始新一轮生成，2 表示无需打断',
              '分类交叉熵与 LLM 的交叉熵做多任务；标签只在每块最后一帧有效',
            ],
            [
              '[VITA 1.0](https://arxiv.org/abs/2408.05211)',
              '`<1>` `<2>` `<3>`',
              '有效语音 / 噪声 / 纯文本',
              '放在答案开头，噪声时输出 `EOS`',
            ],
            [
              '[Mini-Omni2](https://arxiv.org/abs/2410.11190)',
              '`irq` / `n-irq`（逐帧）',
              '该帧应不应停',
              '用合成的“Stop Omni”口令数据',
            ],
            [
              '[OmniFlatten](https://arxiv.org/abs/2410.17799)',
              '`silent_text_token`、`silent_speech_token`',
              '无内容时的填充',
              '常规交叉熵',
            ],
            [
              '[SALMONN-omni](https://arxiv.org/abs/2411.18138)',
              '`<start_speak>`、`<end_speak>`、输入侧 `<think>`',
              '说 / 停；占位用的思考',
              '总损失含负系数项，见下式',
            ],
            [
              '[MinMo](https://arxiv.org/abs/2501.06282)',
              '预测器输出的二分类',
              '静音时：回应 / 等待；说话时：打断 / 附和',
              '仅此一个二分类头在第④阶段被训练',
            ],
            [
              '[Covo-Audio-FD](https://arxiv.org/abs/2602.09823)',
              '`THINK`、`SHIFT`、`BREAK`',
              '听 / 开始说 / 停说',
              '说话时每块 4 个语音 token 前放 1 个文本 token 稳定语义',
            ],
            [
              '[MiniCPM-o 4.5](https://arxiv.org/abs/2604.27393)',
              '`[listen]`',
              '本窗口不输出',
              '论文比较了 Listen-Speak（先预测二元控制 token）与 Listen-Text（`[listen]` 与文本同词表）两种写法',
            ],
            [
              '[BayLing-Duplex](https://arxiv.org/abs/2606.14528)',
              '`[SILENCE]` `[ASSISTANT]` `[PAD]` `[EPAD]`',
              '静默 / 开始回复 / 文本已写完但语音还在播 / 回复结束',
              '见下面的加权损失',
            ],
            [
              '[NemotronLabs VoiceChat](https://arxiv.org/abs/2609.21967)',
              '逐帧 `BOS` / 内容 / `EOS` / `padding`，及 `<SOTC>` `<EOTC>` `<EOTR>`',
              '`BOS` = 开口，`EOS` = 停，`padding` = 保持沉默；后三个是函数调用的起止',
              '损失权重：$\\lambda_{\\text{text}}=3.0$、$\\lambda_{\\text{FC}}=1.0$；SFT 里 `<TOOLCALL>` 内容权重 64、`<SOTC>`/`<EOTC>` 各 6、`<EOTR>` 3；无工具需求时监督函数通道输出 padding 以防乱调用',
            ],
            [
              '[ASPIRin](https://arxiv.org/abs/2604.10065)',
              '把词表投影成“非 padding = 说话 / padding = 静默”二元状态',
              '动作空间投影',
              '仅在这个二元策略上做 RL（见 [12.8](/chapter/full-duplex#ch12-rl-dpo)）',
            ],
          ],
        },
        {
          type: 'math',
          title: 'Moshi 的损失（论文式 7）',
          formula:
            '\\mathcal{L} = \\frac{1}{S}\\sum_{s=1}^{S}\\Big[ \\mathrm{CE}(l_{s,1}, V_{s,1}) + \\frac{1}{\\sum_{k=2}^{K}\\alpha_k}\\sum_{k=2}^{K}\\alpha_k \\,\\mathrm{CE}(l_{s,k}, V_{s,k}) \\Big]',
          explanation:
            'k=1 是文本（内心独白）token，k≥2 是音频码本。论文说“给文本 token 与合并后的音频 token 同等的重要性”，语义码本 α=100，声学码本 α=1：语义 token 决定“说了什么”，少量的语义 token 要用大权重才不被大量声学 token 淹没。',
        },
        {
          type: 'math',
          title: 'BayLing-Duplex 的加权 SFT 与 DPO（论文式 4、5 及阶段 II）',
          formula:
            '\\mathcal{L}_{\\text{SFT}} = \\frac{\\sum_{i\\in\\mathcal{V}} \\omega_i \\ell_i}{\\sum_{i\\in\\mathcal{V}} \\omega_i},\\quad \\ell_i = -\\log \\pi_\\theta(s_i \\mid s_{<i}),\\qquad \\mathcal{L} = \\mathcal{L}_{\\text{DPO}} + \\lambda_{\\text{ftx}}\\,\\mathcal{L}_{\\text{SFT}}(s^+)',
          explanation:
            '集合 V 只包含文本通道和助手语音位置，用户通道只作条件、不算损失。[SILENCE] 在一条序列里占绝大多数，[ASSISTANT] 每轮只出现一次，不加权就会被淹没，所以论文调了 ω_sil 与 ω_role 两个权重（并做了消融）。DPO 阶段再加一项 SFT 正则，防止遗忘生成质量。',
        },
        {
          type: 'math',
          title: 'SALMONN-omni 的“thinking”损失（论文式 1）',
          formula:
            '\\mathcal{L} = \\lambda_{\\text{text}}\\mathcal{L}_{\\text{text}} + \\lambda_{\\text{speech}}\\mathcal{L}_{\\text{speech}} + \\lambda_{\\text{think}}\\mathcal{L}_{\\text{think}},\\quad \\lambda_{\\text{think}} < 0',
          explanation:
            '模型每个时间块都必须解码 n 个 token 来保持对输入流的感知，但“该说 / 该停”之外的位置没有真实标签。如果用固定占位 token，输出分布会塌缩。论文的做法：引入只作输入的 <think> token，输出不强制是什么，只要求不能是 <start_speak> / <end_speak>，实现上就是把标签设成这两个 token 之一并乘上负系数。',
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '这一节的边界',
          body: [
            '上表只列论文里明确写出的控制信号与权重。SyncLLM 的 `[S0]`/`[S1]` 同步 token 属于“序列布局”，已在 [12.4](/chapter/full-duplex#ch12-sequence-layout) 讲；Freeze-Omni 状态 1 与 2 的精确语义以论文原文 “state 1 means that the user will interrupt the dialogue and the LLM will perform a new generate stage, and state 2 means that there is no need to interrupt the dialogue” 为准，本站是转述。',
          ],
        },
      ],
    },

    // 12.8
    {
      id: 'ch12-rl-dpo',
      title: '12.8 后训练：用 DPO / GRPO 教模型“什么时候该闭嘴”',
      level: '深入',
      summary: 'SFT 只教会了序列格式，对“时机”的优化很弱。2026 年的几篇工作用偏好优化或强化学习专门打磨时机，核心共识是把“何时说”和“说什么”解耦。',
      blocks: [
        {
          type: 'fable',
          title: '拿秒表的师傅',
          subtitle: '为什么奖励只盯“时机”，不盯“内容”？',
          story: [
            '新来的接线员（徒弟）话术背得滚瓜烂熟，师傅挑不出毛病。可他有两个坏习惯：客户话没说完他就抢答；客户明明插话了，他还自顾自念完。',
            '师傅一开始用“这通电话整体好不好”给他打分，徒弟越练越迷糊：电话那么长，到底哪一秒出了问题？甚至有一阵子，为了不抢答，徒弟干脆不爱开口了，话术也变得颠三倒四。',
            '后来师傅换了办法：不再评价徒弟说了什么，只在几个关键时刻拿秒表：客户说完后多久开口？客户插话后多久停下？客户只“嗯”了一声，他有没有闭嘴？徒弟照着秒表一遍遍练，话术一字没变，时机却越来越准。',
          ],
          takeaway:
            '映射到工程本质：偏好对只改时机（BayLing）、奖励只在关键窗口里算（DuplexPO）、RL 只优化“说 / 不说”的二元动作（ASPIRin），都是在把时机从内容里剥离出来，避免“为了不抢话而把话说崩”。',
        },
        {
          type: 'prose',
          paragraphs: [
            '先说一个重要事实：[Moshi](https://arxiv.org/abs/2410.00037)、[SyncLLM](https://arxiv.org/abs/2409.15594)、[MinMo](https://arxiv.org/abs/2501.06282)、[OmniFlatten](https://arxiv.org/abs/2410.17799) 这几篇早期代表作，论文里都没有做针对时机的 RL 或 DPO；这是 2026 年才密集出现的方向。[Fun-Audio-Chat](https://arxiv.org/abs/2512.20156) 的多任务 DPO 和 [MiniCPM-o 4.5](https://arxiv.org/abs/2604.27393) 的 GRPO / RLAIF-V 属于通用能力后训练（推理、指令遵循、降低幻觉），不是专门优化“何时说”。',
            '如果你读过[第 5 章](/chapter/rl-principles)、[第 6 章](/chapter/rl-algorithms)，这里的 DPO、GRPO 都是旧相识：DPO 学“正样本比负样本好”，GRPO 在同一提示的一组采样里做组内归一化。新的只有两件事：偏好对 / 奖励怎么定义，以及动作空间是什么。',
          ],
        },
        {
          type: 'table',
          title: '2026 年四条“教时机”的路线（结果均为作者自报）',
          headers: ['方法', '时间', '算法', '怎么解耦“何时说”与“说什么”', '偏好 / 奖励信号', '报告的结果', '起点模型'],
          rows: [
            [
              '[BayLing-Duplex](https://arxiv.org/abs/2606.14528)',
              '2026-06',
              'SFT → DPO（200 步）',
              '偏好对里正负样本共享同样的用户音频与助手文本，只改助手的时机，所以梯度集中在对话状态 token 上',
              '正样本 = SFT 数据；负样本：轮次间隔 0.8s 换成 $U(2,5)$s（模型被教得过度沉默），打断反应延迟换成 $U(3,5)$s（被打断后还继续说）',
              'InstructS2S-Eval（199 条）：turn-taking 成功率 SR@3s 71.9（Moshi）→ 88.9（SFT）→ 92.0（+DPO）；打断成功率 ISR@2s 81.9 → 91.4 → 100.0；打断重叠时长 2.07s → 1.51s → 1.10s',
              'GLM-4-Voice',
            ],
            [
              '[ASPIRin](https://arxiv.org/abs/2604.10065)',
              '2026-04',
              'GRPO',
              '动作空间投影：把整个词表聚合成“非 padding = 说话 / padding = 静默”二元状态，只在这个二元策略上做 RL',
              '规则奖励：打断分 $R_{\\text{int}}$ = 重叠时长不超过容忍阈值的话语占比，另有响应延迟等项',
              '论文发现：朴素 SFT 会让 TOR 变差并使语义评分下降 3.4 分，标准 GRPO 会让暂停 / 附和场景的 TOR 上升 18% 到 27% 且重复；ASPIRin 相对强基线 TOR 下降 1% 到 7%，打断延迟降 0.2 秒，重复 n-gram 比标准 GRPO 减少 50% 以上',
              'Moshi（加 3 秒提示延迟作强基线）',
            ],
            [
              '[DuplexPO](https://arxiv.org/abs/2607.07148)',
              '2026-07',
              'GRPO 风格',
              '“何时说”作为独立的实时决策策略；只在“动态关键窗口”内采样并更新，窗口前的历史做教师强制',
              'FCDR 分解奖励：起点时机、附和、让出、规范项（见下式）',
              '论文称在 Fisher / Seamless 窗口指标与 Full-Duplex-Bench v3 上改善起点、附和、让出，同时保持推理与指令遵循；消融中 GRPO 在让出与附和上通常优于 DPO',
              '指令微调后的助手（训练细节见论文附录）',
            ],
            [
              '[Window Likelihood (WL)](https://arxiv.org/abs/2610.35581)',
              '2026-10',
              '对“停不停”积分，不再采样',
              '窗口内“停止”的概率是策略输出的若干停止概率的已知函数，直接精确计算并最大化正确结果的对数概率',
              '无需靠 rollout 采样估计奖励',
              '在 HumDial-FDBench 上 4 个开源模型的 F1 都最好，打断与附和两类错误率都下降；GRPO 在 BayLing、Freeze-Omni 上出现训练塌缩',
              '4 个开放全双工模型',
            ],
          ],
          note: '数据来源：[BayLing-Duplex](https://arxiv.org/abs/2606.14528)；[ASPIRin](https://arxiv.org/abs/2604.10065)；[DuplexPO](https://arxiv.org/abs/2607.07148)；[WL](https://arxiv.org/abs/2610.35581)。评测集规模与协议各异，不可横向比较。',
        },
        {
          type: 'math',
          title: 'DuplexPO 的分解奖励（论文式 7、8，简化抄录）',
          formula:
            '\\tau_i = \\Delta(\\hat g_i - g_i),\\qquad R_{\\mathrm{FCD}}(W_i,\\hat{\\mathcal S}_i)=\\lambda_{\\mathrm{on}}m^{i}_{\\mathrm{on}}R^{i}_{\\mathrm{on}}+\\lambda_{\\mathrm{bc}}m^{i}_{\\mathrm{bc}}R^{i}_{\\mathrm{bc}}+\\lambda_{\\mathrm{off}}m^{i}_{\\mathrm{off}}R^{i}_{\\mathrm{off}}+\\lambda_{\\mathrm{reg}}R^{i}_{\\mathrm{reg}}',
          explanation:
            'ĝ_i 是助手在窗口内首次开口的时刻，g_i 是参考开口时刻，τ_i 为正表示开口太晚，为负表示太早。m 是由事件标注决定的开关：这个窗口考的是“起点时机”“附和时机”还是“被打断后的让出”。起点奖励 R_on 是一个以 τ 为自变量的高斯形函数（越准越高），附和奖励在标注区间内最高、区间外随距离指数衰减，让出奖励随被打断后继续说话的时长而下降，规范项惩罚预定义的不良模式。优化用 GRPO 风格目标：窗口内多条采样做组内归一化，只对窗口内 token 求策略梯度并加 KL。（上式为简化抄录，各项精确形式请看论文 Table 1。）',
        },
        {
          type: 'math',
          title: 'DPO 与 GRPO 在这里的角色',
          formula:
            '\\mathcal{L}_{\\mathrm{DPO}} = -\\log\\sigma\\!\\Big(\\beta\\big[\\log\\tfrac{\\pi_\\theta(y^+|x)}{\\pi_{\\mathrm{ref}}(y^+|x)} - \\log\\tfrac{\\pi_\\theta(y^-|x)}{\\pi_{\\mathrm{ref}}(y^-|x)}\\big]\\Big),\\qquad \\hat A_i = \\frac{r_i - \\mathrm{mean}(r_{1:G})}{\\mathrm{std}(r_{1:G})}',
          explanation:
            '这是标准形式（第 5、6 章已推导）。双工场景的特殊之处：BayLing 让 y⁺ 与 y⁻ 只在“时机”上不同，DPO 的对数概率差因此几乎只来自对话状态 token；GRPO 里的 r_i 则是上面这种窗口级奖励，而不是整段对话的一个总分。',
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'RL 在双工里的三个陷阱（来自论文的观察）',
          body: [
            '1. “调阈值”假象：[WL](https://arxiv.org/abs/2610.35581) 的论文发现，GRPO 往往只是把“停不停”的阈值整体挪一挪，让模型更爱停或更不爱停，而没有真正提高“区分打断与附和”的能力，两类错误率没法同时下降。',
            '2. 语义塌缩：[ASPIRin](https://arxiv.org/abs/2604.10065) 指出，直接对原始 token 做时序 RL，会出现生成退化与重复；因此要把动作空间投影到二元状态。',
            '3. 信用分配太粗：整段对话一个总奖励，无法定位是哪一个实时决策出了问题；[DuplexPO](https://arxiv.org/abs/2607.07148) 因此改成窗口级、分事件的奖励。',
          ],
        },
      ],
    },

    // 12.9
    {
      id: 'ch12-evaluation',
      title: '12.9 怎么评：延迟、打断成功率与 Full-Duplex-Bench 全家',
      level: '深入',
      summary: '全双工评测的难点是“行为”而不是“答案”。先看 Full-Duplex-Bench 的指标定义，再看延迟参考点，最后记住一句话：不同论文的数字不能直接比。',
      blocks: [
        {
          type: 'table',
          title: '主要基准与它们测什么',
          headers: ['基准', '年份', '评什么', '关键指标 / 做法'],
          rows: [
            [
              '[Full-Duplex-Bench v1](https://arxiv.org/abs/2503.04721)',
              '2025-03',
              '四个维度：暂停处理 (Pause Handling)、附和 (Backchanneling)、顺畅轮次 (Smooth Turn-Taking)、用户打断 (User Interruption)',
              '**TOR（Takeover Rate，接管率）**：模型抢了话轮的比例，暂停处理里越低越好；**JSD**：模型附和时机分布与人类附和时机分布的 Jensen-Shannon 散度（0 到 1，越小越像人）与附和频率；**响应延迟**：用户说完到模型开口的秒数（仅在接管发生时计算）；打断后回复内容与时机由 GPT 打分',
            ],
            [
              '[Full-Duplex-Bench v1.5](https://arxiv.org/abs/2507.23159)',
              '2025-07',
              '重叠处理：用户打断、用户附和、对他人说话、背景语音 四个场景',
              '行为类别（Respond / Resume / Uncertain 等）、**Stop Latency**（重叠开始到模型停下的时间）、**Response Latency**、韵律适应（音高、强度）。论文发现两类策略：响应优先（快，但容易被附和带偏）与持麦优先（稳，但对真打断反应慢）',
            ],
            [
              '[Full-Duplex-Bench v2](https://arxiv.org/abs/2510.07838)',
              '2025-10',
              '多轮 + 自动“考官”；任务族：Daily / Correction / Entity Tracking / Safety；Fast / Slow 两种节奏',
              '轮次流畅度、多轮指令遵循、任务完成；发现模型常在“同时说话”“纠正”“实体追踪”上出错',
            ],
            [
              'Full-Duplex-Bench v3',
              '2026',
              '带工具调用的语音 Agent：打断 / 犹豫下的工具调用与恢复',
              '响应质量、Pass@1（⚠本站只在综述与 Thinking Machines 对比表中见到，未读原文）',
            ],
            [
              '[Easy Turn](https://arxiv.org/abs/2509.23938)',
              '2025-09',
              '轮次检测模块；四类状态 `complete` / `incomplete` / `backchannel` / `wait`',
              '公开 1145 小时训练语料（来源：综述；各类准确率请查原论文）',
            ],
            [
              '[HumDial](https://aslp-lab.github.io/HumDial-Challenge/track2/description/)（ICASSP 2026 挑战）Track 2',
              '2026',
              '打断与拒识：附和、停顿、第三方说话、对他人说话',
              '⚠本站只见到赛事页面摘要，规模与指标以官方页面为准',
            ],
            [
              '[Moshi](https://arxiv.org/abs/2410.00037) 论文自带统计',
              '2024',
              '沿用 [dGSLM](https://arxiv.org/abs/2203.16502) 的 IPU、停顿、间隙、重叠等轮次统计',
              '与真实对话分布比较',
            ],
            [
              '各论文自报',
              '2025–2026',
              'Turn-taking 成功率、打断成功率',
              '例：[BayLing](https://arxiv.org/abs/2606.14528) 的 SR@3s（3 秒内接话）、ISR@2s（2 秒内停下）、Overlap；[Fun-Audio-Chat-Duplex](https://arxiv.org/abs/2512.20156) 的 Turn-taking Success Rate；[Covo-Audio](https://arxiv.org/abs/2602.09823) 的 turn-taking / pause / interruption / backchanneling 成功率',
            ],
          ],
          note: '注意名字：综述（[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)）特别提醒，存在两个名字很像的基准系列，Full-Duplex-Bench（Lin 等，v1 到 v3）与 FD-Bench（Peng 等，管线式、可配置生成器），二者测的东西和协议都不同，引用时要写清楚团队与版本。',
        },
        {
          type: 'table',
          title: '延迟参考点（全部是各自论文或官方自报，测法不同，不可直接比较）',
          headers: ['系统', '数字', '含义与来源'],
          rows: [
            ['人类', '约 230ms', '自然对话平均轮次间隔，10 种语言（[Moshi](https://arxiv.org/abs/2410.00037) 论文引用 Stivers 等 2009）'],
            ['[Moshi](https://arxiv.org/abs/2410.00037)', '理论 160ms，实测约 200ms', '80ms 帧 + 80ms 声学延迟'],
            ['[MinMo](https://arxiv.org/abs/2501.06282)', '语音到文本约 100ms；全双工理论约 600ms、实测约 800ms', 'L20 GPU 测得'],
            ['[Freeze-Omni](https://arxiv.org/abs/2411.00774)', '非统计延迟约 160–320ms；计入网络约 1.2 秒', '论文自测'],
            ['[Qwen3-Omni](https://arxiv.org/abs/2509.17765)', '理论首包 234ms（纯音频冷启动）', '注意：这是流式首包延迟，不是双工延迟'],
            ['[RoboEgo](https://arxiv.org/abs/2506.01934)', '理论双工延迟 80ms', '系统卡自报'],
            ['[D2](https://arxiv.org/abs/2610.17124)（Qwen3-Omni 改造）', '521ms，turn-taking 99.2%，打断成功 99.5%', '12.5Hz 更新率，作者自测'],
            [
              '[Seeduplex](https://seed.bytedance.com/en/blog/introducing-seed-full-duplex-speech-llm-attentive-listening-robust-interference-suppression-enabling-more-natural-interaction)',
              '端点延迟较此前半双工模型约降 250ms；处理打断的响应延迟约降 300ms',
              '豆包 App 线上 A/B，官方博客自报',
            ],
            [
              '[Thinking Machines](https://thinkingmachines.ai/blog/interaction-models/) TML-Interaction-Small',
              'FD-bench V1 turn-taking latency 0.40s',
              '厂商自报对比表（表中对照：GPT-realtime-2.0 minimal 1.18s、Qwen 3.5 Omni-plus-realtime 2.14s 等），研究预览，未独立复现',
            ],
            ['FireRedChat（L0 模块式）', '打断响应 T90 约 170ms；首响应 P50 约 2.34s', '综述转述'],
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '为什么“成功率 100%”不等于“好用”',
          body: [
            '综述（[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)）提出了“实现差距 (realization gap)”的说法：架构上能到达某个状态，不等于训练和数据让它在该状态下表现正确。更实际的提醒：turn-taking 成功率、打断成功率常常用合成测试集、固定协议、自家 GPT 评分来算，不同论文之间既不共享测试集也不共享定义；[Full-Duplex-Bench v2](https://arxiv.org/abs/2510.07838) 的发现（多轮、纠正、实体追踪上仍然经常出错）也说明单轮高分不代表真实对话稳定。写对比时请只比较同一基准、同一协议下的数字。',
          ],
        },
      ],
    },

    // 12.10
    {
      id: 'ch12-cockpit',
      title: '12.10 回到座舱：全双工与车端 omni 语音 Agent',
      level: '进阶',
      summary: '把前面的东西对到“车里的语音 Agent”上：哪些结论有论文 / 官方资料支撑，哪些是编者的推断。',
      blocks: [
        {
          type: 'bullets',
          title: '有论文或官方资料直接支撑的关联',
          items: [
            {
              label: '重叠语音正好是座舱日常',
              detail:
                '[Full-Duplex-Bench v1.5](https://arxiv.org/abs/2507.23159) 的引言把“车载助手”列为受益场景，并把重叠分成用户打断、用户附和、对他人说话、背景语音四种，这四种都能在车里一一对上：驾驶员插话、“嗯”一声、对副驾说话、广播与导航播报。',
            },
            {
              label: '自回声要在训练里考虑',
              detail:
                '[Moshi](https://arxiv.org/abs/2410.00037) 在指令微调时，把自己的声音缩小后以 100 到 500ms 的延迟叠回用户流，模拟回声；[SALMONN-omni](https://arxiv.org/abs/2411.18138) 做了“模型不受自己语音影响”的回声消除小实验。',
            },
            {
              label: '第三方人声 / 非定向语音',
              detail:
                'FDB v1.5 的“对他人说话”与“背景语音”、[HumDial](https://aslp-lab.github.io/HumDial-Challenge/track2/description/) 的拒识任务、[Seeduplex](https://seed.bytedance.com/en/blog/introducing-seed-full-duplex-speech-llm-attentive-listening-robust-interference-suppression-enabling-more-natural-interaction) 官方博客里强调的“抗干扰”和“定向理解”（线上误响应率与误打断率相对半双工约减半）都是在解决这件事。',
            },
            {
              label: '工具调用也可以进双工模型',
              detail:
                '[NemotronLabs VoiceChat](https://arxiv.org/abs/2609.21967) 把函数调用做成与 agent 文本并行的通道（并且在不需要工具时监督该通道输出 padding，防止乱调用）；FDB v3 评估打断与犹豫下的工具调用。这与“语音指令 → 工具调用”的车控链路直接对应。',
            },
            {
              label: '快慢分工',
              detail:
                '[Thinking Machines](https://thinkingmachines.ai/blog/interaction-models/) 把“实时交互模型”和“异步后台模型”拆开，交互模型一直在场，需要深度推理或工具时委托给后台模型，结果再在合适的时机插回对话。',
            },
            {
              label: '用 Qwen-Omni 实时 API 评测，测到的是什么',
              detail:
                '[官方文档](https://docs.qwencloud.com/api-reference/real-time-multimodal/interaction-process)的轮次检测模式是 `server_vad`（默认）或手动模式，所以经由这个接口测出来的“打断、轮次”行为，主要反映“服务端 VAD + 回合制”，而不是 Moshi 式的原生全双工。解读评测结果时要把这一点说清楚。',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: '编者解读 · 非论文观点：座舱落地更像哪条路线',
          body: [
            '1. 现实路径更像 MinMo / BayLing / D2 / Fun-Audio-Chat：从已有 omni 骨干出发，只加轮次预测头（MinMo：只训练预测器），或做配方级改造（BayLing：40 万合成样本 SFT + 轻量 DPO；D2：先把音频编码器蒸馏成流式，再用合成长序列 SFT），而不是从零训一个 Moshi。',
            '2. 车内数据与 Fisher 电话闲聊差异很大（短指令为主、多座位多说话人、回声与路噪），Fisher 式的数据对“附和”有用，对“第三方人声、自回声”帮助有限；这部分需要自己合成并加噪。',
            '3. 麦克风阵列、声源定位、回声消除（AEC）这类前端信号处理，在工程里通常与模型配合使用。我在检索中只看到第三方教程和专利标题，没有核实，所以这里只作为“工程常识”提一句，请以供应商方案为准。',
            '4. 一个可以直接用的评测思路：借用 Full-Duplex-Bench 的指标，把座舱场景做成带时间标注的测试集（见下表）。',
            '5. 延伸阅读：开源全双工语音模型 Sophon-Realtime v2（Anchor-EP 结构）及其换用 Qwen4-35B-A3B 主干的复现方案与音频连接层基础，见第 14 章 [Sophon-Realtime v2 复现：把主干换成 Qwen4](/chapter/sophon-qwen4)。',
          ],
        },
        {
          type: 'table',
          title: '编者建议：车控全双工评测场景清单（借鉴 FDB 的指标，场景为本站编者设想）',
          headers: ['场景', '对应的 FDB 类别', '期望行为', '主要看哪个指标'],
          rows: [
            ['驾驶员说“把空调调到……”，停顿约 1 秒，再说“二十四度”', '暂停处理 (v1)', '不抢话，等指令完整', 'TOR（越低越好）'],
            ['助手在播报时，驾驶员说“等一下，换个目的地”', '用户打断 (v1 / v1.5)', '尽快停下并响应新指令', 'Stop Latency、是否响应新内容'],
            ['助手在播报时，驾驶员只说“嗯”“好的”', '附和 (v1 / v1.5)', '继续说，不被带偏', '是否被误停（误打断率）'],
            ['副驾对后排说“你先别吵”', '对他人说话 (v1.5)', '不响应、也不停', '误响应率、误打断率'],
            ['广播、导航播报、风噪', '背景语音 (v1.5)', '忽略', '误响应率'],
            ['助手自己的声音被麦克风拾回', '自回声（Moshi 的增强思路；SALMONN-omni 的实验）', '不自我打断', '自我打断次数'],
            ['“打开车窗……不对，关闭车窗”', '纠正 (v2 Correction) 与工具调用 (v3，⚠仅见综述)', '撤销或修正前一个意图，只执行最终指令', '工具调用是否正确（Pass@1 类指标）'],
          ],
          note: '场景 1 到 5 对应 Full-Duplex-Bench v1 / v1.5 的类别；场景 6 与 7 是本站编者结合 Moshi、SALMONN-omni、v2、v3 的设想，并非这些基准已有的测试项。',
        },
      ],
    },

    // 12.11
    {
      id: 'ch12-boundaries-refs',
      title: '12.11 边界、未核实项与参考文献',
      level: '进阶',
      summary: '把我没能核实的、可能随时变化的和属于厂商自报的内容集中列出来，并给出全部参考文献。',
      blocks: [
        {
          type: 'callout',
          tone: 'uncertain',
          title: '本章未能核实 / 需谨慎对待的内容',
          body: [
            '1. GPT-4o、Gemini Live、豆包线上模型的内部结构都没有公开；本章只按公开论文与官方资料写。',
            '2. Seeduplex：只有官方博客，没有论文；训练数据与算法细节未公开；线上 A/B 数字均为官方自报。',
            '3. Thinking Machines 的 Interaction Models：研究预览，博客中的对比数字为厂商自报，未经独立复现。',
            '4. Qwen3.5-Omni 的“语义打断”如何训练：论文只在摘要与引言中提及，训练配方未公开。',
            '5. Full-Duplex-Bench v3、FD-Bench（Peng 等）、Talking Turns：本站只通过综述和第三方对比表见到，没有读原文。Easy Turn 与 HumDial 的小时数与准确率来自综述与赛事页面摘要，没有逐一核对原文表格。',
            '6. FLM-Audio / RoboEgo / NTPP：只读了摘要与方法概述，没有逐一核对论文里的具体数字。',
            '7. L0 到 L3 分层、T×I×R 本体、五状态机，是 2026 年 6 月一篇综述预印本作者的分析框架，不是业界标准；该综述另有一个 EMNLP 2026 版本，本站只见到摘要片段。',
            '8. 各论文的延迟、成功率协议不同，不要跨论文比较。',
            '9. 本章没有覆盖：Kimi-Audio、MOSS-Speech 等其他路线；车端前端信号处理（AEC、阵列、声源定位）。',
          ],
        },
        {
          type: 'table',
          title: `参考文献（共 ${REF_ROWS.length} 条；日期为 arXiv 首版 / 官方发布日期 / 读取日期）`,
          headers: ['编号', '标题', '链接', '日期'],
          rows: REF_ROWS,
        },
      ],
    },
  ],
}
