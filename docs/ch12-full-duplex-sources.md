# 第 12 章《全双工语音对话模型是怎么训出来的》来源索引与未核实清单

本文档用于后续维护第 12 章（`src/data/chapters/ch12-full-duplex.ts`）：记录各小节论断与来源编号的对应关系、未核实项清单，以及全部 44 条参考文献链接（42 个来源，其中 S25 与 S30 各附一条补充链接）。

> 说明：中文内容均为转述总结，非官方翻译；厂商自报数字（Thinking Machines、字节 Seed 等）未经独立复现；“编者解读”区块为本站观点，非论文结论。

---

## 1. 各小节论断与来源编号对应

| 小节 | 覆盖主题 | 主要来源编号 |
|---|---|---|
| 12.1 打电话 vs 对讲机 | 级联 / 半双工 / 全双工对比、人类轮次间隔约 230ms / 200ms、语言延迟约 600ms、流式不等于全双工 | S2, S3, S13, S14, S16, S27, S35 |
| 12.2 三条路线与模型全家福 | L0/L1/L2/L3 综述框架、16 个代表模型对照、Qwen-Omni 系列与实时 API 判断 | S1–S18, S22–S27, S35, S37, S39, S40, S41 |
| 12.3 地基：声音怎么变成 token | HuBERT 单元、Mimi 12.5Hz×8、单码本语义 token、双分辨率 5Hz/25Hz、codec-free | S1, S2, S3, S5, S12, S16, S22, S35 |
| 12.4 时间怎么排 | 并行多流 vs 分块交错（TDM）、5 种序列布局、内心独白与 Depth Transformer | S2, S3, S5, S6, S11, S20, S24, S26, S40 |
| 12.5 训练流水线 | 共性四阶段、8 家训练配方与参数冻结取舍、BayLing 使用 LLaMA-Factory | S2, S3, S5, S6, S11, S23, S25, S27, S35 |
| 12.6 双工数据从哪来 | A/B/C 三类数据、五种合成配方、Moshi/OmniFlatten/BayLing/D2/VoiceChat 构造细节 | S2, S3, S6, S11, S25, S26, S27, S28, S35, S37 |
| 12.7 状态 / 控制 token 与损失设计 | 13 个模型控制信号对照、Moshi 式 7、BayLing 加权 SFT/DPO、SALMONN-omni 负系数 think 损失 | S2, S4, S5, S6, S8, S9, S11, S12, S23, S24, S26, S27, S29 |
| 12.8 后训练（DPO / GRPO） | BayLing-Duplex、ASPIRin、DuplexPO 分解奖励、Window Likelihood、RL 三个陷阱 | S2, S3, S6, S11, S22, S24, S27, S29, S30, S30b, S31 |
| 12.9 怎么评 | Full-Duplex-Bench v1/v1.5/v2/v3、Easy Turn、HumDial、延迟参考点、realization gap | S1, S2, S5, S6, S14, S19, S22, S23, S27, S28, S32–S35, S37–S40 |
| 12.10 回到座舱 | 座舱重叠语音、自回声、第三方人声、工具调用通道、快慢分工、Qwen-Omni 实时 API 边界与编者建议 | S2, S6, S12, S22, S26, S27, S28, S33, S34, S38–S41 |
| 12.11 边界与参考文献 | 未核实项汇总与 44 条参考文献表 | S1–S42 |

---

## 2. 未核实 / 需谨慎对待清单

1. GPT-4o、Gemini Live、豆包线上模型的内部结构都没有公开；本章只按公开论文与官方资料写。
2. Seeduplex：只有官方博客，没有论文；训练数据与算法细节未公开；线上 A/B 数字均为官方自报。
3. Thinking Machines 的 Interaction Models：研究预览，博客中的对比数字为厂商自报，未经独立复现。
4. Qwen3.5-Omni 的“语义打断”如何训练：论文只在摘要与引言中提及，训练配方未公开。
5. Full-Duplex-Bench v3、FD-Bench（Peng 等）、Talking Turns：本站只通过综述和第三方对比表见到，没有读原文。Easy Turn 与 HumDial 的小时数与准确率来自综述与赛事页面摘要，没有逐一核对原文表格。
6. FLM-Audio / RoboEgo / NTPP：只读了摘要与方法概述，没有逐一核对论文里的具体数字。
7. L0 到 L3 分层、T×I×R 本体、五状态机，是 2026 年 6 月一篇综述预印本作者的分析框架，不是业界标准；该综述另有一个 EMNLP 2026 版本，本站只见到摘要片段。
8. 各论文的延迟、成功率协议不同，不要跨论文比较。
9. 本章没有覆盖：Kimi-Audio、MOSS-Speech 等其他路线；车端前端信号处理（AEC、阵列、声源定位）。

---

## 3. 参考文献总表（44 条）

| 编号 | 标题 | 链接 | 日期 |
|---|---|---|---|
| S1 | Generative Spoken Dialogue Language Modeling (dGSLM) | https://arxiv.org/abs/2203.16502 | 2022-03-30 |
| S2 | Moshi: a speech-text foundation model for real-time dialogue | https://arxiv.org/abs/2410.00037 | 2024-09-17 |
| S3 | Beyond Turn-Based Interfaces: Synchronous LLMs as Full-Duplex Dialogue Agents (SyncLLM) | https://arxiv.org/abs/2409.15594 | 2024-09-23 |
| S4 | Language Model Can Listen While Speaking (LSLM) | https://arxiv.org/abs/2408.02622 | 2024-08-05 |
| S5 | Freeze-Omni: A Smart and Low Latency Speech-to-speech Dialogue Model with Frozen LLM | https://arxiv.org/abs/2411.00774 | 2024-11-01 |
| S6 | MinMo: A Multimodal Large Language Model for Seamless Voice Interaction | https://arxiv.org/abs/2501.06282 | 2025-01-10 |
| S7 | Mini-Omni: Language Models Can Hear, Talk While Thinking in Streaming | https://arxiv.org/abs/2408.16725 | 2024-08-29 |
| S8 | Mini-Omni2: Towards Open-source GPT-4o with Vision, Speech and Duplex Capabilities | https://arxiv.org/abs/2410.11190 | 2024-10-15 |
| S9 | VITA: Towards Open-Source Interactive Omni Multimodal LLM | https://arxiv.org/abs/2408.05211 | 2024-08-09 |
| S10 | VITA-1.5: Towards GPT-4o Level Real-Time Vision and Speech Interaction | https://arxiv.org/abs/2501.01957 | 2025-01-03 |
| S11 | OmniFlatten: An End-to-end GPT Model for Seamless Voice Conversation | https://arxiv.org/abs/2410.17799 | 2024-10-23 |
| S12 | SALMONN-omni: A Codec-free LLM for Full-duplex Speech Understanding and Generation | https://arxiv.org/abs/2411.18138 | 2024-11-27 |
| S13 | Qwen2.5-Omni Technical Report | https://arxiv.org/abs/2503.20215 | 2025-03-26 |
| S14 | Qwen3-Omni Technical Report | https://arxiv.org/abs/2509.17765 | 2025-09-22 |
| S15 | Qwen3.5-Omni Technical Report | https://arxiv.org/abs/2604.15804 | 2026-04-17 |
| S16 | GLM-4-Voice: Towards Intelligent and Human-Like End-to-End Spoken Chatbot | https://arxiv.org/abs/2412.02612 | 2024-12-03 |
| S17 | Step-Audio: Unified Understanding and Generation in Intelligent Speech Interaction | https://arxiv.org/abs/2502.11946 | 2025-02-17 |
| S18 | Step-Audio 2 Technical Report | https://arxiv.org/abs/2507.16632 | 2025-07-22 |
| S19 | RoboEgo System Card: An Omnimodal Model with Native Full Duplexity | https://arxiv.org/abs/2506.01934 | 2025-06-02 |
| S20 | FLM-Audio: Natural Monologues Improve Native Full-Duplex Chatbots via Dual Training | https://arxiv.org/abs/2509.02521 | 2025-09-02 |
| S21 | NTPP: Generative Speech Language Modeling for Dual-Channel Spoken Dialogue via Next-Token-Pair Prediction | https://arxiv.org/abs/2506.00975 | 2025-06-01 |
| S22 | Fun-Audio-Chat Technical Report | https://arxiv.org/abs/2512.20156 | 2025-12-23 |
| S23 | Covo-Audio Technical Report | https://arxiv.org/abs/2602.09823 | 2026-02-10 |
| S24 | MiniCPM-o 4.5: Towards Real-Time Full-Duplex Omni-Modal Interaction | https://arxiv.org/abs/2604.27393 | 2026-04-30 |
| S25 | PersonaPlex: Voice and Role Control for Full Duplex Conversational Speech Models | https://arxiv.org/abs/2602.06053 | 2026-01-14 |
| S25b | NVIDIA PersonaPlex 项目页 | https://research.nvidia.com/labs/adlr/personaplex/ | 2026-01-15 |
| S26 | NemotronLabs VoiceChat: An Open Full-duplex Speech-to-Speech Model with Tool Calling Capabilities | https://arxiv.org/abs/2609.21967 | 2026-09-18 |
| S27 | BayLing-Duplex: Native Full-Duplex Speech Dialogue with a Single Autoregressive LLM | https://arxiv.org/abs/2606.14528 | 2026-06-12 |
| S28 | D2: High-Capability Full-Duplex Spoken Language Models from Half-Duplex Backbones | https://arxiv.org/abs/2610.17124 | 2026-10-12 |
| S29 | ASPIRin: Action Space Projection for Interactivity-Optimized Reinforcement Learning in Full-Duplex Speech Language Models | https://arxiv.org/abs/2604.10065 | 2026-04-11 |
| S30 | Decoupling Conversational Dynamics in Full-Duplex Spoken Models through Reinforcement Learning (DuplexPO) | https://arxiv.org/abs/2607.07148 | 2026-07-08 |
| S30b | DuplexPO 官方代码仓库 | https://github.com/LiYuxin44/DuplexPO_official | 2026（读取于 2026-12-10） |
| S31 | Integrate the Reward, Don't Sample It: Window Likelihood for Interruptions and Backchannels in Full-Duplex Speech Models | https://arxiv.org/abs/2610.35581 | 2026-10-26 |
| S32 | Full-Duplex-Bench: A Benchmark to Evaluate Full-Duplex Spoken Dialogue Models on Turn-taking Capabilities | https://arxiv.org/abs/2503.04721 | 2025-03-06 |
| S33 | Full-Duplex-Bench v1.5: Evaluating Overlap Handling for Full-Duplex Speech Models | https://arxiv.org/abs/2507.23159 | 2025-07-30 |
| S34 | Full-Duplex-Bench-v2: A Multi-Turn Evaluation Framework for Duplex Dialogue Systems with an Automated Examiner | https://arxiv.org/abs/2510.07838 | 2025-10-09 |
| S35 | A Survey of Full-Duplex Spoken Dialogue Systems: Architectural Hierarchy, Interaction Ontology, and Decision State Machine | https://arxiv.org/abs/2606.19453 | 2026-06-17 |
| S36 | Speaking While Listening: A Survey and Empirical Audit of Full-Duplex Spoken Dialogue Systems（EMNLP 2026，仅见摘要片段） | https://aclanthology.org/2026.emnlp-main.1126/ | 2026 |
| S37 | Easy Turn: Integrating Acoustic and Linguistic Modalities for Robust Turn-Taking in Full-Duplex Spoken Dialogue Systems | https://arxiv.org/abs/2509.23938 | 2025-09-28 |
| S38 | HumDial Challenge Track 2: Full-Duplex Interaction（仅赛事页面摘要） | https://aslp-lab.github.io/HumDial-Challenge/track2/description/ | 2026 |
| S39 | Introducing Seed Full-Duplex Speech LLM（Seeduplex，字节 Seed 官方博客） | https://seed.bytedance.com/en/blog/introducing-seed-full-duplex-speech-llm-attentive-listening-robust-interference-suppression-enabling-more-natural-interaction | 2026-04-09 |
| S40 | Interaction Models: A Scalable Approach to Human-AI Collaboration（Thinking Machines Lab） | https://thinkingmachines.ai/blog/interaction-models/ | 2026-05-11 |
| S41 | QwenCloud 文档：WebSocket interaction flow（Qwen-Omni-Realtime） | https://docs.qwencloud.com/api-reference/real-time-multimodal/interaction-process | 读取于 2026-12-10 |
| S42 | Qwen-Omni 系列的技术演进（第三方博客，仅作旁证，正文不引用其数字） | https://yuange250.github.io/2026/07/12/Qwen-Omni-Evolution/ | 2026-07-12 |
