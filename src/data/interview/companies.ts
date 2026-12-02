import type { CompanyReport } from './types'

/**
 * 按公司整理的“面经概览”。
 * 全部内容来自公开帖子的**题面转述**，不含任何内部信息；
 * 轮次与考点只代表这些帖子的样本，不代表该公司的统一流程或题库。
 */
export const COMPANY_REPORTS: CompanyReport[] = [
  {
    slug: 'bytedance',
    name: '字节跳动',
    tag: '字节',
    teams: ['Seed（基础模型 / 多模态）', '豆包（AI 应用与 Agent）', '各业务线后训练 / 多模态算法', 'TikTok 大模型算法'],
    rounds: [
      {
        title: '一面：项目 + RL 八股 + 手撕',
        items: [
          '实习/项目深挖：业务 pipeline、数据怎么来、你负责哪一部分、收益怎么量化',
          'SFT 与 RL 的本质区别、何时从 SFT 转 RL、长 CoT 数据怎么构造',
          'PPO / GRPO 的区别与适用场景，KL 位置为何不同、k3 KL 的优势',
          'Attention 为何除以 √d_k、Self-Attention 公式、MHA 与单头计算量',
          'LoRA 原理与两个低秩矩阵的维度关系',
          '手撕：交叉熵 + Softmax、Self-Attention/MHA；另有一道常规算法题（Word Break 变种、接雨水、二叉搜索树数量等）',
        ],
        sources: ['by-nc-1', 'by-nc-2', 'by-ms-1', 'by-ml-1', 'by-nc-4'],
      },
      {
        title: '二面：算法深挖 + Agentic RL',
        items: [
          'GRPO 公式推导、为什么 clip 之后还要取 min、组内归一化细节',
          'DAPO / GSPO 具体改了什么；MoE 下 rollout 与训练路由不一致的成因与解法',
          'rollout 长尾导致 GPU 利用率低的工程解法',
          'Agentic RL：过程奖励如何设计、轨迹级 reward 如何分配到 token',
          'DeepSeek-R1 的奖励设计与分阶段训练',
          '聊最近读的论文、harness / skill / memory 这类较新的 Agent 概念',
        ],
        sources: ['by-mst-1', 'by-nc-3', 'by-nc-4', 'by-nc-6', 'by-rp-1'],
      },
      {
        title: '三面：业务落地 + 开放题',
        items: [
          '如何把 RL 真正做到你当前的业务上，而不是复述论文',
          '多轮对话的 reward 怎么设计，何时用模型奖励、何时用规则奖励',
          '如何避免奖励坍缩与 reward hacking；长对话如何保持上下文记忆',
          '部分面经三面仍会再手撕一次 MHA',
        ],
        sources: ['by-nc-3', 'by-nc-4', 'by-nc-5'],
      },
    ],
    focus: [
      { label: 'RL 深度', detail: '多篇面经都显示：只背结论不够，要能从公式、优化目标和训练过程解释 PPO/GRPO/DAPO/GSPO 的取舍。' },
      { label: '数据工程', detail: '数据合成、清洗、配比、去重、Bad Case 回流出现频率很高，TikTok 方向甚至整场围绕数据。' },
      { label: '手撕强度', detail: 'MHA 与交叉熵几乎是必考；通常还会额外加一道 LeetCode 中等题。' },
      { label: 'Agent 与多模态', detail: 'Agentic RL、工具调用、harness/memory，以及 Qwen-VL / 多模态幻觉等问题在相关岗位高频出现。' },
    ],
    codingTasks: [
      '手撕 MHA（多篇面经重复出现，个别帖子两轮都考）',
      '手撕交叉熵 + Softmax、response-only SFT loss、temperature sampling',
      'LeetCode：Word Break 变种、接雨水（含二维）、编辑距离、最长无重复子串、二叉搜索树数量',
    ],
    tips: [
      '准备一条完整的“数据 → 训练 → 后训练 → 评测”链路叙述，并能在任意一环被追问时展开。',
      '把 MHA 和交叉熵练到可以边写边讲清每一步的形状变换。',
      '投递前确认岗位方向：有面经显示投多模态岗同样被深挖 RL 八股。',
    ],
    caveats: [
      '以上均为公开帖子的题面转述，不同 BU、不同面试官差异很大。',
      '部分帖子带有培训机构引流性质，题目本身可信度较高，但不宜据此推断“全公司高频”。',
      '牛客列表页常只显示“月-日”而不显示年份，本站来源表中如实标注，未补年份。',
    ],
    sources: ['by-nc-1', 'by-nc-2', 'by-nc-3', 'by-nc-4', 'by-nc-5', 'by-nc-6', 'by-nc-7', 'by-nc-8', 'by-ms-1', 'by-ms-2', 'by-ml-1', 'by-ml-2', 'by-ml-3', 'by-mst-1', 'by-mds-1', 'by-mds-2', 'by-rp-1', 'x-keep-1', 'x-keep-2'],
  },
  {
    slug: 'alibaba',
    name: '阿里巴巴',
    tag: '阿里',
    teams: ['通义实验室（大语言模型）', '千问 C 端算法', '阿里云 / AI Infra 与 Agentic RL', '淘天、阿里国际等业务线'],
    rounds: [
      {
        title: '一面：模型理解 + 结构对比 + 手撕',
        items: [
          '项目深挖，尤其是用过 Qwen 的落地效果与选型理由',
          'Qwen 相比 LLaMA / DeepSeek 的结构差异；超长上下文业界与 Qwen 的做法',
          'MoE 相比 Dense 的训练难点、DeepSeekMoE 的创新点',
          '缓解幻觉的思路；RLHF 流程，并写出 PPO 与 DPO 的 Loss 表达式',
          '手撕：Transformer Encoder；LeetCode 152 乘积最大子数组',
        ],
        sources: ['al-163', 'al-csdn-1', 'al-ms-3'],
      },
      {
        title: '二面：训练与推理优化',
        items: [
          'LoRA 原理；DeepSpeed ZeRO-1/2/3 各优化了什么',
          'FP16 / BF16 / FP32 / INT8 的区别与选择',
          '显存不足还有哪些优化手段；FlashAttention 的原理',
          'DeepSeek 的 MLA 与 DeepSeekMoE',
          '手撕：LeetCode 200 岛屿数量',
        ],
        sources: ['al-163', 'al-csdn-1'],
      },
      {
        title: '三面 / 主管面：开放题与意向',
        items: ['你认为 Qwen 目前还有哪些问题', '你觉得大模型的上限在哪里', '职业选择与意向沟通'],
        sources: ['al-163', 'al-csdn-1'],
      },
      {
        title: '另一类样本：RL / Agent 方向深挖（阿里云、国际、千问 C 端等）',
        items: [
          '为什么选 GRPO、优化目标与数学原理；奖励函数设计；如何判断 RL 训练质量',
          'PPO 中 clip 的作用，A>0 与 A<0 时分别哪一侧生效；GSPO 与 DAPO',
          '什么是训推不一致，在 MoE RL 中有什么影响',
          'On-policy / off-policy 与 online / offline 的区别',
          '多轮 Agent 的 reward 设计：工具调用失败、参数错误、截断轨迹如何计分',
          'GRPO 组内全对/全错时如何获得学习信号',
          '手撕：agent loop 伪代码、DPO/GRPO Loss 伪代码、接雨水',
        ],
        sources: ['al-ms-1', 'al-nc-1', 'al-nc-2'],
      },
    ],
    focus: [
      { label: '白板手算', detail: '有汇总帖统计显存占用手算、RoPE 推导、KV Cache 计算出现频繁；阿里系偏好“现场算一遍”。' },
      { label: '结构细节', detail: 'LoRA、KV Cache、RoPE、RMSNorm、GQA、PagedAttention 等结构与推理考点密集。' },
      { label: 'Agentic RL', detail: '阿里云与国际业务线的面经里，多轮 Agent 的奖励设计、过程奖励、user simulator 过拟合等问题反复出现。' },
      { label: '工程优化', detail: '通义二面明显偏底层：ZeRO、精度选择、FlashAttention、显存优化。' },
    ],
    codingTasks: [
      '手撕 Transformer Encoder / 多头自注意力',
      '手撕 DPO、GRPO Loss（可伪代码）、agent loop 伪代码',
      'LeetCode：152 乘积最大子数组、200 岛屿数量、接雨水、最长无重复子串、1143 最长公共子序列',
    ],
    tips: [
      '准备“白板版”推导：Attention 复杂度、RoPE、KV Cache 显存、Adam 混合精度显存账本。',
      '能讲清 Qwen 的具体做法比泛泛谈开源模型更加分，但不要编造版本细节，不确定就说以模型卡为准。',
      '搜广推相关部门（如阿里妈妈）仍可能考 MMOE/PLE、DIN/DIEN。',
    ],
    caveats: [
      '“LoRA 55 次、KV Cache 48 次”等频次来自某篇汇总帖作者的统计，本站未独立复核，仅供参考。',
      '网易号《通义实验室》一文与 CSDN 的三轮面经内容几乎一致，疑为同一篇的转载，不应算作两份独立证据。',
    ],
    sources: ['al-163', 'al-csdn-1', 'al-nc-1', 'al-nc-2', 'al-ms-1', 'al-ms-2', 'al-ms-3', 'al-csdn-2', 'x-keep-2'],
  },
  {
    slug: 'tencent',
    name: '腾讯',
    tag: '腾讯',
    teams: ['混元大模型（含多模态 / Agentic Model 方向）', 'CSIG 业务后训练', '元宝 / AI 应用与 Agent', 'WXG、PCG 等业务线'],
    rounds: [
      {
        title: '一面：基础组件 + 多模态 + 推理',
        items: [
          '位置编码演进：从绝对位置编码到 RoPE 及后续优化方向',
          '视频 VLM 如何处理视频：帧采样、时序建模、去冗余；图片与视频输入的编码差异',
          '超大分辨率图片与长文档的适配难点、图像压缩与文档结构化',
          '推理超参：Top-k、Top-p、Temperature、Beam Search、Thinking Mode',
          'SFT 与 RL 的核心特性及各自的业务落地场景；完整数据 Pipeline 与数据飞轮',
          '稀疏 Attention 原理与训练/推理开销变化；量化方法及其对精度、速度、显存的影响',
          '手撕：MHA（另有面经考连续数组最大和、搜索旋转数组、无重复字符最长子串）',
        ],
        sources: ['tx-mst-1', 'tx-nc-1', 'tx-nc-2', 'tx-csdn-1'],
      },
      {
        title: '二面：RL 细节 + 系统 + 归因',
        items: [
          'RL 训练核心监控指标：熵值、KL Loss、各类 reward 的意义',
          'KV Cache 原理、复用机制与显存优化；vLLM 与 SGLang 的加速机制差异',
          'PPO 与 GRPO 的完整细节、训练开销与适用场景；Actor / Critic / Reward Model 的分工',
          'RL 三核心：重要性采样、优势裁剪、KL 约束的作用',
          'PPO、DPO、原版 GRPO 与 Dr.GRPO 的对比；奖励分值扎堆、区分度不足怎么办',
          'ZeRO-1/2/3 的区别；用 ZeRO-3 微调大模型时单卡显存估算',
          'VLM 全流程训练阶段；业务指标上涨的归因方法',
        ],
        sources: ['tx-mst-1', 'tx-nc-1', 'tx-csdn-1', 'tx-csdn-2'],
      },
      {
        title: 'Agent / AI 应用方向（元宝、CSIG 等）',
        items: [
          '自研 Agent 循环而不用现成框架的考量；ReAct、Plan-and-Execute、Reflection 的差异',
          '单 Agent runtime loop、上下文与工具管理、tool / skill / subagent 的边界',
          '上下文压缩的层级与触发时机，为什么不直接依赖检索',
          '多 Agent 编排、失败重试与幂等、A2A 与 MCP 等协议',
          '开放世界缺少 ground truth 时如何评估自进化、如何获得 proxy reward',
        ],
        sources: ['tx-nc-1', 'tx-mst-2', 'tx-nc-3'],
      },
    ],
    focus: [
      { label: '广度', detail: '腾讯样本里一面常覆盖位置编码、多模态、推理超参、数据 pipeline、量化，知识面要宽。' },
      { label: 'RL 工程化', detail: '二面偏向“训练时你到底看什么指标”“奖励没有区分度怎么办”这类实操问题。' },
      { label: '多模态与视频', detail: 'CSIG 与混元相关岗位对视频 VLM、帧采样、高分辨率输入的提问明显更多。' },
      { label: 'Agent 系统设计', detail: '元宝等 AI 应用岗以系统设计与工程取舍为主，RL 公式反而问得少。' },
    ],
    codingTasks: [
      '手撕 MHA、GQA（PyTorch 实现）',
      '推导神经网络反向传播；写 RLHF 主流算法的损失函数表达式',
      'LeetCode：最长公共子序列、无重复字符的最长子串、连续数组最大和、搜索旋转数组、快排；个别岗位还有 SQL 与概率题',
    ],
    tips: [
      '准备一套“训练监控清单”（熵、KL、clip fraction、长度、通过率），这是腾讯二面反复出现的问法。',
      'Agent 岗要能把系统边界讲清楚：哪些交给模型、哪些交给程序（状态机、权限、幂等、终止）。',
      '显存估算题建议练到能口算：参数 + 梯度 + 优化器状态 + 激活。',
    ],
    caveats: [
      '腾讯不同事业群（CSIG / WXG / PCG / 混元）风格差异很大，样本不能互相外推。',
      '本站引用的腾讯样本中有一篇是对 15 篇面经的二手整理，另有一条是招聘 JD，二者都不是单场真题记录，已在来源表中标注类型。',
    ],
    sources: ['tx-mst-1', 'tx-mst-2', 'tx-nc-1', 'tx-nc-2', 'tx-nc-3', 'tx-csdn-1', 'tx-csdn-2', 'tx-csdn-pcg', 'tx-jd', 'x-keep-2'],
  },
]
