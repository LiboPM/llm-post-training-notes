"""第 1 章 1.2：Embedding 就是“按编号查表”。

PyTorch 里对应 torch.nn.Embedding(vocab_size, d_model)，它内部就是一张可训练的
[vocab_size, d_model] 矩阵，前向时按 token id 取出对应的行。
"""

import numpy as np

VOCAB = ["猫", "狗", "汽车", "卡车", "苹果"]          # token id 就是在这个列表里的下标
E = np.array([                                        # 形状 [vocab_size=5, d_model=4]
    [0.9, 0.2, 0.0, 0.1],   # 0 猫
    [0.8, 0.4, 0.1, 0.1],   # 1 狗
    [0.0, 0.7, 0.9, 0.0],   # 2 汽车
    [0.0, 0.9, 0.8, 0.0],   # 3 卡车
    [0.0, 0.1, 0.0, 0.9],   # 4 苹果
])


def embed(token_ids: list[int]) -> np.ndarray:
    """查表：每个 id 取出 E 的一行，结果形状 [seq_len, d_model]。"""
    return E[token_ids]


def embed_by_one_hot(token_ids: list[int]) -> np.ndarray:
    """与 embed 完全等价的写法：one-hot 向量乘以 E，只会“挑出”对应的那一行。"""
    one_hot = np.eye(len(VOCAB))[token_ids]          # [seq_len, vocab_size]
    return one_hot @ E


def cosine(a: np.ndarray, b: np.ndarray) -> float:
    """余弦相似度：两个向量夹角的余弦，越接近 1 方向越一致。"""
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))


def tied_logits(h: np.ndarray) -> np.ndarray:
    """权重共享 (tie_word_embeddings)：输出层直接用 E 的转置，logits[j] = h · E[j]。"""
    return h @ E.T


if __name__ == "__main__":
    ids = [VOCAB.index(w) for w in ["猫", "狗", "苹果"]]
    print("token ids:", ids)
    print("查表结果:\n", embed(ids))
    assert np.allclose(embed(ids), embed_by_one_hot(ids))
    for a, b in [("猫", "狗"), ("汽车", "卡车"), ("猫", "汽车"), ("猫", "苹果")]:
        print(f"cos({a}, {b}) = {cosine(E[VOCAB.index(a)], E[VOCAB.index(b)]):.2f}")
    h = np.array([0.85, 0.3, 0.05, 0.1])               # 假设模型最后一层算出的向量
    print("logits:", dict(zip(VOCAB, tied_logits(h).round(3))))
