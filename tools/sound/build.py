"""The sound of paper, of the book, and of the room it lies in.

Every recording is CC0, from Freesound by way of FSD50K, and is named here by its number and the
seconds that are used. python build.py fetches what is missing ($CLIPS, default ./clips), cuts,
mixes and writes game/assets/sound/: one file with all the short sounds (sound.mp3), one for each
sound that goes round, and sound.json, which says where everything is. See CREDITS.md.
"""
import os, sys, json, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, sosfilt, butter, fftconvolve
from fractions import Fraction

HERE = os.path.dirname(os.path.abspath(__file__)); CLIPS = os.environ.get('CLIPS', os.path.join(HERE, 'clips')); OUT = os.path.join(HERE, '../../game/assets/sound/'); SR = 44100
URL = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/%s/%s.wav'; USED = set(); rng = np.random.default_rng(7)


def raw(i):
    p = f'{CLIPS}/{i}.wav'; USED.add(int(i)); os.makedirs(CLIPS, exist_ok=True)
    for s in ('dev', 'eval'):
        if not os.path.exists(p): subprocess.run(['curl', '-sfL', '-m', '120', '-o', p, URL % (s, i)])
    sr, x = wavfile.read(p); x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1); return x if x.ndim > 1 else x[:, None]


def speed(x, k):                     # as a tape would: faster is higher
    if abs(k - 1) < 1e-3: return x
    f = Fraction(1 / k).limit_denominator(200); return resample_poly(x, f.numerator, f.denominator, axis=0)


def flt(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, 'highpass', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(order, hi, 'lowpass', fs=SR, output='sos'), x, axis=0)
    return x


def fade(x, a=0.003, b=0.04):
    x = np.array(x, dtype=np.float64); n, m = max(1, int(a * SR)), max(1, int(b * SR)); w = np.ones(len(x)); w[:n] = np.sin(np.linspace(0, np.pi / 2, n)) ** 2; w[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x * (w[:, None] if x.ndim > 1 else w)


def kw(x):
    def sh(f0, g, q): k = np.tan(np.pi * f0 / SR); vh = 10 ** (g / 20); vb = vh ** 0.4997; a0 = 1 + k / q + k * k; return [(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0, 1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]
    k = np.tan(np.pi * 38.135 / SR); q = 0.5003; a0 = 1 + k / q + k * k; return sosfilt(np.array([sh(1681.97, 4.0, 0.70718), [1, -2, 1, 1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]]), x, axis=0)


def loud(x, w=0.12):                 # how loud its loudest moment is (LUFS)
    y = kw(np.concatenate([x, np.zeros((int(w * SR),) + x.shape[1:])])) ** 2; y = y.sum(1) if y.ndim > 1 else 2 * y; c = np.concatenate([[0], np.cumsum(y)]); n = int(w * SR); return -0.691 + 10 * np.log10(max(1e-12, ((c[n:] - c[:-n]) / n).max()))


def at(level, x, ceil=0.90):         # bring it to a loudness, without cutting off its peaks
    x = x * 10 ** ((level - loud(x)) / 20); p = np.abs(x).max(); return x * (ceil / p) if p > ceil else x


def cut(i, a=0, b=None, k=1, lo=None, hi=None, fi=0.003, fo=0.05, rev=False, g=0, wide=False):
    x = raw(i)[int(a * SR):int(b * SR) if b else None]; x = x if wide else x.mean(1); x = flt(x, lo or 35, hi); x = speed(x, k); x = x[::-1] if rev else x; return fade(x, fi, fo) * 10 ** (g / 20)


def mix(*parts):                     # (seconds, sound) ...
    n = max(int(t * SR) + len(x) for t, x in parts); y = np.zeros(n)
    for t, x in parts: o = int(t * SR); y[o:o + len(x)] += x
    return y


def ton(f0, f1, d, a=0.004, curve=5.0, drive=0):       # a low thump: a note that falls
    t = np.arange(int(d * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t * 18); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * curve / d); x = np.tanh(x * drive) / np.tanh(drive) if drive else x; return fade(x, a, d * 0.3)


def noise(d, lo, hi, shape): n = int(d * SR); return flt(rng.standard_normal(n), lo, hi) * np.interp(np.arange(n) / n, *zip(*shape))


def unit(x): return x / (np.abs(x).max() + 1e-9)


def hit(x, before=0.004):            # from where it really begins
    e = np.abs(x); i = int(np.argmax(e > e.max() * 0.22)); return fade(x[max(0, i - int(before * SR)):], 0.002, 0.03)


# ---- short sounds. name: (how loud its loudest moment is, [takes])
def shots():
    S = {}; thump = lambda g=-12: ton(105, 58, 0.16) * 10 ** (g / 20)
    # the book
    S['settle'] = (-23, [mix((0, unit(cut(319154, t - 0.12, t + 0.30, 0.72, lo=90, hi=9000, fo=0.22))), (0.13, unit(cut(336494, 0, 0.5, 1.15, fo=0.3)) * 0.42), (0.13, thump(-13))) for t in (2.1, 3.8, 5.5, 7.6, 9.5, 11.2)])
    S['shut'] = (-15, [mix((0, unit(noise(0.30, 200, 3200, [(0, 0), (0.75, 0.5), (0.98, 1), (1, 0)])) * 0.10), (0.27, unit(hit(cut(193854, 0, 0.45, 0.62, hi=5200, fo=0.3))) * 0.62), (0.271, unit(hit(cut(330296, 0, 0.4, 0.5, hi=4200, fo=0.2))) * 0.26), (0.27, unit(cut(336494, 0, 0.95, 0.80, fo=0.4)) * 0.80), (0.27, unit(cut(405705, 0, 0.9, 0.9, hi=2600, fo=0.4)) * 0.55), (0.272, unit(cut(215473, 0.0, 0.55, 0.85, hi=4200, fo=0.3)) * 0.40), (0.268, unit(cut(319154, 3.75, 4.3, 0.6, hi=8000, fo=0.3)) * 0.34), (0.27, ton(96, 46, 0.42, drive=1.6) * 0.62))])
    S['gust'] = (-18, [mix((0, unit(cut(180328, 0.4, 6.2, 1.15, lo=120, fi=1.1, fo=2.4)) * 0.75), (0.5, unit(cut(367328, 0.6, 4.6, 1, lo=150, fi=0.6, fo=1.6)) * 0.5), (0.35, unit(cut(382654, 0.4, 4.2, 0.86, fi=0.7, fo=1.6)) * 0.85))])
    S['fan'] = (-19, [mix((0, unit(cut(256508, 3.15, 3.85, 0.58, lo=80, fi=0.02, fo=0.4)) * 0.9), (0.02, unit(cut(202544, 0.35, 1.25, 0.8, fi=0.05, fo=0.5)) * 0.55), (0.0, unit(cut(402204, 0, 1.1, 0.75, fo=0.4)) * 0.38), (0.62, thump(-9)))])
    # many pages running past a thumb: the crackle of single ones, close together, and the air they push
    def crisp():
        out = []
        for c, k in ((319154, 1.25), (256508, 1.0), (211246, 1.2), (10425, 1.1)):
            x = cut(c, 0, None, k, lo=700); n = int(0.004 * SR); e = np.convolve(np.abs(x), np.ones(n) / n, 'same'); up = e / (np.convolve(np.abs(x), np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same') + 1e-4 + 0.02 * e.max())
            while len(out) < 60:
                q = int(np.argmax(up)); up[max(0, q - int(0.03 * SR)):q + int(0.06 * SR)] = 0
                if up.max() < 1.6: break
                g = x[max(0, q - int(0.004 * SR)):q + int(0.055 * SR)]
                if len(g) > 0.05 * SR and np.abs(g).max() > 0.12 * np.abs(x).max(): out.append(unit(fade(g, 0.002, 0.03)))
        return out
    bits = crisp()
    def riff(d, gap, body, seed):
        r = np.random.default_rng(seed); t, P = 0.03, []
        while t < d: u = t / d; P.append((t, bits[r.integers(len(bits))] * (0.72 + 0.28 * r.random()) * np.interp(u, [0, 0.12, 0.7, 1], [0.5, 1, 0.75, 0.28]))); t += gap * (0.6 + 0.8 * r.random()) * np.interp(u, [0, 0.15, 0.6, 1], [1.6, 0.8, 1, 2.6])
        return mix((0, unit(flt(mix(*P), 300, 6800, 1)) * 0.50), (0, unit(body) * 0.80))
    S['riffle'] = (-22, [riff(1.1, 0.021, cut(202544, 0.3, 1.35, 0.9, lo=80, fi=0.05, fo=0.4), 1), riff(1.9, 0.024, cut(202544, 2.2, 4.0, 0.92, lo=80, fi=0.05, fo=0.6), 2), riff(1.5, 0.022, cut(202544, 5.0, 6.4, 0.92, lo=80, fi=0.05, fo=0.5), 3), riff(0.9, 0.019, cut(220851, 2.05, 2.75, 0.8, lo=80, fi=0.03, fo=0.4), 4)])
    S['leaf'] = (-26, [unit(cut(211246, 0.18, 1.02, 0.9, fi=0.03, fo=0.25)), unit(cut(211246, 1.08, 1.75, 0.9, fi=0.03, fo=0.25)), unit(cut(332112, 0.1, 1.4, 1.1, fi=0.05, fo=0.4)), unit(cut(319154, 13.2, 14.0, 0.85, fi=0.02, fo=0.3)), unit(cut(319154, 15.1, 15.9, 0.85, fi=0.02, fo=0.3))])
    S['strain'] = (-25, [unit(cut(334214, a, b, 0.6, lo=60, hi=6000, fi=0.05, fo=0.5)) for a, b in ((2.0, 3.2), (0.5, 1.5), (3.2, 4.3))])
    # machines
    S['ratchet'] = (-27, [unit(cut(336607, t - 0.02, t + 0.13, 0.9, lo=200, fo=0.08)) for t in (0.30, 0.65, 0.98, 1.40, 2.10)] + [unit(cut(336606, t - 0.02, t + 0.13, 0.9, lo=200, fo=0.08)) for t in (0.25, 0.50, 0.75, 1.05, 1.40, 1.85)])
    S['switch'] = (-23, [unit(cut(249931, 0.66, 0.98, 1, fo=0.1)), unit(cut(249931, 1.01, 1.4, 1, fo=0.1))])
    S['bell'] = (-23, [unit(cut(323124, 0.0, 2.6, 1, lo=300, fo=1.2)), unit(cut(323123, 0.0, 2.6, 1, lo=300, fo=1.2))])
    S['drawer'] = (-26, [unit(cut(413284, 1.2, 2.4, 1, fi=0.03, fo=0.3))])
    # what happens to people
    S['boo'] = (-20, [mix((0, unit(cut(395368, 0, None, 0.7, fo=0.1)) * 0.7), (0.03, unit(cut(382654, 1.2, 2.3, 0.95, fi=0.01, fo=0.6)) * 0.8), (0.03, unit(cut(319154, 5.42, 5.95, 0.9, fo=0.3)) * 0.6))])
    S['tumble'] = (-22, [mix((0, unit(cut(402238, 0, 1.6, 0.62, fo=0.8)) * 0.5), (0.05, unit(cut(371897, 0, 1.7, 0.8, fi=0.05, fo=0.6)) * 0.55), (0.75, unit(cut(382654, 6.0, 7.2, 0.9, fi=0.2, fo=0.7)) * 0.4))])
    S['rise'] = (-25, [unit(cut(402204, 0, None, k, fi=0.05, fo=0.4)) for k in (0.72, 0.64, 0.80)])
    S['fall'] = (-24, [mix((0, unit(cut(402238, 0, 1.9, 0.8, fi=0.10, fo=0.3)) * 0.8), (0.4, unit(cut(382654, 8.0, 9.2, 1.05, fi=0.5, fo=0.2)) * 0.5))])
    S['whoosh'] = (-24, [unit(cut(402238, 0, 1.9, 0.95, fi=0.03, fo=0.4)), unit(cut(402204, 0, None, 0.9, fi=0.03, fo=0.3)), unit(cut(402238, 0, 1.9, 1.15, fi=0.03, fo=0.4))])
    S['catch'] = (-19, [mix((0, unit(cut(405705, 0, 0.7, k, hi=3400, fo=0.35)) * 0.9), (0.0, unit(cut(280205, t, t + 0.45, 0.9, hi=6000, fi=0.01, fo=0.3)) * 0.45), (0, ton(120, 66, 0.2) * 0.35)) for k, t in ((1.0, 0.5), (0.92, 2.6), (0.85, 4.4))])
    S['bump'] = (-22, [mix((0, unit(cut(193854, 0, 0.3, 0.8, hi=2400, fo=0.2)) * 0.8), (0, unit(cut(405705, 0, 0.4, 1.3, hi=1800, fo=0.2)) * 0.5))])
    S['kiss'] = (-31, [mix((0, unit(cut(211246, 0.18, 1.0, 0.62, hi=3800, fi=0.25, fo=0.7)) * 0.7), (0.42, unit(cut(405705, 0, 0.6, 0.72, hi=900, fi=0.02, fo=0.4)) * 0.55))])
    S['gasp'] = (-20, [mix((0, unit(cut(280205, 6.2, 6.8, 0.9, hi=5000, fi=0.02, fo=0.4)) * 0.2), (0.05, unit(cut(398944, 0.1, 1.5, 2.3, lo=500, hi=9500, rev=True, fi=0.10, fo=0.03))))])
    S['splash'] = (-17, [mix((0, unit(cut(280220, 0.2, 3.2, k, fo=1.4)) * 0.9), (0.02, unit(cut(371897, 0.1, 1.2, 1.1, fi=0.01, fo=0.7)) * 0.34)) for k in (1.0, 0.92, 0.85)])
    def bubbles(d, n):
        y = np.zeros(int(d * SR))
        for _ in range(n):
            t = d * rng.random() ** 1.7 * 0.9; f = 260 + 900 * rng.random() ** 2; w = 0.05 + 0.10 * rng.random(); m = int(w * SR); u = np.arange(m) / SR; b = np.sin(2 * np.pi * (f * u + f * 0.9 / w * u * u / 2)) * np.exp(-u * 4 / w) * np.minimum(1, u * 400) * (0.25 + 0.75 * rng.random()) * np.exp(-t * 0.8); o = int(t * SR); b = b[:len(y) - o]; y[o:o + len(b)] += b
        return y
    S['plunge'] = (-15, [mix((0, unit(cut(280219, 0.0, 1.5, 0.9, fo=1.0)) * 0.6), (0.10, unit(cut(280219, 0.1, 3.4, 0.62, hi=420, fo=2.4)) * 0.9), (0.22, unit(bubbles(4.2, 70)) * 0.42), (0.1, unit(noise(4.6, 40, 240, [(0, 0), (0.06, 1), (0.5, 0.45), (1, 0)])) * 0.5), (0.06, ton(90, 38, 0.6, drive=1.4) * 0.5))])
    S['cry'] = (-21, [unit(cut(211528, 0.0, 3.2, 1.0, lo=300, hi=5200, fi=0.05, fo=0.6))]); S['coo'] = (-26, [unit(cut(146926, 3.3, 4.6, 1.0, lo=200, hi=6000, fi=0.03, fo=0.3))])
    S['tear'] = (-22, [mix((0, unit(cut(235501, 0.1, 0.9, 1, fi=0.03, fo=0.05)) * 0.7), (0.82, unit(cut(235501, 1.18, 1.7, 1, fi=0.005, fo=0.2)))), mix((0, unit(cut(235502, 0.3, 1.2, 1, fi=0.03, fo=0.05)) * 0.7), (0.92, unit(cut(235501, 1.18, 1.7, 0.95, fi=0.005, fo=0.2))))])
    # the book breathes: air, and all its pages moving a little
    S['breathout'] = (-33, [mix((0, unit(cut(398944, 0, None, k, lo=180, hi=5200, fi=0.35, fo=0.9)) * 0.8), (0.1, unit(cut(211246, 1.08, 1.8, 0.42, hi=3000, fi=0.4, fo=0.8)) * 0.45)) for k in (0.66, 0.60, 0.72)])
    S['breathin'] = (-34, [mix((0, unit(cut(398944, 0, None, k, lo=260, hi=6500, rev=True, fi=0.7, fo=0.35)) * 0.7), (0.3, unit(cut(211246, 0.18, 1.0, 0.45, hi=3200, fi=0.5, fo=0.6)) * 0.5)) for k in (0.70, 0.64, 0.76)])
    def heart(n, gap): b = mix((0, ton(118, 62, 0.20, drive=2.2)), (0.17, ton(140, 74, 0.15, drive=1.8) * 0.62)); return mix(*[(k * gap, b * (1 - 0.12 * k)) for k in range(n)])
    S['heart'] = (-20, [flt(heart(4, 0.43), 40, 900)])
    # and in the room
    S['knock'] = (-19, [mix((0, unit(hit(cut(151088, 0.12, 0.62, k, hi=4200, fo=0.2))[:int(0.36 * SR)]) * 0.9), (0.003, ton(150, 92, 0.13) * 0.28)) for k in (0.84, 0.80)])
    S['feet'] = (-29, [unit(cut(369639, 0.35, 2.75, 1.22, lo=70, hi=5200, fi=0.25, fo=0.25))])
    S['birds'] = (-31, [unit(cut(423766, 7.6, 14.2, 1, lo=1100, fi=0.8, fo=1.8))])
    S['gull'] = (-32, [unit(cut(331685, a, b, 1, lo=1100, hi=6500, fi=0.3, fo=0.8)) for a, b in ((2.0, 6.0), (12.0, 16.5))])
    S['laughs'] = (-33, [unit(cut(138112, 0.1, 4.4, 1, lo=250, hi=4200, fi=0.3, fo=1.4))])
    return S


# ---- what goes round: (loudness, [left, right], seconds of cross-fade)
def ring(x, X):                       # the end melts into the beginning
    n = int(X * SR); L = len(x) - n; w = np.linspace(0, np.pi / 2, n)[:, None]; y = x[:L].copy(); y[:n] = x[:n] * np.sin(w) + x[L:L + n] * np.cos(w); return y


def two(x): return x if x.shape[1] == 2 else np.repeat(x, 2, 1)


def spread(x, d=0.37):                # one microphone, two ears: the same place a moment later, crossed over
    x = two(x); o = int(d * SR); s = np.roll(x.mean(1), o); m = x.mean(1); return np.stack([m * 0.8 + s * 0.6, m * 0.8 - 0.0 * s + np.roll(m, o * 2) * 0.6], 1)


def wide(i, a, b, k=1, lo=None, hi=None): return two(speed(flt(raw(i)[int(a * SR):int(b * SR)], lo or 30, hi), k)).astype(np.float64)


def rounds():
    L = {}
    # the clock on the wall: real ticks, a second apart, in the next room
    c = raw(321582).mean(1); e = flt(c, 800); w = np.convolve(np.abs(e), np.ones(220) / 220, 'same'); on = [];
    for i in np.argsort(-w):
        if all(abs(i - j) > 0.12 * SR for j in on): on.append(i)
        if len(on) == 12: break
    on = sorted(i for i in on if i > 2000 and i < len(c) - 9000)[:10]; y = np.zeros((8 * SR, 2)); room = flt(rng.standard_normal((int(0.5 * SR), 2)), 200, 2600) * np.exp(-np.arange(int(0.5 * SR)) / SR * 11)[:, None]
    for s in range(8):
        q = speed(fade(c[on[s % len(on)] - 500:on[s % len(on)] + 5200], 0.004, 0.05), 1.0 if s % 2 else 0.90); q = unit(flt(q, 260, 6500)); o = s * SR + 300; y[o:o + len(q)] += q[:, None] * 0.8
    wet = np.stack([fftconvolve(np.concatenate([y[:, k], y[:, k]]), room[:, k])[len(y):2 * len(y)] for k in (0, 1)], 1); L['clock'] = (-47, y * 0.55 + wet / np.abs(wet).max() * 0.35, 0)
    b1, b2 = wide(423766, 0.3, 16.4, lo=1300), fade(wide(391277, 0.2, 9.6, lo=1300), 1.5, 1.5); b1 = b1 * 0.8; b1[int(3.0 * SR):int(3.0 * SR) + len(b2)] += b2 * 0.6; L['birds'] = (-46, ring(b1, 2.0), 0)
    # a summer night: the far-off ones as recorded, all together, and four near ones you can count
    far = ring(spread(flt(wide(424871, 0.3, 14.8, lo=1300), None, 7000), 0.21), 2.5); T = len(far); near = np.zeros((T, 2)); far = far / np.abs(far).max()
    for f, every, pan, g, start in ((4180, 0.545, -0.55, 1.0, 0.1), (4460, 0.71, 0.5, 0.55, 0.3), (3890, 0.62, 0.1, 0.30, 0.0), (4720, 0.93, -0.15, 0.22, 0.45)):
        k = round(T / SR / every); every = T / SR / k; quiet = set(rng.choice(k, k // 6, replace=False).tolist())
        for i in range(k):
            if i in quiet: continue
            o = int((start + i * every + rng.normal(0, 0.008)) * SR)
            for j in range(3): n = int(0.021 * SR); u = np.arange(n) / n; q = np.sin(np.pi * u ** 0.6) ** 2 * np.sin(2 * np.pi * (f * (1 + 0.004 * j) * u * 0.021 - 60 * (u * 0.021) ** 2)) * (0.55 + 0.225 * j) * g * (0.85 + 0.3 * rng.random()); w = (o + int(j * 0.036 * SR) + np.arange(n)) % T; near[w, 0] += q * np.sqrt((1 - pan) / 2); near[w, 1] += q * np.sqrt((1 + pan) / 2)
    air = flt(rng.standard_normal((int(0.9 * SR), 2)), 2500, 6500) * np.exp(-np.arange(int(0.9 * SR)) / SR * 6)[:, None]; wet = np.stack([fftconvolve(np.concatenate([near[:, k], near[:, k]]), air[:, k])[T:2 * T] for k in (0, 1)], 1)
    L['crickets'] = (-46, near * 0.8 + wet / np.abs(wet).max() * 0.55 + far * 0.26, 0)
    L['sea'] = (-37, ring(spread(wide(376796, 0.3, 27.0, hi=7000), 0.6), 5.0), 0)
    L['leaves'] = (-43, ring(spread(wide(85570, 0.2, 12.7, lo=150), 0.33), 2.5), 0)
    L['wind'] = (-42, ring(spread(wide(180328, 0.3, 8.8, lo=60, hi=3000), 0.4), 2.2), 0)
    L['rain'] = (-36, ring(spread(wide(398741, 0.4, 22.6, lo=90), 0.29), 3.0), 0)
    # the same rain on a tin roof: it rings
    r = wide(402549, 0.4, 18.4, lo=300).mean(1); d = wide(394936, 0.1, 9.4, lo=200).mean(1); d = np.concatenate([d, d])[:len(r)]; res = sum(sosfilt(butter(1, [f * 0.985, f * 1.015], 'bandpass', fs=SR, output='sos'), r * 1.0 + d * 0.8) * g for f, g in ((410, 1), (655, 0.9), (1080, 0.7), (1730, 0.5), (2600, 0.35)))
    L['roof'] = (-35, ring(spread((unit(r) * 0.5 + unit(d) * 0.35 + unit(res) * 0.7)[:, None], 0.31), 3.0), 0)
    t = np.arange(4 * SR) / SR; buzz = sum(np.sin(2 * np.pi * 100 * k * t + k) / k ** 1.25 for k in (1, 2, 3, 4, 6, 8, 12)); L['neon'] = (-42, two((buzz * (1 + 0.12 * np.sin(2 * np.pi * 0.5 * t)) + flt(rng.standard_normal(4 * SR), 5000, 9000) * 0.05)[:, None]), 0)
    n = rng.standard_normal((9 * SR, 2)); L['air'] = (-45, ring(flt(n, 60, 420) + 0.10 * flt(n, 1500, 5000), 2.0) + 0, 0)
    # what your hand does to paper. These follow how fast it moves
    L['rub'] = (-24, ring(two(unit(flt(raw(426816)[int(0.25 * SR):int(3.2 * SR)].mean(1), 350, 9000))[:, None].astype(np.float64)), 0.7), 0)
    p = mix((0, unit(flt(speed(raw(10425)[int(0.3 * SR):int(4.0 * SR)].mean(1), 0.72), 140, 5200)) * 0.8), (0, unit(flt(speed(raw(426815)[int(0.2 * SR):int(4.2 * SR)].mean(1), 0.78), 90, 4200)) * 0.55)); L['drag'] = (-23, ring(two(p[:int(5.0 * SR), None]), 1.2), 0)
    n = 5 * SR; g = np.abs(flt(rng.standard_normal(n), 9, 46)); L['cloth'] = (-26, ring(two((flt(rng.standard_normal(n), 220, 2300, 1) * (0.35 + 0.65 * g / g.max() * 2.2))[:, None]), 0.8), 0)      # a palm on a blanket
    L['tape'] = (-26, ring(two(unit(flt(raw(235502)[int(0.35 * SR):int(1.35 * SR)].mean(1), 300, 9000))[:, None].astype(np.float64)), 0.25), 0)
    return {k: (l, x) for k, (l, x, _) in L.items()}


def level(x):                         # how loud it is as a whole
    y = (kw(x) ** 2).sum(1) if x.ndim > 1 else 2 * kw(x) ** 2; return -0.691 + 10 * np.log10(y.mean() + 1e-12)


def save(x, name, rate):
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-c:a', 'libmp3lame', '-b:a', rate, OUT + name], check=True)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); man = {'shots': {}, 'loops': {}}; tape = [np.zeros(int(0.1 * SR))]; t = 0.1
    for k, (l, takes) in shots().items():
        man['shots'][k] = []
        for x in takes: x = at(l, x); man['shots'][k].append([round(t, 3), round(len(x) / SR, 3)]); tape += [x, np.zeros(int(0.14 * SR))]; t += len(x) / SR + int(0.14 * SR) / SR
    save(np.concatenate(tape), 'sound.mp3', '112k'); print(f'{sum(len(v) for v in man["shots"].values())} takes of {len(man["shots"])} sounds, {t:.0f} s')
    for k, (l, x) in rounds().items():
        q = -24 if l < -24 else l; x = x * 10 ** ((q - level(x)) / 20); p = np.abs(x).max(); x = np.tanh(x / 0.9) * 0.9 if p > 0.9 else x; n = int(0.12 * SR); d = len(x) / SR; save(np.concatenate([x[-n:], x, x[:n]]), k + '.mp3', '80k'); man['loops'][k] = {'gain': round(10 ** ((l - q) / 20), 4), 'dur': round(d, 4), 'loop': [0.12, round(0.12 + d, 5)]}; print(f'{k:9} {d:5.1f} s  peak {p:.2f}')
    json.dump(man, open(OUT + 'sound.json', 'w'), separators=(',', ':')); print('from', sorted(USED))
