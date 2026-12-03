"""Verify src/data/chapters/code/verl_lf_pipeline.py offline on CPU."""

from __future__ import annotations

import math
import sys
from pathlib import Path

import torch
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src" / "data" / "chapters" / "code"))

import verl_lf_pipeline as pipe  # noqa: E402


def verify_lf_mask_and_shift() -> None:
    turns = [([10, 11, 12], [20, 21, 22]), ([13, 14], [23, 24, 25, 26])]
    ids_full, lbl_full = pipe.build_sft_turn_mask(turns, mask_history=False)
    ids_mh, lbl_mh = pipe.build_sft_turn_mask(turns, mask_history=True)
    ids_all, lbl_all = pipe.build_sft_turn_mask(turns, train_on_prompt=True)

    assert ids_full == ids_mh == ids_all
    assert sum(x != pipe.IGNORE_INDEX for x in lbl_full) == 7
    assert sum(x != pipe.IGNORE_INDEX for x in lbl_mh) == 4
    assert sum(x != pipe.IGNORE_INDEX for x in lbl_all) == len(ids_all)

    torch.manual_seed(7)
    logits = torch.randn(2, len(ids_full), 40)
    labels = torch.tensor([lbl_full, lbl_mh])
    hf = F.cross_entropy(logits[:, :-1].reshape(-1, 40), labels[:, 1:].reshape(-1), ignore_index=pipe.IGNORE_INDEX)
    manual = pipe.manual_shifted_ce_loss(logits, labels)
    assert math.isclose(hf.item(), manual.item(), rel_tol=0.0, abs_tol=1e-6), (hf.item(), manual.item())


def verify_lf_neat_packing() -> None:
    samples = [
        ([1, 2, 3, 4], [-100, -100, 3, 4]),
        ([5, 6, 7], [-100, 6, 7]),
        ([8, 9, 10, 11, 12], [-100, -100, 10, 11, 12]),
    ]
    packed = pipe.pack_with_neat_mask(samples, cutoff_len=10, pad_token_id=0)
    # 5 + 4 = 9 <= 10, 3 -> two packs total, each padded to 10
    assert packed["input_ids"].shape == (2, 10)
    # Every sub-sequence resets position_ids from 0
    assert packed["position_ids"][0, 0].item() == 0
    # Verify 4D block diagonal mask prevents cross-sample contamination
    seg = packed["attention_mask"][:1]  # pack 0 holds 2 samples + 1 pad
    mask4d = pipe.build_4d_block_causal_mask(seg)  # [1, 1, 10, 10]

    torch.manual_seed(3)
    d = 8
    emb = torch.nn.Embedding(20, d)
    q_proj = torch.nn.Linear(d, d, bias=False)
    k_proj = torch.nn.Linear(d, d, bias=False)
    v_proj = torch.nn.Linear(d, d, bias=False)

    def attn_out(ids_row: torch.Tensor) -> torch.Tensor:
        x = emb(ids_row)
        q, k, v = q_proj(x), k_proj(x), v_proj(x)
        scores = (q @ k.transpose(-2, -1)) / math.sqrt(d) + mask4d.squeeze(1)
        return F.softmax(scores, dim=-1) @ v

    out_a = attn_out(packed["input_ids"][:1])
    # Mutate all tokens belonging to sub-sequence 1; sub-sequence 2 tokens must remain invariant
    perturbed = packed["input_ids"][:1].clone()
    perturbed[seg == 1] = 19
    out_b = attn_out(perturbed)
    assert torch.allclose(out_a[seg == 2], out_b[seg == 2], atol=1e-6), "Neat packing leaked across samples!"


def verify_verl_mechanics() -> None:
    assert pipe.repeat_items(["a", "b", "c"], 2, interleave=True) == ["a", "a", "b", "b", "c", "c"]
    assert pipe.repeat_items(["a", "b", "c"], 2, interleave=False) == ["a", "b", "c", "a", "b", "c"]

    # Reproduce exact cluster-verified GRPO numbers
    rewards = torch.tensor(
        [
            [1.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0],  # p0: 1/4 correct -> [1.5, -0.5, -0.5, -0.5]
            [1.0, 0.0], [1.0, 0.0], [0.0, 0.0], [0.0, 0.0],  # p1: 2/4 correct -> [±sqrt(3)/2 ≈ ±0.866025]
            [0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0],  # p2: all zero -> [0, 0, 0, 0]
        ]
    )
    resp_mask = torch.tensor([[1.0, 0.0]] * 12)  # second token masked out (e.g., padding)
    uids = ["p0"] * 4 + ["p1"] * 4 + ["p2"] * 4

    adv_std, _ = pipe.compute_grpo_outcome_advantage(rewards, resp_mask, uids, norm_adv_by_std_in_grpo=True)
    expected_p0 = [1.5, -0.5, -0.5, -0.5]
    for i, exp in enumerate(expected_p0):
        assert math.isclose(adv_std[i, 0].item(), exp, abs_tol=1e-4), adv_std[i, 0].item()
    assert math.isclose(adv_std[4, 0].item(), math.sqrt(3) / 2, abs_tol=1e-4)
    assert math.isclose(adv_std[6, 0].item(), -math.sqrt(3) / 2, abs_tol=1e-4)
    assert torch.all(adv_std[8:12] == 0.0)
    assert torch.all(adv_std[:, 1] == 0.0)  # masked position stays 0

    adv_dr, _ = pipe.compute_grpo_outcome_advantage(rewards, resp_mask, uids, norm_adv_by_std_in_grpo=False)
    assert math.isclose(adv_dr[0, 0].item(), 0.75, abs_tol=1e-6)
    assert math.isclose(adv_dr[1, 0].item(), -0.25, abs_tol=1e-6)
    assert math.isclose(adv_dr[4, 0].item(), 0.5, abs_tol=1e-6)

    # Reproduce exact cluster-verified balance_batch partition sets (loads [1550, 1550])
    lens = [10, 900, 20, 800, 30, 700, 40, 600]
    parts = pipe.get_seqlen_balanced_partitions(lens, k_partitions=2, equal_size=True)
    assert set(map(tuple, parts)) == {(2, 3, 4, 5), (0, 1, 6, 7)}, parts
    assert [sum(lens[i] for i in p) for p in parts] == [1550, 1550]


def main() -> None:
    verify_lf_mask_and_shift()
    verify_lf_neat_packing()
    verify_verl_mechanics()
    summary = pipe.demo_summary()
    print(
        f"OK  verl & LLaMA-Factory pipeline verified | "
        f"Loss={summary['hf_loss']:.6f}=={summary['manual_loss']:.6f} | "
        f"BalancedLoads={summary['balanced_loads']}"
    )


if __name__ == "__main__":
    main()
