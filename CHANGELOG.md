# 更新日志（Changelog）

本文件遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范记录版本变更，版本号遵循语义化版本（Semantic Versioning）。

## [Unreleased]

- 计划扩充：多轮 Agentic RL 环境沙盒模拟器、Qwen3-VL 视频时序 M-RoPE 交互示意图、章节小测验题库。

## [0.9.1] - 2026-12-10

### 修复与更正
- **第 14 章代码与 safetensors 权重头实读更正**（核自 `adventists-ai/Sophon-Realtime-v2-29B` 仓库 `djv/duplexjev_vllm/{modeling_qwen3_asr_encoder,processing,model}.py` 与 HTTP Range 实读 `thinker/model-00001-of-00014.safetensors`、`model-00014-of-00014.safetensors` 头部）：
  1. **编码器实际输出 1024 维（非 2048）**：`qwen3_asr_encoder_portable` 经 24 层 `d_model=1024` 与 `ln_post` 后直接返回，代码未使用 `config.json` 中的 `output_dim=2048`，权重中无 `proj1`/`proj2`（`conv_out.weight` 形状 `[1024, 7680]`）。参数表保留 `output_dim=2048` 并显式标明代码未使用。
  2. **相邻 2 帧拼接后为 2048 维（1024×2，非 4096）**：与分片 14 `multi_modal_projector.ln_pre.weight [2048]` 及 `linear_1.weight [16384, 2048]` 完全吻合。
  3. **投影器实测结构与精确参数量（无 bias，含 RMSNorm）**：`RMSNorm(2048) → Linear(2048→16384) → chunk(2) 切两半计算 a·silu(g) 得 8192 → RMSNorm(8192) → Linear(8192→H)`。更新 SwiGLU 交互图解为单层 `linear_1` 切两半并注明与双 Linear 数学等价及与 LLaMA FFN 的区别；更新参数量为原版 Qwen3.8（$H=5120$）约 **75.5M**（`75,507,712`）、换主干 Qwen4（$H=2048$）约 **50.3M**（`50,341,888`），移除此前误算的 109.1M / 83.9M / 167.8M 口径。
  4. **10 秒音频补零、分块下采样与截取逻辑**：同步更新全链路维度流为 `wav 160000 → fbank 约 1000×128（补零后 1008）→ 编码器约 125–131×1024 → 拼帧 62/63×2048 → 投影器 ×2048（Qwen4）`，并在正文与交互组件中说明处理器 `_align` 补零（mel 1008 → 编码器 131 帧）、Ultravox 默认取前 63 token 及 Sophon v2 配置 `audio_full_length: true` 下取 65/66 token 的代码差异。
- 同步更新 `src/lib/sophonMath.ts`、`SophonAudioPipelineAnim`、`SophonSwigluAnim`、`SophonPlaceholderSwapAnim`、`scripts/verify_sophon.mjs`、`docs/ch14-sophon-sources.md`、`HomePage`、`AppShell`、`README.md` 与 `package.json`。

## [0.9.0] - 2026-12-10

### 新增
- **第 14 章《Sophon-Realtime v2 复现：把主干换成 Qwen4》**（`/chapter/sophon-qwen4`，5 个小节，入门 / 进阶 / 深入）：以新闻直播间“主播 Anchor + 耳麦导播 EP + 场控”寓言讲清同权重三角色架构，逐项对比原版主干 Qwen3.8-27B 与目标主干 Qwen4-35B-A3B（全部核自 Hugging Face `config.json`）；用六级台阶零基础拆解 16 kHz 采样率、Fbank（核实 128 维）、编码器 8 倍下采样（125 × 2048，附 `thinker/config.json` 的 `audio_config` 完整参数小表）、相邻 2 帧拼接（补零 63 帧 / 截断 62 帧 × 4096）与 SwiGLU 阀门结构；深入剖析同权重冻结老师 / 学生双路 KL 蒸馏、副语言局限与单 token 选项交叉熵、占位符替换与 `inputs_embeds` 注入，以及把主干替换为 Qwen4-35B-A3B 的 6 项核心改动与六步训练验收路线，所有推断与待实测项均以 `uncertain` 区块诚实标明。
- **新增 4 组交互组件**（全站扩充至 37 组）：音频维度全链路计算器（`sophon-audio-pipeline`）、SwiGLU 结构与 SiLU/ReLU 曲线对比（`sophon-swiglu`）、双路 KL 蒸馏示意图（`sophon-distillation`）、占位符替换与 Qwen4 n-gram 警示（`sophon-placeholder-swap`）。
- **来源与校验**：新增 `src/lib/sophonMath.ts`、`docs/ch14-sophon-sources.md` 与 `scripts/verify_sophon.mjs`（`pnpm verify:sophon`，校验维度与参数量公式、全章 KaTeX 严格渲染与无破折号标点）。

### 变更
- 第 12 章 `12.10` 与 第 13 章 `13.5` 各补充一行指向第 14 章 `/chapter/sophon-qwen4` 的交叉链接（不改动既有正文）。
- 更新 `AppShell`（章节数、实验室数与版本号 `v0.9.0`）、`HomePage`（第八阶段与快捷实验卡）、`LabsPage`、`InteractiveRegistry`、`README.md` 与 `package.json`。

## [0.8.0] - 2026-12-10

### 新增
- **第 13 章《多 Token 预测（MTP）：从训练提前规划到推理内置草稿》**（`/chapter/mtp`，6 个小节，入门 / 进阶 / 深入）：以下棋寓言建立直觉，系统对比 Meta 2024 并行多头（Gloeckle et al., `arXiv:2404.19737`）与 DeepSeek-V3 顺序式 MTP 模块（`arXiv:2412.19437`），阐释训练期更密信号、提前规划与推理期可丢弃特性，推导投机解码期望产出与加速比公式（Leviathan et al., `arXiv:2211.17192`），引用 DeepSeek-V3 厂商自报接受率与 TPS 数据，整理 vLLM / SGLang 官方开启方式，并结合 Hugging Face 核实的 `Qwen/Qwen4-35B-A3B`（31 个 `mtp.*` 张量、分片 31–33 与 2026-12-07 提交 `e45bb95`）拆解只更新 MTP 权重为何不影响正常输出。
- **新增 1 个交互组件**（全站扩充至 33 组）：`MtpSpeculativeAnim`（`mtp-speculative`），演示 MTP 起草、主模型一次前向并行验货与最长前缀接受过程，支持调节接受率 α、草稿步数 γ 与草稿相对开销 c，实时计算期望单轮产出与理论加速比。
- **来源与校验**：新增 `src/lib/mtpMath.ts`、`docs/ch13-mtp-sources.md` 与 `scripts/verify_mtp.mjs`（`pnpm verify:mtp`，校验公式精度、全部 KaTeX 严格渲染与无破折号标点）。

### 变更
- 第 9 章 `9.3` 的 EAGLE 工程延伸提示框补充一行指向第 13 章 `/chapter/mtp` 的交叉链接。
- 更新 `AppShell`（章节数、实验室数与版本号 `v0.8.0`）、`HomePage`（第七阶段与快捷实验卡）、`LabsPage`、`InteractiveRegistry`、`README.md` 与 `package.json`。

## [0.7.0] - 2026-12-10

### 新增
- **第 12 章《全双工语音对话模型是怎么训出来的》**（11 个小节，入门 / 进阶 / 深入）：从“对讲机 vs 电话”寓言讲起，覆盖 L0/L1/L2 三条路线与 16 个代表模型对照表、语音 codec 与帧率、并行多流与分块交错两类序列布局、四阶段训练流水线、双通道数据与五种合成配方、控制 token 与损失设计、2026 年面向“时机”的 DPO / GRPO（BayLing-Duplex、ASPIRin、DuplexPO、WL、D2）、Full-Duplex-Bench 全家评测，以及与车端 omni 座舱 Agent 的关联；全部论断标注来源，未核实项集中列在 12.11。
- **4 个交互组件**（全站扩充至 32 组）：对讲机 vs 电话时间线（`duplex-timeline`）、序列布局可视化（`duplex-token-layout`）、双通道对话合成器（含 DPO 负样本，`duplex-data-synth`）、训练流水线浏览器（`duplex-training-pipeline`）；首页新增“第六阶段”与 2 张快捷实验卡，实验室页新增“全双工语音 (Ch12)”分类。
- **教学示意代码与校验脚本**：新增 `src/data/chapters/code/duplex_synth_demo.py`、`src/lib/duplexSynth.ts`、`scripts/verify_fullduplex_demo.py` 与 `pnpm verify:fullduplex`（Python 与 TS 核心逻辑对拍校验）。
- **来源与边界文档**：新增 `docs/ch12-full-duplex-sources.md`，汇总参考文献、未核实项清单及各小节论断与来源编号对应关系。

### 变更
- 更新 `AppShell`（导航章节数、实验室数与版本号 `v0.7.0`）、`HomePage`、`LabsPage`、`InteractiveRegistry`、`README.md` 与 `package.json`。

### 说明
- 中文为转述总结，非官方翻译；厂商（Thinking Machines、字节 Seed）数字为自报，未经独立复现；“编者解读”区块为本站观点。

## [0.6.0] - 2026-12-07

本版本根据读者反馈（“1.2 只讲了 Tokenizer 没讲 Embedding”“1.3 没有由浅入深”“我连 Transformer 是啥都不知道”）把第 1 章改写为零基础友好版本：按“寓言 → 手算小例子 → 公式 → 可运行代码”的顺序，每个新名词第一次出现就解释。原有的正确内容全部保留，只做了重新排序与扩写；四个小节的 id 不变，面经内嵌位置无需调整。

### 新增
- **1.2 Tokenizer (BPE) 与词嵌入 Embedding（拆成 10 级台阶）**：
  - 上篇 Tokenizer：为什么要先把文字变成数字；按字 / 按词 / 按子词三种切法对比与寓言《活字印刷铺子的排版难题》；用 4 句车机指令手算 BPE 四轮合并（打开 9 次 → 空调 8 次 → 车窗 7 次 → 关闭 6 次，语料从 60 个 Token 缩短到 30 个）；真实模型的 Byte-level BPE 与特殊控制符（保留原有工程细节）。
  - 下篇 Embedding（全新）：寓言《新生的学号与性格档案》说明 Token ID 只是编号、本身不带含义；5 词 × 4 维玩具 Embedding 表与查表 / one-hot 两种等价写法；余弦相似度手算（猫·狗 0.96、汽车·卡车 0.98、猫·汽车 0.13）；表是训练出来的（只有本批出现过的行会被更新）；输入输出权重共享（Qwen3-0.6B / 1.7B / 4B 共享，8B 不共享，含参数量账本）；以“同一个‘苹果’查出同一行向量”引出下一节。
- **1.3 Transformer、自注意力与位置编码 RoPE（重写为 10 级台阶）**：语言模型要解决什么 → 词袋与 RNN 的局限（寓言《一百个人的传话游戏》）→ 注意力核心想法（寓言《圆桌会议上的提问、名牌与笔记》）→ “小猫 喝 牛奶”三词 Q/K/V 手算（打分 [2, 4, 1] → 缩放 → Softmax [0.178, 0.734, 0.088] → 输出 [0.266, 0.822]）→ 缩放点积公式逐符号解释与“为什么除以 √d”（softmax([2,1,0]) 与 softmax([16,8,0]) 对比）→ 因果掩码（同一行加 / 不加掩码的权重对比）→ 多头注意力与 GQA 直觉 → 位置信息（“猫追狗 / 狗追猫”输出完全相同的数值演示、绝对位置编码、RoPE 四小步：二维旋转、相对角度、钟表多指针寓言、通式）→ Transformer Block 组装（寓言《项目组处理一份文件》，注意力 / FFN / 残差 / RMSNorm 各自职责，RMSNorm 与 LayerNorm 数值例子）→ 堆叠、Logits、Softmax 选词与“一句话完整走一遍”总表。
- **1.1 补充**：“新名词小卡片”（模型、参数、训练、Token、概率分布）、整句概率连乘的数值例子、交叉熵扣分规则的数值直觉与平均交叉熵公式、预训练对比表新增“一句话大白话”行、本章路线图。
- **1.4 补充**：Softmax 交叉熵单位置公式、~10 GB Logits 显存的逐项计算（约 9.96 GB / 9.27 GiB）、QK-Norm 与“√d 缩放”的联系、2017 原版 Transformer 与 Qwen3 四项改造对照表、长上下文与 RoPE 的关系。
- **5 个新交互动图（全站扩充至 28 组）**：`bpe-merge`（BPE 合并逐步演算，真实运行合并算法）、`embedding-space`（编号无含义 → 查表 → 词语地图 → 拖动训练进度看相似词聚拢）、`attention-numeric`（注意力六步手算，可切换 Query 与因果掩码开关，热力图）、`rope-rotation`（RoPE 旋转表盘，整体后移验证打分不变，多转速指针）、`transformer-pipeline`（“打开空调”穿过整个模型的十站流程）。全部接入 `InteractiveRegistry`、`LabsPage`（新增“基础筑基”分类）与 `⌘K` 搜索。
- **可运行示例代码（numpy，单一来源 `?raw` 引入正文）**：`src/data/chapters/code/ch1_bpe.py`、`ch1_embedding.py`、`ch1_attention.py`、`ch1_rope.py`、`ch1_block.py`（迷你 Decoder-only Transformer：多头、RoPE、因果掩码、SwiGLU、RMSNorm、权重共享）。
- **`step` 台阶内容块**：长小节可拆成带编号的“台阶”，渲染为小标题并出现在右侧目录（二级缩进）与 `⌘K` 搜索中；`interactive` 块新增 `variant` 字段（1.2 直接打开 `attention-flow` 的 BPE 标签页）。
- **校验脚本 `pnpm verify:ch1`**：`scripts/verify_ch1_examples.mjs` 校验交互数据计算结果、正文引用的 38 个数字、第 1 章全部 KaTeX 公式严格渲染（`throwOnError: true`）0 错误、无“——”标点；`scripts/verify_ch1_examples.py` 校验五个示例文件的数值、RoPE 相对位置不变性与 Block 因果性，若安装了 PyTorch 则与 `scaled_dot_product_attention` / `nn.Embedding` / `nn.RMSNorm` 对拍。
- **第 2~11 章新手视角审计报告 `docs/beginner-audit.md`**：逐章逐节列出未定义术语、缺失前置知识、陡峭跳跃与缺少直觉之处，标注严重度并给出修复建议（本版本只审计、不改写这些章节）。

### 变更
- 第 1 章预计阅读时间 25 → 70 分钟，标签新增 RoPE / Transformer Block，核心收获改写为大白话；原 1.3 的“车端座舱为什么离不开后训练”移到 1.3 结尾作为承上启下，“四项工程演进”移入 1.4 并配对照表。
- `ChapterRenderer` 的 `table` / `bullets` 标题支持行内公式；右侧目录在内容过长时可滚动。
- 首页、交互实验室、README、`docs/content-guide.md`（新增 2.1 节“零基础友好：台阶式写作”）同步更新；版本号升级至 `0.6.0`。

## [0.5.0] - 2026-12-05

### 新增
- **「Anthropic 工程技术点」独立页面 `/anthropic`（非编号章节）**：按发布时间新到旧的时间线（按年月分组），收录 Anthropic 工程博客（Team = Engineering）**30 篇**文章（2024-09-19 至 2026-11-25，数据截至 2026-12-05）。每条包含技术点标题（中文）、发布日期 `YYYY-MM-DD`、原文英文标题与原文链接（统一使用 canonical 的 `https://www.anthropic.com/research/<slug>`，新窗口打开）、一句话核心、3–6 条技术要点与标签；点击卡片展开技术要点与“编者解读”。
  - **“编者解读”明确标注**：每条的“与后训练 / Agent 的关联”是本站编者自己的解读，在页面上以带“编者解读 · 非 Anthropic 原文观点”标签的独立区块展示；页首与文档同时声明“中文为转述总结，非官方翻译”，数字只取自原文，原文页首的更新说明以“原文页面备注”呈现。
  - **筛选**：8 个一级标签（Agent 架构、上下文工程与记忆、工具设计与 MCP、评测、安全与遏制、基础设施与推理系统、长程任务与脚手架、产品与工程实践；可多选，命中任一即显示）、年份（2026 / 2025 / 2024）与页内关键词过滤，支持“全部展开 / 收起”和一键清除筛选。
  - **入口与搜索**：侧边栏新增“Anthropic 工程技术点 (30)”导航项；首页新增链接卡；第 11 章末尾新增“延伸阅读”链接卡；`⌘K` 全站搜索收录全部 30 条（标题、原文标题、一句话核心、要点、标签、关键词），结果行带“Anthropic 工程 / 章节 / 面试 / …”类型标记，并保证宽泛查询下仍有 Anthropic 结果的展示名额；从搜索跳转到 `/anthropic#<slug>` 会自动展开并高亮该条。
  - **类型化数据**：`src/data/anthropic/types.ts`（`AnthropicPost`、一级标签表）、`posts.ts`（30 条追加式数据）、`search.ts`（搜索文本）、`guide.ts`（延伸阅读卡数据）。
  - **移动端**：390px 宽度下页面无横向溢出（时间线、展开后的长要点与长英文标识符均会换行）。
- **延伸阅读：《Claude Code 完全指南 V2》引用卡（仅引用）**：在 `/anthropic` 底部给出第三方指南（作者 bcefghj，未声明许可证；素材来自泄露源码）的中文摘要、前言页与书的首页链接，以及可折叠的章节清单（仅已核实的篇章带链接）。**不复制 / 改写 / 镜像其内容，不链接任何源码仓库**，并在卡片内写明来源性质与合规提示。
- **数据校验脚本**：新增 `scripts/verify_anthropic_posts.mjs` 与 `pnpm verify:anthropic`，校验每条都有合法日期、`/research/<slug>` 原文 URL（且与 `slug` 一致）、标题、合法标签与 3–6 条要点，`slug` 唯一，数组按日期新到旧排序，且延伸阅读链接只指向该书站点、不含 `github.com`。需要 Node 22.18+（原生 TypeScript 类型剥离）。
- **文档**：`README.md` 新增特性说明、目录结构与“如何新增一条 Anthropic 工程技术点”；`docs/content-guide.md` 新增第 6 节（字段说明、内容红线、编者解读与第三方引用规则）。

### 变更
- 更新 `App`（新增 `/anthropic` 路由）、`AppShell`（导航项与版本号）、`SearchModal`、`HomePage`、`ChapterPage`；版本号升级至 `0.5.0`。

### 已知问题
- 第 11 章页面在 390px 视口下本身存在横向溢出（`main` 分支上即已存在，与本次改动无关），本次未改动。

## [0.4.0] - 2026-12-03

### 新增
- **第 11 章 · verl 与 LLaMA-Factory 训练全流程 Pipeline（`ch11-verl-llamafactory.ts`）**：按 `入门` / `进阶` / `深入` 三层编写，开篇原创寓言《中央标准烘焙工坊与夜间巡回竞技场》拆解 SFT 批产流水线与 RL 单控制器调度差异，并将两大框架串联为完整 `SFT → Export → Parquet → V1 RL` 跑道。
  - **LLaMA-Factory SFT 端到端（基于 `c928c1c ≈ v0.9.5+15` 源码与 8×A800 集群实测 E1–E12）**：拆解 `cli.py → launcher.py`（单卡直调 vs 多卡 `torchrun` 自动拉起与 `PATH` 踩坑）→ `tuner.py`（5 个 dataclass 与 6 种 `stage`，不含 GRPO）→ `run_sft` 七步顺序；逐层剖析 `dataset_info.json` 与 6 层数据转换，覆盖 `qwen3` / `qwen3_nothink` / `qwen`、`enable_thinking` 对空 `<think>` 块计入 loss 的影响、多轮默认全轮监督与 `mask_history`、工具调用 `function_call`/`observation` 角色转换、`openai` 格式漏写 `tags` 抛 `KeyError: 'from'` 与自动注入 `detailed thinking off` 坑、`packing`（`cutoff_len -= 1`）与 `neat_packing` 4D 块对角隔离、Causal Shift 损失逐位一致性校验（`2.8965234756469727`）、全参 BF16 存 FP32 主权重（`2.38 GB`）与 LoRA 合并 `export`（`1.19 GB` + `4168 B` `chat_template.jinja`）。
  - **verl RL 端到端（以 `v0.10.0` V1 为主线，附 `≤ v0.9` 旧版对照框）**：详解 `main_ppo` → `TaskRunnerV1`、`gsm8k/train.parquet` 与 `RLHFDataset`（`raw_prompt` 延迟分词与 `dummy_tensor` 占位）、Single-Controller `@register(dispatch_mode)` 与 `create_colocated_worker_cls`（`WorkerDict`、`Disabled critic`）、`PPOTrainer._step_once` 十步时序与 `TransferQueue` + `AgentLoop` 流式打分（`gsm8k` 严格规则与 `0.11.0.dev` `reward_score` 路径迁移）、旧版 `RayPPOTrainer.fit`（`DataProto` + `repeat(interleave=True)`）对照框、Hybrid Engine 移除 `FSDPVLLMShardingManager` 后通过 `sleep_replicas()` → 两阶段唤醒（先 `weights` 经 2048 MB 桶 CUDA IPC/ZMQ，再 `kv_cache`）及分离后端分支、`compute_grpo_outcome_advantage` 无偏 `torch.std(ddof=1)` 数值验证（`[+1.5, -0.5, -0.5, -0.5]` / `[+0.866, ...]` / 全同组零梯度）、`balance_batch` 均衡前后实证（极差 `10,552 → 8`），以及关键 Hydra Config 坑与 `r02_4node_pre8780.log` 真实日志指标精读。
  - **严格实证分层矩阵**：全章明确标注【已验证（8×A800 集群）】、【推断（读源码未运行）】与【未验证 / 受限（含未上卡实跑 verl 在线训练、Megatron 后端、DeepSpeed/USE_V1，以及昇腾 NPU `HCCL`/`vLLM-Ascend`/`FRACTAL_NZ` 生态）】。
- **4 组全新交互动图组件 + 第 4 章动图升级（全站扩充至 23 组）**：
  - `SftRlPipelineBridgeAnim`（`sft-rl-pipeline-bridge`）：SFT → RL 端到端串联总图与 4 大衔接断口排查面板。
  - `LfDataPipelineAnim`（`lf-data-pipeline`）：LLaMA-Factory 6 层流水线与 Mask / `neat_packing` 逐层放大镜（内嵌 E1/E2/E3/E5/E6/E8/E9 实测数据）。
  - `VerlStepTimelineAnim`（`verl-step-timeline`）：verl v0.10.0 V1 `_step_once` 10 步时序与 ≤0.9 旧版对照、步耗时拆分及 `balance_batch` 前后对比。
  - `HybridEngineReshardingAnim`（`hybrid-engine-resharding`）：`ActorRolloutRefWorker` 共卡两阶段唤醒 CUDA IPC/ZMQ 同步与分离部署后端对比示意。
  - 全部新交互已接入 `InteractiveRegistry.tsx`、`LabsPage`（23 合 1 舞台）、`HomePage` 第五阶段路线图、侧边栏目录与 `⌘K` 全站检索。
- **面试专区扩充 8 道框架与工程真题（全站扩充至 86 题）**：覆盖 LLaMA-Factory 多轮 Mask 与空 `<think>`、`packing` vs `neat_packing`、`openai` 与导出衔接坑、verl 重算 `old_log_prob` 原因、GRPO 零梯度与无偏 `std`、V1 vs 旧版 `RayPPOTrainer.fit`、Hybrid Engine 两阶段唤醒与 `ShardingManager` 演进、`balance_batch` 与优势计算隔离；来源全部如实标注为 `综合整理`（`sources: []`），并已映射内嵌到第 11 章对应小节末尾（`placement.ts`）。
- **离线 CPU Python 验证脚本与单一代码源**：新增 `src/data/chapters/code/verl_lf_pipeline.py` 与 `scripts/verify_frameworks_demo.py`（`pnpm verify:frameworks`），可离线复现 Causal Shift 逐位一致性、`neat_packing` 4D 块对角零泄漏隔离、`DataProto.repeat(interleave)`、GRPO 无偏标准差 / Dr.GRPO 数值及 `get_seqlen_balanced_partitions` 等规模负载均衡。

### 变更
- 升级第 4 章 `4.3` 节交互组件 `RlLoopAnim`（`rl-loop`）至 10 步 V1 准确流程，并按源码与 8×A800 集群验证边界补充 `ch4-infra-verl` 中关于昇腾 `MindSpeed-RL` / `vLLM-Ascend` 未实测及 `checkpoint_engine` v0.10.0 默认值的交叉说明。
- 更新 `HomePage`、`LabsPage`、`AppShell`、`SearchModal`、`README.md` 与 `docs/content-guide.md`（补充“已验证 / 推断 / 未验证”写作红线）；版本号升级至 `0.4.0`。

## [0.3.0] - 2026-12-02

### 新增
- **第 10 章 · System One 判断模型全解（Jev / Laya / NanoJev / RLCD）**：新增完整章节（`src/data/chapters/ch10-jev.ts`，含 `入门` / `进阶` / `深入` 三层结构与原创《急诊分诊台》寓言导读），系统梳理 System One vs System Two 范式差异、三大原生类型化原语（`Choice` / `Score` / `Noul` 及扩展 `Box`）与官方置信度精确公式、五大架构模式（Speculative Fan-Out、伴随 Noul、Confidence Gating、Bayes 最小期望损失风险路由、Composite Scoring），以及在**车端座舱语音代理**中的“先判后调”工具门控与间接提示注入防御边界（`arXiv:2609.28613`）。
- **4 组全新交互动图与工程实验室**：① System One vs System Two 与三大原语（Choice / Score 距离惩罚置信度 / 伴随 Noul）；② 概率校准实验室（实时拖动温度 $T$ 观察 Reliability Diagram、ECE、Brier Score 改善且 Top-1 Accuracy 严格不变）；③ 置信度门控、Bayes 期望损失与座舱工具安全防线；④ 三类同名“RLCD”辨析与 Laya Proper Scoring Rule 训练闭环。全站交互实验室扩充至 **19 组**，首页路线图扩充至第四阶段（十大章节）并接入侧边栏导航与 `⌘K` 全站检索。
- **三类 RLCD 辨析与开源实战配方**：清晰界定学术对比蒸馏 RLCD（Yang et al., `arXiv:2307.12950`, ICLR 2024）、TypeSafe 闭源 RLCD（*Reinforcement Learning for Calibrated Decisions*，未公开内部配方）与 Laya 开源配方（双向编码器 + `[MASK]` 决策头、零均值投影高斯扰动 + 严格适当评分规则 Log/Spherical/RPS + Soft CE + 独立校准集温度缩放），并对照 `NanoJev`（`Qwen3-0.6B`）、`JevBench`、`Jev-Mem` 与中文 ShareGPT 构造规范及诚实评测方法论（准确率地板、Brier/ECE、Risk-Coverage 与条件幸存者偏差警示）。
- **本地可运行 PyTorch 验证脚本**：新增 `src/data/chapters/code/jev_system_one.py`（通过 `?raw` 单一来源引入正文）及 `scripts/verify_jev_demo.py`（`pnpm verify:jev`），实测复现 TypeSafe 置信度公式、Proper Score 最优性、Masked 选项前向与独立校准集 LBFGS 温度缩放。
- **面试专区扩充 8 道综合整理真题**：覆盖 System One vs LLM-as-Judge、`Choice/Score/Noul` 置信度设计、ECE/Brier/温度缩放、约束解码与校准边界、高风险工具 Bayes 门控与注入防御、三类 RLCD 区分、Bradley-Terry RM vs Proper Scoring Rule，以及判断模型诚实评测防踩坑；全部新题已内嵌至对应章节小节末尾。
- **面经融入章节正文**：学到某个知识点时，就在该小节末尾看到“面试会这样问”。每道题以紧凑的可折叠 `面经` 卡片内嵌展示：题目、公司 / 难度 / `高频` 标签，点击展开 `口述版` 答案，并带有跳转到 `/interview` 查看完整深入版、追问、踩坑与出处的链接；含“存疑与边界”的题目会在卡片内提示。
- **全部既有面试题、新增 8 题与 8 道手撕题均已映射到最贴切的小节**（`src/data/interview/placement.ts`，复用既有 `SectionRef` 类型，章节锚点在编译期校验）。个别题目确实横跨两个知识点时（如 GQA 既属注意力也属 KV Cache）会出现在两处。
- **全局开关**：章节页头新增“正文内嵌面经卡片”开关，选择记在本机 `localStorage`（`llm-pt-iv-inline-v1`），关闭后正文回到原有阅读流。
- **章末“本章相关面经”**：每章末尾按小节列出本章全部相关题目与手撕题（不受开关影响），并显示本机“已看 x/y”进度；右侧目录新增入口。
- **题目页回链**：`/interview` 的题目卡片与手撕代码页新增“在手册中出现的位置”，可一键回到对应小节。
- **已看进度**：展开过口述版、在题库中打开过题目或看过手撕题即记为已看（`llm-pt-iv-viewed-v1`，仅存本机）。
- 新增 `scripts/verify_interview_placement.mjs`（`pnpm verify:interview` 会连同手撕代码对拍一起运行）：校验每道题都有位置、位置真实存在、无多余键。

### 变更
- 第 9 章 `9.3` 补充 EAGLE-1/2/3 轻量草稿头工程说明，并在 `9.4` 补充通往第 10 章判断模型门控的跨章引用；升级 `RichText` 支持正文内嵌可跳转内部锚点与外部参考链接。
- 依据 `datawhalechina/jev-cookbook` 的 CC BY-NC-SA 4.0 协议约束，第 10 章全部解释、寓言、动图与示例均为独立原创编写，并在章节页集中列明完整出处链接与存疑边界；新增的 8 道面试题来源统一如实标注为 `综合整理`。
- `/interview` 题库页、筛选器与搜索保持同步扩展；版本号保持 `v0.3.0`。
- 卡片在移动端使用更紧凑的间距，小节内超过 3 题时默认只显示前 3 题，其余折叠。

## [0.2.0] - 2026-12-02

### 新增
- **面试专区（`/interview`）**：面向大模型算法 / 后训练工程师岗位的求职复习模块，收录 **70 道面试题**，按 7 大主题分组：基础与 Transformer、SFT、RL 与对齐、分布式训练与硬件、推理与部署、多模态 / Agent / 工具调用、项目深挖与场景题。
- **题目结构**：每题包含 `口述版`（30~60 秒可讲完）与 `深入版` 两种答案、`常见追问`、`踩坑点`、指向本手册对应章节的跳转按钮，部分题目可内嵌复用既有交互动图。
- **出处标注**：每题登记公开来源（牛客网亲历帖、知乎 / CSDN / 网易号博客、面经聚合站整理、公开 GitHub 题库、招聘 JD），并按性质分类；无法对应到单篇原帖的题目一律标注为 **综合整理**，不编造来源。
- **高频标签**：去掉已知转载后，被 3 篇及以上收录来源提到的题目打上 `高频` 标记；页面显式说明这只反映本站样本，不代表真实出题频率。
- **存疑标注**：对版本相关、学界尚无定论或各家实现不一致的结论，单列 `存疑与边界` 区块。
- **手撕代码专区（`/interview/coding`）**：8 道经典实现题——多头 / 分组查询注意力、RoPE、RMSNorm、带 loss mask 的交叉熵、Top-p 采样、KV Cache 解码循环、GRPO Loss、LoRA Linear。代码以 `src/data/interview/code/*.py` 单一来源维护，并通过 `scripts/verify_interview_code.py` 与 PyTorch 官方算子（`F.scaled_dot_product_attention`、`F.cross_entropy`、`F.rms_norm` 等）逐一对拍校验。
- **公司面经概览（`/interview/company/{bytedance,alibaba,tencent}`）**：按公司整理公开帖子中出现的面试轮次、考察重点、手撕题与准备建议，并在页面显著位置标明“整理自公开帖子，不代表官方流程”。
- **来源与免责页（`/interview/sources`）**：列出全部公开来源及其平台、性质与页面原始日期文案（牛客等站点只显示“月-日”时如实保留，不补年份），并集中展示全部标注了存疑的题目。
- 面试题、手撕代码与公司面经已接入左侧导航与全局 `⌘K` 搜索。

### 变更
- 版本号升级至 `v0.2.0`，页头徽标与页脚文案同步更新。
- `README.md` 与 `docs/content-guide.md` 增加“如何新增一道面试题”的写作与出处规范。

## [0.1.1] - 2026-12-02

### 变更
- **默认主题改为白天模式**：首次访问一律使用浅色主题，不再跟随操作系统 `prefers-color-scheme: dark`；演示模式 / 演示大屏同样默认浅色。
- 主题存储键升级为 `llm-pt-theme-v2`，仅在用户**主动点击**主题开关后才写入 `localStorage`；旧版本自动写入的默认值不会被误认为用户选择。
- 在 `index.html` 中内联极小脚本，仅当用户曾主动选择深色时才在首屏加上 `dark` 类，避免主题闪烁（FOUC）。

### 优化
- **优化浅色主题配色**：首页 Hero 改为天蓝 / 靛蓝柔和渐变与光晕；页面背景加入淡色径向渐变；动画舞台使用带蓝色点阵的浅色底纹；提升 `slate-400/500/600` 次要文字在浅色下的对比度；KaTeX 公式在浅色下使用更深的墨色。
- **代码块浅色化**：浅色主题下使用浅灰底、蓝色左侧强调条，并新增轻量语法着色（关键字、字符串、数字、注释、JSON 键），深色主题保持原深色样式。
- **寓言卡片**：增加琥珀色左侧强调条与柔和投影，浅色下更醒目。
- **Chat Template 渲染器**：浅色下渲染结果区改为浅底深字，`<|im_start|>` 等特殊 Token 标签采用浅蓝 / 浅紫底配深色文字；左侧消息卡片按角色（system / user / assistant / tool）使用不同颜色的左侧强调条。
- **显存计算器**：结果面板改为浅蓝渐变，显存分段条加高并增加描边与内阴影。
- **投机采样动图**：草稿 Token 标签在浅色下改为浅底深字。
- **PPO 裁剪动图**：滑块统一为自绘轨道与彩色圆形滑块，浅色 / 深色下观感一致。

## [0.1.0] - 2026-12-02

### 新增
- 完成 **大模型后训练实战图解手册** 初始版本（`v0.1.0`），基于 Vite + React + TypeScript + Tailwind CSS v4 + Radix UI + KaTeX 构建。
- 编写全部 **9 大核心章节**，每章包含 `入门` / `进阶` / `深入` 分层结构、寓言故事导读、KaTeX 公式推导、伪代码及面向车端座舱多模态工具调用与华为昇腾 NPU 的实战批注：
  1. 第 1 章：基础筑基（Token/BPE、Embedding、RoPE、Self-Attention、Pre vs Post-Training）
  2. 第 2 章：SFT 端到端全流程（数据格式、Chat Template、Loss Masking、Packing、LoRA、评测与避坑）
  3. 第 3 章：SFT 数学原理与本质（MLE/交叉熵、前向 KL、Teacher Forcing、Exposure Bias、灾难性遗忘）
  4. 第 4 章：RL 端到端全流程（Reward 设计、四角色分工、verl/OpenRLHF/昇腾 vLLM-Ascend 训推同步架构）
  5. 第 5 章：RL 核心数学原理（MDP、REINFORCE、Baseline/Advantage/GAE、PPO Clip、KL $k_1/k_2/k_3$、Reward Hacking）
  6. 第 6 章：主流 RL 与偏好对齐算法全景（PPO、DPO/IPO/KTO/SimPO/ORPO、GRPO、DAPO、Dr.GRPO、GSPO、RLOO、REINFORCE++、ReMax、RLHF vs RLAIF vs RLVR 及交互对比矩阵）
  7. 第 7 章：训练中的软硬结合与分布式系统（HBM vs SRAM / 昇腾 UB、内存四账本、FlashAttention、3D 并行、ZeRO-1/2/3、NCCL/HCCL、NVLink/HCCS）
  8. 第 8 章：Qwen 模型文件夹逐文件全解（Qwen2.5/Qwen3/Qwen2.5-VL 目录解析、`chat_template` Jinja 逐行精读、多模态预处理配置）
  9. 第 9 章：大模型推理全细节（Prefill/Decode、KV Cache 显存公式、采样与停词、Continuous Batching、PagedAttention、投机采样、量化与 Tool-Calling 解析）
- 实现 **15 组内嵌交互动图与工程工具**：包含注意力流、Loss Masking、暴露偏差、RL 闭环、PPO 裁剪、GRPO 归一化、算法矩阵、ZeRO 分片、Ring All-Reduce、SFT/RL 显存计算器、Qwen 文件浏览器、基于真实 `@huggingface/jinja` 的 Chat Template 实时渲染器、KV Cache、PagedAttention 与投机采样动图。
- 支持深浅主题切换、全局 `⌘K` 搜索、学习进度本地追踪、移动端抽屉导航及适合视频录制的“演示模式 / 演示大屏”。
- 实现纯本地资产打包（内置 KaTeX、Noto Sans SC、Inter、JetBrains Mono），保障中国大陆无 VPN 访问及 Vercel 默认配置开箱即部署。
- 补充中文 `README.md`、`docs/architecture.md`、`docs/content-guide.md`、`docs/deploy.md` 与 `vercel.json`。
