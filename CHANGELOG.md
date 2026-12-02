# 更新日志（Changelog）

本文件遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范记录版本变更，版本号遵循语义化版本（Semantic Versioning）。

## [Unreleased]

- 计划扩充：多轮 Agentic RL 环境沙盒模拟器、Qwen3-VL 视频时序 M-RoPE 交互示意图、章节小测验题库。

## [0.3.0] - 2026-12-02

### 新增
- **新增第 10 章《EAGLE 投机采样与草稿头全解》（`src/data/chapters/ch10-eagle.ts`）**：
  - 按 `入门` / `进阶` / `深入` 编排 5 大核心小节（10.1–10.5），以“老主编审书稿与快嘴助教”寓言开篇，完整覆盖 Speculative Decoding 无损拒绝采样与加速比公式（Leviathan et al. 2022 / Chen et al. 2023）、Medusa / Lookahead / Hydra 横向对比、EAGLE-1 特征级自回归与错位 Token 嵌入（`arXiv:2401.15077`）、EAGLE-2 上下文感知动态草稿树与 Tree Attention（`arXiv:2406.16858`）、EAGLE-3 去特征回归损失 + 三层融合 + Training-Time Test（TTT）+ `d2t`/`t2d` 词表压缩（`arXiv:2503.01840`），以及 HASS、GRIFFIN、GTO、VSD 与 SpecForge 等 2024–2026 前沿进展与诚实边界标注。
  - **端到端 Qwen3 训练与生产部署指南**：提供 SpecForge（`qwen3-8b-eagle3.yaml`）与 SafeAILab/EAGLE 的数据重生成、超参、词表映射防踩坑流程，vLLM / vLLM-Ascend 与 SGLang 完整启动命令对照，以及基于 Roofline 模型的 Batch Size 并发缩放规律与车端低并发批注。
  - **新增 4 组交互动图**（全站动图总计 19 组，均已接入实验室、目录与 `⌘K` 搜索）：无损拒绝采样与残差重采样、EAGLE-1 特征级+错位 Token、EAGLE-2 动态草稿树与 Tree Attention 掩码、EAGLE-3 多层融合与 TTT 训练。
  - **可运行校验的 PyTorch 代码**：新增 `src/data/chapters/code/eagle_step.py` 与 `scripts/verify_eagle_step.py`（`pnpm verify:eagle`），实测校验 EAGLE-1/EAGLE-3 TTT 训练步收敛、冻结权重梯度隔离、Tree Attention 祖先掩码隔离及拒绝采样 TV 分布无损性。
  - **新增 8 道 EAGLE 专项面试题**（全站题库扩充至 78 题）：涵盖拒绝采样数学证明、Medusa/Hydra/Lookahead 对比、特征+错位 Token 原理、动态树与 Tree Attention、EAGLE-3 TTT 与多层融合、Qwen3 `d2t` 词表压缩、Batch Size 缩放倒挂及 HASS/GRIFFIN/GTO 对比，全部标注为 `综合整理` 并映射至第 10 章小节，同时在第 9 章 9.3 节与 `q-speculative` 补充双向回链。
- **面经融入章节正文**：学到某个知识点时，就在该小节末尾看到“面试会这样问”。每道题以紧凑的可折叠 `面经` 卡片内嵌展示：题目、公司 / 难度 / `高频` 标签，点击展开 `口述版` 答案，并带有跳转到 `/interview` 查看完整深入版、追问、踩坑与出处的链接；含“存疑与边界”的题目会在卡片内提示。
- **全部 78 道题与 8 道手撕题均已映射到最贴切的小节**（新增 `src/data/interview/placement.ts`，复用既有 `SectionRef` 类型，章节锚点在编译期校验）。个别题目确实横跨两个知识点时（如 GQA 既属注意力也属 KV Cache，投机采样基础衔接第 9/10 章）会出现在两处。
- **全局开关**：章节页头新增“正文内嵌面经卡片”开关，选择记在本机 `localStorage`（`llm-pt-iv-inline-v1`），关闭后正文回到原有阅读流。
- **章末“本章相关面经”**：每章末尾按小节列出本章全部相关题目与手撕题（不受开关影响），并显示本机“已看 x/y”进度；右侧目录新增入口。
- **题目页回链**：`/interview` 的题目卡片与手撕代码页新增“在手册中出现的位置”，可一键回到对应小节。
- **已看进度**：展开过口述版、在题库中打开过题目或看过手撕题即记为已看（`llm-pt-iv-viewed-v1`，仅存本机）。
- 新增 `scripts/verify_interview_placement.mjs`（`pnpm verify:interview` 会连同手撕代码对拍一起运行）：校验每道题都有位置、位置真实存在、无多余键。

### 变更
- 全站扩展为 **10 大章节 + 19 组交互动图/工具 + 78 道面试题**，更新首页路线图第三阶段（Ch 7–10）、侧边栏目录与 `RichText` 行内链接渲染能力（支持章节跨跳与原始 arXiv 外链）。
- `/interview` 题库页、筛选器与搜索同步收录新增题目；版本号保持 `v0.3.0`。
- 来源与出处规则不变：本次新增的 8 道 EAGLE 面试题统一标注为 `综合整理（无单一公开出处）`，章节技术细节均绑定原始 arXiv / 官方代码与文档链接；卡片在移动端使用更紧凑的间距，小节内超过 3 题时默认只显示前 3 题，其余折叠。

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
