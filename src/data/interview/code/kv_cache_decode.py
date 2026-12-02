import math
import torch
import torch.nn as nn
import torch.nn.functional as F


class CachedSelfAttention(nn.Module):
    def __init__(self, d_model: int, n_heads: int):
        super().__init__()
        self.h, self.d = n_heads, d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model, bias=False)
        self.o = nn.Linear(d_model, d_model, bias=False)

    def forward(self, x, cache=None):
        B, T, C = x.shape
        q, k, v = self.qkv(x).view(B, T, 3, self.h, self.d).permute(2, 0, 3, 1, 4)  # 各 (B, H, T, d)
        if cache is not None:  # 只追加新 token 的 K/V，历史 K/V 不再重算
            k = torch.cat([cache[0], k], dim=2)
            v = torch.cat([cache[1], v], dim=2)
        S = k.size(2)  # 总长度 = 历史 + 本次新增
        scores = q @ k.transpose(-2, -1) / math.sqrt(self.d)
        # 新 token 对应全局位置 S-T..S-1，只能看见 <= 自己位置的 key
        mask = torch.ones(T, S, dtype=torch.bool, device=x.device).tril(diagonal=S - T)
        scores = scores.masked_fill(~mask, float("-inf"))
        out = (scores.softmax(-1) @ v).transpose(1, 2).reshape(B, T, C)
        return self.o(out), (k, v)


class TinyLM(nn.Module):
    def __init__(self, vocab: int = 100, d_model: int = 64, n_heads: int = 4, n_layers: int = 2, max_len: int = 128):
        super().__init__()
        self.tok = nn.Embedding(vocab, d_model)
        self.pos = nn.Embedding(max_len, d_model)  # 为简化用可学习位置；真实模型是 RoPE
        self.attn = nn.ModuleList(CachedSelfAttention(d_model, n_heads) for _ in range(n_layers))
        self.ffn = nn.ModuleList(
            nn.Sequential(nn.Linear(d_model, 4 * d_model), nn.GELU(), nn.Linear(4 * d_model, d_model))
            for _ in range(n_layers)
        )
        self.norm = nn.ModuleList(nn.LayerNorm(d_model) for _ in range(2 * n_layers))
        self.head = nn.Linear(d_model, vocab, bias=False)

    def forward(self, ids, caches=None, start: int = 0):
        x = self.tok(ids) + self.pos(torch.arange(start, start + ids.size(1), device=ids.device))
        new_caches = []
        for i, (attn, ffn) in enumerate(zip(self.attn, self.ffn)):
            h, kv = attn(self.norm[2 * i](x), None if caches is None else caches[i])
            x = x + h
            x = x + ffn(self.norm[2 * i + 1](x))
            new_caches.append(kv)
        return self.head(x), new_caches


@torch.no_grad()
def generate(model: TinyLM, prompt: torch.Tensor, max_new_tokens: int, eos_id: int | None = None):
    """prefill 一次处理整个 prompt；之后每步只喂 1 个 token，复用 KV Cache。"""
    logits, caches = model(prompt)  # prefill：计算密集，一次性填满 cache
    out = prompt
    for _ in range(max_new_tokens):
        next_tok = logits[:, -1].argmax(-1, keepdim=True)  # 这里用贪心，可换成 sample_next
        out = torch.cat([out, next_tok], dim=1)
        if eos_id is not None and (next_tok == eos_id).all():
            break
        logits, caches = model(next_tok, caches, start=out.size(1) - 1)  # decode：访存密集，T=1
    return out
