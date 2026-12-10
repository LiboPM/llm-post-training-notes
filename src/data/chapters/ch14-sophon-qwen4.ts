import type { Chapter } from './types'

export const ch14SophonQwen4: Chapter = {
  id: 'ch14',
  number: 14,
  slug: 'sophon-qwen4',
  title: 'Sophon-Realtime v2 复现：把主干换成 Qwen4',
  shortTitle: 'Sophon v2 换主干 Qwen4',
  englishTitle: 'Reproducing Sophon-Realtime v2 with a Qwen4-35B-A3B Backbone',
  subtitle:
    '零基础拆解语音从 16 kHz 波形到 Qwen4 嵌入的每一维变化，讲透双路 KL 蒸馏、SwiGLU 连接层与占位符替换，并给出把主干从 Qwen3.8-27B 换成 Qwen4-35B-A3B 的完整复现方案与风险边界。',
  estimatedMinutes: 50,
  tags: [
    'Sophon-Realtime v2',
    'DuplexJev',
    'Qwen4-35B-A3B',
    '音频连接层',
    'KL 蒸馏',
    'SwiGLU',
    'Fbank',
    '全双工语音',
  ],
  keyTakeaways: [
    'Sophon-Realtime v2（29B，Apache-2.0）用同一份 27B 权重同时扮演话轮判断、EP（后台推理）与 Anchor（逐句说话）三个角色，搭配 1.7B 语音合成模型 Sophon-TTS-Flash，实现“早开口、晚定论”的全双工对话。',
    '一段 10 秒 16 kHz 语音（160,000 采样点）依次经过 Fbank（约 1,000 × 128，补零对齐后 1,008 帧）、Qwen3-ASR 编码器（约 125–131 × 1024，代码未用 config 里的 output_dim=2048）、相邻 2 帧拼接（62/63 × 2048）与 SwiGLU 投影器（Qwen4 约 50.3M 参数），最终变成与文本同维的音频向量序列。',
    '连接层对齐采用“同权重冻结老师 / 学生双路 KL 蒸馏”：老师读文字、学生听语音，梯度只更新连接层，可让听音频答题逼近读文字上限（DuplexJev 论文 qa100：90% vs 91%）；语气与性别等副语言信息则靠后续单 token 选项交叉熵补齐。',
    '把主干从稠密 Qwen3.8-27B（hidden 5120）替换为 MoE 架构 Qwen4-35B-A3B（hidden 2048、激活 3B）时，编码器、TTS 与 Gateway 均可不动，重点在于重训 2048 维连接层、处理第 2 层 n-gram 查表在占位符位置的掩码、LoRA 覆盖 QSA 稀疏索引器与 vLLM 插件迁移。',
  ],
  sections: [
    // =========================================================================
    // 14.1 背景与架构
    // =========================================================================
    {
      id: 'ch14-background-arch',
      title: '14.1 背景与架构：Sophon-Realtime v2 凭什么“边想边说”？',
      level: '入门',
      summary:
        '用电视直播间寓言看懂“同一份权重演三角色”的 Anchor-EP 结构，并逐项对照原版主干 Qwen3.8-27B 与目标主干 Qwen4-35B-A3B 的硬核差异。',
      blocks: [
        {
          type: 'fable',
          title: '新闻直播间里的主播、耳麦导播与场控',
          subtitle: '为什么 Sophon-Realtime v2 不用“Thinker-Talker”，而叫“Anchor-EP”？',
          story: [
            '电视直播最怕两件事：冷场，以及信口胡说。如果主持人（模型）接到观众一个复杂的算术或逻辑提问，站在镜头前憋 6 秒算完再张嘴，观众早就换台了；可要是 0.5 秒就脱口而出蒙一个答案，多半会答错，后面还得尴尬改口。',
            '直播间的经典解法是“分工合作”：镜头前的**主播（Anchor）**立刻开口接住话茬，先复述问题、聊解题思路，保证没有冷场；耳机里的**执行制片人（EP，Executive Producer）**则在观众话音刚停顿的那一刻就抢跑后台推演，算完立刻把结论报进主播耳麦；旁边还有一位**场控（Turn Judge）**盯着观众，判断对方是真说完了、只是喘口气停顿，还是礼貌“嗯嗯”附和。',
            'Sophon-Realtime v2 最巧的地方在于：主播、耳麦导播、场控这三个人，其实都是**同一份 27B 大模型权重**，只是给它换了不同的系统提示词（Prompt）并发请求，再把主播逐字吐出的纯文本实时交给独立播音员（1.7B 语音合成模型）读出声音。这样一整套系统只需要一张 80 GB 显卡就能装下。',
          ],
          takeaway:
            '映射到工程本质：DuplexJev-27B 接收原始音频特征，以共享权重并发承担“话轮判断 + EP 后台推理 + Anchor 逐句回复”三项文本任务；论文明确说明它不是 Qwen-Omni 那种文本模型配语音 token 生成器的 Thinker-Talker 结构，而是“纯文本双脑 + 独立流式 TTS”的三组件协同。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '新名词小卡片（本节用到）',
          body: [
            '• **Sophon-Realtime v2**：Adventists AI 于 2026 年 12 月 8 日开源的全双工语音对话系统（Apache-2.0 协议），总参数约 29B，由负责“听和想”的 `DuplexJev-27B` 与负责“说”的 `Sophon-TTS-Flash`（1.7B）组成。详见 [Hugging Face 模型卡](https://huggingface.co/adventists-ai/Sophon-Realtime-v2-29B) 与技术报告 [arXiv:2612.12517](https://arxiv.org/abs/2612.12517)。',
            '• **“Jev” 名字来源**：取自 [TypeSafe AI](https://typesafe.ai/) 的 System-One 类型化决策模型 **Jev**（不是英文缩写！详见本站 [第 10 章 System One 判断模型](/chapter/jev-system-one)）。核心做法是把判断问题写成带字母选项（A/B/C/D）的选择题，只读下一个 token 位置上各选项字母的概率分布，不做自回归生成。',
            '• **EP（Executive Producer，执行制片人）与 Anchor（主播）**：EP 在用户停顿时抢跑进行后台私密推理，Anchor 按语音播报节拍逐句说话，且遵循“早开口、晚定论（Speak Early, Commit Late）”规则，在 EP 算出结论前不提前吐出数字或判断词。',
            '• **Gated DeltaNet 与 QSA（Qwen Sparse Attention）**：前者是线性复杂度注意力层（不随上下文长度平方增长），后者是 Qwen4 引入的稀疏全注意力层（自带 MQA 结构的稀疏索引器 Indexer，每步只挑关键块做精细计算）。',
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '从数据流来看，Sophon-Realtime v2 的音频通路极其干净：用户的 16 kHz 语音直接送入冻结的 **Qwen3-ASR 编码器**，经过一个 **MLP 连接层（相邻 2 帧拼接 + SwiGLU）** 映射成和语言模型词嵌入完全同维的向量，直接塞进 LLM 的输入序列；LLM 全程只输出文本，再由网关（Gateway）按字符级流式喂给 **Sophon-TTS-Flash（基于 Qwen3-TTS 1.7B）** 合成 24 kHz 语音。整条链路没有传统级联方案里那步耗时的 ASR 文本转写，因此模型能直接“听出”语气、重音、笑声与停顿。',
            '根据技术报告 [arXiv:2612.12517](https://arxiv.org/abs/2612.12517) 与模型卡公布的数据，这套 29B 开源系统在 **Big Bench Audio** 口语实测达到 **97.1%**（0.2s 对照配置达 97.6%），在 **Full-Duplex-Bench v1.0** 均分 **98.2%**（用户仅说“嗯”时误抢话率 0%，被打断时 100% 停止；关于全双工基准协议可回顾本站 [第 12 章 12.9 节](/chapter/full-duplex#ch12-benchmarks)），在 11 个公开副语言数据集均分 **51.5**。',
            '既然原版已经很强，为什么我们还想把主干从 **Qwen3.8-27B** 换成 **Qwen4-35B-A3B**？答案在于**推理效率与上下文成本**：原版 Qwen3.8-27B 是 64 层、hidden 5120 的稠密（Dense）模型，每生成一个 token 都要激活全部 27B 参数；而 Qwen4-35B-A3B 是 MoE（混合专家）架构，总参数虽含 35B 主干 + 20B n-gram 查表 + 2B MTP，但**每个 token 仅激活约 3B 参数**，且原生支持 1M 上下文与内置 MTP 投机加速（详见本站 [第 13 章 13.5 节](/chapter/mtp#ch13-qwen4-case)）。对于 EP 和 Anchor 并发解码、延迟极度敏感的全双工语音场景，换用小激活 MoE 主干能显著拉高单卡并发与生成吞吐。',
          ],
        },
        {
          type: 'table',
          title: '主干架构硬核对照：原版 Qwen3.8-27B vs 目标 Qwen4-35B-A3B（全部核自 Hugging Face config.json）',
          headers: ['对比维度', '原版主干：Qwen3.8-27B（DuplexJev-27B）', '替换目标：Qwen4-35B-A3B'],
          rows: [
            [
              '模型结构与激活参数',
              '稠密 Dense，27B 全量激活（`qwen3_5_text`）',
              'MoE 稀疏架构，35B 主干每 token 仅激活约 **3B**（另含 20B n-gram + 2B MTP）',
            ],
            ['Transformer 总层数', '64 层', '40 层'],
            ['隐藏层维度 `hidden_size`', '**5120**（连接层需输出 5120 维）', '**2048**（连接层需改为输出 2048 维并重训）'],
            [
              '注意力层循环布局',
              '每 4 层为 `3 × Gated DeltaNet + 1 × Full Attention`（共 16 组）',
              '每 4 层为 `3 × Gated DeltaNet + 1 × QSA 稀疏注意力`（共 10 组）',
            ],
            [
              '全/稀疏注意力规格',
              '24 Q 头 / 4 KV 头，`head_dim = 256`',
              '16 Q 头 / 2 KV 头，`head_dim = 256`；QSA 索引器 MQA 4 Q / 1 KV，预算 2048 token',
            ],
            [
              'FFN / MoE 专家配置',
              '稠密 SwiGLU FFN（`intermediate_size = 17408`）',
              '**256 专家**，每 token 激活 **8 路由 + 1 共享**（单专家中间维 512，`router_aux_loss_coef = 0.001`）',
            ],
            [
              'n-gram 查表层',
              '无',
              '第 2 层（`ple_layer_ids: [2]`）内置约 **20B 参数** bigram/trigram 查表（基表 1,000 万）',
            ],
            ['原生上下文长度', '262,144（256K）', '**1,048,576（1M）**'],
            [
              '词表与音频占位 Token',
              '词表 248,320；`audio_token_index = 248077`（`<|audio|>`）',
              '词表 248,320；内置 `248076` 为 `<|audio_pad|>`（需与 Processor 对齐）',
            ],
          ],
          note: '数据核自 adventists-ai/Sophon-Realtime-v2-29B/thinker/config.json 与 Qwen/Qwen4-35B-A3B/config.json（2026-12-10）。',
        },
      ],
    },

    // =========================================================================
    // 14.2 零基础拆解：音频维度全链路与 SwiGLU
    // =========================================================================
    {
      id: 'ch14-audio-basics',
      title: '14.2 零基础拆解：一段 10 秒语音是怎么变成 62/63 个向量的？',
      level: '入门',
      summary:
        '把最容易看晕的 6 个音频基础概念（16 kHz、Fbank、125–131×1024、62/63 帧拼 2048 维、SwiGLU 阀门结构、全链路维度流）拆成六级台阶，配交互图一步步讲透。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '很多做纯文本后训练的工程师，第一次看语音多模态配置时都会卡在一连串神秘数字上：为什么采样率是 `16000`？`fbank` 怎么把一维波形变成了二维矩阵？编码器输出为什么是 `125–131 × 1024`（而不是 config 里写的 `output_dim = 2048`）？又为什么要拼成 `62/63` 个 `2048` 维向量再塞进一个 `SwiGLU` 投影器？',
            '别急，我们把一段 **10 秒钟的录音** 当作快递包裹，沿着流水线一共走 **6 级台阶**，每一级只引入一个新想法，用最直白的日常类比把每个数字的来龙去脉算清楚。',
          ],
        },
        {
          type: 'step',
          id: 'ch14-step-16khz',
          index: 1,
          title: '16 kHz 采样率：每秒给声波拍 16,000 张“气压快照”',
          lead: '计算机存不了连续波浪，只能按固定时间间隔把空气震动的高度记成一串数字。',
        },
        {
          type: 'prose',
          paragraphs: [
            '声音在物理上是空气气压随时间连续起伏的波浪。麦克风做的事情，就像一台超高速照相机：每隔极短的时间就量一次当前气压的高低，记下一个小数（比如 `+0.12`、`-0.05`）。**采样率 16 kHz** 的意思就是：**每秒钟拍 16,000 张快照**。',
            '所以一段 **10 秒钟** 的单声道音频，在电脑内存里就是一条长度为 $10 \\times 16{,}000 = 160{,}000$ 的**一维数字列表**（波形 Waveform）。',
            '为什么语音识别行业几乎统一选 16 kHz，而不是音乐常用的 44.1 kHz？根据信号处理里的**奈奎斯特定理（Nyquist Theorem）**：想要无失真地记录某个频率的震动，采样频率至少得是它的 2 倍（好比拍转动的风扇叶片，每转一圈至少要拍两张照片，才能分清它往哪边转）。因此 16 kHz 能完美还原 **8 kHz 以下** 的所有频率，而人类说话的基频与辅音清晰度（绝大部分集中在 80 Hz 到 7 kHz）刚好全部落在这个区间里，既听得清字眼与语气，又比音乐采样率省了一大半数据量。',
          ],
        },
        {
          type: 'step',
          id: 'ch14-step-fbank',
          index: 2,
          title: 'Fbank 声谱图：把一条波浪线翻译成“时间 × 频率”乐谱',
          lead: '直接把 160,000 个原始气压点喂给神经网络太长太杂，先转换成更像人耳听觉的二维“声谱图”。',
        },
        {
          type: 'prose',
          paragraphs: [
            '人耳听声音并不是数“这一毫秒气压是多少”，而是分辨“此刻有哪些高音、中音、低音在响”。**Fbank（Filter Bank，对数梅尔滤波器组特征）** 就是把一维波浪翻译成类似钢琴卷帘乐谱的四步标准流水线：',
          ],
        },
        {
          type: 'bullets',
          title: 'Fbank 四步流水线（以 10 秒 16 kHz 音频为例）',
          items: [
            {
              label: '1. 分帧（Framing）',
              detail:
                '用一个宽 **25 毫秒**（`n_fft = 400` 个点）的小窗口去框住波形，每次向右滑动 **10 毫秒**（`hop_length = 160` 个点）。因为每秒滑动 100 次，所以每秒切出 **100 帧**，10 秒音频大约切出 **1,000 帧**。窗口之间重叠 15 毫秒，避免刚好把一个音节切碎。',
            },
            {
              label: '2. FFT（快速傅里叶变换）',
              detail:
                '把每一帧 25 毫秒的杂乱波浪，分解成不同频率正弦波的叠加，算出每个频率上有多大的能量（频谱）。',
            },
            {
              label: '3. Mel 滤波器组（人耳刻度压缩）',
              detail:
                '人耳对低频（比如 200 Hz 和 400 Hz）非常敏感，对高频（比如 6000 Hz 和 6200 Hz）却分不太细。Mel 滤波器组像一组“低频密、高频疏”的筛子，把几百个线性频点加权压缩成 **$N$ 个能量值**。',
            },
            {
              label: '4. 取对数（Log）',
              detail:
                '人耳对响度的感知接近对数关系（声音功率翻倍，听起来只响了一点点）。取完对数后，10 秒音频就变成了一张 **$1{,}000 \\times N$** 的二维矩阵，横轴是时间、纵轴是频率、格子里是能量深浅，俗称**声谱图（Spectrogram）**。',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '核实结论：N 到底是 80 维还是 128 维？',
          body: [
            '工业界传统 Whisper v1/v2 等模型常用 **80 维**，新一代语音编码器多升级为 **128 维**，实际取值务必以模型仓库的 `preprocessor_config.json` 为准。',
            '本站已直接核实 Hugging Face 配置文件：**Sophon-Realtime v2**（`thinker/preprocessor_config.json`）、**Qwen3-ASR**（`Qwen/Qwen3-ASR-0.6B/preprocessor_config.json`）以及 **Whisper-large-v3**（`openai/whisper-large-v3/preprocessor_config.json`）三者的 `feature_size` 全部明确为 **128 维**，`sampling_rate = 16000`，`n_fft = 400`（25 ms），`hop_length = 160`（10 ms）。',
          ],
        },
        {
          type: 'step',
          id: 'ch14-step-encoder',
          index: 3,
          title: '编码器输出约 125–131 帧 × 1024 维：卷积下采样 + 语义提纯',
          lead: '每秒 100 帧对大模型还是太密了，语音编码器负责既压缩时间长度，又把声学纹理提炼成 1024 维特征。',
        },
        {
          type: 'prose',
          paragraphs: [
            '声谱图 `[1000, 128]`（开启处理器补零对齐时为 `[1008, 128]`）进入冻结的 **Qwen3-ASR 编码器**（`qwen3_asr_encoder_portable`）后，经历两道大工序：',
            '第一道是**前端 3 层卷积下采样**（`conv2d1`、`conv2d2`、`conv2d3` 步长均为 2、`padding = 1`、通道 `480`，再经 `conv_out` `[1024, 7680]` 映射到 1024 维）：按理想 8 倍整除估算，1,000 帧缩成 **125 帧**（每帧 80 ms）；但实读源码 `djv/duplexjev_vllm/modeling_qwen3_asr_encoder.py` 可知，编码器把梅尔帧按每 **100 帧（1 秒）** 分块过 3 层卷积，每 100 帧实际吐出 **13 帧**（`100 → 50 → 25 → 13`），因此 10 秒 1,000 帧实际输出 **130 帧**，补零到 1,008 帧时输出 **131 帧**。',
            '第二道是 **24 层 Transformer 编码器**（`d_model = 1024`、`encoder_attention_heads = 16`、`encoder_ffn_dim = 4096`），最后经过 `ln_post`（`LayerNorm(1024)`）**直接返回 1024 维特征**。实读代码与 safetensors 分片 1 文件头确认：`qwen3_asr_encoder_portable` **并未使用** `config.json` 里的 `output_dim = 2048`，权重中也不存在 `proj1` / `proj2`！于是 10 秒音频在这一步输出的是 **`[125–131, 1024]`**。',
          ],
        },
        {
          type: 'table',
          title: '音频编码器核心参数表（核自 thinker/config.json、源码与 shard 1 safetensors 头）',
          headers: ['配置字段', '核实值', '含义与代码实测说明'],
          rows: [
            ['`num_mel_bins`', '**128**', '输入 Fbank 梅尔频带数，与 `preprocessor_config.json` 一致'],
            ['`downsample_hidden_size`', '**480**', '前端 3 层卷积（stride=2, padding=1）的隐藏通道数；`conv_out.weight` 形状 `[1024, 7680]`'],
            ['`d_model`', '**1024**', 'Transformer 编码器隐藏层维度，也是 `ln_post` 后**实际输出维度**'],
            ['`encoder_layers`', '**24**', 'Transformer 编码器层数（`layers.0` 至 `layers.23`）'],
            ['`encoder_attention_heads`', '**16**', '多头自注意力头数（`num_key_value_heads = 16`）'],
            ['`encoder_ffn_dim`', '**4096**', '编码器前馈网络（FFN）中间层维度（激活函数 `gelu`）'],
            ['`output_dim`', '**2048（未使用）**', '`config.json` 有此字段但 `qwen3_asr_encoder_portable` 代码未使用，权重无 `proj1`/`proj2`，实际输出 1024 维'],
          ],
          note: '来源：adventists-ai/Sophon-Realtime-v2-29B/thinker/config.json、djv/duplexjev_vllm/modeling_qwen3_asr_encoder.py 与 model-00001-of-00014.safetensors 头部元数据。',
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '核实细节提示：Qwen3-ASR 0.6B 还是 1.7B 编码器？',
          body: [
            '核对仓库文件与权重头发现：`adventists-ai/DuplexJev-27B` 模型卡 License 栏文字写的是 `Qwen3-ASR-0.6B`，但 `Sophon-Realtime-v2-29B/thinker/config.json` 与分片 1 实际权重均为 **`24 层 / d_model 1024 / FFN 4096`**（对应 `Qwen/Qwen3-ASR-1.7B` 的 24 层编码器，去掉了末端的 `proj1/proj2` 投影层，直接在 `ln_post` 后输出 1024 维；而 `0.6B` 为 18 层 / 896 维）。复现时务必以 `thinker/` 实测权重结构为准。',
          ],
        },
        {
          type: 'step',
          id: 'ch14-step-stack',
          index: 4,
          title: '62/63 个 token × 2048 维：相邻 2 帧拼接与实际补零截取逻辑',
          lead: '为什么还要把相邻两帧粘在一起？缩短序列长度，同时把 1024 × 2 拼成 2048 维。',
        },
        {
          type: 'prose',
          paragraphs: [
            '为了把喂给 LLM 的序列长度再压一半，Sophon v2 沿用了 Ultravox 的拼帧做法（`stack_factor = 2`）：把**相邻 2 帧首尾拼成 1 帧**。因为编码器实际输出是 **1024 维**，两帧拼接后宽度恰好变为 $1024 \\times 2 = \\mathbf{2048}$ 维（已由分片 14 `multi_modal_projector.ln_pre.weight [2048]` 与 `linear_1.weight [16384, 2048]` 实测确认）。',
            '至于 10 秒音频最终变成多少个音频 token，需要把**理想整除值**和**代码实际补零/截取逻辑**（核自 `djv/duplexjev_vllm/processing.py`）区分清楚：',
            '• **理想值（125 帧 → 62/63 token）**：按 8 倍整除得 125 帧，每秒 6.25 token（每帧 160 ms）；按 Ultravox `StackAudioFrames` 源码对奇数帧末尾补零得 $\\lceil 125 / 2 \\rceil = \\mathbf{63}$ 帧，若截断尾帧则得 $\\lfloor 125 / 2 \\rfloor = \\mathbf{62}$ 帧。',
            '• **处理器补零 + 默认截取前 63 个 token（`align = true, audio_full_length = false`）**：`DuplexJevProcessor._align` 先把 160,000 点波形右补零到步长 $160 \\times 8 \\times 2 = 2560$ 的整数倍（161,280 点），产出 **1,008 帧** mel；编码器按每 100 帧出 13 帧实测输出 **131 帧**（拼帧后 66 帧），但默认占位符数按 $\\lceil 1008 / 16 \\rceil = \\mathbf{63}$ 计算，因此实际只取**前 63 个 token**（末尾裁掉约 4%）。',
            '• **全长模式补充（`Sophon v2` 配置 `audio_full_length: true`）**：`processing.py` 注释明确指出，为了避免上述 4% 尾段裁切，`Sophon-Realtime-v2-29B/thinker/config.json` 开启了 `"audio_full_length": true`（且架构名含 `"Hybrid"` 使 `align` 默认 `false`），按编码器真实帧数计算 `ceil(130 / 2) = 65` 个 token（若强制 `DJ_ALIGN=1` 则 `ceil(131 / 2) = 66`）。',
          ],
        },
        {
          type: 'step',
          id: 'ch14-step-swiglu',
          index: 5,
          title: 'SwiGLU 投影器：单 Linear 升维 16384 再切两半（50.3M / 75.5M 参数）',
          lead: '拼帧后是 2048 维，通过无 bias 的 SwiGLU 投影器映射到 LLM 词嵌入空间（Qwen4 为 2048 维，Qwen3.8 为 5120 维）。',
        },
        {
          type: 'prose',
          paragraphs: [
            '实读分片 14（`model-00014-of-00014.safetensors`）文件头与 Ultravox 投影器代码，Sophon v2 的投影器**只有 4 个无 bias 张量**，完整前向链路为：`RMSNorm(2048)`（`ln_pre`）→ **单个 `Linear(2048 → 16384)`**（`linear_1`）→ 沿最后一维 `chunk(2)` **切两半**得到前半水流 $a \\in \\mathbb{R}^{8192}$ 与后半阀门 $g \\in \\mathbb{R}^{8192}$ → 计算 $a \\odot \\mathrm{SiLU}(g)$ 得 `8192` 维 → `RMSNorm(8192)`（`ln_mid`）→ `Linear(8192 → H)`（`linear_2`）。',
            '把“一次 Linear 输出 16384 再切两半”拆开看，在数学上**严格等价于**两个独立的 `2048 → 8192` 线性层（$W_u$ 负责水流、$W_g$ 负责阀门）；它与 LLaMA / Qwen 标准 FFN 的工程差别在于：把两次矩阵乘合并成了一次大 GEMM，并在门控相乘后多加了一层 `ln_mid` RMSNorm 稳住跨模态数值尺度。',
          ],
        },
        {
          type: 'math',
          title: 'Sophon / Ultravox SwiGLU 投影器精确前向公式与 SiLU 定义',
          formula:
            '\\begin{aligned} [a, g] &= \\mathrm{chunk}_2\\!\\left(W_1 \\, \\mathrm{RMSNorm}_{\\mathrm{pre}}(x)\\right), \\quad a, g \\in \\mathbb{R}^{8192} \\\\ y &= W_2 \\, \\mathrm{RMSNorm}_{\\mathrm{mid}}\\!\\left(a \\odot \\mathrm{SiLU}(g)\\right), \\quad \\mathrm{SiLU}(g) = \\frac{g}{1 + e^{-g}} \\end{aligned}',
          explanation:
            '其中 $x \\in \\mathbb{R}^{2048}$，$W_1 \\in \\mathbb{R}^{16384 \\times 2048}$，$W_2 \\in \\mathbb{R}^{H \\times 8192}$（均无 bias）。SiLU 在负半轴平滑下凹（最小值约在 $g \\approx -1.28$）且处处可微，避免了 ReLU 负半轴梯度归零的问题。',
        },
        {
          type: 'interactive',
          id: 'sophon-swiglu',
          title: '交互图解：SwiGLU 投影器实测结构、SiLU vs ReLU 曲线与参数量复算',
          description:
            '点击步骤查看单层 `linear_1` 切两半的门控数据流，拖动探针对比 SiLU 与 ReLU 曲线，并核对含 RMSNorm 的精确参数量。',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '投影器精确参数量复算（核自 shard 14 safetensors 权重头，含 Norm）',
          body: [
            '由分片 14 实测形状：`ln_pre` `[2048]`、`linear_1` `[16384, 2048]`、`ln_mid` `[8192]`、`linear_2` `[H, 8192]`（全部无 bias），两个 RMSNorm 合计 $2{,}048 + 8{,}192 = 10{,}240$ 参数：',
            '• **原版 Sophon v2（Qwen3.8-27B，$H = 5120$）**：$2048 \\times 16384 + 8192 \\times 5120 + 10{,}240 = 33{,}554{,}432 + 41{,}943{,}040 + 10{,}240 = \\mathbf{75{,}507{,}712}$（约 **75.5M**）。',
            '• **换主干 Qwen4-35B-A3B（$H = 2048$）**：$2048 \\times 16384 + 8192 \\times 2048 + 10{,}240 = 33{,}554{,}432 + 16{,}777{,}216 + 10{,}240 = \\mathbf{50{,}341{,}888}$（约 **50.3M**）。',
            '• **对照 DuplexJev v1 论文（`arXiv:2610.02638` §3）**：v1 采用更窄投影层，参数量约 **17.8M**。换 Qwen4 复现时可按数据规模在 17.8M 到 50.3M 之间权衡中间宽度。',
          ],
        },
        {
          type: 'step',
          id: 'ch14-step-pipeline',
          index: 6,
          title: '把 6 步串成一张动态全景图：拖动时长实时看形状',
          lead: 'wav 160,000 → fbank 约 1,000×128（补零 1,008）→ 编码器约 125–131×1024 → 拼帧 62/63×2048 → 投影器 ×2048（Qwen4）。',
        },
        {
          type: 'interactive',
          id: 'sophon-audio-pipeline',
          title: '交互实验：音频全链路维度计算器（1 秒到 30 秒实时推演）',
          description:
            '自由拖动音频时长、切换目标主干（Qwen4 2048 维 vs Qwen3.8 5120 维）、Mel 维数（128 vs 80）与奇数帧策略（补零 vs 截断），实时查看每一步张量维度。',
        },
      ],
    },

    // =========================================================================
    // 14.3 连接层训练：双路 KL 蒸馏与占位符替换
    // =========================================================================
    {
      id: 'ch14-connector-training',
      title: '14.3 连接层怎么训：双路 KL 蒸馏与占位符替换',
      level: '进阶',
      summary:
        '讲清为什么“冻结同一个 Qwen4 自己当老师教自己”能做到几乎不掉原有能力、为什么单靠蒸馏学不会语气和性别，以及音频向量如何像 Qwen-VL 塞图片一样注入 LLM。',
      blocks: [
        {
          type: 'fable',
          title: '同一位大师，一边看字幕、一边戴耳机教翻译学徒',
          subtitle: '同权重冻结老师 / 学生双路 KL 蒸馏的直觉',
          story: [
            '你想教一位只懂文字的博学大师（冻结的 Qwen4）直接听懂语音，但又绝对不想改坏他脑子里原本的百科、逻辑和代码知识。于是你请来一位专职同声传译学徒（SwiGLU MLP 连接层），专门把声音翻成大师脑子里的内部神经信号。',
            '怎么考这个学徒翻得准不准？最妙的办法是让**同一位大师分身同时做两份卷子**：老师分身直接看标准文字稿，写下自己对每个下一词的完整打分表（比如“391 占 58%、先算占 24%、等于占 10%”）；学生分身看不到文字，只听学徒翻译过来的音频信号，也写下一张打分表。',
            '训练时大师本人的脑子完全锁死不动，只拿两张打分表的差距（KL 散度）去敲打翻译学徒。只要学徒翻出来的音频信号能让大师产生和看文字一模一样的直觉分布，大师原本的智商就原封不动地迁移到了语音上！',
          ],
          takeaway:
            '映射到工程本质：老师与学生共享同一份冻结的 LLM 权重，老师吃金标转写文本、学生吃音频经连接层得到的嵌入，在回复序列 $y$ 的每个位置最小化前向 KL 散度，梯度只回传给连接层参数 $\\theta_{\\text{conn}}$。',
        },
        {
          type: 'math',
          title: '连接层 Token 级前向 KL 蒸馏目标（DuplexJev §2.1，温度 T = 2）',
          formula:
            '\\mathcal{L}_{\\mathrm{KD}}(\\theta_{\\mathrm{conn}}) = \\frac{1}{|y|} \\sum_{t=1}^{|y|} T^2 \\, D_{\\mathrm{KL}}\\!\\left( p_{\\text{老师}}^{(T)}\\!\\left(\\cdot \\mid x_{\\text{text}}, y_{<t}\\right) \\;\\middle\\|\\; p_{\\text{学生}}^{(T)}\\!\\left(\\cdot \\mid E_{\\theta_{\\mathrm{conn}}}(x_{\\text{audio}}), y_{<t}\\right) \\right)',
          explanation:
            '其中老师侧 $p_{\\text{老师}}$ 不计算梯度（`torch.no_grad()`），学生侧只有连接层 $\\theta_{\\mathrm{conn}}$ 参与反向传播。在**转写任务**中，$y$ 是人工标注的语音转写稿；在**续写任务**中，$y$ 是老师读完文字稿后自己生成的自然回复。',
        },
        {
          type: 'prose',
          paragraphs: [
            '**为什么一定要用 KL 散度，而不是直接用常规交叉熵（Cross-Entropy）？** 因为交叉熵是“独热（One-Hot）硬监督”：它只告诉连接层“这个位置必须给正确词 100% 概率，其他词全压成 0”。如果用硬监督去训连接层，为了强行匹配数据集里某个固定措辞，连接层会把音频向量扭曲到偏离 LLM 原生词嵌入流形的角落，导致泛化能力下降。',
            '而 KL 蒸馏教的是**老师整张软概率分布**：不仅告诉学生第一选择是什么，还把“第二、第三顺位候选词该占多少比重”的暗知识（Dark Knowledge）完整保留下来。在 DuplexJev 论文（[arXiv:2610.02638](https://arxiv.org/abs/2610.02638)，Table 2，qa100 中英双语百题测试集）中，仅用少量语音数据做完两轮蒸馏后，冻结 Qwen3-32B + 末层连接层听音频直接答题就拿到了 **90%**，而直接给它读金标文字转写稿的上限是 **91%**，几乎零损耗！',
            '**但蒸馏也有一个绕不开的死穴**：因为老师只看文字转写稿，**老师自己压根听不到声音**！对于“说话人是男是女”“这句话是不是带着愤怒或叹气”这类不在字面里的副语言问题，老师只能按文字先验蒙一个接近 50/50 的分布，学生越认真学老师就越“耳聋”。DuplexJev 论文 §4.3 用线性探针证实：编码器末层其实以 97.5% 的准确率保留了性别信息，但纯蒸馏 6k 步后模型性别准确率仍停在随机水平（53%）。解决办法非常简单直接：在后续阶段对副语言与话轮判断样本改用**单 token 选项字母的交叉熵（Answer-token CE）**，把性别与情绪准确率一口气拉到约 **90%**（MIX-KD：性别 89.9%，情绪 90.0%）。',
          ],
        },
        {
          type: 'interactive',
          id: 'sophon-distillation',
          title: '交互示意图：老师 / 学生双路 KL 蒸馏与副语言局限演示',
          description:
            '切换“转写任务 / 续写任务 / 局限演示（语气与性别）”，直观对比老师与学生的候选词概率分布，看懂梯度为何只停留在连接层。',
        },
        {
          type: 'prose',
          paragraphs: [
            '搞懂了连接层怎么训，再看一个同样关键的工程动作：**连接层吐出来的 `N × 2048` 音频向量，到底是怎么塞进文本序列喂给 LLM 的？**',
            '做法与 Qwen-VL 把图片 patch 塞进语言模型完全一致，分三步走：首先，Tokenizer / Processor 看到提示词里的 1 个 `<|audio|>`，就按当前音频的实际帧数 $N$（比如 10 秒对应 63 帧）把它原地展开成 $N$ 个重复的占位符 Token ID；接着，整条 `input_ids` 照常查一遍 `embed_tokens` 词嵌入表，得到形状为 `(L, 2048)` 的初始矩阵；最后，用一行布尔掩码赋值把这 $N$ 个占位行原地替换成连接层输出的音频向量，再以 `inputs_embeds` 参数直接送入 LLM 第 0 层。',
          ],
        },
        {
          type: 'interactive',
          id: 'sophon-placeholder-swap',
          title: '交互示意图：占位符展开、embed_tokens 替换与 Qwen4 n-gram 警示',
          description:
            '按步骤观察 `<|audio|>` 如何展开为 N 个占位符、被连接层输出替换，并在第 5 步看清 Qwen4 第 2 层 n-gram 查表层为何要特别留意。',
        },
        {
          type: 'code',
          title: '占位符替换与 inputs_embeds 注入核心逻辑（PyTorch 示意）',
          language: 'python',
          code: `# 1. 音频通路：波形 -> Fbank [B, 1000~1008, 128] -> 冻结编码器 [B, 125~131, 1024] -> 拼帧(2048)+SwiGLU [B, N, 2048]
with torch.no_grad():
    enc_out = audio_encoder(mel_features)              # [B, 125~131, 1024] (ln_post 后直接输出)
audio_embeds = connector(enc_out)                      # [B, N, 2048] (拼帧 1024*2=2048 -> 投影到 2048)

# 2. 文本先正常查词嵌入表，此时音频占位位置上是 N 个相同的占位向量
inputs_embeds = llm.get_input_embeddings()(input_ids)  # [B, L, 2048]

# 3. 找到所有音频占位槽位（Sophon v2 为 248077；Qwen4 原生词表 <|audio_pad|> 为 248076）
audio_mask = (input_ids == AUDIO_TOKEN_ID)             # [B, L], True 数量恰好等于 B * N
inputs_embeds = inputs_embeds.clone()
inputs_embeds[audio_mask] = audio_embeds.reshape(-1, audio_embeds.size(-1)).to(inputs_embeds.dtype)

# 4. 用 inputs_embeds 喂给 Qwen4（注意：若启用第 2 层 n-gram 查表，需排查 audio_mask 位置的查表行为）
outputs = llm(inputs_embeds=inputs_embeds, attention_mask=attention_mask)`,
          caption:
            '与 Qwen-VL 处理 `<|image_pad|>` 同源：LLM 内部注意力层不需要任何改动，统一在连续嵌入空间里联合建模文本与音频。',
        },
      ],
    },

    // =========================================================================
    // 14.4 换成 Qwen4 的完整复现方案
    // =========================================================================
    {
      id: 'ch14-qwen4-repro-plan',
      title: '14.4 换成 Qwen4-35B-A3B 的复现方案：改动清单与六步训练路线',
      level: '进阶',
      summary:
        '梳理把 Sophon-Realtime v2 主干替换为 Qwen4-35B-A3B 时的 6 项核心改动、保持不动的模块，以及从连接层对齐到评测验收的六步闭环。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '好消息是，Sophon-Realtime v2 的模块化程度很高：**Qwen3-ASR 音频编码器、Sophon-TTS-Flash 语音合成模块、以及实时调度网关 Gateway（负责话轮节拍、流式文本邮箱、Barge-in 打断取消）全都可以保持不动**。复现工作全部聚焦在“换脑子 + 重新接神经”这 6 处改动上。',
          ],
        },
        {
          type: 'table',
          title: '把主干从 Qwen3.8-27B 换成 Qwen4-35B-A3B 的 6 项核心改动',
          headers: ['序号', '改动模块', '具体要做什么', '为什么必须改'],
          rows: [
            [
              '1',
              'LLM 主干替换',
              '将 `thinker` 的 `text_config` 与权重替换为 `Qwen/Qwen4-35B-A3B`（40 层 MoE，激活 3B）',
              '降低全双工并发解码算力消耗，获得 1M 原生上下文与内置 MTP 能力',
            ],
            [
              '2',
              'SwiGLU 连接层重训',
              '把 `linear_2` 输出维度从 5120 改为 **2048**，随机初始化连接层并重新做 KL 蒸馏对齐',
              'Qwen4 的词嵌入空间维度与分布均不同于 Qwen3.8，原连接层权重无法复用',
            ],
            [
              '3',
              '第 2 层 n-gram 查表掩码',
              '排查 Qwen4 第 2 层（`ple_layer_ids: [2]`）约 20B 参数 n-gram 查表在音频占位符位置是否 mask',
              '音频槽位的 `input_ids` 全是重复占位 ID，若不屏蔽可能注入恒定伪 n-gram 噪声（需对照实验验证）',
            ],
            [
              '4',
              'LoRA 范围与 MoE 辅助损失',
              'LoRA 除常规注意力与专家投影外，需覆盖 **QSA 稀疏索引器（`indexer`）**；训练时保留 MoE 路由器辅助损失（`router_aux_loss_coef = 0.001`）',
              '防止音频 token 导致稀疏索引器选块失准或 MoE 256 路专家路由塌缩',
            ],
            [
              '5',
              'vLLM 插件移植',
              '把原仓库 `djv/`（`duplexjev-vllm`）音频多模态插件移植到支持 `qwen4_moe` 架构的 vLLM 版本',
              '原版插件绑在 `Qwen3_5ForCausalLM` 与旧版 vLLM 上，需适配 Qwen4 的模型注册与前缀缓存接口',
            ],
            [
              '6',
              '部署拓扑（TP2）',
              '采用双卡张量并行（TP2）部署 Qwen4-35B-A3B 权重（含 20B n-gram 表），TTS 独立或共卡分配显存',
              'Qwen4 全量参数约 57B（BF16 超单卡 80 GB 显存），TP2 可从容容纳权重与双脑并发 KV Cache',
            ],
          ],
          note: '编码器（Qwen3-ASR）、语音合成（Sophon-TTS-Flash）与实时网关（gateway.py）均保持不动。',
        },
        {
          type: 'prose',
          paragraphs: [
            '在动手开训前，有一点非常值得定心：**原版 Sophon-Realtime v2 本身也不是从零全量训练出来的！** 核对技术报告 [arXiv:2612.12517 §5](https://arxiv.org/abs/2612.12517) 可知，官方同样采用“冻结主干先训连接层 → 多阶段 LoRA 微调 + Replay 回放保护”的轻量路线。复现 Qwen4 版本时，可以严格按以下 6 步推进，每一步都有清晰的阶段验收门槛：',
          ],
        },
        {
          type: 'bullets',
          title: '六步复现训练与验收路线',
          items: [
            {
              label: '第 1 步：训连接层（Qwen4 全程冻结，KL 蒸馏）',
              detail:
                '只放开 SwiGLU MLP 连接层，用中英文转写 + 续写数据做同权重冻结老师 / 学生 KL 蒸馏。验收目标：听音频回答选择题（如 qa100）的准确率逼近纯文字输入上限。',
            },
            {
              label: '第 2 步：接推理链路，先跑通半双工 Demo',
              detail:
                '先不急着上全双工并发，把 `编码器 → 新连接层 → Qwen4 → TTS` 串通成“对讲机模式”（用静音检测 VAD 判断用户说完，再让模型回复）。这一步能最早暴露 tokenizer 占位符、音频采样率与 vLLM 插件的工程 bug。',
            },
            {
              label: '第 3 步：构造三类任务数据',
              detail:
                '① 话轮判断与副语言理解的四选一 / 二选一选择题（选项字母随机轮换消除位置偏置）；② Anchor 分句协同数据（按 35–51 tok/s 模拟 EP 推理流速，让老师只看“此刻已到达的局部推理”来写下一句）；③ 带标准答案的语音推理题（GSM8K / ARC / CommonsenseQA 朗读版等）供 EP 提速训练。',
            },
            {
              label: '第 4 步：LoRA 阶段（听力决策 + Anchor 分句协同）',
              detail:
                '话轮判断（说完 / 未说完 / 附和 / 犹豫）与副语言（情绪、重音、性别）用**选项字母的单 token 交叉熵**训练；Anchor 用分句老师 rollout 数据训（只在下一句 `next clause` 算 loss）。**务必混入系统自身在推理题上的分句轨迹作为 Replay**（原报告 §10 实测：只混普通自蒸馏回复无法保护协同能力，推理分数会掉 15 到 25 个点；1:1 混入系统分句轨迹即可守住）。',
            },
            {
              label: '第 5 步：训 EP（简化版 Group-Relative 短推理优化）',
              detail:
                '遵循报告 §5 配方：每道训练题让当前模型听音频采样 **8 条**推理轨迹，在 **400 token 预算内答对**的给正奖励且**越短得分越高**，取组内正优势轨迹做交叉熵更新（混入 Anchor 数据与 Replay）。用 Anchor + EP 协同后的综合得分挑 Checkpoint，通常 **2 轮即止**（原报告实测 2 轮把中位推理长度从 313 压到 214 token，第 3 轮继续压短反而损伤推理准确率）。',
            },
            {
              label: '第 6 步：三套基准全面评测',
              detail:
                '① **Big Bench Audio**（1,000 道口语逻辑题，实时播音 + Whisper 转写 + 严格 LLM 判分，看最终听到的口语准确率、首次作答准确率与改口率）；② **VoiceBench**（BBH / MMSU / OpenBookQA 等综合语音问答）；③ **Full-Duplex-Bench**（暂停误抢话率、附和误打断率、打断响应延迟，评测口径详见本站 [第 12 章 全双工评测](/chapter/full-duplex#ch12-benchmarks)）。',
            },
          ],
        },
      ],
    },

    // =========================================================================
    // 14.5 深入工程边界与核实清单
    // =========================================================================
    {
      id: 'ch14-deep-engineering',
      title: '14.5 深入工程边界：Qwen4 特殊模块风险、存疑项与一手来源',
      level: '深入',
      summary:
        '分析 Qwen4 独有的第 2 层 n-gram 查表、QSA 稀疏索引器、词表占位符与 MTP 共存等底层细节，并集中列出本章所有“推断 / 待上机验证”边界与一手来源。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '把稠密模型换成 Qwen4-35B-A3B 并不是简单的“改一行 `model_name_or_path`”。Qwen4 为了把 1M 长上下文与低激活推理做到极致，引入了几个在原版 Qwen3.8-27B 里完全不存在的底层部件，在接入音频嵌入时必须逐个排查：',
          ],
        },
        {
          type: 'bullets',
          title: 'Qwen4 主干迁移的三个底层排雷点',
          items: [
            {
              label: '排雷点 1：第 2 层 20B n-gram 查表（`ple_layer_ids: [2]`）与连续占位符的冲突',
              detail:
                'Qwen4 在第 2 层会根据原始 `input_ids` 做 bigram / trigram 哈希查表，把查到的向量加到隐状态上。当音频被展开成 63 个连续相同的 `<|audio_pad|>` ID 时，每个音频位置查到的都是同一组无意义的 `(pad, pad, pad)` 词元向量。复现时建议设置对照消融：一组直接屏蔽音频掩码位置的 n-gram 增量，另一组保留默认，比较蒸馏收敛速度与 qa100 准确率。',
            },
            {
              label: '排雷点 2：QSA 稀疏索引器（Indexer）与 MoE 256 路专家路由稳定',
              detail:
                'Qwen4 每 4 层中的全注意力层采用 QSA（`indexer_n_heads = 4, indexer_kv_heads = 1, indexer_budget = 2048`），先由轻量索引器挑出最相关的历史块，再做精细注意力。音频序列在局部高度连续平滑，与离散文本统计分布不同，因此 LoRA 阶段应把 `indexer` 投影层纳入适配范围；同时在 LoRA 训练中保留 `router_aux_loss_coef = 0.001`，避免大量音频帧全部涌向少数几个专家导致路由塌缩。',
            },
            {
              label: '排雷点 3：控制符对齐与内置 MTP 的协同',
              detail:
                '核对 `Qwen4-35B-A3B/tokenizer_config.json` 可知，其原生词表已预留 `248070`（`<|audio_start|>`）、`248071`（`<|audio_end|>`）与 `248076`（`<|audio_pad|>`），而原版 Sophon v2 在词表末尾扩出 `248077`（`<|audio|>`）。迁移时直接复用 Qwen4 原生 `248076` 可以免去扩词表与 `resize_token_embeddings` 风险。此外，Qwen4 自带 1 层独立 `mtp.*` 权重（见本站 [第 13 章 13.5 节](/chapter/mtp#ch13-qwen4-case)），在 Anchor 与 EP 纯文本解码阶段开启 MTP 投机解码可进一步压低首字延迟与 EP 完结时间，但需注意 LoRA 微调主干后若草稿接受率下降，应在评测时实测开/关 MTP 的净收益。',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '诚实边界：本章中的推断项与待上机实测项汇总',
          body: [
            '1. **整套“主干换成 Qwen4-35B-A3B”复现方案属于工程迁移设计（推断 / 待实测）**：Adventists AI 官方发布的 Sophon-Realtime v2 基于 Qwen3.8-27B，目前尚无官方或公开的 Qwen4 主干复现权重与基准跑分。',
            '2. **投影器中间宽度选型（推断）**：原版 Sophon v2 实测权重为 `RMSNorm(2048) → Linear(2048→16384) → chunk(2) SwiGLU → RMSNorm(8192) → Linear(8192→H)`（无 bias），原版 $H=5120$ 约 75.5M，换 Qwen4（$H=2048$）沿用该结构约 50.3M。最终是否缩窄中间宽度（例如接近 v1 论文的 17.8M），需以实测收敛速度与数据规模为准。',
            '3. **Qwen4 第 2 层 n-gram 查表是否 mask 音频位、LoRA 是否必须覆盖 QSA `indexer`、以及保留 MoE 辅助损失的权重配比（推断 / 待实测）**：均基于 `Qwen/Qwen4-35B-A3B/config.json` 结构推演，尚缺公开消融数据，建议在第 1 步与第 4 步先用小规模数据做 A/B 对照。',
            '4. **vLLM 插件移植与 TP2 部署细节（推断 / 待实测）**：`duplexjev-vllm` 向支持 Qwen4 的 vLLM 版本迁移的具体接口改动、TP2 下 EP / Anchor / TTS 显存分配与实际 TTFT 延迟，需以目标集群硬件与 vLLM 版本实测为准。',
            '5. **音频编码器版本文字出入（已核实差异）**：如 14.2 节所述，`thinker/config.json` 的编码器维度（24 层 / 1024 / 2048）对应 `Qwen3-ASR-1.7B`，而 `DuplexJev-27B` 模型卡 License 栏写作 `Qwen3-ASR-0.6B`，工程实施请以实际权重配置文件为准。',
          ],
        },
        {
          type: 'bullets',
          title: '一手来源与公开核实链接（完整核实清单见 docs/ch14-sophon-sources.md）',
          items: [
            {
              label: 'Sophon-Realtime v2 模型卡与配置',
              detail:
                '[adventists-ai/Sophon-Realtime-v2-29B](https://huggingface.co/adventists-ai/Sophon-Realtime-v2-29B)（含 `config.json`、`thinker/config.json`、`thinker/preprocessor_config.json`、`thinker/tokenizer_config.json`、`thinker/model.safetensors.index.json`、`talker/config.json`）',
            },
            {
              label: 'Sophon-Realtime v2 技术报告',
              detail:
                'Jie Jin et al. (2026-12-08), *Speak Early, Commit Late: An Anchor-Producer Architecture for Thinking While Speaking in a Full-Duplex Voice Model*, [arXiv:2612.12517](https://arxiv.org/abs/2612.12517)',
            },
            {
              label: 'DuplexJev 论文与模型卡',
              detail:
                'Jie Jin et al. (2026), *Batched Speech Decisions Without Decoding: Single-Token Supervision Lets a Frozen LLM Hear Beyond the Transcript*, [arXiv:2610.02638](https://arxiv.org/abs/2610.02638) 与 [adventists-ai/DuplexJev-27B](https://huggingface.co/adventists-ai/DuplexJev-27B)',
            },
            {
              label: 'Qwen4-35B-A3B 官方仓库',
              detail:
                '[Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B)（含 `config.json` 与 `tokenizer_config.json`）',
            },
            {
              label: 'Qwen3-ASR、Ultravox 与 Whisper 官方配置',
              detail:
                '[Qwen/Qwen3-ASR-1.7B](https://huggingface.co/Qwen/Qwen3-ASR-1.7B)、[Qwen/Qwen3-ASR-0.6B](https://huggingface.co/Qwen/Qwen3-ASR-0.6B)、[fixie-ai/ultravox (`ultravox_model.py`)](https://github.com/fixie-ai/ultravox/blob/main/ultravox/model/ultravox_model.py)、[openai/whisper-large-v3](https://huggingface.co/openai/whisper-large-v3) 与 [TypeSafe AI Jev](https://typesafe.ai/)',
            },
          ],
        },
      ],
    },
  ],
}
