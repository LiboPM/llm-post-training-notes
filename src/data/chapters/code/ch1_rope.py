"""第 1 章 1.3：RoPE 旋转位置编码，从“转一个二维向量”到任意维度。

这里按论文写法把相邻两维 (x[2i], x[2i+1]) 配成一对；HuggingFace 的 rotate_half 实现把
(x[i], x[i + d/2]) 配成一对，只是维度排列不同，数学性质完全一样。
"""

import numpy as np


def rotate_2d(v: np.ndarray, angle: float) -> np.ndarray:
    """把二维向量 v 逆时针旋转 angle 弧度。"""
    c, s = np.cos(angle), np.sin(angle)
    return np.array([c * v[0] - s * v[1], s * v[0] + c * v[1]])


def rope_frequencies(d: int, base: float = 10000.0) -> np.ndarray:
    """第 i 对维度的转速 theta_i = base^(-2i/d)：前面的维度转得快，后面的转得慢。"""
    return base ** (-np.arange(0, d, 2) / d)


def apply_rope(x: np.ndarray, pos: int, base: float = 10000.0) -> np.ndarray:
    """对一个 d 维向量施加位置 pos 的旋转：每一对维度各自转 pos * theta_i。"""
    theta = rope_frequencies(x.shape[-1], base)
    out = np.empty_like(x)
    for i, t in enumerate(theta):
        out[2 * i : 2 * i + 2] = rotate_2d(x[2 * i : 2 * i + 2], pos * t)
    return out


if __name__ == "__main__":
    print("把 [1, 0] 转 90 度:", rotate_2d(np.array([1.0, 0.0]), np.pi / 2).round(3))

    q, k, theta = np.array([1.0, 0.0]), np.array([0.6, 0.8]), np.pi / 6   # 玩具设定：每个位置转 30 度
    for m, n in [(2, 1), (5, 4), (1, 2)]:
        dot = rotate_2d(q, m * theta) @ rotate_2d(k, n * theta)
        print(f"q 在位置 {m}, k 在位置 {n}: 内积 = {dot:.4f}")

    rng = np.random.default_rng(0)
    q8, k8 = rng.normal(size=8), rng.normal(size=8)
    a = apply_rope(q8, 7) @ apply_rope(k8, 3)
    b = apply_rope(q8, 104) @ apply_rope(k8, 100)
    print(f"8 维向量: 位置 (7,3) 内积 {a:.6f}, 位置 (104,100) 内积 {b:.6f}")
