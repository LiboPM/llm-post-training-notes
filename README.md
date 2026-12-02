# 大模型后训练实战图解手册（LLM Post-Training Atlas）

面向大模型后训练算法与系统工程师的**全中文交互式学习网站**，覆盖从 Token / Attention 筑基、SFT 端到端工程与原理、RL 闭环与 13 种前沿对齐算法（PPO / DPO 家族 / GRPO / DAPO / Dr.GRPO / GSPO / RLOO / REINFORCE++ / ReMax），到 GPU / 华为昇腾 NPU 软硬结合、Qwen2.5/Qwen3/Qwen-VL 目录逐文件解析及 vLLM 推理全细节。

本项目在设计时同时兼顾**深度学习查阅**与**技术短视频录制演示**：抽象概念配有**寓言故事导读**，内置 **15 组可步进/暂停/大屏展开的交互动图与工程工具**，并且全部字体与 KaTeX 资产均在本地打包，**中国大陆无 VPN 环境可流畅访问**。

---

## 核心特性

- **9 大章节 · 三层渐进难度**：每章均按 `入门` / `进阶` / `深入` 分层编排，支持按难度筛选与学习进度本地追踪（`localStorage`）。
- **寓言先行 + 数学推导 + 工程落地**：
  - 针对车端多模态座舱 Tool-Calling、Qwen2.5 / Qwen3 / Qwen2.5-VL 与华为 ModelArts / 昇腾 NPU（CANN / HCCL / HCCS / MindSpeed / verl + vLLM-Ascend）提供实战批注。
  - 所有近期前沿论文超参或硬件 SKU 差异均给出诚实边界与存疑说明。
- **15 组内嵌交互动图与工程沙盒**：
  - 注意力流动 & BPE 合并、SFT Loss Masking & Sequence Packing、Teacher Forcing 暴露偏差
  - verl/OpenRLHF 风格 RL 闭环（共卡 Sleep Mode / 分离异步）、PPO 裁剪曲率与梯度门控
  - GRPO / Dr.GRPO / DAPO 组内归一化动图、13 大 RL 算法对比筛选矩阵
  - ZeRO-1/2/3 & FSDP 显存分片、Ring All-Reduce 双阶段通信、SFT/RL 显存计算器（支持 910B/910C 与 NVIDIA 卡型）
  - Qwen 模型文件夹逐文件透视、`@huggingface/jinja` 驱动的 Qwen Chat Template 实时渲染与 Token 边界检查器
  - KV Cache 增长、PagedAttention 前缀共享、Speculative Decoding 投机采样验证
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
```

---

## 目录结构

```text
.
├── docs/                           # 架构、内容写作与部署文档
│   ├── architecture.md             # 前端架构与本地化资源设计
│   ├── content-guide.md            # 章节写作规范（寓言/分层/公式/存疑标注）
│   └── deploy.md                   # Vercel 与中国大陆自托管部署指南
├── public/
│   └── favicon.svg                 # 站点矢量图标
├── src/
│   ├── components/
│   │   ├── content/                # KaTeX、CodeBlock、FableCard、EngineeringNote、ChapterRenderer
│   │   ├── interactives/           # 15 个交互动图与工程工具组件 + AnimationStage 控制器
│   │   ├── layout/                 # AppShell、SearchModal (⌘K)、ThemeContext、ProgressContext
│   │   └── ui/                     # 基于 Radix UI + Tailwind v4 的基础 UI 原语
│   ├── data/
│   │   ├── chapters/               # ch1 ~ ch9 结构化章节内容与类型定义
│   │   ├── qwenTemplates.ts        # 真实 Qwen2.5 / Qwen3 Jinja 模板与座舱工具 Schema
│   │   └── rlAlgorithms.ts         # 13 种 RL/对齐算法与三大范式结构化数据
│   ├── pages/                      # HomePage、ChapterPage、LabsPage
│   ├── App.tsx                     # 轻量客户端路由与全局上下文装配
│   ├── index.css                   # Tailwind v4 主题变量与本地字体样式
│   └── main.tsx                    # 本地字体与 KaTeX CSS 引入入口
├── CHANGELOG.md                    # Keep a Changelog 格式版本记录
├── package.json                    # 版本 0.1.1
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

## 部署

本项目为纯前端静态站点（输出目录 `dist/`），可直接使用默认配置一键部署到 **Vercel**，也支持直接打包 `dist/` 部署至国内对象存储、Nginx 或企业内网服务器。详见 [docs/deploy.md](./docs/deploy.md)。

---

## 更新日志约定

每次改动请先在 [CHANGELOG.md](./CHANGELOG.md) 的 `## [Unreleased]` 下按 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范记录（`新增` / `变更` / `修复` 等）。发版时将 Unreleased 条目提升为新版本号并标注日期，再打对应 git tag。
