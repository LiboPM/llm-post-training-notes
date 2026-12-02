import math
import torch
import torch.nn as nn


class GroupedQueryAttention(nn.Module):
    """MHA / GQA / MQA 三合一：n_kv_heads == n_heads 即 MHA，== 1 即 MQA。"""

    def __init__(self, d_model: int, n_heads: int, n_kv_heads: int | None = None):
        super().__init__()
        n_kv_heads = n_kv_heads or n_heads
        assert d_model % n_heads == 0 and n_heads % n_kv_heads == 0
        self.h, self.h_kv = n_heads, n_kv_heads
        self.d_head = d_model // n_heads
        self.q_proj = nn.Linear(d_model, n_heads * self.d_head, bias=False)
        self.k_proj = nn.Linear(d_model, n_kv_heads * self.d_head, bias=False)
        self.v_proj = nn.Linear(d_model, n_kv_heads * self.d_head, bias=False)
        self.o_proj = nn.Linear(n_heads * self.d_head, d_model, bias=False)

    def forward(self, x: torch.Tensor, attn_mask: torch.Tensor | None = None) -> torch.Tensor:
        B, T, _ = x.shape
        # (B, T, H*d) -> (B, H, T, d)
        q = self.q_proj(x).view(B, T, self.h, self.d_head).transpose(1, 2)
        k = self.k_proj(x).view(B, T, self.h_kv, self.d_head).transpose(1, 2)
        v = self.v_proj(x).view(B, T, self.h_kv, self.d_head).transpose(1, 2)

        # GQA：每个 KV 头被 h // h_kv 个 Q 头共享，沿 head 维重复到 H
        rep = self.h // self.h_kv
        k = k.repeat_interleave(rep, dim=1)
        v = v.repeat_interleave(rep, dim=1)

        scores = q @ k.transpose(-2, -1) / math.sqrt(self.d_head)  # (B, H, T, T)
        if attn_mask is None:  # 默认因果掩码：只能看见自己及之前的 token
            attn_mask = torch.ones(T, T, dtype=torch.bool, device=x.device).tril()
        scores = scores.masked_fill(~attn_mask, float("-inf"))
        probs = scores.softmax(dim=-1)
        out = (probs @ v).transpose(1, 2).reshape(B, T, self.h * self.d_head)
        return self.o_proj(out)
