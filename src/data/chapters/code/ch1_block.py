"""第 1 章 1.3：把前面的零件拼成一个迷你 Decoder-only Transformer（Pre-Norm + RMSNorm + RoPE + SwiGLU）。

只用 numpy，便于逐行对照；结构与 Qwen / Llama 的一层 Decoder 相同，只是尺寸很小、只有前向。
"""

import numpy as np
from ch1_attention import softmax
from ch1_rope import apply_rope


def rms_norm(x: np.ndarray, gamma: np.ndarray, eps: float = 1e-6) -> np.ndarray:
    """把每个向量缩放到“均方根为 1”，再乘可学习的逐维缩放 gamma。"""
    return x / np.sqrt((x**2).mean(axis=-1, keepdims=True) + eps) * gamma


def silu(x: np.ndarray) -> np.ndarray:
    return x / (1.0 + np.exp(-x))


def multi_head_attention(x: np.ndarray, p: dict, n_heads: int) -> np.ndarray:
    S, d = x.shape
    hd = d // n_heads                                            # 每个头分到的维度 head_dim
    q, k, v = x @ p["Wq"], x @ p["Wk"], x @ p["Wv"]
    heads = []
    for h in range(n_heads):
        sl = slice(h * hd, (h + 1) * hd)
        qh = np.stack([apply_rope(q[t, sl], t) for t in range(S)])   # 位置信息只加在 Q、K 上
        kh = np.stack([apply_rope(k[t, sl], t) for t in range(S)])
        scores = qh @ kh.T / np.sqrt(hd)
        scores = np.where(np.triu(np.ones((S, S), dtype=bool), k=1), -np.inf, scores)
        heads.append(softmax(scores) @ v[:, sl])
    return np.concatenate(heads, axis=-1) @ p["Wo"]              # 拼回 d 维，再用 W_O 融合各头


def swiglu_ffn(x: np.ndarray, p: dict) -> np.ndarray:
    """先把维度放大（门控 * 内容），逐元素加工后再压回 d 维。每个位置独立计算。"""
    return (silu(x @ p["Wgate"]) * (x @ p["Wup"])) @ p["Wdown"]


def transformer_block(x: np.ndarray, p: dict, n_heads: int) -> np.ndarray:
    x = x + multi_head_attention(rms_norm(x, p["g_attn"]), p, n_heads)   # 残差：原稿 + 批注
    x = x + swiglu_ffn(rms_norm(x, p["g_ffn"]), p)
    return x


def init_params(rng: np.random.Generator, d: int, d_ff: int) -> dict:
    w = lambda *shape: rng.normal(scale=0.3, size=shape)
    return {"Wq": w(d, d), "Wk": w(d, d), "Wv": w(d, d), "Wo": w(d, d),
            "Wgate": w(d, d_ff), "Wup": w(d, d_ff), "Wdown": w(d_ff, d),
            "g_attn": np.ones(d), "g_ffn": np.ones(d)}


def tiny_lm_forward(token_ids: list[int], E: np.ndarray, layers: list[dict], g_final: np.ndarray, n_heads: int):
    x = E[token_ids]                                             # 1.2 的查表
    for p in layers:                                             # 堆叠 N 个 Block
        x = transformer_block(x, p, n_heads)
    logits = rms_norm(x, g_final) @ E.T                          # 权重共享的 LM Head：[S, vocab]
    return logits, softmax(logits[-1])                           # 最后一个位置的分布 = 下一个 token 的概率


if __name__ == "__main__":
    rng = np.random.default_rng(42)
    vocab, d, d_ff, n_heads, n_layers = 12, 8, 24, 2, 2
    E = rng.normal(scale=0.5, size=(vocab, d))
    layers = [init_params(rng, d, d_ff) for _ in range(n_layers)]
    logits, probs = tiny_lm_forward([8, 9], E, layers, np.ones(d), n_heads)
    print("logits 形状:", logits.shape, " 下一个 token 概率之和:", probs.sum().round(6))
    print("最可能的下一个 token id:", int(probs.argmax()))
    print("RMSNorm([3, 4]) =", rms_norm(np.array([3.0, 4.0]), np.ones(2), eps=0.0).round(4))
