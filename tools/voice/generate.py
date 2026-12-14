#!/usr/bin/env python3
"""Generate the game's voice lines.

Reads story/voice-script.md (what is said and by whom) and tools/voice/cast.json
(which voice says it), then writes, for every cue:

    game/assets/voice/<cue>.mp3
    game/assets/voice/manifest.json   (text, line and word timings for all cues)

The game reads the manifest to reveal each line word by word in sync with the
audio. Only cues whose text or voice settings changed are regenerated.

The voices are Piper's (free, local, https://github.com/OHF-Voice/piper1-gpl).
To move to better voices later, add a backend class with the same
synthesize() signature as PiperBackend; the script, manifest and game stay
the same.

Usage:
    python tools/voice/generate.py                  # build everything that changed
    python tools/voice/generate.py --only 'p1.*'    # just these cues
    python tools/voice/generate.py --force          # rebuild everything
    python tools/voice/generate.py --list           # print the cues
    python tools/voice/generate.py --audition en_GB-cori-high en_US-ryan-high
"""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import random
import re
import subprocess
import sys
import tempfile
import wave
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SCRIPT = ROOT / "story" / "voice-script.md"
CAST = HERE / "cast.json"
MODELS = HERE / "models"
OUT = ROOT / "game" / "assets" / "voice"

VERSION = 4  # bump to force a rebuild when the pipeline changes

# Pauses, in seconds, scaled per cue with "gap".
GAPS = {
    "word": 0.0,        # never inserted; here for completeness
    "line": 0.22,       # a line break inside a sentence
    "sentence": 0.42,   # a line break that ends a sentence
    "stanza": 0.85,     # a blank line in the script
    "chunk": 0.10,      # between sentences Piper made inside one line
    "tail": 0.20,       # silence at the end of every cue
}

SENTENCE_END = re.compile(r"[.!?…][\"'”’*)\]]*$")


# ----------------------------------------------------------------- the script

@dataclass
class Item:
    kind: str            # "line" | "pause" | "stanza"
    text: str = ""
    seconds: float = 0.0


@dataclass
class Cue:
    id: str
    speaker: str
    opts: dict = field(default_factory=dict)
    items: list = field(default_factory=list)

    def lines(self):
        return [it for it in self.items if it.kind == "line"]


def parse_script(path: Path) -> list[Cue]:
    """Cues look like this (everything else in the file is ignored):

        ### p1.intro · narrator · speed 0.95
        - You don't have words yet.
        - Well. You have one.

        - *More.*
        - (pause 1.5)

    A blank line between lines is a stanza break. *x* is italic, **x** bold.
    """
    cues: list[Cue] = []
    cue: Cue | None = None
    blank = False
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        head = re.match(r"^###\s+([a-z0-9]+(?:\.[a-z0-9]+)*)(?:\s+(·.*))?$", line)
        if head:
            parts = [p.strip() for p in (head.group(2) or "").split("·") if p.strip()]
            if not parts:
                raise SystemExit(f"cue {head.group(1)} names no speaker")
            opts = {}
            for p in parts[1:]:
                k, _, v = p.partition(" ")
                opts[k] = float(v) if re.fullmatch(r"-?[\d.]+", v.strip()) else v.strip()
            cue = Cue(head.group(1), parts[0], opts)
            cues.append(cue)
            blank = False
            continue
        if line.startswith("#"):
            cue = None
            continue
        if cue is None:
            continue
        if not line.strip():
            blank = True
            continue
        m = re.match(r"^-\s+(.*)$", line)
        if not m:
            continue  # prose, notes, anything else
        text = m.group(1).strip()
        if blank and cue.items:
            cue.items.append(Item("stanza"))
        blank = False
        pm = re.fullmatch(r"\(pause\s+([\d.]+)\)", text)
        if pm:
            cue.items.append(Item("pause", seconds=float(pm.group(1))))
        else:
            cue.items.append(Item("line", text=text))
    ids = [c.id for c in cues]
    dupes = {i for i in ids if ids.count(i) > 1}
    if dupes:
        raise SystemExit(f"duplicate cue ids: {sorted(dupes)}")
    return cues


def display_tokens(line: str) -> list[list[str]]:
    """Split a script line into [word, style] tokens. Style is '', 'i', 'b' or 'bi'.

    Punctuation standing on its own (a dash) joins the word before it."""
    tokens: list[list[str]] = []
    italic = bold = False
    cur, style = "", ""
    i = 0
    while i < len(line):
        if line.startswith("**", i):
            bold = not bold
            i += 2
            continue
        ch = line[i]
        if ch == "*":
            italic = not italic
            i += 1
            continue
        if ch.isspace():
            if cur:
                tokens.append([cur, style])
                cur = ""
            i += 1
            continue
        if not cur:
            style = ("b" if bold else "") + ("i" if italic else "")
        cur += ch
        i += 1
    if cur:
        tokens.append([cur, style])
    merged: list[list[str]] = []
    for w, s in tokens:
        if merged and not any(c.isalnum() for c in w):
            merged[-1][0] += " " + w
        else:
            merged.append([w, s])
    if len(merged) > 1 and not any(c.isalnum() for c in merged[0][0]):
        first = merged.pop(0)
        merged[0][0] = first[0] + " " + merged[0][0]
    return merged


def tts_text(line: str) -> str:
    """What the voice is given: no markup, and shouted words in lower case so
    they are read as words, not spelled out."""
    t = line.replace("**", "").replace("*", "")
    t = re.sub(r"\b([A-Z][A-Z']+)\b", lambda m: m.group(1).lower(), t)
    return t


def ends_sentence(line: str) -> bool:
    return bool(SENTENCE_END.search(line.replace("**", "").replace("*", "").strip()))


# ---------------------------------------------------------------- the voices

class PiperBackend:
    """Piper voices, with phoneme alignments for word timings."""

    name = "piper"

    def __init__(self, models_dir: Path):
        self.models_dir = models_dir
        self.voices = {}

    def _voice(self, model: str):
        if model not in self.voices:
            from piper_tts import PiperVoice  # imported here so --list works without it

            path = self.models_dir / f"{model}.onnx"
            if not path.exists():
                print(f"  downloading voice {model} ...", flush=True)
                subprocess.run(
                    [sys.executable, "-m", "piper_tts.download_voices",
                     "--download-dir", str(self.models_dir), model],
                    check=True,
                )
            self.voices[model] = PiperVoice.load(path, include_alignments=True)
        return self.voices[model]

    def sample_rate(self, settings: dict) -> int:
        return self._voice(settings["model"]).config.sample_rate

    def phoneme_count(self, text: str, settings: dict) -> int:
        """How many phonemes the voice expects for a word said on its own."""
        voice = self._voice(settings["model"])
        return sum(pcount("".join(s)) for s in voice.phonemize(text))

    def synthesize(self, text: str, settings: dict, speaker=None):
        """Return (audio float32 array, sample rate, words) for one stretch of
        text, where words is a list of [start_sample, end_sample]."""
        from piper_tts import SynthesisConfig

        voice = self._voice(settings["model"])
        sid = None
        if speaker is not None:
            sid = voice.config.speaker_id_map.get(speaker, speaker) if isinstance(speaker, str) else speaker
        cfg = SynthesisConfig(
            speaker_id=sid,
            length_scale=settings.get("length_scale"),
            noise_scale=settings.get("noise_scale"),
            noise_w_scale=settings.get("noise_w"),
            normalize_audio=True,
        )
        sr = voice.config.sample_rate
        parts, words, pos = [], [], 0
        for n, chunk in enumerate(voice.synthesize(text, syn_config=cfg, include_alignments=True)):
            if n > 0:
                gap = np.zeros(int(sr * GAPS["chunk"]), dtype=np.float32)
                parts.append(gap)
                pos += len(gap)
            audio = chunk.audio_float_array.astype(np.float32)
            words.extend(_words_from_alignment(chunk.phoneme_alignments, pos, len(audio)))
            parts.append(audio)
            pos += len(audio)
        audio = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)
        return audio, sr, words


IGNORE = set(" ˈˌ.,;:!?—–-…'\"()“”‘’^$_")


def pcount(phonemes: str) -> int:
    return sum(1 for ch in phonemes if ch not in IGNORE)


def align_tokens(token_counts, pwords):
    """Match the words on screen to the words the voice spoke.

    The phonemizer sometimes runs short words together ("for the" becomes one
    word) and sometimes splits one, so this is a small dynamic-programming
    alignment on phoneme counts rather than a 1:1 zip. Returns [start, end]
    in samples per token, or None."""
    n, m = len(token_counts), len(pwords)
    pw_counts = [pcount(w[2]) for w in pwords]
    inf = float("inf")
    cost = [[inf] * (m + 1) for _ in range(n + 1)]
    back = [[None] * (m + 1) for _ in range(n + 1)]
    cost[0][0] = 0.0
    moves = [(1, 1, 0.0), (2, 1, 0.8), (3, 1, 1.6), (1, 2, 0.8), (1, 3, 1.6)]
    for i in range(n + 1):
        for j in range(m + 1):
            if cost[i][j] == inf:
                continue
            for a, b, pen in moves:
                if i + a > n or j + b > m:
                    continue
                c = cost[i][j] + abs(sum(token_counts[i:i + a]) - sum(pw_counts[j:j + b])) + pen
                if c < cost[i + a][j + b]:
                    cost[i + a][j + b] = c
                    back[i + a][j + b] = (i, j, a, b)
    if cost[n][m] == inf:
        return None
    spans = [None] * n
    i, j = n, m
    while i > 0 or j > 0:
        pi, pj, a, b = back[i][j]
        s0, s1 = pwords[pj][0], pwords[pj + b - 1][1]
        if a == 1:
            spans[pi] = [s0, s1]
        else:
            weights = [max(1, token_counts[k]) for k in range(pi, pi + a)]
            pos = float(s0)
            for k, w in zip(range(pi, pi + a), weights):
                step = (s1 - s0) * w / sum(weights)
                spans[k] = [int(pos), int(pos + step)]
                pos += step
        i, j = pi, pj
    return spans


def _words_from_alignment(alignments, offset: int, length: int):
    """Group phoneme alignments into words: [start, end] in samples."""
    if not alignments:
        return [[offset, offset + length, "?"]]
    words, cur, pos = [], None, offset
    for a in alignments:
        p, n = a.phoneme, a.num_samples
        if p == " ":
            if cur:
                words.append(cur)
                cur = None
        elif p not in ("^", "$", "_"):
            if cur is None:
                cur = [pos, pos + n, p]
            else:
                cur[1] = pos + n
                cur[2] += p
        pos += n
    if cur:
        words.append(cur)
    out = []
    for w in words:
        if out and not any(ch.isalpha() for ch in w[2]):
            out[-1][1] = w[1]  # a pause on its own belongs to the word before
        else:
            out.append(w)
    return out


# ------------------------------------------------------------- one cue

def trim_bounds(audio: np.ndarray, sr: int, pad: float = 0.03):
    """First and last sample worth keeping (drops leading/trailing silence)."""
    if len(audio) == 0:
        return 0, 0
    frame = max(1, int(sr * 0.01))
    n = len(audio) // frame
    if n == 0:
        return 0, len(audio)
    rms = np.sqrt(np.mean(audio[: n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    loud = np.where(rms > max(rms.max() * 0.03, 1e-4))[0]
    if len(loud) == 0:
        return 0, len(audio)
    a = max(0, loud[0] * frame - int(sr * pad))
    b = min(len(audio), (loud[-1] + 1) * frame + int(sr * pad))
    return a, b


def fade(audio: np.ndarray, sr: int, ms: float = 6.0) -> np.ndarray:
    n = min(len(audio) // 2, int(sr * ms / 1000))
    if n > 0:
        ramp = np.linspace(0.0, 1.0, n, dtype=np.float32)
        audio = audio.copy()
        audio[:n] *= ramp
        audio[-n:] *= ramp[::-1]
    return audio


def proportional(tokens, start: int, end: int):
    """Spread words over [start, end] by length, when alignment can't be matched."""
    weights = [max(1, sum(c.isalnum() for c in t[0])) + 1 for t in tokens]
    total = sum(weights)
    out, pos = [], start
    for w in weights:
        step = (end - start) * w / total
        out.append([int(pos), int(pos + step)])
        pos += step
    return out


def render_lines(backend, settings, speaker, lines):
    """Synthesize a run of lines that belong to one sentence (or a few short
    ones) in one go, so the voice keeps its phrasing, then cut it into lines.

    Returns a list of (audio, sr, [[word, style, start, end], ...]) per line,
    times in samples relative to that line's audio."""
    tokens = [display_tokens(l) for l in lines]
    flat = [t for ts in tokens for t in ts]
    text = " ".join(tts_text(l) for l in lines)
    audio, sr, words = backend.synthesize(text, settings, speaker)
    counts = [backend.phoneme_count(tts_text(t[0]), settings) for t in flat]
    spans = align_tokens(counts, words) if words and words[0][2] != "?" else None
    if spans is None:
        if len(lines) > 1:
            # Fall back to one line at a time.
            out = []
            for l in lines:
                out.extend(render_lines(backend, settings, speaker, [l]))
            return out
        a, b = trim_bounds(audio, sr)
        spans = proportional(flat, a, b)
        print(f"    note: timing estimated for: {lines[0]!r} ({len(words)} vs {len(flat)} words)")

    # Cut between lines, halfway through the gap between their words.
    out, k, cut_prev = [], 0, 0
    for li, ts in enumerate(tokens):
        first, last = k, k + len(ts) - 1
        k += len(ts)
        if li + 1 < len(tokens):
            cut_next = (spans[last][1] + spans[last + 1][0]) // 2
            cut_next = max(cut_next, spans[last][0] + 1)
        else:
            cut_next = len(audio)
        piece = audio[cut_prev:cut_next]
        a, b = trim_bounds(piece, sr)
        piece = fade(piece[a:b], sr)
        base = cut_prev + a
        wl = []
        for t, s in zip(ts, spans[first:last + 1]):
            s0 = min(max(0, s[0] - base), len(piece))
            s1 = min(max(s0, s[1] - base), len(piece))
            wl.append([t[0], t[1], s0, s1])
        out.append((piece, sr, wl))
        cut_prev = cut_next
    return out


def render_cue(backend, cue: Cue, settings: dict, speaker=None):
    """Audio (float32) and line timings for a whole cue, one speaker."""
    speed = float(cue.opts.get("speed", 1.0))
    s = dict(settings)
    s["length_scale"] = float(settings.get("length_scale", 1.0)) * speed
    gapx = float(cue.opts.get("gap", 1.0))
    sr = backend.sample_rate(s)

    # Group lines into runs that end at a sentence end, a pause or a stanza break.
    runs, run = [], []
    for it in cue.items:
        if it.kind == "line":
            run.append(it.text)
            if ends_sentence(it.text):
                runs.append(("lines", run))
                run = []
        else:
            if run:
                runs.append(("lines", run))
                run = []
            runs.append((it.kind, it))
    if run:
        runs.append(("lines", run))

    parts, lines_out, t, stanza = [], [], 0, 0
    pending_gap = 0.0
    for ri, (kind, payload) in enumerate(runs):
        if kind == "pause":
            pending_gap = max(pending_gap, payload.seconds)
            continue
        if kind == "stanza":
            pending_gap = max(pending_gap, GAPS["stanza"] * gapx)
            stanza += 1
            continue
        rendered = render_lines(backend, s, speaker, payload)
        for li, (piece, _sr, words) in enumerate(rendered):
            if t > 0 or pending_gap:
                gap = pending_gap if pending_gap else GAPS["line"] * gapx
                if li == 0 and not pending_gap:
                    gap = GAPS["sentence"] * gapx
                n = int(sr * gap)
                parts.append(np.zeros(n, dtype=np.float32))
                t += n
            pending_gap = 0.0
            lines_out.append({
                "text": payload[li] if li < len(payload) else "",
                "stanza": stanza,
                "start": round(t / sr, 3),
                "end": round((t + len(piece)) / sr, 3),
                "words": [[w, st, round((t + a) / sr, 3), round((t + b) / sr, 3)] for w, st, a, b in words],
            })
            parts.append(piece)
            t += len(piece)
    parts.append(np.zeros(int(sr * GAPS["tail"]), dtype=np.float32))
    audio = np.concatenate(parts) if parts else np.zeros(1, dtype=np.float32)
    return audio, sr, lines_out


def mix(tracks, sr):
    """Lay several voices over each other (a crowd shouting)."""
    rng = random.Random(7)
    length = max(len(a) for a in tracks) + int(sr * 0.1)
    out = np.zeros(length, dtype=np.float32)
    for i, a in enumerate(tracks):
        d = 0 if i == 0 else int(sr * rng.uniform(0.02, 0.08))
        g = 1.0 if i == 0 else 0.8
        out[d:d + len(a)] += a * g
    return out


def encode(audio: np.ndarray, sr: int, path: Path, settings: dict):
    peak = float(np.max(np.abs(audio))) or 1.0
    audio = audio / peak * 0.89 * float(settings.get("volume", 1.0))
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
    filters = []
    pitch = float(settings.get("pitch", 0))
    if pitch:
        f = 2 ** (pitch / 12)
        filters += [f"asetrate={int(sr * f)}", f"aresample={sr}", f"atempo={1 / f:.5f}"]
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "in.wav"
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(sr)
            w.writeframes(pcm.tobytes())
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav)]
        if filters:
            cmd += ["-af", ",".join(filters)]
        cmd += ["-ac", "1", "-ar", str(sr), "-codec:a", "libmp3lame", "-b:a", "48k", str(path)]
        subprocess.run(cmd, check=True)


def cue_hash(cue: Cue, settings: dict) -> str:
    blob = json.dumps({
        "v": VERSION,
        "speaker": cue.speaker,
        "settings": settings,
        "opts": cue.opts,
        "items": [(i.kind, i.text, i.seconds) for i in cue.items],
        "gaps": GAPS,
    }, sort_keys=True)
    return hashlib.sha1(blob.encode()).hexdigest()[:16]


# ------------------------------------------------------------------- main

def build(args):
    cues = parse_script(SCRIPT)
    cast = json.loads(CAST.read_text())
    if args.narrator:
        cast["narrator"] = dict(cast["narrator"], model=args.narrator)
    if args.list:
        for c in cues:
            n = len(c.lines())
            print(f"{c.id:28s} {c.speaker:14s} {n:3d} line{'s' if n != 1 else ''}  {c.lines()[0].text if n else ''}")
        print(f"\n{len(cues)} cues, {sum(len(c.lines()) for c in cues)} lines")
        return

    missing = sorted({c.speaker for c in cues} - set(cast))
    if missing:
        raise SystemExit(f"cast.json has no voice for: {', '.join(missing)}")

    OUT.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT / "manifest.json"
    old = json.loads(manifest_path.read_text())["cues"] if manifest_path.exists() else {}
    backend = PiperBackend(MODELS)
    result = {}
    built = 0
    for cue in cues:
        settings = cast[cue.speaker]
        h = cue_hash(cue, settings)
        selected = (not args.only) or any(fnmatch.fnmatch(cue.id, p) for p in args.only)
        prev = old.get(cue.id)
        if prev and prev.get("hash") == h and (OUT / prev["file"]).exists() and not (args.force and selected):
            result[cue.id] = prev
            continue
        if not selected:
            if prev:
                result[cue.id] = prev
            continue
        print(f"  {cue.id}  ({cue.speaker})", flush=True)
        speakers = settings.get("speaker")
        if isinstance(speakers, list):
            tracks = [render_cue(backend, cue, settings, sp) for sp in speakers]
            sr = tracks[0][1]
            audio = mix([tr[0] for tr in tracks], sr)
            lines = tracks[0][2]
        else:
            audio, sr, lines = render_cue(backend, cue, settings, speakers)
        fname = f"{cue.id}.mp3"
        encode(audio, sr, OUT / fname, settings)
        result[cue.id] = {
            "speaker": cue.speaker,
            "file": fname,
            "duration": round(len(audio) / sr, 3),
            "hash": h,
            "lines": lines,
        }
        built += 1

    # Remove audio for cues that no longer exist.
    keep = {v["file"] for v in result.values()}
    for f in OUT.glob("*.mp3"):
        if f.name not in keep:
            f.unlink()

    order = {c.id: i for i, c in enumerate(cues)}
    manifest = {
        "about": "Generated by tools/voice/generate.py from story/voice-script.md. Do not edit.",
        "backend": backend.name,
        "cast": {k: {kk: vv for kk, vv in v.items() if kk in ("model", "speaker")} for k, v in cast.items()},
        "cues": {k: result[k] for k in sorted(result, key=lambda k: order.get(k, 1e9))},
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")))
    total = sum(v["duration"] for v in result.values())
    print(f"built {built} cue(s); {len(result)} in the manifest, {total / 60:.1f} minutes of audio")


def audition(args):
    """The same lines in several voices, to choose a narrator."""
    cues = {c.id: c for c in parse_script(SCRIPT)}
    cue = cues.get("audition") or Cue("audition", "narrator", items=[
        Item("line", text="Everybody tells you about three little words."),
        Item("line", text="Nobody tells you about these three."),
    ])
    backend = PiperBackend(MODELS)
    out = OUT / "auditions"
    out.mkdir(parents=True, exist_ok=True)
    index = []
    cast = json.loads(CAST.read_text())
    for spec in args.audition:
        model, _, speaker = spec.partition(":")
        settings = {"model": model, "length_scale": cast["narrator"].get("length_scale", 1.0)}
        print(f"  {spec}", flush=True)
        audio, sr, lines = render_cue(backend, cue, settings, speaker or None)
        name = spec.replace(":", "_") + ".mp3"
        encode(audio, sr, out / name, settings)
        index.append({"voice": spec, "file": name, "duration": round(len(audio) / sr, 2)})
    (out / "index.json").write_text(json.dumps(index, indent=1))
    print(f"wrote {len(index)} audition(s) to {out}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", nargs="*", help="cue ids or patterns to (re)build, e.g. 'p1.*'")
    ap.add_argument("--force", action="store_true", help="rebuild even if nothing changed")
    ap.add_argument("--list", action="store_true", help="list the cues and exit")
    ap.add_argument("--narrator", help="use this Piper voice for the narrator, e.g. en_US-ryan-high")
    ap.add_argument("--audition", nargs="+", metavar="VOICE[:SPEAKER]", help="render the audition cue in each voice")
    args = ap.parse_args()
    if args.audition:
        audition(args)
    else:
        build(args)


if __name__ == "__main__":
    main()
