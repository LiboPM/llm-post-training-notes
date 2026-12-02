import type { Chapter } from './types'

export const ch7HardwareCodesign: Chapter = {
  id: 'ch7',
  number: 7,
  slug: 'hardware-codesign',
  title: '训练中的软硬结合与分布式系统（GPU & 昇腾 NPU）',
  shortTitle: '软硬结合与分布式',
  englishTitle: 'Hardware-Software Co-Design, ZeRO & Ascend NPU',
  subtitle: '深入 HBM/SRAM/昇腾 UB、内存四账本、FlashAttention、3D 并行、ZeRO/FSDP、NCCL/HCCL 集合通信与 RL 训推异构瓶颈。',
  estimatedMinutes: 45,
  tags: ['HBM vs SRAM', 'Memory Calculator', 'FlashAttention', 'ZeRO/FSDP', 'Ring All-Reduce', 'HCCS/CANN/Ascend'],
  keyTakeaways: [
    '算力往往不是卡住速度的元凶——来回搬运 HBM 与片上 SRAM/UB 之间的内存墙才是！',
    'BF16 + AdamW 全参训练静态显存约 16 Bytes × 参数量（Weights 2B + Grads 2B + Master/m/v 12B）。',
    'FlashAttention 通过片上 Tiling + Online Softmax 避免把 O(N²) 注意力矩阵写回 HBM。',
    '昇腾 NPU（如 910B/910C）与 GPU 核心理念相通，但采用 Cube/Vector 分离、显式 UB/L1/L0 DMA 搬运及 HCCS/HCCL 互联。',
  ],
  sections: [
    {
      id: 'ch7-hbm-sram-fable',
      title: '7.1 训练一步时芯片内部物理发生了什么：HBM vs SRAM / 昇腾 UB',
      level: '入门',
      summary: '用“大图书馆仓库与窄书桌”的故事，一秒理解为什么所有系统优化都在围着内存带宽打转。',
      blocks: [
        {
          type: 'fable',
          title: '图书馆大仓库（HBM）与面前的小书桌（SRAM / UB）',
          subtitle: '理解 Memory Wall、Kernel Fusion 与 FlashAttention',
          story: [
            '把算力核心（NVIDIA Tensor Core 或昇腾 Cube Core）想象成一位**每秒能翻完十万行数字的超级学霸**；片外高带宽显存 **HBM（64GB~96GB）** 是十公里外的一座巨大**图书馆仓库**；而芯片内部的 **SRAM / 昇腾 Unified Buffer（几十 KB~几 MB）** 就是学霸面前一张极小的**桌面**。',
            '问题在于：学霸算得飞快，但搬运工每次从十公里外的仓库把书搬到书桌上却极其耗时！如果每算完一个加法（比如先算 $Q K^\\top$），搬运工把中间草稿运回大仓库写一趟 HBM，再搬回来算 Softmax，再运回仓库写一趟……学霸 90% 的时间都在发呆等快递！',
            '**Kernel Fusion（算子融合）与 FlashAttention** 的全部奥秘，就是：**把仓库里的一小摞砖（Tile）一次搬到书桌上，在桌面上把矩阵乘、在线归一化、乘 $V$ 一口气全算完再写回仓库**——学霸瞬间满负荷狂飙！',
          ],
          takeaway:
            '计算单元峰值 FLOPS 增长速度远超 HBM 带宽增速（Arithmetic Intensity 门槛越来越高）。一切算子融合、BF16/FP8 低精度、Activation Checkpointing 甚至 Ascend C Tiling，本质都是在减少 HBM 往返次数或用富余算力换紧缺的 HBM 容量与带宽。',
        },
        {
          type: 'table',
          title: 'GPU (NVIDIA) vs 昇腾 NPU (Ascend Da Vinci) 核心微架构对照',
          headers: ['抽象层级', 'NVIDIA GPU (如 A100/H100)', '华为昇腾 NPU (如 Ascend 910B / 910C)', '工程意义'],
          rows: [
            ['矩阵计算单元', 'Tensor Core（每个 SM 内嵌）', 'Cube Core (AIC)：专攻定长分块矩阵乘累加 (MMA)', '要求维度/词表尽量对齐 16/64/128 倍数以吃满矩阵块'],
            ['向量/标量单元', 'CUDA Core（逐元素、归约、控制）', 'Vector Core (AIV) + Scalar；910B/910C 采用 AIC 与 AIV 物理分离架构', 'RMSNorm、Softmax、RoPE、AdamW 等走 Vector；分离后算子需合理切分流水'],
            ['片上高速缓存', 'Register + Shared Memory / L1 (硬件+编译器共管) + L2', 'Cube 专属 L1 (~512KB)/L0A/L0B/L0C；Vector 专属 Unified Buffer (UB, ~192~256KB) + 共享 L2', '昇腾 Ascend C 需显式编程管理 MTE 搬运与双缓冲 Tiling；大小随具体 SKU 而异'],
            ['片外高带宽主存', 'HBM2e / HBM3 (如 80GB)', 'HBM / Global Memory (910B 常见 64GB，910C 双 Die 参考更高)', '决定单卡能塞下多少模型参数、激活值与 KV Cache'],
            ['软件栈与集合通信', 'CUDA / cuDNN / NCCL / Megatron / PyTorch', 'CANN / Bisheng / torch_npu / HCCL / MindSpeed', '框架层接口高度对齐（如 torch.distributed 映射 HCCL）'],
          ],
          note: '注：昇腾不同细分硬件 SKU（如 910B1/B2/B3/B4 与 910C）的 AI Core 数量、UB 容量与 HBM 带宽存在差异，具体数值请以部署机器 `npu-smi info` 与对应 CANN 文档实测为准。',
        },
      ],
    },
    {
      id: 'ch7-memory-calculator',
      title: '7.2 显存四大家族账本、混合精度与交互式内存计算器',
      level: '进阶',
      summary: '算清 Weights、Gradients、Optimizer States、Activations 到底谁吃掉了你的 64GB / 80GB HBM。',
      blocks: [
        {
          type: 'prose',
          paragraphs: [
            '在标准 **BF16 混合精度 + AdamW** 全参训练中，假设模型参数量为 $\\Psi$（例如 8B 模型 $\\Psi \\approx 8\\times 10^9$），静态显存精确账本如下：',
            '1）**模型权重 (Weights)**：$2\\Psi$ Bytes（BF16）；2）**梯度 (Gradients)**：$2\\Psi$ Bytes（BF16）；3）**AdamW 优化器状态 (Optimizer States)**：为了防止极小学习率更新在 BF16 下舍入归零，必须维护一份 FP32 主权重 ($4\\Psi$)、一阶动量 $m$ ($4\\Psi$) 和二阶动量 $v$ ($4\\Psi$)，合计 **$12\\Psi$ Bytes**！三项相加正好 **$16\\Psi$ Bytes**——8B 模型单份静态训练态就要 **~128 GB**，这就是为什么单卡必爆显存！',
            '此外还有随 `batch_size` 和 `seq_len` 暴涨的 **Activations（前向中间激活）**：为了反向传播求导，前向算出的每一层输入、RMSNorm/SwiGLU 中间结果都要暂存在 HBM。开启 **Gradient Checkpointing（激活重计算）** 只保存每层边界隐藏态，反向用到该层时临时重算前向，通常能把激活显存压缩 **5~10 倍**，仅付出约 **25%~33%** 的额外前向计算时间。',
            '至于 **FP8 训练（H100 / 部分新架构支持 E4M3/E5M2）**：将线性层 GEMM 输入与权重量化为 1 Byte 提升矩阵算力近 2 倍并压低部分激活，但通常仍保留高精度主权重与精细 per-tensor / block scaling，昇腾及国产算力卡上需关注具体型号硬件对 FP8 格式的原生支持情况。',
          ],
        },
        {
          type: 'interactive',
          id: 'memory-calculator',
          title: '大模型 SFT / RL 显存与 HBM 交互式计算器',
          description: '自由组合 Qwen 模型尺寸、卡型（Ascend 910B/910C、H100/A100/H20）、Full/LoRA/GRPO、ZeRO 阶段与 3D 并行度。',
        },
      ],
    },
    {
      id: 'ch7-parallel-zero-collectives',
      title: '7.3 分布式并行、ZeRO/FSDP 与 NCCL/HCCL 集合通信',
      level: '深入',
      summary: '从 DP/TP/PP/CP 到 ZeRO 1/2/3 分片，再到 Ring All-Reduce 的底层带宽数学与高速互联拓扑。',
      blocks: [
        {
          type: 'table',
          title: '四大基础并行维度 (4D Parallelism) 切分对象与通信瓶颈',
          headers: ['并行策略', '切分对象', '核心集合通信原语', '适合跑在哪条链路上'],
          rows: [
            ['DP (数据并行)', '输入 Batch 样本', 'All-Reduce（梯度求平均）', '跨机 RoCE / IB 或机内（通信频率每 Step 一次，易与反向重叠）'],
            ['TP (张量并行)', '单层内权重矩阵列/行切分', '每层前向反向各 2 次 All-Reduce（或 Sequence Parallel 下 Reduce-Scatter + All-Gather）', '极高频极敏感！务必限制在单机机内 NVLink / HCCS 高速域内'],
            ['PP (流水线并行)', '按 Transformer 层数切段', '相邻 Stage 之间点对点 P2P Send/Recv', '通信量极小，适合跨节点扩展，但存在气泡（Bubble，可用 1F1B / Interleaved 压缩）'],
            ['CP / SP (上下文/序列并行)', '长序列 Token 维度切分', 'Ring Attention P2P 环传 KV 或 DeepSpeed Ulysses All-to-All', '超长上下文（32K~128K+ 多模态视频）防单卡激活 OOM'],
          ],
        },
        {
          type: 'interactive',
          id: 'zero-sharding',
          title: 'ZeRO-1 / ZeRO-2 / ZeRO-3 (FSDP) 显存分片动图',
          description: '对比四张卡上 Weights / Grads / OS 的切分方式以及前向反向的 All-Gather / Reduce-Scatter。',
        },
        {
          type: 'interactive',
          id: 'ring-all-reduce',
          title: 'Ring All-Reduce 两阶段环状通信动图',
          description: '一步步追踪 Reduce-Scatter 与 All-Gather 如何让所有 GPU/NPU 以恒定带宽完成全局求和。',
        },
        {
          type: 'prose',
          paragraphs: [
            '记住集合通信（`NCCL` / `HCCL`）四个最常用的核心原语：',
            '• **All-Reduce**：所有卡各有一份同形状梯度，求全局和后每卡都拿到完整结果（拆成 Reduce-Scatter + All-Gather，总传输量约 $2\\frac{N-1}{N}S$）。',
            '• **Reduce-Scatter**：先按元素求和，但把结果均等切块分给各卡（每卡只拿到自己的 $1/N$ 分片，ZeRO-2/3 反向标配）。',
            '• **All-Gather**：每卡只持有一块 $1/N$ 分片，聚合成每卡都一份完整张量（ZeRO-3 / FSDP 前向拼权重标配）。',
            '• **Broadcast / All-to-All**：Broadcast 用于 RL 权重同步把 Rank 0 权重广播到推理卡组；All-to-All 用于 MoE 专家路由（Token 分发）与 Ulysses 序列并行。',
          ],
        },
        {
          type: 'callout',
          tone: 'ascend',
          title: '高速互联与 RL 训推异构本质：为什么 Rollout 和 Train 完全不像同一个工作负载？',
          body: [
            '1. **机内与跨机互联**：NVIDIA 节点内靠 **NVLink / NVSwitch**，跨节点靠 **InfiniBand / RoCE**；华为昇腾 8 卡服务器（如 Atlas 800T A2）机内每张 910B 通过 **7 路 HCCS** 全互联直连其余 7 卡（910C 进化为通过 HCCS Switch 组网、双 Die 间通过片间高速 SIO 互联），跨节点通过 **RoCE v2** 走 RDMA 直接 GM-to-GM 传输。',
            '2. **RL 两大阶段硬件性格撕裂**：**Rollout 生成阶段**是逐 Token 自回归解码，算术强度极低、彻底卡在 HBM 带宽（Memory-BW Bound）且显存大头是动态 KV Cache（受制于 PagedAttention 调度，适合中小 TP + 高并发连续批处理）；而 **Actor Training 阶段**是并行处理整条轨迹，属于密集矩阵计算（Compute Bound）且峰值在梯度+激活（适合 FSDP/ZeRO-3 + 重计算）。把这两阶段拆开或用共卡 Sleep Mode 分时复用，并借助 HCCL/NCCL 分桶广播加速 Weight Sync，正是现代 RL 系统的核心工程挑战！',
          ],
        },
      ],
    },
  ],
}
