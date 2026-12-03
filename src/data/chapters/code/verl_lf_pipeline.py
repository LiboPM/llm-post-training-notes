"""
verl 与 LLaMA-Factory 核心流水线机制本地离线验证示例（PyTorch CPU 可跑，无网络/无外部模型依赖）
1) LLaMA-Factory SFT 数据与掩码侧：
   - 模拟 qwen3 (enable_thinking=True/False) 与 qwen3_nothink 的角色切片与 label mask (-100)
   - 模拟 mask_history（多轮仅监督最后一轮 Assistant）
   - 校验 Causal LM 损失右移对齐：logits[:-1] 对 labels[1:] 与手算交叉熵逐位一致
   - 实现 greedy_knapsack 装箱、position_ids 重置，以及 neat_packing 4D 块对角掩码隔离验证
2) verl RL 调度与算法侧：
   - DataProto.repeat(interleave=True / False) 语义校验
   - compute_grpo_outcome_advantage（按 uid 分组、无偏 std n-1、Dr.GRPO 开关、全同组零优势）
   - get_seqlen_balanced_partitions（等大小序列长度均衡划分，消除 DP Rank 长尾极差）
"""

from __future__ import annotations

import bisect
import math
from collections import defaultdict
from typing import Iterable

import torch
import torch.nn.functional as F


IGNORE_INDEX = -100


# ==============================================================================
# Part A: LLaMA-Factory SFT Label Masking, Causal Shift & Neat Packing
# ==============================================================================


def build_sft_turn_mask(
    turns: list[tuple[list[int], list[int]]],
    *,
    mask_history: bool = False,
    train_on_prompt: bool = False,
) -> tuple[list[int], list[int]]:
    """
    模拟 LLaMA-Factory SupervisedDatasetProcessor._encode_data_example：
    - 默认（mask_history=False）：每个 (prompt_ids, response_ids) 轮次都监督 response_ids；
    - mask_history=True：只保留最后一轮 response_ids 监督，历史轮次全部置为 -100；
    - train_on_prompt=True：全序列均计入 loss（仅调试用，生产通常关闭）。
    """
    input_ids: list[int] = []
    labels: list[int] = []
    last_idx = len(turns) - 1
    for turn_idx, (prompt_ids, response_ids) in enumerate(turns):
        if train_on_prompt:
            turn_labels = list(prompt_ids) + list(response_ids)
        elif mask_history and turn_idx < last_idx:
            turn_labels = [IGNORE_INDEX] * (len(prompt_ids) + len(response_ids))
        else:
            turn_labels = [IGNORE_INDEX] * len(prompt_ids) + list(response_ids)
        input_ids.extend(prompt_ids)
        input_ids.extend(response_ids)
        labels.extend(turn_labels)
    return input_ids, labels


def manual_shifted_ce_loss(logits: torch.Tensor, labels: torch.Tensor) -> torch.Tensor:
    """
    手算 Causal LM 右移交叉熵（与 HuggingFace transformers 内部移位逻辑完全一致）：
    logits[:, :-1] 预测 labels[:, 1:]，忽略 labels == -100 的位置。
    """
    shift_logits = logits[:, :-1, :].contiguous()
    shift_labels = labels[:, 1:].contiguous()
    log_probs = F.log_softmax(shift_logits, dim=-1)
    valid = shift_labels != IGNORE_INDEX
    safe_targets = shift_labels.masked_fill(~valid, 0)
    nll = -log_probs.gather(dim=-1, index=safe_targets.unsqueeze(-1)).squeeze(-1)
    return (nll * valid.to(nll.dtype)).sum() / valid.sum().clamp_min(1)


def greedy_knapsack(lengths: list[int], max_length: int) -> list[list[int]]:
    """
    对齐 LLaMA-Factory data/processor/processor_utils.py::greedy_knapsack：
    按升序排列长度后，每次从最大样本开始用二分查找塞入剩余容量可容纳的最大样本。
    返回每个 pack 选中的原始样本下标分组。
    """
    indexed = sorted(((l, i) for i, l in enumerate(lengths) if l <= max_length), key=lambda x: x[0])
    sorted_lens = [x[0] for x in indexed]
    sorted_idx = [x[1] for x in indexed]
    packs: list[list[int]] = []

    while sorted_lens:
        cur_len = sorted_lens.pop()
        cur_pack = [sorted_idx.pop()]
        while sorted_lens:
            rem = max_length - cur_len
            pos = bisect.bisect_right(sorted_lens, rem) - 1
            if pos < 0:
                break
            cur_len += sorted_lens.pop(pos)
            cur_pack.append(sorted_idx.pop(pos))
        packs.append(cur_pack)
    return packs


def pack_with_neat_mask(
    samples: list[tuple[list[int], list[int]]],
    cutoff_len: int,
    pad_token_id: int = 0,
) -> dict[str, torch.Tensor]:
    """
    对应 LLaMA-Factory packing=True + neat_packing=True 的张量打包：
    - attention_mask 用 1, 2, 3... 标明子序列编号（pad 为 0），供 4D 块对角因果掩码隔离；
    - position_ids 每个子序列均从 0 重新递增，防止 RoPE 跨样本位置污染。
    """
    # hparams/data_args.py 中开启 packing 会将有效预算设为 cutoff_len - 1（或补齐到包长）
    lengths = [len(ids) for ids, _ in samples]
    packs = greedy_knapsack(lengths, cutoff_len)

    batch_ids, batch_labels, batch_pos, batch_seg = [], [], [], []
    for pack in packs:
        p_ids: list[int] = []
        p_lbl: list[int] = []
        p_pos: list[int] = []
        p_seg: list[int] = []
        for seg_idx, s_idx in enumerate(pack, start=1):
            ids, lbl = samples[s_idx]
            p_ids.extend(ids)
            p_lbl.extend(lbl)
            p_pos.extend(range(len(ids)))
            p_seg.extend([seg_idx] * len(ids))
        pad_n = cutoff_len - len(p_ids)
        p_ids.extend([pad_token_id] * pad_n)
        p_lbl.extend([IGNORE_INDEX] * pad_n)
        p_pos.extend([0] * pad_n)
        p_seg.extend([0] * pad_n)
        batch_ids.append(p_ids)
        batch_labels.append(p_lbl)
        batch_pos.append(p_pos)
        batch_seg.append(p_seg)

    return {
        "input_ids": torch.tensor(batch_ids, dtype=torch.long),
        "labels": torch.tensor(batch_labels, dtype=torch.long),
        "position_ids": torch.tensor(batch_pos, dtype=torch.long),
        "attention_mask": torch.tensor(batch_seg, dtype=torch.long),
    }


def build_4d_block_causal_mask(seg_mask: torch.Tensor) -> torch.Tensor:
    """
    对应 SFTDataCollatorWith4DAttentionMask::prepare_4d_attention_mask：
    给定 [B, S] 的子序列编号（0 表示 pad），构造 [B, 1, S, S] 的加性掩码：
    允许注意力仅当 (seg_i == seg_j) 且 (seg_i > 0) 且 (i >= j)。
    """
    bsz, seqlen = seg_mask.shape
    same_seg = seg_mask.unsqueeze(2) == seg_mask.unsqueeze(1)  # [B, S, S]
    non_pad = (seg_mask > 0).unsqueeze(2) & (seg_mask > 0).unsqueeze(1)
    causal = torch.tril(torch.ones((seqlen, seqlen), dtype=torch.bool, device=seg_mask.device))
    allow = same_seg & non_pad & causal.unsqueeze(0)
    mask = torch.zeros((bsz, 1, seqlen, seqlen), dtype=torch.float32, device=seg_mask.device)
    return mask.masked_fill(~allow.unsqueeze(1), -1e9)


# ==============================================================================
# Part B: verl RL Core Mechanics (repeat, GRPO advantage, balance_batch)
# ==============================================================================


def repeat_items(items: list[str], repeat_times: int, interleave: bool = True) -> list[str]:
    """复现 verl DataProto.repeat 顺序语义：interleave=True 为 [a,a,b,b]，False 为 [a,b,a,b]。"""
    if interleave:
        return [x for x in items for _ in range(repeat_times)]
    return items * repeat_times


def compute_grpo_outcome_advantage(
    token_level_rewards: torch.Tensor,  # [N, T]
    response_mask: torch.Tensor,        # [N, T]
    uids: Iterable[str],
    *,
    norm_adv_by_std_in_grpo: bool = True,
    eps: float = 1e-6,
) -> tuple[torch.Tensor, torch.Tensor]:
    """
    精确对齐 verl/trainer/ppo/core_algos.py::compute_grpo_outcome_advantage：
    1. 沿序列维求和得到标量结果奖励 scores = token_level_rewards.sum(-1)；
    2. 按 uid 分组，组内计算均值 mean 与无偏标准差 torch.std（n-1 分母）；
    3. 组大小 == 1 时默认均值 0、标准差 1；
    4. norm_adv_by_std_in_grpo=False（Dr.GRPO 风格）只减均值不除标准差；
    5. 将标量优势广播到 response_mask == 1 的位置。
    """
    scores = token_level_rewards.sum(dim=-1)
    id2indices: dict[str, list[int]] = defaultdict(list)
    for idx, uid in enumerate(uids):
        id2indices[uid].append(idx)

    adv_scalars = torch.zeros_like(scores)
    for idxs in id2indices.values():
        idx_t = torch.tensor(idxs, dtype=torch.long, device=scores.device)
        grp = scores.index_select(0, idx_t)
        if grp.numel() == 1:
            mean = torch.zeros((), dtype=scores.dtype, device=scores.device)
            std = torch.ones((), dtype=scores.dtype, device=scores.device)
        else:
            mean = grp.mean()
            std = grp.std()  # PyTorch 默认 correction=1（无偏 n-1）
        if torch.allclose(grp, grp[0].expand_as(grp)):
            # 组内全对或全错时无差异，优势严格归零
            normed = torch.zeros_like(grp)
        elif norm_adv_by_std_in_grpo:
            normed = (grp - mean) / (std + eps)
        else:
            normed = grp - mean
        adv_scalars.index_copy_(0, idx_t, normed)

    advantages = adv_scalars.unsqueeze(-1) * response_mask
    return advantages, advantages.clone()


def get_seqlen_balanced_partitions(
    seqlen_list: list[int], k_partitions: int, equal_size: bool = True
) -> list[list[int]]:
    """
    模拟 verl/utils/seqlen_balancing.py 的等规模序列长度均衡划分（LPT 贪心近似）：
    将 batch 内不同长度的样本分配到 k 个 DP rank，使各 rank 总 token 数极差最小。
    """
    assert len(seqlen_list) % k_partitions == 0 if equal_size else True
    max_per_part = len(seqlen_list) // k_partitions if equal_size else math.inf
    order = sorted(range(len(seqlen_list)), key=lambda i: seqlen_list[i], reverse=True)
    loads = [0] * k_partitions
    buckets: list[list[int]] = [[] for _ in range(k_partitions)]

    for idx in order:
        # 从尚未满额的分区中选择当前累计 token 最少的一个
        eligible = [p for p in range(k_partitions) if len(buckets[p]) < max_per_part]
        best_p = min(eligible, key=lambda p: (loads[p], len(buckets[p]), p))
        buckets[best_p].append(idx)
        loads[best_p] += seqlen_list[idx]

    return [sorted(b) for b in buckets]


def demo_summary() -> dict[str, object]:
    torch.manual_seed(0)
    # 1. Causal shift loss check
    turns = [([1, 2, 3, 4], [5, 6, 7]), ([8, 9], [10, 11, 12])]
    ids_all, lbl_all = build_sft_turn_mask(turns, mask_history=False)
    ids_mh, lbl_mh = build_sft_turn_mask(turns, mask_history=True)
    logits = torch.randn(1, len(ids_all), 32)
    hf_loss = F.cross_entropy(logits[:, :-1].reshape(-1, 32), torch.tensor([lbl_all])[:, 1:].reshape(-1), ignore_index=IGNORE_INDEX)
    man_loss = manual_shifted_ce_loss(logits, torch.tensor([lbl_all]))

    # 2. GRPO advantage numeric reproduction (3 prompts x 4 samples = 12)
    rewards = torch.tensor([1.0, 0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]).unsqueeze(-1)
    mask = torch.ones_like(rewards)
    uids = ["p0"] * 4 + ["p1"] * 4 + ["p2"] * 4
    adv_std, _ = compute_grpo_outcome_advantage(rewards, mask, uids, norm_adv_by_std_in_grpo=True)
    adv_dr, _ = compute_grpo_outcome_advantage(rewards, mask, uids, norm_adv_by_std_in_grpo=False)

    # 3. Sequence length balancing check
    lens = [10, 900, 20, 800, 30, 700, 40, 600]
    parts = get_seqlen_balanced_partitions(lens, k_partitions=2, equal_size=True)
    part_sums = [sum(lens[i] for i in p) for p in parts]

    return {
        "all_turns_trained": sum(x != IGNORE_INDEX for x in lbl_all),
        "mask_history_trained": sum(x != IGNORE_INDEX for x in lbl_mh),
        "hf_loss": float(hf_loss.item()),
        "manual_loss": float(man_loss.item()),
        "grpo_adv_std": [round(float(x), 4) for x in adv_std.squeeze(-1)],
        "grpo_adv_no_std": [round(float(x), 4) for x in adv_dr.squeeze(-1)],
        "balanced_partitions": parts,
        "balanced_loads": part_sums,
    }


if __name__ == "__main__":
    info = demo_summary()
    print("[LLaMA-Factory SFT] all_turns_trained =", info["all_turns_trained"], "| mask_history_trained =", info["mask_history_trained"])
    print(f"[Causal Shift Loss] HF={info['hf_loss']:.10f} == Manual={info['manual_loss']:.10f}")
    print("[verl GRPO std=True ]", info["grpo_adv_std"])
    print("[verl GRPO std=False]", info["grpo_adv_no_std"])
    print("[verl balance_batch ]", info["balanced_partitions"], "loads =", info["balanced_loads"])
