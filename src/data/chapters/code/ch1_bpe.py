"""第 1 章 1.2：最小可运行的 BPE 训练过程（按字符起步，便于看清每一次合并）。

真实的 Byte-level BPE 从 256 个 UTF-8 字节起步，一个汉字先由 3 个字节合并而成，
之后的“统计相邻对 -> 合并最高频的一对”的循环与这里完全相同。
"""

from collections import Counter


def count_pairs(corpus: dict[tuple[str, ...], int]) -> Counter:
    """统计语料里每一对相邻 token 一共出现了多少次（要乘上这句话的出现次数）。"""
    pairs: Counter = Counter()
    for tokens, freq in corpus.items():
        for a, b in zip(tokens, tokens[1:]):
            pairs[(a, b)] += freq
    return pairs


def merge_pair(corpus: dict[tuple[str, ...], int], pair: tuple[str, str]) -> dict[tuple[str, ...], int]:
    """把语料里所有相邻出现的 pair 粘成一个新 token。"""
    a, b = pair
    merged: dict[tuple[str, ...], int] = {}
    for tokens, freq in corpus.items():
        out, i = [], 0
        while i < len(tokens):
            if i + 1 < len(tokens) and tokens[i] == a and tokens[i + 1] == b:
                out.append(a + b)
                i += 2
            else:
                out.append(tokens[i])
                i += 1
        merged[tuple(out)] = freq
    return merged


def train_bpe(texts: dict[str, int], num_merges: int):
    corpus = {tuple(text): freq for text, freq in texts.items()}
    vocab = sorted({ch for text in texts for ch in text})
    merges = []
    for _ in range(num_merges):
        pairs = count_pairs(corpus)
        best, best_freq = max(pairs.items(), key=lambda kv: kv[1])
        corpus = merge_pair(corpus, best)
        vocab.append(best[0] + best[1])
        merges.append((best, best_freq))
    return merges, corpus, vocab


if __name__ == "__main__":
    texts = {"打开空调": 5, "关闭空调": 3, "打开车窗": 4, "关闭车窗": 3}
    merges, corpus, vocab = train_bpe(texts, num_merges=4)
    for step, (pair, freq) in enumerate(merges, 1):
        print(f"第 {step} 次合并: {pair[0]} + {pair[1]} (出现 {freq} 次)")
    total = sum(len(tokens) * freq for tokens, freq in corpus.items())
    print("最终切分:", corpus, "总 token 数:", total, "词表大小:", len(vocab))
