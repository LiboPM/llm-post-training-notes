import type { InterviewQuestion } from '../types'

export const INFERENCE_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q-kv-cache',
    topic: 'inference',
    title: 'KV Cache 的原理是什么？为什么省计算却不省显存？显存公式怎么写？',
    difficulty: '入门',
    sources: ['by-ml-2', 'by-ml-3', 'tx-mst-1', 'al-nc-1', 'al-ms-2'],
    spoken:
      '自回归生成时，第 t 步的前缀 K、V 和上一步完全一样，缓存下来就不用每步重算整个前缀，单步从 O(N²) 降到 O(N)。但代价是要把每层、每个 token 的 K 和 V 都常驻显存：大小等于 2 × 层数 × KV 头数 × head_dim × 序列长度 × batch × 字节数，前面的 2 是 K 和 V。所以它换来的是“计算省、显存涨”，长上下文和高并发下 KV Cache 往往比权重还大。',
    deep: [
      '$M_{kv}=2\\cdot L\\cdot H_{kv}\\cdot d_{head}\\cdot N\\cdot B\\cdot \\text{bytes}$。MHA 下 $H_{kv}d_{head}=D$，即 $2LND B\\cdot\\text{bytes}$；GQA 把 $H_{kv}$ 降到 $G$，缓存变成 MHA 的 $G/H$。',
      '举例：$L=80$、$D=8192$、FP16、MHA，每 token 每层存 $2\\times 8192$ 个数约 32KB，80 层约 2.6MB/token；32K 上下文单条序列约 84GB。换成 8 组的 GQA 约为其 1/8。',
      '解码阶段是访存瓶颈而非算力瓶颈：每生成一个 token 都要把权重和整个 KV 读一遍，所以压 KV（GQA/MLA/量化/驱逐）直接换吞吐。',
    ],
    followups: ['PagedAttention 解决了什么问题？', 'KV Cache 量化到 int8/fp8 有什么影响？', '前缀缓存（prefix cache）如何复用？'],
    pitfalls: ['公式漏掉 2（K 和 V）或用 H 而不是 H_kv。', '说“KV Cache 省显存”。'],
    related: ['inference#ch9-prefill-decode-kv'],
    interactive: 'kv-cache',
    codeRef: 'kv-cache-decode',
  },
  {
    id: 'q-prefill-decode',
    topic: 'inference',
    title: 'Prefill 和 Decode 有什么区别？各自的优化手段是什么？为什么要做 PD 分离？',
    difficulty: '进阶',
    sources: ['x-nc-infra', 'tx-mst-1'],
    spoken:
      'Prefill 一次性处理整个 prompt，所有 token 并行，是计算密集型，决定首 token 延迟（TTFT）；Decode 每步只生成一个 token，矩阵乘退化成矩阵-向量，是访存密集型，决定每 token 延迟（TPOT）。Prefill 优化靠 FlashAttention、分块（chunked prefill）、算子融合、长序列并行；Decode 优化靠 KV Cache、连续批处理、PagedAttention、投机解码、量化。两者特性相反，混在同一批里会互相干扰（长 prefill 拖慢所有 decode），所以把它们拆到不同实例上分别优化，代价是要跨实例传输 KV Cache。',
    deep: [
      'Chunked prefill 是另一条路线：把长 prompt 切块与 decode 混合调度，在单集群内平衡 TTFT 与 TPOT，不需要传 KV。',
      'PD 分离的收益在于两边可以用不同的并行策略、不同的批大小甚至不同硬件配置，并能独立扩缩容；KV 传输开销可以用高速互联与分层传输缓解。',
    ],
    followups: ['TTFT 与 TPOT 分别受什么影响？', 'Continuous batching 是怎么工作的？', 'chunked prefill 与 PD 分离怎么选？'],
    pitfalls: ['把 PD 分离误解成流水线并行（PP）与数据并行（DP）的组合。'],
    related: ['inference#ch9-prefill-decode-kv', 'inference#ch9-batching-paged-spec-quant'],
    interactive: 'kv-cache',
  },
  {
    id: 'q-sampling-params',
    topic: 'inference',
    title: 'Temperature、Top-k、Top-p、Beam Search 分别怎么影响生成？如何控制多样性？',
    difficulty: '入门',
    sources: ['by-nc-2', 'tx-mst-1', 'al-ms-2'],
    spoken:
      'Temperature 缩放 logits：T<1 分布更尖、更确定，T>1 更平、更发散，T→0 等于贪心。Top-k 固定保留概率最高的 k 个候选；Top-p（nucleus）按累计概率动态截断，分布尖时候选少、分布平时候选多，比 top-k 更自适应。Beam Search 维护多条候选束按序列分数搜索，适合翻译这类有唯一较优解的任务，开放生成上容易产生重复和乏味文本。另外还有 repetition / presence penalty、min-p、典型采样等。常见顺序是：温度 → top-k → top-p → 采样。',
    deep: [
      '截断类参数（top-k/top-p）改变的是候选集合，温度改变的是集合内的相对比例；二者叠加时顺序会影响结果，所以框架文档都会写明顺序。',
      '工程上要注意：RL 训练时 rollout 用的采样参数要和评测保持一致，否则“训练时好、评测时差”；而 pass@k 评测通常需要 T>0 以保证多样性。',
    ],
    followups: ['贪心一定比采样好吗？', 'top-p 的边界情况（第一个 token 概率就超过 p）怎么处理？', '为什么 RL rollout 常用 T=1？'],
    pitfalls: ['把 top-p 实现成“累计概率 ≤ p”，导致概率最大的 token 也可能被排除。', '混淆 temperature=0 与 top-k=1。'],
    related: ['inference#ch9-sampling-stop'],
    codeRef: 'top-p',
  },
  {
    id: 'q-continuous-batching',
    topic: 'inference',
    title: 'Continuous Batching 与 PagedAttention 分别解决什么问题？',
    difficulty: '进阶',
    sources: ['tx-mst-1', 'al-ms-2', 'x-nc-infra'],
    spoken:
      '静态批处理要等整批里最长的请求结束才能释放，GPU 大量空转；连续批处理以 token 为粒度调度，请求一结束就把位置让给新请求，显著提升吞吐。PagedAttention 解决显存碎片：传统做法按 max_len 预分配连续 KV 空间，浪费严重；它借鉴操作系统分页，把 KV 切成固定大小的块、用块表把逻辑连续的 token 映射到物理不连续的块，利用率接近满格，还能让相同前缀的请求共享块（copy-on-write）。',
    deep: [
      '两者是互补的：连续批处理解决“时间维度”的空转，PagedAttention 解决“空间维度”的浪费，合起来才能把并发推上去。',
      '前缀共享对系统提示、few-shot 模板、多轮对话特别有效；这也是 prefix caching 的基础。',
    ],
    followups: ['块大小怎么选？', '抢占（preemption）与换出如何实现？', 'vLLM 与 SGLang 的机制差异？'],
    pitfalls: ['把连续批处理说成“动态 padding”。'],
    related: ['inference#ch9-batching-paged-spec-quant'],
    interactive: 'paged-attention',
  },
  {
    id: 'q-speculative',
    topic: 'inference',
    title: '投机解码（Speculative Decoding）为什么能加速？它会改变输出分布吗？',
    difficulty: '进阶',
    sources: ['al-ms-2', 'x-nc-infra'],
    spoken:
      '用一个便宜的草稿模型（或模型自身的额外头，如 Medusa/EAGLE）一次猜 k 个 token，再让大模型对这 k+1 个位置做一次并行前向验证，按接受-拒绝规则采纳前缀。因为 decode 是访存瓶颈，一次验证 k 个 token 的代价远小于跑 k 次 decode，所以能加速。标准的投机采样有严格的接受-拒绝构造，保证最终输出分布与直接用大模型采样完全一致，是无损加速；加速比取决于接受率和草稿成本。',
    deep: [
      '接受规则：以 $\\min(1,\\ p_{large}(x)/p_{draft}(x))$ 接受草稿 token，拒绝时从修正分布 $\\mathrm{norm}(\\max(0,p_{large}-p_{draft}))$ 重采，从而保持分布不变。',
      '收益条件：草稿与目标分布越接近接受率越高；草稿模型本身开销要足够小；在 batch 很大、GPU 已经算力饱和时收益下降（因为此时不再是访存瓶颈）。',
    ],
    followups: ['接受率低时怎么办？', 'Medusa / EAGLE 与独立草稿模型的差异？', '为什么大 batch 下收益变小？'],
    pitfalls: ['说“投机解码会损失精度”——标准算法是分布无损的（近似变体除外）。'],
    related: ['inference#ch9-batching-paged-spec-quant'],
    interactive: 'speculative-decoding',
  },
  {
    id: 'q-quantization',
    topic: 'inference',
    title: '主流量化方法有哪些？量化对精度、速度、显存各有什么影响？',
    difficulty: '进阶',
    sources: ['tx-mst-1', 'al-ms-2'],
    spoken:
      '按对象分权重量化（W8/W4，如 GPTQ、AWQ）、权重+激活量化（W8A8，如 SmoothQuant、FP8）、KV Cache 量化。按方式分训练后量化（PTQ）与量化感知训练（QAT）。只量化权重主要省显存并提升 decode 带宽（解码是访存瓶颈，读权重少了就快），但 prefill 这类算力瓶颈阶段收益有限，且反量化有额外开销；W8A8/FP8 能真正用上低精度算力，提升 prefill 吞吐，但对激活离群值敏感，需要 SmoothQuant 之类的缩放迁移。精度影响通常 8bit 几乎无损、4bit 有可感知损失（取决于方法和任务）。',
    deep: [
      'AWQ 的思路是“保护重要通道”：按激活幅度确定每通道缩放，再做低比特量化；GPTQ 用二阶信息逐列补偿量化误差。SmoothQuant 把激活的离群难度按通道迁移一部分到权重上，使二者都好量化。',
      '评测要点：困惑度不够敏感，需要在目标任务上评测；长上下文、代码、数学任务通常对量化更敏感。',
    ],
    followups: ['为什么激活比权重难量化？', 'KV Cache 量化对长上下文的收益？', 'PTQ 与 QAT 怎么选？'],
    pitfalls: ['认为量化一定线性提速；忽略算子是否有对应低精度 kernel。'],
    related: ['inference#ch9-batching-paged-spec-quant'],
  },
  {
    id: 'q-tool-parsing',
    topic: 'inference',
    title: '推理服务如何解析工具调用（Function Call）？怎样保证 JSON 一定合法？',
    difficulty: '进阶',
    sources: ['by-nc-8', 'tx-nc-3'],
    spoken:
      '模型按 chat template 把工具 schema 放进上下文，生成时用特殊标记（如 Qwen 的 `<tool_call>…</tool_call>`）包裹 JSON，服务端按标记切分并解析，再把工具返回以 tool 角色拼回上下文继续生成。要保证 JSON 合法，最稳的是约束解码：用语法/JSON Schema 驱动的有限状态机在每步屏蔽非法 token（如 outlines、XGrammar、vLLM 的 guided decoding）。此外还要做 schema 校验、必填参数检查、枚举值校验，解析失败时触发重试或回退，而不是把坏 JSON 丢给下游。',
    deep: [
      '约束解码的代价是构建语法掩码的开销和对分布的扭曲（被屏蔽的概率质量重新归一），复杂 schema 下要关注吞吐。',
      '思考模式模型要特别处理：`<think>` 段落不应被当作工具调用内容；空工具调用、重复调用需要在服务层做幂等与去重。',
    ],
    followups: ['约束解码会影响生成质量吗？', '并行工具调用怎么调度？', '如何处理模型给出的错误参数？'],
    pitfalls: ['只用正则截取 JSON，不做 schema 校验。', '训练模板与推理模板不一致导致标记对不上。'],
    related: ['inference#ch9-tool-parsing', 'qwen-folder#ch8-jinja-line-by-line'],
    interactive: 'chat-template-renderer',
  },
  {
    id: 'q-vllm-sglang',
    topic: 'inference',
    title: 'vLLM 与 SGLang 的加速机制有什么差异？前缀缓存与批处理怎么比较？',
    difficulty: '深入',
    sources: ['tx-mst-1', 'tx-nc-1'],
    spoken:
      '两者的基础都是连续批处理 + 分页 KV + CUDA Graph 等常规优化，差异更多在侧重点：vLLM 以 PagedAttention 与通用服务化（调度、量化、分布式、多后端）见长；SGLang 强调结构化程序与前缀复用，RadixAttention 用基数树在请求间自动共享任意公共前缀，对多轮对话、few-shot、Agent 分支这类高度重复前缀的负载更友好，并且在结构化输出与约束解码上集成度高。实际选型应以自己的负载做基准测试为准，两边都在快速迭代，版本差异比框架差异更大。',
    deep: [
      'RadixAttention 的要点是把 KV 块组织成前缀树并用 LRU 淘汰，使共享不局限于“同一请求的最长前缀”，跨请求也能命中。',
      '评测时要固定：模型、并行方式、量化、输入/输出长度分布、并发度，并同时看 TTFT、TPOT、吞吐与 P99，而不是只比平均吞吐。',
    ],
    followups: ['前缀缓存命中率怎么监控？', '删除部分上下文后为什么还能命中缓存？', 'RL rollout 场景更适合哪一个？'],
    pitfalls: ['给出“A 一定比 B 快”的绝对结论。'],
    related: ['inference#ch9-batching-paged-spec-quant'],
    uncertain: '两个项目迭代很快，任何具体的性能对比都与版本、模型和负载强相关；本题只描述机制差异，不给出性能数字。',
  },
]
