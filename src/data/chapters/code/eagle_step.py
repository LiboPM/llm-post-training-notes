"""EAGLE-1 / EAGLE-3 草稿头训练步、Tree Attention 掩码与无损拒绝采样（PyTorch 教学实现）。

与 `scripts/verify_eagle_step.py` 共用同一份源码，保证章节展示代码可直接在极小张量上跑通并通过数值校验。
"""

import math
import torch
import torch.nn as nn
import torch.nn.functional as F


class TinyEagle1Draft(nn.Module):
    """EAGLE-1 草稿头：用目标模型次顶层特征 f_t + 错位一步的 token embedding e_{t+1} 预测 f_{t+1}。"""

    def __init__(self, d_model: int, n_heads: int = 2) -> None:
        super().__init__()
        self.d_model = d_model
        self.n_heads = n_heads
        self.fc = nn.Linear(d_model * 2, d_model, bias=False)
        self.norm1 = nn.RMSNorm(d_model)
        self.qkv = nn.Linear(d_model, d_model * 3, bias=False)
        self.o_proj = nn.Linear(d_model, d_model, bias=False)
        self.norm2 = nn.RMSNorm(d_model)
        self.mlp = nn.Sequential(
            nn.Linear(d_model, d_model * 2, bias=False),
            nn.SiLU(),
            nn.Linear(d_model * 2, d_model, bias=False),
        )

    def forward(self, feat_seq: torch.Tensor, next_tok_emb: torch.Tensor) -> torch.Tensor:
        # feat_seq: [B, S, d] (f_1..f_S), next_tok_emb: [B, S, d] (e_2..e_{S+1})
        B, S, D = feat_seq.shape
        x = self.fc(torch.cat([feat_seq, next_tok_emb], dim=-1))
        h = self.norm1(x)
        q, k, v = self.qkv(h).chunk(3, dim=-1)
        dh = D // self.n_heads
        q = q.view(B, S, self.n_heads, dh).transpose(1, 2)
        k = k.view(B, S, self.n_heads, dh).transpose(1, 2)
        v = v.view(B, S, self.n_heads, dh).transpose(1, 2)
        attn = F.scaled_dot_product_attention(q, k, v, is_causal=True)
        x = x + self.o_proj(attn.transpose(1, 2).reshape(B, S, D))
        return x + self.mlp(self.norm2(x))


def eagle1_train_step(
    draft: TinyEagle1Draft,
    frozen_embed: nn.Embedding,
    frozen_lm_head: nn.Linear,
    target_feats: torch.Tensor,  # [B, S+1, d] 目标模型次顶层特征 (已 detach)
    input_ids: torch.Tensor,     # [B, S+1] token 序列
    loss_mask: torch.Tensor,     # [B, S] 仅对助手回复计损失
    w_cls: float = 0.1,
) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    # EAGLE-1 输入错位：特征取 [0..S-1]，Token 取 [1..S] 消解采样随机性
    with torch.no_grad():
        shifted_emb = frozen_embed(input_ids[:, 1:])
        target_next_f = target_feats[:, 1:, :]
        target_p = F.softmax(frozen_lm_head(target_next_f), dim=-1)

    pred_f = draft(target_feats[:, :-1, :], shifted_emb)
    mask = loss_mask.unsqueeze(-1)
    denom = loss_mask.sum().clamp_min(1.0)

    # 回归损失 Smooth L1 + 分类软标签交叉熵（0.1 平衡量纲）
    l_reg = (F.smooth_l1_loss(pred_f, target_next_f, reduction="none") * mask).mean(-1).sum() / denom
    draft_logp = F.log_softmax(frozen_lm_head(pred_f), dim=-1)
    l_cls = -(target_p * draft_logp).sum(dim=-1).mul(loss_mask).sum() / denom
    return l_reg + w_cls * l_cls, l_reg, l_cls


class TinyEagle3Draft(nn.Module):
    """EAGLE-3 草稿头：多层特征融合 + 去掉特征损失 + Training-Time Test (TTT) 多步自展开。"""

    def __init__(self, d_model: int, draft_vocab_size: int, n_heads: int = 2) -> None:
        super().__init__()
        self.d_model = d_model
        self.n_heads = n_heads
        # 融合低 / 中 / 高三层目标特征: 3d -> d
        self.fc = nn.Linear(d_model * 3, d_model, bias=False)
        self.emb_norm = nn.RMSNorm(d_model)
        self.hid_norm = nn.RMSNorm(d_model)
        # 与 SafeAILab/EAGLE traineagle3 一致：将 [norm(emb); norm(hidden)] 拼成 2d 后做 QKV 投影
        self.q_proj = nn.Linear(d_model * 2, d_model, bias=False)
        self.k_proj = nn.Linear(d_model * 2, d_model, bias=False)
        self.v_proj = nn.Linear(d_model * 2, d_model, bias=False)
        self.o_proj = nn.Linear(d_model, d_model, bias=False)
        self.post_norm = nn.RMSNorm(d_model)
        self.mlp = nn.Sequential(
            nn.Linear(d_model, d_model * 2, bias=False),
            nn.SiLU(),
            nn.Linear(d_model * 2, d_model, bias=False),
        )
        self.out_norm = nn.RMSNorm(d_model)
        # 压缩到高频草稿词表（如 Qwen3: 151936 -> 32000）
        self.draft_lm_head = nn.Linear(d_model, draft_vocab_size, bias=False)

    def step_layer(
        self,
        tok_emb: torch.Tensor,
        hidden: torch.Tensor,
        cache_k: list[torch.Tensor],
        cache_v: list[torch.Tensor],
    ) -> tuple[torch.Tensor, list[torch.Tensor], list[torch.Tensor]]:
        B, S, D = hidden.shape
        dh = D // self.n_heads
        inp = torch.cat([self.emb_norm(tok_emb), self.hid_norm(hidden)], dim=-1)
        q = self.q_proj(inp).view(B, S, self.n_heads, dh).transpose(1, 2)
        k = self.k_proj(inp).view(B, S, self.n_heads, dh).transpose(1, 2)
        v = self.v_proj(inp).view(B, S, self.n_heads, dh).transpose(1, 2)

        # 第 0 步对齐目标前缀做全序列因果注意力；第 j>=1 步仅逐位置点积自己对应前序步的 K/V
        new_ck = cache_k + [k]
        new_cv = cache_v + [v]
        causal = torch.triu(torch.full((S, S), float("-inf"), device=q.device), diagonal=1)
        scores_0 = torch.matmul(q, new_ck[0].transpose(-2, -1)) / math.sqrt(dh) + causal
        step_scores = [(q * ki).sum(-1, keepdim=True) / math.sqrt(dh) for ki in new_ck[1:]]
        attn_w = F.softmax(torch.cat([scores_0, *step_scores], dim=-1), dim=-1)

        out = torch.matmul(attn_w[..., :S], new_cv[0])
        for i, vi in enumerate(new_cv[1:]):
            out = out + attn_w[..., S + i : S + i + 1] * vi
        h = hidden + self.o_proj(out.transpose(1, 2).reshape(B, S, D))
        h = h + self.mlp(self.post_norm(h))
        return h, new_ck, new_cv


def eagle3_ttt_train_step(
    draft: TinyEagle3Draft,
    frozen_embed: nn.Embedding,
    fused_feats_3layer: torch.Tensor,  # [B, S, 3d]
    target_logits: torch.Tensor,       # [B, S, V_target] 目标分布（已对齐下一步）
    shifted_ids: torch.Tensor,         # [B, S] 错位 token
    loss_mask: torch.Tensor,           # [B, S]
    t2d_mask: torch.Tensor,            # [V_target] bool，高频草稿词表掩码
    ttt_steps: int = 3,
    decay: float = 0.8,
) -> tuple[torch.Tensor, list[torch.Tensor]]:
    """Training-Time Test：不拟合特征，多步将草稿自身输出反馈回下一步输入，仅用软标签 CE 监督。"""
    hidden = draft.fc(fused_feats_3layer)
    cache_k: list[torch.Tensor] = []
    cache_v: list[torch.Tensor] = []
    step_losses: list[torch.Tensor] = []

    cur_ids = shifted_ids
    cur_logits = target_logits
    cur_mask = loss_mask

    for step_idx in range(ttt_steps):
        with torch.no_grad():
            tok_emb = frozen_embed(cur_ids)
            in_vocab = t2d_mask[cur_logits.argmax(-1)].float()
            valid = cur_mask * in_vocab
            target_p = F.softmax(cur_logits[..., t2d_mask].float(), dim=-1)

        hidden, cache_k, cache_v = draft.step_layer(tok_emb, hidden, cache_k, cache_v)
        logits = draft.draft_lm_head(draft.out_norm(hidden)).float()
        logp = F.log_softmax(logits, dim=-1)
        loss_k = -(target_p * logp).sum(dim=-1).mul(valid).sum() / valid.sum().clamp_min(1.0)
        step_losses.append(loss_k)

        # 向后错位一拍准备下一 TTT 展开步（保持序列长度对齐，右侧补零并清零末尾 mask）
        if step_idx + 1 < ttt_steps:
            cur_ids = F.pad(cur_ids[:, 1:], (0, 1))
            cur_logits = F.pad(cur_logits[:, 1:, :], (0, 0, 0, 1))
            cur_mask = F.pad(cur_mask[:, 1:], (0, 1))

    total = sum((decay**i) * l for i, l in enumerate(step_losses))
    return total, step_losses


def build_tree_attention_mask(parents: list[int]) -> torch.Tensor:
    """给定每个树节点的父节点索引（根节点为 -1），构造 [N, N] 布尔祖先注意力掩码。"""
    n = len(parents)
    mask = torch.zeros((n, n), dtype=torch.bool)
    for i in range(n):
        cur = i
        while cur != -1:
            mask[i, cur] = True
            cur = parents[cur]
    return mask


@torch.no_grad()
def speculative_rejection_sample(
    q_probs: torch.Tensor,  # [K, V] 草稿分布
    p_probs: torch.Tensor,  # [K+1, V] 目标分布（含 bonus 位置）
    draft_tokens: torch.Tensor,  # [K]
) -> list[int]:
    """Leviathan et al. (2022) 无损拒绝采样：接受则继续，拒绝则按 norm(max(0, p-q)) 重采样并截断。"""
    accepted: list[int] = []
    for i in range(draft_tokens.numel()):
        tok = int(draft_tokens[i].item())
        p_t = float(p_probs[i, tok].item())
        q_t = max(float(q_probs[i, tok].item()), 1e-12)
        if torch.rand((), device=p_probs.device).item() < min(1.0, p_t / q_t):
            accepted.append(tok)
        else:
            residual = torch.clamp(p_probs[i] - q_probs[i], min=0.0)
            residual = residual / residual.sum().clamp_min(1e-12)
            corr = int(torch.multinomial(residual, num_samples=1).item())
            accepted.append(corr)
            return accepted
    # 全部 K 个草稿均被接受时，免费从第 K+1 个目标分布采样 bonus token
    bonus = int(torch.multinomial(p_probs[-1], num_samples=1).item())
    accepted.append(bonus)
    return accepted
