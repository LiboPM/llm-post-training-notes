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
]
