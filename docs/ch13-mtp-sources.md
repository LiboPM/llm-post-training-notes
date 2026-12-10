# 第 13 章《多 Token 预测（MTP）》参考文献与核实记录

本章全部核心公式、框架参数与模型实例均依据一手论文、官方文档及 Hugging Face 公开仓库核实；未独立复现或属估算的数据均在正文对应位置明确标注。

---

## 1. 核心论文与官方文档

| 编号 | 主题 | 来源与链接 | 本章引用内容 |
| --- | --- | --- | --- |
| [1] | Meta 并行多头 MTP | Gloeckle et al. (ICML 2024), *Better & Faster Large Language Models via Multi-token Prediction*, https://arxiv.org/abs/2404.19737 | 共享主干 $f_s$ + $n$ 个并行输出头 $f_{h_i}$ + 共享输出矩阵 $f_u$；逐头顺序前向/反向将峰值显存由 $O(nV+d)$ 降至 $O(V+d)$；13B 模型 HumanEval +12% / MBPP +17%；4-token 推理最高 3× 加速 |
| [2] | DeepSeek-V3 顺序式 MTP | DeepSeek-AI (2024), *DeepSeek-V3 Technical Report*, https://arxiv.org/abs/2412.19437 | 共享 Embedding 与 Output Head；深度 $k$ 拼接 $\mathrm{RMSNorm}(\mathbf{h}_i^{k-1})$ 与 $\mathrm{RMSNorm}(\mathrm{Emb}(t_{i+k}))$ 过 $M_k$ 与 $\mathrm{TRM}_k$；$D=1$，$\lambda=0.3$（前 10T）$\to 0.1$（后 4.8T）；**厂商自报**第 2 个 Token 接受率 85%–90%、约 1.8× TPS |
| [3] | 投机解码理论 | Leviathan et al. (ICML 2023), *Fast Inference from Transformers via Speculative Decoding*, https://arxiv.org/abs/2211.17192 | 接受-拒绝采样保持分布无损；Eq. 1 期望单轮产出 $\frac{1-\alpha^{\gamma+1}}{1-\alpha}$；Theorem 3.8 理论加速比 $\frac{1-\alpha^{\gamma+1}}{(1-\alpha)(\gamma c + 1)}$ |
| [4] | vLLM MTP 配置 | vLLM Stable Docs, https://docs.vllm.ai/en/stable/features/speculative_decoding/mtp/ | `--speculative-config '{"method":"mtp","num_speculative_tokens":1}'`；以及 `Qwen/Qwen3.5-35B-A3B` 模型卡给出的 `qwen3_next_mtp` 示例 |
| [5] | SGLang MTP / NEXTN 配置 | SGLang Docs, https://docs.sglang.io/docs/advanced_features/speculative_decoding 及 Qwen3-Next Cookbook, https://docs.sglang.io/cookbook/autoregressive/Qwen/Qwen3-Next | `--speculative-algorithm NEXTN --speculative-num-steps 3 --speculative-eagle-topk 1 --speculative-num-draft-tokens 4` |

---

## 2. Qwen4-35B-A3B Hugging Face 核实清单（2026-12-10 核对）

### 已核实项
1. **仓库存在且公开**：https://huggingface.co/Qwen/Qwen4-35B-A3B
2. **`config.json`**（https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json）：
   - `architectures`: `["Qwen4MoeForConditionalGeneration"]`，`model_type`: `"qwen4_moe"`
   - `text_config.num_hidden_layers`: `40`，`hidden_size`: `2048`，`num_experts`: `256`，`num_experts_per_tok`: `8`，`moe_intermediate_size`: `512`
   - `text_config.mtp_num_hidden_layers`: `1`，`text_config.mtp_use_dedicated_embeddings`: `false`
   - `text_config.mtp`: `{"hybrid": true, "layer_types": ["full_attention"], "num_hidden_layers": 1, "rope_theta": 10000000}`
3. **`model.safetensors.index.json`**（https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/model.safetensors.index.json）：
   - `mtp.*` 前缀张量共计 **31 个**（含 `fc_embedding`、`fc_hidden`、`pre_fc_norm_embedding`、`pre_fc_norm_hidden`、`hyper_connection_mixer.*`、`layers.0.*_hyper_connection.*`、`layers.0.self_attn.*`、`layers.0.mlp.experts.*`、`layers.0.mlp.shared_expert.*` 等）。
   - 全部 31 个 `mtp.*` 张量均位于分片 `model-00031-of-00033.safetensors`、`model-00032-of-00033.safetensors` 与 `model-00033-of-00033.safetensors`。
4. **2026-12-07 提交记录**（https://huggingface.co/Qwen/Qwen4-35B-A3B/commit/e45bb95）：
   - 提交说明：`Update MTP weights (1207)`，日期 `2026-12-07`。
   - 修改文件仅 4 个：`README.md` 与分片 31、32、33（次日 `c93e56b` 仅再微调 README）。
   - 官方 README 顶部公告明确说明更新了 MTP 模块以提升生成速度，主模型权重不变，输出质量不受影响。

### 未独立二进制核实 / 估算项（已在正文 `uncertain` 提示框中标明）
1. **分片 31–33 内非 MTP 张量逐字节校验**：该三个分片还包含部分主干层、`model.visual.*` 与 `lm_head.weight`（BF16 三片合计约 9.75 GB）。本站未下载多 GB 权重文件做二进制哈希比对，主干与视觉权重未变系依据官方 README 公告与提交记录。
2. **约 1.7 GB 体积**：31 个 BF16 `mtp.*` 张量按形状估算约 8.4 亿参数（其中 256 路专家 `gate_up_proj` + `down_proj` 约 8.05 亿参数，BF16 约 1.61 GB；加上注意力、投影与归一化总计约 1.68 GB）；官方模型卡概览则以取整口径写作 `2B MTP`。
3. **12-07 更新前后速度提升幅度**：Qwen 官方模型卡未发布更新前后的官方 TPS 对比数字。
