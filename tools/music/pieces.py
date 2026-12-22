# The pieces. Read by score.py, which has the players and the harmony.

@piece
def cover():
    """An old upright in an empty room, before anybody opens anything. Goes round until you have said your words"""
    T = Time(0.74, 48, lilt=0.05, breath={5: 1.12, 11: 1.22, 23: 1.3, 35: 1.2, 41: 1.25, 46.5: 1.35}); B = Bus(T.end); n = T.end
    mel(B, T, 'pn', dyn=0.50, legato=1.6, swell=0); mel(B, T, 'pn', [(b, m + 12, d) for b, m, d in MEL if b in (3, 9, 30, 42)], dyn=0.26, swell=0, legato=1.5)
    for i in range(16):
        c = CHORD[i]; t = T(i * 3); r = T(i * 3 + 3) - t + 0.05; who('pn').note(B, t, c[0] + (0 if c[0] > 40 else 12), r, 0.30); who('pn').note(B, T(i * 3 + 1), c[2] + (12 if c[2] < 52 else 0), r * 0.66, 0.22)
        if i % 2: who('pn').note(B, T(i * 3 + 2), c[3], r * 0.33, 0.18)
    for a, z, m in [(0, 6, 81), (6, 12, 83), (12, 15, 81), (15, 18, 81), (18, 24, 86), (24, 30, 86), (30, 36, 86), (36, 48, 86)]: who('vn1').note(B, T(a), m, T(z) - T(a), lambda u: -0.06 + 0.12 * np.sin(np.pi * u))
    for b, m in [(11, 81), (23, 86), (35, 90), (44, 86), (45, 90), (46, 93)]: who('hp').note(B, T(b), m, 3, 0.26)
    return dict(x=B.done(at='studio', room=1.15, loop=n, hi=4), loop=n, lufs=-25)


class Pinned:
    """beats to seconds, when the seconds are given: these beats fall on these words, and between them the tempo bends as little as it can"""
    def __init__(self, pins, lilt=0.0):
        from scipy.interpolate import PchipInterpolator; b = sorted(pins); self.f = PchipInterpolator(b, [pins[x] for x in b], extrapolate=True); self.lilt = lilt
    def __call__(self, b): r = b % 3; return float(self.f(b)) - (self.lilt if 0.9 < r < 1.1 else self.lilt * 0.35 if 1.9 < r < 2.1 else 0)


@piece
def first():
    """The first page. One red line runs over it and wakes nine things, and each of them takes the tune from the one before. The voice was there first:
    everything falls on its words (game/src/spreads/first.js has the same times)"""
    T = Pinned({-6: 0.02, -3: 1.00, 0: 1.97, 3: 3.14, 6: 4.35, 9: 5.38, 12: 6.41, 15: 7.44, 18: 8.47, 21: 9.48, 24: 10.55, 27: 11.49, 30: 12.62, 33: 13.72, 36: 14.84, 39: 15.93, 42: 17.05, 45: 18.35, 48: 20.0}, lilt=0.012); B = Bus(33)
    day = lambda i: 0.38 + 0.022 * i
    for k in (-6, -3): oompah(B, T, 'cbp', 'vap gt', 0, 1, at=k, dyn=0.36 if k == -6 else 0.40)                                                   # before you can tie
    oompah(B, T, 'cbp', 'vap gt', 0, 4, dyn=day); oompah(B, T, 'cbp', 'vnp vap', 4, 8, at=12, dyn=day)
    mel(B, T, 'vnp', dyn=0.60, z=6, swell=0); mel(B, T, 'mb', dyn=0.42, z=6, swell=0)                                                            # your shoes: two short steps to every long one
    chord(B, 3.55, 0.86, {'ac': [57, 62, 66]}, curve((0, 0.02), (0.6, 0.30), (1, 0.56)), rel=0.08); mel(B, T, 'ac', dyn=0.56, a=6, z=12, at=6)     # a cake, blown up like a pair of bellows
    for i, (t, m) in enumerate([(4.95, 86), (5.07, 90), (5.19, 93)]): who('gl').note(B, t, m, 2, 0.40 + 0.03 * i)                                  # and three candles
    gliss(B, 4.92, 1.35, 62, 100, 0.34); mel(B, T, 'fl', dyn=0.56, tr=12, a=12, z=18, at=12); mel(B, T, 'vn1', dyn=0.34, a=12, z=18, at=12)         # sky in your hair
    for t, m in [(5.62, 93), (5.71, 95), (6.02, 90), (6.10, 93), (6.72, 95), (6.80, 98)]: who('fl').note(B, t, m, 0.09, 0.36)
    for i, m in enumerate([62, 64, 66, 67, 69, 71, 73, 74]): t = 7.60 + 0.175 * i; who('mb').note(B, t, m, 0.6, 0.46 + 0.012 * i); who('vcp').note(B, t, m - 12, 0.5, 0.40)      # eight steps, and that is a pier
    mel(B, T, 'gt', dyn=0.66, a=18, z=22, at=18, swell=0, legato=1.4); mel(B, T, 'hnm', dyn=0.26, a=21, z=24, at=21); mel(B, T, 'cl', dyn=0.30, a=21, z=24, at=21)     # a bike shed
    for t, m in [(10.17, 98), (10.25, 98), (10.33, 98), (10.41, 98)]: who('gl').note(B, t, m, 1.2, 0.30)
    # two in the morning. The highest bars of the tune, and nobody plays them loud
    for i in range(14): u = i / 13; who('boxs').note(B, 10.74 + 0.78 * u ** 1.15, [74, 78, 81, 86][i % 4] + 12 * (i // 7), 1, 0.20)                      # hands that hurry round
    for t in (11.55, 12.30): who('tm').note(B, t, 38, 3, 0.34); who('hp').note(B, t, 50, 3, 0.42); who('hp').note(B, t, 62, 3, 0.36); who('pn').note(B, t, 62, 2.4, 0.26)       # it strikes two
    mel(B, T, 'box', dyn=0.52, tr=12, a=24, z=33, at=24, swell=0); mel(B, T, 'solo', dyn=0.14, a=27, z=36, at=27, swell=0.10)
    r = np.random.default_rng(2)
    for i in range(12): who('gl' if i % 3 else 'hp').note(B, 11.0 + 2.5 * i / 12 + r.uniform(-0.06, 0.06), int(r.choice([90, 93, 95, 98, 102] if i % 3 else [81, 86, 90, 93])), 2.4, 0.14 + 0.05 * r.random())
    strings(B, T, lambda b: float(np.interp(b, [24, 30, 33, 36, 39, 41, 42, 45, 48], [0.08, 0.06, 0.10, 0.22, 0.34, 0.34, 0.26, 0.08, -0.05])), 8, 16, 24, swell=0.04); mel(B, T, 'cello', COUNTER, dyn=0.10, a=30, z=36, at=30)
    for t, v in ((13.70, 0.46), (13.86, 0.34), (14.12, 0.40), (14.28, 0.28)): who('tm').note(B, t, 43, 1.2, v); who('cbp').note(B, t, 43, 0.5, v + 0.08)                 # a heart, in a hospital
    for i, m in enumerate([55, 58, 62, 64, 67, 70, 74, 76, 79, 82]): who('hp').note(B, 13.74 + 0.105 * i, m, 2.6, 0.30 + 0.008 * i)                           # one window after the other
    mel(B, T, 'cl', dyn=0.46, a=36, z=42, at=36); mel(B, T, 'hn', COUNTER, dyn=0.20, a=36, z=42, at=36); mel(B, T, 'bn', voices(BARI), dyn=0.28, a=36, z=42, at=36)      # a kitchen, early
    oompah(B, T, 'cbp', 'vap', 12, 14, at=36, dyn=0.38)
    for i, t in enumerate(np.arange(15.62, 16.95, 0.105)): who('mb').note(B, float(t), [73, 76, 69, 73, 79, 76][i % 6], 0.2, 0.25 + 0.05 * (i % 3 == 0))                 # the lid
    who('vn1').note(B, T(42), 74, 2.6, curve((0, 0.34), (0.3, 0.30), (1, 0.0)), soft=True); who('fl').note(B, T(42), 86, 1.9, curve((0, 0.26), (1, 0.02)), soft=True); [who('hp').note(B, 17.06 + 0.085 * i, m, 3, 0.38 - 0.012 * i) for i, m in enumerate([50, 57, 62, 66, 69, 74, 78])]     # a pillow
    # something different, every time: three notes, and three, and three. They never end the same way, and no two of them sound alike
    turn = [(20.28, 69, 'bns', -24, 0.66), (20.62, 71, 'vnp', 0, 0.70), (20.98, 78, 'fl', 12, 0.60), (21.36, 69, 'gt', 0, 0.74), (21.70, 71, 'ac', 0, 0.58), (22.04, 76, 'solo', 0, 0.56), (22.36, 69, 'vn1', 0, 0.52), (22.70, 71, 'box', 12, 0.64), (23.02, 74, 'mb', 0, 0.62)]
    for i, (t, m, p, tr, v) in enumerate(turn): d = (turn[i + 1][0] - t) * 1.05 if i < 8 else 2.0; who(p).note(B, t, m + tr, d if p not in ('gt', 'box', 'mb') else 1.6, v)
    who('mb').note(B, 20.28, 57, 0.6, 0.44); who('hp').note(B, 23.02, 74, 3, 0.46); who('hp').note(B, 23.02, 62, 3, 0.36); chord(B, 22.36, 0.36, {'vc': [57]}, 0.36)
    for t, b, c in [(20.28, 38, (62, 66)), (21.36, 45, (61, 67)), (22.36, 47, (62, 66))]:
        who('cbp').note(B, t, b, 0.8, 0.44)
        for m in c: who('vap').note(B, t + 0.36, m, 0.3, 0.28); who('vap').note(B, t + 0.70, m, 0.3, 0.24)
    # and the same thing, every time: all of them at once
    for k, (t, d, top, low) in enumerate([(25.36, 1.72, 69, {'cb': [38], 'vc': [50, 57], 'va': [62], 'vn2': [66], 'hn': [57, 62], 'bn': [50]}), (27.02, 1.50, 71, {'cb': [43], 'vc': [50, 55], 'va': [62], 'vn2': [67], 'hn': [59, 62], 'bn': [55]}),
                                         (28.45, 4.4, 78, {'cb': [38], 'vc': [50, 57], 'va': [62, 66], 'vn2': [69, 74], 'hn': [62, 66], 'bn': [50]})]):
        c = curve((0, 0.10), (0.2, 0.18), (1, 0.14)) if k < 2 else curve((0, 0.10), (0.14, 0.20), (0.36, 0.52), (0.55, 0.46), (1, 0.0))          # held back while it is said, and then let go
        chord(B, t, d, low, c); chord(B, t, d, {'vn1': [top, top + 12], 'fl': [top + 12], 'cl': [top], 'ac': [top], 'solo': [top]}, c)
        for p, tr, q in [('vnp', 0, 0.54), ('gt', 0, 0.56), ('mb', 0, 0.46), ('gl', 12, 0.36), ('hp', 0, 0.46), ('hp', 12, 0.40), ('box', 12, 0.50), ('pn', -12, 0.38)]: who(p).note(B, t, top + tr, 2.4, q)
        who('cbp').note(B, t, low['cb'][0], 1.5, 0.46); who('tm').note(B, t, low['cb'][0], 2.4, 0.28)
    for i, m in enumerate([62, 66, 69, 74, 78, 81, 86, 90]): who('hp').note(B, 29.25 + 0.10 * i, m, 3, 0.42 - 0.010 * i)
    for t, m in [(30.95, 81), (31.40, 83), (31.88, 90)]: who('boxs').note(B, t, m, 3, 0.42)                                                             # and once more, very far away
    return dict(x=trim(under(master(B.done(), -23.0), 'cover.2')), raw=True)


def fan(up, f):
    B = Bus(up); f(B); return B


@piece
def marks():
    """The three notes, six ways. The last one is the punctuation"""
    out = []
    # ! : thrown as high as it goes
    B = Bus(6.5); q = 0.34; gliss(B, 0, 0.32, 57, 90, 0.5)
    for k, m in enumerate([69, 71, 78]):
        t = 0.30 + k * q; d = q * 0.82 if k < 2 else 2.6; v = 0.66 + 0.10 * k; g = curve((0, v), (0.25, v - 0.05), (1, v - 0.28)) if k == 2 else v
        chord(B, t, d, {'vn1': [m, m + 12], 'vn2': [m], 'tr': [m], 'fl': [m + 12], 'cl': [m]}, g); chord(B, t, d, {'hn': [[62, 66], [62, 67], [66, 69]][k], 'va': [[66], [67], [69, 74]][k], 'vc': [50], 'cb': [38], 'tb': [[57], [59], [57]][k]}, g if k == 2 else v - 0.05); who('gl').note(B, t, m + 12, 2, 0.62); who('tm').note(B, t, 50 if k == 2 else 45, 2, 0.56 + 0.16 * k)
    hit(B, 'cymbal-crash1_mf_rr1.wav', 0.30 + 2 * q, -7, 0.2, 0.5); hit(B, 'Triangle6-Hit_v2_rr1_Sum.wav', 0.30 + 2 * q, -14, -0.2); arps_ = [74, 78, 81, 86, 90, 93, 98]; [who('hp').note(B, 1.05 + 0.09 * i, m, 3, 0.44 - 0.02 * i) for i, m in enumerate(arps_)]
    out.append(dict(name='m1', x=B.done(room=1.1), lufs=-17))
    # ? : hangs there
    B = Bus(7.5); q = 0.46
    for k, m in enumerate([69, 71, 76]): who('cl').note(B, 0.1 + k * q, m, q * 0.98 if k < 2 else 3.4, (0.50 if k < 2 else curve((0, 0.52), (0.3, 0.56), (1, 0.18))), soft=k > 0); who('vnp').note(B, 0.1 + k * q, m - 12, 1, 0.46)
    for i, m in enumerate([57, 61, 64, 67, 69, 73, 76, 79, 81, 85]): who('hp').note(B, 0.1 + 2 * q + 0.10 * i, m, 4, 0.42 - 0.012 * i)
    chord(B, 0.1 + 2 * q, 4.2, {'vn2': [67], 'va': [61], 'vc': [57], 'vn1': [76]}, curve((0, 0.10), (0.35, 0.36), (1, 0.06))); who('cbp').note(B, 0.1 + 2 * q, 45, 3, 0.46); who('gl').note(B, 0.1 + 2 * q + 1.0, 88, 3, 0.34)
    out.append(dict(name='m2', x=B.done(room=1.2), lufs=-21))
    # . : lands, and that is all
    B = Bus(8); q = 0.62
    for k, m in enumerate([69, 71, 74]): who('pn').note(B, 0.05 + k * q, m, 0.8 if k < 2 else 5, 0.36 + 0.04 * (k == 2)); 
    t = 0.05 + 2 * q; who('pn').note(B, t, 38, 6, 0.44); who('pn').note(B, t, 50, 6, 0.34); chord(B, t, 3.6, {'vc': [50], 'cb': [38], 'va': [57]}, curve((0, 0.05), (0.4, 0.30), (1, 0.02)))
    out.append(dict(name='m3', x=B.done(room=1.25), lufs=-23))
    # , : has to go on
    B = Bus(8); q = 0.50
    for k, m in enumerate([69, 71, 73]): who('ob').note(B, 0.1 + k * q, m, q * 0.98 if k < 2 else 2.2, 0.50 if k < 2 else curve((0, 0.52), (0.4, 0.58), (1, 0.40)), soft=k > 0); who('gt').note(B, 0.1 + k * q, [57, 62, 57][k], 2, 0.48)
    t = 0.1 + 2 * q; [who('gt').note(B, t + 0.11 * i, m, 3, 0.46) for i, m in enumerate([45, 52, 57, 61, 64])]; chord(B, t, 2.6, {'vc': [45], 'va': [64], 'vn2': [67]}, curve((0, 0.08), (0.5, 0.34), (1, 0.12)))
    for i, m in enumerate([74, 76, 78]): who('cl').note(B, t + 2.3 + 0.27 * i, m, 0.26 if i < 2 else 1.7, 0.40 if i < 2 else curve((0, 0.42), (1, 0.12)), soft=i > 0)
    [who('gt').note(B, t + 2.84 + 0.10 * i, m, 3, 0.40) for i, m in enumerate([50, 57, 62, 66])]
    out.append(dict(name='m4', x=B.done(room=1.1), lufs=-21))
    # … : never lands. The music box has the notes; this is what is under them
    B = Bus(12)
    chord(B, 0.0, 9.5, {'vn1': [81], 'vn2': [69], 'va': [62], 'vc': [50], 'cb': [38]}, curve((0, 0.02), (0.35, 0.26), (0.7, 0.24), (1, 0.02))); [who('hp').note(B, 1.2 + 1.9 * i, m, 5, 0.24) for i, m in enumerate([62, 66, 69, 76])]
    out.append(dict(name='m5', x=B.done(room=1.4), lufs=-26))
    return out


@piece
def boo():
    """a face behind two hands"""
    B = Bus(2.6); gliss(B, 0, 0.22, 62, 94, 0.55); t = 0.20; who('gl').note(B, t, 90, 2, 0.6); who('gl').note(B, t, 93, 2, 0.5)
    for p, ms in {'vnp': (78, 81), 'vap': (69, 74), 'vcp': (50, 57)}.items(): [who(p).note(B, t, m, 0.4, 0.78) for m in ms]
    for i, m in enumerate([90, 88, 90, 93]): who('fls').note(B, t + 0.10 * i, m - 12, 0.12, 0.55)
    who('bns').note(B, t + 0.42, 50, 0.2, 0.66); who('bns').note(B, t + 0.60, 38, 0.2, 0.6); return dict(x=B.done(at='studio'), lufs=-20)


@piece
def p1():
    """Peekaboo: everything is plucked, and a bassoon is hiding behind it"""
    q = 0.452; T = Time(q, 96, lilt=0.02, breath={23: 1.05, 47: 1.08, 71: 1.05, 95: 1.10}); B = Bus(T.end)
    oompah(B, T, 'vcp', 'vap', 0, 16, dyn=0.46, btr=12); oompah(B, T, 'cbp vcp', 'vap vnp', 0, 16, at=48, dyn=0.48)
    mel(B, T, 'vnp', dyn=0.60, tr=0, swell=0); mel(B, T, 'gl', [(b, m, d) for b, m, d in MEL if b % 3 == 0], dyn=0.42, tr=12, swell=0)
    mel(B, T, 'cl', dyn=0.50, at=48, z=24); mel(B, T, 'fl', dyn=0.48, tr=12, a=24, z=48, at=72); mel(B, T, 'gl', dyn=0.34, tr=12, at=48, swell=0)
    for i in list(range(3, 16, 4)) + [22, 23, 27, 30, 31]:                                                              # the one who is hiding
        c = CHORD[i % 16]; o = i * 3; [who('bns').note(B, T(o + k), m, 0.2, 0.56) for k, m in ((1.5, c[1]), (2, c[2]), (2.5, c[1]))]
    for i in (7, 15, 23, 31): [who('fls').note(B, T(i * 3 + 1 + 0.5 * k), m, 0.15, 0.42) for k, m in enumerate([81, 83, 86])]
    [hit(B, 'Triangle6-HitM_v1_rr1_Sum.wav', T(i * 3), -22, -0.3) for i in range(16, 32, 2)]
    return dict(x=B.done(at='studio', loop=T.end), loop=T.end, lufs=-23)


@piece
def p2():
    """The kitchen at half past ten, and, when somebody goes up, the sky. Two layers; your hand mixes them"""
    q = 0.432; T = Time(q, 96, lilt=0.035, breath={47: 1.06, 95: 1.08}); B = Bus(T.end); H = Bus(T.end)
    for at in (0, 48): oompah(B, T, 'cbp', 'gt', 0, 16, at=at, dyn=0.50, short=0.7)
    mel(B, T, 'ac', dyn=0.56, legato=0.92); mel(B, T, 'cl', dyn=0.56, at=48); mel(B, T, 'ac', COUNTER, dyn=0.40, tr=12, at=48)
    for at in (0, 48):
        strings(H, T, 0.56, at=at, parts='vn2 va vc cb'); mel(H, T, 'vn1', dyn=0.72, tr=12, at=at); mel(H, T, 'hn', COUNTER, dyn=0.60, at=at)
        arps(H, T, 'hp', at=at, dyn=0.46, tr=12, pat=(0, 1, 2, 3, 4, 5, 4, 3, 2), step=1 / 3); mel(H, T, 'fl', dyn=0.54, tr=12, at=at)
    return [dict(name='p2', x=B.done(at='room', loop=T.end), loop=T.end, lufs=-23), dict(name='p2up', x=H.done(room=1.2, loop=T.end), loop=T.end, lufs=-19)]


@piece
def high():
    """one fat, gold, upside-down second"""
    B = Bus(9.0); gliss(B, 0, 0.9, 57, 100, 0.40); [who(p).note(B, 0.2, m, 6.8, curve((0, 0.08), (0.2, 0.44), (0.7, 0.36), (1, 0.05))) for p, m in [('vn1', 93), ('vn1', 90), ('vn2', 86), ('vn2', 81), ('fl', 90)]]
    [who('gl').note(B, 1.0 + 0.62 * i, m, 3, 0.34) for i, m in enumerate([93, 90, 86, 93, 90, 88, 86])]; [who('hp').note(B, 1.3 + 0.62 * i, m, 4, 0.34) for i, m in enumerate([86, 81, 78, 86, 81, 78])]; hit(B, 'Triangle6-Roll_v2_rr1_Sum.wav', 0.8, -20, 0.2, 0.6, cut=4.5); return dict(x=B.done(room=1.5), lufs=-22)


@piece
def land():
    """hands"""
    B = Bus(4.5); t = 0.05; chord(B, t, 1.5, {'cb': [38], 'vc': [50, 57], 'va': [66], 'vn2': [69], 'vn1': [74], 'hn': [62, 66]}, curve((0, 0.62), (0.3, 0.50), (1, 0.08))); who('tm').note(B, t, 50, 2, 0.6); who('gt').note(B, t, 50, 3, 0.6); [who('gt').note(B, t + 0.04 * i, m, 3, 0.5) for i, m in enumerate([57, 62, 66, 69])]; who('cbp').note(B, t, 38, 2, 0.6); return dict(x=B.done(at='studio'), lufs=-20)


@piece
def p3():
    """A lullaby on a music box, with the strings already half asleep. The box runs down"""
    T = Time(0.70, 48, lilt=0.03, breath={11: 1.12, 23: 1.2, 35: 1.1, 41: 1.15, 47: 1.3}); A = Bus(T.end); B = Bus(T.end)
    mel(A, T, 'box', dyn=0.62, tr=12, swell=0); [who('box').note(A, T(i * 3), CHORD[i][2] + 12, 2, 0.42) for i in range(16)]; [who('box').note(A, T(i * 3 + 1.5), CHORD[i][3] + 12, 2, 0.30) for i in range(16)]; whirr(A, T.end)
    strings(B, T, 0.25, parts='vn2 va vc cb', swell=0.05); [who('hp').note(B, T(i * 3 + 2), CHORD[i][4] + 12, 3, 0.24) for i in range(0, 16, 2)]
    return dict(x=A.done(at='room', loop=T.end) + B.done(room=1.2, loop=T.end), loop=T.end, lufs=-25)


@piece
def p4():
    """June. A guitar, a marimba, a flute as high as the diving board"""
    q = 0.405; T = Time(q, 96, lilt=0.03, breath={47: 1.05, 95: 1.07}); B = Bus(T.end)
    for at in (0, 48): oompah(B, T, 'cbp gt', 'gt', 0, 16, at=at, dyn=0.52, short=1.4)
    mel(B, T, 'gt', dyn=0.64, tr=0, swell=0, legato=1.5); mel(B, T, 'mb', [(b, m, d) for b, m, d in MEL], dyn=0.40, swell=0)
    mel(B, T, 'fl', dyn=0.54, tr=12, at=48); mel(B, T, 'cl', COUNTER, dyn=0.46, tr=12, at=48); mel(B, T, 'mb', [(i * 3 + 0.5 + j * 0.5, PAH[i][j % 2] + 12, 0.5) for i in range(16) for j in range(5)], dyn=0.32, at=48, swell=0, shape=False)
    for i in range(32): hit(B, 'Triangle6-HitM_v1_rr1_Sum.wav', T(i * 3 + 1), -25, -0.35, 0.3, cut=0.5); hit(B, 'Triangle6-HitM_v1_rr1_Sum.wav', T(i * 3 + 2), -27, -0.35, 0.3, cut=0.4)
    return dict(x=B.done(at='studio', loop=T.end), loop=T.end, lufs=-23)


@piece
def p4eve():
    """the same water, later. Somebody's accordion on the other side of the lake"""
    T = Time(0.52, 48, lilt=0.04, breath={11: 1.06, 23: 1.14, 41: 1.08, 47: 1.15}); B = Bus(T.end); arps(B, T, 'gt', dyn=0.44, ring='bar', pat=(0, 2, 3, 4, 3, 2)); mel(B, T, 'ac', dyn=0.66, tr=0, legato=0.96); strings(B, T, 0.29); mel(B, T, 'cl', COUNTER, dyn=0.38, tr=12); mel(B, T, 'vn1', dyn=0.40, tr=12, a=24, z=48, at=24)
    return dict(x=B.done(at='studio', room=1.25, loop=T.end, hi=2), loop=T.end, lufs=-22)


@piece
def p5():
    """A piano with a question it can't get out. Rain does the rest"""
    T = Time(0.70, 45, lilt=0.05, breath={3: 1.1, 10.5: 2.6, 16: 1.1, 22.5: 2.6, 29: 1.2, 34.5: 1.5, 43: 2.8}); B = Bus(T.end)
    N = [n for n in MEL if n[0] < 36] + [(36, 69, 1), (37, 71, 1), (38, 76, 2), (40, 69, 1), (41, 71, 1), (42, 76, 3)]; mel(B, T, 'pn', N, dyn=0.42, legato=1.7, swell=0, z=45)
    for i in range(15):
        c = CHORD[i] if i < 12 else CHORD[3]; t = T(i * 3); r = T(i * 3 + 3) - t; who('pn').note(B, t, c[0] + (12 if c[0] < 41 else 0), r, 0.27); who('pn').note(B, T(i * 3 + 1), c[2], r * 0.66, 0.22)
        if i % 4 != 3: who('pn').note(B, T(i * 3 + 2), c[3], r * 0.33, 0.20)
    return dict(x=B.done(at='room', room=0.95, loop=T.end, hi=6), loop=T.end, lufs=-24)


@piece
def oops():
    """noses"""
    B = Bus(2.2); [who('pn').note(B, 0.02 + 0.012 * i, m, 0.5, 0.52) for i, m in enumerate([61, 62, 63, 68, 69])]; who('bns').note(B, 0.42, 45, 0.2, 0.5); who('bns').note(B, 0.62, 44, 0.3, 0.5); return dict(x=B.done(at='room'), lufs=-22)


@piece
def p5yes():
    """and the world says yes: at 6.9"""
    B = Bus(24); T = Time(1.12, 6, lilt=0.0, t0=0.15, breath={5: 1.03}); U = Time(0.62, 18, lilt=0.04, t0=7.0, breath={11: 1.1, 14: 1.3, 17: 1.5})
    mel(B, T, 'pn', dyn=0.42, a=24, z=30, swell=0, legato=1.6); mel(B, T, 'solo', dyn=0.40, a=24, z=30, legato=1.0); strings(B, T, 0.22, 8, 10, 0, swell=0.12); [who('hp').note(B, T(k), m, 3, 0.34) for k, m in ((0, 62), (1, 69), (2, 74), (3, 66), (4, 72), (5, 78))]; gliss(B, 6.25, 0.78, 57, 95, 0.36)
    mel(B, U, 'vn1', dyn=0.60, a=30, z=48, tr=12); mel(B, U, 'vn2', dyn=0.52, a=30, z=48); mel(B, U, 'pn', dyn=0.50, a=30, z=48, swell=0, legato=1.5); strings(B, U, 0.52, 10, 16, 0, 'va vc cb'); mel(B, U, 'hn', COUNTER, dyn=0.54, a=30, z=48); arps(B, U, 'hp', 10, 15, dyn=0.40, tr=12)
    return dict(x=B.done(room=1.15), lufs=-20)


@piece
def p6():
    """The band at the wedding, cut into beats: the reader's own hand turns them. Two to a bar: the bass, and the answer"""
    n = 32; D = 1.45; B = Bus(n * D, tail=0.4); at = []
    for i in range(16):
        t = i * 2 * D + 0.05; at += [round(t, 3), round(t + D, 3)]; b = BASS[i]
        who('cbp').note(B, t, b, 1, 0.58); who('gt').note(B, t, b + 12 if b < 40 else b, 0.7, 0.46); who('bns').note(B, t, b, 0.2, 0.34)
        for m in PAH[i]: who('gt').note(B, t + D, m, 0.42, 0.44); who('ac').note(B, t + D, m, 0.16, 0.36); who('vap').note(B, t + D, m, 0.3, 0.40)
        hit(B, f'Tamb1-Hit_v1_rr{1 + i % 2}_Sum.wav', t + D, -24, -0.3, 0.3)
    return dict(x=B.done(at='studio', room=0.7), at=at, beat=D, lufs=-27, rate='96k')


@piece
def bars():
    """Sixteen bars of strings, each by itself, for whenever a hand is what turns them"""
    D = 4.4; B = Bus(16 * D, tail=0.6); at = []; f = curve((0, 0.20), (0.22, 0.46), (0.6, 0.42), (1, 0.12))
    for i in range(16):
        t = i * D + 0.10; at.append(round(t, 3)); te = TENOR[i][1] if isinstance(TENOR[i], tuple) else TENOR[i]; chord(B, t, 2.7, {'cb': [BASS[i]], 'vc': [BARI[i]], 'va': [te], 'vn2': [ALTO[i]], 'vn1': [ALTO[i] + 12, te + 12]}, f); who('hp').note(B, t, BASS[i] + 12, 3, 0.34); who('hp').note(B, t + 0.10, te + 12, 3, 0.26)
    return dict(x=B.done(room=1.2), at=at, beat=D, lufs=-22, rate='96k')


# ---- Act III
@piece
def p7low():
    """under everything, a floor, and a heart going twice as fast as yours"""
    q = 0.44; N = 16 * 2 * q; B = Bus(N); 
    for k in range(4): chord(B, k * N / 4, N / 4 + 0.2, {'cb': [38], 'vc': [[45, 50], [44, 50], [43, 50], [45, 49]][k], 'va': [[57], [56], [58], [55]][k]}, curve((0, 0.30), (0.5, 0.46), (1, 0.30)))
    for k in range(32): who('tm').note(B, k * q, 38 + 4, 1, 0.42 if k % 2 == 0 else 0.28)
    return dict(x=B.done(room=1.0, loop=N, low=36), loop=N, lufs=-24)


@piece
def p7light():
    """like someone switching on the light in a room you didn't know was dark"""
    T = Time(0.80, 48, lilt=0.03, breath={11: 1.12, 23: 1.16, 32: 1.08, 41: 1.12, 47: 1.16}); B = Bus(T.end); strings(B, T, 0.42, parts='vn2 va vc cb', swell=0.08); mel(B, T, 'vn1', dyn=0.64); mel(B, T, 'solo', dyn=0.46, tr=12, a=24, z=48, at=24); mel(B, T, 'hn', COUNTER, dyn=0.46); arps(B, T, 'hp', dyn=0.34, tr=12, ring='bar'); mel(B, T, 'cl', voices(ALTO), dyn=0.34, a=24, z=48, at=24)
    return dict(x=B.done(room=1.3, loop=T.end), loop=T.end, lufs=-20)


@piece
def p8():
    """The kitchen again, an octave down: now it's your back"""
    q = 0.462; T = Time(q, 96, lilt=0.035, breath={47: 1.06, 95: 1.10}); B = Bus(T.end); H = Bus(T.end)
    for at in (0, 48): oompah(B, T, 'cbp', 'gt', 0, 16, at=at, dyn=0.53, short=0.7)
    mel(B, T, 'vc', dyn=0.60, tr=-12); mel(B, T, 'bn', dyn=0.54, tr=-12, at=48, z=24); mel(B, T, 'vc', dyn=0.58, tr=-12, a=24, z=48, at=72); mel(B, T, 'cl', COUNTER, dyn=0.44, tr=12, at=48)
    for at in (0, 48):
        strings(H, T, 0.56, at=at, parts='vn2 va cb'); mel(H, T, 'vn1', dyn=0.68, tr=12, at=at); mel(H, T, 'hn', dyn=0.56, tr=-12, at=at); mel(H, T, 'vc', COUNTER, dyn=0.58, at=at); arps(H, T, 'hp', at=at, dyn=0.44, tr=12, pat=(0, 1, 2, 3, 4, 5, 4, 3, 2), step=1 / 3)
    return [dict(name='p8', x=B.done(at='studio', loop=T.end), loop=T.end, lufs=-23), dict(name='p8up', x=H.done(room=1.2, loop=T.end), loop=T.end, lufs=-19)]


@piece
def p8dad():
    """an accordion in a kitchen thirty years ago, through a wall, through a sky"""
    B = Bus(20); T = Time(0.66, 24, lilt=0.05, t0=0.4, breath={6: 1.1, 12: 1.15, 17: 1.4, 20: 1.3}); P_ac = Accordion(pan=0.0, send=0.9, gain=-9.0, width=0.4); mel(B, T, P_ac, dyn=0.48, a=24, z=48); [P_ac.note(B, T(i * 3 + k), m - 12, 0.5, 0.28) for i in range(7) for k in (1, 2) for m in PAH[i + 8]]; strings(B, T, 0.24, 8, 16, 0, 'vc cb', swell=0.05)
    return dict(x=B.done(room=1.65), lufs=-24)


@piece
def p9():
    """The pad of days. A guitar and a few low strings that go on from the first leaf you turn until your father's; and over them, in step, the tune. It is handed round:
    every two bars belong to whoever was nearest that day. The game lets it come forward while leaves turn, and sends it back while somebody remembers"""
    T = Time(0.52, 96, lilt=0.045, breath={11: 1.03, 23: 1.06, 35: 1.03, 47: 1.10, 71: 1.06, 95: 1.12}); B = Bus(T.end); H = Bus(T.end); P.setdefault('cello9', Player('CelloEnsSusVib', pan=0.24, send=0.36, gain=1.0, width=0.3))
    arps(B, T, 'gt', dyn=0.42, ring='bar', pat=(0, 2, 3, 4, 3, 2)); arps(B, T, 'gt', at=48, dyn=0.40, ring='bar', pat=(0, 3, 2, 4, 3, 4)); arps(B, T, 'hp', at=48, dyn=0.26, tr=12, pat=(2, 4, 5), step=1.0)
    strings(B, T, 0.25, parts='va vc cb', swell=0.05); strings(B, T, 0.27, at=48, parts='vn2 va vc cb', swell=0.05)
    hand = [('fl', 12, 0, 6, 0.56), ('cl', 0, 6, 12, 0.56), ('cello9', -12, 12, 18, 0.58), ('ob', 0, 18, 24, 0.52), ('solo', 0, 24, 30, 0.56), ('hn', -12, 30, 36, 0.54), ('vn1', 12, 36, 42, 0.52), ('box', 12, 42, 48, 0.56),
            ('mb', 0, 48, 54, 0.60), ('bn', -12, 54, 60, 0.58), ('cl', 0, 60, 66, 0.54), ('box', 12, 66, 72, 0.56), ('vn1', 0, 72, 78, 0.56), ('fl', 12, 78, 84, 0.56), ('cello9', -12, 84, 90, 0.58), ('gl', 12, 90, 96, 0.42)]
    for p, tr, a, z, v in hand: mel(H, T, p if p != 'cello9' else P[p], dyn=v, tr=tr, a=a % 48, z=z - a // 48 * 48, at=a, swell=0.08 if p not in ('box', 'mb', 'gl') else 0)
    for p, tr, a, z, v in [('gt', 0, 48, 54, 0.50), ('cl', 0, 72, 84, 0.34), ('solo', 0, 36, 42, 0.34), ('vn1', 12, 84, 90, 0.34)]: mel(H, T, p, dyn=v, tr=tr, a=a % 48, z=z - a // 48 * 48, at=a, swell=0)
    for at in (0, 48): oompah(H, T, 'cbp', 'vap', 0, 16, at=at, dyn=0.40); mel(H, T, 'hnm', COUNTER, dyn=0.32, at=at)
    E = Bus(13); t = Time(0.80, 12, lilt=0.05, t0=0.15, breath={4: 1.1, 6: 1.2}); mel(E, t, 'boxs', dyn=0.60, tr=12, a=36, z=48, swell=0); mel(E, t, P['cello9'], dyn=0.34, tr=-12, a=36, z=48); strings(E, t, 0.22, 12, 15, 0, 'va vc cb', swell=0.05)                # the last leaf
    chord(E, t(9), 4.6, {'vc': [50], 'va': [57, 62], 'cb': [38]}, curve((0, 0.10), (0.3, 0.26), (1, 0.0)))
    return [dict(name='p9', x=B.done(at='studio', room=1.1, loop=T.end), loop=T.end, lufs=-25), dict(name='p9up', x=H.done(at='studio', room=1.15, loop=T.end), loop=T.end, lufs=-20), dict(name='p9end', x=E.done(room=1.3), lufs=-25)]


@piece
def p10():
    """a cello and what is left of the piano. It hurts a little, low down"""
    T = Time(0.74, 48, lilt=0.05, breath={5: 1.08, 11: 1.3, 23: 1.35, 34: 1.15, 41: 1.2, 47: 1.4}); B = Bus(T.end); mel(B, T, P.setdefault('cello9', Player('CelloEnsSusVib', pan=0.24, send=0.36, gain=1.0, width=0.3)), dyn=0.52, tr=-12, swell=0.10)
    for i in range(16): c = CHORD[i]; t = T(i * 3); r = T(i * 3 + 3) - t; who('pn').note(B, t, c[0], r, 0.42); [who('pn').note(B, T(i * 3 + 1) + 0.02 * k, m, r * 0.66, 0.36) for k, m in enumerate(PAH[i])]
    return dict(x=B.done(at='studio', room=1.05, loop=T.end, hi=3), loop=T.end, lufs=-24)


@piece
def p10lift():
    """as long as your arms will let you"""
    T = Time(0.84, 48, lilt=0.02, breath={11: 1.1, 23: 1.12, 33: 1.1, 47: 1.1}); B = Bus(T.end); strings(B, T, 0.48, swell=0.10); mel(B, T, 'vn1', dyn=0.58, tr=12, swell=0.10); mel(B, T, 'solo', dyn=0.44, a=0, z=48); mel(B, T, 'hn', COUNTER, dyn=0.50); mel(B, T, 'fl', voices([a + 12 for a in ALTO]), dyn=0.32); arps(B, T, 'hp', dyn=0.36, tr=12, pat=(0, 1, 2, 3, 4, 5, 4, 3, 2), step=1 / 3)
    return dict(x=B.done(room=1.35, loop=T.end), loop=T.end, lufs=-19)


# ---- Act IV
@piece
def p11():
    """a guitar in the last of the light, a clarinet that knows it by heart"""
    T = Time(0.56, 96, lilt=0.05, breath={11: 1.06, 23: 1.12, 41: 1.06, 47: 1.12, 71: 1.12, 95: 1.16}); B = Bus(T.end); arps(B, T, 'gt', dyn=0.40, ring='bar', pat=(0, 2, 3, 4, 3, 2)); mel(B, T, 'gt', dyn=0.62, swell=0, legato=1.5); arps(B, T, 'gt', at=48, dyn=0.40, ring='bar', pat=(0, 2, 3, 4, 3, 2)); mel(B, T, 'cl', dyn=0.62, at=48); mel(B, T, P.setdefault('cello9', Player('CelloEnsSusVib', pan=0.24, send=0.36, gain=1.0, width=0.3)), COUNTER, dyn=0.32, at=48); strings(B, T, 0.20, at=48, parts='vn2 va'); [who('box').note(B, T(b), m, 2, 0.22) for b, m in ((22, 81), (23, 83), (46, 86), (70, 88), (94, 81), (95, 83))]
    return dict(x=B.done(at='room', room=1.1, loop=T.end), loop=T.end, lufs=-23)


@piece
def p12():
    """everybody in one kitchen, and somebody has brought an accordion"""
    q = 0.418; T = Time(q, 96, lilt=0.04, breath={47: 1.05, 95: 1.07}); B = Bus(T.end)
    for at in (0, 48): oompah(B, T, 'cbp', 'gt', 0, 16, at=at, dyn=0.52, short=0.7); oompah(B, T, 'bns', 'vap', 0, 16, at=at, dyn=0.36, short=0.6)
    mel(B, T, 'ac', dyn=0.56, legato=0.92); mel(B, T, 'cl', COUNTER, dyn=0.44, tr=12); mel(B, T, 'solo', dyn=0.54, at=48, tr=0); mel(B, T, 'ac', [(b, m - 9 if False else m, d) for b, m, d in COUNTER], dyn=0.42, tr=12, at=48); mel(B, T, 'gl', [(b, m, d) for b, m, d in MEL if b in (3, 9, 27, 30, 42)], dyn=0.32, tr=12, at=48, swell=0)
    [hit(B, f'Tamb1-Hit_v1_rr{1 + i % 2}_Sum.wav', T(i * 3 + 1 + i % 2), -26, -0.35, 0.3) for i in range(32)]
    [who('cls').note(B, T(o), m, 0.2, 0.44) for b0 in (9, 21, 57, 69) for o, m in ((b0 + 1, 81), (b0 + 1.5, 83), (b0 + 2, 86))]
    return dict(x=B.done(at='room', loop=T.end), loop=T.end, lufs=-22)


@piece
def th():
    """ONE. MORE. TIME. Three throws, each higher. And then 14 s in: all of it, up there, and down again"""
    B = Bus(28, tail=0.5); at = [0.12, 3.62, 7.12, 14.0]
    for k, m in enumerate([69, 71, 78]):
        t = at[k]; g = curve((0, 0.72 + 0.09 * k), (0.2, 0.62 + 0.09 * k), (1, 0.10 if k < 2 else 0.36)); d = 1.3 if k < 2 else 3.2; chord(B, t, d, {'vn1': [m, m + 12], 'vn2': [m], 'va': [[62, 66], [62, 67], [66, 74]][k], 'vc': [[50, 57], [47, 55], [50, 57]][k], 'cb': [[38], [43], [38]][k], 'hn': [[62, 66], [59, 67], [62, 69]][k], 'tb': [[57], [55], [50, 57]][k], 'tr': [m], 'fl': [m + 12]}, g, rel=0.3); who('tm').note(B, t, [45, 45, 50][k], 2, 0.72 + 0.08 * k); who('gl').note(B, t, m + 12, 2, 0.6); gliss(B, t + 0.02, 0.5, 57 + 3 * k, 90 + 4 * k, 0.40)
    hit(B, 'cymbal-crash1_mf_rr1.wav', at[2], -8, 0.2, 0.5, cut=5)
    s = at[3]; q = 0.52; [who(p).note(B, s, m, 5.3, curve((0, 0.10), (0.15, 0.42), (0.75, 0.40), (1, 0.62))) for p, m in (('vn1', 93), ('vn1', 90), ('vn2', 86), ('vn2', 81), ('fl', 90), ('va', 74))]                                   # nobody has to come down
    for b, m, d in [(0, 81, 1), (1, 83, 1), (2, 90, 3), (5, 88, 1), (6, 86, 2)]: who('solo').note(B, s + 0.7 + b * q, m, d * q, 0.46, soft=b > 0)
    [who('hp').note(B, s + 0.5 + 0.40 * i, m, 4, 0.34) for i, m in enumerate([86, 90, 93, 98, 93, 90, 86, 90, 93, 98])]; [who('gl').note(B, s + 0.9 + 0.8 * i, m, 3, 0.30) for i, m in enumerate([93, 90, 95, 93, 90])]
    e = s + 5.45; hit(B, 'susCymb1-cresc-Median_v1.wav', e, -9, 0.1, 0.5, peak=True, cut=4.5); chord(B, e, 0.9, {'cb': [38], 'vc': [50, 57], 'va': [62, 66], 'vn2': [74], 'vn1': [78, 86], 'hn': [62, 69], 'tb': [50, 57], 'tr': [74], 'fl': [90]}, curve((0, 0.86), (1, 0.5)), rel=0.25); who('tm').note(B, e, 50, 2, 0.9)
    for k, (m, d) in enumerate([(81, 0.2), (78, 0.2), (74, 0.2), (69, 0.2), (74, 0.9)]): who('vnp').note(B, e + 1.15 + 0.21 * k, m, d, 0.62); who('fls').note(B, e + 1.15 + 0.21 * k, m, d, 0.5)
    who('bns').note(B, e + 1.99, 50, 0.3, 0.6); who('cbp').note(B, e + 1.99, 38, 1, 0.66); return dict(x=B.done(room=1.15), at=at, beat=0, lufs=-17)


# ---- Act V
@piece
def p13():
    """The music box has lost some teeth. The strings know which"""
    lost = {2, 8, 14, 20, 29, 33, 38}; T = Time(0.96, 48, lilt=0.03, breath={2.5: 1.5, 10.5: 2.2, 22.5: 2.4, 34.5: 2.0, 46: 2.6}); A = Bus(T.end); B = Bus(T.end); mel(A, T, 'box', [n for n in MEL if n[0] not in lost], dyn=0.50, tr=12, swell=0); [who('box').note(A, T(i * 3), CHORD[i][2] + 12, 2, 0.28) for i in range(16) if i % 4 != 2]; whirr(A, T.end, -50)
    mel(B, T, 'solo', [n for n in MEL if n[0] in lost], dyn=0.24, tr=0, legato=1.6, swell=0.10, soft=False); strings(B, T, 0.18, parts='va vc cb', swell=0.06)
    return dict(x=A.done(at='room', loop=T.end) + B.done(room=1.4, loop=T.end), loop=T.end, lufs=-27)


@piece
def p13yes():
    """leans in close, and says yes"""
    B = Bus(27); T = Time(0.90, 24, lilt=0.03, t0=0.35, breath={9: 1.12, 14: 1.1, 17: 1.2, 21: 1.3}); c9 = P.setdefault('cello9', Player('CelloEnsSusVib', pan=0.24, send=0.36, gain=1.0, width=0.3)); [who('hp').note(B, 0.05 + 0.10 * i, m, 5, 0.38) for i, m in enumerate([50, 57, 62, 66, 69, 74, 78])]
    strings(B, T, 0.42, 8, 16, 0, 'vn2 va vc cb', swell=0.10); mel(B, T, 'solo', dyn=0.52, tr=12, a=24, z=48); mel(B, T, c9, dyn=0.50, tr=-12, a=24, z=48); mel(B, T, 'hn', COUNTER, dyn=0.38, a=24, z=48); mel(B, T, 'vn1', dyn=0.36, a=30, z=48, at=6); [who('box').note(B, T(18) + t, m, 3, 0.44) for t, m in ((1.6, 81), (2.6, 83), (4.0, 86))]
    return dict(x=B.done(room=1.35), lufs=-21)


@piece
def breaths():
    """Nine breaths. Each can be held as long as you like, and each has one more person in it"""
    C = [{'cb': [38], 'vc': [45, 50]}, {'cb': [37], 'vc': [45, 52], 'va': [57, 61]}, {'cb': [35], 'vc': [47, 54], 'va': [57, 62], 'vn2': [66]}, {'cb': [33], 'vc': [50, 57], 'va': [62], 'vn2': [66, 69], 'cl': [69]}, {'cb': [31], 'vc': [43, 50], 'va': [59, 62], 'vn2': [66], 'cl': [66], 'hn': [57]},
         {'cb': [30], 'vc': [45, 50], 'va': [57, 62], 'vn2': [66, 69], 'cl': [74], 'hn': [62], 'fl': [78]}, {'cb': [31], 'vc': [43, 50], 'va': [58, 64], 'vn2': [69], 'vn1': [74], 'cl': [70], 'hn': [62], 'fl': [81]}, {'cb': [33], 'vc': [45, 52], 'va': [55, 59], 'vn2': [62, 67], 'vn1': [71, 79], 'cl': [67], 'hn': [59, 62], 'fl': [83], 'tb': [45]},
         {'cb': [38], 'vc': [50, 57], 'va': [62, 66], 'vn2': [69, 74], 'vn1': [78, 86], 'fl': [90], 'ob': [78], 'cl': [74], 'hn': [62, 66], 'tb': [50, 57], 'tr': [69]}]
    D = 9.0; a, z, f = 2.6, 7.6, 1.6; X = []; marks = []
    for i, c in enumerate(C):
        B = Bus(D, tail=0.2); chord(B, 0.22, D + 1, c, 0.44 + 0.012 * i); x = B.done(room=1.35); A, Z, F = int(a * SR), int(z * SR), int(f * SR); w = np.linspace(0, 1, F)[:, None]; x[Z - F:Z] = x[Z - F:Z] * np.sqrt(1 - w) + x[A - F:A] * np.sqrt(w); x = np.concatenate([x[:Z], x[A:A + int(0.25 * SR)]]); x *= db(-23 + 0.7 * i - loud(x[A:Z])); g = int(0.05 * SR); x[-g:] *= np.linspace(1, 0, g)[:, None]; s = sum(len(q) for q in X) / SR; marks.append([round(s, 4), round(s + a, 4), round(s + z, 4)]); X.append(x.astype(np.float32))
    return dict(x=np.concatenate(X), raw=True, marks=marks)


# ---- the end, which is the beginning
@piece
def dawn():
    """the night goes by"""
    B = Bus(21); chord(B, 0.3, 17.5, {'cb': [38], 'vc': [45, 50]}, curve((0, 0.02), (0.3, 0.26), (0.8, 0.30), (1, 0.03))); who('va').note(B, 4.5, 57, 13, curve((0, 0.02), (0.4, 0.28), (1, 0.03))); who('vn2').note(B, 7.5, 74, 10.5, curve((0, 0.02), (0.5, 0.28), (1, 0.03))); who('vn1').note(B, 9.0, 86, 9, curve((0, 0.02), (0.6, 0.28), (1, 0.02)))
    for t, p, ns in ((10.0, 'fl', (81, 83, 90)), (13.0, 'cl', (69, 71, 76)), (15.9, 'ob', (69, 71, 73))): [who(p).note(B, t + 0.62 * k, m, 0.62 if k < 2 else 1.9, 0.40 if k < 2 else curve((0, 0.42), (0.3, 0.46), (1, 0.12)), soft=k > 0) for k, m in enumerate(ns)]; [who('hp').note(B, t + 1.24 + 0.12 * k, m, 4, 0.28) for k, m in enumerate((62, 69, 74, 78) if p == 'fl' else (57, 64, 69, 73))]
    return dict(x=B.done(room=1.35), lufs=-24)


@piece
def end():
    """Everybody. First one by one, the way you met them, and then all at once"""
    q = 0.432; T = Time(q, 6 + 48 + 48 + 18, lilt=0.03, breath={5: 1.05, 29: 1.04, 53: 1.12, 77: 1.05, 99: 1.12, 102: 1.25, 106: 1.6, 110: 2.0, 114: 2.2}); B = Bus(T.end + 3); a = 6; b2 = 54
    for i in (0, 1): who('cbp').note(B, T(i * 3), [38, 45][i], 1, 0.52); [who(p).note(B, T(i * 3 + k), m, 0.35, 0.42) for k in (1, 2) for m in (62, 66) for p in ('gt', 'vap')]
    oompah(B, T, 'cbp', 'vap gt', 0, 16, at=a, dyn=0.42, short=0.7); strings(B, T, 0.26, 4, 16, a + 12)
    mel(B, T, 'vnp', dyn=0.72, a=0, z=12, at=a, swell=0); mel(B, T, 'gl', dyn=0.50, tr=12, a=0, z=12, at=a, swell=0); mel(B, T, 'ac', dyn=0.68, a=12, z=24, at=a + 12); mel(B, T, 'gt', dyn=0.68, a=24, z=30, at=a + 24, swell=0, legato=1.4); mel(B, T, 'fl', dyn=0.60, tr=12, a=24, z=36, at=a + 24); mel(B, T, 'pn', dyn=0.70, a=30, z=42, at=a + 30, swell=0, legato=1.3); mel(B, T, 'cl', dyn=0.66, a=36, z=48, at=a + 36); mel(B, T, 'vc', COUNTER, dyn=0.40, a=12, z=48, at=a + 12)
    gliss(B, T(b2) - 0.75, 0.75, 50, 98, 0.46); hit(B, 'susCymb1-cresc-Median_v1.wav', T(b2), -10, 0.1, 0.5, peak=True, cut=5)
    oompah(B, T, 'cbp vcp', 'vnp vap gt', 0, 14, at=b2, dyn=lambda i: 0.56 + 0.006 * i); strings(B, T, 0.52, 0, 16, b2); strings(B, T, 0.46, 0, 16, b2, 'tb'); mel(B, T, 'vn1', dyn=0.76, tr=12, at=b2); mel(B, T, 'vn2', dyn=0.60, tr=0, at=b2); mel(B, T, 'fl', dyn=0.60, tr=12, at=b2); mel(B, T, 'tr', dyn=0.56, a=24, z=48, at=b2 + 24); mel(B, T, 'ac', dyn=0.42, at=b2); mel(B, T, 'hn', COUNTER, dyn=0.62, at=b2); mel(B, T, 'vc', COUNTER, dyn=0.58, at=b2); arps(B, T, 'hp', 0, 14, at=b2, dyn=0.46, tr=12, pat=(0, 1, 2, 3, 4, 5, 4, 3, 2), step=1 / 3); mel(B, T, 'gl', [(b, m, d) for b, m, d in MEL if b % 3 == 0], dyn=0.44, tr=12, at=b2, swell=0)
    for i, m in enumerate(BASS): who('tm').note(B, T(b2 + i * 3), 50 if m in (38, 42, 47) else 45, 1.5, 0.52 + (0.14 if i in (0, 8, 14) else 0)) if i < 15 else None
    [hit(B, 'cymbal-crash1_mf_rr1.wav', T(b2 + b), -10, 0.2, 0.5, cut=5) for b in (24, 42)]
    c0 = b2 + 48                                                                                                            # and it runs down, the way a box does
    for b, m, d in [(0, 81, 1), (1, 83, 1), (2, 90, 3)]: who('fl').note(B, T(c0 + b), m, T(c0 + b + d) - T(c0 + b), 0.40, soft=b > 0)
    for b, m, d in [(4, 69, 1), (5, 71, 1), (6, 76, 3)]: who('hn').note(B, T(c0 + b), m, T(c0 + b + d) - T(c0 + b), 0.38, soft=b > 4)
    for b, m in [(8, 81), (9, 83), (11, 86)]: who('box').note(B, T(c0 + b), m, 3, 0.56)
    chord(B, T(c0), T(c0 + 8) - T(c0), {'vn2': [66], 'va': [62], 'vc': [57], 'cb': [38]}, curve((0, 0.36), (1, 0.22))); chord(B, T(c0 + 8), T(c0 + 16) - T(c0 + 8), {'vn2': [66], 'va': [62], 'vc': [50], 'cb': [38], 'vn1': [81]}, curve((0, 0.20), (0.4, 0.26), (1, 0.02))); return dict(x=B.done(room=1.1), lufs=-17.5)


@piece
def hand():
    """What the old hand goes past on its way to the other one: two bars from every place you have been"""
    D = 5.2; B = Bus(8 * D, tail=0.4); at = []; c9 = P.setdefault('cello9', Player('CelloEnsSusVib', pan=0.24, send=0.36, gain=1.0, width=0.3)); q = 0.52
    def go(k, bars, plays, under=0.24, q=q, tr={}):
        t0 = k * D + 0.15; at.append(round(t0, 3)); t = lambda b: t0 + b * q; a = bars[0] * 3; z = (bars[-1] + 1) * 3
        for p, v in plays.items():
            pl = c9 if p == 'cello9' else who(p); last = None
            for b, m, d in MEL:
                if a <= b < z: pl.note(B, t(b - a), m + tr.get(p, 0), (min(b + d, z) - b) * q * 0.98, v, soft=last == b); last = b + d
        for i in bars:
            te = TENOR[i][0] if isinstance(TENOR[i], tuple) else TENOR[i]; o = (i - a // 3) * 3
            chord(B, t(o), 3 * q + 0.25, {'vc': [BARI[i]], 'va': [te], 'vn2': [ALTO[i]], 'cb': [BASS[i]]}, curve((0, under * 0.6), (0.5, under), (1, under * 0.4)))
    go(0, [0, 1], {'pn': 0.52}); go(1, [2, 3], {'ac': 0.50, 'box': 0.40}, tr={'box': 12}); [who('gt').note(B, 1 * D + 0.15 + k * q, m, 0.4, 0.38) for k in (1, 2, 4, 5) for m in ((67, 71) if k < 3 else (64, 67))]; go(2, [4, 5], {'vn1': 0.52}, 0.36); go(3, [6, 7], {'gt': 0.56, 'fl': 0.40}, tr={'fl': 12})
    go(4, [8], {'cello9': 0.50}, 0.16, q=0.95, tr={'cello9': -12}); go(5, [10, 11], {'gt': 0.46, 'cl': 0.52}, 0.26); go(6, [12], {'bn': 0.52}, 0.22, q=0.62, tr={'bn': -12}); go(7, [13, 14], {'vn1': 0.52, 'cello9': 0.46, 'solo': 0.36}, 0.46, q=0.66, tr={'cello9': -12, 'solo': 12})
    return dict(x=B.done(room=1.25), at=at, beat=D, lufs=-22, rate='96k')
