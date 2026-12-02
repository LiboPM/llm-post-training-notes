import torch


def grpo_advantage(rewards: torch.Tensor, eps: float = 1e-4) -> torch.Tensor:
    """rewards: (num_prompts, G)。组内标准化；全对 / 全错的组 std=0，优势为 0（无梯度）。"""
    mean = rewards.mean(dim=1, keepdim=True)
    std = rewards.std(dim=1, keepdim=True)
    return (rewards - mean) / (std + eps)


def grpo_loss(
    logp_new: torch.Tensor,  # (N, T) 当前策略对已采样 token 的 log prob（有梯度）
    logp_old: torch.Tensor,  # (N, T) 采样时策略（rollout）的 log prob（无梯度）
    logp_ref: torch.Tensor,  # (N, T) 参考模型 log prob（无梯度）
    advantages: torch.Tensor,  # (N,)  每条回答一个标量优势，广播到该回答每个 token
    response_mask: torch.Tensor,  # (N, T) 1 = response token
    clip_low: float = 0.2,
    clip_high: float = 0.2,  # DAPO 的 clip-higher：clip_high 取更大值（如 0.28）
    kl_coef: float = 0.04,
    token_level: bool = True,  # True: 全 batch token 平均（DAPO 风格）；False: 先序列内平均（原版 GRPO）
) -> torch.Tensor:
    mask = response_mask.float()
    ratio = (logp_new - logp_old).exp()  # 重要性比 pi_new / pi_old
    adv = advantages.unsqueeze(-1)
    surr = torch.min(ratio * adv, ratio.clamp(1 - clip_low, 1 + clip_high) * adv)

    # k3 KL 估计：exp(ref - new) - (ref - new) - 1，恒 >= 0，且无偏、低方差
    d = logp_ref - logp_new
    kl = d.exp() - d - 1

    per_token = -(surr - kl_coef * kl)  # 最大化目标 -> 最小化其相反数
    if token_level:
        return (per_token * mask).sum() / mask.sum().clamp(min=1.0)
    per_seq = (per_token * mask).sum(-1) / mask.sum(-1).clamp(min=1.0)
    return per_seq.mean()
