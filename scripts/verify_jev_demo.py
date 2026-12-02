"""Verify src/data/chapters/code/jev_system_one.py against exact formulas and calibration invariants."""

from __future__ import annotations

import math
import sys
from pathlib import Path
import torch
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src" / "data" / "chapters" / "code"))

import jev_system_one as jev  # noqa: E402


def main() -> None:
    # 1. Exact TypeSafe Choice & Score confidence formulas (from docs.typesafe.ai/concepts/confidence)
    c1 = jev.choice_confidence(torch.tensor([0.5, 0.5]))
    c2 = jev.choice_confidence(torch.tensor([0.8, 0.2]))
    c3 = jev.choice_confidence(torch.tensor([0.5, 0.25, 0.25]))
    assert math.isclose(c1.item(), 0.0, abs_tol=1e-6), c1.item()
    assert math.isclose(c2.item(), 0.6, abs_tol=1e-6), c2.item()
    assert math.isclose(c3.item(), 0.25, abs_tol=1e-6), c3.item()

    # Score confidence distinguishes adjacent split (0, 0.5, 0.5) = 0.25 vs bimodal split (0.5, 0, 0.5) = 0.0
    s_adj = jev.score_confidence(torch.tensor([0.0, 0.5, 0.5]))
    s_bimodal = jev.score_confidence(torch.tensor([0.5, 0.0, 0.5]))
    assert math.isclose(s_adj.item(), 0.25, abs_tol=1e-6), s_adj.item()
    assert math.isclose(s_bimodal.item(), 0.0, abs_tol=1e-6), s_bimodal.item()

    # 2. Strictly proper scoring rule property: E[R(p, y)] maximized uniquely at p == q
    q = torch.tensor([0.65, 0.25, 0.10])
    r_opt = jev.proper_scoring_reward(q, q, is_score=True).item()
    for p_wrong in [
        torch.tensor([0.90, 0.08, 0.02]),
        torch.tensor([0.34, 0.33, 0.33]),
        torch.tensor([0.20, 0.50, 0.30]),
    ]:
        assert r_opt > jev.proper_scoring_reward(p_wrong, q, is_score=True).item()

    # 3. Model forward pass shape, normalization, and non-autoregressive inference
    model = jev.TinyMaskedOptionEncoder()
    ids = torch.randint(1, 200, (4, 24))
    pos = torch.tensor([[2, 6, 10, 14]] * 4)
    mask = torch.tensor(
        [
            [True, True, True, False],
            [True, True, False, False],
            [True, True, True, True],
            [True, True, True, False],
        ]
    )
    logits = model(ids, pos, mask, torch.tensor([0, 2, 1, 0]))
    probs = F.softmax(logits, dim=-1)
    assert probs.shape == (4, 4)
    assert torch.allclose(probs.sum(dim=-1), torch.ones(4), atol=1e-5)
    assert float(probs[~mask].max().item()) < 1e-3

    # 4. End-to-end calibration invariant: T reduces ECE & Brier while preserving exact Argmax accuracy
    summary = jev.demo_end_to_end()
    assert summary["acc_before"] == summary["acc_after"], "Temperature scaling must preserve argmax accuracy!"
    assert summary["brier_after"] < summary["brier_before"], summary
    assert summary["ece_after"] < summary["ece_before"] * 0.4, summary
    assert abs(summary["fitted_temp"] - 3.0) < 0.8, summary

    print(
        f"OK  Jev/Laya demo verified | T={summary['fitted_temp']:.3f} | "
        f"Acc={summary['acc_before']:.4f}=={summary['acc_after']:.4f} | "
        f"Brier {summary['brier_before']:.4f}->{summary['brier_after']:.4f} | "
        f"ECE {summary['ece_before']:.4f}->{summary['ece_after']:.4f}"
    )


if __name__ == "__main__":
    main()
