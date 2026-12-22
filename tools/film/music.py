"""The film's own score: one waltz, a minute and a half. Times are seconds of the film.

    PLAYERS=<the instruments, see tools/music> python music.py <out>/music.npy
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'music'))
import numpy as np
import score
from score import *

OUTF = sys.argv[1]; LEN = 91.4
N, H = Bus(LEN, 4), Bus(LEN, 4)                                         # near: an empty room. H: a hall
arch = lambda a, b: (lambda u: a + (b - a) * np.sin(np.pi * u))
def cres(bus, t, gain, off=0.22, pan=0.1):
    """a cymbal that grows until t, and is stopped by a hand"""
    x = read(VS + 'Percussion/susCymb1-cresc-Median_v1.wav'); e = np.convolve(np.abs(x).max(1), np.ones(400) / 400, 'same'); q = int(np.argmax(e)); n = q + int(off * SR); x = x[:n] / np.abs(x).max() * 0.3; k = int(min(off, 0.3) * SR); x[-k:] *= np.linspace(1, 0, k)[:, None]; bus.add(x, t - q / SR, None, pan=pan, send=0.5, gain=gain)

# ---- nobody is up yet
for t, d, v in [(0.3, 4.4, 0.08), (4.3, 4.6, 0.10)]: who('vn1').note(N, t, 81, d, arch(-0.05, v))
for t, ps in [(0.55, (50, 57, 62, 66)), (2.77, (42, 57, 61, 66)), (4.99, (43, 59, 62, 67)), (7.21, (45, 57, 61))]:
    for k, m in enumerate(ps): who('pn').note(N, t + [0, 0.74, 1.48, 1.52][k], m, 2.7 - 0.74 * min(k, 2), [0.34, 0.23, 0.20, 0.18][k])
# ---- the gold letters
for t, m in [(8.15, 81), (8.60, 83), (9.05, 90)]: who('box').note(N, t, m, 3, 0.60)
for i, m in enumerate([50, 57, 62, 66, 69]): who('hp').note(N, 9.05 + 0.07 * i, m, 3, 0.28)
chord(N, 9.05, 1.6, {'vn2': [66], 'va': [62], 'vc': [50]}, curve((0, 0.02), (0.5, 0.18), (1, 0.12)))

# ---- the whole life in one gust (the game's own piece; here it shuts at 33.0)
B = H; T = Time(0.343, 66, lilt=0.02, t0=10.92, shape=lambda b: 1 - 0.1807 * min(1, max(0, b - 48) / 18))
gliss(B, 10.30, 0.66, 50, 96, 0.44); chord(B, 10.35, 0.6, {'vn1': [81], 'vn2': [78]}, curve((0, 0.15), (1, 0.55)))
oompah(B, T, 'cbp', 'vnp vap', 0, 16, dyn=lambda i: 0.44 + 0.010 * i)
mel(B, T, 'gl', dyn=0.44, tr=12, z=12, swell=0); mel(B, T, 'vnp', dyn=0.56, z=12, swell=0)
mel(B, T, 'cl', dyn=0.60, a=6, z=20, at=6); mel(B, T, 'gt', dyn=0.60, a=20, z=26, at=20, swell=0); mel(B, T, 'fl', dyn=0.58, a=18, z=26, at=18)
mel(B, T, 'pn', dyn=0.66, a=24, z=30, at=24, swell=0, legato=1.3); mel(B, T, 'ac', dyn=0.60, a=27, z=36, at=27)
mel(B, T, 'vn1', dyn=0.62, a=30, z=48, at=30); mel(B, T, 'hn', COUNTER, dyn=0.56, a=30, z=48, at=30); strings(B, T, 0.48, 10, 16, 30)
mel(B, T, 'vc', dyn=0.60, tr=-12, a=36, z=48, at=36); mel(B, T, 'solo', dyn=0.52, tr=12, a=39, z=48, at=39)
for i, (r, c, (a, z)) in enumerate([(43, (62, 67, 71), (74, 71)), (45, (61, 64, 69), (73, 76)), (42, (61, 66, 69), (78, 73)), (47, (62, 66, 71), (78, 83)), (43, (62, 67, 74), (86, 83)), (45, (64, 67, 73), (85, 88))]):
    o = 48 + i * 3; v = 0.50 + 0.045 * i; t = T(o); d = T(o + 3) - t
    for k, m in enumerate((a, z)): who('vn1').note(B, T(o + 1.5 * k), m, d / 2, v + 0.08, soft=True); who('fl').note(B, T(o + 1.5 * k), m, d / 2, v, soft=True)
    chord(B, t, d, {'cb': [r], 'vc': [r + 12], 'vn2': [c[2]], 'va': [c[0], c[1]], 'hn': [c[1]]}, lambda u, v=v: v + 0.08 * u)
    for k in (1, 2):
        for m in c: who('vnp').note(B, T(o + k), m, 0.3, v)
cres(B, 32.97, -7, 0.25); e = 33.0
chord(B, e, 0.28, {'cb': [38], 'vc': [50, 57], 'va': [62, 66], 'vn2': [74], 'vn1': [78, 86], 'hn': [62, 66], 'tb': [50], 'tr': [74]}, 0.86, rel=0.09); who('tm').note(B, e, 50, 1, 0.9); who('pn').note(B, e, 38, 0.5, 0.8)

# ---- !
for k, (t, m) in enumerate([(33.57, 69), (33.77, 71), (33.97, 78)]):
    d = 0.17 if k < 2 else 1.5; v = 0.70 + 0.08 * k; g = curve((0, v), (0.25, v - 0.05), (1, v - 0.32)) if k == 2 else v
    chord(B, t, d, {'vn1': [m, m + 12], 'vn2': [m], 'tr': [m], 'fl': [m + 12], 'cl': [m]}, g); chord(B, t, d, {'hn': [[62, 66], [62, 67], [66, 69]][k], 'va': [[66], [67], [69, 74]][k], 'vc': [50], 'cb': [38], 'tb': [[57], [59], [57]][k]}, g if k == 2 else v - 0.05)
    who('gl').note(B, t, m + 12, 2, 0.62); who('tm').note(B, t, 50 if k == 2 else 45, 1.5, 0.56 + 0.16 * k)
hit(B, 'cymbal-crash1_mf_rr1.wav', 33.97, -8, 0.2, 0.5, cut=2.2); hit(B, 'Triangle6-Hit_v2_rr1_Sum.wav', 33.97, -14, -0.2)
[who('hp').note(B, 34.05 + 0.085 * i, m, 1.6, 0.44 - 0.02 * i) for i, m in enumerate([74, 78, 81, 86, 90, 93, 98])]
# ---- ?  it uncurls from 36.4 to 36.8
for k, (t, m) in enumerate([(35.80, 69), (35.96, 71), (36.12, 76)]): who('cl').note(B, t, m, 0.155 if k < 2 else 1.75, 0.54 if k < 2 else curve((0, 0.54), (0.3, 0.58), (1, 0.14)), soft=k > 0); who('vnp').note(B, t, m - 12, 1, 0.48)
for i, m in enumerate([57, 61, 64, 67, 69, 73, 76, 79, 81, 85]): who('hp').note(B, 36.34 + 0.055 * i, m, 2, 0.44 - 0.012 * i)
chord(B, 36.12, 1.75, {'vn2': [67], 'va': [61], 'vc': [57]}, curve((0, 0.12), (0.35, 0.36), (1, 0.05))); who('cbp').note(B, 36.12, 45, 2, 0.48); who('gl').note(B, 36.95, 88, 2, 0.36)
# ---- .  it lands at 39.42
for k, (t, m) in enumerate([(38.73, 69), (39.05, 71), (39.42, 74)]): who('pn').note(N, t, m, 0.5 if k < 2 else 1.6, 0.42 + 0.05 * (k == 2))
for m, v in [(38, 0.52), (50, 0.42)]: who('pn').note(N, 39.42, m, 1.7, v)
chord(N, 39.42, 1.0, {'vc': [50], 'cb': [38]}, curve((0, 0.20), (1, 0.02)))
# ---- ,  it has to go on
for k, (t, m) in enumerate([(40.10, 69), (40.24, 71), (40.38, 73)]): who('ob').note(B, t, m, 0.138 if k < 2 else 1.8, 0.54 if k < 2 else curve((0, 0.54), (0.4, 0.60), (1, 0.30)), soft=k > 0); who('gt').note(B, t, [57, 62, 57][k], 2, 0.50)
[who('gt').note(B, 40.38 + 0.11 * i, m, 2.0, 0.48) for i, m in enumerate([45, 52, 57, 61, 64])]; chord(B, 40.38, 1.95, {'vc': [45], 'va': [64], 'vn2': [67]}, curve((0, 0.08), (0.5, 0.36), (1, 0.10)))

# ---- the same thing, every time: two kisses
K = Time(0.74, 14, lilt=0.0, t0=42.35)
for b, m, d in [(0, 69, 1), (1, 71, 1), (2, 78, 3), (5, 76, 1), (6, 74, 4)]: who('pn').note(N, K(b), m, K(b + d) - K(b) + 0.9, 0.44)
for t, m, v in [(43.83, 50, 0.32), (43.83, 57, 0.24), (44.57, 62, 0.20), (45.25, 43, 0.30), (45.25, 55, 0.22), (46.05, 45, 0.30), (46.05, 57, 0.22), (46.79, 50, 0.32), (46.79, 62, 0.24), (47.55, 57, 0.18)]: who('pn').note(N, t, m, 2.4, v)
for t, d, ps, g in [(43.83, 1.46, {'va': [62], 'vn2': [66], 'vc': [50]}, curve((0, 0.02), (1, 0.24))), (45.25, 0.84, {'va': [62], 'vn2': [67], 'vc': [43], 'vn1': [83]}, curve((0, 0.24), (1, 0.32))), (46.05, 0.78, {'va': [61], 'vn2': [67], 'vc': [45], 'vn1': [81]}, curve((0, 0.32), (1, 0.26))), (46.79, 1.5, {'va': [62], 'vn2': [66], 'vc': [50], 'cb': [38], 'vn1': [81]}, curve((0, 0.26), (1, 0.10))),
                    (48.25, 1.5, {'va': [59], 'vn2': [67], 'vc': [43], 'vn1': [83]}, curve((0, 0.08), (0.6, 0.18), (1, 0.14))), (49.70, 1.08, {'va': [61], 'vn2': [67], 'vc': [45], 'vn1': [85]}, curve((0, 0.14), (1, 0.30))), (50.75, 2.2, {'va': [62], 'vn2': [66], 'vc': [50], 'cb': [38], 'vn1': [86]}, curve((0, 0.30), (0.2, 0.28), (1, 0.0)))]: chord(N, t, d, ps, g)
[who('hp').note(N, 45.22 + 0.11 * i, m, 3, 0.27) for i, m in enumerate([55, 59, 62, 66, 71, 74, 78, 83])]; [who('hp').note(N, 50.75 + 0.06 * i, m, 3, 0.30) for i, m in enumerate([50, 57, 62, 66, 69, 74, 78])]; who('box').note(N, 50.78, 90, 3, 0.38)

# ---- three dots. The tune stops one note short, twice; the last note is the reader's
chord(H, 51.6, 7.3, {'vn1': [81], 'vc': [50], 'cb': [38]}, curve((0, 0.0), (0.3, 0.17), (0.78, 0.15), (1, 0.0)))
for t, m in [(53.95, 81), (54.42, 83), (57.60, 81), (58.07, 83)]: who('box').note(N, t, m, 3, 0.52)
cres(H, 59.17, -19, 0.12)
# ---- and everybody says it
for k, (t, m) in enumerate([(59.20, 69), (59.75, 71), (60.30, 78)]):
    d = 0.52 if k < 2 else 0.55; v = 0.62 + 0.11 * k; g = curve((0, v), (0.3, v - 0.06), (1, v - 0.02)) if k < 2 else curve((0, 0.80), (0.3, 0.74), (1, 0.98))
    chord(H, t, d, {'vn1': [m, m + 12], 'vn2': [m], 'va': [[62, 66], [62, 67], [67, 73]][k], 'vc': [[50, 57], [43, 55], [45, 57]][k], 'cb': [[38], [43], [45]][k]}, g); k and chord(H, t, d, {'hn': [[0], [59, 67], [61, 67]][k], 'cl': [m], 'fl': [m + 12]}, g); k > 1 and chord(H, t, d, {'tr': [73, 78], 'tb': [57, 64]}, g)
    who('tm').note(H, t, [50, 50, 45][k], 1.0, 0.60 + 0.12 * k); who('gl').note(H, t, m + 12, 2, 0.60)
[who('tm').note(H, 60.42 + 0.055 * i, 45, 0.3, 0.50 + 0.05 * i) for i in range(8)]; cres(H, 60.82, -7, 0.10)

# ---- all of it. A bar is 1.2 seconds, a picture is a bar or two; the last note of the tune is the book shutting
T = Time(0.4, 48, lilt=0.02, t0=59.65); lift_ = lambda b: 0.0 if b < 24 else 0.06 if b < 36 else 0.10
soft_ = lambda i: {1: 0.60, 2: 0.60, 3: 0.56, 4: 0.52, 5: 0.46, 6: 0.48, 7: 0.52}.get(i, 0.60 + 0.02 * (i - 8))
hit(B, 'cymbal-crash1_mf_rr1.wav', 60.85, -5, 0.2, 0.5, cut=3.6)
oompah(B, T, 'cbp vcp', 'vnp vap gt', 1, 14, at=3, dyn=soft_); strings(B, T, 0.52, 1, 14, 3); strings(B, T, 0.48, 8, 14, 24, 'tb')
mel(B, T, 'vn1', dyn=lambda b: 0.74 + lift_(b), tr=12, a=3, z=42, at=3); mel(B, T, 'vn2', dyn=lambda b: 0.60 + lift_(b), a=3, z=42, at=3); mel(B, T, 'fl', dyn=0.60, tr=12, a=3, z=42, at=3); mel(B, T, 'ac', dyn=0.50, a=3, z=15, at=3); mel(B, T, 'ac', dyn=0.46, a=24, z=42, at=24)
mel(B, T, 'hn', COUNTER, dyn=lambda b: 0.62 + lift_(b), a=3, z=42, at=3); mel(B, T, 'vc', COUNTER, dyn=0.58, a=3, z=42, at=3); mel(B, T, 'tr', dyn=lambda b: 0.58 + lift_(b), a=24, z=42, at=24)
for p, d, tr in [('mb', 0.62, 12), ('bn', 0.62, -12), ('cl', 0.62, 0)]: mel(B, T, p, dyn=d, tr=tr, a=12, z=15, at=12, legato=0.6, swell=0)                       # the fox
mel(B, T, 'solo', dyn=0.70, tr=12, a=15, z=21, at=15); mel(B, T, 'cello', COUNTER, dyn=0.66, a=15, z=21, at=15)                                       # the two of them
arps(B, T, 'hp', 1, 14, at=3, dyn=0.46, tr=12, pat=(0, 1, 2, 3, 4, 5, 4, 3, 2), step=1 / 3); mel(B, T, 'gl', [(b, m, d) for b, m, d in MEL if b % 3 == 0], dyn=0.46, tr=12, a=3, z=42, at=3, swell=0)
chord(B, T(10), 0.15, {'tr': [73, 76], 'hn': [64, 69], 'tb': [57], 'vn1': [88], 'vnp': [69, 73, 76]}, 0.86, rel=0.08); who('tm').note(B, T(10), 45, 1, 0.80)                                       # boo
gliss(B, T(22.4), T(24) - T(22.4), 50, 98, 0.50)
for i, m in enumerate([62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81]): who('mb').note(B, T(24 + i / 4), m, 0.5, 0.60 + 0.012 * i); who('vnp').note(B, T(24 + i / 4), m + 12, 0.4, 0.52 + 0.012 * i)              # nine patches, one after another
for b, ms in [(27, (57, 62, 66, 69, 74)), (30, (62, 66, 69, 74, 78)), (33, (57, 61, 64, 67, 73))]:                                                       # three throws, a rip in the horns for each
    for i, m in enumerate(ms): who('hn').note(B, T(b) - 0.04 * (len(ms) - 1 - i), m, 0.06 if i < 4 else 0.7, 0.72 if i < 4 else curve((0, 0.80), (1, 0.55)), soft=i > 0)
    who('tm').note(B, T(b), 45 if b != 30 else 50, 1.2, 0.72)
for i in range(1, 14): who('tm').note(B, T(i * 3), 50 if BASS[i] in (38, 42, 47) else 45, 1.2, 0.50 + 0.16 * (i in (1, 8, 12)))
[hit(B, 'cymbal-crash1_mf_rr1.wav', T(b), g, 0.2, 0.5, cut=3) for b, g in [(24, -8), (30, -9), (36, -8)]]
[who('tm').note(B, T(39) + 0.075 * i, 45, 0.3, 0.42 + 0.036 * i) for i in range(16)]; cres(B, 76.42, -5, 0.10); e = 76.45
chord(B, e, 0.20, {'cb': [38], 'vc': [50, 57], 'va': [62, 66], 'vn2': [74], 'vn1': [74, 86], 'hn': [62, 66], 'tb': [50], 'tr': [74], 'fl': [86]}, 0.94, rel=0.08); who('tm').note(B, e, 50, 1, 0.98); who('pn').note(B, e, 38, 0.4, 0.86); who('gl').note(B, e, 86, 1, 0.6)

# ---- the next morning
for t, d, v in [(77.5, 4.6, 0.09), (81.9, 4.4, 0.09)]: who('vn1').note(N, t, 81, d, arch(-0.05, v))
for t, ps in [(77.75, (50, 57, 62, 66)), (79.97, (42, 57, 61))]:
    for k, m in enumerate(ps): who('pn').note(N, t + [0, 0.74, 1.48, 1.52][k], m, 2.4 - 0.74 * min(k, 2), [0.34, 0.23, 0.20, 0.18][k])
for i, (t, m) in enumerate([(80.85, 62), (81.22, 64), (81.59, 66), (81.96, 69)]):                                                                    # somebody small, on tiptoe
    who('vnp').note(N, t, m + 12, 0.4, 0.48); who('bn').note(N, t, m - 12, 0.12, 0.50, rel=0.07)
    if i % 2 == 0: who('cbp').note(N, t, [50, 45][i // 2], 0.6, 0.44)
chord(N, 83.4, 2.9, {'vn2': [69], 'va': [62], 'vc': [57]}, curve((0, 0.02), (0.7, 0.20), (1, 0.12)))
for t, m in [(86.22, 81), (86.34, 83), (86.61, 90)]: who('box').note(N, t, m, 3, 0.64)
[who('hp').note(N, 86.61 + 0.05 * i, m, 2, 0.34) for i, m in enumerate([50, 57, 62, 66, 69, 74])]
# ---- and the whole of it again
gliss(H, 87.10, 1.0, 45, 90, 0.46); gliss(H, 88.05, 0.98, 57, 100, 0.56); R = [m for m in range(62, 99) if (m - 62) % 12 in (0, 2, 4, 5, 7, 9, 11)]
for i, m in enumerate(R):
    u = i / (len(R) - 1); t = 87.2 + 1.80 * u ** 0.92; v = 0.44 + 0.40 * u; d = 1.80 / len(R)
    for p, tr in [('vn1', 0), ('vn2', -12), ('cl', -12 if m > 86 else 0), ('fl', 0 if m > 70 else 12)]:
        if 55 <= m + tr <= 98: who(p).note(H, t, m + tr, d, v, soft=i > 0)
chord(H, 87.2, 1.8, {'cb': [45], 'vc': [57], 'va': [64, 67], 'hn': [61, 67]}, curve((0, 0.22), (1, 0.80))); [who('tm').note(H, 88.0 + 0.06 * i, 45, 0.3, 0.30 + 0.034 * i) for i in range(17)]; cres(H, 89.02, -7, 0.3); e = 89.05
chord(H, e, 0.30, {'cb': [38], 'vc': [50, 57], 'va': [62, 66], 'vn2': [74], 'vn1': [78, 86], 'hn': [62, 66], 'tb': [50], 'tr': [74], 'fl': [90]}, 0.88, rel=0.10); who('tm').note(H, e, 50, 2, 0.9); who('gl').note(H, e, 90, 2, 0.6); [who('hp').note(H, e + 0.02 * i, m, 2, 0.46) for i, m in enumerate([50, 57, 62, 66, 69, 74, 78, 81])]
for m in (50, 62, 66, 69): who('vnp' if m > 55 else 'vcp').note(N, 90.12, m, 0.5, 0.46)
for t, m in [(90.42, 81), (90.72, 83), (91.02, 90)]: who('box').note(N, t, m, 3, 0.60)
for p, m in [('cbp', 38), ('vcp', 50), ('vap', 62), ('vnp', 74), ('vnp', 78), ('box', 98), ('gl', 98)]: who(p).note(N, 91.4, m, 1, 0.60 if p != 'gl' else 0.34)

x = N.done(at='studio', room=1.15, hi=3); y = H.done(room=1.05)
n = max(len(x), len(y)); m = np.zeros((n, 2), np.float32); m[:len(x)] += x; m[:len(y)] += y
print('before: %.1f LUFS, peak %.1f dB' % (loud(m), 20 * np.log10(np.abs(m).max())))
np.save(OUTF, m)
# after the laugh the music box asks its two notes once more, and leaves the third to you
B = Bus(3.4, 2); [who('box').note(B, t, m_, 3, 0.56) for t, m_ in [(0.05, 81), (0.52, 83)]]; np.save(OUTF.replace('.npy', '-coda.npy'), B.done(at='studio', room=1.25, hi=3).astype(np.float32))
for a in range(0, int(len(m) / SR), 2): s = m[a * SR:(a + 2) * SR]; print('%5.0f  %6.1f %s' % (a, 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), '#' * max(0, int(60 + 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)))))
