"""Verify src/data/chapters/code/duplex_synth_demo.py and parity with src/lib/duplexSynth.ts."""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEMO = ROOT / "src" / "data" / "chapters" / "code" / "duplex_synth_demo.py"
TS_LIB = ROOT / "src" / "lib" / "duplexSynth.ts"


def verify_python_demo() -> str:
    res = subprocess.run(
        [sys.executable, "-B", str(DEMO)],
        capture_output=True,
        text=True,
        check=False,
    )
    if res.returncode != 0:
        raise SystemExit(
            f"Python demo failed (rc={res.returncode}):\n{res.stdout}\n{res.stderr}"
        )
    out = res.stdout.strip()
    if not out.startswith("OK"):
        raise SystemExit(f"Unexpected python demo output: {out!r}")
    return out


def verify_ts_parity() -> str:
    node = shutil.which("node")
    if not node:
        return "SKIP (node not found)"
    ts_url = TS_LIB.as_uri()
    script = f"""
import {{
  FRAME,
  buildTurnTaking,
  buildInterruption,
  frameLabels,
  timingOnlyNegative,
  durationStats,
  countFrameStats,
  createSeededRng,
}} from {ts_url!r};

const rng = createSeededRng(42);
const turns = [['今天天气怎么样', 1.6, '晴，二十五度。', 1.4]];
const pos = buildTurnTaking(turns, 0.8, [0.5, 3.0], rng);
const neg = timingOnlyNegative(pos, 'turn', rng);
if (Math.abs(durationStats(pos, 1.6).response_gap - 0.8) > 1e-9) throw new Error('pos gap mismatch');
if (durationStats(neg, 1.6).response_gap < 2.0) throw new Error('neg gap too small');
if (pos.map((s) => s.text).join('|') !== neg.map((s) => s.text).join('|')) throw new Error('text mutated');

const ipos = buildInterruption('讲个故事', 1.2, '从前有座山……', 6.0, 2.0, '等一下', 0.8, 1.2);
const ineg = timingOnlyNegative(ipos, 'interrupt', rng);
const user2 = ipos.filter((s) => s.who === 'user').at(-1);
const stopPos = ipos.find((s) => s.who === 'assistant').end;
const stopNeg = ineg.find((s) => s.who === 'assistant').end;
if (!(0.8 <= stopPos - user2.start && stopPos - user2.start <= 2.0 + 1e-9)) throw new Error('stop_pos out of range');
if (!(stopNeg - user2.start >= 3.0)) throw new Error('stop_neg too small');

const {{ usr, bot }} = frameLabels(ipos);
if (!bot.includes('EPAD') || !bot.includes('SPEAK') || !usr.includes('talk')) throw new Error('missing frame labels');
const stats = countFrameStats(usr, bot);
if (stats.overlapFrames !== 10 || Math.abs(stats.overlapSec - 0.8) > 1e-9) {{
  throw new Error('overlap mismatch: ' + JSON.stringify(stats));
}}
console.log('TS_OK overlap_frames=' + stats.overlapFrames + ' overlap_sec=' + stats.overlapSec);
"""
    res = subprocess.run(
        [node, "--input-type=module", "-e", script],
        capture_output=True,
        text=True,
        check=False,
    )
    if res.returncode != 0:
        raise SystemExit(
            f"TS parity check failed (rc={res.returncode}):\n{res.stdout}\n{res.stderr}"
        )
    out = res.stdout.strip()
    if not out.startswith("TS_OK"):
        raise SystemExit(f"Unexpected TS parity output: {out!r}")
    return out


def main() -> None:
    py_out = verify_python_demo()
    ts_out = verify_ts_parity()
    print(f"{py_out} | {ts_out}")


if __name__ == "__main__":
    main()
