# 架构说明（Architecture）

本文档说明 **大模型后训练实战图解手册** 的前端技术选型、模块边界、交互舞台规范与无外网依赖实现策略。

---

## 1. 技术栈选型

| 层级 | 选型 | 选型理由 |
| --- | --- | --- |
| 构建工具 | Vite 8 + TypeScript 7 (`erasableSyntaxOnly`) | 冷启动与 HMR 极快，纯静态产出易于 Vercel 与内网托管 |
| UI 框架 | React 19 + Tailwind CSS v4 + Radix UI (shadcn/ui 风格) | 高对比度响应式设计，无障碍弹窗/切换原语完备 |
| 数学公式 | `katex`（构建时打包进本地 CSS & 字体） | 渲染速度远超 MathJax，纯离线无外网请求 |
| 模板沙盒 | `@huggingface/jinja` | 直接在浏览器端精确解析执行官方 Qwen2.5 / Qwen3 Jinja `chat_template` |
| 静态检查 | `tsc -b` + `oxlint` | 毫秒级类型与语法校验（如拦截单反斜杠 LaTeX 转义错误） |

---

## 2. 核心架构分层

### 2.1 数据驱动的内容模型 (`src/data/`)

所有课程内容均以强类型结构化块（`ContentBlock`）存储，而非散落的硬编码 JSX：
- `fable`: 寓言导读卡片，先建立直觉心智模型
- `prose`: 支持行内 `$LaTeX$`、`` `code` `` 与 `**加粗**` 的轻量解析文本段落
- `math`: 块级 KaTeX 公式框与符号注解
- `bullets` / `table` / `code`: 工程对比表、要点列表与可复制代码框
- `callout`: 四类情景批注（`cockpit` 车端多模态、`ascend` 昇腾 NPU、`warning` 踩坑警告、`uncertain` 版本存疑）
- `interactive`: 通过 `InteractiveId` 延迟/按需映射到真实交互组件
- `algorithm`: 第 6 章专用算法卡片，统一呈现直觉、公式、伪代码、优缺点与适用场景

这种设计让 **全站搜索 (`SearchModal`)**、**难度过滤 (`入门 / 进阶 / 深入`)** 与 **学习进度追踪 (`ProgressContext`)** 可以用统一逻辑自动化驱动全部 9 个章节。

### 2.2 统一动画舞台 (`AnimationStage`)

所有过程演示型组件均包裹在 `src/components/interactives/AnimationStage.tsx` 中，提供一致体验：
- **播放控制**：播放 / 暂停、上一步、下一步、重置、三档倍速（`0.6x` / `1x` / `1.6x`）
- **步进导航**：点击任意步骤胶囊直接跳转关键帧
- **录制剧场模式 (`演示大屏`)**：右上角一键弹窗最大化舞台，搭配顶栏`演示模式`（隐藏左右导航栏），方便录制 16:9 教学/宣传短视频。

### 2.3 中国大陆无 VPN 兼容策略

1. `index.html` 与 `src/index.css` 严禁引入 `fonts.googleapis.com`、`cdn.jsdelivr.net`、`unpkg.com` 等外部域名。
2. 字体通过 `@fontsource-variable/noto-sans-sc`、`@fontsource/inter`、`@fontsource/jetbrains-mono` 在 `src/main.tsx` 引入，由 Vite 按需切分 WOFF2 子集（`unicode-range`）打入 `dist/assets/`。
3. KaTeX CSS 与配套 `.woff2`/`.ttf` 字体同样经 `src/index.css` 的 `@import "katex/dist/katex.min.css"` 完整内联/复制进本地 `dist/`。
4. Qwen Chat Template 沙盒使用 `@huggingface/jinja` 在本地浏览器内存中运行，无需调用远端 Hugging Face Hub API。

## 主题系统

- 默认主题为**白天（浅色）模式**，不读取 `prefers-color-scheme`。
- `ThemeContext.tsx` 仅在用户主动点击主题开关时，把选择写入 `localStorage`（键 `llm-pt-theme-v2`）。
- `index.html` 内联脚本在首屏前检查该键，仅当值为 `dark` 时给 `<html>` 加 `dark` 类，避免闪烁。
- 新增组件时请同时写浅色与 `dark:` 样式，并以浅色为设计基准。
