import type { Chapter } from './types'
import { RL_ALGORITHMS } from '../rlAlgorithms'

export const ch6RlAlgorithms: Chapter = {
  id: 'ch6',
  number: 6,
  slug: 'rl-algorithms',
  title: '主流 RL 与偏好对齐算法全景：从 PPO / DPO 到 GRPO / DAPO / GSPO',
  shortTitle: '主流 RL 算法全景',
  englishTitle: 'Popular RL & Preference Optimization Algorithms',
  subtitle: '横向对比 13 种核心算法与三大范式：直觉、KaTeX 公式、伪代码、优缺点、选型决策矩阵与前沿边界。',
  estimatedMinutes: 45,
  tags: ['PPO', 'DPO/IPO/KTO/SimPO/ORPO', 'GRPO', 'DAPO', 'Dr.GRPO', 'GSPO', 'RLOO', 'REINFORCE++', 'ReMax', 'RLVR'],
  keyTakeaways: [
    '离线偏好算法（DPO/IPO/KTO/SimPO/ORPO）无需在线推理引擎，但受限于静态数据集分布上限。',
    'GRPO 用组内相对比较省掉 Critic，开启 RLVR 大规模推理浪潮；DAPO、Dr.GRPO、GSPO 分别解决其熵塌缩、长度/难度偏置与 MoE 序列方差问题。',
    'RLOO、REINFORCE++、ReMax 代表了无需 Critic 的经典无偏/全局方差缩减路线，在通用对话与单样本场景极具性价比。',
    '决定项目成败的往往不是把 GRPO 换成某个小变体，而是奖励范式（RLVR 可验证校验器 vs 易被 Hack 的主观 RM）。',
  ],
  sections: [
    {
      id: 'ch6-overview-fable',
      title: '6.1 组内相对评分直觉与全家族对比矩阵',
      level: '入门',
      summary: '先用“同题多卷”寓言秒懂 GRPO 家族思想，再通过交互式对比表按需筛选合适算法。',
      blocks: [
        {
          type: 'fable',
          title: '同题多卷：没有专职阅卷教授，也能靠“班内排名”选拔学霸',
          subtitle: '理解 GRPO / RLOO / Dr.GRPO 的共同哲学',
          story: [
            '传统 **PPO** 必须养一位价格高昂的随堂评估大师（Critic 模型），每个学生每写一个字都要评估大师实时估分——显存占了一大块，前期大师自己还没学明白还会乱打分。',
            '**GRPO / RLOO** 换了个思路：干脆辞退评估大师！同一道座舱控车题，直接让当前模型自己现场写出 **8 份不同答卷（$G=8$）**，拿规则校验器测一遍，看看哪几份写对了、哪几份 JSON 崩了。',
            '只要把这 8 份答卷的得分和本组平均分比较一下：**考得比平均分高的答卷就往死里表扬，比平均分低的就狠狠批评**。省下一整套大模型显存，还能专心死磕做对为止！',
          ],
          takeaway:
            '“组采样 + 相对基线”是 2024–2026 年大模型后训练的主导范式；而 DAPO、Dr.GRPO、GSPO 的演进，本质上都是围绕“怎么算组基线、怎么按长度/序列粒度分配梯度、怎么避免全对全错空转”做的精准外科手术。',
        },
        {
          type: 'interactive',
          id: 'grpo-normalization',
          title: 'GRPO / Dr.GRPO / DAPO 组内归一化与动态采样动图',
          description: '对比同一组 5 条不同长度/得分轨迹在 GRPO、Dr.GRPO、DAPO 下的优势值与单 Token 权重分配，并可切换全对组观察 Dynamic Sampling。',
        },
        {
          type: 'interactive',
          id: 'algorithm-matrix',
          title: '13 大算法全景交互筛选矩阵',
          description: '支持按 Critic-Free、Ref-Free、组采样、离线偏好等标签快速筛选并点击跳转到下方完整详解。',
        },
      ],
    },
    {
      id: 'ch6-ppo-dpo-family',
      title: '6.2 经典奠基与离线偏好家族（PPO / DPO / IPO / KTO / SimPO / ORPO）',
      level: '进阶',
      summary: '吃透 Actor-Critic 基线与无需在线采样的 DPO 五大进化分支。',
      blocks: [
        ...RL_ALGORITHMS.slice(0, 6).map((algo) => ({
          type: 'algorithm' as const,
          algo,
        })),
      ],
    },
    {
      id: 'ch6-group-online-family',
      title: '6.3 组采样与现代无 Critic 在线 RL 前沿（GRPO / DAPO / Dr.GRPO / GSPO / RLOO / REINFORCE++ / ReMax）',
      level: '深入',
      summary: '深入 2024–2026 年前沿在线强化学习算法：公式逐项对比、MoE 适配与工程选型指南。',
      blocks: [
        ...RL_ALGORITHMS.slice(6, 13).map((algo) => ({
          type: 'algorithm' as const,
          algo,
        })),
      ],
    },
    {
      id: 'ch6-paradigms-cockpit',
      title: '6.4 RLHF vs RLAIF vs RLVR：车端多模态工具调用实战选型',
      level: '深入',
      summary: '从奖励源头做工程决策，并明确标注近期算法超参与实现差异的谨慎边界。',
      blocks: [
        {
          type: 'algorithm',
          algo: RL_ALGORITHMS[13],
        },
        {
          type: 'callout',
          tone: 'cockpit',
          title: '给车端多模态 Qwen Agent 工程师的落地组合拳建议',
          body: [
            '1. **冷启动期**：先用精选高质量多轮工具调用 + 视觉感知（`<|vision_start|><|image_pad|><|vision_end|>`）+ 负样本拒识数据跑 **1~2 Epoch SFT**，保证 Schema 与基本话术规范达标。',
            '2. **核心强化期（RLVR）**：使用 **Dr.GRPO**（若极度关注车机低时延防废话）或 **DAPO / GRPO**（若含复杂多步推理与长 `<think>` 规划），若模型切到 **Qwen3-MoE** 则优先试验 **GSPO**，依托车载模拟器与精确状态机 Verifier 在线试错！',
            '3. **低成本补丁期**：若线上收集到大量单条用户纠错/报错日志、暂未搭建在线模拟器，可先用 **KTO**（非成对赞/踩）或 **SimPO**（成对优劣）快速做一轮离线校准。',
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '算法细节与框架实现差异诚实声明',
          body: [
            '以下工程细节在不同训练框架（`verl` / `OpenRLHF` / `TRL`）或版本迭代中存在差异，动手复现前请核对所用分支源码：',
            '• **KL 正则放在 Reward 还是 Loss**：PPO / REINFORCE++ 经典实现常把 $k_1$ KL 减去写入每 token reward（参与 GAE/白化）；GRPO 与 REINFORCE++-Baseline 常把 $k_3$ 或 $k_2$ 作为独立惩罚项直接加在 Loss 里。两者梯度特性并不完全等价。',
            '• **GSPO 裁剪超参量级**：GSPO 的 $s_i(\\theta)$ 是全序列几何平均比率，其超参 `clip_eps` 量级通常远小于 token-level 的 `0.2`（论文报告在 `1e-4 ~ 1e-3` 级别，例如约 `3e-4`~`4e-4`），直接沿用 `0.2` 会导致完全不触发裁剪，请务必以最新 `verl` / Qwen 官方参考配置为准。',
            '• **DAPO 的 KL 开关**：DAPO 在数学长推理实验中常将 `kl_coef = 0`（无 Ref 约束）以最大化探索，但在强交互格式任务中关闭 KL 可能导致说话风格大幅漂移，需结合业务验证。',
          ],
        },
      ],
    },
  ],
}
