"""Verify the chapter 1 runnable examples in src/data/chapters/code/ch1_*.py.

Only numpy is required. If PyTorch is installed, the attention / embedding / RMSNorm results are
additionally cross-checked against the official PyTorch operators; otherwise that part is skipped.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src" / "data" / "chapters" / "code"))

import ch1_attention as att  # noqa: E402
import ch1_block as blk  # noqa: E402
import ch1_bpe as bpe  # noqa: E402
import ch1_embedding as emb  # noqa: E402
import ch1_rope as rope  # noqa: E402


def check_bpe() -> None:
    texts = {"打开空调": 5, "关闭空调": 3, "打开车窗": 4, "关闭车窗": 3}
    merges, corpus, vocab = bpe.train_bpe(texts, num_merges=4)
    assert [(a + "+" + b, f) for (a, b), f in merges] == [("打+开", 9), ("空+调", 8), ("车+窗", 7), ("关+闭", 6)], merges
    assert sum(len(t) * f for t, f in corpus.items()) == 30
    assert len(vocab) == 12 and vocab.index("打开") == 8 and vocab.index("空调") == 9, vocab
    # 每一轮第一名都唯一，例子不依赖并列时的实现细节
    c = {tuple(t): f for t, f in texts.items()}
    lengths = [sum(len(t) * f for t, f in c.items())]
    for _ in range(4):
        counts = sorted(bpe.count_pairs(c).values(), reverse=True)
        assert counts[0] != counts[1], counts
        best = max(bpe.count_pairs(c).items(), key=lambda kv: kv[1])[0]
        c = bpe.merge_pair(c, best)
        lengths.append(sum(len(t) * f for t, f in c.items()))
    assert lengths == [60, 51, 43, 36, 30], lengths


def check_embedding() -> None:
    ids = [0, 1, 4]
    assert np.allclose(emb.embed(ids), emb.embed_by_one_hot(ids))
    E, V = emb.E, emb.VOCAB
    sims = {(a, b): emb.cosine(E[V.index(a)], E[V.index(b)]) for a, b in [("猫", "狗"), ("汽车", "卡车"), ("猫", "汽车"), ("猫", "苹果")]}
    assert round(sims[("猫", "狗")], 2) == 0.96 and round(sims[("汽车", "卡车")], 2) == 0.98, sims
    assert round(sims[("猫", "汽车")], 2) == 0.13 and round(sims[("猫", "苹果")], 2) == 0.13, sims
    logits = emb.tied_logits(np.array([0.85, 0.3, 0.05, 0.1]))
    assert np.allclose(logits, [0.835, 0.815, 0.255, 0.31, 0.12]), logits
    # 真实规模：Qwen3 词表 151936
    assert 151936 * 1024 == 155_582_464 and 151936 * 4096 == 622_329_856


def check_attention() -> None:
    scores, weights, out = att.attention(att.Q, att.K, att.V, causal=True)
    assert np.array_equal(scores, [[2, 2, 1], [4, 0, 2], [2, 4, 1]])
    assert np.allclose(weights, [[1, 0, 0], [0.944, 0.056, 0], [0.178, 0.734, 0.088]], atol=5e-4), weights
    assert np.allclose(out[2], [0.266, 0.822], atol=5e-4), out
    _, w_nomask, _ = att.attention(att.Q, att.K, att.V, causal=False)
    assert np.allclose(w_nomask[1], [0.768, 0.045, 0.187], atol=5e-4), w_nomask
    assert np.allclose(weights.sum(-1), 1.0)
    # 为什么除以 sqrt(d)：d=128 时随机点积的标准差约为 sqrt(128) = 11.3
    rng = np.random.default_rng(0)
    q, k = rng.normal(size=(50000, 128)), rng.normal(size=(50000, 128))
    std = (q * k).sum(-1).std()
    assert abs(std - math.sqrt(128)) < 0.3, std
    assert np.allclose(att.softmax(np.array([2.0, 1.0, 0.0])), [0.665, 0.245, 0.090], atol=5e-4)
    sat = att.softmax(np.array([16.0, 8.0, 0.0]))
    assert round(sat[0], 5) == 0.99966 and round(sat[1], 5) == 0.00034, sat
    # “猫追狗”与“狗追猫”：不加位置信息时，同一个词的输出完全相同
    vec = {"猫": [1.0, 0.0], "追": [0.0, 1.0], "狗": [1.0, 1.0]}
    a = np.array([vec[w] for w in "猫追狗"])
    b = np.array([vec[w] for w in "狗追猫"])
    oa = att.attention(a, a, a, causal=False)[2]
    ob = att.attention(b, b, b, causal=False)[2]
    assert np.allclose(oa[0], ob[2]) and np.allclose(oa[1], ob[1]) and np.allclose(oa[0], [0.802, 0.599], atol=5e-4), (oa, ob)


def check_rope() -> None:
    assert np.allclose(rope.rotate_2d(np.array([1.0, 0.0]), np.pi / 2), [0, 1])
    assert np.allclose(rope.rotate_2d(np.array([1.0, 0.0]), np.pi / 6), [0.866, 0.5], atol=5e-4)
    q, k, th = np.array([1.0, 0.0]), np.array([0.6, 0.8]), np.pi / 6
    d = lambda m, n: rope.rotate_2d(q, m * th) @ rope.rotate_2d(k, n * th)
    assert round(d(2, 1), 4) == 0.9196 and round(d(5, 4), 4) == 0.9196 and round(d(1, 2), 4) == 0.1196
    rng = np.random.default_rng(1)
    for dim in (8, 64, 128):
        x, y = rng.normal(size=dim), rng.normal(size=dim)
        for base in (1e4, 1e6):
            a = rope.apply_rope(x, 7, base) @ rope.apply_rope(y, 3, base)
            b = rope.apply_rope(x, 1007, base) @ rope.apply_rope(y, 1003, base)
            assert math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9), (dim, base, a, b)
            assert math.isclose(np.linalg.norm(rope.apply_rope(x, 42, base)), np.linalg.norm(x), rel_tol=1e-12)
    theta = rope.rope_frequencies(128, 1e4)
    assert theta[0] == 1.0 and 50_000 < 2 * math.pi / theta[-1] < 60_000
    theta6 = rope.rope_frequencies(128, 1e6)
    assert 4.5e6 < 2 * math.pi / theta6[-1] < 5.5e6


def check_block() -> None:
    assert np.allclose(blk.rms_norm(np.array([3.0, 4.0]), np.ones(2), eps=0.0), [0.8485, 1.1314], atol=1e-4)
    rng = np.random.default_rng(42)
    vocab, d, d_ff, n_heads = 12, 8, 24, 2
    E = rng.normal(scale=0.5, size=(vocab, d))
    layers = [blk.init_params(rng, d, d_ff) for _ in range(2)]
    logits, probs = blk.tiny_lm_forward([8, 9, 3, 5], E, layers, np.ones(d), n_heads)
    assert logits.shape == (4, vocab) and math.isclose(probs.sum(), 1.0, rel_tol=1e-9)
    # 因果性：改动后面的 token，前面位置的 logits 不变
    logits2, _ = blk.tiny_lm_forward([8, 9, 7, 1], E, layers, np.ones(d), n_heads)
    assert np.allclose(logits[:2], logits2[:2]) and not np.allclose(logits[2:], logits2[2:])
    # 显存估算：B=2, S=8192, V=151936 的 FP32 logits
    nbytes = 2 * 8192 * 151936 * 4
    assert round(nbytes / 1e9, 2) == 9.96 and round(nbytes / 2**30, 2) == 9.27


def check_with_torch() -> bool:
    try:
        import torch
        import torch.nn.functional as F
    except ModuleNotFoundError:
        return False
    q, k, v = (torch.tensor(x, dtype=torch.float64)[None, None] for x in (att.Q, att.K, att.V))
    ref = F.scaled_dot_product_attention(q, k, v, is_causal=True)[0, 0].numpy()
    assert np.allclose(ref, att.attention(att.Q, att.K, att.V, causal=True)[2])
    layer = torch.nn.Embedding(5, 4)
    with torch.no_grad():
        layer.weight.copy_(torch.tensor(emb.E))
    assert np.allclose(layer(torch.tensor([0, 1, 4])).detach().numpy(), emb.embed([0, 1, 4]))
    if hasattr(torch.nn, "RMSNorm"):
        rn = torch.nn.RMSNorm(2, eps=1e-6)
        x = torch.tensor([[3.0, 4.0]])
        assert np.allclose(rn(x).detach().numpy()[0], blk.rms_norm(np.array([3.0, 4.0]), np.ones(2)), atol=1e-6)
    return True


def main() -> None:
    check_bpe()
    check_embedding()
    check_attention()
    check_rope()
    check_block()
    torch_ok = check_with_torch()
    print("第 1 章 Python 示例校验通过：BPE / Embedding / Attention / RoPE / Transformer Block 数值与正文一致。")
    if torch_ok:
        print("PyTorch 对拍通过：scaled_dot_product_attention / nn.Embedding / nn.RMSNorm。")
    else:
        print("未安装 PyTorch：已跳过与 PyTorch 官方算子的对拍（numpy 校验已全部通过）。")


if __name__ == "__main__":
    main()
