import type { InterviewQuestion } from '../types'

export const INFRA_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'infra-zero-stages',
    topic: 'infra',
    title: 'DeepSpeed ZeRO-1/2/3 各切分了什么？显存怎么估算？',
    difficulty: '进阶',
    sources: ['al-163', 'al-csdn-1', 'x-zero-3d'],
    spoken:
      '混合精度 + AdamW 训练时，每个参数大约要 16 字节：半精度权重 2、半精度梯度 2、FP32 主权重 4、Adam 一阶矩 4、二阶矩 4。普通数据并行每张卡都存一整份，冗余很大。ZeRO 就是把这些冗余在数据并行组内切开：ZeRO-1 切优化器状态，ZeRO-2 再切梯度，ZeRO-3 连参数也切，前向和反向时按层 all-gather 临时拼回来。ZeRO-1/2 的通信量和普通 DP 基本一样，ZeRO-3 大约多一半。',
    deep: [
      '**显存账本**：设参数量为 $\\Psi$、DP 组大小为 $N$。模型状态总量约 $2\\Psi + 2\\Psi + 12\\Psi = 16\\Psi$ 字节，其中 $12\\Psi$ 是 FP32 主权重 + Adam 的 $m$、$v$。',
      '**每卡模型状态**：普通 DP 为 $16\\Psi$；ZeRO-1 为 $4\\Psi + 12\\Psi/N$；ZeRO-2 为 $2\\Psi + 14\\Psi/N$；ZeRO-3 为 $16\\Psi/N$。例如 7B 模型、8 卡 ZeRO-3：$16 \\times 7 / 8 = 14$ GB 模型状态，激活值、临时 buffer 与碎片需另算。',
      '**通信**：普通 DP 的梯度 all-reduce 等价于 reduce-scatter + all-gather，约 $2\\Psi$。ZeRO-1/2 用 reduce-scatter 把梯度分到各自负责的分片，更新后再 all-gather 参数，总量仍约 $2\\Psi$。ZeRO-3 在前向和反向各需一次参数 all-gather，加上梯度 reduce-scatter，约 $3\\Psi$。',
      '**ZeRO-Offload / Infinity**：把优化器状态（甚至参数）放到 CPU 内存或 NVMe，用 PCIe 带宽和 CPU 计算换显存，适合卡少但想训更大模型的场景，吞吐会明显下降。',
    ],
    followups: [
      '为什么 FP32 主权重不能省？（见混合精度那题）',
      'ZeRO-3 和 PyTorch FSDP 有什么异同？',
      'ZeRO-3 下 `model.state_dict()` 为什么拿不到完整权重？保存 checkpoint 要注意什么？',
      '激活值显存和 batch size、序列长度是什么关系？ZeRO 能省激活吗？',
    ],
    pitfalls: [
      '把 16 字节记成“权重 2 + 梯度 2”只有 4 字节，忽略了优化器状态才是大头。',
      '以为 ZeRO 能减少激活显存：ZeRO 只切模型状态，激活要靠重计算、序列并行等手段。',
      '说 ZeRO-3 通信量是 DP 的 3 倍——实际约 1.5 倍（$3\\Psi$ 对 $2\\Psi$）。',
    ],
    related: ['hardware-codesign#ch7-parallel-zero-collectives', 'hardware-codesign#ch7-memory-calculator'],
    interactive: 'memory-calculator',
    uncertain:
      '16Ψ 是 AdamW + 混合精度的典型口径；使用 8-bit 优化器、不同的主权重策略或框架实现时数字会变化，现场估算建议先说明假设。',
  },
  {
    id: 'infra-mixed-precision',
    topic: 'infra',
    title: 'FP16 / BF16 / FP32 有什么区别？混合精度训练为什么要保留 FP32 主权重？',
    difficulty: '入门',
    sources: ['al-163', 'al-csdn-1'],
    spoken:
      'FP16 是 5 位指数、10 位尾数，范围小，最大约 65504，小梯度容易下溢，所以要配合 loss scaling；BF16 是 8 位指数、7 位尾数，范围和 FP32 一样，基本不需要 loss scaling，但精度更低。混合精度的做法是前向反向用半精度算，权重更新用 FP32 主权重：因为学习率乘梯度的更新量往往比半精度权重的最小刻度还小，直接在半精度上加会被舍入掉。',
    deep: [
      '**位宽对比**：FP32 = 1 符号 + 8 指数 + 23 尾数；FP16 = 1 + 5 + 10；BF16 = 1 + 8 + 7。指数位决定动态范围，尾数位决定相对精度。',
      '**loss scaling**：FP16 下把 loss 乘一个放大系数再反向，让小梯度不下溢；更新前把梯度除回来，若检测到 inf/NaN 就跳过该步并减小系数（动态 loss scaling）。BF16 范围足够，一般不需要。',
      '**为什么要 FP32 主权重**：更新量 $\\eta g$ 常在 $10^{-6}$ 量级，而 BF16 在 1 附近的最小间隔约 $2^{-7}\\approx 0.0078$，直接相加会被舍入为 0，导致“权重不动”。所以优化器在 FP32 副本上累加更新，再转成半精度用于下一步计算。',
      '**哪些算子保持 FP32**：softmax、LayerNorm/RMSNorm 的统计量、loss 计算、梯度归约累加等对精度敏感的部分通常用 FP32 计算或累加，AMP 会自动处理大部分情况。',
    ],
    followups: [
      '为什么大模型训练普遍偏好 BF16 而不是 FP16？',
      'INT8 / INT4 量化用于训练还是推理？和混合精度是一回事吗？',
      '训练中出现 loss 变成 NaN，你会按什么顺序排查？',
    ],
    pitfalls: [
      '说“BF16 比 FP16 精度高”——BF16 是范围大、精度低。',
      '以为用了 BF16 就可以去掉 FP32 主权重，结果小学习率阶段训练停滞。',
      '把推理量化（INT8/INT4）和训练混合精度混为一谈。',
    ],
    related: ['hardware-codesign#ch7-memory-calculator', 'foundations#ch1-deep-dive'],
    uncertain:
      'FP8 训练等更低精度方案依赖具体框架与硬件支持，细节变化快，本题未展开。',
  },
  {
    id: 'infra-dp-tp-pp',
    topic: 'infra',
    title: '数据并行、张量并行、流水线并行分别切什么？怎么组合？',
    difficulty: '进阶',
    sources: ['x-zero-3d'],
    spoken:
      '数据并行切的是 batch，每张卡存完整模型、算不同样本，再 all-reduce 梯度；张量并行切的是单层内部的矩阵，一层的计算由多张卡合作完成，每层前向都要通信，所以只适合放在通信最快的那一组卡内；流水线并行按层切成若干 stage，不同 stage 之间只传激活，通信量小但会出现气泡。实际大模型训练通常三者叠加：机内张量并行、跨机流水线并行，最外层数据并行，再加 ZeRO 切优化器状态。',
    deep: [
      '**张量并行（TP）**：以 MLP 为例，第一层权重按列切、第二层按行切，这样中间激活不用通信，只在第二层输出做一次 all-reduce；注意力层按头切分，每张卡算一部分头。每个 Transformer 层前向 2 次、反向 2 次 all-reduce，通信频繁且在关键路径上，所以 TP 组一般不跨节点。',
      '**流水线并行（PP）**：把层分成 $p$ 段，stage 之间点对点传激活。朴素调度的气泡率约 $(p-1)/(m+p-1)$，$m$ 是 micro-batch 数，所以要把 micro-batch 切多一些；1F1B 调度在稳态下交替做一次前向一次反向，把各 stage 需要缓存的激活从 $p$ 份降到约 1 份。',
      '**组合经验**：TP 受限于单层可切分度与通信带宽，通常只在节点内使用；PP 的段数受气泡与显存平衡约束；剩余并行度交给 DP/ZeRO。总并行度 = TP × PP × DP，必须整除可用卡数。',
      '**序列/上下文并行**：长序列时激活与注意力开销随 $L$ 增长，可按序列维再切一刀，与 TP 正交，常用于长上下文训练。',
    ],
    followups: [
      '为什么张量并行一般不跨节点？',
      '流水线气泡怎么算？增大 micro-batch 数有什么副作用？',
      'TP=8、PP=4、DP=4 时总共需要多少张卡？global batch 怎么推？',
      'MoE 的专家并行和这三种并行是什么关系？',
    ],
    pitfalls: [
      '说“张量并行就是把模型按层切”——那是流水线并行。',
      '忽略并行度相乘必须整除卡数，面试现场算错总卡数。',
      '以为增大 micro-batch 数没有代价：会增加需要缓存的激活与调度开销。',
    ],
    related: ['hardware-codesign#ch7-parallel-zero-collectives', 'hardware-codesign#ch7-hbm-sram-fable'],
    interactive: 'zero-sharding',
  },
  {
    id: 'infra-allreduce',
    topic: 'infra',
    title: 'All-Reduce 是怎么实现的？Ring All-Reduce 的通信量是多少？',
    difficulty: '进阶',
    sources: [],
    spoken:
      'All-Reduce 可以拆成 reduce-scatter 加 all-gather 两步。Ring 实现把每张卡的数据切成 N 份排成环，先走 N-1 步 reduce-scatter，每卡得到一个完整归约好的分片，再走 N-1 步 all-gather 把分片传遍全环。每张卡收发的数据量都是 $2(N-1)/N \\cdot S$，与卡数几乎无关，这就是它能扩展的原因；代价是延迟随 N 线性增长。',
    deep: [
      '**常用集合通信原语**：broadcast、reduce、all-reduce、reduce-scatter、all-gather、all-to-all。ZeRO 用 reduce-scatter + all-gather，张量并行用 all-reduce，MoE 的 token 路由用 all-to-all。',
      '**算法选择**：小消息用延迟更低的树形 / halving-doubling 算法，大消息用带宽最优的 ring；NCCL 等库会按消息大小和拓扑自动选择。',
      '**梯度通信优化**：按桶（bucket）聚合小张量减少启动次数；反向过程中边算边通信（overlap）把通信藏在计算后面；梯度累积可以把通信频率降到每 $k$ 个 micro-batch 一次。',
      '**同步语义**：集合通信要求所有 rank 以相同顺序调用，否则死锁。训练卡住时常见原因就是某个 rank 走了不同分支（例如只有部分 rank 触发了日志里的 early return）。',
    ],
    followups: [
      '梯度累积为什么能减少通信？会改变等价 batch size 吗？',
      '为什么 all-to-all 是 MoE 的瓶颈？',
      '通信和计算 overlap 的前提是什么？',
    ],
    pitfalls: [
      '说 ring all-reduce 的通信量是 $N\\cdot S$——每卡通信量其实接近 $2S$，与 $N$ 几乎无关。',
      '忘了 all-reduce 是同步点：有一张慢卡（straggler）全组都会等它。',
      '在部分 rank 上条件性地跳过通信调用，导致训练挂死。',
    ],
    related: ['hardware-codesign#ch7-parallel-zero-collectives'],
    interactive: 'ring-all-reduce',
  },
  {
    id: 'infra-flash-attention',
    topic: 'infra',
    title: 'FlashAttention 为什么能加速？它减少的是计算量还是访存？',
    difficulty: '深入',
    sources: ['al-163', 'al-csdn-1'],
    spoken:
      'FlashAttention 的浮点运算量和标准注意力一样，省的是显存访问。标准实现会把 $L\\times L$ 的注意力矩阵写回显存再读回来做 softmax，带宽成了瓶颈。FlashAttention 把 Q、K、V 分块搬进片上 SRAM，在块内完成乘法、在线 softmax 和加权求和，中间矩阵从不落显存；反向时不存注意力矩阵，而是重算。结果是激活显存从 $O(L^2)$ 降到 $O(L)$，长序列下墙钟时间大幅下降。',
    deep: [
      '**访存瓶颈视角**：注意力是典型的 memory-bound 算子，算术强度低。片上 SRAM 带宽比 HBM 高一个量级但容量只有几十到几百 KB，所以核心思路是“把数据搬进去一次，尽量多算”。',
      '**在线 softmax（online softmax）**：按块累积时维护当前最大值 $m$ 与指数和 $\\ell$，遇到新块就按 $m_{\\text{new}}$ 重新缩放已累积的结果：$O \\leftarrow O \\cdot e^{m_{\\text{old}} - m_{\\text{new}}} + \\dots$，数学上等价于一次性 softmax，同时保持数值稳定。',
      '**反向重算**：不保存 $L\\times L$ 的概率矩阵，只保存 $O$、$m$、$\\ell$，反向时按块重算注意力权重。多算一遍乘法换来显存与带宽的大幅节省，整体仍然更快。',
      '**版本演进**：FlashAttention-2 改进了工作划分与非矩阵乘运算的占比，FlashAttention-3 针对更新的硬件特性（异步与低精度）做了进一步优化。因果掩码下可以跳过上三角的整块，省掉近一半计算。',
    ],
    followups: [
      '在线 softmax 的缩放公式怎么推？为什么数值稳定？',
      'FlashAttention 和 PagedAttention 解决的是同一个问题吗？',
      '推理 decode 阶段（$L_q=1$）FlashAttention 还有收益吗？',
      '为什么说注意力是 memory-bound 而 MLP 更接近 compute-bound？',
    ],
    pitfalls: [
      '说 FlashAttention 把复杂度从 $O(L^2)$ 降到 $O(L)$——计算量仍是 $O(L^2)$，降的是显存占用与 HBM 访问。',
      '把它和稀疏/线性注意力混为一谈：FlashAttention 是精确注意力，结果与标准实现在数值误差内一致。',
      '忽略反向重算这一环，解释不了为什么激活显存能降下来。',
    ],
    related: ['hardware-codesign#ch7-hbm-sram-fable', 'foundations#ch1-transformer-attention'],
    interactive: 'attention-flow',
    codeRef: 'attention-gqa',
  },
  {
    id: 'infra-grad-checkpointing',
    topic: 'infra',
    title: '梯度检查点（重计算）是怎么省显存的？代价是多少？',
    difficulty: '进阶',
    sources: ['al-163'],
    spoken:
      '反向传播需要前向的中间激活，默认全都存着，显存随层数线性增长。梯度检查点只在少数“检查点”处保存激活，其余层的中间结果在反向时由最近的检查点重新前向算出来。如果每 $\\sqrt{N}$ 层设一个检查点，激活显存从 $O(N)$ 降到约 $O(\\sqrt{N})$，代价是多一次前向，训练时间通常增加 20%~35%。',
    deep: [
      '**粒度选择**：最常见的是按 Transformer 层做整层重计算（`gradient_checkpointing_enable`）；也可以选择性重计算，只对激活大但算得快的部分（如注意力内部）重算，保留 MLP 的激活，性价比更高。',
      '**与其他手段的分工**：ZeRO 切的是模型状态，重计算省的是激活，序列/上下文并行把激活按序列维切开，三者正交，长序列训练常常一起用。',
      '**常见坑**：开启检查点后要关掉 `use_cache`（否则与 KV Cache 冲突并产生警告）；包含随机性的模块（dropout）需要保存并复用 RNG 状态，否则前向两次结果不一致导致梯度错误——框架实现已处理，但自定义 `checkpoint` 调用时要留意；检查点段内若有 `requires_grad=False` 的输入，可能出现反向图断裂。',
      '**估算直觉**：激活显存大致与 $b \\times L \\times d \\times \\text{层数}$ 成正比，注意力部分在未使用 FlashAttention 时还有 $b \\times h \\times L^2$ 项。所以先上 FlashAttention 消掉 $L^2$ 项，再考虑重计算与并行切分。',
    ],
    followups: [
      '为什么说重计算的时间开销约等于多一次前向？',
      '激活显存怎么随 batch size 和序列长度变化？',
      '选择性重计算该优先重算哪部分？',
      '推理时需要梯度检查点吗？',
    ],
    pitfalls: [
      '以为重计算能省模型状态显存——它只省激活。',
      '同时开检查点和 KV Cache，导致报警告甚至行为异常。',
      '在小模型、短序列上盲目开启，白白损失吞吐。',
    ],
    related: ['hardware-codesign#ch7-memory-calculator', 'sft-flow#ch2-hparams-lora'],
    interactive: 'memory-calculator',
    uncertain:
      '“增加 20%~35% 训练时间”是常见经验区间，实际取决于重计算粒度、模型结构与实现，面试中建议说区间而非精确值。',
  },
  {
    id: 'infra-fsdp-vs-zero3',
    topic: 'infra',
    title: 'PyTorch FSDP 和 DeepSpeed ZeRO-3 有什么异同？怎么选？',
    difficulty: '进阶',
    sources: [],
    spoken:
      '两者的核心思想是一样的：把参数、梯度、优化器状态在数据并行组内分片，用到某一层时 all-gather 回来，算完立刻释放。差别主要在工程形态——FSDP 是 PyTorch 原生，用 wrap policy 按模块包装，和原生 API、编译栈结合更顺；DeepSpeed 通过配置文件驱动，自带 offload、ZeRO++ 等一整套功能。训练框架（如 verl、各类 SFT 框架）通常两种后端都支持，选哪个多半取决于团队已有的基建与 checkpoint 格式。',
    deep: [
      '**分片单位**：FSDP 的分片粒度由 wrap policy 决定，常见做法是按 Transformer 层包装（`transformer_auto_wrap_policy`）；包得太粗省不了显存，包得太细通信次数暴增。ZeRO-3 由框架自动按参数组处理。',
      '**checkpoint 形态**：分片训练下每个 rank 只持有部分权重。FSDP 提供 `FULL_STATE_DICT`（汇聚到 rank0，可能 OOM）与 `SHARDED_STATE_DICT`（分片保存，推荐大模型使用）；DeepSpeed 保存分片状态后需要用转换脚本合成完整权重。导出给推理前务必确认已合并。',
      '**混合分片**：FSDP 的 `HYBRID_SHARD` 在节点内分片、节点间复制，用更多显存换更少的跨节点通信，带宽受限时常常更快；DeepSpeed 侧有 ZeRO++ 等对应优化。',
      '**与 LoRA 的配合**：只训练少量适配器时，优化器状态本就很小，ZeRO-3/FSDP 的收益主要来自切分冻结的基座参数；此时要注意冻结参数的 `requires_grad=False` 与包装策略的交互，否则可能出现“切了但没省”或反向报错。',
    ],
    followups: [
      '为什么 FSDP 的 wrap policy 粒度会影响吞吐？',
      '分片 checkpoint 怎么恢复到不同的并行度？',
      'HYBRID_SHARD 在什么情况下比全局分片更快？',
      'LoRA + ZeRO-3 时显存主要花在哪里？',
    ],
    pitfalls: [
      '直接用 `FULL_STATE_DICT` 保存超大模型，rank0 内存被打爆。',
      '以为换到 FSDP 就能自动省激活显存——仍然需要重计算等手段。',
      '切换框架后沿用旧的 checkpoint 目录结构，导致恢复失败或静默加载不全。',
    ],
    related: ['hardware-codesign#ch7-parallel-zero-collectives', 'rl-flow#ch4-infra-verl'],
    interactive: 'zero-sharding',
    uncertain:
      'FSDP 与 DeepSpeed 的功能边界随版本变化较快（FSDP2、ZeRO++ 等），本题只讲稳定的共性，具体 API 以所用版本文档为准。',
  },
  {
    id: 'infra-activation-oom',
    topic: 'infra',
    title: '训练时 OOM 了，你按什么顺序排查和优化？激活显存怎么估？',
    difficulty: '进阶',
    sources: ['al-163', 'al-csdn-1'],
    spoken:
      '我会先把显存分成四块看：模型状态（权重、梯度、优化器）、激活、临时 buffer 与通信缓冲、以及碎片。先用公式估模型状态，$16\\Psi$ 字节起步；再估激活，它随 batch、序列长度和层数线性增长，未用 FlashAttention 时还有一项随 $L^2$ 增长。然后按“改不动模型结构”的顺序依次上手段：先 FlashAttention 消掉 $L^2$ 项，再减 micro-batch 配梯度累积，再开梯度检查点，再上 ZeRO/FSDP 切模型状态，最后才考虑 offload 或换并行策略。',
    deep: [
      '**激活估算**：单层 Transformer 每 token 需要缓存的激活大致正比于隐藏维 $d$ 乘上一个与实现相关的常数（残差、LayerNorm、QKV、MLP 中间维等），总量约 $c \\cdot b \\cdot L \\cdot d \\cdot n_{\\text{layer}}$ 字节；未使用融合注意力时还要加上 $b \\cdot h \\cdot L^2$ 量级的注意力矩阵项。所以序列翻倍时，前者翻倍、后者翻四倍。',
      '**碎片与缓存**：PyTorch 的缓存分配器会保留已释放的块，`nvidia-smi` 看到的占用通常高于 `torch.cuda.memory_allocated()`。排查时用 `memory_summary()` 或内存快照工具区分“真占用”和“碎片”；变长 batch 容易加剧碎片，可用长度分桶或固定 padding 缓解。',
      '**顺序背后的逻辑**：先做不损失数学等价性的优化（融合算子、梯度累积），再做以时间换显存的（重计算、offload），最后才是改变并行拓扑这类会影响吞吐与复杂度的改动。',
      '**RL 训练的额外开销**：PPO 类流程同时要放 actor、critic、reward、reference 多个模型，显存压力主要来自模型份数而非单次前向；GRPO 这类免 critic 的算法本身就是一种显存优化。',
    ],
    followups: [
      '序列长度从 4K 加到 32K，显存里哪一项涨得最快？',
      '梯度累积和增大 batch size 在数学上等价吗？BN/dropout 会不会有差别？',
      '为什么 `nvidia-smi` 的显存不等于 `memory_allocated`？',
      'PPO 训练显存不够时，有哪些结构性的省法？',
    ],
    pitfalls: [
      '一 OOM 就先去调 ZeRO 等级，忽略了便宜很多的 micro-batch + 梯度累积。',
      '估算只算权重不算优化器状态与激活，结论偏小好几倍。',
      '忽略了评估/生成阶段的显存峰值（长输出 + KV Cache）常常高于训练步本身。',
    ],
    related: ['hardware-codesign#ch7-memory-calculator', 'rl-flow#ch4-infra-verl', 'inference#ch9-prefill-decode-kv'],
    interactive: 'memory-calculator',
    uncertain:
      '激活估算里的常数 $c$ 依实现而变（是否融合算子、是否重计算、注意力实现），这里只给量级关系，不给精确系数。',
  },
  {
    id: 'q-verl-hybrid-sleep-twophase',
    topic: 'infra',
    title: 'verl 共卡 Hybrid Engine 为什么同步权重时要分“先唤醒 weights、再唤醒 kv_cache”两阶段？旧版 ShardingManager 还在吗？',
    difficulty: '深入',
    sources: [],
    spoken:
      '旧论文常讲的 `FSDPVLLMShardingManager` 在 verl `v0.8+96` 与 `v0.10.0` 源码中**已经不存在**（`rg ShardingManager` 仅剩 Ulysses 序列并行工具）。现代 verl 让训练引擎与 `vLLMHttpServer` 保持各自独立的并行度，通过 `CheckpointEngineManager` 桥接：共卡模式生成收齐后先 `sleep_replicas()` 释放 vLLM 权重和 KV 显存留给 FSDP 训练；更新完毕同步时**必须分两阶段唤醒**——Phase 1 只调用 `rollout.resume(tags=["weights"])` 腾出权重要求的显存，随后训练侧通过 `get_per_tensor_param()` 流式 all-gather 完整张量、经 2048 MB 桶 **CUDA IPC + ZMQ** 原地覆写 vLLM 权重；确认接收且释放临时缓冲并清理旧 KV 后，Phase 2 才 `resume(tags=["kv_cache"])` 重新申请大片 KV 池。',
    deep: [
      '如果不分两阶段、在同步一开始就把权重与 KV Cache 一起唤醒，此时训练侧正在为 FSDP `all-gather` 参数与打包传输桶留存峰值显存，推理侧又瞬间吃掉 `gpu_memory_utilization`（如 `0.5`）的 KV 显存，极易当场引发瞬时显存叠峰 OOM。',
      '而在分离部署模式（`backend` 为 `nccl` / `hccl` / `nixl` / `mooncake` / `kimi_ckpt_engine`）下，由于训推不在同一张卡上抢同一块 HBM，同步分支则改为 `abort_replicas → release_kv_cache → build_process_group → send/receive_weights → resume_kv_cache → resume_generation`。',
    ],
    followups: [
      '共卡模式下当硬件不支持 CUDA IPC 时，`ServerAdapter.update_weights` 会回退到什么传输途径？',
      '为什么 LoRA 或 `layered_summon` 时 `sleep_level` 要调整为 1？',
    ],
    pitfalls: [
      '背诵老版本博客“在同一个进程内把 FSDP Mesh 重切成 vLLM TP Mesh”的过时描述。',
      '混淆“权重显存”和“KV Cache 显存”的释放/唤醒顺序，解释不出两阶段唤醒到底在防什么峰值。',
    ],
    related: ['verl-llamafactory#ch11-hybrid-engine', 'rl-flow#ch4-infra-verl', 'hardware-codesign#ch7-parallel-zero-collectives'],
    interactive: 'hybrid-engine-resharding',
    uncertain:
      '上述 6 步同步流程与两阶段细节为精读 verl v0.10.0 源码（`engine_workers.py` / `checkpoint_engine/base.py`）推断所得，未在 8×A800 集群做 GPU 显存 trace 实测。',
  },
  {
    id: 'q-verl-balance-batch',
    topic: 'infra',
    title: 'verl 的 trainer.balance_batch 如何解决长尾等待？打乱 batch 内顺序会破坏 GRPO 吗？',
    difficulty: '进阶',
    sources: [],
    spoken:
      'RL Rollout 产出的回复长度极度参差（比如有的推理 200 token、有的思考到上限 2000 token）。如果不均衡，分到最长序列的 DP Rank 会卡住其余所有卡在 AllReduce / 集合通信处干等（木桶效应）。开启 `trainer.balance_batch: true`（默认开启）后，verl 调用 `get_seqlen_balanced_partitions` 按样本总 token 长度做等基数均衡切分。**它只改变 batch 内样本的物理排列顺序，不改变任何样本携带的 `uid`**——由于 GRPO 优势是在 Driver 端按 `uid` 字典聚合分组计算的，所以优势数学结果完全不受影响；但需注意它**会改变随后切分 `ppo_mini_batch` 时各 mini-batch 的样本构成**。',
    deep: [
      '量化实测效果极为显著：在局部离线测试序列长度 `[10, 900, 20, 800, 30, 700, 40, 600]`、`k=2` 时，算法将两卡总负载精准拉平为 **`1550` vs `1550`**；在集群 `r02_4node_pre8780.log` 第 1 步真实监控里，更把 `global_seqlen` 跨卡极差从均衡前的 **`10,552`（`7518 ~ 18070`）一举压到了 `8`（`13551 ~ 13559`）**。',
      '搭配 `actor.use_dynamic_bsz: true` 与 `ppo_max_token_len_per_gpu`，可以在每张卡内再把各样本按最大 token 预算动态打包成微批，进一步压低短句浪费并防长句 OOM。',
    ],
    followups: [
      '为什么均衡时要求 `equal_size=True`（各 DP Rank 拿到的样本条数必须相等）？',
      '改变了 mini-batch 的样本组合后，对“按长度分桶均衡”和“梯度方差”之间有什么权衡？',
    ],
    pitfalls: [
      '误以为 `balance_batch` 会把同一个 Prompt 的 `rollout.n` 条轨迹硬绑在同一张卡上计算（均衡是全局重排后分散到各卡算 logprob，之后汇聚回 Driver 按 `uid` 算 GRPO 优势）。',
      '忽略 `balance_batch` 对 `ppo_mini_batch` 组成成分的微调影响。',
    ],
    related: ['verl-llamafactory#ch11-verl-step-loop', 'verl-llamafactory#ch11-grpo-config-metrics', 'hardware-codesign#ch7-parallel-zero-collectives'],
    interactive: 'verl-step-timeline',
  },
]
