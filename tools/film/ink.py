"""How bright it is behind the floating words, picture by picture, and so whether their ink is dark or light: the game's own rule (main.js),
only that a film knows what is coming.

    python ink.py <clips> <night.json> [pictures a second of the clips = 24]

Writes [[second, 0..1], ...] for every row of words in times.js: 0 dark letters on a light room, 1 light letters.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
clips, out = sys.argv[1:3]; FPS = float(sys.argv[3]) if len(sys.argv) > 3 else 24.0; HERE = os.path.dirname(os.path.abspath(__file__)); STEP, L = 1 / 12, 95.0
C = json.loads(subprocess.run(['node', '-e', "console.log(JSON.stringify(require('./film.js').clips.map(c=>[c.id,c.film,c.dur])))"], cwd=HERE, capture_output=True, text=True, check=True).stdout)
BLACK = [(76.45, 77.0), (91.4, 99)]


def seen(t):
    """the top and the bottom strip of the picture at t, as brightness 0..1"""
    if any(a <= t < b for a, b in BLACK): return 0.0, 0.0
    for id_, at, ln in C:
        if at - 1e-6 <= t < at + ln - 1e-6 and os.path.isdir(f'{clips}/{id_}'):
            F = sorted(f for f in os.listdir(f'{clips}/{id_}') if f.endswith('.jpg')); im = Image.open(f'{clips}/{id_}/{F[min(len(F) - 1, round((t - at) * FPS))]}'); im.draft('RGB', (240, 135)); x = np.asarray(im.convert('RGB').resize((64, 36), Image.BOX), np.float32) @ [0.30, 0.59, 0.11] / 255
            return float(x[2:7, 19:45].mean()), float(x[28:35, 22:42].mean())
    return 0.0, 0.0


T = np.arange(0, L, STEP); B = np.array([seen(t) for t in T]); g = np.exp(-0.5 * (np.arange(-6, 7) * STEP / 0.16) ** 2); g /= g.sum()
TOP, LOW = (np.convolve(np.pad(B[:, k], 6, 'edge'), g, 'valid') for k in (0, 1)); Q = json.loads(subprocess.run(['node', '-e', "const {lines, yours, POEM, F} = require('./times.js'); console.log(JSON.stringify({ lines: lines.map(l => [l.rows[0][0][1], l.end ?? l.out + 0.3, l.rows[0].map(w => w[0]).join(' '), l.n ?? null]), yours: yours.map(y => [y.from, Math.min(y.to, 94), y.cuts, 'the three words']), day: [[POEM, POEM + F.DARK[0]], [POEM + F.DARK[1], POEM + 23.15]] }))"], cwd=HERE, capture_output=True, text=True, check=True).stdout)


def ink(E, a, b, name, cuts=()):
    """dark letters, light ones, or one that turns while it is read: whatever stands out best. It never turns just after a line has come or just before it goes"""
    k = (T >= a) & (T <= b); t, e = T[k], E[k]; day = np.zeros(len(t)); [day.__iadd__(0.09 ** 2 * ((t >= x) & (t < y))) for x, y in Q['day']]          # on the first page the game itself says: dark letters by day
    D, W = np.maximum(0, 0.50 - e) ** 2, np.maximum(0, e - 0.46) ** 2 + day; best = min((D.mean(), 0, []), (W.mean(), 1, []))
    for c in np.arange(a + 0.22 * (b - a), a + 0.80 * (b - a), STEP):
        for n in (0, 1): x = np.where(t < c, W if n else D, D if n else W).mean() + 0.004; best = min(best, (x, n, [round(float(c), 2)]))
    n, turns = best[1:]; print(f'{a:6.2f} {b:6.2f}  {name[:44]:46s} brightness {e.min():.2f} {e.mean():.2f} {e.max():.2f}  ', ['dark letters', 'light letters'][n], *(f'turning at {c}' for c in turns)); K = [[0, n]]
    for c in turns: n = 1 - n; K += [[c - 0.4, 1 - n], [c + 0.4, n]]
    return K + [[99, n]]


json.dump({'lines': [ink(TOP, a, b, w) if n is None else [[0, n], [99, n]] for a, b, w, n in Q['lines']], 'yours': [ink(LOW, a, b, w, c) for a, b, c, w in Q['yours']]}, open(out, 'w'))
