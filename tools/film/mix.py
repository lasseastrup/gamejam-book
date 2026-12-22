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
T = json.loads(subprocess.run(['node', '-e', "console.log(JSON.stringify(require('./times.js').voices))"], cwd=HERE, capture_output=True, text=True, check=True).stdout)

# ---- voices
V, VH, W = new(), new(), new()                                  # near; in the hall; shouts on top of the orchestra
for id_, t, *r in T:
    x = dec(A + f'voice/{id_}.mp3'); a, b = (r + [0, 1e9])[:2] if r else (0, 1e9); x = x[int(a * SR):int(min(b, len(x) / SR) * SR)]; lay(V, x, t, {'act1.card': 1.25, 'back.kid': 1.2, 'back.fox': 1.3, 'p13.person.yes': 1.3, 'p13.you.ask': 1.15}.get(id_, 1.0), fin=0.01, fout=0.06)
V *= db(np.interp(U, [27.55, 27.68, 28.6, 28.8], [0, 2.0, 2.0, 0])).astype(np.float32)[:, None]    # "on a pillow" is nearly a breath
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
for f, t, a, b, g, pan in [('p1.boo', 63.50, 0, 9, 1.5, 0.1), ('p3.kid.fox', 64.17, 0.62, 9, 1.35, 0.12), ('p2.kid', 70.00, 0.42, 9, 1.15, 0.05), ('p8.kid', 71.07, 0.55, 9, 1.15, 0.0), ('p12.gk', 72.86, 0, 9, 1.25, -0.05), ('p10.kid', 73.35, 0.9, 9, 0.75, 0.3), ('p12.you.shout', 73.55, 0, 9, 0.9, -0.3), ('p1.laugh', 65.9, 0, 1.3, 0.55, 0.4)]:
    x = dec(A + f'voice/{f}.mp3'); lay(W, x[int(a * SR):int(min(b, len(x) / SR) * SR)], t + a, g, pan, 0.01, 0.08)
laugh = dec(HERE + '/voice/laugh.mp3'); lay(V, laugh[int(0.30 * SR):], 90.02, 0.62, 0.12, 0.01, 0.15)

# ---- paper
D = json.load(open(A + 'sound/sound.json')); tape = dec(A + 'sound/sound.mp3'); P, PH = new(), new()
def s(name, t, vol=1.0, i=0, top=None, pan=0.0, cut=None, rate=1.0, hall=0.12):
    """top: how far into the sound the moment is that has to fall on t"""
    a, d = D['shots'][name][i]; x = tape[int(a * SR):int((a + d) * SR)]
    if rate != 1: j = np.arange(int(len(x) / rate)) * rate; q = j.astype(int); q = np.minimum(q, len(x) - 2); x = x[q] * (1 - (j - q))[:, None].astype(np.float32) + x[q + 1] * (j - q)[:, None].astype(np.float32)
    t = t - (top or 0) / rate; x = x if cut is None else x[:max(1, int((cut - t) * SR))]; lay(P, x, t, vol, pan, 0.002, 0.10 if cut else 0.02); lay(PH, x, t, vol * hall, pan, 0.002, 0.10 if cut else 0.02)
s('gust', 9.50, 0.75, cut=13.5); s('strain', 9.95, 0.45, 1); s('leaf', 10.35, 0.8, 2, pan=-0.2); s('fan', 10.45, 0.45); s('settle', 11.22, 0.8, 1, top=0.2)
def turn(a, b, i=0, vol=0.8, many=None):
    s('riffle' if many is not None else 'leaf', a, vol, many if many is not None else i, pan=0.15); s('settle', b, 0.65, (i + 2) % 6, top=0.2, pan=-0.15)
turn(11.42, 12.32, 0); s('whoosh', 12.60, 0.6, 1, top=0.23); s('boo', 12.78, 0.55, top=0.1)
turn(13.60, 14.50, 3); s('rise', 16.02, 1.1, 0, top=0.29); s('fall', 17.10, 0.7, top=0.49, cut=17.6); s('catch', 17.37, 0.5, 0, top=0.05)
turn(17.55, 18.70, 1, 0.8, 1); s('gull', 16.95, 2.2, 0, pan=0.5); s('splash', 19.62, 0.55, 0, top=0.45, cut=21.0)
turn(19.80, 20.56, 2); s('bell', 21.02, 0.7, 1, pan=0.35); turn(21.36, 22.22, 4)
[s('ratchet', 22.32 + 0.13 * k, 0.16 + 0.02 * (k % 2), k % 11, pan=0.3) for k in range(7)]
turn(23.14, 24.02, 0, 0.7, 0); s('coo', 24.20, 1.4); turn(24.96, 25.72, 2, 0.75, 3); s('rise', 25.98, 0.7, 2, top=0.26); turn(27.00, 27.92, 5, 0.75, 1); s('breathout', 27.9, 1.2, 0, cut=29.6)
s('gust', 30.2, 0.45, cut=33.05); s('riffle', 29.50, 0.9, 1); s('riffle', 30.35, 0.95, 2, pan=0.2); s('riffle', 31.25, 0.95, 0, pan=-0.2); s('riffle', 32.05, 0.9, 3); s('fan', 32.62, 0.6); s('bump', 33.0, 0.9, top=0.03); s('settle', 33.05, 0.7, 4, top=0.2)
s('strain', 36.15, 0.4, 0, cut=37.6); s('fan', 36.36, 0.4)
[s('ratchet', 38.40 + 0.95 * (1 - (1 - k / 13) ** 1.5), 0.10 + 0.012 * k, (k * 3) % 11, rate=1.1 + 0.03 * k, pan=0.1) for k in range(14)]; s('knock', 39.42, 0.32, 0); s('settle', 39.44, 0.5, 2, top=0.2)
s('feet', 39.75, 1.3, pan=0.25); s('strain', 40.0, 0.35, 1, pan=0.25, cut=42.0)
s('strain', 42.45, 0.30, 0); s('strain', 43.5, 0.30, 2); s('kiss', 44.66, 1.3, top=0.47); s('strain', 47.4, 0.22, 1); s('strain', 49.7, 0.25, 0); s('kiss', 50.72, 1.3, top=0.47)
s('heart', 56.6, 0.9, hall=0.05); s('heart', 57.95, 1.1, hall=0.05, cut=59.05)
[s('switch', t, 0.9, k % 2, top=0.06, pan=p) for k, (t, p) in enumerate([(59.20, -0.5), (59.75, 0), (60.30, 0.5)])]
s('plunge', 62.12, 1.1, top=0.54, cut=63.27); s('gull', 59.2, 2.0, 0, pan=-0.5, cut=62.3)
s('whoosh', 63.55, 1.6, 1, top=0.23); s('boo', 63.63, 0.9, top=0.1); s('drawer', 64.52, 0.6, top=0.08); s('fan', 64.55, 0.6, cut=65.6); s('rise', 64.85, 1.6, 2, top=0.26)
s('laughs', 65.3, 3.0, cut=68.05, hall=0.3); s('whoosh', 68.35, 1.7, 0, top=0.41, cut=69.25); s('strain', 68.1, 0.4, 2, cut=69.25)
[s('settle', 69.30 + 0.118 * k, 0.55, k % 6, top=0.2, pan=-0.6 + 0.15 * k, cut=70.6) for k in range(9)]
s('rise', 70.62, 2.0, 0, top=0.29, cut=71.65); s('whoosh', 71.80, 1.8, 2, top=0.34, cut=72.85); s('rise', 73.0, 2.0, 1, top=0.32, cut=74.05)
s('laughs', 73.6, 3.2, cut=76.0, hall=0.3); s('gust', 75.05, 1.0, top=0.4, cut=76.50); s('riffle', 75.4, 0.8, 3); s('shut', 76.46, 1.7, top=0.31, hall=0.35)
s('birds', 77.2, 0.8, hall=0.3); s('feet', 80.35, 2.0, pan=-0.35, hall=0.2); s('breathin', 84.6, 1.6, 1, cut=86.1)
s('gust', 86.75, 0.7, cut=89.5); s('strain', 87.0, 0.4, 1); s('riffle', 87.15, 1.0, 1); s('riffle', 87.62, 1.0, 2, pan=0.2); s('riffle', 88.10, 1.0, 0, pan=-0.2); s('fan', 88.62, 0.7); s('settle', 89.03, 0.9, 1, top=0.2); s('whoosh', 89.15, 1.2, 1, top=0.23); s('leaf', 89.95, 0.6, 1); s('settle', 90.5, 0.5, 3, top=0.2, cut=91.4)

# ---- the air in the room. [(second, how much)]
R = new()
AIR = {'birds': [(0, 0), (1, 1.0), (10, 0.9), (13, 0.5), (18, 0.4), (20, 0), (24, 0), (25.5, 0.4), (27, 0.2), (27.7, 0), (33, 0), (33.5, 0.5), (42, 0.5), (42.6, 0), (77, 0), (78, 1.0), (91.38, 0.9), (91.42, 0)],
       'clock': [(0, 0), (1, 0.9), (10, 0.8), (12, 0.2), (30, 0.2), (33.4, 0.5), (42, 0.4), (45, 0.3), (47, 0.6), (50.8, 0.6), (52, 0.8), (58.9, 0.8), (59.1, 0), (77, 0), (77.8, 0.9), (87, 0.9), (87.6, 0.2), (91.38, 0.3), (91.42, 0)],
       'sea': [(17.9, 0), (18.6, 0.9), (19.8, 0.7), (20.3, 0), (60.80, 0), (60.9, 2.0), (63.2, 1.6), (63.28, 0)], 'rain': [(19.9, 0), (20.4, 0.8), (21.4, 0.7), (21.9, 0), (41.98, 0), (42.1, 0.8), (45.2, 0.8), (46.3, 0)], 'roof': [(19.9, 0), (20.4, 0.6), (21.4, 0.5), (21.9, 0), (41.98, 0), (42.1, 0.7), (45.2, 0.7), (46.3, 0)],
       'crickets': [(27.4, 0), (28, 0.8), (29.4, 0.7), (30.2, 0), (45.4, 0), (46.6, 1.0), (50.6, 0.9), (51.6, 0), (53.5, 0), (55.5, 0.7), (58.9, 0.7), (59.1, 0)], 'leaves': [(24.8, 0), (25.6, 0.9), (26.9, 0.8), (27.5, 0), (35.6, 0), (35.7, 0.8), (37.6, 0.7), (37.75, 0)], 'neon': [(59.18, 0), (59.3, 0.7), (60.3, 1.4), (60.84, 1.6), (60.9, 0)], 'air': [(0, 0.35), (33, 0.35), (76.4, 0.35), (76.45, 0), (77, 0.35), (91.38, 0.35), (91.42, 0)]}
for k, K in AIR.items():
    d = D['loops'][k]; x = dec(A + f'sound/{k}.mp3'); a, b = int(d['loop'][0] * SR), int(d['loop'][1] * SR); x = x[a:b]; q = np.arange(N) % len(x); g = np.interp(U, [p for p, _ in K], [v for _, v in K]) * d['gain'] * 2.2; R += x[q] * g[:, None].astype(np.float32)

# ---- music, and who gives way to whom
M = np.load(sys.argv[1]); M = np.pad(M, ((0, max(0, N - len(M))), (0, 0)))[:N].astype(np.float32); M[int(92.0 * SR):int(93.4 * SR)] *= np.linspace(1, 0, int(93.4 * SR) - int(92.0 * SR))[:, None]; M[int(93.4 * SR):] = 0
q = np.load(sys.argv[1].replace('.npy', '-coda.npy')); a = int(92.55 * SR); q = q[:N - a]; M[a:a + len(q)] += q
# the soft pages of the music come up, so that a telephone can hear them too; the loud ones stay
M *= db(np.interp(U, [0, 7.8, 8.4, 10, 14, 22, 30, 33.0, 35.5, 35.75, 42.0, 42.4, 51, 53, 58.8, 59.3, 60.8, 76.3, 77.0, 86.0, 87.1, 89.0, 89.6, 94], [10, 10, 4, 6, 6, 3, 1.5, 0, 0, 6, 6, 9, 7, 7, 6, 2, 0.5, 0.5, 9, 8, 3, 0, 6, 6])).astype(np.float32)[:, None]
def presence(x, up=0.05, down=0.30):
    e = maximum_filter1d(np.abs(x).max(1)[::44], int(0.10 * SR / 44)); e = np.clip((20 * np.log10(e + 1e-6) + 38) / 14, 0, 1); y = np.zeros_like(e); v = 0.0; a, b = 1 - np.exp(-44 / SR / up), 1 - np.exp(-44 / SR / down)
    for i, q in enumerate(e): v += (q - v) * (a if q > v else b); y[i] = v
    return np.interp(np.arange(N), np.arange(len(y)) * 44, y)
say, call = presence(V), presence(W)
def slow(x, w=0.45): q = np.sqrt(gaussian_filter1d((x.astype(np.float64) ** 2).mean(1)[::441], w * 100 / 2) + 1e-12); return 20 * np.log10(np.interp(np.arange(N), np.arange(len(q)) * 441, q))
# whoever speaks stays well above the music, however softly they do it (least where it runs up to the bang)
more = np.clip(slow(M) - 6.5 - (slow(V, 0.8) - np.interp(U, [0, 26, 27, 28.6, 29.6, 31, 33, 33.4, 94], [7, 7, 11, 11, 6, 4, 3, 7, 7])), 0, 12) * np.clip(say * 1.3, 0, 1); more = np.interp(np.arange(N), np.arange(0, N, 441), gaussian_filter1d(maximum_filter1d(more[::441], 25), 16))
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
