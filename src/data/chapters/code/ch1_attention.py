"""第 1 章 1.3：缩放点积注意力（带因果掩码），与正文里“小猫 喝 牛奶”的手算例子逐数一致。

PyTorch 里对应 torch.nn.functional.scaled_dot_product_attention(q, k, v, is_causal=True)。
"""

import numpy as np

TOKENS = ["小猫", "喝", "牛奶"]
# 假设三台“小机器” W_Q / W_K / W_V 已经训练好，乘出来的结果如下（d_k = 2）
Q = np.array([[1.0, 1.0], [2.0, 0.0], [1.0, 2.0]])   # 每个词想问的问题
K = np.array([[2.0, 0.0], [0.0, 2.0], [1.0, 0.0]])   # 每个词挂出的标签
V = np.array([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]])   # 每个词愿意分享的内容


def softmax(x: np.ndarray, axis: int = -1) -> np.ndarray:
    x = x - x.max(axis=axis, keepdims=True)            # 减去最大值只为数值稳定，结果不变
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)


def attention(Q: np.ndarray, K: np.ndarray, V: np.ndarray, causal: bool = True):
    d_k = Q.shape[-1]
    scores = Q @ K.T                                    # [S, S]，第 i 行 = 第 i 个词对所有词的打分
    scaled = scores / np.sqrt(d_k)
    if causal:
        future = np.triu(np.ones_like(scaled, dtype=bool), k=1)
        scaled = np.where(future, -np.inf, scaled)      # 未来位置设为 -inf，softmax 后权重恰好为 0
    weights = softmax(scaled, axis=-1)                  # 每一行加起来等于 1
    return scores, weights, weights @ V                 # 输出 = 权重对 V 的加权求和


if __name__ == "__main__":
    scores, weights, out = attention(Q, K, V, causal=True)
    print("打分 QK^T:\n", scores)
    print("注意力权重:\n", weights.round(3))
    print("输出:\n", out.round(3))
