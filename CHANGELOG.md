# 更新日志（Changelog）

本文件遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范记录版本变更，版本号遵循语义化版本（Semantic Versioning）。

## [Unreleased]

- 计划扩充：多轮 Agentic RL 环境沙盒模拟器、Qwen3-VL 视频时序 M-RoPE 交互示意图、章节小测验题库。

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
