#!/usr/bin/env python3
"""When is each word said?

The times that come with a recording are good inside a phrase and wrong around a pause, a
laugh or a breath: a word is said to begin when the silence before it does. In this game the
words float up as they are spoken, so here the sound itself decides. A small speech model
(wav2vec2) gives the chance of every letter in every fiftieth of a second, the one best way to
lay the letters of the line along the sound is found, and every word then begins where its
sound does.

    python tools/voice/words.py            # look, and say what would change
    python tools/voice/words.py --write    # and write it into the manifest

Wants numpy, onnxruntime, ffmpeg and WORDS_MODEL, a folder with model_quantized.onnx and
vocab.json of https://huggingface.co/Xenova/wav2vec2-base-960h
"""
import argparse, fnmatch, json, os, re, subprocess
from pathlib import Path
import numpy as np

SR, HOP = 16000, 320


def sound(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)


def letters(w):
    w = re.sub(r"[^A-Z']", "", w.upper().replace("’", "'").replace("‘", "'")).strip("'"); return re.sub(r"(.)\1{2,}", r"\1\1", w)


def lay(P, toks):
    """The best path of these letters through the chances P: for every letter its first and last frame."""
    S = [0]; [S.extend([t, 0]) for t in toks]; S = np.array(S); n, T = len(S), len(P); bad = -1e9; V = np.full(n, bad); V[0] = P[0, 0]; V[1] = P[0, S[1]]; B = np.zeros((T, n), np.int8)
    skip = np.zeros(n, bool); skip[2:] = (S[2:] != 0) & (S[2:] != S[:-2])
    for t in range(1, T):
        a = V; b = np.r_[bad, V[:-1]]; c = np.where(skip, np.r_[bad, bad, V[:-2]], bad); M = np.stack([a, b, c]); k = M.argmax(0); B[t] = k; V = M[k, np.arange(n)] + P[t, S]
    s = n - 1 if V[n - 1] >= V[n - 2] else n - 2; first, last = {}, {}; score = V[s]
    for t in range(T - 1, -1, -1):
        if s % 2: first[s // 2] = t; last.setdefault(s // 2, t)
        s -= int(B[t, s])
    return first, last, score / T


def when(x, words, run, vocab):
    L = [letters(w) for w in words]; toks, own = [], []
    for i, w in enumerate(L):
        if not w: continue
        if toks: toks.append(vocab["|"]); own.append(-1)
        for ch in w: toks.append(vocab[ch]); own.append(i)
    y = (x - x.mean()) / (x.std() + 1e-7); y = np.pad(y, (SR // 5, SR // 5)); P = run(y); first, last, score = lay(P, toks); at = lambda f: (f * HOP + 200) / SR - 0.2
    h = 160; e = np.array([np.sqrt((x[max(0, j - 160):j + 160] ** 2).mean()) for j in range(0, len(x) + h, h)]); on = e > np.percentile(e[e > e.max() * 0.02], 90) * 0.085; res = [None] * len(words); n = len(on)
    for i in range(len(words)):
        K = [k for k, o in enumerate(own) if o == i]
        if K: res[i] = [at(first[K[0]]), at(last[K[-1]]) + 0.03]
    J = [i for i in range(len(words)) if res[i]]
    for q, i in enumerate(J):                       # the first letter is heard a moment after its sound begins
        a = res[i][0]; lo = res[J[q - 1]][1] - 0.02 if q else 0.0; j = min(n - 1, max(0, int(round(a * 100))))
        z = j
        while z > 0 and on[z - 1]: z -= 1
        if on[j] and j - z < 60 and (not q or z / 100 > lo + 0.02): a = z / 100       # nothing else is in this breath: all of it is the word
        elif on[j]:
            m = j
            while m > 0 and on[m - 1] and (j - m) < 11 and (m - 1) / 100 >= lo: m -= 1
            fell = min(range(m, j + 1), key=lambda z: e[z]) if j > m else j; m = fell if e[fell] < 0.55 * e[j] and on[max(0, m - 1)] else m; a = m / 100 if (not on[max(0, m - 1)] or fell == m) else a - 0.03
        else:
            m = j
            while m < n - 1 and not on[m] and m - j < 25: m += 1
            a = m / 100 if on[m] else a
        res[i][0] = max(0.0, a, lo)
    for q, i in enumerate(J):                       # and a word lasts as long as it sounds
        b = res[i][1]; hi = res[J[q + 1]][0] if q + 1 < len(J) else len(x) / SR; j = min(n - 1, int(round(b * 100)))
        while j < n - 1 and on[j] and j / 100 < hi: j += 1
        res[i][1] = min(hi, max(j / 100, res[i][0] + 0.05))
    for i in range(len(words)):
        if res[i] is None: res[i] = [res[i - 1][1]] * 2 if i else [0.0, 0.0]
    return res, score


MODEL = os.environ.get("WORDS_MODEL"); _ear = {}


def ear():
    if not _ear:
        import onnxruntime as ort
        d = Path(MODEL); o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get("THREADS", 2)); s = ort.InferenceSession(str(d / "model_quantized.onnx"), o, providers=["CPUExecutionProvider"]); name = s.get_inputs()[0].name

        def run(y): z = s.run(None, {name: y[None].astype(np.float32)})[0][0]; z = z - z.max(1, keepdims=True); return z - np.log(np.exp(z).sum(1, keepdims=True))
        _ear.update(run=run, vocab=json.loads((d / "vocab.json").read_text()))
    return _ear


def listen(x, words):
    """[[start, end] of every word] and how well they fit. x: the sound, 16000 samples a second."""
    e = ear(); return when(x, words, e["run"], e["vocab"])


def main():
    here = Path(__file__).resolve(); root = Path(os.environ.get("BOOK", here.parents[2] if len(here.parents) > 2 else ".")); ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("cues", nargs="*"); ap.add_argument("--write", action="store_true"); ap.add_argument("--out"); ap.add_argument("--all", action="store_true"); a = ap.parse_args()
    if not MODEL: raise SystemExit("WORDS_MODEL is not set: see the top of this file")
    V = root / "game/assets/voice"; mf = V / "manifest.json"; man = json.loads(mf.read_text()); moved = []
    for i, c in man["cues"].items():
        if a.cues and not any(fnmatch.fnmatch(i, p) for p in a.cues): continue
        W = [w for l in c["lines"] for w in l["words"]]
        if not any(letters(w[0]) for w in W): continue
        R, sc = listen(sound(V / c["file"]), [w[0] for w in W]); D = [r[0] - w[2] for r, w in zip(R, W)]; moved += D; big = [f"{w[0]} {w[2]:.2f}>{r[0]:.2f}" for r, w, q in zip(R, W, D) if abs(q) > 0.25]
        if big or a.all or sc < -1.2: print(f"{i:18s} {sc:6.2f} ", " | ".join(big[:9]), flush=True)
        for w, r in zip(W, R): w[2], w[3] = round(r[0], 3), round(r[1], 3)
        for l in c["lines"]: l["start"], l["end"] = l["words"][0][2], l["words"][-1][3]
    m = np.abs(moved); print(f"{len(m)} words: half of them moved less than {np.median(m):.2f} s; more than 0.15 s: {(m > 0.15).sum()}, more than 0.4 s: {(m > 0.4).sum()}, the most {m.max():.2f} s")
    if a.write or a.out: Path(a.out or mf).write_text(json.dumps(man, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__": main()
