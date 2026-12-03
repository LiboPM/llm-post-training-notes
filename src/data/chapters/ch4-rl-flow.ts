import type { Chapter } from './types'

export const ch4RlFlow: Chapter = {
  id: 'ch4',
  number: 4,
  slug: 'rl-flow',
  title: 'RL 端到端全流程：从 Rollout 引擎到权重热更新',
  shortTitle: 'RL 全流程与架构',
  englishTitle: 'RL End-to-End Flow & Distributed Infra',
  subtitle: '拆解奖励设计、四角色分工、Rollout→Scoring→Advantage→Update→Weight Sync 闭环以及 verl / OpenRLHF / 昇腾落地架构。',
  estimatedMinutes: 30,
  tags: ['Reward Design', 'Actor/Critic/Ref/RM', 'verl', 'vLLM-Ascend', 'Weight Sync'],
  keyTakeaways: [
    'RL 与 SFT 的分水岭在于：数据是模型自己实时采样（Rollout）出来的，再按反馈打分优胜劣汰。',
    'Reward 设计决定上限：工具调用与推理任务优先用确定性规则校验器（RLVR）而非易被 Hack 的主观 RM。',
    '典型 LLM RL 系统由两套截然不同的引擎拼装：Rollout（vLLM/SGLang 访存密集）与 Trainer（FSDP/Megatron 算力密集）。',
    '共卡 Sleep Mode 与训推分离 Async 模式各有取舍；每次参数更新后通过 NCCL/HCCL 或 IPC 同步给推理端。',
  ],
  sections: [
    {
      id: 'ch4-fable-roles',
      title: '4.1 训小狗的艺术与 RL 系统里的四大角色',
      level: '入门',
      summary: '先用训练小狗的故事听懂强化学习闭环，再认清 Actor、Critic、Reference、Reward Model 各自管什么。',
      blocks: [
        {
          type: 'fable',
          title: '训练小狗接飞盘与“零食奖励塑形”',
          subtitle: '理解 RL 闭环与 Reward Shaping',
          story: [
            'SFT 就像手把着手掰着小狗的嘴去咬飞盘；而 **RL（强化学习）** 则是把飞盘扔出去，让小狗自己去跑、自己去试（**Rollout**）！',
            '小狗今天试了 5 种跑法：有的跑偏了，有的咬到了但没叼回来，有的一跃而起漂亮叼回。训犬师不会去扳它的腿，而是在它叼回来那一刻立刻给一颗肉干（**Reward**），没叼到就什么都不给（**Advantage 对比**）。下次小狗自然更爱重复能吃到肉干的那套动作！',
            '但训犬师很快发现两个风险：1）如果小狗太贪心，为了凑肉干忘了怎么正常走路甚至开始乱咬家具，得有一位“老稳重犬叔”在旁边拉住它别变得面目全非（**Reference Model KL 约束**）；2）如果训犬师规则写歪了——比如“只要往左跑就给半颗肉干”，小狗可能原地转圈刷肉干再也不去追飞盘了（**Reward Hacking**）！',
          ],
          takeaway:
            'RL 的本质就是“自主尝试（Rollout）→ 反馈打分（Reward）→ 对比基准算好坏（Advantage）→ 放大好策略、抑制差策略（Actor Update）→ 不忘初心（KL to Ref）”。',
        },
        {
          type: 'table',
          title: '大模型 RL 中的四大模型角色（以及谁可以被精简掉）',
          headers: ['角色', '数学符号', '职责', '是否参与反向传播更新', '在 GRPO / RLVR 中能否省掉'],
          rows: [
            ['Actor（策略模型）', '$\\pi_\\theta$', '生成回答并被持续梯度更新的主角模型，通常由 SFT 模型初始化', '是（核心更新对象）', '不可省略'],
            ['Reference（参考模型）', '$\\pi_{\\text{ref}}$', '冻结的初始 SFT 模型副本，用于算 KL 散度防止 Actor 跑偏崩溃', '否（仅前向算 ref_logp）', 'DAPO/部分实验尝试设为 β=0 省略；车端任务通常保留'],
            ['Critic（价值模型）', '$V_\\phi$', '预测每个前缀状态的期望回报，用于计算 GAE 逐 Token 优势（PPO 专用）', '是（独立优化 MSE）', '可省！GRPO / RLOO / REINFORCE++ / ReMax 均已移除 Critic'],
            ['Reward Model / Verifier', '$R_\\phi / \\text{Verify}$', '给完整回答打标量分（神经网络 RM 或规则代码校验器）', '否（RL 阶段通常冻结）', 'RLVR 直接用确定性代码/状态校验器替代神经 RM，零显存！'],
          ],
        },
      ],
    },
    {
      id: 'ch4-reward-design',
      title: '4.2 奖励工程（Reward Design）：Reward Model vs 可验证规则奖励',
      level: '进阶',
      summary: '好算法救不了烂奖励：如何给车端多模态工具调用设计抗作弊的分层奖励？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '在开源与工业界，Reward 主要分为两大流派：**训练型 Reward Model（RM）**（基于人类偏好对用 Bradley-Terry 损失训出来的打分模型，擅长评价开放问答的语气与文风）和 **可验证规则奖励（Verifiable / Rule-based Rewards，简称 RLVR）**（通过单元测试、正则/AST 解析、模拟环境执行状态比对得出精确得分）。',
            '针对**车端座舱多模态 Agent 工具调用**，一个经受实战检验的复合奖励函数通常拆分为四层信号：',
          ],
        },
        {
          type: 'bullets',
          items: [
            {
              label: '1. 格式门控分 (Format Reward, ~0.1)',
              detail:
                '检查 `<think>...</think>` 与 `<tool_call>...</tool_call>` 标签是否成对闭合、JSON 是否可被 `json.loads()` 无异常解析。格式崩坏直接给 0 分甚至负罚。',
            },
            {
              label: '2. 工具匹配与参数 Schema 校验 (~0.2)',
              detail:
                '检查函数名是否在允许列表、必填参数是否缺失、类型与枚举值是否合法（例如温度在 `[16, 30]` 区间），避免模型把数字写成字符串 `"22度"`。',
            },
            {
              label: '3. 语义/状态执行等价分 (Outcome Execution Reward, ~0.7)',
              detail:
                '不要用死板字符串全等！在模拟车机状态机里执行所有 `tool_calls`，对比最终座舱状态（例如连续调用两次调节等效于目标状态），或判断无需调工具时是否干净地保持了零调用（No-Call Accuracy）。',
            },
            {
              label: '4. 防偷懒与防啰嗦正则 (Overlong / Repetition Penalty)',
              detail:
                '对陷入无限重复思考、超过预算 `max_response_length` 被硬截断的轨迹施加渐进式软惩罚（如 DAPO 的 Overlong Reward Shaping），防止模型靠拉长输出躲避惩罚或卡死 Rollout 吞吐。',
            },
          ],
        },
      ],
    },
    {
      id: 'ch4-infra-verl',
      title: '4.3 工程架构深潜：verl / OpenRLHF 与训推引擎调度',
      level: '深入',
      summary: '完整跟踪一条训练 Step 在集群里如何流转，以及 GPU/昇腾 NPU 集群的两种主流部署拓扑。',
      blocks: [
        {
          type: 'interactive',
          id: 'rl-loop',
          title: 'RL 端到端闭环与训推拓扑切换动图（V1 十步动作）',
          description: '在“训推共卡 (Sleep + Two-Phase Wake)”与“训推分离 (Async)”之间切换，逐步跟踪 verl v0.10.0 V1 `_step_once` 的 10 个核心动作（完整源码拆解与日志实证见第 11 章）。',
        },
        {
          type: 'prose',
          paragraphs: [
            '为什么不能直接用 PyTorch 训练循环里调 `model.generate()` 来跑 RL？因为原生 HF `generate()` 没有 PagedAttention 与 Continuous Batching，长尾采样会拖慢整个集群 5~10 倍！',
            '因此现代 RL 框架（如 ByteDance **verl**、**OpenRLHF**）本质上是一个分布式**混编调度器（Single-Controller + Hybrid Engine）**：在 Rollout 阶段利用专门的推理引擎（vLLM / SGLang）以低 TP 切分高速生成采样；随后进入休眠并经由 `balance_batch` 均衡各卡序列长度，交由 FSDP / Megatron 引擎分别完成 `old_log_prob` 与 `ref_log_prob` 两次独立前向以及 Actor 更新；最后通过 `CheckpointEngine`（共卡两阶段唤醒 CUDA IPC 或分离 HCCL/NCCL）把新参数同步回推理引擎。更详细的 `PPOTrainer._step_once` 逐层流水线、`TransferQueue` 与旧版 `RayPPOTrainer.fit` 对照，请参见 [第 11 章 verl 与 LLaMA-Factory 全流程](/chapter/verl-llamafactory)。',
          ],
        },
        {
          type: 'callout',
          tone: 'ascend',
          title: '华为 ModelArts / 昇腾 NPU RL 落地要点（注：本仓库 NVIDIA 集群未实测昇腾部分）',
          body: [
            '1. **【未验证（昇腾生态）】主流技术栈转向**：昇腾早期自研的 `MindSpeed-RL` 仓库已于 2026 年进入功能稳态维护期，社区重点演进的昇腾 RL 主路线为 `verl` + `vLLM-Ascend` + `FSDP/Megatron (MindSpeed)` + `CANN / HCCL`。注：本学习站调研集群为 8×NVIDIA A800，未对昇腾 NPU 链路进行上机实测。',
            '2. **Weight Sync 权重同步（源码已核实部分 + 未验证部分）**：在 verl v0.10.0 源码（`_generated_ppo_trainer.yaml` 与 `README.md` 后端表）中已确认共卡默认 `checkpoint_engine.backend=naive`（两阶段唤醒 CUDA IPC/ZMQ）、`update_weights_bucket_megabytes=2048`，且注册了 `hccl/nccl/nixl/kimi/mooncake` 后端；NPU 环境下通过 HCCL 通信及双缓冲 2× 桶大小 HBM 占用的表现未在本集群实测。',
            '3. **【未验证（昇腾生态）】Ascend RL 模式关键开关**：`vLLM-Ascend` 启用 `--additional-config \'{"rl_config":{"enabled":true}}\'` 自动禁用 `FRACTAL_NZ` 特殊分形权重格式以适配常规 ND/NCHW 原地同步——该配置在真实昇腾环境需以对应版本的 `vLLM-Ascend` 文档核验为准。',
          ],
        },
      ],
    },
  ],
}
