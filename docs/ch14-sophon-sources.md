# 第 14 章《Sophon-Realtime v2 复现：把主干换成 Qwen4》来源与核实记录

本章所有技术事实均于 **2026-12-10** 对照 Hugging Face 公开仓库配置文件、arXiv 一手论文与开源代码逐条核实；凡属迁移方案推演、未上机实测或来源文字与配置文件存在细微出入处，均在下表与正文中显式标注。

---

## 1. 一手公开来源清单

| 编号 | 资源名称 | 链接 |
| --- | --- | --- |
| [1] | Sophon-Realtime-v2-29B 模型卡与仓库 | https://huggingface.co/adventists-ai/Sophon-Realtime-v2-29B |
| [2] | Sophon-Realtime v2 顶层、子目录配置、代码与权重头 | `config.json`、`thinker/config.json`、`thinker/preprocessor_config.json`、`thinker/tokenizer_config.json`、`thinker/model.safetensors.index.json`、`talker/config.json`；代码 `djv/duplexjev_vllm/modeling_qwen3_asr_encoder.py`、`djv/duplexjev_vllm/processing.py`、`djv/duplexjev_vllm/model.py`；HTTP Range 实读 `thinker/model-00001-of-00014.safetensors` 与 `thinker/model-00014-of-00014.safetensors` 头部元数据（均在 [1] 仓库 `main` 分支） |
| [3] | Sophon-Realtime v2 技术报告 (*Speak Early, Commit Late*) | https://arxiv.org/abs/2612.12517 |
| [4] | DuplexJev 论文 (*Batched Speech Decisions Without Decoding*) | https://arxiv.org/abs/2610.02638 |
| [5] | DuplexJev-27B 模型卡 | https://huggingface.co/adventists-ai/DuplexJev-27B |
| [6] | Qwen4-35B-A3B 模型卡与配置 | https://huggingface.co/Qwen/Qwen4-35B-A3B （含 `config.json`、`tokenizer_config.json`） |
| [7] | Qwen3-ASR 官方仓库配置 | https://huggingface.co/Qwen/Qwen3-ASR-1.7B 、https://huggingface.co/Qwen/Qwen3-ASR-0.6B |
| [8] | Ultravox 官方连接层源码 (`ultravox_model.py`) | https://github.com/fixie-ai/ultravox/blob/main/ultravox/model/ultravox_model.py |
| [9] | Whisper-large-v3 预处理配置 | https://huggingface.co/openai/whisper-large-v3/raw/main/preprocessor_config.json |
| [10] | TypeSafe AI Jev | https://typesafe.ai/ |

---

## 2. 逐条核实状态表（已核实 / 已核实差异 / 推断 / 未核实）

| 核实条目 | 状态 | 核实依据与详细说明 |
| --- | --- | --- |
| Sophon-Realtime v2 于 2026-12-08 开源，Apache-2.0，约 29B = DuplexJev-27B + Sophon-TTS-Flash 1.7B | **已核实** | 核自 [1][2][3]：`talker/config.json` 显示 `Qwen3TTSForConditionalGeneration`、`tts_model_size: "1b7"`（报告概称约 2B 语音模型）。 |
| DuplexJev-27B 主干为 Qwen3.8-27B（稠密，64 层，hidden 5120，3×Gated DeltaNet + 1×Full Attention 循环） | **已核实** | 核自 [2] `thinker/config.json`：`text_config.num_hidden_layers: 64`、`hidden_size: 5120`、`intermediate_size: 17408`、`full_attention_interval: 4`、`layer_types` 精确为 3 线性 + 1 全注意力循环。 |
| 同权重扮演话轮判断、EP、Anchor 三角色，不是 Thinker-Talker | **已核实** | 核自 [3] §4：明确解释不用 Thinker-Talker 命名，因 Anchor 与 EP 均输出文本，语音合成由独立第 3 组件完成。 |
| “Jev” 取自 TypeSafe AI 的 Jev（非缩写），选择题单 token 概率读取不做生成 | **已核实** | 核自 [4] §1、§2.2 及参考文献 [5] (`https://typesafe.ai/`)。 |
| Qwen4-35B-A3B 架构（MoE，40 层，hidden 2048，3×DeltaNet + 1×QSA，256 专家激活 8+1，第 2 层约 20B n-gram 查表，1M 上下文） | **已核实** | 核自 [6] 模型卡与 `config.json`：`num_hidden_layers: 40`、`hidden_size: 2048`、`num_experts: 256`、`num_experts_per_tok: 8`、`ple_layer_ids: [2]`、`ngram_vocab_size_base: 10000000`、`max_position_embeddings: 1048576`、`router_aux_loss_coef: 0.001`。 |
| v2 非全量训练（先仅训连接层，再 LoRA 并混入 Replay；Anchor 分句 rollout；EP 8 轨迹 400 token 奖励） | **已核实** | 核自 [3] §5 与 §10：阶段 (i) 仅训连接层；阶段 (ii) 多阶段 LoRA + Replay；Anchor 为分句级老师 rollout；EP 为每题采样 8 条、400 token 内答对越短奖励越高的简化 group-relative 步骤（跑 2 轮）。 |
| 听音频答题 90% vs 读文字 91%；蒸馏学不到语气/性别，需单 token 交叉熵 | **已核实** | 核自 [4] Table 2（qa100：B 末层连接层 R2 音频 90% vs 金标转写 91%）与 §4.3 Table 3（线性探针性别 97.5%，纯蒸馏 6k 步 53%，MIX-KD 性别 89.9% / 情绪 90.0%）。 |
| 占位符 `<|audio|>` token ID = 248077 | **已核实** | 核自 [2] `thinker/config.json`：`audio_token_index: 248077`；`thinker/tokenizer_config.json` 含 `extra_special_tokens: ["<|audio|>"]`。另核实 [6] `Qwen4-35B-A3B/tokenizer_config.json` 原生词表 `248076` 为 `<|audio_pad|>`。 |
| Fbank 维度（16 kHz / 25ms 窗 / 10ms 移 / 128 维） | **已核实** | 核自 [2] `thinker/preprocessor_config.json`、[7] `Qwen3-ASR-0.6B/preprocessor_config.json` 与 [9] `whisper-large-v3/preprocessor_config.json`：三者 `feature_size` 均为 `128`，`sampling_rate = 16000`，`n_fft = 400`，`hop_length = 160`。 |
| 编码器实测结构与输出维度（24 层 / `d_model=1024` / `conv_out [1024, 7680]` / `ln_post` 后直接输出 **1024 维**，未用 `output_dim=2048`） | **已核实（代码/权重实读）** | 实读 [2] `djv/duplexjev_vllm/modeling_qwen3_asr_encoder.py` 与分片 1（`model-00001-of-00014.safetensors`）HTTP Range 头部：`audio_tower.conv2d1/2/3.weight`（通道 480）、`audio_tower.conv_out.weight` 形状 `[1024, 7680]`、`layers.0..23`（`d_model=1024, fc1 [4096,1024]`）、`ln_post [1024]` 后直接返回；**权重无 `proj1`/`proj2`**，`config.json` 中的 `output_dim: 2048` 在代码中未使用。另 [5] 模型卡 License 栏写作 `Qwen3-ASR-0.6B`（后者实为 18 层 / 896 维），正文已注明以实测权重为准。 |
| 10 秒音频补零、分块下采样与拼帧维度（mel 1000/1008 → 编码器 125–131×1024 → 拼帧 62/63×2048） | **已核实（代码/权重实读）** | 实读 [2] `djv/duplexjev_vllm/processing.py` 与 `modeling_qwen3_asr_encoder.py`：理想 8 倍整除为 125 帧 → 62/63 token；实际 `_align`（步长 $160\\times8\\times2=2560$）将 160,000 点补零至 161,280 点得 **1,008 帧** mel；编码器按 100 帧分块过 3 层 stride-2 卷积每块出 13 帧，故 mel 1000 → **130 帧**、mel 1008 → **131 帧**；Ultravox 默认（`audio_full_length=false`）按 $\\lceil 1008/16 \\rceil = 63$ 仅取前 **63 个 token**（末尾裁约 4%），Sophon v2 在 `thinker/config.json` 开启 `audio_full_length: true`（Hybrid 下默认 `align=false`）按真实帧数取 $\\lceil 130/2 \\rceil = 65$（或对齐后 66）个 token。相邻 2 帧拼接后宽度为 $1024\\times2 = \\mathbf{2048}$ 维。 |
| SwiGLU 投影器实测结构（无 bias）与精确参数量（含 RMSNorm：Qwen3.8 约 75.5M，Qwen4 约 50.3M） | **已核实（代码/权重实读）/ 推断（Qwen4 选型）** | HTTP Range 实读 [2] 分片 14（`model-00014-of-00014.safetensors`）头部：`multi_modal_projector.ln_pre.weight [2048]`、`linear_1.weight [16384, 2048]`、`ln_mid.weight [8192]`、`linear_2.weight [5120, 8192]`（全部 BF16 无 bias）。结构为 `RMSNorm(2048) → Linear(2048→16384) → chunk(2) a·silu(g) 得 8192 → RMSNorm(8192) → Linear(8192→H)`。含两层 Norm（$2048+8192=10240$）精确参数量：原版 $H=5120$ 为 $75{,}507{,}712$（**≈ 75.5M**）；换 Qwen4 $H=2048$ 为 $50{,}341{,}888$（**≈ 50.3M**）；v1 论文 [4] §3 为 17.8M。 |
| 换用 Qwen4-35B-A3B 后的第 2 层 n-gram 掩码策略、LoRA 覆盖 QSA indexer、MoE 辅助损失配比、vLLM 插件移植与 TP2 部署性能 | **推断 / 未核实（待上机实验）** | 均属面向 Qwen4 主干的工程迁移设计方案，无公开权重与跑分，已在正文 `uncertain` 提示框中明确标注。 |
