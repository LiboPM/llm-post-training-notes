import math
import torch
import torch.nn as nn


class LoRALinear(nn.Module):
    """y = x W^T + (alpha / r) * x A^T B^T；W 冻结，只训练 A (r x in) 和 B (out x r)。"""

    def __init__(self, base: nn.Linear, r: int = 8, alpha: int = 16, dropout: float = 0.0):
        super().__init__()
        self.base = base
        for p in self.base.parameters():
            p.requires_grad_(False)
        self.scaling = alpha / r
        self.A = nn.Parameter(torch.empty(r, base.in_features))
        self.B = nn.Parameter(torch.zeros(base.out_features, r))  # B=0 => 初始 ΔW=0，起点等价于原模型
        nn.init.kaiming_uniform_(self.A, a=math.sqrt(5))  # A 随机，保证 B 一旦非零就有梯度流入 A
        self.drop = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.base(x) + (self.drop(x) @ self.A.T @ self.B.T) * self.scaling

    @torch.no_grad()
    def merge(self) -> nn.Linear:
        """推理前合并：W' = W + (alpha/r) * B A，之后零额外延迟。"""
        self.base.weight += (self.B @ self.A) * self.scaling
        return self.base
