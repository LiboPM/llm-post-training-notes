"""全双工训练数据构造示意（教学用，非任何论文的官方实现）。

演示三件事：
1. 把「轮流说话」的文本对话摆到两条时间轴上（用户通道 / 助手通道），并按 80ms 一帧打标签；
2. 模拟「打断」：用户在助手说话途中插话，助手经过一个反应延迟后停止；
3. 构造「只改时机」的 DPO 负样本（思路参考 BayLing-Duplex, arXiv:2606.14528：
   轮次间隔 0.8s → U(2,5)s；打断反应延迟 U(0.8,2.0)s → U(3,5)s，文本内容不变）。
"""
from __future__ import annotations

import random
from dataclasses import dataclass

FRAME = 0.08  # 80 ms 一帧（Moshi / Nemotron VoiceChat 的帧长量级）


@dataclass
class Seg:
    who: str      # "user" | "assistant"
    start: float  # 秒
    end: float    # 秒
    text: str


def build_turn_taking(turns, gap=0.8, user_gap=(0.5, 3.0), rng=None):
    """标准轮次：用户说完 → 间隔 gap → 助手说；助手说完 → 随机间隔 → 下一个用户。"""
    rng = rng or random.Random(0)
    t, segs = 0.0, []
    for user_text, user_dur, bot_text, bot_dur in turns:
        segs.append(Seg("user", t, t + user_dur, user_text))
        t += user_dur + gap
        segs.append(Seg("assistant", t, t + bot_dur, bot_text))
        t += bot_dur + rng.uniform(*user_gap)
    return segs


def build_interruption(user_text, user_dur, bot_text, bot_dur, interrupt_at,
                       interrupt_text, interrupt_dur, react_delay, gap=0.8):
    """打断：助手说到 interrupt_at 秒时用户插话，助手在 react_delay 秒后停止。"""
    segs = [Seg("user", 0.0, user_dur, user_text)]
    bot_start = user_dur + gap
    user2_start = bot_start + interrupt_at
    bot_stop = min(bot_start + bot_dur, user2_start + react_delay)
    segs.append(Seg("assistant", bot_start, bot_stop, bot_text))
    segs.append(Seg("user", user2_start, user2_start + interrupt_dur, interrupt_text))
    return segs


def frame_labels(segs, total=None):
    """把两条通道打成 80ms 帧标签：助手通道只有 SILENCE / SPEAK / (停止帧 EPAD)。"""
    total = total or max(s.end for s in segs) + FRAME
    n = int(round(total / FRAME))
    bot = ["SILENCE"] * n
    usr = ["quiet"] * n
    for s in segs:
        a, b = int(round(s.start / FRAME)), int(round(s.end / FRAME))
        tgt = bot if s.who == "assistant" else usr
        for i in range(a, min(b, n)):
            tgt[i] = "SPEAK" if s.who == "assistant" else "talk"
        if s.who == "assistant" and b < n:
            bot[b] = "EPAD"  # 回复结束帧
    return usr, bot


def timing_only_negative(segs, kind, rng=None):
    """只改助手时机的负样本；用户音频与助手文本不变。"""
    rng = rng or random.Random(1)
    out = [Seg(s.who, s.start, s.end, s.text) for s in segs]
    if kind == "turn":  # 让助手晚 2~5 秒才开口（过度沉默）
        for s in out:
            if s.who == "assistant":
                shift = rng.uniform(2.0, 5.0) - 0.8
                s.start += shift
                s.end += shift
                break
    elif kind == "interrupt":  # 被打断后继续说 3~5 秒（不肯停）
        user2 = [s for s in out if s.who == "user"][-1]
        bot = [s for s in out if s.who == "assistant"][0]
        bot.end = user2.start + rng.uniform(3.0, 5.0)
    return out


def duration_stats(segs, ref_user_end):
    bot = [s for s in segs if s.who == "assistant"][0]
    return {"response_gap": round(bot.start - ref_user_end, 2)}


if __name__ == "__main__":
    rng = random.Random(42)
    turns = [("今天天气怎么样", 1.6, "晴，二十五度。", 1.4)]
    pos = build_turn_taking(turns, gap=0.8, rng=rng)
    neg = timing_only_negative(pos, "turn", rng)
    assert abs(duration_stats(pos, 1.6)["response_gap"] - 0.8) < 1e-9
    assert duration_stats(neg, 1.6)["response_gap"] >= 2.0
    assert [s.text for s in pos] == [s.text for s in neg]  # 文本内容完全一致

    ipos = build_interruption("讲个故事", 1.2, "从前有座山……", 6.0, 2.0, "等一下", 0.8, 1.2)
    ineg = timing_only_negative(ipos, "interrupt", rng)
    user2 = [s for s in ipos if s.who == "user"][-1]
    stop_pos = [s for s in ipos if s.who == "assistant"][0].end
    stop_neg = [s for s in ineg if s.who == "assistant"][0].end
    assert 0.8 <= stop_pos - user2.start <= 2.0 + 1e-9
    assert stop_neg - user2.start >= 3.0

    usr, bot = frame_labels(ipos)
    assert "EPAD" in bot and "SPEAK" in bot and "talk" in usr
    overlap = sum(1 for u, b in zip(usr, bot) if u == "talk" and b == "SPEAK")
    assert overlap > 0  # 打断场景里存在真实的重叠帧
    print("OK  overlap_frames=", overlap, " 重叠秒数≈", round(overlap * FRAME, 2))
