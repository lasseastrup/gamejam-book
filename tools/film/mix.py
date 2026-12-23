"""Everything that is heard, laid where it is seen. Times are seconds of the film.

    python mix.py <music.npy> <out.wav>
"""
import sys, json, subprocess, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../music')
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from players import space, master, loud, db
SR = 44100; A = HERE + '/../../game/assets/'; L = 95.0; N = int(L * SR); END = 91.4
def dec(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
new = lambda: np.zeros((N, 2), np.float32); U = np.arange(N) / SR
def lay(bus, x, t, gain=1.0, pan=0.0, fin=0.004, fout=0.02):
    x = x.copy(); a, b = int(fin * SR), int(fout * SR); x[:a] *= np.linspace(0, 1, a)[:, None]; b and x[-b:].__imul__(np.linspace(1, 0, min(b, len(x)))[:, None]) if b <= len(x) else None
    s = int(round(t * SR)); 
    if s < 0: x = x[-s:]; s = 0
    x = x[:max(0, N - s)]; th = (pan + 1) * np.pi / 4; g = np.array([np.cos(th), np.sin(th)]) * 1.414 * gain; bus[s:s + len(x)] += (x * g).astype(np.float32)
T = json.loads(subprocess.run(['node', '-e', "const {voices, POEM, AGAIN, F} = require('./times.js'); console.log(JSON.stringify({voices, POEM, AGAIN, ...F}))"], cwd=HERE, capture_output=True, text=True, check=True).stdout); POEM, AGAIN = T['POEM'], T['AGAIN']

# ---- voices
V, VH, W = new(), new(), new()                                  # near; in the hall; shouts on top of the orchestra
for id_, t, *r in T['voices']:
    own = f'{HERE}/lines/{id_}.mp3'; x = dec(own if os.path.exists(own) else A + f'voice/{id_}.mp3'); a, b = (r + [0, 1e9])[:2] if r else (0, 1e9); x = x[int(a * SR):int(min(b, len(x) / SR) * SR)]; lay(V, x, t, {'act1.card': 1.25, 'back.kid': 1.2}.get(id_, 1.0), fin=0.01, fout=0.06)
V *= db(np.interp(U, [28.25, 28.38, 29.3, 29.5], [0, 2.0, 2.0, 0])).astype(np.float32)[:, None]    # "on a pillow" is nearly a breath
# everybody: three words, one lamp each
import glob
who = sorted(f for f in glob.glob(HERE + '/voice/*.mp3') if 'laugh' not in f); rng = np.random.default_rng(5)
for i, f in enumerate(who):
    x = dec(f); m = gaussian_filter1d(np.abs(x).max(1), SR * 0.012); on = m > m.max() * 0.09; e = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); S = [[a, b] for a, b in zip(e[::2], e[1::2])]; J = []
    for a, b in S:
        if J and a - J[-1][1] < 0.09 * SR: J[-1][1] = b
        else: J.append([a, b])
    J = sorted(sorted(J, key=lambda s: s[0] - s[1])[:3]); assert len(J) == 3, (f, J); pan = -0.75 + 1.5 * ((i * 5) % len(who)) / (len(who) - 1)
    for k, ((a, b), t) in enumerate(zip(J, (59.20, 59.75, 60.30))):
        y = x[max(0, a - int(0.02 * SR)):min(b + int(0.05 * SR), a + int([0.52, 0.52, 1.0][k] * SR))]; name = os.path.basename(f)[:-4]; g = (0.255 + 0.04 * k) * (1.35 if name in ('kid', 'you', 'you_old', 'narrator') else 1.0); lay(VH, y, t - 0.02 + rng.uniform(-0.012, 0.022), g, pan, 0.004, 0.10)
for f, t, a, b, g, pan in [('p1.boo', 63.57, 0, 9, 1.5, 0.1), ('p3.kid.fox', 63.96, 0.62, 9, 1.35, 0.12), ('p2.dad.catch', 65.62, 0, 0.9, 1.0, 0.1), ('p2.kid', 70.00, 0.42, 9, 1.15, 0.05), ('p4.friends.go', 71.55, 0, 9, 0.95, 0.25), ('p1.laugh', 72.88, 0, 1.12, 0.75, 0.15)]:
    x = dec(A + f'voice/{f}.mp3'); lay(W, x[int(a * SR):int(min(b, len(x) / SR) * SR)], t + a, g, pan, 0.01, 0.08)
laugh = dec(HERE + '/voice/laugh.mp3'); lay(V, laugh[int(0.30 * SR):], 90.02, 0.62, 0.12, 0.01, 0.15)

# ---- paper
D = json.load(open(A + 'sound/sound.json')); tape = dec(A + 'sound/sound.mp3'); P, PH = new(), new()
def s(name, t, vol=1.0, i=0, top=None, pan=0.0, cut=None, rate=1.0, hall=0.12):
    """top: how far into the sound the moment is that has to fall on t"""
    a, d = D['shots'][name][i]; x = tape[int(a * SR):int((a + d) * SR)]
    if rate != 1: j = np.arange(int(len(x) / rate)) * rate; q = j.astype(int); q = np.minimum(q, len(x) - 2); x = x[q] * (1 - (j - q))[:, None].astype(np.float32) + x[q + 1] * (j - q)[:, None].astype(np.float32)
    t = t - (top or 0) / rate; x = x if cut is None else x[:max(1, int((cut - t) * SR))]; lay(P, x, t, vol, pan, 0.002, 0.10 if cut else 0.02); lay(PH, x, t, vol * hall, pan, 0.002, 0.10 if cut else 0.02)
s('gust', 9.50, 0.55, cut=12.2); s('strain', 9.95, 0.45, 1); s('leaf', 10.35, 0.8, 2, pan=-0.2); s('fan', 10.45, 0.35); s('settle', 11.22, 0.8, 1, top=0.2)
# the first page: everything that can be heard of it in the game (first.js), at the same words
LOOSE, last = set('settle leaf riffle ratchet rise fall whoosh catch strain splash breathin breathout gull bump'.split()), {}
def game(name, t, vol, rate=1.0, pan=0.0):
    n = len(D['shots'][name]); i = int(rng.integers(n)); i = (i + 1) % n if last.get(name) == i else i; last[name] = i; l = name in LOOSE; s(name, t, 1.15 * vol * (rng.uniform(0.9, 1.1) if l else 1), i, pan=pan, rate=rate * (rng.uniform(0.96, 1.04) if l else 1))
def moves(k, t, g=1.0): [game(n, t + d, v * g, r, T['SIDE'][k]) for d, n, v, r in T['NOISE'][k]]
[game(n, t + POEM, v, r, p) for t, n, v, r, p in T['HEARD']]; [moves(k, t + POEM) for t, k in T['TURNS']]; s('gull', 19.55, 1.5, 0, pan=-0.3)
for i, t in enumerate(T['ALL']): game('fan', t + AGAIN, 0.40 + 0.08 * i, 1.1); game('bump', t + AGAIN, 0.34 + 0.08 * i); game('leaf', t + AGAIN + 0.05, 0.30 + 0.05 * i, 1.3, -0.3)
moves('shed', T['ALL'][2] + AGAIN + 0.9); s('birds', T['ALL'][2] + AGAIN + 0.9, 0.7, cut=51.0, hall=0.3)
# the red roll: how far along its line it is (RUN in first.js)
RUN = [(0, 0.30), (0.9, 0.36), (1.9, 0.52), (2.7, 0.80), (3.55, 0.937), (4.75, 1.854), (5.4, 2.302), (6, 2.686), (7.25, 4.412), (8.1, 4.768), (9.1, 5.76), (9.8, 6.239), (10.6, 6.659), (11.6, 7.02), (12.9, 7.448), (13.45, 8.109), (14.45, 8.119), (15.2, 8.562), (16.35, 9.482), (17, 9.87), (17.75, 10.244), (18.7, 10.434), (99, 10.434)]
from scipy.interpolate import PchipInterpolator
from scipy.signal import butter, sosfilt
q = np.clip(PchipInterpolator(*zip(*RUN)).derivative()(np.clip(U - POEM, 0, 99)) * 0.55 / 1.5, 0, 1) ** 0.75 * ((U > POEM) & (U < POEM + 19.5)); q = np.interp(U, U[::441], gaussian_filter1d(q[::441], 4)); d = D['loops']['rub']; x = dec(A + 'sound/rub.mp3')[int(d['loop'][0] * SR):int(d['loop'][1] * SR)]; x = sosfilt(butter(1, 5200, fs=SR, output='sos'), x, axis=0); P += (x[np.arange(N) % len(x)] * (q * 0.62 * d['gain'])[:, None]).astype(np.float32)
def clicks(first, page, times, vol, pan=0.0, rate=1.0): [s('ratchet', first + t - page, vol * (0.8 + 0.4 * k / len(times)), (k * 3) % 11, top=0.02, pan=pan, rate=rate + 0.01 * k) for k, t in enumerate(times)]   # the clip's first second, in the film and on its page; when it clicks there
# the page turns into the first chapter, and a tab spreads its fan
s('leaf', 33.98, 0.9, 0, pan=0.15); s('gust', 33.75, 0.45, cut=35.5); s('bump', 35.1, 0.8, top=0.03); s('settle', 35.12, 0.7, 4, top=0.2)
clicks(34.98, 0, [0.72 * (k / 13) ** 0.85 for k in range(14)], 0.17, 0.2); s('fan', 34.95, 0.55)
# ?  a tab again, and the fern uncurls
clicks(37.7, 2.87, [2.95, 3.05, 3.12, 3.22, 3.28, 3.38, 3.45, 3.55, 3.68, 4.10], 0.15, 0.1); s('strain', 38.25, 0.4, 0, cut=39.7); s('fan', 38.46, 0.4)
# .  a strip winds itself up
clicks(39.8, 6.63, [6.75, 6.88, 6.98, 7.05, 7.12, 7.22, 7.28, 7.35, 7.42, 7.48, 7.52, 7.58, 7.65, 7.72, 7.78, 7.82, 7.88, 7.95, 8.02, 8.08, 8.15, 8.25], 0.16, 0.1, 1.1); s('knock', 41.52, 0.32, 0); s('settle', 41.54, 0.5, 2, top=0.2)
# ,  somebody small pulls the ribbon off its roll
clicks(41.9, 15.2, [15.35, 15.45, 15.58, 15.68, 15.78, 15.88, 15.98, 16.08, 16.18, 16.28, 16.38, 16.45, 16.55, 16.68, 16.78, 16.88, 17.02, 17.18], 0.13, 0.25); s('strain', 42.1, 0.35, 1, pan=0.25, cut=44.1)
s('heart', 56.6, 0.9, hall=0.05); s('heart', 57.95, 1.1, hall=0.05, cut=59.05)
[s('switch', t, 0.9, k % 2, top=0.06, pan=p) for k, (t, p) in enumerate([(59.20, -0.5), (59.75, 0), (60.30, 0.5)])]
s('gust', 62.15, 0.8, top=1.19, cut=62.5); s('plunge', 62.30, 1.1, top=0.06, cut=63.27); s('gull', 59.2, 2.0, 0, pan=-0.5, cut=62.3)
s('whoosh', 63.55, 1.6, 1, top=0.23); s('boo', 63.65, 0.9, top=0.1); s('leaf', 64.75, 1.2, 1, top=0.38); s('fan', 64.62, 0.5, cut=65.6); s('rise', 64.92, 1.6, 2, top=0.26)
s('rise', 65.72, 1.8, 1, top=0.15); s('whoosh', 66.05, 1.2, 2, top=0.34, cut=68.05); s('laughs', 66.35, 1.8, cut=68.05, hall=0.4); s('leaf', 67.95, 1.2, 2, pan=0.2); s('whoosh', 68.42, 1.5, 0, top=0.41, cut=69.25); s('strain', 68.1, 0.4, 2, cut=69.25); s('settle', 69.17, 0.7, 1, top=0.2, cut=69.6)
[(s('settle', 69.30 + 0.1 * k, 0.45, k % 6, top=0.2, pan=-0.6 + 0.15 * k, cut=70.6), s('bump', 69.27 + 0.1 * k, 0.35, rate=1.2 + 0.06 * k, pan=-0.6 + 0.15 * k, cut=70.6)) for k in range(9)]
s('rise', 70.62, 2.0, 0, top=0.29, cut=71.65); s('whoosh', 71.95, 1.6, 2, top=0.34, cut=72.85); s('splash', 72.45, 1.3, 0, top=0.06, cut=72.95); s('strain', 72.9, 0.35, 0, cut=74.05); s('fan', 74.05, 0.9); s('bump', 74.05, 0.9, top=0.03)
s('laughs', 73.6, 3.2, cut=76.0, hall=0.3); s('leaf', 75.2, 1.0, 2); s('gust', 75.25, 1.0, top=0.4, cut=76.50); s('shut', 76.46, 1.7, top=0.31, hall=0.35)
s('birds', 77.2, 0.8, hall=0.3); s('feet', 80.35, 2.0, pan=-0.35, hall=0.2); s('breathin', 84.6, 1.6, 1, cut=86.1)
s('gust', 86.75, 0.7, cut=89.5); s('strain', 87.0, 0.4, 1); s('leaf', 87.15, 1.0, 2, pan=-0.2); s('settle', 88.18, 0.8, 1, top=0.2); s('fan', 87.72, 0.5, rate=1.3, pan=-0.3); [s('ratchet', 87.95 + 0.075 * k, 0.40, (k * 4) % 11, rate=0.8 + 0.06 * k, pan=-0.3 + 0.08 * k) for k in range(12)]; [s('bump', 87.85 + 0.15 * k, 0.45, rate=1.2 + 0.07 * k, pan=[-0.3, -0.35, -0.2, 0.0, 0.35, 0.45, 0.3, 0.1][k]) for k in range(8)]; s('bell', 88.42, 0.6, 1, pan=0.35); s('whoosh', 88.55, 0.9, 1, top=0.23); s('settle', 89.05, 0.9, 3, top=0.2)
for i, t in enumerate((90.42, 90.72, 91.02)): s('fan', t, 0.45 + 0.1 * i, rate=1.15, cut=91.4); s('bump', t, 0.55 + 0.1 * i, top=0.03, cut=91.4)

# ---- the air in the room. [(second, how much)]
R = new()
AIR = {'birds': [(0, 0), (1, 1.0), (10, 0.9), (11.5, 0.8), (18.6, 0.8), (19.3, 0.3), (21.4, 0.3), (22.3, 0), (25.8, 0), (27, 0.4), (28.4, 0.4), (30.5, 0.8), (34, 0.7), (35.1, 0.5), (43.9, 0.4), (44.15, 0.8), (50.5, 0.8), (51.0, 0), (69.2, 0), (69.3, 0.8), (70.4, 0.8), (70.5, 0), (77, 0), (78, 1.0), (91.38, 0.9), (91.42, 0)],
       'clock': [(0, 0), (1, 0.9), (10, 0.8), (11.5, 0.6), (21.6, 0.6), (22.4, 1.1), (25.8, 1.1), (27.4, 0.6), (33.5, 0.5), (41.9, 0.4), (44.1, 0.5), (51, 0.6), (52, 0.8), (58.9, 0.8), (59.1, 0), (77, 0), (77.8, 0.9), (87, 0.9), (87.6, 0.2), (91.38, 0.3), (91.42, 0)],
       'sea': [(18.4, 0), (19.2, 0.85), (20.4, 0.85), (21.4, 0.25), (22.3, 0), (60.80, 0), (60.9, 2.0), (63.2, 1.6), (63.28, 0), (71.62, 0), (71.70, 1.7), (72.82, 1.7), (72.88, 0)],
       'crickets': [(21.4, 0), (22.6, 0.9), (25.6, 0.9), (26.8, 0), (53.5, 0), (55.5, 0.7), (58.9, 0.7), (59.1, 0), (64.42, 0), (64.5, 0.9), (65.6, 0.9), (65.68, 0)], 'leaves': [(37.68, 0), (37.76, 0.8), (39.7, 0.7), (39.82, 0)], 'neon': [(59.18, 0), (59.3, 0.7), (60.3, 1.4), (60.84, 1.6), (60.9, 0)], 'air': [(0, 0.35), (76.4, 0.35), (76.45, 0), (77, 0.35), (91.38, 0.35), (91.42, 0)]}
for k, K in AIR.items():
    d = D['loops'][k]; x = dec(A + f'sound/{k}.mp3'); a, b = int(d['loop'][0] * SR), int(d['loop'][1] * SR); x = x[a:b]; q = np.arange(N) % len(x); g = np.interp(U, [p for p, _ in K], [v for _, v in K]) * d['gain'] * 2.2; R += x[q] * g[:, None].astype(np.float32)

# ---- music, and who gives way to whom
M = np.load(sys.argv[1]); M = np.pad(M, ((0, max(0, N - len(M))), (0, 0)))[:N].astype(np.float32); M[int(92.0 * SR):int(93.4 * SR)] *= np.linspace(1, 0, int(93.4 * SR) - int(92.0 * SR))[:, None]; M[int(93.4 * SR):] = 0
q = np.load(sys.argv[1].replace('.npy', '-coda.npy')); a = int(92.55 * SR); q = q[:N - a]; M[a:a + len(q)] += q
# the soft pages of the music come up, so that a telephone can hear them too; the loud ones stay
M *= db(np.interp(U, [0, 7.8, 8.4, 10, 11.0, 21, 22.5, 26.5, 28, 34.0, 35.1, 37.6, 37.85, 43.9, 44.4, 48.8, 49.3, 51, 53, 58.8, 59.3, 60.8, 76.3, 77.0, 86.0, 87.1, 89.0, 89.6, 94], [10, 10, 4, 3, 3, 3, 5, 5, 4, 3, 0, 0, 6, 6, 5, 5, 3, 5, 7, 6, 2, 0.5, 0.5, 9, 8, 3, 0, 6, 6])).astype(np.float32)[:, None]
def presence(x, up=0.05, down=0.30):
    e = maximum_filter1d(np.abs(x).max(1)[::44], int(0.10 * SR / 44)); e = np.clip((20 * np.log10(e + 1e-6) + 38) / 14, 0, 1); y = np.zeros_like(e); v = 0.0; a, b = 1 - np.exp(-44 / SR / up), 1 - np.exp(-44 / SR / down)
    for i, q in enumerate(e): v += (q - v) * (a if q > v else b); y[i] = v
    return np.interp(np.arange(N), np.arange(len(y)) * 44, y)
say, call = presence(V), presence(W)
def slow(x, w=0.45): q = np.sqrt(gaussian_filter1d((x.astype(np.float64) ** 2).mean(1)[::441], w * 100 / 2) + 1e-12); return 20 * np.log10(np.interp(np.arange(N), np.arange(len(q)) * 441, q))
# whoever speaks stays well above the music, however softly they do it (least where it runs up to the bang)
more = np.clip(slow(M) - 6.5 - (slow(V, 0.8) - np.interp(U, [0, 26.7, 27.7, 29.3, 30.3, 94], [7, 7, 11, 11, 7, 7])), 0, 12) * np.clip(say * 1.3, 0, 1); more = np.interp(np.arange(N), np.arange(0, N, 441), gaussian_filter1d(maximum_filter1d(more[::441], 25), 16))
duck = db(-6.5 * say - 3.2 * call - more).astype(np.float32)[:, None]
def room(x, name, k): h = space(name, 0.0, 0.5); return np.stack([fftconvolve(x.mean(1), h[:, c])[:N] for c in (0, 1)], 1).astype(np.float32) * k
voice = V * db(1.5) + room(V, 'studio', 0.16) + VH * db(0.5) + room(VH, 'hall', 0.55) + W * db(3.0) + room(W, 'hall', 0.22)
paper = P * db(1.5) + room(PH, 'hall', 0.9)
x = voice + paper * db(-2.5 * say)[:, None].astype(np.float32) + R * db(-3 * say)[:, None].astype(np.float32) + M * db(0.5) * duck
x[int(76.95 * SR):int(77.0 * SR)] *= np.linspace(1, 0.4, int(77.0 * SR) - int(76.95 * SR))[:, None].astype(np.float32)
def rms(y, a, b): return 20 * np.log10(np.sqrt((y[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-7)
print('   t   voice  music  paper    all'); [print(f'{a:5.1f} {rms(voice, a, a + 2):6.1f} {rms(M * duck, a, a + 2):6.1f} {rms(paper + R, a, a + 2):6.1f} {rms(x, a, a + 2):6.1f}') for a in range(0, 94, 2)]
print('before %.1f LUFS, peak %.1f' % (loud(x), 20 * np.log10(np.abs(x).max()))); y = master(x, -15.5, -1.2); y[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]; print('after %.1f LUFS, peak %.1f' % (loud(y), 20 * np.log10(np.abs(y).max())))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', sys.argv[2]], input=y.astype(np.float32).tobytes(), check=True)
