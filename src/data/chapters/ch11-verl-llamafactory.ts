import type { Chapter } from './types'
import verlLfCode from './code/verl_lf_pipeline.py?raw'

export const ch11VerlLlamaFactory: Chapter = {
  id: 'ch11',
  number: 11,
  slug: 'verl-llamafactory',
  title: 'verl 与 LLaMA-Factory 训练全流程 Pipeline：从 SFT 数据到 V1 分布式 RL',
  shortTitle: 'verl 与 LF 全流程',
  englishTitle: 'End-to-End Post-Training Pipeline: LLaMA-Factory SFT & verl V1 RL',
  subtitle:
    '把 SFT 与 RL 两条工业级工程流水线真正串成一条跑道：拆解 LLaMA-Factory 的 dataset_info、模板 Mask、neat_packing 与导出，深入 verl v0.10.0（V1 TransferQueue + AgentLoop + Hybrid Engine）全时序及 ≤0.9 旧版对照。',
  estimatedMinutes: 55,
  tags: [
    'LLaMA-Factory',
    'verl v0.10.0',
    'dataset_info.json',
    'neat_packing',
    'Single-Controller',
    'TransferQueue',
    'Hybrid Engine',
    'GRPO',
  ],
  keyTakeaways: [
    'LLaMA-Factory（SFT/LoRA 合并导出）与 verl（RL/GRPO）以完整 HF 模型目录 + 一致的 `chat_template.jinja` 衔接，任何模板注入或 EOS 错配都会导致训推分裂。',
    '【已验证】LLaMA-Factory 的 `openai` 格式若漏写 `tags` 会抛 `KeyError: \'from\'` 且会自动往 `system` 追加 `detailed thinking off`；`qwen3` 默认 `enable_thinking=True` 会把空 `<think>` 块计入 loss。',
    'verl 在 v0.10.0（2026-12-03 发布）默认切到 V1 架构：删除旧 `RayPPOTrainer.fit()`，改为 CPU 单控制器 `PPOTrainer._fit/_step_once` + `TransferQueue` + `AgentLoop` 边生成边打分。',
    '【源码推断】早期博客常写的 `FSDPVLLMShardingManager` 在 v0.8+96 与 v0.10.0 已不存在；现行 Hybrid Engine 通过 `sleep_replicas()` → 两阶段唤醒（先 `weights` 经 2048 MB CUDA IPC/ZMQ 覆写，再唤醒 `kv_cache`）完成共卡权重同步。',
    '本章严格区分 8×NVIDIA A800 集群实测已验证、读源码推断与未验证项（如昇腾 NPU / Megatron / 在线 GPU 实跑 verl），避免把推断或不同硬件生态陈述当成实测结论。',
  ],
  sections: [
    {
      id: 'ch11-fable-overview',
      title: '11.1 全局地图：两条流水线如何接力？与版本演化图谱',
      level: '入门',
      summary: '先用一则寓言听懂 SFT 工坊与 RL 竞技场为何工程形态截然不同，再看清两个框架如何串联成完整 SFT → RL 流水线及版本边界。',
      blocks: [
        {
          type: 'fable',
          title: '中央标准烘焙工坊（LLaMA-Factory）与夜间巡回竞技场（verl）',
          subtitle: '为什么 SFT 像按菜谱批产拼盘，而 RL 像分时切换场地的赛场调度？',
          story: [
            '一家连锁甜点品牌培养主厨分两步。白天在**中央标准烘焙工坊（LLaMA-Factory）**里，菜谱管理员先翻开总账本（`dataset_info.json`），把散落各处的三种格式订单统一切成标准原料卡，再按分店炉灶格式（`Template`）排版。老师傅用绿色荧光笔只圈出“学徒亲手裱花和收尾关火的动作”（**Label Mask**），客户点单和配菜回执全贴上灰条不背；为了不让烤箱空转，打包员把几份小订单用背包算法紧凑塞进同一个大烤盘，并在订单之间插上不锈钢隔板防止串味（**`packing` + `neat_packing`**）。学成出师时，学徒把活页便签本合回主配方书，装订成一本标准化出品手册（**`llamafactory-cli export` 合并导出 HF 目录**）。',
            '晚上主厨走进**夜间巡回竞技场（verl）**实战历练。这里没有每位厨师各自盯全程的散兵打法，而是一位站在CPU总控台上的**总裁判长（Single-Controller `TaskRunnerV1`）**统一发令。竞技场只有一套昂贵厨房设备（**共卡 `global_pool` GPU**），裁判长却让它分时扮演两个角色：开赛哨响，先把高速出餐窗口拉出来（**vLLM `AgentLoop` 异步多路试做**），每端出一盘就由旁边的检验员立刻打分放上传菜滑道（**流式 `RewardLoop` + `TransferQueue`**）；收卷瞬间，裁判长先拉下卷帘门清空出餐台面和餐具（**`sleep_replicas()` 释放权重与 KV 显存**），再按各灶台的总分量重新匀开避免长菜拖慢全场（**`balance_batch`**），请主厨团队对比同一道题的四盘成品拉开赏罚更新手艺（**`old_log_prob → ref → adv → update_actor`**）。',
            '最讲究的是更新完之后重新开窗：总裁判长不会一股脑把几十台笨重餐桌全摆出来，而是**先只推上展示台架（`resume(tags=["weights"])`）**，让后厨把最新秘方一勺勺稳稳盛进展示盒（**`get_per_tensor_param()` + CUDA IPC 分桶推送**），确认新菜就位后**最后才铺回全部餐具与保鲜柜（`resume(tags=["kv_cache"])`）**，迎接下一局试炼！',
          ],
          takeaway:
            'LLaMA-Factory 是一条“数据标准化 → Mask/Packing → HF Trainer 监督学习 → 导出标准模型目录”的高性价比流水线；verl 则是一套“单控制器统领 Ray Worker、靠 TransferQueue 解耦流式生成/打分、靠分时 Sleep/Two-Phase Wake 榨干同一张卡显存”的分布式强化学习调度器。两者的握手契约就是那份包含一致 `chat_template.jinja` 的完整 HF 输出目录。',
        },
        {
          type: 'prose',
          paragraphs: [
            '本站第 2 章与第 4 章已经建立了 SFT Loss Masking 与 RL 四角色的概念直觉，但真实落地时工程师面对的往往不是“概念”，而是具体的配置文件、报错堆栈、版本断代与跨进程显存峰值。本章直接深入 **LLaMA-Factory** 与 **verl** 两大主流开源框架的真实流水线，给出可核对的源码路径与集群实测证据。',
            '开始之前必须先划清**证据边界与硬件前提**：本章所有实验都在 **8 × NVIDIA A800-SXM4-80GB（驱动 550.144.03 / CUDA 12.4）** 节点完成，**并非华为昇腾 NPU 环境**。文中使用三种清晰标签标注每条结论的可信来源：',
          ],
        },
        {
          type: 'callout',
          tone: 'uncertain',
          title: '本章实证等级声明：严格区分“已验证 / 推断 / 未验证”',
          body: [
            '1. **【已验证】**：在 8×A800 集群上实际执行过并保留日志/输出（包含 LLaMA-Factory E1–E12 数据流与单/双卡/LoRA/导出实测、verl CPU 级数据结构/奖励/GRPO 优势/长度均衡实测、对另一任务真实 V1 运行日志 `r02_4node_pre8780.log` 的只读分析，以及 GitHub tag 与源码静态检索）。',
            '2. **【推断】**：仅通过精读框架源码得出、未在 GPU 上实际 trace 运行的流程（如 verl V1 `_step_once` 内部流转、Hybrid Engine CUDA IPC 两阶段唤醒 6 步、`ppo_loss` 微批细节、LLaMA-Factory DeepSpeed/FSDP 与 `USE_V1` 分支）。',
            '3. **【未验证 / 受限】**：因节点当时另有他人 verl 作业占用同一 Ray 头（`172.18.39.173:6379`）与 GPU，本调研未亲自起 GPU 跑通 verl 在线 GRPO 训练；**所有昇腾 NPU（`vLLM-Ascend` / `HCCL` / `FRACTAL_NZ` / `MindSpeed`）与 Megatron 后端细节在本集群均未验证**，文中涉及昇腾生态的提示均明确标注未实测。',
          ],
        },
        {
          type: 'table',
          title: '框架版本与架构演进地图（截至 2026-12-03）',
          headers: ['框架 / 检出点', '关键版本 / 提交', '训练主入口与主循环', '数据载体与核心差异', '在本章中的定位'],
          rows: [
            [
              'LLaMA-Factory（上游 / 集群）',
              'release v0.9.5 / 集群 `c928c1c`（`0.9.6.dev0`）',
              '`llamafactory-cli train` → `launcher` → `run_exp` → `run_sft`',
              '6 层数据管线 + HF `CustomSeq2SeqTrainer`；支持 `pt/sft/rm/ppo/dpo/kto`（**无 GRPO**）',
              'SFT 与 LoRA 导出主线（另注：存在未验证的 `USE_V1` 新架构 `v1/`）',
            ],
            [
              'verl 上游最新（主线）',
              '**v0.10.0**（2026-12-03 tag `769b3e6`，`0.10.0.dev`）',
              '`main_ppo` → `TaskRunnerV1` → `PPOTrainer._fit/_step_once`',
              '删除旧 `ray_trainer.fit()`，默认 `use_v1: true`；`TransferQueue` + 流式 `AgentLoop` 奖励',
              '**本章 RL 主线**',
            ],
            [
              'verl 旧版分支（对照）',
              '`893ea28`（v0.8.0+96，`0.9.0.dev`）',
              '`main_ppo_v0.py` → `RayPPOTrainer.fit()`',
              '`use_v1: false` 默认并打 deprecated 警告；基于 `DataProto` 整批同步搬运',
              '提供独立对照框，方便兼容旧项目与常见博客',
            ],
            [
              'verl 开发分支日志印证',
              '`66787ab`（`0.11.0.dev`）',
              'V1 路径（另有 `r02_4node_pre8780.log` 真实日志）',
              '`reward_score` 包迁至 `verl/experimental/reward_loop/reward_score/`（旧路径 import 报错）',
              '印证 V1 日志格式、耗时分布与版本迁移坑',
            ],
          ],
        },
        {
          type: 'interactive',
          id: 'sft-rl-pipeline-bridge',
          title: 'SFT → RL 端到端串联总图（LLaMA-Factory → Export → verl V1）',
          description: '点击各阶段与“4 大衔接断口排查”，看清两套框架的产物契约与隐形断裂点。',
        },
      ],
    },
    {
      id: 'ch11-lf-callchain-data',
      title: '11.2 LLaMA-Factory 端到端：从 YAML 调用链到六层数据流水线',
      level: '入门',
      summary: '理清 llamafactory-cli 启动时何时自拉起 torchrun、如何按 6 层结构把三种原始格式洗成带 -100 掩码与块对角 4D 注意力的训练张量。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '许多工程师把 LLaMA-Factory 当作“黑盒命令行工具”，一旦遇上字段丢失、`KeyError` 或多卡拉不起进程就无从下手。把它的源码（`c928c1c`）剥开看，整条 SFT 链路其实只有一条极其规整的调用主干：',
          ],
        },
        {
          type: 'bullets',
          title: '调用链逐跳拆解：从 llamafactory-cli train 到 CustomSeq2SeqTrainer【源码阅读 + 实验吻合】',
          items: [
            {
              label: '1. CLI 与启动器（`cli.py` → `launcher.py::launch`）',
              detail:
                '先检查环境变量 `USE_V1`（开启时走尚处演进期的 `v1/launcher.py`），否则进入经典 `launcher.py`。在 `train` 分支下，若设置 `FORCE_TORCHRUN` 或“可见 GPU 数 $> 1$ 且未启用 Ray/KT”，**它会用 `subprocess.run("torchrun ...")` 重新拉起自己**（读取 `NNODES` / `NPROC_PER_NODE` / `MASTER_ADDR` / `MASTER_PORT` 及弹性 `RDZV_ID` 变量，并自动注入 `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` 与 `TORCH_NCCL_AVOID_RECORD_STREAMS=1`）；若仅有单卡，则不走 `torchrun` 直接进程内调用 `run_exp()`。',
            },
            {
              label: '2. 参数解析与阶段分发（`tuner.py::run_exp` → `_training_function`）',
              detail:
                '`read_args()` 解析 YAML/JSON/CLI 参数，`get_train_args()` 组装出 **5 个核心 dataclass**（`ModelArguments`, `DataArguments`, `Seq2SeqTrainingArguments`, `FinetuningArguments`, `GeneratingArguments`）。随后按 `finetuning_args.stage` 分发：`pt → run_pt`、`sft → run_sft`、`rm → run_rm`、`ppo → run_ppo`、`dpo → run_dpo`、`kto → run_kto`——**注意 LLaMA-Factory 没有 GRPO 阶段**（源码 `rg -i grpo` 无对应 stage）。另有 `use_hyper_parallel` / `use_mca`（Megatron-core-adapter）适配分支。',
            },
            {
              label: '3. `run_sft` 严格七步顺序（`train/sft/workflow.py`）',
              detail:
                '① `load_tokenizer` → ② `get_template_and_fix_tokenizer`（修补 EOS/PAD 与可选 jinja） → ③ `get_dataset(..., stage="sft")` → ④ `load_model`（`load_config → patch_config → apply_liger_kernel → from_pretrained(dtype="auto") → patch_model → init_adapter`） → ⑤ 构造 `SFTDataCollatorWith4DAttentionMask`（`pad_to_multiple_of=8`、`IGNORE_INDEX=-100`、`block_diag_attn`、`neat_packing`） → ⑥ 实例化继承自 HF `Seq2SeqTrainer` 的 `CustomSeq2SeqTrainer`（默认直接走 `super().compute_loss`，仅在 `use_dft_loss` / `eaft` / `asft` 时替换损失函数） → ⑦ `trainer.train()` → `save_model()` → `save_state()`。',
            },
            {
              label: '4. 分布式引擎定位（重要边界认知）',
              detail:
                'DeepSpeed ZeRO 与 FSDP **并不是 LLaMA-Factory 自己手写的分布式通信层**，而是直接复用 HF Trainer + `accelerate`（在 YAML 里传 `deepspeed: examples/deepspeed/ds_z3_config.json` 或由 `accelerate` 配置文件驱动）。`torchrun` 起多卡后，每个 Rank 各自跑上述 `run_sft` 七步流程。',
            },
          ],
        },
        {
          type: 'table',
          title: 'LLaMA-Factory 数据集注册规范与六层转换流水线',
          headers: ['层级 / 源码位置', '核心输入与配置键', '执行动作与中间结构', '常见忽略细节'],
          rows: [
            [
              '层 0 · `dataset_info.json`（`data/parser.py`）',
              '`file_name` / `hf_hub_url`、`formatting: alpaca\\|sharegpt\\|openai`、`columns`、`tags`',
              '把 YAML 里 `dataset: a,b` 映射为 `DatasetAttr` 配置对象',
              '**`tags` 默认值为 sharegpt 的 `from/value/human/gpt/observation/function_call/system`**；`alpaca` 的 `system` 列不写进 `columns` 会直接丢弃',
            ],
            [
              '层 1 · Converter（`data/converter.py::align_dataset`）',
              '`AlpacaDatasetConverter` / `SharegptDatasetConverter` / `OpenAIDatasetConverter`',
              '统一转成 6 字段中间格式：`_prompt`（奇数列表，末条 user/observation）、`_response`（长度 1）、`_system`、`_tools` 及多模态列',
              '**`OpenAIDatasetConverter` 在无 `tools` 时会自动往 `_system` 末尾塞入 `detailed thinking off`**（见 11.3 实证）',
            ],
            [
              '层 2 · Template（`data/template.py`）',
              '`template: qwen3 / qwen3_nothink / qwen`、`enable_thinking`、`preserve_thinking`',
              '`Template._encode` 套用角色槽位并**逐条 message 单独分词再拼接**；`ReasoningTemplate` 控制 `<think>` 放到 prompt 还是 response',
              '训练数据拼装**不调用** tokenizer 的 `apply_chat_template`；`get_template_and_fix_tokenizer` 可将 EOS 换成 `<|im_end|>`',
            ],
            [
              '层 3 · Supervised（`data/processor/supervised.py`）',
              '`cutoff_len`、`train_on_prompt`、`mask_history`',
              '`infer_seqlen` 截断超长轮次；非训练部分设 `-100`；轮数不合法（prompt 非奇数或 response 非 1 条）的样本被丢弃',
              '默认对多轮中**每一个 assistant 轮次**都算 loss；`mask_history=True` 时倒序只训最后一轮并丢弃历史 CoT',
            ],
            [
              '层 4 · Packing（`PackedSupervisedDatasetProcessor`）',
              '`packing: true`、`neat_packing: true`',
              '丢弃单条超过 `cutoff_len` 的样本；用 `greedy_knapsack` 装箱；每个包补 `<|endoftext|>` 到包长并重置 `position_ids`',
              '`data_args.py` 开启 packing 时会将 `cutoff_len -= 1` 再补齐，使最终张量恰好等于设定 `cutoff_len`；不开 `neat_packing` 会发生跨样本注意力泄漏',
            ],
            [
              '层 5–6 · Loader & Collator（`loader.py` / `collator.py`）',
              '`tokenized_path`（磁盘缓存）、`val_size`、`neat_packing`',
              '多数据集混合、`dataset.map()` 并行预处理，Rank0 打印首条 `labels` 解码样例；Collator 生成 4D 块对角掩码；**标签右移留给模型内部**',
              '指定 `tokenized_path` 加载缓存时会忽略其余数据参数且与 `streaming` 互斥；LF **不再在外部预先右移 labels**',
            ],
          ],
        },
        {
          type: 'interactive',
          id: 'lf-data-pipeline',
          title: 'LLaMA-Factory 数据 → 模板 → Label Mask → Packing 逐层放大镜',
          description: '切换 E1–E8 集群实测预设，直观对照每个 Token 的 [-100] 与 [TRAINED] 归属及 neat_packing 块序号。',
        },
      ],
    },
    {
      id: 'ch11-lf-experiments-pitfalls',
      title: '11.3 LLaMA-Factory 实证实验与高频踩坑清单（E1–E12）',
      level: '进阶',
      summary: '基于 Qwen3-0.6B 在 8×A800 集群跑通的数据流、损失对齐、单/双卡启动、LoRA 与合并导出实测数据，逐条排除隐藏陷阱。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '以下所有数字与报错均来自集群离线实验目录（`Qwen3-0.6B`，`HF_HUB_OFFLINE=1`），其中 E1–E11 在 CPU 复现 `get_train_args + get_dataset` 前三步与前向损失校验，E12 在 A800 卡上真跑了 3 步全参/LoRA 训练与导出合并：',
          ],
        },
        {
          type: 'table',
          title: '【已验证】模板、思考开关与历史掩码对照实测表（Qwen3-0.6B）',
          headers: ['实验编号 / 配置', '数据格式', '总长 / 监督 Token 数', '实测 Mask 边界与关键现象'],
          rows: [
            [
              '**E1** `template: qwen3` + `enable_thinking=True`（默认）',
              'alpaca (`row0`)',
              '`27` / **`9`**',
              '`[TRAINED]` 为 `<think>\\n\\n</think>\\n\\n你好，世界<|im_end|>\\n`。**空思考块与末尾换行都被计入 loss**；样本内 `system` 字段因 `dataset_info` 未映射被静默丢弃。',
            ],
            [
              '**E2** `template: qwen3` + `enable_thinking=False`',
              'alpaca (`row0`)',
              '`27` / **`5`**',
              '序列总长不变，空思考块 `<think>\\n\\n</think>\\n\\n` 被推入 `[MASKED]` 的 assistant 前缀，只剩正文 + `<|im_end|>\\n` 计入 loss（9 → 5）。',
            ],
            [
              '**E3** `template: qwen3_nothink`',
              'alpaca (`row0`)',
              '`23` / **`5`**',
              '既不插空思考块也不训练它，长度缩为 `23`，直接从 `<|im_start|>assistant\\n` 后监督答复。',
            ],
            [
              '**E4** `template: qwen`（Qwen2.5 风格）',
              'alpaca (`row0`)',
              '`44` / `9`（或 `40`）',
              '模板自带 `default_system`（`You are Qwen, created by Alibaba Cloud...`），即使数据没有 `system` 也会自动注入。',
            ],
            [
              '**E5** 多轮 + 工具调用（`qwen3` 默认）',
              'sharegpt (`row0` 2轮 / `row1` FC)',
              '`55/26`；`202/37`',
              '**每个 assistant 轮次均计入 loss**；`tools` 经 `ToolFormatter(qwen)` 写入 `system` 段；`function_call` 变 `<tool_call>` 被训练；`observation` 变 `user` 角色里的 `<tool_response>` 被 mask。',
            ],
            [
              '**E6** 多轮开启 `mask_history: true`',
              'sharegpt (`row0` 2轮)',
              '`55` / **`11`**',
              '仅最后一轮 assistant 参与梯度，第 1 轮助手机器人的 `<think>用户打招呼</think>` **被剥离且整轮置 `-100`**（26 → 11）。',
            ],
            [
              '**E7** 调试开启 `train_on_prompt: true`',
              'sharegpt (`row0`)',
              '`55` / **`55`**',
              '整条序列所有系统、用户、观察与助手 Token 全部激活梯度（仅特殊续训或调试对比用）。',
            ],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: '【已验证】五大真实踩坑点（全部有报错或字节级比对为证）',
          body: [
            '1. **`openai` 格式漏写 `tags` 直接崩溃（E8）**：只在 `dataset_info.json` 写 `"formatting": "openai"` 和 `"columns": {"messages": "messages"}` 会抛出 **`KeyError: \'from\'`**（`converter.py` 第 245 行仍按默认 sharegpt 的 `role_tag="from"` 取值），必须显式补齐 `"tags": {"role_tag":"role","content_tag":"content","user_tag":"user","assistant_tag":"assistant","system_tag":"system"}`。',
            '2. **`OpenAIDatasetConverter` 悄悄篡改 `system`（E8 / E10）**：同一条 `system="你是助手"` 样本，HF 原生 `apply_chat_template` 渲染纯 `"你是助手"`；而 LLaMA-Factory 的 OpenAI 转换器（`converter.py` 第 343–358 行）在无 `tools` 时会**自动往 `system` 后追加 `\\ndetailed thinking off`**（无 system 时直接把 `detailed thinking off` 当成 system）！`sharegpt` / `alpaca` 转换器无此行为。',
            '3. **全参 BF16 训练却导出 FP32 权重体积翻倍（E12）**：在 `Qwen3-0.6B` 上跑 `bf16` 全参训练（`596,049,920` 参数，100% 可训），日志显式打印 `Upcasting trainable params to float32`，落盘的 `model.safetensors` 高达 **`2,384,234,968` 字节（≈ 596M × 4B，FP32 主权重）**；而用 `llamafactory-cli export` 合并 LoRA（`lora_rank=8, lora_target=all`，仅 `5,046,272 / 601,096,192 = 0.8395%` 可训、`20,236,472` B adapter）后导出才是标准的 BF16 **`1,192,135,096` 字节（≈ 0.6B × 2B）** 外加 Ollama `Modelfile`。',
            '4. **双卡拉起依赖 `torchrun` 位于 `PATH`（E12）**：单卡 `CUDA_VISIBLE_DEVICES=0` 时日志显示 `distributed training: False`（不走 `torchrun`，0.9 秒跑完 3 步）；切到双卡 `1,2` 时若直接用绝对路径调环境里的 `llamafactory-cli` 而未把 conda `bin/` 放入 `PATH`，`launcher.py` fork 子进程会直接抛出 **`FileNotFoundError: \'torchrun\'`**！补充 `PATH` 后即正常拉起 2 进程（端口自动分配，总批大小 `2`）。',
            '5. **损失移位与推理模板产物对照（E11 & E12）**：对 `row0`（55 tokens，26 个监督目标，首个有效 label 位置 17）实测 `HF loss = 2.8965234756469727` 与手算 `logits[:-1]` 对 `labels[1:]` 掩码交叉熵均值**逐位相等**；输出目录的 `chat_template.jinja` 为 `4,168` 字节，与原 Qwen3 `tokenizer_config.json` 内模板**逐字节一致**（即训练期模板不会污染默认导出的推理 jinja）。',
          ],
        },
        {
          type: 'code',
          title: '【已验证配置样板】正确的 OpenAI / ShareGPT dataset_info.json + LoRA 训练与合并导出配置',
          language: 'yaml',
          code: `# 1. dataset_info.json 中 openai 格式必须显式补齐 tags（否则 KeyError: 'from'）
# {
#   "my_openai_sft": {
#     "file_name": "train_openai.json",
#     "formatting": "openai",
#     "columns": { "messages": "messages", "tools": "tools" },
#     "tags": {
#       "role_tag": "role", "content_tag": "content",
#       "user_tag": "user", "assistant_tag": "assistant", "system_tag": "system"
#     }
#   }
# }

# 2. sft_lora.yaml（以实测配置为例，按需放大 cutoff_len / epochs / bs）
model_name_or_path: /path/to/Qwen3-0.6B
stage: sft
do_train: true
finetuning_type: lora
lora_rank: 8
lora_target: all
dataset: toy_sharegpt,toy_alpaca
template: qwen3
cutoff_len: 2048
packing: true
neat_packing: true          # 写入子序列编号至 attention_mask，Collator 转 4D 块对角掩码
per_device_train_batch_size: 1
learning_rate: 1.0e-4
bf16: true
output_dir: saves/qwen3-0.6b-lora

# 3. merge.yaml → 执行 llamafactory-cli export merge.yaml（生成完整 HF 目录给 verl 使用）
# model_name_or_path: /path/to/Qwen3-0.6B
# adapter_name_or_path: saves/qwen3-0.6b-lora
# template: qwen3
# finetuning_type: lora
# export_dir: exports/qwen3-0.6b-sft-merged
# export_size: 4
# export_device: cpu`,
          caption:
            '注：上述 DeepSpeed / FSDP 多机配置（`examples/deepspeed/`、`examples/accelerate/`）及 `stage: dpo/ppo/kto/rm`、`USE_V1` 分支本次仅作源码核对，**未在集群实跑验证**。',
        },
      ],
    },
    {
      id: 'ch11-verl-architecture',
      title: '11.4 verl v0.10.0 架构拆解：Parquet 数据、Single-Controller 与 Worker Group',
      level: '进阶',
      summary: '拆解 verl 从 Hydra 入口到 Ray 单控制器的核心设计：Parquet 为何只存 raw_prompt？Actor/Ref/Rollout 如何合体成 WorkerDict？',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '把 SFT 合并后的完整 HF 模型交接给 **verl** 之后，执行模型就从“纯 SPMD 多进程相同脚本”跃迁为**Single-Controller（CPU 单控制器）+ SPMD Worker Groups（GPU 多卡工作组）**的混合编排模型。无论跑 PPO 还是 GRPO，入口命令统一是 `python -m verl.trainer.main_ppo`（由 `@hydra.main` 加载 `config/ppo_trainer.yaml`），GRPO 只是把配置里的 `algorithm.adv_estimator` 设为 `grpo`。',
            '在 **v0.10.0** 主线中，`main_ppo.py::run_ppo` 初始化 Ray 集群（环境变量由 `get_ppo_ray_runtime_env()` 注入，控制 `TOKENIZERS_PARALLELISM`、`VLLM_LOGGING_LEVEL` 等）并远程拉起 CPU 端的 **`TaskRunnerV1`** Actor：`tq.init(config.transfer_queue)` 初始化样本 KV 队列 → 按 `trainer.v1.trainer_mode` 选择 `sync`（默认）/ `colocate_async` / `separate_async` → 调用 `trainer.init()` → `init_agent_loop_manager()` → `trainer.fit(agent_loop_manager)`。',
          ],
        },
        {
          type: 'table',
          title: '【已验证】verl RL 训练 Parquet 数据列结构与 RLHFDataset 输出契约',
          headers: ['Parquet 列名（`gsm8k/train.parquet` 7473 行实测）', '示例结构 / 含义', '在 RL 流程中的实际去向'],
          rows: [
            ['`data_source`', '`"openai/gsm8k"`', '被 `default_compute_score` 用作路由键，分发到 `gsm8k.compute_score` 等规则校验器'],
            ['`prompt`', '`[{"role": "user", "content": "... output the final answer after \\"####\\"."}]`', 'Chat 消息列表；`RLHFDataset.__getitem__` 只透传为 `raw_prompt`，**不在 Dataset 阶段分词**'],
            ['`ability`', '领域能力标识（如 `"math"`）', '用于分桶评测统计与自定义过滤/路由'],
            ['`reward_model`', '`{"ground_truth": "72", "style": "rule"}`', '流式打分时取出 `ground_truth` 喂给 Verifier（支持与模型 RM 共用接口）'],
            ['`extra_info`', '`{"answer": ..., "index": ..., "question": ..., "split": "train"}`', '透传至 `AgentLoop` / `RewardLoop` 用于多轮环境参数或日志溯源'],
            ['`dummy_tensor`（Dataset 生成）', '`collate_fn` 堆叠为 `[B, 1]` 占位张量（实测 `[4, 1]`）', '仅为了满足旧 `DataProto.batch` TensorDict 非空校验（源码标注 TODO）'],
          ],
        },
        {
          type: 'bullets',
          title: 'Worker Group 构建与单控制器 RPC 分发机制（PPOTrainer._setup 源码剖析）【推断】',
          items: [
            {
              label: '1. 资源池与合并 Actor（`create_colocated_worker_cls`）',
              detail:
                '`_init_resource_pool_mgr` 创建 Ray Placement Group（默认 `"global_pool": [n_gpus_per_node] * nnodes`）。`create_colocated_worker_cls(class_dict)` 把同一资源池中的角色合并成一个 Ray Actor 类 **`WorkerDict`**，再用 `RayWorkerGroup` 在池内每张卡起一个 Actor 进程，随后 `wg.spawn(prefix_set)` 切出各角色的逻辑句柄视图。',
            },
            {
              label: '2. 角色映射与 GRPO 自动裁剪 Critic',
              detail:
                '默认角色为 `Role.ActorRolloutRef`（即 **`ActorRolloutRefWorker`** 一人兼管 Actor 训练引擎、Reference 冻结引擎和 Rollout `ServerAdapter`；LoRA 下用 `Role.ActorRollout` 并设 `ref_in_actor=True` 通过关闭 adapter 省掉第二份底座）。**仅当 `adv_estimator == gae` 时才会起 `Role.Critic`**；跑 GRPO 时只起 `actor_rollout_ref` 一组 Worker，日志打印 `"Disabled critic as algorithm.adv_estimator != gae"`。',
            },
            {
              label: '3. `@register(dispatch_mode=...)` 魔法装饰器',
              detail:
                'Worker 方法通过 `@register(dispatch_mode=make_nd_compute_dataproto_dispatch_fn(mesh_name="actor"))` 声明“Driver 传来的整批数据该如何按 DP Rank 切分（Scatter）、如何收回拼接（Gather）”。Driver 只需要写一行 `actor_rollout_wg.compute_log_prob(batch)`，就完成了对全部分布式训练 Rank 的 RPC 调度，控制逻辑集中且极易调试。',
            },
            {
              label: '4. `LLMServerManager`（Async Server 唯一化）与 `RewardLoopManager`',
              detail:
                '`LLMServerManager.create()` 为每个 Rollout 副本启动独立 **`vLLMHttpServer`** Ray Actor 并与训练进程里的 `ServerAdapter` 绑定；在 v0.10.0 中 **`rollout.mode` 永远是 `async`**（旧同步模式已废弃）。同时 `RewardLoopManager` 负责流式规则/模型奖励调用（`verl 0.11.0.dev` 起内置 `reward_score` 模块已搬迁至 `verl/experimental/reward_loop/reward_score/`）。',
            },
          ],
        },
      ],
    },
    {
      id: 'ch11-verl-step-loop',
      title: '11.5 V1 训练主循环解剖：_step_once 十步时序、TransferQueue 与旧版 fit 对照',
      level: '深入',
      summary: '逐行跟进 v0.10.0 PPOTrainer._step_once 顺序，看清流式 AgentLoop 与 TransferQueue 如何运转，并与 ≤ v0.9 旧版 RayPPOTrainer.fit 做完整对照。',
      blocks: [
        {
          type: 'interactive',
          id: 'verl-step-timeline',
          title: 'verl v0.10.0 V1 一个 Step 的 10 步时序与耗时分解',
          description: '逐步点击 10 个核心步骤对比 V1 与旧版 ≤0.9 差异，并切换查看 r02 集群日志实测耗时与 balance_batch 均衡前后数据。',
        },
        {
          type: 'prose',
          paragraphs: [
            '在 v0.10.0 `PPOTrainer._fit` 中，外层循环按 `global_steps <= total_training_steps` 推进：`step()` → `save_checkpoint` → `on_step_end()`（Sync 模式在此执行 `checkpoint_manager.update_weights(global_steps)`）→ 按 `test_freq` 验证 → `_compute_metrics` → `tq.kv_clear`。其中 `step()` 先调 `prepare_step()` 把本步的 `train_batch_size` 个 Prompt 交给 `agent_loop_manager.generate_sequences`（每个 Prompt 分配唯一 `uid = uuid4`），随后按 `parameter_sync_step`（默认 1）进入 `_step_once` 的十步主流程【源码推断 + r02 日志 `timing_s/*` 顺序印证】：',
            '1）**`gen`（采样与流式打分收回）**：`AgentLoopWorkerTQ._run_prompt` 为每个 Prompt 并发起 `rollout.n` 个 `_run_agent_loop(session_id=i)`，样本键名 `{uid}_{session_id}_{index}`。在 `SingleTurnAgentLoop` 中，rollout 侧才用 `apply_chat_template` 将 `raw_prompt` 编成 `prompt_ids`，打到 `vLLMHttpServer` 生成后按 `response_length` 截断（多轮工具调用走 `ToolAgentLoop`，工具返回的 token 置 `response_mask=0`）。每条一完成立刻触发 `_agent_loop_postprocess → _compute_score` 写入 `rm_scores` 并落入 `TransferQueue`。主循环通过 `replay_buffer.sample()` 取回已生成且已打分的样本，随后 `on_sample_end()` 在 Sync 模式下立即调用 **`sleep_replicas()`** 释放 vLLM 显存。',
            '2）**`reward`（可选共卡补充）**：只有当未起远程流式 RewardLoop（`reward_loop_worker_handles is None`，例如共卡神经 RM）时，才在此处补充 `_compute_reward_colocate`；常规 RLVR 规则奖励（如 `gsm8k.compute_score` 实测严格匹配 `#### 数字`：`"#### 72" → 1.0`、`"The answer is 72" → 0.0`、`"#### 12345" → 0.0`）早已在步骤 1 流式完成。',
            '3）**`_balance_batch`（DP 序列长度均衡）**：默认 `trainer.balance_batch: true`，调用 `get_seqlen_balanced_partitions` 按总 token 数在 DP Rank 间做等规模均分。CPU 离线实测对 `[10,900,20,800,30,700,40,600]` 切分 `k=2` 时两卡负载精确拉平至 **`1550` vs `1550`**（`[[2,3,4,5],[0,1,6,7]]`）；在 `r02_4node_pre8780.log` 第 1 步更把 Rank 间极差从 `10,552`（`7518~18070`）一举压到 `8`（`13551~13559`）！注意均衡会改变 batch 内样本先后排列：GRPO 优势按 `uid` 聚合完全不受影响，但会影响随后的 mini-batch 划分子集。',
            '4）**`old_log_prob` 与 `ref`（两次独立前向）**：先由 `actor_rollout_wg.compute_log_prob` 用训练引擎重算 `old_log_probs` 与 `actor/entropy`（校准训推数值差异）；若开启 `use_kl_loss` 或 `use_kl_in_reward`，再独立调 `ref_policy_wg.compute_ref_log_prob` 算基准。**注意这两步是两次独立前向，而非合批一次完成**。',
            '5）**`values` → `adv` → `update_critic` → `update_actor` → `update_weights`**：仅有 GAE 时跑 Critic 前向算 `values` 并更新 Critic；`adv` 在 CPU Driver 上秒级算出；`update_actor` 按 `ppo_mini_batch_size × rollout.n` 切分跑 `ppo_epochs` 轮；最后在 `on_step_end()` 同步新权重并清理 `TransferQueue`。',
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: '旧版 RayPPOTrainer.fit 循环（≤ v0.9）对照框',
          body: [
            '由于网上大量教程与团队遗留仓库（如集群上的 `LB/verl` `893ea28`）仍停留在 `≤ v0.9`，下面精确对照旧版与 V1 的异同：',
            '• **主循环顺序相同，但完全同步阻塞**：旧版 `ray_trainer.py::fit()`（第 1359–1766 行）在 Driver 内同步顺序执行：`gen`（显式调 `gen_batch.repeat(repeat_times=rollout.n, interleave=True)`，【已验证】`interleave=True` 把 `[a,b,c]` 变为 `[a,a,b,b,c,c]` 而 `False` 为 `[a,b,c,a,b,c]`）→ `sleep_replicas()` → `batch.union(gen_batch_output)` → `compute_response_mask` → `_balance_batch` → `reward_loop/reward_fn` → `_compute_old_log_prob` → `_compute_ref_log_prob` → `values` → `compute_advantage` → `update_critic` → `update_actor` → `_save_checkpoint` → `update_weights`。',
            '• **核心架构差别在“数据载体”与“奖励时机”**：旧版用整批对齐填充的 **`DataProto`**（`TensorDict` 张量 + `non_tensor_batch` numpy object 数组）在 Driver 和 Worker 间来回传递，奖励在全 batch 生成结束后统一批算；**v0.10.0 V1** 改用 **`TransferQueue`（`KVBatchMeta`）**，由 `AgentLoop` 单条完成后立刻异步触发流式打分，从而顺滑支持 `colocate_async` 与 `separate_async` 异步重叠流水。',
          ],
        },
      ],
    },
    {
      id: 'ch11-hybrid-engine',
      title: '11.6 Hybrid Engine 权重重分片、Sleep/Wake 两阶段唤醒与分离同步',
      level: '深入',
      summary: '揭穿旧论文“FSDPVLLMShardingManager 同进程切网格”在现代 verl 源码中的消失真相，读懂两阶段唤醒 + 2048 MB CUDA IPC/ZMQ 权重同步。',
      blocks: [
        {
          type: 'interactive',
          id: 'hybrid-engine-resharding',
          title: 'verl Hybrid Engine 权重重分片与两阶段唤醒示意',
          description: '对比“共卡 (backend=naive CUDA IPC)”与“训推分离 (nccl/hccl/nixl/mooncake)”两种拓扑下的显存切换与参数流。',
        },
        {
          type: 'prose',
          paragraphs: [
            '许多解读早期 3D-HybridEngine 论文的文章仍在大篇幅介绍 `FSDPVLLMShardingManager` 如何在同一进程内重排 `device_mesh`。【已验证（源码静态检索）】在 `893ea28`（v0.8+96）与 `v0.10.0` 两份代码库中，**`FSDPVLLMShardingManager` 类已经完全不存在**（`rg ShardingManager` 仅命中 `verl/utils/ulysses.py` 的序列并行分片管理器，与训推转换无关）。',
            '现代 verl 的做法更解耦也更通用：**训练引擎（FSDP / Megatron）与推理引擎（始终为 async `vLLMHttpServer`）各自保持独立的最优并行拓扑**，中间通过 `CheckpointEngineManager` 桥接【以下流程基于 `engine_workers.py::update_weights`、`checkpoint_engine/base.py` 与 `vllm_rollout.py` 源码精读推断，未在 GPU 上做显存 trace】：',
          ],
        },
        {
          type: 'bullets',
          title: '共卡模式（checkpoint_engine.backend=naive）两阶段唤醒 6 步流程【推断】',
          items: [
            {
              label: 'Step 1 · 推理副本休眠（`sleep_replicas`）',
              detail:
                'Rollout 样本收齐后进入休眠，卸载/释放权重和 KV Cache 显存（`sleep_level` 默认受 `VLLM_SLEEP_LEVEL` 控制；使用 LoRA 或 `layered_summon` 时置 1）。',
            },
            {
              label: 'Step 2 · Phase 1 唤醒：`rollout.resume(tags=["weights"])`',
              detail:
                '同步权重前**只唤醒权重显存区，绝不先申请大块 KV Cache**——否则接下来训练侧 `all-gather` 参数瞬间就可能触发 OOM。',
            },
            {
              label: 'Step 3 · 训练侧流式吐出 HF 全量张量（`get_per_tensor_param`）',
              detail:
                '生成器逐张量产出完整 HuggingFace 命名权重（FSDP 在这里按层做 `all-gather`，因此训练侧平时无需常驻完整参数，兼顾分片省显存与异构并行解耦）。',
            },
            {
              label: 'Step 4 · `ServerAdapter` 分桶 CUDA IPC + ZMQ 推送',
              detail:
                '`BucketedWeightSender` 按 `update_weights_bucket_megabytes: 2048`（默认 2 GB）凑桶，经 **`CUDA IPC + ZMQ`**（`ipc:///tmp/rl-colocate-zmq-{job}-replica-{r}-rank-{k}.sock`，不支持 IPC 时回退共享内存）传给 `vLLMHttpServer` 的 `update_weights_from_ipc`；vLLM 按自身 Rollout TP 切分加载后调用 `clear_kv_cache`。',
            },
            {
              label: 'Step 5 · 可选 CPU Offload 与清碎片',
              detail:
                '如有需要把 Actor 优化器/参数 offload 回 CPU，并执行 `aggressive_empty_cache()` 为下一步腾出连续显存块。',
            },
            {
              label: 'Step 6 · Phase 2 唤醒：`rollout.resume(tags=["kv_cache"])`',
              detail:
                '新权重安全落位且同步临时缓冲释放后，再唤醒并分配 PagedAttention KV Cache，开启新一轮 Rollout 生成。',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'ascend',
          title: '训推分离后端与华为昇腾 NPU（HCCL / vLLM-Ascend）验证边界提示',
          body: [
            '1. **训推分离分支（源码已确认）**：当 `backend` 设为 `nccl`、`hccl`、`nixl`、`mooncake` 或 `kimi_ckpt_engine` 时（`CheckpointEngineRegistry` 均已注册；注意 V1 sync 模式下若非 `vllm_ipc` 会强制走 `naive`），同步流程改为：`abort_replicas → release_kv_cache → build_process_group → send/receive_weights → resume_kv_cache → resume_generation`。',
            '2. **【未验证声明】昇腾 NPU 生态细节**：[第 4 章 4.3](/chapter/rl-flow#ch4-infra-verl) 所提及的 `vLLM-Ascend` `rl_config` 禁用 `FRACTAL_NZ`、`backend=nccl` 自动映射 HCCL 以及 `MindSpeed-RL` 进入维护期等生态描述，**在本 8×NVIDIA A800 集群均无法实测验证**，在昇腾 910B/910C 上落地时请以所用 `verl` 与 `vLLM-Ascend` 发行说明为准。',
          ],
        },
      ],
    },
    {
      id: 'ch11-grpo-config-metrics',
      title: '11.7 GRPO 数值推演、关键 Config 键、日志指标精读与常见坑',
      level: '深入',
      summary: '用具体数字手算验证 GRPO 组内优势、对照注册表与 v0.10.0 默认配置，并逐项拆解真实集群 V1 日志的每一行监控指标。',
      blocks: [
        {
          type: 'math',
          title: 'verl compute_grpo_outcome_advantage 精确定义与无偏标准差细节',
          formula:
            'S_i = \\sum_t r_{i,t}, \\qquad \\hat{A}_i = \\begin{cases} 0, & \\text{if } \\mathrm{all\\_equal}(S_{g(i)}) \\text{ or } |g(i)|=1 \\text{ with } \\mu=0 \\\\[4pt] \\dfrac{S_i - \\mu_{g(i)}}{\\sigma_{\\text{unbiased}}(S_{g(i)}) + \\varepsilon}, & \\text{norm\\_adv\\_by\\_std} = \\text{True} \\\\[6pt] S_i - \\mu_{g(i)}, & \\text{norm\\_adv\\_by\\_std} = \\text{False (Dr.GRPO)} \\end{cases}',
          explanation:
            '源码细节：① 按 `uid` 聚合同题组 $g(i)$；② 使用 PyTorch 默认无偏标准差 **`torch.std()`（分母 $n-1$）** 而非有偏标准差 $\\sqrt{\\mathrm{var}}$；③ 组大小为 1 时默认均值 `0`、标准差 `1`；④ 随后乘 `response_mask` 广播到有效回复 Token（仅限生成 Token，工具观察位为 0）。',
        },
        {
          type: 'table',
          title: '【已验证】GRPO 玩具数值复现（3 个 Prompt × 4 样本，与 0.9.0.dev & 0.11.0.dev 两份源码完全一致）',
          headers: ['Prompt 组（`uid`）', '组内原始奖励 $S$', '默认（`norm_adv_by_std=True`, $n-1$）', 'Dr.GRPO 风格（`norm_adv_by_std=False`）', '工程意义'],
          rows: [
            [
              '`p0`（1 对 3 错）',
              '`[1, 0, 0, 0]`',
              '`[+1.500, -0.500, -0.500, -0.500]`',
              '`[+0.75, -0.25, -0.25, -0.25]`',
              '均值 $0.25$、无偏 $\\sigma = \\sqrt{((0.75)^2 + 3\\times 0.25^2)/3} = 0.5$，$(1-0.25)/0.5 = +1.500$',
            ],
            [
              '`p1`（2 对 2 错）',
              '`[1, 1, 0, 0]`',
              '`[+0.866, +0.866, -0.866, -0.866]`',
              '`[+0.50, +0.50, -0.50, -0.50]`',
              '均值 $0.50$、无偏 $\\sigma = \\sqrt{4\\times 0.25/3} = 1/\\sqrt{3} \\approx 0.5774$，$0.5/0.5774 = +0.866$',
            ],
            [
              '`p2`（全错 / 全对组）',
              '`[0, 0, 0, 0]`',
              '`[0.000, 0.000, 0.000, 0.000]`',
              '`[0.00, 0.00, 0.00, 0.00]`',
              '**全同组优势严格为 0 → 对梯度贡献为 0**（这是 DAPO Dynamic Sampling 要过滤并补采的根本原因）',
            ],
          ],
        },
        {
          type: 'prose',
          paragraphs: [
            '在 `ppo_loss`（`workers/utils/losses.py` + `core_algos.py::compute_policy_loss_vanilla`）中，Actor 更新除了计算 $\\mathrm{ratio} = \\exp(\\log\\pi_\\theta - \\log\\pi_{\\text{old}})$ 和标准裁剪 `max(-A * ratio, -A * clip(ratio, 1-ε_low, 1+ε_high))` 外，当 $A < 0$ 时还会额外套用 **dual-clip（`clip_ratio_c = 3.0`）** 防止负优势样本概率ratio过大导致梯度爆炸，并支持 `-entropy_coeff * entropy` 与 `kl_loss_coef * kl_penalty(..., "low_var_kl")`。【已验证】查询 `ADV_ESTIMATOR_REGISTRY` 与 `POLICY_LOSS_REGISTRY` 可知：`DAPO / GSPO / CISPO / GPG / SAPO` 在 verl 里**并非单独的 Trainer 类，而是 `policy_loss.loss_mode` 与 `clip_ratio_low/high`、过滤开关的组合**（`0.11.0.dev` 在 `0.9.0.dev` 的 11 种 loss mode 上另新增了 `dro`）。',
          ],
        },
        {
          type: 'table',
          title: 'verl v0.10.0 核心 Hydra Config 默认值与极易踩错键（_generated_ppo_trainer.yaml）',
          headers: ['Config 键路径', 'v0.10.0 默认值', 'GRPO 实战注意点 / 坑'],
          rows: [
            ['`algorithm.adv_estimator`', '`gae`', '**极易遗漏！默认不是 GRPO**，不显式改为 `grpo` 会拉起 Critic 并报错/浪费显存'],
            ['`actor_rollout_ref.rollout.name`', '`???`（必填缺失）', '启动必须显式指定 `vllm` / `sglang` / `trtllm`；`rollout.mode` 固定为 `async`'],
            ['`actor_rollout_ref.rollout.n`', '`1`', 'GRPO 必须调大（如 `4`、`5`、`8`）；**`train_mini_batch` 内部会把 `ppo_mini_batch_size` 乘以 `rollout.n`**'],
            ['`actor_rollout_ref.actor.ppo_mini_batch_size`', '`256`', '需能整除 `data.train_batch_size`；配合 `use_dynamic_bsz: true` 与 `ppo_max_token_len_per_gpu: 16384` 防长序列 OOM'],
            ['`actor_rollout_ref.actor.use_kl_loss`', '`false`', 'GRPO 常设为 `true` + `kl_loss_coef=0.001` + `kl_loss_type=low_var_kl`；DAPO 长推理可保持 `false`'],
            ['`actor_rollout_ref.rollout.checkpoint_engine.backend`', '`naive`', '共卡同步使用 `naive`（CUDA IPC + `update_weights_bucket_megabytes: 2048`）；`gpu_memory_utilization` 默认 `0.5`'],
            ['`trainer.use_v1` / `trainer.v1.trainer_mode`', '`true` / `sync`', 'v0.10.0 默认切到 V1（`sync` / `colocate_async` / `separate_async`）；`balance_batch` 默认 `true`'],
          ],
        },
        {
          type: 'table',
          title: '【只读引述真实 V1 日志 r02_4node_pre8780.log】第 1 步启动线与核心指标全解',
          headers: ['指标 / 日志条目', '实测值（Qwen3-0.6B, 32 卡, bs=128, n=4）', '如何读懂它（工程诊断含义）'],
          rows: [
            ['启动时间线', '模型引擎 `~35s` → vLLM+Ckpt `~84s` → 3 步耗时 `26.5s / 17s / 14s`', 'GRPO 日志明确打印 `create worker group dict_keys([\'actor_rollout_ref\'])` 与 `Disabled critic`'],
            ['`timing_s/gen` / `old_log_prob` / `ref` / `adv` / `update_actor` / `update_weights`', '`8.53s` / `3.75s` / `1.06s` / `0.27s` / `1.94s` / `1.25s`（`step: 26.4s`）', 'Rollout 生成占大头（~32%）；`old_log_prob` 耗时高于单次 `update_actor`；CPU 算 `adv` 几乎可忽略'],
            ['`critic/score/mean`', '`0.2266`', '虽然关掉了 Critic，GRPO 奖励均值仍沿用 `critic/score/mean` 前缀上报（约 22.7% 样本答对）'],
            ['`critic/advantages/max` & `min`', '`+1.49999...` / `-1.49999...`', '完美印证前面手算结果：`n=4` 组里 1 对 3 错时优势恰为 `(1-0.25)/0.5 = +1.5` 与 `-1.5`！'],
            ['`response_length/mean` & `clip_ratio`', '`762.6` / `0.367`（`num_turns/mean: 2.0`）', '有 36.7% 响应撞到最大长度截断，若继续攀升需检查过长惩罚或放宽 `max_response_length`'],
            ['`actor/entropy` & `pg_clipfrac`', '`0.475` / `1.7e-4`', '策略熵健康未塌缩；极小比率样本触发了 PPO 裁剪'],
            ['`actor/ppo_kl` & `kl_loss` & `grad_norm`', '`-1.2e-6` / `3.4e-4` / `0.416`（`perf/mfu/actor: 0.148`）', '策略相对采样与参考模型漂移非常温和，梯度范数稳定'],
            ['`global_seqlen` 均衡前后', '`7518 ~ 18070` → `13551 ~ 13559`', '长短序列混杂极差 `10,552` 被 `balance_batch` 压到 **`8`**，消除慢卡等待'],
          ],
          note: '注：上表指标源自集群上他人已运行的 V1 开发日志 `r02_4node_pre8780.log`（只读分析）；同目录失败日志 `r01_1node_base.log` 还记录了一个经典环境坑——`vllm 0.24` 与较新 `verl` 版本不匹配会报 `cannot import name \'start_reload\' from \'vllm.model_executor.model_loader.reload\'`。',
        },
        {
          type: 'code',
          title: '【未上卡实跑 · 参考样板】verl v0.10.0 最小 GRPO 启动脚本（参照官方 run_qwen3_8b_fsdp.sh 整理）',
          language: 'bash',
          code: `# 注意：本调研未在集群 GPU 上亲自跑通以下在线命令（因同节点已有他方作业占用 GPU/Ray）。
# 运行前请务必在本地核对 verl 与 vLLM 版本匹配，并确保已从 LLaMA-Factory export 完整 HF 目录。
python3 -m verl.trainer.main_ppo \\
  algorithm.adv_estimator=grpo \\
  data.train_files=/path/to/train.parquet \\
  data.val_files=/path/to/test.parquet \\
  data.train_batch_size=1024 \\
  data.max_prompt_length=1024 \\
  data.max_response_length=2048 \\
  actor_rollout_ref.model.path=/path/to/sft_export_hf_dir \\
  actor_rollout_ref.actor.optim.lr=1e-6 \\
  actor_rollout_ref.actor.ppo_mini_batch_size=256 \\
  actor_rollout_ref.actor.use_dynamic_bsz=true \\
  actor_rollout_ref.actor.ppo_max_token_len_per_gpu=24576 \\
  actor_rollout_ref.actor.use_kl_loss=true \\
  actor_rollout_ref.actor.kl_loss_coef=0.001 \\
  actor_rollout_ref.actor.kl_loss_type=low_var_kl \\
  actor_rollout_ref.rollout.name=vllm \\
  actor_rollout_ref.rollout.n=5 \\
  actor_rollout_ref.rollout.tensor_model_parallel_size=2 \\
  actor_rollout_ref.rollout.gpu_memory_utilization=0.5 \\
  trainer.n_gpus_per_node=8 \\
  trainer.nnodes=1 \\
  trainer.total_epochs=15`,
          caption:
            '关键默认提醒：`use_v1=true`、`v1.trainer_mode=sync`、`rollout.mode=async`、`balance_batch=true` 在 v0.10.0 均已默认开启；若需单机快速 smoke test 可下调 `train_batch_size` / `ppo_mini_batch_size` 与 `trainer.total_training_steps=2`。',
        },
      ],
    },
    {
      id: 'ch11-verification-boundaries',
      title: '11.8 本地离线验证代码与全章证据审计矩阵',
      level: '深入',
      summary: '提供可直接 CPU 离线运行的 PyTorch 校验脚本验证 Label Mask、Neat Packing 4D 隔离、GRPO 数值与均衡划分，并公开全部未验证边界。',
      blocks: [
        {
          type: 'code',
          title: '【本地 CPU 离线可运行】LLaMA-Factory Mask / Neat Packing 与 verl GRPO / Balance 校验代码',
          language: 'python',
          code: verlLfCode,
          caption:
            '单一代码源（`src/data/chapters/code/verl_lf_pipeline.py`），已通过 `pnpm verify:frameworks` 在离线 CPU 环境验证 Causal Shift 逐位一致、`neat_packing` 零跨样本泄漏、GRPO 数值复现与等规模负载均衡。',
        },
        {
          type: 'table',
          title: '全章技术声明证据审计表（诚实清单）',
          headers: ['能力 / 路径 / 结论', '当前验证状态', '依据来源或受限原因'],
          rows: [
            [
              'LLaMA-Factory E1–E12（模板/Mask/`openai` 坑/Packing/单双卡 `torchrun`/LoRA/Export）',
              '**已验证**（8×A800 实跑）',
              '集群 `/home/ma-user/work/LB/exp/verl_llamafactory/lf_data/` 下真实脚本与日志输出',
            ],
            [
              'verl Parquet 列、`RLHFDataset` 字段、`gsm8k` 规则、GRPO 优势、注册表、`repeat`、`balance_batch`',
              '**已验证**（8×A800 CPU 实跑）',
              '两份源码（`0.9.0.dev` 与 `0.11.0.dev`）下 `exp_verl_cpu.py` 与本地 `pnpm verify:frameworks`',
            ],
            [
              'verl V1 启动线、`timing_s/*`、步耗与 `global_seqlen` 实测值',
              '**已验证**（只读他人集群日志）',
              '直接引述同节点 `LB/bughunt-verl/logs/r02_4node_pre8780.log` 与 `r01_1node_base.log`',
            ],
            [
              'verl V1 `_step_once` 语义、`ppo_loss`、Hybrid Engine IPC 两阶段唤醒 6 步、`FSDPVLLMShardingManager` 移除',
              '**推断**（源码精读 / `rg` 确认）',
              '精读 `v0.10.0`（`769b3e6`）与 `893ea28` 源码得出，**未在 GPU 上挂 profiler/trace 实跑**',
            ],
            [
              'LLaMA-Factory DeepSpeed/FSDP、`stage: dpo/ppo/kto/rm`、`USE_V1` (`v1/`)',
              '**推断 / 未实跑**',
              '仅确认文件结构与 `tuner.py` 分发，未做多机 DeepSpeed 或其他 stage 实测',
            ],
            [
              'verl 在线 GRPO 多卡 GPU 实跑、Megatron 后端、**昇腾 NPU（HCCL / `vLLM-Ascend` / `FRACTAL_NZ`）**',
              '**未验证 / 被阻塞**',
              '节点同卡有他方 Ray 作业未敢抢占；集群为 NVIDIA A800 无 NPU，且未装 Megatron',
            ],
          ],
        },
      ],
    },
  ],
}
