"""The players: a small sampler that lets recorded musicians perform a score.

The recordings are Versilian Studios Chamber Orchestra 2, Community Edition, and the FreePats
accordion and guitar, all CC0. They are not in this repository: put them in $PLAYERS.

What makes it sound played rather than triggered:
  - every recording is measured once: where the note really starts, how loud it is, how far off pitch
  - a note's loudness is a curve, and both dynamic layers follow it, so a swell changes colour too
  - slow instruments start early, so that they arrive on the beat
  - notes that touch are bowed or breathed into each other
  - nobody is exactly in time or exactly in tune, and everybody sits somewhere in the room
"""
import os, re, json, glob, zlib, warnings
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt, sosfiltfilt

warnings.filterwarnings('ignore')
SR = 44100
HOME = os.environ.get('PLAYERS', '/tmp/claude-0/s/766114618580/scratchpad/sfz/ins')
VS = HOME + '/VSCO-2-CE-1.1.0/'
MEAS = os.environ.get('PLAYERS_CACHE', HOME + '/measured.json')
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
db = lambda x: 10 ** (x / 20)


def parse(path):
    t = re.sub(r'//.*', '', open(path, errors='replace').read())
    base, g, h, out = '', {}, {}, []
    for m in re.finditer(r'<(\w+)>([^<]*)', t):
        k = m[1]; o = {a: v.strip() for a, v in re.findall(r'(\w+)=(.*?)(?=\s+\w+=|\s*$)', m[2], re.M | re.S)}
        if k == 'control': base = o.get('default_path', base)
        elif k == 'global': g = o
        elif k == 'group': h = o
        elif k == 'region': out.append({**g, **h, **o, 'sample': (base + o.get('sample', h.get('sample', ''))).replace('\\', '/')})
    return out


def key(v):
    if re.fullmatch(r'-?\d+', v): return int(v)
    m = re.fullmatch(r'([a-gA-G])([#b]?)(-?\d+)', v); return {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}[m[1].lower()] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


_raw = {}
def read(path):
    if path not in _raw:
        sr, x = wavfile.read(path); k = {np.dtype('int16'): 32768.0, np.dtype('int32'): 2147483648.0, np.dtype('uint8'): 128.0}.get(x.dtype, 1.0)
        x = x.astype(np.float32) / k
        if x.ndim == 1: x = np.stack([x, x], 1)
        if sr != SR:
            from math import gcd; q = gcd(sr, SR); x = resample_poly(x, SR // q, sr // q, axis=0).astype(np.float32)
        if len(_raw) > 260: _raw.clear()
        _raw[path] = x
    return _raw[path]


def pitch(x, want):
    """how many cents a recording is off, by the phase of its own partials"""
    m = x.mean(1); n = min(len(m), SR * 2); a = m[:n] * np.hanning(n); N = 1 << 19; S = np.abs(np.fft.rfft(a, N)); f = np.fft.rfftfreq(N, 1 / SR); f0 = hz(want); best = []
    for h in (1, 2, 3, 4):
        lo, hi = np.searchsorted(f, [f0 * h * 2 ** (-0.6 / 12), f0 * h * 2 ** (0.6 / 12)])
        if hi >= len(S) or hi - lo < 3: break
        i = lo + int(np.argmax(S[lo:hi])); w = S[max(lo, i - 40):i + 41]; ff = f[max(lo, i - 40):i + 41]; c = float((w ** 2 * ff).sum() / (w ** 2).sum()); best.append((1200 * np.log2(c / (f0 * h)), float(S[i])))
    if not best: return 0.0
    c, w = np.array(best).T; o = np.argsort(c); cw = np.cumsum(w[o]); return float(c[o][np.searchsorted(cw, cw[-1] / 2)])


_m = json.load(open(MEAS)) if os.path.exists(MEAS) else {}
def measure(path, k):
    q = os.path.relpath(path, HOME) + f'@{k}'
    if q not in _m:
        x = read(path); m = np.abs(x).max(1); w = int(SR * 0.004); e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(w) / w, 'same')); pk = e.max() + 1e-9
        on = int(np.argmax(e > pk * 0.05)); on = max(0, on - int(SR * 0.004)); body = e[on:on + int(SR * 2.5)]; lev = float(np.sqrt(np.mean(body[: int(SR * 0.9)] ** 2)) + 1e-9)
        s = np.convolve(body, np.ones(int(SR * .03)) / int(SR * .03), 'same'); ref = np.percentile(s[: int(SR * 0.9)], 80); at = int(np.argmax(s > ref * 0.6)); tail = int(np.argmax(e[::-1] > pk * 0.012)); end = len(x) - tail
        _m[q] = dict(on=on, end=int(end), lev=lev, peak=float(m.max()), at=at / SR, cents=round(pitch(x[on + int(SR * 0.05):], k), 1))
    return _m[q]


def keep():
    t = MEAS + f'.{os.getpid()}'; json.dump(_m, open(t, 'w')); os.replace(t, MEAS)


class Player:
    """sfz: the recordings. kind: 'hold' (bowed, blown) or 'hit' (plucked, struck, left to ring)"""
    def __init__(self, sfz, kind='hold', pan=0.0, width=0.6, send=0.3, gain=0.0, early=0.0, rel=0.22, bright=0.0, off=0, detune=3.0, lag=0.55, spread=0.009, layers=None, pick=None, solo=False):
        R = parse(sfz if os.path.isabs(sfz) else VS + sfz + '.sfz'); self.dir = os.path.dirname(sfz) + '/' if os.path.isabs(sfz) else VS; self.kind = kind; self.pan, self.width, self.send, self.gain, self.early, self.rel, self.bright, self.off, self.detune, self.lag, self.spread, self.solo = pan, width, send, gain, early, rel, bright, off, detune, lag, spread, solo; self.z = {}; self.rr = {}
        for r in R:
            p = self.dir + r['sample']
            if not os.path.exists(p) or (pick and not re.search(pick, p)): continue
            kc = key(r.get('pitch_keycenter', r.get('key', r.get('lokey', '60')))); self.z.setdefault(kc, {}).setdefault(int(r.get('lovel', 0)), []).append(p)
        if not self.z: raise SystemExit('no recordings for ' + sfz)
        self.keys = np.array(sorted(self.z)); self.rng = np.random.default_rng(zlib.crc32(sfz.encode()))

    def feel(self, t):
        """everybody pushes and drags a little, slowly, each in their own way"""
        if not hasattr(self, 'ph'): self.ph = self.rng.uniform(0, 6.28, 3)
        a, b, c = self.ph; return self.spread * (1.1 * np.sin(t / 1.37 + a) + 0.8 * np.sin(t / 0.61 + b) + 0.5 * np.sin(t / 2.9 + c))

    def layers(self, m):
        k = int(self.keys[np.argmin(np.abs(self.keys - m - 0.2))]); return k, [self.z[k][v] for v in sorted(self.z[k])]

    def take(self, files, tag):
        i = self.rr.get(tag, 0); self.rr[tag] = i + 1; return files[i % len(files)]

    def stretch(self, x, n):
        """a held note longer than the recording: walk about in the middle of it"""
        if len(x) >= n: return x[:n]
        a, b = int(len(x) * 0.30), int(len(x) * 0.80); f = int(SR * 0.35); out = np.zeros((n + f * 2, 2), np.float32); L = b; out[:b] = x[:b]; w = np.linspace(0, 1, f, dtype=np.float32)[:, None]
        while L < n:
            s = a + int(self.rng.integers(0, max(1, (b - a) // 3))); seg = x[s:b]; out[L - f:L] *= np.sqrt(1 - w); q = seg.copy(); q[:f] *= np.sqrt(w); e = min(len(q), len(out) - (L - f)); out[L - f:L - f + e] += q[:e]; L += len(seg) - f
        return out[:n]

    def note(self, bus, t, m, d, dyn=0.5, soft=False, rel=None, bend=0.0):
        """dyn: 0..1, or a function of how far the note has come (0..1). soft: slurred from the last one"""
        f = dyn if callable(dyn) else (lambda u, v=dyn: np.full_like(u, v)); rel = self.rel if rel is None else rel; k, L = self.layers(m); hold = self.kind == 'hold'; r = self.rng; t = t + self.feel(t); lean = float(np.clip(r.normal(0, 0.028), -0.06, 0.06)); g0 = f; f = lambda u: g0(u) + lean
        n = int((d + (rel * 5 if hold else 9.0)) * SR); jitter = r.normal(0, self.spread); cents = r.normal(0, self.detune) + bend; mid = float(np.mean(f(np.linspace(0, 1, 9)))); V = [(0, 1.0)]
        if len(L) > 1:                                    # which layers, and how much of each, as the loudness moves
            u = np.clip(np.arange(n) / max(1, d * SR), 0, 1) if hold else None; q = np.clip(f(u), 0, 1) if hold else mid; edges = np.linspace(0.30, 0.86, len(L) - 1 + 1)[:len(L) - 1] if len(L) > 2 else [0.56]; V = []
            for i in range(len(L)):
                lo = 1.0 if i == 0 else _s((q - edges[i - 1] + 0.16) / 0.32); hi = 0.0 if i == len(L) - 1 else _s((q - edges[i] + 0.16) / 0.32); w = np.sqrt(np.clip(lo * (1 - hi), 0, 1))
                if np.max(w) > 0.02: V.append((i, w))
        out = np.zeros((n, 2), np.float32); at = 0.0
        for i, w in V:
            p = self.take(L[i], (k, i)); me = measure(p, k); x = read(p); ratio = 2 ** ((m - k) / 12 + (cents - np.clip(me['cents'], -45, 45)) / 1200); s = me['on'] + (int(SR * min(0.12, me['at'] * 0.7)) if soft and hold else 0); need = int(n * ratio) + 4; y = x[s:me['end'] if hold else min(len(x), me['end'] + 4000)]
            y = self.stretch(y, need) if hold else y[:need]; j = np.arange(min(n, int((len(y) - 2) / ratio))) * ratio; a = j.astype(int); fr = (j - a)[:, None].astype(np.float32); z = y[a] * (1 - fr) + y[a + 1] * fr
            lev = 0.09 / me['lev'] if hold else 0.30 / me['peak']; ww = w[:len(z), None] if np.ndim(w) else w
            if not hold: q0 = min(len(z), int(SR * 0.09)); z = z.copy(); z[-q0:] *= np.linspace(1, 0, q0, dtype=np.float32)[:, None]
            out[:len(z)] += z * lev * ww; at = max(at, me['at'] / ratio)
        u = np.clip(np.arange(n) / max(1, d * SR), 0, 1); g = db(-30 + 30 * np.clip(f(u) if hold else np.full(n, mid), 0, 1.15)).astype(np.float32)
        fi = int(SR * (0.055 if soft else 0.012 if hold else 0.001)); g[:fi] *= np.linspace(0, 1, fi, dtype=np.float32) ** (0.7 if soft else 1); e = int(d * SR)
        if hold: g[e:] *= np.exp(-np.arange(n - e) / (rel * SR)).astype(np.float32)
        elif rel is not None and e < n and self.rel < 5: g[e:] *= np.exp(-np.arange(n - e) / (self.rel * SR)).astype(np.float32)
        fo = min(n, int(SR * 0.03)); g[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32); out *= g[:, None] * db(self.gain); lead = self.early + (min(0.16, at * self.lag) if hold and not soft else 0.02 if soft else 0)
        bus.add(out, t - lead + jitter, self)


def _s(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


# Rooms with walls. Sound goes round a room by mirrors: every wall shows the player again, further off and
# duller. Two microphones, 17 cm apart, hear all of them. (size in metres; how much each band survives a wall)
SPACE = {
    'hall':   dict(size=(25.0, 17.5, 11.5), mic=(12.3, 4.6, 3.1), rt=(2.1, 1.95, 1.75, 1.45, 1.05, 0.62), scale=1.0, wet=0.80),
    'studio': dict(size=(10.4, 7.9, 4.6), mic=(5.1, 2.2, 1.8), rt=(0.95, 0.85, 0.78, 0.70, 0.58, 0.42), scale=0.45, wet=0.55),
    'room':   dict(size=(5.3, 4.2, 2.6), mic=(2.5, 1.05, 1.35), rt=(0.55, 0.48, 0.42, 0.38, 0.33, 0.26), scale=0.22, wet=0.42),
}
BANDS = [(0, 220), (220, 550), (550, 1400), (1400, 3400), (3400, 7500), (7500, 20000)]
_ir = {}
def space(name, x, y):
    """what a player at x (-1 left .. 1 right), y (0 near .. 1 far) sends round the room, without the straight line to you"""
    k = (name, round(x, 2), round(y, 2)); f = os.path.join(os.path.dirname(MEAS), f'ir-{name}-{k[1]:+.2f}-{k[2]:.2f}.npy')
    if k in _ir: return _ir[k]
    if os.path.exists(f): _ir[k] = np.load(f); return _ir[k]
    S = SPACE[name]; L = np.array(S['size']); mic = np.array(S['mic']); r = np.random.default_rng(zlib.crc32(repr(k).encode())); src = np.array([np.clip(mic[0] + x * L[0] * 0.40, 0.4, L[0] - 0.4), np.clip(mic[1] + (0.14 + 0.42 * y) * L[1], 0.5, L[1] - 0.5), 1.25 if L[2] < 8 else 1.6]); c = 343.0; V = L.prod(); A = 2 * (L[0] * L[1] + L[1] * L[2] + L[0] * L[2]); T = max(S['rt']); n = int(SR * T * 1.15); R = c * T * 1.15; m = np.ceil(R / (2 * L)).astype(int)
    G = np.stack(np.meshgrid(*[np.arange(-q, q + 1) for q in m], indexing='ij'), -1).reshape(-1, 3); out = np.zeros((n, 2)); acc = np.zeros((len(BANDS), n, 2)); d0 = np.linalg.norm(src - mic)
    for p in np.ndindex(2, 2, 2):
        p = np.array(p); pos = (1 - 2 * p) * src + 2 * G * L; hits = np.abs(G - p) + np.abs(G); order = hits.sum(1); pos = pos + r.uniform(-1, 1, pos.shape) * 0.11 * np.minimum(order, 6)[:, None] ** 0.7
        for ch, sx in enumerate((-1, 1)):
            v = pos - (mic + np.array([sx * 0.085, 0, 0])); d = np.linalg.norm(v, axis=1); ok = (d < R) & (order > 0); q = (d[ok] / c * SR).astype(int); ang = np.array([sx * 0.819, 0.574, 0]); face = 0.55 + 0.45 * (v[ok] @ ang) / d[ok]; w = d0 / d[ok] * face; o = order[ok]; good = q < n
            for b in range(len(BANDS)):
                mfp = 4 * V / A; al = 1 - np.exp(-6.9078 * 2 * mfp / (c * S['rt'][b])); np.add.at(acc[b, :, ch], q[good], (w * np.sqrt(np.maximum(1e-6, 1 - al)) ** o * r.choice([1, 1, 1, -1], len(o)))[good])
    for b, (lo, hi) in enumerate(BANDS): z = acc[b]; out += sosfiltfilt(butter(2, hi, 'low', fs=SR, output='sos'), z, axis=0) if lo == 0 else sosfiltfilt(butter(2, [lo, min(hi, SR / 2 - 200)], 'band', fs=SR, output='sos'), z, axis=0)
    out = (out / np.sqrt((out ** 2).sum(0).mean()) * 0.85).astype(np.float32); f0 = int(SR * 0.05); out[-f0:] *= np.linspace(1, 0, f0)[:, None]; t = f + f'.{os.getpid()}.npy'; np.save(t, out); os.replace(t, f); _ir[k] = out; return out


class Bus:
    """a place to play in"""
    def __init__(self, dur, tail=3.5): self.n = int((dur + tail) * SR); self.dur = dur; self.pre = int(SR * 0.5); self.dry = np.zeros((self.n + self.pre, 2), np.float32); self.seat = {}
    def add(self, x, t, pl=None, pan=None, send=None, gain=0.0):
        pan = (pl.pan if pl else 0) if pan is None else pan; send = (pl.send if pl else 0.3) if send is None else send; w = pl.width if pl else 1.0; s = self.pre + int(round(t * SR))
        if s < 0: x = x[-s:]; s = 0
        x = x[:max(0, len(self.dry) - s)]
        if not len(x): return
        mid, side = x.mean(1), (x[:, 0] - x[:, 1]) * 0.5 * w; a = (pan + 1) * np.pi / 4; q = db(gain); self.dry[s:s + len(x), 0] += (mid + side) * np.cos(a) * 1.414 * q; self.dry[s:s + len(x), 1] += (mid - side) * np.sin(a) * 1.414 * q
        k = (round(pan * 5) / 5, round(min(1, send * 1.7) * 4) / 4); b = self.seat.setdefault(k, np.zeros(len(self.dry), np.float32)); b[s:s + len(x)] += mid * q * send

    def done(self, room=1.0, at='hall', low=50, hi=0.0, loop=None, wide=0.72, long=1.0):
        """the room, then a gentle hand on the whole. loop: seconds; the ringing of the end is laid under the beginning"""
        w = np.zeros_like(self.dry); k = SPACE[at]['wet'] * 2.0 * room
        for (px, py), b in self.seat.items(): h = space(at, px, py); w += np.stack([fftconvolve(b, h[:, c])[:len(w)] for c in (0, 1)], 1).astype(np.float32) * k
        x = self.dry + w; x = sosfilt(butter(2, low, 'high', fs=SR, output='sos'), x, axis=0)
        m, d = x.mean(1), (x[:, 0] - x[:, 1]) / 2; d = sosfilt(butter(1, 220, 'high', fs=SR, output='sos'), d) * wide; x = np.stack([m + d, m - d], 1)
        if hi: s = butter(1, 5200, 'high', fs=SR, output='sos'); x = x + sosfilt(s, x, axis=0) * (db(hi) - 1)
        if loop:
            N = int(round(loop * SR)); y = x[self.pre:self.pre + N].copy(); r = x[self.pre + N:]
            for k in range(0, len(r), N): q = r[k:k + N]; y[:len(q)] += q
            y[-self.pre:] += x[:self.pre]; return y.astype(np.float32)
        return x[self.pre:].astype(np.float32)


def loud(x):
    """integrated loudness, near enough to LUFS"""
    s = sosfilt(butter(2, 60, 'high', fs=SR, output='sos'), x, axis=0); s = s + sosfilt(butter(1, 1700, 'high', fs=SR, output='sos'), s, axis=0) * 0.58; b = int(SR * 0.4); e = np.array([np.mean(s[i:i + b] ** 2) * 2 for i in range(0, max(1, len(s) - b), b // 2)]); L = 10 * np.log10(e + 1e-12) - 0.691; q = L[L > -60]; q = q[q > np.mean(q) - 10] if len(q) else np.array([-70.0]); return float(10 * np.log10(np.mean(10 ** (q / 10))))


def master(x, target=-20.0, ceil=-1.5):
    x = x * db(target - loud(x)); pk = np.abs(x).max(1); c = db(ceil)
    if pk.max() > c:                                                     # a soft, slow limiter: nothing pumps
        from scipy.ndimage import maximum_filter1d, gaussian_filter1d; g = np.minimum(1, c / np.maximum(maximum_filter1d(pk, int(SR * 0.02)), 1e-9)); x = x * gaussian_filter1d(g, SR * 0.006)[:, None]; x = np.clip(x, -c, c)
    return x.astype(np.float32)


def trim(x, floor=-58):
    """no dead air after the last of it"""
    e = np.abs(x).max(1); n = len(e) - int(np.argmax(e[::-1] > db(floor))); n = min(len(x), n + int(SR * 0.15)); x = x[:n].copy(); f = min(n, int(SR * 0.4)); x[-f:] *= (np.linspace(1, 0, f) ** 1.5)[:, None]; return x


def save(x, path, rate='112k'):
    import subprocess; os.makedirs(os.path.dirname(path), exist_ok=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-joint_stereo', '1', path], input=x.astype(np.float32).tobytes(), check=True)
