#!/usr/bin/env python3
"""Check the built voice lines against the script with a speech recogniser.

Transcribes each cue's audio with faster-whisper, lines the heard words up with
the script, and reports words the voice skipped, changed or added, and how far
each word's time in the manifest (when the game inks it) is from when it was
heard. It changes nothing. A recogniser mishears too, so read a flagged cue's
differences, and listen, before asking for a new take.

Setup, once:  pip install faster-whisper   (it downloads its model the first time)

    python tools/voice/check.py                  # every cue ElevenLabs says
    python tools/voice/check.py 'p1.*' cover.2   # just these
    python tools/voice/check.py --all            # every cue
"""

from __future__ import annotations

import argparse
import difflib
import fnmatch
import json
import re
import statistics
import subprocess
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "game" / "assets" / "voice"

SAME = {"mom": "mum", "ok": "okay", "color": "colour", "gray": "grey", "too": "to", "two": "to"}


def norm(text: str) -> list[str]:
    """Words to compare: lower case, no punctuation, drawn-out letters cut short."""
    t = text.lower().replace("’", "'").replace("‘", "'").replace("-", " ").replace("—", " ")
    out = []
    for w in re.sub(r"[^a-z0-9' ]+", " ", t).split():
        w = re.sub(r"(.)\1{2,}", r"\1", w.strip("'"))
        if w:
            out.append(SAME.get(w, w))
    return out


def load(path: Path) -> np.ndarray:
    """The audio as the recogniser wants it: mono, 16 kHz, float32 (decoded by ffmpeg)."""
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cues", nargs="*", help="cue ids or patterns, e.g. 'p1.*'")
    ap.add_argument("--all", action="store_true", help="check every cue")
    ap.add_argument("--model", default="small.en", help="faster-whisper model (default small.en)")
    ap.add_argument("--late", type=float, default=0.25, help="flag a cue whose typical word is inked this many seconds off")
    args = ap.parse_args()

    cues = json.loads((OUT / "manifest.json").read_text())["cues"]
    if args.cues:
        ids = [i for i in cues if any(fnmatch.fnmatch(i, p) for p in args.cues)]
    else:
        ids = [i for i, c in cues.items() if args.all or c.get("engine") == "elevenlabs"]
    if not ids:
        raise SystemExit("no cues to check")

    from faster_whisper import WhisperModel  # imported here so --help works without it

    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    flagged = 0
    for cid in ids:
        cue = cues[cid]
        script = [(w, start, end) for line in cue["lines"] for word, _style, start, end in line["words"] for w in norm(word)]
        segments, _ = model.transcribe(load(OUT / cue["file"]), language="en", beam_size=5,
                                       word_timestamps=True, condition_on_previous_text=False)
        heard = [(w, word.start, word.end) for seg in segments for word in seg.words for w in norm(word.word)]
        match = difflib.SequenceMatcher(a=[s[0] for s in script], b=[h[0] for h in heard], autojunk=False)
        diffs, offsets = [], []
        for op, a0, a1, b0, b1 in match.get_opcodes():
            if op == "equal":
                # Whisper often stretches a word back over the pause before it, so take the closer end.
                offsets += [min(abs(s[1] - h[1]), abs(s[2] - h[2])) for s, h in zip(script[a0:a1], heard[b0:b1])]
            elif "".join(s[0] for s in script[a0:a1]) == "".join(h[0] for h in heard[b0:b1]):
                # The same words, spaced differently ("peekaboo" heard as "peek a boo").
                offsets.append(min(abs(script[a0][1] - heard[b0][1]), abs(script[a1 - 1][2] - heard[b1 - 1][2])))
            else:
                said = " ".join(s[0] for s in script[a0:a1]) or "(nothing)"
                got = " ".join(h[0] for h in heard[b0:b1]) or "(nothing)"
                diffs.append(f"script '{said}', heard '{got}'")
        typical = statistics.median(offsets) if offsets else float("inf")
        timing = f"inked within {typical:.2f} s (worst {max(offsets):.2f} s)" if offsets else "no words matched"
        bad = bool(diffs) or typical > args.late
        flagged += bad
        print(f"{'!!' if bad else 'ok'}  {cid:20s} {len(script):3d} words, {timing}")
        for d in diffs:
            print(f"      {d}")
    print(f"\n{len(ids)} cue(s) checked, {flagged} to look at")


if __name__ == "__main__":
    main()
