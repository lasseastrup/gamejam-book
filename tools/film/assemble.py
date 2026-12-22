"""Picture for picture: the clips, the dissolve, the fades, the floating words, and then the sound under it.

    python assemble.py <clips> <words> <mix.wav> <out.mp4> [more for ffmpeg]
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
clips, words, wav, out = sys.argv[1:5]; FPS, W, H, L = 24, 1920, 1080, 95.0; extra = sys.argv[5:]
C = json.loads(subprocess.run(['node', '-e', "console.log(JSON.stringify(require('./film.js').clips.map(c=>[c.id,c.film,c.dur])))"], cwd=os.path.dirname(os.path.abspath(__file__)), capture_output=True, text=True, check=True).stdout)
sm = lambda x: (lambda x: x * x * (3 - 2 * x))(min(1.0, max(0.0, x)))
def pic(c, t):
    id_, at, ln = c; n = len(os.listdir(f'{clips}/{id_}')); k = min(n - 1, max(0, round((t - at) * FPS))); return np.asarray(Image.open(f'{clips}/{id_}/{k:04d}.jpg').convert('RGB'), np.float32)
def frame(n):
    t = n / FPS; on = [c for c in C if c[1] - 1e-6 <= t < c[1] + c[2] - 1e-6]
    if t >= 91.4 - 1e-6 or 76.45 <= t < 77.0: on = []
    if not on: x = np.zeros((H, W, 3), np.float32)
    elif 45.2 <= t < 46.2 and len(on) > 1: a, b = [next(c for c in on if c[0] == q) for q in ('D1', 'D2')]; k = sm((t - 45.2) / 1.0); x = pic(a, t) * (1 - k) + pic(b, t) * k
    else: x = pic(on[-1], t)
    f = sm(t / 1.3) if t < 1.3 else sm((t - 77.0) / 1.0) if 77.0 <= t < 78.0 else 1.0
    if f < 1: x = 255 * (x / 255) ** (1 + 0.6 * (1 - f)) * f
    p = f'{words}/{n:05d}.png'
    if os.path.exists(p): w = np.asarray(Image.open(p).convert('RGBA'), np.float32); a = w[..., 3:] / 255; x = x * (1 - a) + w[..., :3] * a
    if 0 < f < 1: x = x + np.random.default_rng(n).random((H, W, 1), np.float32) - 0.5      # a breath of noise, so that a fade does not band
    return np.clip(x + 0.5, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav, '-map', '0:v', '-map', '1:a', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(L), *extra, out], stdin=subprocess.PIPE)
    N = round(L * FPS)
    with ThreadPoolExecutor(3) as P:
        for s in range(0, N, 24):
            for x in P.map(frame, range(s, min(N, s + 24))): ff.stdin.write(x.tobytes())
            if s % 240 == 0: print(s, 'of', N, flush=True)
    ff.stdin.close(); print('done', ff.wait())
