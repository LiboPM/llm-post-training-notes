import torch


def log_softmax(logits: torch.Tensor) -> torch.Tensor:
    """数值稳定：先减最大值，再用 log-sum-exp。"""
    z = logits - logits.max(dim=-1, keepdim=True).values
    return z - z.exp().sum(dim=-1, keepdim=True).log()


def sft_loss(logits: torch.Tensor, input_ids: torch.Tensor, loss_mask: torch.Tensor) -> torch.Tensor:
    """
    logits:    (B, T, V)  位置 t 预测 token t+1
    input_ids: (B, T)
    loss_mask: (B, T)     1 = 该 token 是需要学习的 response token，0 = prompt / padding
    """
    logp = log_softmax(logits[:, :-1].float())  # 位置 0..T-2 的预测
    labels = input_ids[:, 1:]  # 目标 token：错开一位
    mask = loss_mask[:, 1:].float()  # mask 与 label 对齐
    token_nll = -logp.gather(-1, labels.unsqueeze(-1)).squeeze(-1)  # (B, T-1)
    # 全 batch 按有效 token 数求平均（token-mean）；若要“每条样本等权”则改为先 per-sample 再平均
    return (token_nll * mask).sum() / mask.sum().clamp(min=1.0)
