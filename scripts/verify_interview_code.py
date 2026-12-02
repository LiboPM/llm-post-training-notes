"""校验 src/data/interview/code/*.py 中的手撕代码：与 PyTorch 官方算子对拍。

用法：python scripts/verify_interview_code.py   （需要安装 torch >= 2.1，CPU 即可）
"""
import importlib.util
import pathlib

import torch
import torch.nn.functional as F

ROOT = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "interview" / "code"


def load(name: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


torch.manual_seed(0)


def check_attention():
    m = load("attention_gqa")
    x = torch.randn(2, 7, 32)
    for h_kv in (4, 2, 1):  # MHA / GQA / MQA
        attn = m.GroupedQueryAttention(32, 4, h_kv)
        B, T, _ = x.shape
        q = attn.q_proj(x).view(B, T, 4, 8).transpose(1, 2)
        k = attn.k_proj(x).view(B, T, h_kv, 8).transpose(1, 2).repeat_interleave(4 // h_kv, 1)
        v = attn.v_proj(x).view(B, T, h_kv, 8).transpose(1, 2).repeat_interleave(4 // h_kv, 1)
        ref = F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).reshape(B, T, 32)
        assert torch.allclose(attn(x), attn.o_proj(ref), atol=1e-5), f"attention h_kv={h_kv}"
    # 因果性：改动未来 token 不影响过去位置的输出
    attn = m.GroupedQueryAttention(32, 4, 2)
    x2 = x.clone()
    x2[:, -1] += 1.0
    assert torch.allclose(attn(x)[:, :-1], attn(x2)[:, :-1], atol=1e-6)


def check_rope():
    m = load("rope")
    cos, sin = m.precompute_rope(16, 64)
    q = torch.randn(1, 1, 1, 16)
    k = torch.randn(1, 1, 1, 16)

    def score(i, j):
        return (m.apply_rope(q, cos, sin, torch.tensor([i])) * m.apply_rope(k, cos, sin, torch.tensor([j]))).sum()

    # 相对位置性质：<R_i q, R_j k> 只依赖 i - j
    assert torch.allclose(score(10, 7), score(30, 27), atol=1e-4)
    assert not torch.allclose(score(10, 7), score(10, 8), atol=1e-4)
    # 旋转保范数
    assert torch.allclose(m.apply_rope(q, cos, sin, torch.tensor([5])).norm(), q.norm(), atol=1e-5)


def check_rmsnorm():
    m = load("rmsnorm")
    x = torch.randn(3, 5, 16) * 4 + 2
    norm = m.RMSNorm(16)
    ref = F.rms_norm(x, (16,), eps=1e-6) if hasattr(F, "rms_norm") else None
    if ref is not None:
        assert torch.allclose(norm(x), ref, atol=1e-5)
    assert torch.allclose(norm(x).pow(2).mean(-1), torch.ones(3, 5), atol=1e-3)


def check_ce():
    m = load("ce_loss_mask")
    B, T, V = 3, 9, 50
    logits = torch.randn(B, T, V) * 3
    ids = torch.randint(0, V, (B, T))
    mask = torch.zeros(B, T)
    mask[:, 4:] = 1
    mask[2, 7:] = 0  # padding
    labels = ids.clone()
    labels[mask == 0] = -100
    ref = F.cross_entropy(logits[:, :-1].reshape(-1, V), labels[:, 1:].reshape(-1), ignore_index=-100)
    assert torch.allclose(m.sft_loss(logits, ids, mask), ref, atol=1e-5)
    big = torch.tensor([[1000.0, 1001.0, 999.0]])  # 数值稳定性
    assert torch.allclose(m.log_softmax(big), F.log_softmax(big, -1), atol=1e-5)


def check_top_p():
    m = load("top_p_sampling")
    logits = torch.log(torch.tensor([[0.5, 0.3, 0.1, 0.06, 0.04]]))
    seen = set()
    for _ in range(400):
        seen.add(m.sample_next(logits, top_p=0.75).item())
    assert seen == {0, 1}, seen  # 0.5 + 0.3 = 0.8 >= 0.75，只保留前两个
    seen = {m.sample_next(logits, top_k=3).item() for _ in range(400)}
    assert seen <= {0, 1, 2}
    assert m.sample_next(logits, temperature=0).item() == 0
    seen = {m.sample_next(logits, top_p=0.4).item() for _ in range(100)}
    assert seen == {0}, seen  # 第一个 token 概率已超过 p，仍至少保留它


def check_kv_cache():
    m = load("kv_cache_decode")
    model = m.TinyLM().eval()
    prompt = torch.randint(0, 100, (2, 6))
    out = m.generate(model, prompt, max_new_tokens=10)
    # 不带 cache 的朴素解码应得到完全相同的序列
    ids = prompt
    with torch.no_grad():
        for _ in range(10):
            logits, _ = model(ids)
            ids = torch.cat([ids, logits[:, -1].argmax(-1, keepdim=True)], dim=1)
    assert torch.equal(out, ids)
    with torch.no_grad():
        full, _ = model(out)
        _, caches = model(out[:, :-1])
        step, _ = model(out[:, -1:], caches, start=out.size(1) - 1)
    assert torch.allclose(full[:, -1], step[:, -1], atol=1e-4)


def check_grpo():
    m = load("grpo_loss")
    r = torch.tensor([[1.0, 0.0, 0.0, 1.0], [1.0, 1.0, 1.0, 1.0]])
    adv = m.grpo_advantage(r)
    assert torch.allclose(adv[0].mean(), torch.tensor(0.0), atol=1e-5)
    assert torch.all(adv[1] == 0)  # 全对组无信号
    N, T = 4, 6
    new = torch.randn(N, T, requires_grad=True)
    old, ref = new.detach().clone(), new.detach().clone()
    mask = torch.ones(N, T)
    mask[:, 4:] = 0
    a = adv[0]
    loss = m.grpo_loss(new, old, ref, a, mask)
    loss.backward()
    # on-policy 且 new==ref：ratio=1、KL=0，梯度方向应为 -A * grad(logp)
    assert abs(loss.item()) < 1e-6
    g = new.grad
    assert torch.all(g[:, 4:] == 0)  # mask 外无梯度
    assert torch.all(torch.sign(g[:, :4]) == -torch.sign(a).unsqueeze(-1).expand(N, 4))
    # 裁剪：A>0 且 ratio 远大于 1+eps，梯度为 0
    new2 = (old + 1.0).requires_grad_(True)
    m.grpo_loss(new2, old, ref, torch.ones(N), mask, kl_coef=0.0).backward()
    assert torch.all(new2.grad == 0)
    # A<0 且 ratio 远大于 1+eps，min 取未裁剪项，梯度仍在（压低概率）
    new3 = (old + 1.0).requires_grad_(True)
    m.grpo_loss(new3, old, ref, -torch.ones(N), mask, kl_coef=0.0).backward()
    assert new3.grad[:, :4].abs().sum() > 0
    assert m.grpo_loss(new.detach(), old, ref, a, mask, token_level=False).isfinite()


def check_lora():
    m = load("lora_linear")
    base = torch.nn.Linear(16, 12)
    x = torch.randn(5, 16)
    y0 = base(x)
    lora = m.LoRALinear(base, r=4, alpha=8)
    assert torch.allclose(lora(x), y0, atol=1e-6)  # 初始等价
    assert [n for n, p in lora.named_parameters() if p.requires_grad] == ["A", "B"]
    with torch.no_grad():
        lora.B.normal_()
    y1 = lora(x)
    merged = lora.merge()
    assert torch.allclose(merged(x), y1, atol=1e-4)
    n_lora = lora.A.numel() + lora.B.numel()
    assert n_lora == 4 * (16 + 12)


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("check_"):
            fn()
            print(f"OK  {name}")
    print("all interview code verified")
