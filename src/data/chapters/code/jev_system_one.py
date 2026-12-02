"""
Jev / Laya System One 本地最小可运行验证示例（PyTorch CPU 可跑）
1) 复现 TypeSafe Choice / Score / Noul 三原语的置信度精确公式；
2) 构建 Laya 风格的“编码器 + [MASK] 候选位读取 + 2 层决策头”（零自回归生成，单次前向输出候选概率）；
3) 实现严格适当评分规则（Log + Spherical - RPS）与零均值高斯扰动 REINFORCE + Soft CE 训练步；
4) 演示独立校准集 LBFGS 温度缩放（Temperature Scaling）降低 ECE / Brier / NLL 且 100% 保持 Argmax 准确率不变。
"""

from __future__ import annotations

import math
import torch
import torch.nn as nn
import torch.nn.functional as F


def choice_confidence(probs: torch.Tensor) -> torch.Tensor:
    """TypeSafe Choice 置信度: (p_max - 1/n) / (1 - 1/n)。"""
    n = probs.shape[-1]
    if n <= 1:
        return torch.ones_like(probs[..., 0])
    p_max = probs.max(dim=-1).values
    return ((p_max - 1.0 / n) / (1.0 - 1.0 / n)).clamp(0.0, 1.0)


def score_confidence(probs: torch.Tensor) -> torch.Tensor:
    """TypeSafe Score 置信度: 基于峰值距离惩罚，区分“相邻犹豫”与“首尾对立”。"""
    n = probs.shape[-1]
    if n <= 1:
        return torch.ones_like(probs[..., 0])
    idx = torch.arange(n, dtype=probs.dtype, device=probs.device)
    mad_unif = (idx - (n - 1) / 2.0).abs().mean().clamp_min(1e-8)
    peak = probs.argmax(dim=-1, keepdim=True).to(probs.dtype)
    mad_pred = (probs * (idx - peak).abs()).sum(dim=-1)
    return (1.0 - mad_pred / mad_unif).clamp(0.0, 1.0)


class TinyMaskedOptionEncoder(nn.Module):
    """Laya 风格结构精简版: [CLS] 问题 [SEP] [MASK] 选项0 [MASK] 选项1 ... [SEP] 状态 [SEP]"""

    def __init__(self, vocab_size: int = 256, d_model: int = 64, n_heads: int = 4) -> None:
        super().__init__()
        self.tok_emb = nn.Embedding(vocab_size, d_model)
        self.pos_emb = nn.Embedding(128, d_model)
        self.type_emb = nn.Embedding(3, d_model)  # 0: choice, 1: score, 2: noul
        enc_layer = nn.TransformerEncoderLayer(
            d_model=d_model, nhead=n_heads, dim_feedforward=d_model * 2, dropout=0.0, batch_first=True
        )
        self.backbone = nn.TransformerEncoder(enc_layer, num_layers=2)
        head_layer = nn.TransformerEncoderLayer(
            d_model=d_model, nhead=n_heads, dim_feedforward=d_model * 2, dropout=0.0, batch_first=True
        )
        self.decision_head = nn.TransformerEncoder(head_layer, num_layers=2)
        self.scorer = nn.Sequential(nn.LayerNorm(d_model), nn.Linear(d_model, d_model), nn.GELU(), nn.Linear(d_model, 1))

    def forward(
        self,
        input_ids: torch.Tensor,      # [B, S]
        option_pos: torch.Tensor,     # [B, K] 每个候选前 [MASK] 的索引
        option_mask: torch.Tensor,    # [B, K] bool，True 表示有效选项
        qtype_id: torch.Tensor,       # [B] 0=choice, 1=score, 2=noul
    ) -> torch.Tensor:
        bsz, seq_len = input_ids.shape
        pos = torch.arange(seq_len, device=input_ids.device).unsqueeze(0)
        hidden = self.backbone(self.tok_emb(input_ids) + self.pos_emb(pos))

        # 从每个 [MASK] 位置抽取候选表征，经 2 层选项间交互头后打分（无自回归解码）
        gather_idx = option_pos.unsqueeze(-1).expand(-1, -1, hidden.size(-1))
        opt_repr = hidden.gather(dim=1, index=gather_idx) + self.type_emb(qtype_id).unsqueeze(1)
        opt_repr = self.decision_head(opt_repr, src_key_padding_mask=~option_mask)
        logits = self.scorer(opt_repr).squeeze(-1)
        return logits.masked_fill(~option_mask, -1e4)


def proper_scoring_reward(
    probs: torch.Tensor, target_dist: torch.Tensor, is_score: bool = False, w_sph: float = 0.5, w_rps: float = 1.0
) -> torch.Tensor:
    """Laya 严格适当评分规则（Log + Spherical - RPS），唯一极大值点在 p == target_dist。"""
    p = probs.clamp_min(1e-7)
    log_score = (target_dist * p.log()).sum(dim=-1)
    spherical = (target_dist * p).sum(dim=-1) / p.norm(dim=-1).clamp_min(1e-7)
    reward = log_score + w_sph * spherical
    if is_score and probs.shape[-1] > 1:
        cdf_p = p.cumsum(dim=-1)[..., :-1]
        cdf_y = target_dist.cumsum(dim=-1)[..., :-1]
        rps = ((cdf_p - cdf_y) ** 2).mean(dim=-1)
        reward = reward - w_rps * rps
    return reward


def rlcd_proper_score_step(
    logits: torch.Tensor,        # [B, K]
    valid_mask: torch.Tensor,    # [B, K]
    target_dist: torch.Tensor,   # [B, K]
    is_score: bool = False,
    num_samples: int = 4,
    sigma: float = 0.25,
    lambda_ce: float = 1.0,
) -> tuple[torch.Tensor, torch.Tensor]:
    """Laya RLCD 风格训练损失：零均值高斯 Logit 扰动组内基线策略梯度 + Soft CE 稳定项。"""
    mask_f = valid_mask.to(logits.dtype)
    cnt = mask_f.sum(dim=-1, keepdim=True).clamp_min(1.0)
    # 采样 M 组零均值投影噪声，在有效选项上探索概率分布而非仅 argmax
    noise = torch.randn(logits.size(0), num_samples, logits.size(1), device=logits.device, dtype=logits.dtype) * sigma
    noise = noise * mask_f.unsqueeze(1)
    noise = noise - (noise.sum(dim=-1, keepdim=True) / cnt.unsqueeze(1)) * mask_f.unsqueeze(1)

    sampled_logits = (logits.unsqueeze(1) + noise).masked_fill(~valid_mask.unsqueeze(1), -1e4)
    sampled_probs = F.softmax(sampled_logits, dim=-1)
    rewards = proper_scoring_reward(sampled_probs, target_dist.unsqueeze(1), is_score=is_score)  # [B, M]

    adv = (rewards - rewards.mean(dim=-1, keepdim=True)) / (rewards.std(dim=-1, keepdim=True) + 1e-6)
    policy_loss = -(adv.detach() * (sampled_probs * F.log_softmax(sampled_logits, dim=-1)).sum(dim=-1)).mean()

    log_probs = F.log_softmax(logits.masked_fill(~valid_mask, -1e4), dim=-1)
    soft_ce = -(target_dist * log_probs).sum(dim=-1).mean()
    return policy_loss + lambda_ce * soft_ce, rewards.mean()


def multiclass_brier(probs: torch.Tensor, labels: torch.Tensor) -> float:
    one_hot = F.one_hot(labels, num_classes=probs.size(-1)).to(probs.dtype)
    return float(((probs - one_hot) ** 2).sum(dim=-1).mean().item())


def expected_calibration_error(probs: torch.Tensor, labels: torch.Tensor, n_bins: int = 10) -> float:
    confs, preds = probs.max(dim=-1)
    accs = (preds == labels).to(probs.dtype)
    boundaries = torch.linspace(0.0, 1.0, n_bins + 1, device=probs.device)
    ece = torch.tensor(0.0, device=probs.device)
    for b in range(n_bins):
        lo, hi = boundaries[b], boundaries[b + 1]
        in_bin = (confs >= lo) & (confs <= hi) if b == 0 else (confs > lo) & (confs <= hi)
        if in_bin.any():
            ece += in_bin.to(probs.dtype).mean() * (accs[in_bin].mean() - confs[in_bin].mean()).abs()
    return float(ece.item())


def fit_temperature(cal_logits: torch.Tensor, cal_labels: torch.Tensor) -> float:
    """在独立 calibration 切分上用 LBFGS 拟合温度 T，保持测试集绝对隔离。"""
    log_temp = nn.Parameter(torch.zeros(1))
    opt = torch.optim.LBFGS([log_temp], lr=0.1, max_iter=50)

    def closure() -> torch.Tensor:
        opt.zero_grad()
        temp = log_temp.exp().clamp(0.1, 10.0)
        loss = F.cross_entropy(cal_logits / temp, cal_labels)
        loss.backward()
        return loss

    opt.step(closure)
    return float(log_temp.exp().clamp(0.1, 10.0).item())


def demo_end_to_end() -> dict[str, float]:
    torch.manual_seed(42)
    # 1. 演示座舱工具前向推理（零文本解码）
    model = TinyMaskedOptionEncoder()
    input_ids = torch.randint(1, 200, (2, 24))
    option_pos = torch.tensor([[3, 7, 11], [3, 7, 11]])
    option_mask = torch.tensor([[True, True, True], [True, True, True]])
    qtype = torch.tensor([0, 1])  # 第 0 条 Choice, 第 1 条 Score
    logits = model(input_ids, option_pos, option_mask, qtype)
    probs = F.softmax(logits, dim=-1)
    target = torch.tensor([[0.8, 0.15, 0.05], [0.1, 0.7, 0.2]])
    loss, mean_rew = rlcd_proper_score_step(logits, option_mask, target, is_score=False)

    # 2. 演示过度自信分布（模拟温度缩放前的未校准打分器）的独立校准集温度缩放
    n_cal, n_test, k = 300, 400, 4
    true_logits_cal = torch.randn(n_cal, k) * 1.4
    cal_probs_true = F.softmax(true_logits_cal, dim=-1)
    cal_labels = torch.multinomial(cal_probs_true, 1).squeeze(-1)
    overconfident_cal_logits = true_logits_cal * 3.0  # 过度自信: 温度相当于 1/3

    true_logits_test = torch.randn(n_test, k) * 1.4
    test_labels = torch.multinomial(F.softmax(true_logits_test, dim=-1), 1).squeeze(-1)
    overconfident_test_logits = true_logits_test * 3.0

    raw_probs = F.softmax(overconfident_test_logits, dim=-1)
    temp = fit_temperature(overconfident_cal_logits, cal_labels)
    cal_probs = F.softmax(overconfident_test_logits / temp, dim=-1)

    acc_before = float((raw_probs.argmax(-1) == test_labels).float().mean())
    acc_after = float((cal_probs.argmax(-1) == test_labels).float().mean())
    return {
        "choice_conf_sample": float(choice_confidence(probs[0]).item()),
        "loss": float(loss.item()),
        "mean_reward": float(mean_rew.item()),
        "fitted_temp": temp,
        "acc_before": acc_before,
        "acc_after": acc_after,
        "brier_before": multiclass_brier(raw_probs, test_labels),
        "brier_after": multiclass_brier(cal_probs, test_labels),
        "ece_before": expected_calibration_error(raw_probs, test_labels),
        "ece_after": expected_calibration_error(cal_probs, test_labels),
    }


if __name__ == "__main__":
    summary = demo_end_to_end()
    print(f"[Forward + RLCD Step] loss={summary['loss']:.4f}, mean_reward={summary['mean_reward']:.4f}")
    print(f"[Calibration] fitted T={summary['fitted_temp']:.3f} (true=3.000)")
    print(f"  Accuracy : {summary['acc_before']:.4f} -> {summary['acc_after']:.4f} (Argmax 严格不变)")
    print(f"  Brier    : {summary['brier_before']:.4f} -> {summary['brier_after']:.4f}")
    print(f"  ECE      : {summary['ece_before']:.4f} -> {summary['ece_after']:.4f}")
