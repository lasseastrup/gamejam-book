"""One More Time: the score. A waltz: three beats to a bar, three words, three notes.

    python score.py            every piece
    python score.py p1 p2      only these

Every piece is made of the same sixteen bars (game/src/play/tune.js). What changes is who plays them:
each place in the book has its own instrument, and on the last pages all of them come back.
"""
import sys, os, json, glob
import numpy as np
from players import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/assets/music/')
MEL = [(0, 69, 1), (1, 71, 1), (2, 78, 1), (3, 78, 2), (5, 76, 1), (6, 69, 1), (7, 71, 1), (8, 76, 1), (9, 76, 3), (12, 69, 1), (13, 71, 1), (14, 74, 1), (15, 74, 1), (16, 73, 1), (17, 71, 1), (18, 71, 1), (19, 69, 1), (20, 66, 1), (21, 69, 3),
       (24, 69, 1), (25, 71, 1), (26, 78, 1), (27, 78, 1), (28, 79, 1), (29, 81, 1), (30, 81, 2), (32, 79, 1), (33, 79, 1), (34, 76, 1), (35, 74, 1), (36, 69, 1), (37, 74, 1), (38, 78, 1), (39, 76, 2), (41, 73, 1), (42, 74, 6)]
# the four voices under it, a bar at a time (a pair: the first two beats, the third)
ALTO  = [66, 66, 67, 67, 66, 66, 62, 64, 66, 72, 71, 70, 69, 67, 66, 66]
TENOR = [62, 62, 59, 61, 62, 61, 59, (62, 61), 62, 66, 67, 67, 66, 64, 62, 62]
BARI  = [57, 57, 55, 52, 54, 57, 55, 57, 57, 57, 59, 58, 57, 57, 57, 54]
BASS  = [38, 42, 40, 45, 47, 42, 43, 45, 38, 42, 43, 43, 45, 45, 38, 38]
PAH   = [(66, 69), (62, 69), (67, 71), (64, 67), (62, 66), (61, 66), (59, 62), (62, 64), (66, 69), (62, 72), (62, 71), (62, 70), (62, 66), (61, 67), (66, 69), (66, 69)]
# a horn, or a cello, with something of its own to say
COUNTER = [(2, 57, 1), (3, 62, 2), (5, 61, 1), (6, 59, 2), (8, 62, 1), (9, 61, 3), (12, 66, 2), (14, 64, 1), (15, 61, 3), (18, 62, 2), (20, 59, 1), (21, 57, 3), (26, 57, 1), (27, 60, 3), (30, 59, 2), (32, 62, 1), (33, 58, 3), (36, 57, 2), (38, 62, 1), (39, 61, 2), (41, 64, 1), (42, 66, 6)]
CHORD = [(38, 45, 50, 54, 57, 62), (42, 45, 50, 57, 62, 66), (40, 47, 52, 55, 59, 64), (45, 52, 55, 57, 61, 64), (47, 54, 59, 62, 66, 71), (42, 49, 54, 57, 61, 66), (43, 50, 55, 59, 62, 66), (45, 52, 57, 62, 64, 69), (38, 45, 50, 54, 57, 62), (42, 48, 54, 57, 60, 66), (43, 50, 55, 59, 62, 67), (43, 50, 55, 58, 62, 64), (45, 50, 54, 57, 62, 66), (45, 52, 55, 61, 64, 67), (38, 45, 50, 54, 57, 62), (38, 45, 50, 54, 57, 62)]


class Accordion(Player):
    """musette reeds, looped the way they were meant to be"""
    def __init__(self, **k):
        super().__init__(glob.glob(HOME + '/Button*/*.sfz')[0], 'hold', pick=r'HN [A-G]#?\d\.wav', **k); self.reg = {}
        for r in parse(glob.glob(HOME + '/Button*/*.sfz')[0]):
            if r.get('trigger') != 'release' and 'loop_start' in r: self.reg[int(r['pitch_keycenter'])] = (self.dir + r['sample'], float(r['tune']), int(r['loop_start']), int(r['loop_end']))
        self.keys = np.array(sorted(self.reg)); self.lv = {}
    def note(self, bus, t, m, d, dyn=0.5, soft=False, rel=None, bend=0.0):
        f = dyn if callable(dyn) else (lambda u, v=dyn: np.full_like(u, v)); k = int(self.keys[np.argmin(np.abs(self.keys - m))]); p, tune, a, b = self.reg[k]; x = read(p); s0 = 5000
        if k not in self.lv: self.lv[k] = float(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)
        n = int((d + 0.5) * SR); r = 2 ** ((m - k) / 12 + (tune + self.rng.normal(0, 2)) / 1200); j = s0 + np.arange(n) * r; L = b - a; j = np.where(j >= b, a + (j - a) % L, j); i = j.astype(int); fr = (j - i)[:, None].astype(np.float32); i2 = np.where(i + 1 >= b, a, i + 1); z = x[i] * (1 - fr) + x[i2] * fr; t = t + self.feel(t); g1 = f; lean = self.rng.normal(0, 0.03); f = lambda u: g1(u) + lean + 0.05 * np.sin(np.pi * np.clip(u, 0, 1)) * min(1, d); wob = 1 + 0.05 * np.sin(2 * np.pi * (4.7 + 0.3 * np.sin(t)) * np.arange(n) / SR + t * 9); z = z * wob[:, None].astype(np.float32)
        g = db(-30 + 30 * np.clip(f(np.clip(np.arange(n) / max(1, d * SR), 0, 1)), 0, 1.15)); q = int(SR * 0.035); g[:q] *= np.linspace(0, 1, q); e = int(d * SR); g[e:] *= np.exp(-np.arange(n - e) / (0.06 * SR)); bus.add((z * 0.09 / self.lv[k] * db(self.gain) * g[:, None]).astype(np.float32), t + self.rng.normal(0, self.spread) - 0.015, self)


TOOTH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources/music-box-tooth.wav')
class MusicBox:
    """Steel teeth. The tick of the pin letting go is a real one (Freesound 157263, public domain), brought to every pitch;
    it melts into the ring of a tooth measured from the same recording: very nearly one pure tone"""
    pan, width, send = -0.12, 0.5, 0.5; F0 = 670.22; ON = 1560; _x = None
    def __init__(self, gain=0.0, soft=0.0, send=0.5): self.gain, self.soft, self.send = gain, soft, send; self.rng = np.random.default_rng(3); self.made = {}
    def tooth(self, m, secs=3.6):
        if (m, secs) in self.made: return self.made[(m, secs)]
        if MusicBox._x is None: x = read(TOOTH).mean(1).astype(np.float64)[self.ON:]; u = np.arange(len(x)) / SR; w = (u > 0.05) & (u < 0.16); amp = 2 * np.mean(x[w] * np.exp(-2j * np.pi * self.F0 * u[w])); MusicBox._x = x / abs(amp); MusicBox._a = amp / abs(amp)
        cents = np.random.default_rng(int(m) * 7).normal(0, 2.4); f = hz(m) * 2 ** (cents / 1200); k = f / self.F0; n = int(secs * SR); u = np.arange(n) / SR; t60 = float(np.clip(4.1 * (self.F0 / f) ** 0.75, 1.1, 5.0)); ring = np.real(self._a * np.exp(2j * np.pi * f * u)) * 10 ** (-3 * u / t60) * (1 + 0.035 * np.sin(2 * np.pi * 1.7 * u + m)) + 0.028 * np.sin(4 * np.pi * f * u + m) * 10 ** (-3 * u / (t60 * 0.8)) + 0.010 * np.sin(6 * np.pi * f * u) * 10 ** (-3 * u / (t60 * 0.7))
        N = int(0.26 * SR); j = np.arange(N) * k; i = j.astype(int); ok = i + 1 < len(self._x); tick = np.zeros(N); tick[ok] = self._x[i[ok]] * (1 - (j - i)[ok]) + self._x[i[ok] + 1] * (j - i)[ok]; a, b = 0.035, 0.16; w = np.clip((u - a) / (b - a), 0, 1); w = w * w * (3 - 2 * w); y = ring * w; y[:N] += tick * (1 - w[:N]) * (1 - 0.0 * self.soft)
        if self.soft: q = int(0.05 * SR); r = np.clip(u / 0.05, 0, 1); y = ring * r * r * (3 - 2 * r); del q
        y[-3000:] *= np.linspace(1, 0, 3000); y[:20] *= np.linspace(0, 1, 20); self.made[(m, secs)] = y.astype(np.float32); return self.made[(m, secs)]
    def note(self, bus, t, m, d=1, dyn=0.5, soft=False, rel=None, bend=0):
        dyn = float(dyn(np.array([0.3]))[0]) if callable(dyn) else dyn; dyn = dyn + self.rng.normal(0, 0.03); y = self.tooth(int(m)); L = np.stack([y, y], 1); pan = np.clip((m - 84) / 40, -0.5, 0.5); bus.add(L * 0.15 * db(-24 + 24 * dyn + self.gain), t + self.rng.normal(0, 0.006), None, pan=pan * 0.6 + self.pan, send=self.send)


def whirr(bus, d, gain=-46, seed=5):
    """the little fan that keeps a music box from running away, heard through its wooden lid"""
    r = np.random.default_rng(seed); n = int(d * SR); u = np.arange(n) / SR; x = sosfilt(butter(2, [700, 3800], 'band', fs=SR, output='sos'), r.normal(0, 1, n)); a = 0.55 + 0.25 * np.sin(2 * np.pi * 17.3 * u + 0.8 * np.sin(u * 1.1)) + 0.2 * np.sin(2 * np.pi * 4.31 * u); y = (x * np.clip(a, 0, 2) ** 2 * db(gain) * 3).astype(np.float32); bus.add(np.stack([y, y], 1), 0, None, pan=-0.12, send=0.2)


P = {}
def who(n):
    """everybody who can play, seated"""
    if n not in P:
        P[n] = {
            'vn1': lambda: Player('ViolinEnsSusVib', pan=-0.42, send=0.36, gain=1.0), 'vn2': lambda: Player('ViolinEnsSusVib', pan=-0.18, send=0.38, gain=-1.5), 'va': lambda: Player('ViolaEnsSusVib', pan=0.14, send=0.36, gain=-1.0), 'vc': lambda: Player('CelloEnsSusVib', pan=0.38, send=0.34, gain=0.0), 'cb': lambda: Player('ContrabassSusVB', pan=0.30, send=0.28, gain=-1.0, width=0.3),
            'solo': lambda: Player('SViolinVib', pan=-0.22, send=0.42, gain=0.5, width=0.3, solo=True), 'cello': lambda: Player('CelloEnsSusVib-Quiet', pan=0.24, send=0.36, gain=2.0, width=0.3),
            'fl': lambda: Player('FluteSusVib', pan=-0.10, send=0.42, gain=-1.5, width=0.4), 'flx': lambda: Player('FluteExpVib', pan=-0.10, send=0.42, gain=-1.0, width=0.4), 'ob': lambda: Player('OboeSusVib', pan=0.06, send=0.42, gain=-3.0, width=0.4), 'cl': lambda: Player('ClarinetSus', pan=0.16, send=0.40, gain=-1.0, width=0.4), 'bn': lambda: Player('BassoonVib', pan=0.26, send=0.38, gain=-1.5, width=0.4), 'bns': lambda: Player('BassoonStac', 'hit', pan=0.26, send=0.34, gain=-1.0, width=0.4, rel=9), 'cls': lambda: Player('ClarinetStac', 'hit', pan=0.16, send=0.34, gain=-2.0, width=0.4, rel=9), 'fls': lambda: Player('FluteStac', 'hit', pan=-0.10, send=0.38, gain=-3.0, width=0.4, rel=9),
            'hn': lambda: Player('FHornSus', pan=-0.30, send=0.62, gain=-1.0, width=0.5), 'hnm': lambda: Player('FHornMute', pan=-0.30, send=0.55, gain=-2.0, width=0.5), 'tr': lambda: Player('TrumpetSus', pan=0.22, send=0.58, gain=-5.0, width=0.4), 'tb': lambda: Player('TromboneSus', pan=0.34, send=0.55, gain=-4.0, width=0.4),
            'vnp': lambda: Player('ViolinEnsPizz', 'hit', pan=-0.36, send=0.32, gain=-1.0, rel=9), 'vap': lambda: Player('ViolaEnsPizz', 'hit', pan=0.12, send=0.32, gain=-1.0, rel=9), 'vcp': lambda: Player('CelloEnsPizz', 'hit', pan=0.34, send=0.30, gain=0.0, rel=9), 'cbp': lambda: Player('ContrabassPizz', 'hit', pan=0.24, send=0.26, gain=1.0, rel=9, width=0.3),
            'hp': lambda: Player('Harp', 'hit', pan=-0.40, send=0.42, gain=-3.0, rel=9, width=0.7), 'pn': lambda: Player('VSUpright1', 'hit', pan=0.02, send=0.34, gain=0.0, rel=0.30, width=0.34, spread=0.010), 'up': lambda: Player('UprightPiano', 'hit', pan=0.02, send=0.30, gain=0.0, rel=0.30, width=0.8, spread=0.008), 'gt': lambda: Player(glob.glob(HOME + '/Spanish*/*.sfz')[0], 'hit', pan=-0.16, send=0.26, gain=-2.0, rel=0.35, width=0.4), 'ac': lambda: Accordion(pan=0.16, send=0.24, gain=-4.0, width=0.6),
            'gl': lambda: Player('Glockenspiel', 'hit', pan=-0.26, send=0.50, gain=-9.0, rel=9, width=0.4), 'mb': lambda: Player('Marimba', 'hit', pan=0.20, send=0.34, gain=-4.0, rel=9), 'tm': lambda: Player('Timpani', 'hit', pan=0.20, send=0.50, gain=-3.0, rel=9), 'box': lambda: MusicBox(send=0.34), 'boxs': lambda: MusicBox(gain=-2, soft=0.8, send=0.8),
        }[n]()
    return P[n]


def hit(bus, f, t, gain=0.0, pan=0.0, send=0.4, peak=False, cut=None):
    """one of the things you strike. peak: t is when it is loudest (for a swell)"""
    x = read(VS + 'Percussion/' + f); e = np.convolve(np.abs(x).max(1), np.ones(400) / 400, 'same'); q = int(np.argmax(e)) if peak else int(np.argmax(e > e.max() * 0.06)); x = x[0 if peak else max(0, q - 60):] / np.abs(x).max() * 0.3
    if cut: n = int(cut * SR); x = x[:n].copy(); k = min(n, int(0.3 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]
    bus.add(x, t - (q / SR if peak else 0), None, pan=pan, send=send, gain=gain)


class Time:
    """beats to seconds. q: a beat; lilt: how much the second beat leans on the first; breath: {beat: stretch}"""
    def __init__(self, q, n, lilt=0.03, breath=None, t0=0.0, shape=None):
        self.q = q; b = np.arange(0, n * 8 + 1) / 8; w = np.ones(len(b)) if shape is None else np.array([shape(x) for x in b])
        for c, s in (breath or {}).items(): w = w + (s - 1) * np.exp(-((b - c) / 0.75) ** 2)
        self.b = b; self.s = t0 + np.concatenate([[0], np.cumsum((w[1:] + w[:-1]) / 2) * q / 8]); self.lilt = lilt * q; self.end = float(self.s[-1])
    def __call__(self, b): r = b % 3; return float(np.interp(b, self.b, self.s)) - (self.lilt if 0.9 < r < 1.1 else self.lilt * 0.35 if 1.9 < r < 2.1 else 0)


PH = {0: 0, 6: 0.02, 12: 0.02, 20: 0.0, 24: 0.05, 30: 0.16, 33: 0.12, 38: 0.05, 42: -0.02, 48: -0.05}
def line(b):                                             # how the whole tune leans: it climbs until the eleventh bar
    k = sorted(PH); return float(np.interp(b % 48, k, [PH[x] for x in k]))


def mel(bus, T, pl, notes=MEL, tr=0, dyn=0.55, a=0, z=48, at=0, legato=0.97, swell=0.07, shape=True, soft=True, bend=0.0):
    """a tune, phrased: every note leans into its middle, and the phrase leans towards its top"""
    last = None; pl = who(pl) if isinstance(pl, str) else pl
    for b, m, d in notes:
        if not a <= b < z: continue
        t = T(at + b - a); e = T(at + min(b + d, z) - a); long = min(1, (e - t) / 1.4); base = (dyn(b) if callable(dyn) else dyn) + (line(b) if shape else 0) + (0.025 if b % 3 == 0 else 0); touch = soft and last is not None and abs(last[0] - b) < 0.01 and last[1] != m
        pl.note(bus, t, m + tr, (e - t) * legato, (lambda u, v=base, s=swell * long: v + s * np.sin(np.pi * np.clip(u * 1.05, 0, 1)) - 0.03 * u), soft=touch, bend=bend); last = (b + d, m)


def voices(line_, a=0, z=16):
    """a voice as notes: a bar that repeats the last one is held"""
    out = []
    for i in range(a, z):
        v = line_[i]; parts = [(0, v, 3)] if not isinstance(v, tuple) else [(0, v[0], 2), (2, v[1], 1)]
        for o, m, d in parts:
            b = i * 3 + o
            if out and out[-1][1] == m and out[-1][0] + out[-1][2] == b and out[-1][2] < 6: out[-1] = (out[-1][0], m, out[-1][2] + d)
            else: out.append((b, m, d))
    return out


def strings(bus, T, dyn=0.42, a=0, z=16, at=0, parts='vn2 va vc cb', tr=0, swell=0.06):
    V = {'vn1': ALTO, 'vn2': ALTO, 'va': TENOR, 'vc': BARI, 'cb': BASS, 'bn': BARI, 'hn': TENOR, 'cl': TENOR, 'fl': ALTO, 'tb': BARI}
    for p in parts.split(): mel(bus, T, p, voices(V[p]), tr=tr, dyn=dyn, a=a * 3, z=z * 3, at=at, legato=1.0, swell=swell)


def oompah(bus, T, bass, pah, a=0, z=16, at=0, dyn=0.5, tr=0, btr=0, short=0.8, bl=0.9, two=True):
    for i in range(a, z):
        o = (i - a) * 3 + at; v = dyn(i) if callable(dyn) else dyn; t = T(o)
        for b in bass.split(): who(b).note(bus, t, BASS[i] + btr + (12 if BASS[i] + btr < 28 else 0), (T(o + 1) - t) * bl, v + 0.05)
        for k in ((1, 2) if two else (1,)):
            for p in pah.split():
                C = sorted(PAH[i]); C = C + [C[0] + 12] if p == 'gt' and C[0] + 12 not in C else C; C = C if k == 1 else C[::-1]
                for q, m in enumerate(C): who(p).note(bus, T(o + k) + (0.017 * q if p == 'gt' else 0), m + tr, (T(o + k + 1) - T(o + k)) * short, v - (0.07 if k == 1 else 0.11) - (0.05 * q if p == 'gt' else 0))


def arps(bus, T, pl, a=0, z=16, at=0, dyn=0.42, tr=0, pat=(0, 2, 3, 4, 5, 4), ring=2.6, step=0.5):
    for i in range(a, z):
        for k, j in enumerate(pat):
            b = (i - a) * 3 + at + k * step; v = (dyn(i) if callable(dyn) else dyn) + (0.04 if k == 0 else -0.02 * (k % 2)); who(pl).note(bus, T(b), CHORD[i][j] + tr, ring if isinstance(ring, (int, float)) else T((i - a) * 3 + at + 3) - T(b), v)


def gliss(bus, t, d, lo=50, hi=98, dyn=0.45, pl='hp', scale=(0, 2, 4, 6, 7, 9, 11), up=True, end=0.08):
    n = [m for m in range(lo, hi) if (m - 62) % 12 in scale]; n = n if up else n[::-1]
    for i, m in enumerate(n): u = i / (len(n) - 1); who(pl).note(bus, t + d * u ** 0.9, m, 2.2, dyn - 0.10 + (0.10 + end) * u)


def chord(bus, t, d, ps, dyn=0.5, rel=None, spread=0.0):
    """ps: {'vn1': [78, 74], …}. dyn may be a curve over the length of the chord"""
    for p, ms in ps.items():
        for i, m in enumerate(ms): who(p).note(bus, t + spread * i, m, d, dyn, rel=rel)


def under(x, cue, over=8.0, most=10.0, game=1.25 * 0.52):
    """A piece that was written for one spoken line makes room for it, word by word. over: how far the voice stands above it (dB);
    game: how loud the game plays music while somebody speaks (play/stage.js, play/score.js)"""
    import subprocess; from scipy.ndimage import gaussian_filter1d, minimum_filter1d
    v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', OUT + '../voice/' + cue + '.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); q = SR // 50; n = len(x) // q; s = butter(2, [250, 6000], 'band', fs=SR, output='sos')
    def level(y): y = np.pad(y, (0, max(0, n * q - len(y))))[:n * q]; return 10 * np.log10(gaussian_filter1d(np.mean(sosfilt(s, y).reshape(n, q) ** 2, 1), 3) + 1e-9)
    V = level(v); M = level(x.mean(1)) + 20 * np.log10(game); g = np.where(V > V.max() - 27, V - over - M, 99); g = gaussian_filter1d(np.clip(minimum_filter1d(g, 17), -most, 0), 6); g = np.interp(np.arange(len(x)) / q, np.arange(n) + 0.5, g)
    return (x * db(g)[:, None]).astype(np.float32)


def parts():
    """for the browser: one real tooth, so that the reader's hand can play the box; and the echo of a room"""
    import subprocess; x = read(TOOTH).mean(1).astype(np.float64)[MusicBox.ON:]; u = np.arange(len(x)) / SR; w = (u > 0.05) & (u < 0.16); a = 2 * np.mean(x[w] * np.exp(-2j * np.pi * MusicBox.F0 * u[w])); y = (x[:int(0.30 * SR)] / abs(a) * 0.30); y[-2000:] *= np.linspace(1, 0, 2000); wavfile.write(OUT + 'tooth.wav', SR, (np.clip(y, -1, 1) * 32767).astype(np.int16)); print('tooth', np.abs(y).max(), 'phase', float(np.angle(a)))
    h = space('studio', 0.0, 0.5); h = h / np.abs(h).max() * 0.8; save(h.astype(np.float32), OUT + 'room.mp3', '128k'); print('room', len(h) / SR)


PIECES = {}
def piece(f): PIECES[f.__name__.strip('_')] = f; return f
def curve(*p):
    x = [a for a, _ in p]; y = [b for _, b in p]; return lambda u: np.interp(u, x, y)
# ---------------------------------------------------------------------------------------------- the pieces
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pieces.py')).read())

if __name__ == '__main__':
    import time; man = {}; want = sys.argv[1:] or ['parts', *PIECES]; os.makedirs(OUT, exist_ok=True)
    if 'parts' in want: want.remove('parts'); parts()
    for n in want:
        t = time.time(); r = PIECES[n](); r = r if isinstance(r, list) else [r]                                   # a piece may come as several layers that belong together
        for q in r:
            x = q['x']; L = loud(x); x = master(x, q.get('lufs', -21), q.get('ceil', -1.5)) if not q.get('raw') else x; o = {'dur': round(len(x) / SR, 4)}
            if not q.get('loop') and not q.get('raw') and 'at' not in q: x = trim(x); o['dur'] = round(len(x) / SR, 4)
            if q.get('loop'): w = int(SR * 0.12); x = np.concatenate([x[-w:], x, x[:w]]); o['loop'] = [0.12, round(0.12 + q['loop'], 5)]
            for k in ('at', 'beat', 'marks'):
                if k in q: o[k] = q[k]
            name = q.get('name', n); save(x, OUT + name + '.mp3', q.get('rate', '112k')); o['file'] = name + '.mp3'; man[name] = o; print(f"{name:12s} {o['dur']:6.1f} s  was {L:5.1f} LUFS  peak {20*np.log10(np.abs(x).max()+1e-9):5.1f}  {os.path.getsize(OUT + name + '.mp3')//1024} kB  ({time.time()-t:.0f} s)", flush=True)
    import fcntl                                                                                              # several of these may be running
    with open(OUT + '.lock', 'w') as L: fcntl.flock(L, fcntl.LOCK_EX); old = json.load(open(OUT + 'music.json')) if os.path.exists(OUT + 'music.json') else {}; old.update(man); json.dump(old, open(OUT + 'music.json', 'w'), indent=0, sort_keys=True)
    os.path.exists(OUT + '.lock') and os.remove(OUT + '.lock')
