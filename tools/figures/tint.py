"""Give the white furniture a little colour, so that nothing gets lost in front of a white wall.

    python tools/figures/tint.py ORIGINALS game/assets/figures [name …]

ORIGINALS holds the pictures as make.py and big.py left them (armchair, bookshelf, floorlamp, nightlamp, cat, you-old-shout and mum-read, each
.webp, and the packets big1.json, big4.json and big5.json; the white ones are in the repository at commit 0865b1c). What gets which colour is given by outlines
(in the pixels of the small picture), one over the other like paint. The paint takes the light and shade of the paper under it, and it
keeps off everything that has a colour of its own: clothes, hair, leaves (a third entry says how much colour of its own still counts as white: 0.27).
"""
import base64, glob, io, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ALL = [(-60, -60), (1100, -60), (1100, 1100), (-60, 1100)]
box = lambda x, y, w, h: [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
oval = lambda x, y, a, b=None, n=60: [(x + np.cos(i / n * 2 * np.pi) * a, y + np.sin(i / n * 2 * np.pi) * (b or a)) for i in range(n)]
def line(p, w):                                          # a stroke, as an outline
    p = np.array(p, float); d = np.gradient(p, axis=0); n = np.c_[-d[:, 1], d[:, 0]] / np.hypot(*d.T)[:, None] * w / 2; t = np.sin(np.linspace(0.12, 0.88, len(p)) * np.pi)[:, None] ** 0.5
    return [tuple(q) for q in np.r_[p + n * t, (p - n * t)[::-1]]]


CHAIR, SLIPPER, SOLE = 0x8DB5A9, 0xB98262, 0xF0C765
WOOD, SHADE, FRINGE = 0xDBB07C, 0xF6DC9C, 0xE5A866
FUR, TABBY, WHITE, PINK, NOSE, LID = 0xB4BBC4, 0x949DAA, 0xFFFFFF, 0xF1BDB9, 0xE48A92, 0x5B5D68
RED, MUSTARD, TEAL, BLUE, ROSE, GREEN, NAVY, CREAM, ORANGE, PLUM = 0xCF5F52, 0xEAB957, 0x74AAA2, 0x86ACCB, 0xE3A29C, 0x98B987, 0x5F7BA0, 0xF3E5C6, 0xE39459, 0xA97F9E

PAINT = {
    # the chair, the old man's slippers, the child's shoes
    'armchair': dict(size=(806, 1024), shapes=[
        ([(578, 520), (586, 560), (588, 590), (586, 598), (579, 612), (567, 623), (557, 631), (560, 645), (566, 664), (570, 680), (571.5, 699), (567, 720), (561, 728), (557, 744), (565, 757), (558.5, 778), (557.5, 807), (551, 857), (547.5, 892), (550, 895), (546, 931), (532.5, 932), (535, 962), (536, 1030), (900, 1030), (900, 380), (660, 380), (575, 440)], CHAIR),
        ([(458.3, 724), (469, 724), (471.5, 744), (464.5, 760), (457, 745)], CHAIR),
        ([(136, 640), (143, 690), (159.5, 691), (165, 707), (177, 721), (196, 732.5), (204, 742), (201, 750), (204, 765), (205, 782), (205.5, 807), (210.5, 857), (214.5, 907), (215.5, 947), (217, 1030), (-60, 1030), (-60, 760), (60, 760), (110, 640)], CHAIR),
        ([(214, 948), (228, 951.5), (236, 941), (250, 937), (268, 934), (290, 932), (304, 936.5), (309, 945), (330, 960), (345, 1040), (205, 1040)], SLIPPER),
        ([(395, 931), (412, 927), (463, 917.5), (464, 921), (505, 928), (532, 932), (535, 962), (541, 1040), (380, 1040)], SOLE)]),
    # honey wood, coloured spines, a blue sea on the globe, two photographs, and a clock one can read
    'bookshelf': dict(size=(455, 1024), clean=[box(36, 351, 14, 9)], shapes=[
        (ALL, WOOD),
        ([(28, 133), (42.6, 133), (53.5, 217.3), (39, 217.3)], TEAL), ([(42.6, 143), (61, 138.5), (72.5, 217.3), (54, 217.3)], CREAM), ([(60, 127.5), (73.5, 126.5), (91.5, 217.3), (75.6, 217.3)], RED), ([(75.6, 131), (90, 129.5), (103, 165), (112, 217.3), (96.5, 217.3)], BLUE),
        (oval(167.5, 158, 51.5), 'globe'),
        ([(290, 119), (300, 112), (399, 107), (383, 217.3), (270, 217.3)], ROSE), ([(299.5, 129.5), (381.5, 122), (369.5, 217.3), (283, 217.3)], 0xD3E7EC), ([(293, 170), (318, 160), (345, 172), (376, 161), (369.5, 217.3), (283, 217.3)], 0xA9C69A), (oval(352, 146, 9.5), 0xF4C95D),
        ([(55, 251), (67, 247), (74, 251), (85, 343.4), (74, 343.4)], MUSTARD), ([(69, 235.5), (80.3, 233.5), (99.5, 343.4), (85, 343.4)], NAVY), ([(83, 252), (96.5, 246.5), (133, 343.4), (117, 343.4)], ORANGE), ([(96.5, 247), (111, 239), (127, 266.5), (160, 343.4), (139.7, 343.4)], GREEN),
        ([(290, 263), (296, 258), (391, 258), (396, 264), (379, 343.4), (268.5, 343.4)], NAVY), ([(301.5, 279.5), (369.7, 277.5), (358, 327), (290, 328)], 0xF6DFC0), ([(296, 306), (314, 296), (333, 309), (361, 300), (358, 327), (290, 328)], 0x8FBCCB),
        (oval(138.2, 439.4, 55, 54.2), 0xE6B65C), (oval(141.2, 438, 46.2), 'clock'),
        ([(296, 392), (314.5, 397), (286.5, 501), (269.5, 500)], RED), ([(318, 379), (336.5, 381), (310.7, 501), (295.6, 501)], CREAM), ([(342.6, 355), (351, 355), (358, 378), (331.7, 501), (311, 501)], BLUE), ([(357, 379), (398, 380), (409, 452), (406, 496), (404, 501), (331.7, 501)], MUSTARD),
        ([(30, 550), (59, 537), (67, 566), (91.5, 715), (76.5, 717.2)], NAVY), ([(58, 567), (79, 561), (85, 556), (88.5, 575), (113.5, 714), (91, 717.4)], ROSE), ([(84, 582), (92, 570), (109, 570), (108.5, 584), (151, 711), (130, 717.2)], GREEN), ([(108, 584), (119, 565), (124, 581), (168, 710), (152, 717)], RED), ([(123.5, 582), (144, 571), (150, 597), (191, 709), (171.5, 717)], CREAM), ([(150, 597), (165.6, 582), (223.5, 697), (219, 709), (201.5, 717)], TEAL),
        ([(54.5, 805), (57, 788), (84, 780), (90, 773), (104, 798), (127.5, 947.6), (105, 952.7)], ORANGE), ([(83, 807), (103, 797.6), (113, 782), (128, 803), (135, 816), (170.3, 941), (147, 952.7)], BLUE), ([(114.7, 824), (135, 815), (139, 799), (206, 943), (183, 952.7)], PLUM),
        ([(367, 782), (392, 788), (393, 803), (340, 952), (326.5, 948), (314.5, 921)], MUSTARD), ([(391.8, 758), (402, 762), (424, 777), (421, 783), (365.7, 948), (348, 941), (394, 803), (383, 787)], RED),
    ]),
    # a pale yellow shade with a honey fringe, on a wooden foot
    'floorlamp': dict(size=(458, 1024), shapes=[
        (ALL, WOOD), (box(-60, -60, 580, 416), FRINGE), ([(-60, 330), (196, 330), (198, 354), (212, 364), (243, 363.5), (243, 420), (520, 420), (520, 330)], FRINGE), ([(-60, 420), (-60, 330), (198, 330), (198, 354), (209, 364), (209, 420)], FRINGE),
        ([(-60, -60), (520, -60), (520, 320), (447, 320), (437, 312), (424, 283), (411, 296), (395, 304), (378, 306.5), (362, 304.5), (345, 297), (328, 285), (312.5, 271), (298, 281), (280, 291), (262, 299), (243, 303), (228, 303.7), (205, 301), (185, 295), (166, 284), (149.5, 267), (133, 281), (115, 293), (98, 301), (76, 305.5), (58, 303), (47, 297), (42, 286), (35, 300), (28, 314), (18, 320), (-60, 322)], SHADE)]),
    # the kitchen chair he shouts from, and his slippers again
    'you-old-shout': dict(size=(442, 1024), shapes=[
        ([(-60, 250), (70, 250), (104, 380), (108, 470), (112, 560), (112, 640), (98, 664), (105, 664), (113, 690.5), (126, 717), (116, 727), (125, 738), (117, 751), (117, 796), (121, 827), (124, 877), (125, 938), (118, 960), (100, 1090), (-60, 1090)], WOOD, 0.44),
        ([(245, 694), (262, 700), (284, 722), (294, 738), (296, 775), (295, 817), (293, 890), (290, 910), (220, 910), (218, 817), (222, 790), (221, 756), (226, 717)], WOOD),
        ([(374, 643), (387, 675), (397, 701), (397.5, 748), (395, 817), (390.5, 869), (384, 898), (381.5, 931), (400, 950), (520, 950), (520, 590), (374, 590)], WOOD),
        ([(125, 941), (145, 944.5), (165, 939.5), (214, 942), (240, 950), (240, 1100), (60, 1100), (60, 960)], SLIPPER), ([(270, 942), (296, 934.5), (379, 932.5), (396, 954), (520, 955), (520, 1100), (260, 1100)], SLIPPER)]),
    # the stool mum reads on, and her shoes
    'mum-read': dict(size=(564, 1024), shapes=[
        ([(-60, 560), (340, 560), (340, 1100), (-60, 1100)], WOOD), ([(345, 860), (374, 868), (390, 925), (394, 962), (345, 975)], WOOD),
        ([(393, 937), (420, 936), (450, 925), (480, 904), (488, 899), (520, 880), (640, 900), (640, 1100), (380, 1100), (392, 958)], ROSE)]),
    # a grey tabby with a white face, a white bib and white paws
    'cat': dict(size=(790, 1024), shapes=[
        (ALL, FUR), (oval(389, 452, 158, 92), WHITE), ([(322, 541), (458, 541), (440, 640), (418, 720), (392, 770), (372, 710), (345, 640)], WHITE), (oval(291, 652, 64, 47), WHITE), (oval(478, 660, 64, 47), WHITE), (oval(590, 985, 95, 60), WHITE),
        ([(140, 62), (131, 165), (205, 112)], PINK), ([(630, 58), (640, 165), (565, 112)], PINK), ([(350, 322), (428, 322), (392, 368)], NOSE), (line([(389, 366), (389, 392), (372, 410), (350, 412)], 7), LID), (line([(389, 392), (406, 410), (428, 412)], 7), LID),
        (line([(220, 236), (232, 268), (256, 290), (284, 297), (318, 286)], 12), LID), (line([(446, 243), (458, 272), (482, 292), (510, 297), (544, 288)], 12), LID),
        ([(368, 82), (410, 82), (398, 190), (382, 190)], TABBY), ([(300, 86), (332, 84), (344, 168), (330, 170)], TABBY), ([(446, 84), (478, 86), (450, 170), (436, 168)], TABBY),
        ([(8, 770), (18, 720), (118, 762), (128, 790)], TABBY), ([(24, 870), (10, 820), (150, 836), (172, 858)], TABBY), ([(74, 962), (46, 918), (196, 872), (228, 880)], TABBY), ([(780, 800), (772, 745), (680, 790), (672, 812)], TABBY), ([(778, 870), (782, 824), (690, 850), (680, 872)], TABBY)]),
    # a warm shade, a wooden foot, two books
    'nightlamp': dict(size=(747, 1024), shapes=[
        (box(-60, 640, 900, 440), RED), (box(-60, 893, 900, 34), 0xFFFFFF), (box(-60, 938, 900, 26.5), GREEN), (box(-60, 965.5, 900, 33), CREAM), (box(-60, 1000, 900, 80), None),
        ([(331, 440), (414, 440), (414, 600), (417, 834), (385, 844), (335.5, 836), (333, 600)], WOOD), ([(-60, -60), (820, -60), (820, 440), (640, 470), (520, 472), (470, 452), (413, 467), (392, 475), (380, 468), (357, 436), (349, 440), (349.5, 474), (330, 470), (200, 474), (90, 470), (-60, 470)], 0xF7D9A2)]),
}
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
rgb = lambda c: np.array([c >> 16, c >> 8 & 255, c & 255], np.float32) / 255


def mask(p, W, H, k, ss=4):
    im = Image.new('L', (W * ss, H * ss), 0); ImageDraw.Draw(im).polygon([(x * k * ss, y * k * ss) for x, y in p], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32)[..., None] / 255


def tint(own, todo):
    H, W = own.shape[:2]; k = W / todo['size'][0]; hi, lo = own.max(2), own.min(2); sat = (hi - lo) / (hi + 1e-4); white = lambda most=0.27: (smooth((most - sat) / 0.10) + smooth((0.20 - hi) / 0.12)).clip(0, 1)[..., None]
    for p in todo.get('clean', []):                     # a smudge: what is round it grows over it
        m = nd.binary_dilation(mask(p, W, H, k)[..., 0] > 0.5, iterations=2); n = nd.gaussian_filter((~m).astype(np.float32), 5 * k); own = np.where(m[..., None], np.dstack([nd.gaussian_filter(np.where(m, 0, own[..., i]), 5 * k) / (n + 1e-4) for i in range(3)]), own).astype(np.float32)
    lum = own.mean(2, keepdims=True); shade = np.clip(own / 0.925, 0, 1.06); shade = 0.55 * shade + 0.45 * np.clip(lum / 0.925, 0, 1.06); new = own.copy(); y, x = np.mgrid[0:H, 0:W].astype(np.float32); x, y = (x + 0.5) / k, (y + 0.5) / k
    for p, c, *most in todo['shapes']:
        m = mask(p, W, H, k)
        if c is None: col = own
        elif c == 'globe':                              # the sea gets a blue, the land keeps its sand and gets a little green
            land = smooth((nd.gaussian_filter(own[..., 0] - own[..., 2], 0.6 * k) - 0.045) / 0.05)[..., None]; col = shade * (rgb(0xA5CFDD) * (1 - land) + rgb(0xD5CB8D) * land) * (1 + 0.10 * land)
        elif c == 'clock':                              # a plain face: twelve marks, two hands
            cx, cy = np.mean([q[0] for q in p]), np.mean([q[1] for q in p]); soft = np.clip(nd.gaussian_filter(lum[..., 0], 9 * k) / 0.90, 0.9, 1.04)[..., None]; col = rgb(0xFFFAF0) * soft
            for i in range(12): a = i / 12 * 2 * np.pi; s, t, w = np.sin(a), -np.cos(a), 1.5 if i % 3 else 2.4; l = 6 if i % 3 else 9; n = mask([(cx + s * 41 + t * w, cy + t * 41 - s * w), (cx + s * 41 - t * w, cy + t * 41 + s * w), (cx + s * (41 - l) - t * w, cy + t * (41 - l) + s * w), (cx + s * (41 - l) + t * w, cy + t * (41 - l) - s * w)], W, H, k); col = col * (1 - n) + rgb(0x6B5B52) * n
            for a, l, w in ((125, 21, 2.6), (60, 32, 1.9)): a = np.radians(a); s, t = np.sin(a), -np.cos(a); n = mask([(cx - s * 6 + t * w, cy - t * 6 - s * w), (cx - s * 6 - t * w, cy - t * 6 + s * w), (cx + s * l - t * w * 0.7, cy + t * l + s * w * 0.7), (cx + s * l + t * w * 0.7, cy + t * l - s * w * 0.7)], W, H, k); col = col * (1 - n) + rgb(0x4A4340) * n
            n = mask(oval(cx, cy, 4), W, H, k); col = col * (1 - n) + rgb(0xC93A30) * n
        else: col = shade * rgb(c)
        m = m if c == 'clock' or c is None else m * (1 if c == 'globe' else white(*most)); new = new * (1 - m) + np.clip(col, 0, 1) * m
    return np.clip(new, 0, 1)


if __name__ == '__main__':
    src, fig = sys.argv[1:3]; names = sys.argv[3:] or list(PAINT); read = lambda f: np.asarray(Image.open(f).convert('RGB'), np.float32) / 255; pic = lambda a: Image.fromarray((a * 255 + 0.5).clip(0, 255).astype(np.uint8))
    for n in names: pic(tint(read(f'{src}/{n}.webp'), PAINT[n])).save(f'{fig}/{n}.webp', quality=88, method=6); print(n, os.path.getsize(f'{fig}/{n}.webp') // 1024, 'KB')
    for f in glob.glob(f'{src}/big*.json'):
        d = json.load(open(f)); t = f'{fig}/{os.path.basename(f)}'; now = json.load(open(t)); hit = [n for n in names if n in d]
        for n in hit: s = io.BytesIO(); pic(tint(read(io.BytesIO(base64.b64decode(d[n][0]))), PAINT[n])).save(s, 'WEBP', quality=82, method=6); now[n] = [base64.b64encode(s.getvalue()).decode(), now[n][1]]
        if hit: json.dump(now, open(t, 'w'), separators=(',', ':')); print(t, os.path.getsize(t) // 1024, 'KB', *hit)
