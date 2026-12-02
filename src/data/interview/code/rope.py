import torch


def precompute_rope(d_head: int, max_len: int, base: float = 10000.0):
    """返回 cos/sin，形状 (max_len, d_head)。第 i 对维度的角频率 theta_i = base^(-2i/d)。"""
    inv_freq = 1.0 / (base ** (torch.arange(0, d_head, 2).float() / d_head))  # (d/2,)
    pos = torch.arange(max_len).float()
    freqs = torch.outer(pos, inv_freq)  # (max_len, d/2)：m * theta_i
    emb = torch.cat([freqs, freqs], dim=-1)  # (max_len, d)
    return emb.cos(), emb.sin()


def rotate_half(x: torch.Tensor) -> torch.Tensor:
    x1, x2 = x.chunk(2, dim=-1)  # 前半 / 后半配对（HuggingFace Llama 约定）
    return torch.cat([-x2, x1], dim=-1)


def apply_rope(x: torch.Tensor, cos: torch.Tensor, sin: torch.Tensor, pos: torch.Tensor | None = None):
    """x: (B, H, T, d)。pos: (T,) 的绝对位置，KV Cache 解码时传入当前步位置。"""
    T = x.size(-2)
    if pos is None:
        pos = torch.arange(T, device=x.device)
    cos, sin = cos[pos], sin[pos]  # (T, d)，广播到 (B, H, T, d)
    return x * cos + rotate_half(x) * sin
