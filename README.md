# 大模型后训练实战图解手册（LLM Post-Training Atlas）

面向大模型后训练算法与系统工程师的**全中文交互式学习网站**，覆盖从 Token / Attention 筑基、SFT 端到端工程与原理、RL 闭环与 13 种前沿对齐算法（PPO / DPO 家族 / GRPO / DAPO / Dr.GRPO / GSPO / RLOO / REINFORCE++ / ReMax），到 GPU / 华为昇腾 NPU 软硬结合、Qwen2.5/Qwen3/Qwen-VL 目录逐文件解析、vLLM 推理全细节、System One 判断模型（Jev / Laya / NanoJev / RLCD 与概率校准），以及 **LLaMA-Factory SFT 到 verl v0.10.0（V1）分布式 RL 两大工业框架端到端流水线**。

本项目在设计时同时兼顾**深度学习查阅**与**技术短视频录制演示**：抽象概念配有**寓言故事导读**，内置 **37 组可步进/暂停/大屏展开的交互动图与工程工具**，并且全部字体与 KaTeX 资产均在本地打包，**中国大陆无 VPN 环境可流畅访问**。

---

## 核心特性

- **14 大章节 · 三层渐进难度**：每章均按 `入门` / `进阶` / `深入` 分层编排，支持按难度筛选与学习进度本地追踪（`localStorage`）。
- **第 1 章零基础友好（v0.6.0）**：按“寓言 → 手算小例子 → 公式 → 可运行代码”的顺序，从“文字接龙”讲起：1.2 补全 Embedding（Token ID 为何没有含义、查表、余弦相似度、训练与权重共享），1.3 改写为十级台阶（词袋与 RNN 的局限、注意力圆桌会议、Q/K/V 三词手算、√d 缩放、因果掩码、多头与 GQA、位置编码与 RoPE 四小步、Transformer Block 组装、一句话完整走一遍）；所有数字由 `pnpm verify:ch1` 校验。
- **寓言先行 + 数学推导 + 工程落地**：
  - 第 11 章将 **LLaMA-Factory（SFT/LoRA 合并导出）** 与 **verl v0.10.0 V1（Single-Controller / TransferQueue / AgentLoop / Hybrid Engine）** 串联成完整实战跑道，附 ≤0.9 旧版对照框与 8×A800 集群实测记录，并严格区分“已验证 / 源码推断 / 未验证（含昇腾生态）”。
  - 第 12 章《**全双工语音对话模型是怎么训出来的**》从“对讲机 vs 电话”寓言讲起，系统拆解 L0/L1/L2 三条路线与 16 个代表模型对照、语音 codec 与帧率、并行多流（Moshi）与分块交错（SyncLLM / OmniFlatten / MiniCPM-o 4.5）序列布局、四阶段训练流水线、双通道数据与五种合成配方、控制 token 与加权损失、2026 年面向时机的 DPO / GRPO（BayLing-Duplex、ASPIRin、DuplexPO、WL、D2）、Full-Duplex-Bench 全家评测，以及与车端 omni 座舱 Agent 的关联；全部论断标注来源，未核实项集中列在 12.11。
  - 第 13 章《**多 Token 预测（MTP）：从训练提前规划到推理内置草稿**》从下棋寓言讲起，对比 Meta 2024 并行多头与 DeepSeek-V3 顺序式 MTP 模块，拆解训练期提前规划与“用完即丢”特性、推理期内置草稿头投机解码与加速比公式、vLLM / SGLang 官方开启方式，以及 Hugging Face 核实的 `Qwen/Qwen4-35B-A3B` 12-07 MTP 权重更新实例。
  - 第 14 章《**Sophon-Realtime v2 复现：把主干换成 Qwen4**》从直播间主播与耳麦导播寓言讲起，零基础六级台阶拆解 16 kHz、Fbank（128 维，补零 1008 帧）、125–131×1024 编码器、62/63 帧拼 2048 维与单 Linear 切两半 SwiGLU 投影器（Qwen3.8 约 75.5M / Qwen4 约 50.3M），图解同权重双路 KL 蒸馏与占位符替换，并给出把主干从 Qwen3.8-27B 换为 Qwen4-35B-A3B 的 6 项核心改动、六步训练路线与一手核实边界。
  - 针对车端多模态座舱 Tool-Calling、Qwen2.5 / Qwen3 / Qwen2.5-VL 与华为 ModelArts / 昇腾 NPU（CANN / HCCL / HCCS / MindSpeed / verl + vLLM-Ascend）提供实战批注。
  - 所有近期前沿论文超参或硬件 SKU 差异均给出诚实边界与存疑说明。
- **37 组内嵌交互动图与工程沙盒**：
  - 第 1 章零基础系列（v0.6.0 新增）：BPE 合并逐步演算、Embedding 查表与词语地图、注意力手算逐步演示（小猫 喝 牛奶）、RoPE 旋转表盘、一句话穿过整个 Transformer
  - 注意力流动 & BPE 合并、SFT Loss Masking & Sequence Packing、Teacher Forcing 暴露偏差
  - verl/OpenRLHF 风格 RL 闭环（V1 十步共卡 Sleep & Two-Phase Wake / 分离异步）、PPO 裁剪曲率与梯度门控
  - GRPO / Dr.GRPO / DAPO 组内归一化动图、13 大 RL 算法对比筛选矩阵
  - ZeRO-1/2/3 & FSDP 显存分片、Ring All-Reduce 双阶段通信、SFT/RL 显存计算器（支持 910B/910C 与 NVIDIA 卡型）
  - Qwen 模型文件夹逐文件透视、`@huggingface/jinja` 驱动的 Qwen Chat Template 实时渲染与 Token 边界检查器
  - KV Cache 增长、PagedAttention 前缀共享、Speculative Decoding 投机采样验证、MTP 内置草稿与加速比模拟器
  - System One 原语（Choice / Score / Noul）、Reliability Diagram 温度缩放校准实验室、座舱“先判后调”门控防线、三类 RLCD 训练闭环对比
  - SFT → RL 端到端串联总图与 4 大衔接断口排查、LLaMA-Factory 6 层数据与 Mask 放大镜、verl V1 `_step_once` 十步时序与旧版对照、Hybrid Engine 两阶段唤醒 CUDA IPC 同步
  - 全双工对讲机 vs 电话时间线、5 种全双工序列布局可视化、双通道对话合成器（含只改时机的 DPO 负样本）、7 家代表模型训练流水线浏览器
  - Sophon-Realtime v2 音频全链路维度计算器、SwiGLU 结构与 SiLU/ReLU 曲线对比、同权重双路 KL 蒸馏图、占位符替换与 Qwen4 n-gram 警示
- **面试专区（v0.2.0 新增，v0.4.0 扩展至 86 题）**：面向大模型算法 / 后训练岗的 **86 道面试题**，按 7 大主题分组，支持公司 / 难度 / 主题 / 高频筛选与全文检索；每题给出口述版与深入版答案、常见追问、踩坑点与回链章节。
  - **出处可核**：题目来源于公开面经（牛客、知乎 / CSDN 博客、面经聚合站、公开 GitHub 题库），逐条登记链接与来源性质；无法对应到单篇原帖的标注为 `综合整理`，不编造来源。
  - **手撕代码 8 道**：注意力（MHA/GQA）、RoPE、RMSNorm、带 loss mask 的交叉熵、Top-p 采样、KV Cache 解码、GRPO Loss、LoRA Linear，全部由 `scripts/verify_interview_code.py` 与 PyTorch 官方算子对拍校验。
  - **公司面经概览**：字节 / 阿里 / 腾讯三家的轮次与考察重点整理，页面显著标注“整理自公开帖子，不代表官方流程”。
- **面经融入章节（v0.3.0）**：每个知识点小节末尾内嵌可折叠的“面经”卡片（题目 + 公司/难度/高频标签，点击看口述版，再跳转题库看深入版/追问/踩坑）；章末有“本章相关面经”清单与本机已看进度；页头开关可一键隐藏内嵌卡片（会被记住）；题库页可回到手册中的出处小节。
- **Anthropic 工程技术点（v0.5.0 新增，独立页面 `/anthropic`）**：按发布时间（新到旧）以时间线收录 Anthropic 工程博客（Team = Engineering）**30 篇**文章（2024-09-19 至 2026-11-25，数据截至 2026-12-05）的中文技术点，每条含技术点标题、发布日期、**原文英文标题与 `/research/<slug>` 原文链接**、一句话核心、3–6 条技术要点与标签；支持按 8 个一级标签（可多选）与年份筛选、页内关键词过滤，并接入 `⌘K` 全站搜索（结果带“Anthropic 工程”标记，与章节区分）。
  - **转述总结，非官方翻译**：数字与结论只取自原文；“与后训练 / Agent 的关联”是本站编者的理解，在页面上以“编者解读”明确标注，避免误认为 Anthropic 的观点。
  - **延伸阅读（仅引用）**：页面底部有第三方《Claude Code 完全指南 V2》（作者 bcefghj，未声明许可证）的引用卡，含中文摘要与章节清单；**不复制、不改写、不镜像其内容，也不链接任何源码仓库**。
  - 入口：侧边栏、首页链接卡、第 11 章末尾的“延伸阅读”卡。数据放在 `src/data/anthropic/posts.ts`，新增方法见下文；`pnpm verify:anthropic` 校验字段与排序。
- **录制演示友好**：默认白天（浅色）主题，可一键切换深色并记住你的选择、顶部`演示模式`（一键收起侧边栏聚焦主内容）、每组动图支持`演示大屏`弹窗与倍速控制。
- **100% 本地资产构建**：使用 `@fontsource-variable/noto-sans-sc`、`@fontsource/inter`、`@fontsource/jetbrains-mono` 与 `katex` 本地打包，无任何 Google Fonts 或外部 CDN 运行时请求。

---

## 本地运行

### 环境要求
- Node.js `>= 20`（推荐 `22.x`）
- `pnpm`（推荐）或 `npm`

### 启动步骤

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地开发服务器（默认监听 http://localhost:43123）
pnpm dev

# 3. 生产构建与类型检查
pnpm build

# 4. 代码静态检查
pnpm lint

# 5. 本地预览生产构建产物
pnpm preview

# 6. 内容校验（Python 脚本需 numpy；PyTorch 对拍部分需本地 PyTorch）
pnpm verify:ch1 && pnpm verify:interview && pnpm verify:jev && pnpm verify:frameworks && pnpm verify:fullduplex && pnpm verify:mtp && pnpm verify:sophon && pnpm verify:anthropic
```

---

## 目录结构

```text
.
├── docs/                           # 架构、内容写作与部署文档
│   ├── architecture.md             # 前端架构与本地化资源设计
│   ├── ch12-full-duplex-sources.md # 第 12 章参考文献、未核实项与论断来源索引
│   ├── ch13-mtp-sources.md         # 第 13 章 MTP 参考文献与 Qwen4-35B-A3B 核实记录
│   ├── ch14-sophon-sources.md      # 第 14 章 Sophon-Realtime v2 换主干 Qwen4 来源与核实记录
│   ├── content-guide.md            # 章节写作规范（寓言/分层/台阶式零基础写作/公式/存疑标注）
│   ├── beginner-audit.md           # 第 2~11 章新手视角审计报告（缺口、严重度与修复建议）
│   └── deploy.md                   # Vercel 与中国大陆自托管部署指南
├── public/
│   └── favicon.svg                 # 站点矢量图标
├── src/
│   ├── components/
│   │   ├── content/                # KaTeX、CodeBlock、FableCard、EngineeringNote、ChapterRenderer
│   │   ├── interactives/           # 37 个交互动图与工程工具组件 + AnimationStage 控制器
│   │   ├── layout/                 # AppShell、SearchModal (⌘K)、ThemeContext、ProgressContext
│   │   └── ui/                     # 基于 Radix UI + Tailwind v4 的基础 UI 原语
│   │   ├── interview/              # 面试专区卡片组件（QuestionCard、SourceBadges、InlineInterview、ChapterInterviewList）
│   │   └── anthropic/              # Anthropic 页面组件（AnthropicLinkCard、GuideReferenceCard）
│   ├── data/
│   │   ├── anthropic/              # Anthropic 工程技术点（types.ts、posts.ts、search.ts、guide.ts）
│   │   ├── chapters/               # ch1 ~ ch14 结构化章节内容、ch1-examples.ts（第 1 章玩具数据）与 code/ 可运行示例
│   │   ├── interview/              # 面试题库
│   │   │   ├── questions/          # 按主题分文件的 86 道面试题
│   │   │   ├── code/               # 8 道手撕题的 PyTorch 参考实现（.py 单一来源）
│   │   │   ├── placement.ts        # 题目 / 手撕题在章节小节中的内嵌位置
│   │   │   ├── sources.ts          # 全部公开面经来源登记表
│   │   │   ├── companies.ts        # 字节 / 阿里 / 腾讯面经概览
│   │   │   ├── coding.ts           # 手撕题元数据（经由 ?raw 引入 .py 源码）
│   │   │   └── types.ts            # 题库类型与章节链接的编译期校验
│   │   ├── qwenTemplates.ts        # 真实 Qwen2.5 / Qwen3 Jinja 模板与座舱工具 Schema
│   │   └── rlAlgorithms.ts         # 13 种 RL/对齐算法与三大范式结构化数据
│   ├── pages/                      # HomePage、ChapterPage、LabsPage、AnthropicPage、Interview* 四页
│   ├── App.tsx                     # 轻量客户端路由与全局上下文装配
│   ├── index.css                   # Tailwind v4 主题变量与本地字体样式
│   └── main.tsx                    # 本地字体与 KaTeX CSS 引入入口
├── scripts/
│   ├── verify_anthropic_posts.mjs  # Anthropic 技术点数据校验（日期、原文 URL、标题、标签、排序）
│   ├── verify_ch1_examples.mjs     # 第 1 章手算数字、交互数据、KaTeX 严格渲染与标点校验
│   ├── verify_ch1_examples.py      # 第 1 章 BPE / Embedding / Attention / RoPE / Block 示例校验（可选 PyTorch 对拍）
│   ├── verify_frameworks_demo.py   # 第 11 章 LF Mask/Neat Packing 与 verl GRPO/均衡本地校验
│   ├── verify_fullduplex_demo.py   # 第 12 章全双工双通道数据合成与 DPO 负样本校验（Python + TS 对拍）
│   ├── verify_interview_code.py    # 手撕代码与 PyTorch 官方算子对拍校验
│   ├── verify_interview_placement.mjs  # 面经内嵌位置表校验（题目全覆盖、锚点存在）
│   ├── verify_jev_demo.py          # 第 10 章 Jev/Laya 概率校准与公式代码自检
│   ├── verify_mtp.mjs              # 第 13 章 MTP 加速比公式、KaTeX 严格渲染与标点校验
│   └── verify_sophon.mjs           # 第 14 章音频维度/SwiGLU 公式、KaTeX 严格渲染与标点校验
├── CHANGELOG.md                    # Keep a Changelog 格式版本记录
├── package.json                    # 版本 0.9.1
├── vercel.json                     # Vercel SPA 路由 fallback 配置
└── vite.config.ts                  # Vite + Tailwind CSS v4 + 路径别名配置
```

---

## 如何新增一个章节

1. 在 `src/data/chapters/` 下新建章节文件，例如 `ch10-eval-safety.ts`，导出满足 `Chapter` 接口（定义于 `src/data/chapters/types.ts`）的对象，按 `入门`、`进阶`、`深入` 编写 `sections`。
2. 如需配套新的交互动图，在 `src/components/interactives/` 中使用 `<AnimationStage />` 开发组件，并在 `types.ts` 的 `InteractiveId` 与 `InteractiveRegistry.tsx` 中注册。
3. 在 `src/data/chapters/index.ts` 的 `CHAPTERS` 数组中引入并导出新章节；侧边栏导航、学习进度总节数、`⌘K` 全站搜索及首页路线图均会自动同步收录。
4. 运行 `pnpm build && pnpm lint` 确保类型、LaTeX 转义与语法检查通过。

详细写作体例请查阅 [docs/content-guide.md](./docs/content-guide.md)。

---

## 如何新增一道面试题

1. **先登记来源**：在 `src/data/interview/sources.ts` 中新增一条 `InterviewSource`，填写 `company`、`platform`、原始 `url`、页面上可见的日期原文（`dateNote`，牛客只显示“05-02”就照抄“05-02（未标年份）”）以及来源性质 `kind`（`亲历帖` / `聚合站整理` / `汇总统计` / `GitHub 题库` / `岗位描述`）。若该页面是另一条来源的转载，在 `DUPLICATE_OF` 中登记，避免虚高“高频”计数。
2. **写题目**：在 `src/data/interview/questions/` 对应主题文件中追加一个 `InterviewQuestion`：
   - `spoken` 是 30~60 秒能讲完的口述版，`deep` 是分段展开的深入版（支持 `$公式$`、`` `代码` ``、`**加粗**`，LaTeX 反斜杠需双写）。
   - `sources` 填来源 id 数组；**没有确切出处就留空数组**，页面会自动显示“综合整理（无单一公开出处）”，**不要编造链接**。
   - `related` 填 `章节 slug#小节 id`，类型 `SectionRef` 会在编译期校验链接是否存在；`interactive` 可复用现有动图，`codeRef` 可关联手撕题。
   - 结论依版本 / 实现而异或学界尚无定论时，写入 `uncertain`，页面会渲染成独立的“存疑与边界”区块。
3. **新增手撕题**：把参考实现写到 `src/data/interview/code/<name>.py`，在 `scripts/verify_interview_code.py` 中补一个与 PyTorch 官方算子对拍的检查，再到 `src/data/interview/coding.ts` 用 `?raw` 引入并补充考点、复杂度与追问。
4. **决定它在手册里出现在哪**：在 `src/data/interview/placement.ts` 的 `QUESTION_PLACEMENTS` 中给新题 id 填 1 个（确实横跨两个知识点时才填 2 个）最贴切的 `章节 slug#小节 id`。`related` 是“扩展阅读”，可以宽；`placement` 是“这道题直接考的知识点”，要窄。手撕题同理填 `CODING_PLACEMENTS`。
5. 运行 `pnpm build && pnpm lint && pnpm verify:interview && pnpm verify:jev && pnpm verify:frameworks && pnpm verify:ch1`（PyTorch 校验需本地 CPU/GPU PyTorch）确保全部通过。新题会自动进入筛选器、统计数字、`⌘K` 搜索、对应小节的内嵌卡片与章末清单。

---

## 如何新增一条 Anthropic 工程技术点

1. 在 `src/data/anthropic/posts.ts` 的 `ANTHROPIC_POSTS` 数组**最前面**插入一条 `AnthropicPost`（数组必须按 `date` 新到旧排列）。字段、取值与写作红线见 [docs/content-guide.md](./docs/content-guide.md) 第 6 节。
2. `url` 必须是原文的 canonical 链接 `https://www.anthropic.com/research/<slug>`（`/engineering/<slug>` 会 308 跳转到它），`slug` 与链接末段一致；标题 / 日期 / 数字只取自原文。
3. 运行 `pnpm verify:anthropic`（需 Node 22.18+），再运行 `pnpm build && pnpm lint`。新条目会自动进入时间线、筛选器计数、`⌘K` 搜索与首页 / 侧边栏 / 第 11 章末尾卡片上的篇数。

---

## 部署

本项目为纯前端静态站点（输出目录 `dist/`），可直接使用默认配置一键部署到 **Vercel**，也支持直接打包 `dist/` 部署至国内对象存储、Nginx 或企业内网服务器。详见 [docs/deploy.md](./docs/deploy.md)。

---

## 更新日志约定

每次改动请先在 [CHANGELOG.md](./CHANGELOG.md) 的 `## [Unreleased]` 下按 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范记录（`新增` / `变更` / `修复` 等）。发版时将 Unreleased 条目提升为新版本号并标注日期，再打对应 git tag。
