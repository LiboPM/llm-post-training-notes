"""校验第 10 章 EAGLE 教学代码：确认在极小张量上可运行且所有数学/掩码不变量成立。"""

import importlib.util
from pathlib import Path
import torch
import torch.nn as nn
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parents[1]
MOD_PATH = ROOT / "src" / "data" / "chapters" / "code" / "eagle_step.py"
spec = importlib.util.spec_from_file_location("eagle_step", MOD_PATH)
mod = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(mod)


def check_eagle1_step():
    torch.manual_seed(0)
    B, S, D, V = 2, 8, 16, 32
    emb = nn.Embedding(V, D).requires_grad_(False)
    head = nn.Linear(D, V, bias=False).requires_grad_(False)
    draft = mod.TinyEagle1Draft(D, n_heads=2)
    opt = torch.optim.AdamW(draft.parameters(), lr=2e-2)

    feats = torch.randn(B, S + 1, D)
    ids = torch.randint(0, V, (B, S + 1))
    mask = torch.ones(B, S)
    mask[:, :2] = 0

    losses = []
    for _ in range(25):
        opt.zero_grad()
        loss, l_reg, l_cls = mod.eagle1_train_step(draft, emb, head, feats, ids, mask)
        loss.backward()
        assert emb.weight.grad is None and head.weight.grad is None
        opt.step()
        losses.append(loss.item())

    assert losses[-1] < losses[0] * 0.5, f"EAGLE-1 loss did not decrease enough: {losses[0]} -> {losses[-1]}"
    print(f"OK  check_eagle1_step ({losses[0]:.3f} -> {losses[-1]:.3f})")


def check_eagle3_ttt_step():
    torch.manual_seed(1)
    B, S, D, V, DV = 2, 8, 16, 40, 20
    emb = nn.Embedding(V, D).requires_grad_(False)
    t2d = torch.zeros(V, dtype=torch.bool)
    t2d[:DV] = True
    draft = mod.TinyEagle3Draft(D, draft_vocab_size=DV, n_heads=2)
    opt = torch.optim.AdamW(draft.parameters(), lr=2e-2)

    fused = torch.randn(B, S, D * 3)
    target_logits = torch.randn(B, S, V) * 2.5
    shifted_ids = torch.randint(0, V, (B, S))
    mask = torch.ones(B, S)

    losses = []
    for _ in range(40):
        opt.zero_grad()
        total, steps = mod.eagle3_ttt_train_step(draft, emb, fused, target_logits, shifted_ids, mask, t2d, ttt_steps=3)
        total.backward()
        assert emb.weight.grad is None
        assert len(steps) == 3 and all(torch.isfinite(s) for s in steps)
        opt.step()
        losses.append(total.item())

    assert losses[-1] < losses[0] * 0.6, f"EAGLE-3 TTT loss did not drop: {losses[0]} -> {losses[-1]}"
    print(f"OK  check_eagle3_ttt_step ({losses[0]:.3f} -> {losses[-1]:.3f})")


def check_tree_attention_mask():
    # 树结构：0(root) -> 1, 2; 1 -> 3, 4; 2 -> 5
    parents = [-1, 0, 0, 1, 1, 2]
    m = mod.build_tree_attention_mask(parents)
    # 节点 3 只能看 [0, 1, 3]，不能看兄弟 4 或堂兄弟 2, 5
    assert m[3].tolist() == [True, True, False, True, False, False]
    assert m[5].tolist() == [True, False, True, False, False, True]
    assert m[1, 2].item() is False and m[2, 1].item() is False
    print("OK  check_tree_attention_mask")


def check_rejection_sampling_lossless():
    torch.manual_seed(42)
    p = torch.tensor([[0.05, 0.55, 0.25, 0.15], [0.25, 0.25, 0.25, 0.25]])
    q = torch.tensor([[0.40, 0.20, 0.30, 0.10]])
    counts = torch.zeros(4)
    trials = 30000
    for _ in range(trials):
        d_tok = torch.multinomial(q[0], num_samples=1)
        out = mod.speculative_rejection_sample(q, p, d_tok)
        counts[out[0]] += 1
    emp = counts / trials
    tv = 0.5 * (emp - p[0]).abs().sum().item()
    assert tv < 0.015, f"Rejection sampling distribution mismatch TV={tv:.4f}"
    print(f"OK  check_rejection_sampling_lossless (TV={tv:.4f})")


if __name__ == "__main__":
    check_eagle1_step()
    check_eagle3_ttt_step()
    check_tree_attention_mask()
    check_rejection_sampling_lossless()
    print("all EAGLE checks verified")
