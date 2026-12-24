"""Draws every picture of the room under the hill, one pixel per cell of the page (`--c`).

  python3 web/tools/den/draw.py [name ...]     needs numpy and pillow; writes public/assets/home/den/<name>.webp
"""
import math
import sys
from pathlib import Path
import numpy as np
from pix import AT, BAYER, NAMES, OFF, Art, lean, photo, strip, sway
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / 'public/assets/home/den'
REF = Path(__file__).resolve().parent / 'ref'  # the pictures some things are drawn after
MADE = {}


def picture(*names):
    def keep(make): MADE.update({n: make for n in names}); return make
    return keep


# ---------- the sofa and what is on it ----------
def sofa(w, seats):
    a = Art(w, 51); arm = 13; mid = w / 2; inner = w - 2 * arm
    a.put(a.round(arm - 4, 5, inner + 8, 38, 4), 'B1')
    step = inner / seats
    for i in range(seats):  # back cushions
        x0, x1 = arm - 1 + i * (inner + 2) / seats, arm - 1 + (i + 1) * (inner + 2) / seats
        top = 1 if seats == 3 and i == 1 else 2
        m = a.round(round(x0), top, round(x1) - round(x0), 29, (6, 6, 2, 2))
        v = 1 - (a.y - top) / 30 - .16 * np.abs((a.x - (x0 + x1) / 2) / step * 2) ** 3
        a.band(m, 'B1-4', v * .92 + .06, .55)
        a.put(a.edge(m) & (a.y > 5) & (a.x > round(x1) - 1), 'B1')
        a.put(a.path([(round(x0) + 6, top), (round(x1) - 7, top)]), 'B5')
        for k, (fx, fy, n) in enumerate([(.3, 12, 4), (.62, 17, 5), (.42, 21, 3)]):  # soft folds
            x = round(x0 + step * fx); a.put(a.path([(x, fy), (x + n, fy + 1)]), 'B2')
    for i in range(seats):  # seat cushions
        x0, x1 = round(arm - 2 + i * (inner + 4) / seats), round(arm - 2 + (i + 1) * (inner + 4) / seats)
        a.put(a.round(x0, 26, x1 - x0, 12, (3, 3, 2, 2)), 'B3')
        a.put(a.round(x0 + 1, 26, x1 - x0 - 2, 5, (3, 3, 1, 1)), 'B4')
        a.put(a.path([(x0 + 3, 26), (x1 - 4, 26)]), 'B5')
        a.put(a.box(x0, 35, x1 - x0, 2) & ((a.y > 36) | ((a.x + a.y).astype(int) % 2 == 0)), 'B2')
        a.put(a.path([(x1 - 1, 28), (x1 - 1, 36)]), 'B1')
    a.put(a.box(6, 37, w - 12, 10), 'B2')
    a.put(a.box(6, 37, w - 12, 1), 'B0'); a.put(a.box(6, 38, w - 12, 1), 'B3'); a.put(a.box(6, 45, w - 12, 2), 'B1')
    a.put(a.box(6, 41, w - 12, 1) & (a.x.astype(int) % 3 > 0), 'B1')
    for side in (0, 1):  # arms, rolled at the front
        b = Art(w, 51)
        m = b.round(1, 15, arm + 1, 32, (6, 6, 1, 1)); b.band(m, 'B1-4', .95 - (b.x - 1) / 15 - (b.y - 15) / 70, .35)
        roll = b.oval(7.5, 21, 6, 6); b.put(roll, 'B3'); b.put(b.oval(7, 20, 4.6, 4.6), 'B4'); b.put(b.edge(b.oval(7.5, 21, 3.4, 3.4)), 'B2'); b.put(b.oval(7.5, 21, 1.2, 1.2), 'B1')
        b.put(b.path([(4, 15), (10, 15)]), 'B5'); b.put(b.path([(3, 27), (3, 44)]), 'B4'); b.put(b.path([(11, 28), (11, 45)]), 'B1')
        b.put(b.box(1, 45, arm + 1, 2), 'B1')
        if side: b.flip()
        a.paste(b, 0, 0)
    for x in (4, w - 9): a.put(a.box(x, 47, 5, 3), 'W2'); a.put(a.box(x, 47, 5, 1), 'W1')
    out = Art(w + 2, 53); out.paste(a, 1, 0); out.outline(); out.shade(w / 2 + 1, 49.5, w / 2, 3.4)
    return out


picture('sofa')(lambda: sofa(116, 3))
picture('sofa-small')(lambda: sofa(86, 2))


def fluff(a, m, seed, out=1):
    'Long fur: the edge of a shape breaks up into little tufts.'
    rng = np.random.default_rng(seed); rim = a.edge(m); grown = m.copy()
    for y, x in zip(*np.nonzero(rim)):
        if rng.random() < .5:
            dx, dy = np.sign(x + .5 - a.w / 2), np.sign(y + .5 - a.h / 2)
            if rng.random() < .5: dx = 0
            j, i = int(y + dy * out), int(x + dx * out)
            if 1 <= j < a.h - 1 and 1 <= i < a.w - 1: grown[j, i] = True
    return grown


def fur(a, m, seed, light, dark, share=.13):
    'Hairs that catch the light, two cells long, and the gaps between them.'
    rng = np.random.default_rng(seed); ys, xs = np.nonzero(m & ~a.edge(m))
    for k in rng.permutation(len(ys))[:int(len(ys) * share)]:
        c = light if rng.random() < .55 else dark
        for q in (0, 1):
            y, x = ys[k] + q, xs[k] + (q if xs[k] > a.w / 2 else -q)
            if 0 <= y < a.h and 0 <= x < a.w and m[y, x] and NAMES[a.a[y, x]] in c: a.a[y, x] = AT[c[NAMES[a.a[y, x]]]]


@picture('pillow-heart')
def heart():
    a = Art(25, 23); m = a.oval(8, 8, 6.4, 6) | a.oval(17, 8, 6.4, 6) | a.poly((2.2, 10), (22.8, 10), (12.5, 21.4)) | a.box(8, 6, 9, 8)
    m = fluff(a, m, 4); a.band(m, 'P2-4', 1.06 - (a.x * .5 + a.y * 1.3 - 6) / 30 - .1 * ((a.y < 8) & (np.abs(a.x - 12.5) < 1.6)), .7)
    fur(a, m, 5, {'P2': 'P3', 'P3': 'P4', 'P4': 'P5'}, {'P4': 'P3', 'P3': 'P2'}); a.outline(); return a


@picture('pillow-dice')
def dice():
    a = Art(22, 22); m = fluff(a, a.round(2, 2, 18, 18, 5), 8); a.band(m, 'C1-3', 1.12 - (a.x + a.y * 1.4 - 8) / 52, .6)
    fur(a, m, 9, {'C1': 'C2', 'C2': 'C3'}, {'C3': 'C2', 'C2': 'C1'}, .1)
    for x, y in ((6, 6), (13, 5), (7, 13), (14, 12)): a.put(a.round(x, y, 4, 4, 1), 'N0'); a.put(a.box(x + 1, y + 1, 1, 1), 'N1')
    a.outline(); return a


@picture('pillow-eight')
def eight():
    a = Art(23, 23); m = fluff(a, a.oval(11.5, 11.5, 9.4, 9.4), 12); a.put(m, 'N0')
    a.band(m, ['N0', 'N1', 'E0'], .95 - np.hypot(a.x - 8, a.y - 6) / 17, .8); fur(a, m, 13, {'N0': 'N1', 'N1': 'E0'}, {'N1': 'N0'}, .12)
    a.put(a.oval(10, 10, 5.4, 5.4), 'C2'); a.put(a.oval(9.7, 9.7, 4.7, 4.7), 'C3')
    a.draw('.nn.\nn..n\n.nn.\nn..n\nn..n\n.nn.', 8, 7, n='N0'); a.outline(); a.a[a.on() & ~m] = AT['I0']; return a


@picture('pillow-check')
def check():
    a = Art(24, 24); m = a.round(3, 3, 18, 18, 2) & ~(a.box(8, 3, 8, 1) | a.box(8, 20, 8, 1) | a.box(3, 8, 1, 8) | a.box(20, 8, 1, 8)); core = m; m = fluff(a, m, 21)
    dark = (((a.x - 3) // 3.6).astype(int) + ((a.y - 3) // 3.6).astype(int)) % 2 == 0
    a.band(m, 'C1-3', 1.15 - (a.x + a.y * 1.3 - 8) / 56, .5); a.put(m & dark, 'N1'); a.put(m & dark & (a.x + a.y > 27), 'N0')
    fur(a, m, 22, {'N1': 'E0', 'N0': 'N1', 'C2': 'C3'}, {'C3': 'C2', 'N1': 'N0'}, .1); a.outline(); a.a[a.on() & ~m] = AT['I0']; return a


@picture('throw')
def throw():
    'A knitted blanket thrown over the back of the sofa, with a fringe.'
    a = Art(40, 34); top = 3 + 1.4 * np.cos((a.x - 20) / 9); end = 25 + 1.6 * np.sin(a.x / 5.5) - (a.x - 20) * .1
    m = (a.x > 3) & (a.x < 37) & (a.y > top) & (a.y < end); wave = np.sin((a.x + a.y * .16) * .62) + .45 * np.sin(a.x * .23 + 1)
    a.band(m, 'D1-4', .56 + .21 * wave - (a.y - 14) / 90, .5)
    a.put(m & (a.y < top + 2), 'D4'); a.put(m & (a.y > top + 5) & (a.y < top + 6), 'D1')
    knit = m & (a.y.astype(int) % 3 == 0) & (a.x.astype(int) % 2 == 0)
    for c, k in (('D2', 'D1'), ('D3', 'D2'), ('D4', 'D3')): a.a[knit & (a.a == AT[c])] = AT[k]
    for x in range(4, 37, 2):
        y = int(25 + 1.6 * math.sin(x / 5.5) - (x - 20) * .1); a.put(a.path([(x, y), (x + (x // 2) % 3 - 1, y + 5)]), 'D3' if x % 4 else 'D2')
    a.outline(); return a


# ---------- the left side ----------
@picture('bench')
def bench():
    'A low one for the phone.'
    a = Art(56, 14); a.put(a.poly((4, 0), (52, 0), (55, 4), (1, 4)), 'W4'); a.put(a.box(8, 2, 16, 1) | a.box(30, 1, 12, 1), 'W3')
    a.put(a.box(1, 4, 54, 2), 'W3'); a.put(a.box(1, 4, 54, 1), 'W5'); a.put(a.box(1, 6, 54, 1), 'W0'); a.put(a.box(3, 7, 50, 3), 'W2'); a.put(a.box(3, 9, 50, 1), 'W1')
    for x in (4, 47): a.put(a.box(x, 9, 5, 4), 'W2'); a.put(a.box(x, 9, 1, 4), 'W3'); a.put(a.box(x + 4, 9, 1, 4), 'W1')
    a.outline(); a.shade(28, 12.4, 27, 1.6); return a


@picture('drawer')
def drawer():
    'One drawer of the sideboard, pulled out: we look down into it, and the front comes closer.'
    a = Art(28, 20)
    a.put(a.poly((3, 0), (25, 0), (27, 8), (1, 8)), 'W1'); a.put(a.poly((4, 0), (24, 0), (25.5, 7), (2.5, 7)), 'I0'); a.put(a.box(3, 0, 22, 1), 'W0')
    # letters, a roll of film and a ball of wool
    a.draw('ccccccc\ncdccdcc\ncccrccc', 5, 3, c='C2', d='C1', r='R2'); a.put(a.oval(16, 5, 2.8, 2.4), 'V1'); a.put(a.path([(14, 4), (17, 6)]), 'V2'); a.put(a.box(20, 3, 3, 4), 'G2'); a.put(a.box(20, 3, 3, 1), 'G4'); a.put(a.box(21, 5, 1, 1), 'G0')
    a.put(a.box(1, 7, 26, 12), 'W3'); a.put(a.box(1, 7, 26, 1), 'W5'); a.put(a.box(1, 7, 1, 12), 'W4'); a.put(a.box(1, 18, 26, 1), 'W1'); a.put(a.box(26, 8, 1, 11), 'W1')
    for gx, gy, n in ((4, 10, 7), (16, 11, 6), (5, 15, 6), (14, 16, 8)): a.put(a.path([(gx, gy), (gx + n, gy)]), 'W2')
    a.draw('.ggg.\nghhgg\ngggdd\n.ddd.\n.kkk.', 12, 11, g='G3', h='A4', d='G1', k='W1'); a.outline(); return a


@picture('sideboard')
def sideboard():
    a = Art(82, 27)
    a.put(a.poly((5, 0), (77, 0), (81, 5), (1, 5)), 'W4'); a.put(a.poly((5, 0), (77, 0), (78, 1), (4, 1)), 'W3')
    for x, y, n in ((12, 2, 9), (30, 3, 14), (52, 2, 11), (66, 3, 7), (20, 1, 6)): a.put(a.path([(x, y), (x + n, y)]), 'W3')
    a.put(a.box(1, 5, 80, 2), 'W3'); a.put(a.box(1, 5, 80, 1), 'W5'); a.put(a.box(1, 7, 80, 1), 'W0')
    a.put(a.box(3, 8, 76, 15), 'W2'); a.put(a.box(3, 8, 76, 1), 'W1')
    for x in (5, 30, 55):
        a.put(a.box(x, 10, 22, 11), 'W3'); a.put(a.box(x, 10, 22, 1), 'W4'); a.put(a.box(x, 10, 1, 11), 'W4')
        a.put(a.box(x, 20, 22, 1), 'W1'); a.put(a.box(x + 21, 10, 1, 11), 'W1'); a.put(a.box(x - 1, 21, 24, 1), 'W0'); a.put(a.box(x + 22, 10, 1, 12), 'W0')
        for gx, gy, n in ((3, 12, 6), (13, 13, 5), (4, 17, 5), (12, 18, 7)): a.put(a.path([(x + gx, gy), (x + gx + n, gy)]), 'W2')
        a.draw('.gg.\nghgg\nggdd\n.dd.\n.kk.', x + 9, 14, g='G3', h='A4', d='G1', k='W1')
    a.put(a.box(3, 22, 76, 1), 'W1')
    for x in (5, 72): a.put(a.box(x, 23, 5, 3), 'W2'); a.put(a.box(x, 23, 1, 3), 'W3'); a.put(a.box(x + 4, 23, 1, 3), 'W1')
    a.outline(); a.shade(41, 25.5, 40, 2.6); return a


def tank(narrow=False):
    a = Art(62, 49)
    # the case: a lid with a slanted top, the front, a side with vents
    a.put(a.round(1, 5, 60, 41, (3, 3, 3, 3)), 'G2')
    a.put(a.poly((6, 0), (57, 0), (61, 6), (1, 6)), 'G3'); a.put(a.poly((6, 0), (57, 0), (58, 2), (5, 2)), 'G4')
    a.put(a.box(1, 6, 60, 1), 'G4'); a.put(a.box(1, 7, 60, 1), 'G1')
    a.put(a.box(1, 8, 2, 33), 'G3'); a.put(a.box(59, 8, 2, 34), 'G1')
    a.put(a.round(4, 8, 46, 33, 2), 'G0'); a.put(a.box(4, 40, 46, 1), 'G4')
    for x in (52, 55): a.put(a.box(x, 10, 2, 24), 'G1'); a.put(a.box(x, 10, 2, 24) & (a.y.astype(int) % 2 == 0), 'G0')
    a.put(a.oval(55, 38, 2.6, 2.6), 'G1'); a.put(a.oval(54.7, 37.6, 1.7, 1.7), 'G4')
    a.put(a.box(1, 44, 60, 2), 'G1')
    a.put(a.box(6, 42, 28, 2), 'G0'); a.put(a.box(7, 42, 26, 2) & (a.x.astype(int) % 3 > 0), 'G4'); a.put(a.box(7, 43, 26, 1) & (a.x.astype(int) % 3 > 0), 'G2')
    a.put(a.box(38, 42, 11, 1), 'G1')
    a.put(a.box(5, 46, 5, 2), 'G0'); a.put(a.box(52, 46, 5, 2), 'G0')
    # water, light at the top, darker below, with shafts of light
    w = a.round(5, 9, 44, 31, 2)
    a.band(w, 'Q0-3', .97 - (a.y - 9) / 38, 1)
    for x, t in ((15, 3), (25, 2), (34, 4)):
        s = w & (a.x - x + (a.y - 9) * .55 > 0) & (a.x - x + (a.y - 9) * .55 < t) & (a.y < 27)
        up = {0: 1, 1: 2, 2: 3, 3: 4}; q = a.a - 0
        for k, v in up.items(): a.a[s & (q == AT[f'Q{k}']) & ((a.x + a.y).astype(int) % 2 == 0)] = AT[f'Q{v}']
    a.put(a.box(6, 9, 42, 1), 'Q4')
    for x, y in ((21, 16), (23, 17), (25, 15), (37, 18), (39, 17), (31, 22), (17, 21)): a.put(a.box(x, y, 2, 1), 'Q1' if y > 15 else 'Q2')
    # the reef
    def on(m, c): a.put(m & w, c)
    def rock(x, y, rx, ry, ramp): a.ball(x, y, rx, ry, ramp, only=w, dither=.5)
    rock(8, 33, 7, 9, 'V0-2'); rock(15, 36, 6, 5, 'V0-2'); rock(45, 32, 8, 8, 'V0-2'); rock(37, 36, 6, 4, 'V0-2'); rock(27, 37, 6, 3, 'E0-2')
    for x, h, c, d in ((21, 9, 'L3', 'L2'), (24, 6, 'L4', 'L3'), (33, 8, 'L3', 'L2'), (12, 8, 'L4', 'L2')):  # weed
        for k in range(h): on(a.box(x + (1 if (k // 2) % 2 else 0), 37 - k, 1, 1), c); on(a.box(x + 1 + (1 if (k // 2) % 2 else 0), 37 - k, 1, 1), d)
    for x, y in ((40, 27), (43, 25), (46, 27)): on(a.box(x, y, 2, 8), 'A1'); on(a.box(x, y, 1, 8), 'A2'); on(a.box(x, y - 1, 2, 1), 'A3')  # sponges
    for p in ([(9, 32), (9, 27), (7, 24)], [(9, 29), (12, 26), (12, 23)], [(9, 27), (10, 24)]): on(a.path(p), 'R3')  # coral
    for x, y in ((7, 23), (12, 22), (10, 23)): on(a.box(x, y, 1, 1), 'K0')
    a.ball(30, 35, 4, 3, 'A1-3', only=w); a.ball(17, 36, 3, 2.5, ['R2', 'R3', 'K0'], only=w); on(a.box(29, 34, 1, 1), 'A1'); on(a.box(31, 35, 1, 1), 'A1')
    s = w & (a.y > 37 + .8 * np.sin(a.x / 4)); a.put(s, 'G3'); a.put(s & (a.y > 39) & ((a.x + a.y).astype(int) % 2 == 0), 'G2'); a.put(a.edge(s) & (a.y < 39) & (a.x > 6) & (a.x < 48), 'G4')
    # the glass catches the light
    on(a.box(7, 11, 1, 20), 'Q4'); on(a.box(9, 11, 1, 6), 'Q3')
    if narrow:  # without the column of vents; the knob moves under the glass
        b = Art(54, 49); b.a[:, :50] = a.a[:, :50]; b.a[:, 50:] = a.a[:, 58:]; b.put(b.box(50, 0, 3, 7) & (b.y < 7), 'G3'); b.put(b.poly((49, 0), (54, 0), (54, 7), (52.6, 6)), None)
        b.put(b.box(49, 0, 1, 1) | b.box(49, 1, 2, 1), 'G4'); b.put(b.box(38, 42, 11, 1), 'G2'); b.put(b.oval(46, 43, 1.6, 1.6), 'G4'); b.put(b.box(43, 46, 5, 2), 'G0'); a = b
    a.outline(); a.shade(a.w / 2, 47.5, a.w / 2 - 2, 1.6); return a


picture('tank')(tank); picture('tank-small')(lambda: tank(True))


def fish(rows, **key):
    r = rows.strip('\n').split('\n'); a = Art(max(map(len, r)), len(r)); a.draw(rows, 0, 0, **key); return a


# They look to the left; den.css turns the ones that swim to the right.
picture('fish-1')(lambda: fish('''
...oo...
..owoo.o
eoowoooo
ooowoooo
..owoo.o
...oo...
''', o='A2', w='C3', e='N0'))
picture('fish-2')(lambda: fish('''
...yy..
.yyyyy.y
yeyyyyyy
.yyyyyyy
..yyyy.y
...yy...
''', y='A3', e='N0'))
picture('fish-3')(lambda: fish('''
..bbb..
.bbkkb.y
bebkbbyy
.bbbkb.y
..bbb..
''', b='Q3', k='Q0', y='A3', e='N0'))
picture('fish-4')(lambda: fish('''
.rr..r
rerrrr
.rr..r
''', r='R3', e='N0'))


@picture('books')
def books():
    a = Art(25, 18); x = 1
    for w, h, c, d, g, band in ((3, 15, 'Q0', 'N0', 'G3', (3, 9)), (3, 14, 'C2', 'C1', 'G1', (2, 7)), (2, 13, 'C3', 'C1', 'R2', (4,)), (3, 15, 'W2', 'W1', 'G3', (2, 11)),
                                (3, 16, 'S3', 'S2', 'C3', (4, 8, 12)), (3, 14, 'G2', 'G1', 'W1', (3, 9)), (3, 15, 'R1', 'R0', 'G3', (2, 5)), (2, 13, 'G1', 'G0', 'G4', (3,))):
        a.put(a.box(x, 17 - h, w, h), c); a.put(a.box(x + w - 1, 17 - h, 1, h), d)
        for b in band: a.put(a.box(x, 17 - h + b, w - 1, 1), g)
        x += w
    a.put(a.box(x, 16, 1, 1), None); a.outline(); return a


@picture('miffy')
def miffy():
    a = Art(11, 21)
    a.draw('''
..aa.aa..
..ab.ab..
..ab.ab..
..ab.ab..
..ab.ab..
..abbab..
.abbbbbc.
abbbbbbcc
abebbbecc
abbbkbbcc
.bbkbkbc.
..bbbbc..
...bbc...
..abbbc..
..abbbc..
.abbbbcc.
.abbbbcc.
.abbbbcc.
.abbbbcc.
''', 1, 1, a='W5', b='W4', c='W3', e='W0', k='W1')
    a.outline(); return a


@picture('speaker')
def speaker():
    a = Art(25, 15); a.put(a.round(1, 1, 23, 12, 1), 'W1'); a.put(a.box(2, 1, 21, 1), 'W2')
    for x in (12, 15, 18): a.put(a.box(x, 1, 1, 1), 'G4')
    a.put(a.box(2, 3, 21, 9), 'G2'); a.put(a.box(3, 4, 19, 7), 'C1'); a.put(a.box(3, 4, 19, 7) & ((a.x + a.y).astype(int) % 2 == 0), 'C0')
    a.draw('''
#...#.........#.#
##.##.........#.#
#.#.#.##.#.##.#.#
#...#.#.##.#..#.#
''', 4, 5, **{'#': 'C3'})
    a.put(a.box(3, 13, 3, 1), 'N0'); a.put(a.box(19, 13, 3, 1), 'N0'); a.outline(); return a


def tomato(on):
    a = Art(14, 13); a.ball(7, 7, 6, 5.3, ['R1', 'R2', 'R3', 'R3'] if on else ['R0', 'R1', 'R2'], light=(-.35, -.55), bias=.06 if on else 0)
    if on: a.put(a.box(3, 5, 2, 2), 'A2'); a.put(a.box(3, 5, 1, 1), 'A4'); a.put(a.box(6, 10, 4, 1), 'A1')
    a.draw('''
...g...
g.gg.gg
.gdgdg.
g..g..g
''', 3, 0, g='L2', d='L1')
    a.outline(); a.put(a.box(7, 0, 1, 1), 'L1'); return a


picture('tomato')(lambda: tomato(True)); picture('tomato-off')(lambda: tomato(False))

# ---------- lamps ----------
def ceiling(on):
    a = Art(52, 60); mid = 26
    # rose, chain, cap
    a.put(a.round(18, 0, 16, 3, 1), 'G1'); a.put(a.box(19, 0, 14, 1), 'G2'); a.put(a.box(20, 3, 12, 1), 'G0'); a.put(a.box(23, 4, 6, 1), 'G1')
    for y in range(5, 27, 4): a.draw('.ab.\na..b\na..b\n.ab.' if (y // 4) % 2 else '.a.\n.b.\n.a.\n.b.', mid - 2 if (y // 4) % 2 else mid - 1, y, a='G2', b='G1')
    a.put(a.round(21, 27, 10, 4, (4, 4, 0, 0)), 'G1'); a.put(a.box(23, 27, 4, 1), 'G3'); a.put(a.box(20, 30, 12, 1), 'G0')
    # the glass: a dome of petals between lead lines, each with a round foot
    dome = a.oval(mid, 51, 24.5, 21) & (a.y < 51) & (a.y > 31)
    ribs = [-24.5, -11, 11, 24.5]; foot = np.zeros_like(dome)
    for x0, x1 in zip(ribs, ribs[1:]): foot |= a.oval(mid + (x0 + x1) / 2, 51, (x1 - x0) / 2, 5) & (a.y >= 51)
    m = dome | foot
    spread = np.sqrt(np.clip(1 - ((51 - a.y) / 21) ** 2, .02, 1))
    u = np.where(a.y < 51, (a.x - mid) / spread, a.x - mid)  # the same petal all the way up
    if on: v = .42 + (a.y - 31) / 52 - np.abs(np.abs(u) - np.where(np.abs(u) < 11, 0, 17)) / 34 - np.abs(u) / 90; ramp = ['A1', 'A2', 'A3', 'A4']
    else: v = .8 - (a.x - 12) / 90 - (a.y - 31) / 70; ramp = ['G1', 'C0', 'C1', 'C2']
    a.band(m, ramp, v * (1.5 if on else 1.15), .5)
    lead = np.zeros_like(m)
    for r in (-11, 11):
        lead |= a.path([(mid + r * math.sqrt(max(0, 1 - ((51 - y - .5) / 21) ** 2)) - .5, y) for y in range(31, 53)])
    a.put(lead & m, 'W0')
    rim = a.edge(m) & (a.y > 50); a.put(rim, 'A3' if on else 'G1')
    a.outline()
    for x in (mid - 12, mid + 10): a.draw('ww\nwo', x, 52, w='C3', o='C1')
    return a


picture('ceiling')(lambda: ceiling(True)); picture('ceiling-off')(lambda: ceiling(False))

CAT = '''
...#.....#...
...##...##...
...#######...
...#o###o#...
#..#######..#
##..##o##..##
.###.###.###.
..#########..
....#####....
....#####....
...#######...
...#######...
...#######.#.
...###.###.##
...##...##..#
...##...##..#
..###...####.
'''
CAT_SIDE = '''
...#..#
...####
...#o##
#..####
##..###
.##..##
..#####
....###
....###
...####
...####
...####
...####
...##..
...##..
..###..
'''


def lamp(on):
    a = Art(34, 43)
    a.put(a.box(14, 27, 6, 3), 'W1')
    a.ball(17, 35.5, 8, 6, 'R0-3', dither=.3); a.put(a.box(13, 39, 8, 2), 'R1'); a.put(a.box(13, 40, 8, 1), 'R0'); a.put(a.box(13, 29, 8, 1), 'R2'); a.put(a.box(14, 29, 3, 1), 'R3')
    a.put(a.box(12, 32, 3, 1), 'A2'); a.put(a.box(11, 33, 1, 2), 'A2')
    m = a.poly((5, 1), (29, 1), (33, 27), (1, 27)); s = np.abs(a.x - 16.5) / 16
    a.band(m, ['A1', 'A2', 'A3', 'A4'] if on else ['G1', 'G2', 'G3'], (1.08 - s * .62 - np.abs(a.y - 14) / 50) if on else .95 - s * .5 - (a.x - 16) / 60, .4)
    cat = Art(34, 43); ink = 'W0' if on else 'N1'; eye = 'A4' if on else 'G4'
    cat.draw(CAT, 10, 6, **{'#': ink, 'o': eye}); cat.draw(CAT_SIDE, 26, 7, **{'#': ink, 'o': eye})
    left = Art(34, 43); left.draw(CAT_SIDE, 26, 7, **{'#': ink, 'o': eye}); left.flip(); cat.paste(left, 0, 0)
    cat.a[~m] = OFF; a.paste(cat, 0, 0)
    a.put(m & (a.y < 2), 'W1'); a.put(m & (a.y > 25), 'W1'); a.put(m & (a.y > 24) & (a.y < 25), 'A1' if on else 'G1')
    a.outline(); a.shade(17, 41.5, 10, 1.4); return a


picture('lamp')(lambda: lamp(True)); picture('lamp-off')(lambda: lamp(False))


# ---------- the record table and what stands on it ----------
def table(one=False):
    a = Art(62, 50)
    def disc(cx, cy, rx, ry, label=True):
        a.put(a.oval(cx, cy + 1.6, rx, ry), 'N0'); a.put(a.oval(cx, cy, rx, ry), 'N1')
        for r in (.86, .62): a.put(a.edge(a.oval(cx, cy, rx * r, ry * r)) & ((a.x - cx) * (a.y - cy) > 0), 'E0')
        a.put(a.oval(cx, cy, rx * .86, ry * .8) & ((np.abs((a.x - cx) / rx - (a.y - cy) / ry * .6 + .35)) < .08), 'E1')
        if label: a.put(a.oval(cx, cy, rx * .34, ry * .42), 'C2'); a.put(a.box(cx - 1, cy - .5, 2, 1), 'N0')
    def post(x, y0, y1):
        a.put(a.box(x - 1.5, y0, 3, y1 - y0), 'N1'); a.put(a.box(x - 1.5, y0, 1, y1 - y0), 'E0')
        for y in (y0 + 3, y1 - 5): a.put(a.box(x - 2.5, y, 5, 2), 'N1'); a.put(a.box(x - 2.5, y, 2, 1), 'E1')
    if one:
        a = Art(36, 36); a.put(a.oval(18, 32, 11, 2.4), 'N1'); a.put(a.path([(9, 31), (26, 31)]), 'E0'); post(18.5, 7, 32); disc(18, 6, 17, 4.6); a.outline(); a.shade(18, 33.5, 15, 2); return a
    a.put(a.poly((8, 41), (54, 41), (51, 46), (38, 45), (36, 48), (26, 48), (24, 45), (11, 46)), 'N1'); a.put(a.poly((9, 41), (53, 41), (52, 42), (10, 42)), 'E0')
    post(15.5, 8, 41); post(46.5, 12, 41); disc(15.5, 6, 14, 4.2); disc(46.5, 10, 14, 4.2)
    post(31.5, 28, 44); disc(31.5, 26, 19, 5, False)
    a.outline(); a.a[(a.a == AT['E0']) & a.edge(a.on())] = AT['N0']
    a.shade(31, 47.5, 26, 2.4); return a


picture('table')(table); picture('table-small')(lambda: table(True))


@picture('flowers')
def flowers():
    'Pink lilies in a pale blue vase, after a photo of them.'
    img = Image.open(REF / 'lilies.webp').convert('RGB').crop((8, 48, 556, 692)); w, h = 40, 47
    big = np.asarray(img, float); r, g, b = big[..., 0], big[..., 1], big[..., 2]; lum = big.mean(2); yy = np.arange(big.shape[0])[:, None]
    pink = (r > g + 26) & (b > g + 4); green = (lum < 92) & (g + 6 > r) | (lum < 60); vase = (b > r + 4) & (yy > 440); stem = (g > b + 22) & (g > r - 8) & (yy < 460)
    cover = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX), float) / 255
    a = Art(w, h); m = cover((pink | green | vase | stem) & ~((yy > 560) & (r > b + 12))) > .46
    for ramp, part, c in ((['L0-3'], green | stem, 1.5), (['Q3-4', 'E3-4'], vase, 1.2), (['P0-5'], pink, 1.3)):
        p = photo(img, w, h, ramp, c, 26 if ramp == ['P0-5'] else 0); k = m & (cover(part) > .3); a.a[k] = p.a[k]
    v = Art(w, h); body = v.oval(20.5, 38.5, 6.6, 6) | v.box(17, 30, 7, 5) | v.box(16, 44, 9, 2); v.band(body, ['Q2', 'B4', 'B5', 'Q4'], 1 - (v.x - 13) / 17 - (v.y - 36) / 60, .5); v.put(v.box(16, 35, 2, 4), 'C3')
    for x, y in ((21, 37), (24, 40), (19, 41), (22, 42)): v.put(v.box(x, y, 1, 1), 'G2')
    low = a.y > 33; a.a[low & v.on()] = v.a[low & v.on()]; a.a[low & ~v.on() & (a.y > 40)] = OFF
    for x, y in ((9, 12), (27, 8), (24, 13), (12, 19), (30, 21), (21, 25)): a.put(a.path([(x, y), (x + 1, y - 2)]) & a.on(), 'A3'); a.put(a.box(x + 1, y - 3, 1, 1) & a.on(), 'W0')
    a.outline(); wide = Art(46, 47); wide.paste(a, 3, 0); return sway(wide, 31, 4)


@picture('mug-moth')
def moth_mug():
    'Slate blue, with a pale moth, a star and a fern.'
    a = Art(23, 15); m = a.round(6, 1, 16, 13, (1, 1, 5, 5)); a.put(a.edge(a.oval(6, 6.5, 4.6, 4)) & (a.x < 7), 'T2'); a.put(a.edge(a.oval(6, 6.5, 3.6, 3)) & (a.x < 7), 'T1')
    a.band(m, ['T0', 'T1', 'E0', 'E1', 'T2'], 1.0 - (a.x - 6) / 20 - (a.y - 3) / 40, .8); a.put(a.box(7, 1, 14, 1), 'E3'); a.put(a.box(7, 2, 14, 1), 'N0')
    a.draw('cc...cc\nccc.ccc\ncdcccdc\n.ccccc.\n..ccc..\n.cc.cc.\n.c...c.', 8, 4, c='C3', d='T1'); a.draw('.c.\nccc\n.c.', 17, 4, c='C2'); a.outline(); return a


@picture('mug-wave')
def wave_mug():
    'Dark blue glaze, whirled round and round.'
    a = Art(23, 17); m = a.round(1, 1, 16, 15, (1, 1, 4, 4)) | a.box(2, 13, 14, 3); a.put(a.edge(a.oval(16.5, 7.5, 5.6, 5)) & (a.x > 16), 'T1'); a.put(a.edge(a.oval(16.5, 7.5, 4.6, 4)) & (a.x > 16), 'T3')
    a.band(m, ['T0', 'T1', 'T2', 'T2'], 1.02 - (a.x - 2) / 26 - (a.y - 2) / 24, .7); a.put(a.box(2, 1, 14, 1), 'T3'); a.put(a.box(2, 2, 14, 1), 'N0')
    for cx, cy, r, c in ((11.5, 7, 3.8, 'T4'), (5.5, 11.5, 3.4, 'T3'), (12.5, 13, 2.2, 'T3'), (4, 6, 2, 'T3')): a.put(a.curl(cx, cy, r, 1.4, 30) & m, c)
    a.put(a.box(3, 15, 12, 1), 'C1'); a.outline(); return a


@picture('steam')
def steam():
    f = []
    for rows in ('...\n...\n...\n...\n...\n.c.\n.c.\nc..\n.c.', '...\n...\n.c.\n..c\n..c\n.c.\nc..\n.c.\n...', 'c..\n.c.\n.c.\nc..\nc..\n.c.\n...\n...\n...', '.c.\nc..\n...\n.c.\n...\n...\n...\n...\n...'):
        a = Art(5, 10); a.draw(rows, 1, 0, c='C3'); f.append(a)
    return strip(f)


# ---------- on the wall ----------
def cat_clock():
    'A black cat with a clock in its belly, after a photo of one. Its tail hangs from it.'
    img = Image.open(REF / 'cat-clock.webp').convert('RGB'); body = img.crop((4, 4, 110, 214)); w, h = 21, 42
    big = np.asarray(body.convert('L'), float); part = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX), float) / 255
    flood = body.convert('L').point(lambda v: 255 if v > 150 else 0)
    for at in ((0, 0), (105, 0), (0, 209), (105, 209), (0, 120), (105, 120), (53, 0)):
        if flood.getpixel(at) == 255: ImageDraw.floodfill(flood, at, 128)
    a = Art(w, h); a.put(part(np.asarray(flood) != 128) > .5, 'N0'); a.put(a.on() & (part((big > 45) & (big < 150)) > .42), 'N1')
    a.put(a.edge(a.on()) & (a.x < 6) & (a.y > 20) & (a.y < 36), 'E0')
    a.draw('.www...www.\nwwnww.wwnww\nwwnww.wwnww\nwwnww.wwnww\n.wnw.n.wnw.', 5, 5, w='C3', n='N0')                                   # wide eyes
    a.draw('w...nnn...w\n.wwwwwwwww.\n..wnwwwnw..\n...wnnnw...', 5, 10, w='C2', n='N0')                                                  # nose, whiskers, a grin
    a.draw('.ww...ww.\nwwwwcwwww\nwwwwcwwww\n.ww...ww.', 6, 16, w='C3', c='C1')                                                           # bow tie
    dial = a.oval(10.5, 30, 6.6, 9.4); a.put(dial, 'N0'); a.put(a.edge(dial), 'C2')
    for k in range(12): t = math.radians(30 * k); a.put(a.box(round(10 + 4.7 * math.sin(t)), round(30 - 7.4 * math.cos(t)), 1, 1), 'C1' if k % 3 else 'C3')
    for x in (2, 4, 16, 18): a.put(a.box(x, 38, 1, 2), 'C0')
    out = Art(w + 2, h + 1); out.paste(a, 1, 1); out.outline(); return out


picture('clock')(cat_clock)


@picture('clock-tail')
def clock_tail():
    'Five frames from left to right, hanging from the top.'
    f = []
    for k in (-2, -1, 0, 1, 2):
        a = Art(27, 23)
        for y in range(22):
            x = 13.5 + k * 3.8 * (y / 21) ** 1.35 + math.sin(y / 21 * math.pi) * (1 - k * .4); r = 1.8 + .8 * (y / 21)
            a.put((np.abs(a.x - x) < r) & (a.y > y) & (a.y < y + 1), 'N0'); a.put((a.x > x - r) & (a.x < x - r + 1.1) & (a.y > y) & (a.y < y + 1) & (y > 1) & (y < 17), 'E0')
        a.outline(); f.append(a)
    return strip(f)


@picture('tapestry')
def tapestry():
    'The framed picture on the wall.'
    a = Art(48, 42); a.put(a.box(1, 1, 46, 40), 'G1'); a.put(a.box(1, 1, 46, 1), 'G4'); a.put(a.box(1, 1, 1, 40), 'G3'); a.put(a.box(2, 2, 44, 1), 'G2'); a.put(a.box(2, 40, 45, 1), 'G0'); a.put(a.box(46, 2, 1, 39), 'G0')
    a.put(a.box(3, 3, 42, 36), 'G3'); a.put(a.box(4, 4, 40, 34), 'G0'); img = Image.open(REF / 'photo.webp').convert('RGB'); sky = img.crop((0, 34, 290, 278))
    p = photo(sky.filter(ImageFilter.MedianFilter(5)), 38, 32, ['Y0-1', 'B4-4', 'C3-3', 'P4-4', 'A4-4'])
    ink = np.asarray(sky.convert('L'), float) < 120; ink = np.asarray(Image.fromarray((ink * 255).astype(np.uint8)).resize((38, 32), Image.BOX), float) / 255; p.put(ink > .3, 'W0'); a.paste(p, 5, 5)
    a.outline(); return a


@picture('sconce')
def sconce():
    'A folded paper star on the wall, with a shelf for the lamp.'
    a = Art(42, 43); c = (21, 21); pts = []
    for k in range(16):
        r = (20 if k % 4 == 0 else 17.5) if k % 2 == 0 else 9.5; t = math.radians(22.5 * k - 90); pts.append((c[0] + r * math.cos(t), c[1] + r * math.sin(t)))
    m = a.poly(*pts)
    for k in range(16):  # folded points: one half in the light
        a.put(a.poly(c, pts[k], pts[(k + 1) % 16]) & m, ('R2' if k in (0, 11, 13, 14, 15, 12) else 'R1') if k not in (4, 5, 6, 7, 8, 9) else 'R1' if k in (5, 7, 9) else 'R0')
    a.put(a.box(7, 26, 28, 2), 'W3'); a.put(a.box(7, 26, 28, 1), 'W5'); a.put(a.box(9, 28, 24, 2), 'W2'); a.put(a.box(7, 28, 28, 1) & (a.x.astype(int) % 4 < 2), 'W1'); a.outline(); return a


def shell(on):
    'An open clam with a pearl in it, after a photo of one. Lit, the pearl glows pink and the inside with it.'
    img = Image.open(REF / 'shell.webp').convert('RGB'); w, h = 34, 32; px = lambda *pts: [((x - 55) / 460 * w, (y - 70) / 445 * h) for x, y in pts]
    a = Art(w + 2, h + 2); b = Art(w, h); inside, outside = (['P1-5', 'P2-5'], ['P0-3']) if on else (['C0-3'], ['W1-1', 'C0-2'])
    lid = b.poly(*px((62, 292), (70, 240), (118, 196), (130, 160), (190, 130), (222, 100), (280, 92), (322, 76), (370, 84), (416, 98), (440, 130), (452, 176), (448, 206), (386, 236), (333, 262), (300, 262), (200, 290), (118, 314)))
    bowl = b.poly(*px((114, 312), (200, 290), (300, 258), (340, 262), (400, 290), (490, 316), (508, 360), (490, 420), (440, 470), (380, 490), (320, 508), (262, 508), (200, 480), (140, 446), (96, 412), (90, 370)))
    lining = b.poly(*px((74, 298), (150, 218), (240, 138), (330, 106), (420, 124), (440, 182), (380, 226), (330, 254), (210, 284), (120, 308))) | b.poly(*px((116, 330), (210, 300), (330, 272), (400, 300), (486, 330), (478, 384), (420, 426), (330, 450), (230, 458), (140, 424), (102, 380)))
    crop = img.crop((55, 70, 515, 515)); grey = np.asarray(crop.convert('L').resize((w, h), Image.BOX), float) / 255
    rib = .1 * np.sin(np.arctan2(b.y - 19, b.x - 17) * 13)
    b.band(lid | bowl, ['P0', 'P1', 'P2', 'P3'] if on else ['W1', 'C0', 'C1', 'C2'], grey * 1.15 + rib, .4)
    b.band(lining, ['P1', 'P2', 'P3', 'P4', 'P5'] if on else ['C0', 'C1', 'C2'], (grey - .3) * 1.5 + rib * .8, .4)
    b.put(b.edge(bowl) & (b.y < 21) & ~b.edge(lid | bowl), 'P1' if on else 'W2')
    b.ball((288 - 55) / 460 * w, (351 - 70) / 445 * h, 5.6, 5.4, ['P4', 'P5', 'C3', 'C3'] if on else ['C0', 'C1', 'C2', 'C3'], light=(-.2, -.6), bias=.18 if on else 0)
    a.paste(b, 1, 1); a.outline(); return a


picture('shell')(lambda: shell(True)); picture('shell-off')(lambda: shell(False))


@picture('beads')
def beads():
    a = Art(28, 40)
    for x, n, cs in ((3, 27, ('C3', 'R2', 'E3')), (8, 33, ('E4', 'G3', 'V2')), (13, 38, ('P4', 'Q3', 'P3')), (18, 31, ('C3', 'Q3', 'G3')), (23, 25, ('E3', 'P4', 'R3'))):
        for k in range(n):
            a.put(a.box(x, k, 1, 1), 'W1' if k % 4 == 3 else cs[k // 4 % 3])
            if k // 4 % 3 == 1 and k % 4 in (0, 1, 2): a.put(a.box(x + 1, k, 1, 1), cs[1])
        a.put(a.box(x - 1, n - 1, 3, 1) | a.box(x, n, 1, 1), cs[0])
    b = Art(28, 40); b.a = a.a[::-1].copy(); s = sway(b, 39.5, 4); s.a = s.a[::-1].copy(); return s


# ---------- plushies: round shapes in one light, then their faces ----------
@picture('capybara')
def capybara():
    'Sitting up, seen from the side, after a photo of the plush. It keeps the blue cap.'
    img = Image.open(REF / 'capybara.webp').convert('RGB'); w, h = 38, 50; big = np.asarray(img, float); cover = np.asarray(Image.fromarray((((big[..., 0] - big[..., 2]) > 26) | (big.mean(2) < 90)).astype(np.uint8) * 255).resize((w, h), Image.BOX), float) / 255
    p = photo(img, w, h, ['F0-4', 'W0-0'], 1.25, 10); p.a[cover < .5] = OFF; p.put(p.on() & (p.y > 40) & (p.a == AT['W0']), 'F0')
    a = Art(44, 60); a.paste(p, 3, 8)
    a.outline()
    # sleepy eye, the tip of the nose, the line of the mouth
    a.put(a.oval(12.5, 19.5, 5.6, 4.6) & a.on(), 'F0'); a.put(a.path([(9, 16), (14, 16)]), 'F1'); a.draw('n..n\n.nn.\n.n..\n.n..', 8, 18, n='I0'); a.put(a.path([(7, 25), (10, 23), (15, 25)]), 'I0')
    a.draw('nnnnn\n.nnn.', 21, 18, n='I0'); a.put(a.path([(21, 16), (24, 16)]), 'F4')
    c = Art(44, 60); c.put(c.round(8, 1, 19, 11, (7, 7, 2, 2)), 'Q3'); c.put(c.round(9, 2, 7, 6, 3), 'Q4'); c.put(c.box(21, 3, 6, 9) & c.on(), 'Q2'); c.put(c.path([(17, 1), (17, 9)]), 'Q2'); c.put(c.box(16, 0, 3, 1), 'Q4')
    c.put(c.poly((3, 13), (8, 10), (21, 10), (23, 13), (8, 15)), 'Q4'); c.put(c.poly((3, 13), (23, 13), (8, 15)), 'Q2'); c.draw('.n.\nnnn\nn.n', 11, 6, n='Q0'); c.outline(); a.paste(c, 0, 0)
    a.shade(23, 56.5, 18, 2.8); return a


def eeyore():
    a = Art(35, 44); fur = 'E0-3'
    def add(*balls, ramp=fur, **k):
        b = Art(35, 44)
        for x in balls: b.ball(*x[:4], ramp, *x[4:], **k)
        b.outline(); a.paste(b, 0, 0)
    add((17.5, 31, 9, 9)); a.put(a.oval(17.5, 32, 5.5, 7), 'E3')                       # body, belly
    add((5.5, 33, 3.4, 6, 25)); add((29.5, 33, 3.4, 6, -25))                           # arms
    add((8, 38.5, 6, 4)); add((27, 38.5, 6, 4)); a.put(a.oval(7, 39, 3, 2.4), 'E4'); a.put(a.oval(28, 39, 3, 2.4), 'E4')  # feet
    for s in (0, 1):                                                                   # long ears, violet inside
        b = Art(35, 44); b.ball(5.8, 21, 4, 10, fur, 14); b.put(b.oval(5.2, 22, 2, 7.5, 14), 'V1'); b.put(b.oval(4.8, 23, 1.2, 5.5, 14), 'V2'); b.outline()
        if s: b.flip()
        a.paste(b, 0, 0)
    add((17.5, 15, 9.5, 9.5), bias=.05)                                                # head
    b = Art(35, 44); b.ball(17.5, 23, 9, 6.4, 'E2-4', bias=.12); b.outline(); a.paste(b, 0, 0)   # muzzle
    a.draw('nn......nn', 13, 21, n='E0'); a.put(a.path([(13, 26), (16, 27), (19, 27), (22, 26)]), 'E0')
    a.draw('dd......dd\nwww....www\nwnw....wnw\nwnw....wnw\n.w......w.', 13, 11, d='E0', w='C3', n='N0')
    a.draw('.nn......nn.\nn..........n', 12, 9, n='E0')                                # worried brows
    a.draw('...n..n....\n.n.nn.n.n..\n.nnnnnnnn.n\nn.nnnmnnnn.\n.nnnnnnmnn.\n..nnmnnnn..\n...nnnnn...\n....nn.....', 12, 0, n='N0', m='N1')
    a.shade(17.5, 41.5, 15, 2.4); return a


def tigger():
    a = Art(33, 44); fur = ['A0', 'R3', 'A1', 'A2']
    def add(*x, ramp=fur, marks=(), **k):
        b = Art(33, 44); m = b.ball(*x[:4], ramp, *x[4:], **k)
        for p in marks: b.put(b.path(p, 1) & m, 'N1')
        b.outline(); a.paste(b, 0, 0)
    add(16.5, 29, 8, 9.5); a.put(a.oval(16.5, 29.5, 5, 7.8), 'A3'); a.put(a.oval(15.5, 27.5, 3, 5), 'G4')
    for y in (26, 30, 34): a.put(a.box(9, y, 2, 1) | a.box(22, y, 2, 1), 'N1')
    add(5, 28.5, 3.4, 7, 22, marks=([(1, 25), (8, 27)], [(1, 29), (8, 31)])); add(28, 28.5, 3.4, 7, -22, marks=([(25, 27), (32, 25)], [(25, 31), (32, 29)]), bias=-.08)
    add(7.5, 38, 6.2, 4.4, marks=([(9, 33), (11, 38)], [(12, 34), (13, 37)])); add(25.5, 38, 6.2, 4.4, marks=([(23, 33), (21, 38)], [(20, 34), (19, 37)]), bias=-.05)
    a.put(a.oval(6, 39, 3, 2.4), 'A3'); a.put(a.oval(27, 39, 3, 2.4), 'A3')
    for s in (0, 1):
        b = Art(33, 44); b.ball(6, 5.5, 4, 4, ['A1', 'A2']); b.put(b.oval(6, 5.8, 2.2, 2.4), 'A3'); b.outline()
        if s: b.flip()
        a.paste(b, 0, 0)
    add(16.5, 11.5, 9, 9.5, bias=.04)
    a.put(a.oval(16.5, 11.5, 5.2, 4), 'A3')                                             # yellow round the eyes
    a.draw('..nnn..\n.......\nn.nnn.n\nnn...nn', 13, 2, n='N1')
    a.draw('nn\n..\nnnn', 8, 10, n='N1'); a.draw('.nn\n...\nnnn', 22, 10, n='N1')
    b = Art(33, 44); b.ball(16.5, 17, 6.6, 4.6, ['A1', 'A3', 'G4'], bias=.15); b.outline(); a.paste(b, 0, 0)
    a.put(a.oval(16.5, 14.6, 3.6, 2.2), 'R1'); a.put(a.box(14, 13, 4, 1), 'R2')
    a.draw('w..w\nn..n\nn..n', 14, 9, w='C3', n='N0'); a.draw('w\nw', 13, 9, w='C3'); a.draw('w\nw', 18, 9, w='C3')
    a.put(a.path([(12, 18), (14, 20), (18, 20), (21, 18)]), 'W1')
    a.shade(16.5, 41.5, 14, 2.4); return a


def beside(art, degrees, dark):
    'Turned a little to the side and leaning on a friend: narrower, tipped over, and the far side in the shade.'
    a = lean(art, degrees, .88); on = a.on(); xs = np.nonzero(on)[1]; far = (a.x - xs.min()) / (xs.max() - xs.min()); far = far if dark > 0 else 1 - far
    old = a.a.copy(); shade = {f'{r}{i}': f'{r}{i - 1}' for r, n in (('E', 5), ('A', 5), ('V', 3), ('C', 4)) for i in range(1, n)}; shade |= {'R3': 'R2', 'R2': 'R1', 'E0': 'E0', 'G4': 'G3', 'A1': 'R3', 'A0': 'R1'}
    for c, k in shade.items(): a.a[on & (old == AT[c]) & ((far - .72) * 3.2 > a.bayer)] = AT[k]
    ys = np.nonzero(on)[0]; b = Art(a.w, ys.max() - ys.min() + 4); b.a[1:b.h] = np.vstack([a.a[ys.min():ys.max() + 1], np.full((b.h - 1 - (ys.max() + 1 - ys.min()), a.w), OFF)]); b.shade((xs.min() + xs.max()) / 2 + .5, b.h - 3, (xs.max() - xs.min()) / 2 + 1, 2.4)
    xs = np.nonzero(b.on())[1]; c = Art(xs.max() - xs.min() + 1, b.h); c.a = b.a[:, xs.min():xs.max() + 1].copy(); return c


picture('eeyore')(lambda: beside(eeyore(), 13, -1)); picture('tigger')(lambda: beside(tigger(), -12, 1))


# ---------- plants ----------
def leaf(a, x, y, size, turn, cuts=True, bias=0):
    'A monstera leaf hanging from its stem at (x, y): a heart, split along the edge.'
    u, v = a._turn(x, y, turn); u, v = u / size, v / size          # v runs from the stem to the tip
    m = (np.abs(u) < .62 * np.sqrt(np.clip(1 - ((v - .38) / .62) ** 2, 0, 1)) + .1 * (v < .3)) & (v > -.2) & (v < 1) & ~((np.abs(u) < .1) & (v < -.05))
    if cuts:
        for k in (.18, .45, .72): m &= ~((np.abs(u) > .3 - .1 * k) & (np.abs(v - k + (np.abs(u) - .3) * .5) < .055))
    a.band(m, 'L1-4', .62 + bias - .34 * (u > 0) - .2 * v - .1 * np.abs(u), .3)
    a.put(m & (np.abs(u) < .5 / size) & (v < .9), 'L4'); return m


def pot(a, cx, y, w, h, ramp):
    m = a.poly((cx - w / 2, y), (cx + w / 2, y), (cx + w / 2 - 2, y + h), (cx - w / 2 + 2, y + h))
    a.band(m, ramp, 1 - (a.x - cx + w / 2) / w, .3); a.put(a.box(cx - w / 2, y, w, 2), ramp[-1]); a.put(a.box(cx - w / 2, y + 2, w, 1), ramp[0])


@picture('monstera')
def monstera():
    W, H = 52, 62; a = Art(W, H); foot = (26, 49)
    for p in ((20, 13), (38, 16), (11, 28), (41, 34), (28, 30), (17, 40)): a.put(a.curve(foot, ((foot[0] + p[0]) / 2 + (p[0] - 26) * .1, p[1] + 6), p), 'L2')
    a.outline()
    for x, y, s, t, b in ((40, 32, 10, -34, -.14), (13, 27, 12, 48, -.1), (18, 38, 8, 36, -.18), (36, 14, 14, -42, -.02), (28, 27, 12, -10, -.06), (21, 6, 18, 12, .1)):
        l = Art(W, H); leaf(l, x, y, s, t, s > 9, b); l.outline(); a.paste(l, 0, 0)
    p = Art(W, H); pot(p, 26, 47, 15, 12, ['E1', 'E2', 'E3', 'E4']); p.put(p.box(19, 47, 14, 1), 'W1'); p.outline(); a.paste(p, 0, 0)
    a.shade(26, 59.5, 10, 1.8); return sway(a, 48, 4)


@picture('strelitzia')
def strelitzia():
    W, H = 44, 72; a = Art(W, H); foot = (22, 59)
    def blade(x, y, rx, ry, t, bias=0):
        l = Art(W, H); u, v = l._turn(x, y, t); m = (np.abs(u) < rx * np.clip(1 - np.abs(v / ry) ** 2.2, 0, 1))
        l.band(m, 'L1-4', .68 + bias - .3 * (u > 0) - .1 * v / ry, .3); l.put(m & (np.abs(u) < .55), 'L4')
        l.put(m & (np.abs(u) > .55) & ((v + np.abs(u) * .8).astype(int) % 4 == 0) & (u < 0), 'L2')
        l.outline(); a.paste(l, 0, 0)
    for p in ((21, 22), (31, 27), (11, 34), (32, 42), (13, 47)): a.put(a.curve(foot, (22, 45), p), 'L2'); a.put(a.curve((23, 59), (23, 45), (p[0] + 1, p[1])), 'L1')
    a.outline()
    for q in ((32, 41, 3.6, 9, 38, -.14), (12, 45, 3.6, 9, -38, -.12), (32, 22, 4, 12, 28, -.06), (11, 29, 4.2, 12, -24, -.04), (21, 14, 5.6, 14, 4, .06)): blade(*q)
    p = Art(W, H); pot(p, 22, 57, 15, 12, ['R0', 'R1', 'R2', 'R3']); p.put(p.box(15, 57, 14, 1), 'W0'); p.outline(); a.paste(p, 0, 0)
    a.shade(22, 69.5, 10, 1.8); return sway(a, 58, 4)


# ---------- the rug: a compact disc, seen from the sofa ----------
def rug(w, h):
    a = Art(w, h + 2); cx, cy, rx, ry = w / 2, h / 2, w / 2 - 1, h / 2 - 1
    u, v = (a.x - cx) / rx, (a.y - cy) / ry; r = np.hypot(u, v); t = np.degrees(np.arctan2(v, u)) % 360
    a.put(a.oval(cx, cy + 2, rx, ry), 'N0'); a.put(r <= 1, 'N1')
    rays = [(0, 14, 'E1'), (14, 22, 'G3'), (22, 52, 'E0'), (52, 64, 'E1'), (64, 116, 'B1'), (116, 128, 'E1'), (128, 150, 'E2'), (150, 157, 'G4'), (157, 176, 'E3'), (176, 186, 'E4'), (186, 196, 'E2'),
            (196, 203, 'Q3'), (203, 214, 'C2'), (214, 238, 'E1'), (238, 262, 'E0'), (262, 285, 'B1'), (285, 297, 'E3'), (297, 304, 'Q3'), (304, 344, 'R2'), (344, 360, 'R1')]
    for t0, t1, c in rays: a.put((r <= .95) & (t >= t0) & (t < t1), c)
    grain = (a.x.astype(int) + 2 * a.y.astype(int)) % 7 == 0
    for c, d in (('B1', 'B0'), ('E0', 'N1'), ('E1', 'E0'), ('E2', 'E1'), ('E3', 'E2'), ('E4', 'E3'), ('R2', 'R1')): a.a[grain & (a.a == AT[c]) & (r > .3)] = AT[d]
    a.put(r <= .36, 'N0'); a.put(r <= .32, 'E1'); a.put(r <= .27, 'E3'); a.put(r <= .22, 'E0'); a.put(r <= .18, 'W3'); a.put(r <= .13, 'W5'); a.put(r <= .06, 'N0')
    return a


picture('rug')(lambda: rug(176, 42)); picture('rug-small')(lambda: rug(94, 30))


# ---------- the way up ----------
@picture('doorway')
def doorway():
    W, H = 66, 112; a = Art(W, H); x0, x1, y0, y1 = 8, 58, 9, 108
    room = a.box(x0, y0, x1 - x0, y1 - y0)
    a.band(room, ['W3', 'W4', 'W5'], 1.12 - np.hypot((a.x - 40) / 70, (a.y - 24) / 86), .8)
    a.put(room & (a.y > 98), 'W2'); a.put(room & (a.y > 98) & (a.y < 99), 'W1'); a.put(room & (a.y > 103) & (a.y < 104), 'W1')
    # a spiral stair round one post, seen a little from above
    cx, R, rise, turn = 37, 19, 7.5, 34
    def spot(k): t = math.radians(205 - k * turn); return cx + R * math.cos(t), 102 - k * rise + R * .26 * math.sin(t)
    back, front = [], []
    for k in range(14): (front if math.sin(math.radians(205 - k * turn)) > 0 else back).append(k)
    def tread(k, near):
        s = Art(W, H); c, p, q = (cx, 102 - k * rise), spot(k - .5), spot(k + .5); down = lambda v: (v[0], v[1] + 3)
        s.put(s.poly(c, p, down(p), down(q), q), 'W1'); s.put(s.poly(c, down(c), down(p), p) | s.poly(c, down(c), down(q), q), 'W1')
        s.put(s.poly(c, p, q), 'W4' if near else 'W3'); s.put(s.path([p, q]), 'W5' if near else 'W4'); s.outline(); s.a[~room] = OFF; a.paste(s, 0, 0)
    def rail(k):
        p, q = spot(k - .5), spot(k + .5); a.put(a.path([(p[0], p[1] - 14), (p[0], p[1] - 1)]) & room, 'W1')
        a.put(a.path([(p[0], p[1] - 14), (q[0], q[1] - 14)], 2) & room, 'W1'); a.put(a.path([(p[0], p[1] - 15), (q[0], q[1] - 15)]) & room, 'W3')
    for k in back: rail(k); tread(k, False)
    a.put(a.box(cx - 3, y0, 6, 96), 'W0'); a.put(a.box(cx - 2, y0, 4, 95), 'W2'); a.put(a.box(cx - 2, y0, 1, 95), 'W4'); a.put(a.box(cx + 1, y0, 1, 95), 'W1')
    for k in front: tread(k, True); rail(k)
    a.put(room & (a.y < 12), 'W1'); a.put(room & (a.x > 56), 'W2')
    # frame
    for x in (1, x1): a.put(a.box(x, 6, 7, H - 7), 'W3'); a.put(a.box(x, 6, 1, H - 7), 'W4'); a.put(a.box(x + 3, 8, 1, H - 11), 'W2'); a.put(a.box(x + 6, 6, 1, H - 7), 'W1')
    a.put(a.box(0, 1, W, 8), 'W3'); a.put(a.box(1, 1, W - 2, 1), 'W5'); a.put(a.box(1, 2, W - 2, 1), 'W4'); a.put(a.box(1, 5, W - 2, 1), 'W2'); a.put(a.box(1, 8, W - 2, 1), 'W0')
    for x in (0, x1 - 1): a.put(a.box(x, H - 7, 9, 6), 'W3'); a.put(a.box(x, H - 7, 9, 1), 'W5')
    a.a[:, 0][a.a[:, 0] != OFF] = AT['W0']; a.a[:, -1][a.a[:, -1] != OFF] = AT['W0']; a.put(a.box(0, H - 1, W, 1) & a.on(), 'W0'); a.put(a.box(0, 0, W, 1), 'W0')
    return a.flip()


@picture('rod')
def rod():
    'A brass rod over the doorway; both ends curl round and round.'
    a = Art(92, 30); a.put(a.box(15, 6, 62, 2), 'G3'); a.put(a.box(15, 6, 62, 1), 'G4'); a.put(a.box(15, 8, 62, 1), 'G1')
    for side in (0, 1):
        b = Art(92, 30); m = b.curl(14, 17.5, 11, 2.1, -90, -1, 2); b.put(m, 'G2'); b.a[m & ~np.roll(m, 1, 0)] = AT['G4']; b.a[m & ~np.roll(m, -1, 0)] = AT['G1']
        b.put(b.oval(14, 18, 2, 2), 'G3'); b.put(b.box(13, 17, 1, 1), 'G4'); b.draw('.ww.\nwggw\nwggw\nwddw\n.ww.', 17, 5, w='G1', g='G4', d='G2')
        if side: b.flip()
        a.paste(b, 0, 0)
    a.outline(); return a


@picture('curtain')
def curtain():
    'Lace on the right of the doorway. Six frames: held back by its beads, then falling over the steps, then closed.'
    W, H = 56, 98; frames = []
    for k in (0, .14, .4, .72, 1.06, 1):
        l = Art(W, H); t = np.clip((l.y - 1) / 60, 0, 1); low = np.clip((l.y - 61) / 36, 0, 1)
        tied = np.where(l.y < 61, 31 + 10 * t ** 1.4, 41 - 6 * low ** .8); left = np.maximum(1, tied + (1.6 - tied) * np.clip(k * (1.15 - .25 * np.abs(l.y / H - .5)), 0, 1.02)); m = (l.x > left) & (l.x < W - 2) & (l.y > 1) & (l.y < H - 1 - (2 if k == 0 else 0))
        fold = np.sin((l.x - left) / np.maximum(W - 2 - left, 1) * (9.5 + 9 * k) + .6 + .5 * k * np.sin(l.y / 15))
        l.band(m, 'C0-3', .6 + .34 * fold - .1 * low, .45); eyelet = m & (l.x.astype(int) % 4 == 0) & (l.y.astype(int) % 5 == 1); l.put(eyelet & (fold > -.2), 'C1'); l.put(eyelet & (fold <= -.2), 'C0')
        for y in (H - 9, H - 6): l.put(m & (l.y > y) & (l.y < y + 1) & (l.x.astype(int) % 3 > 0), 'C1')
        l.put(l.edge(m) & (l.x < left + 1.5) & (l.y.astype(int) % 2 == 0), 'C3'); l.outline(); frames.append(l)
    return strip(frames)


@picture('tieback')
def tieback():
    'Beads and coins on fine chains, slung round the curtain. The second picture is the same string let go, hanging from its hook.'
    f = []
    for held in (True, False):
        a = Art(30, 30); a.draw('.g.\ng.g\n.g.', 26, 2, g='G4')
        if held:
            for sag, y0, stones in ((3, 4, 'R2 G3 L3 Q3 G4'), (6, 7, 'C3 G4 G3 C2 G4'), (12, 9, 'G2 Q2 A2 E3 G2')):
                pts = [(27 - k * 2.0, y0 + sag * math.sin(k / 10 * math.pi) + k * .35) for k in range(11)]; a.put(a.path(pts), 'G1')
                for n, c in enumerate(stones.split()): x, y = pts[1 + n * 2]; a.put(a.round(round(x) - 1, round(y) - 1, 3, 3, 1), c); a.put(a.box(round(x) - 1, round(y) - 1, 1, 1), 'C3')
        else:
            for x, n, stones in ((25, 13, 'R2 G3 L3'), (27, 20, 'C3 G4 G3 C2'), (29, 16, 'G2 Q2 A2')):
                a.put(a.path([(27, 4), (x - 1, 8), (x - 1, 6 + n)]), 'G1')
                for k, c in enumerate(stones.split()): a.put(a.box(x - 2, 9 + k * 5, 2, 2), c)
        a.outline(); f.append(a)
    return strip(f)


# ---------- the room itself; every picture here repeats sideways ----------
def grain(a, m, seed, ramp, rows, light=0):
    'Wood in long strokes: a base tone, with darker and lighter runs along the board.'
    rng = np.random.default_rng(seed)
    for _ in range(rows):
        y, x, n = rng.integers(0, a.h), rng.integers(0, a.w), int(rng.integers(5, 26)); cells = np.zeros_like(m); cells[y, [(x + i) % a.w for i in range(n)]] = True
        a.put(cells & m, ramp[0] if rng.random() > light else ramp[1])


@picture('beam')
def beam():
    a = Art(160, 13); m = a.box(0, 0, 160, 12); a.put(m, 'W2'); a.put(a.box(0, 0, 160, 3), 'W1'); a.put(a.box(0, 9, 160, 1), 'W3'); a.put(a.box(0, 10, 160, 2), 'W1'); a.put(a.box(0, 12, 160, 1), 'W0')
    grain(a, a.box(0, 3, 160, 6), 5, ('W1', 'W3'), 26, .4)
    for x in (31, 104): a.draw('.dddd.\ndllldd\ndlddld\n.dddd.', x, 4, d='W1', l='W3')
    return a


def wall(h, dado):
    'Paisley wallpaper in a warm purple, after the picture of it lying on its side; every second length is hung the other way round, so it never shows a seam.'
    img = Image.open(REF / 'paisley.webp').convert('L'); top = h - dado; half = round(top * img.width / img.height); W = half * 2; a = Art(W, h)
    # Only the drawing is kept, not the weave: a soft copy, less an even softer one.
    soft = lambda r: np.asarray(img.filter(ImageFilter.GaussianBlur(r)).resize((half, top), Image.BOX), float)
    g = soft(5) - soft(34); g = np.hstack([g, g[:, ::-1]]); v = np.zeros((h, W)); v[:top] = .47 + g / (4.4 * g.std())
    a.band(a.box(0, 0, W, top), 'U1-4', v, .12)
    shade = a.box(0, 0, W, top) & ((26 - a.y) / 26 > a.bayer * .98); low = {f'U{k}': f'U{max(0, k - 1)}' for k in range(5)}
    for _ in range(2):
        old = a.a.copy()
        for k, c in low.items(): a.a[shade & (old == AT[k])] = AT[c]
        shade = a.box(0, 0, W, top) & ((13 - a.y) / 13 > a.bayer * .98)
    # boards below a rail
    a.put(a.box(0, top, W, dado), 'W2')
    for x in range(0, W, 12): a.put(a.box(x, top, 1, dado), 'W0'); a.put(a.box(x + 1, top, 1, dado), 'W3'); a.put(a.box(x + 11, top, 1, dado), 'W1')
    rng = np.random.default_rng(3)
    for _ in range(46): x, y, n = rng.integers(0, W), rng.integers(top + 5, h - 9), int(rng.integers(3, 9)); a.put(a.box(x, y, 1, n) & (a.x.astype(int) % 12 > 2) & (a.x.astype(int) % 12 < 11) & (a.y > top), 'W1' if rng.random() < .7 else 'W3')
    a.put(a.box(0, top, W, 4), 'W3'); a.put(a.box(0, top, W, 1), 'W5'); a.put(a.box(0, top + 3, W, 1), 'W1'); a.put(a.box(0, top + 4, W, 1), 'W0')
    a.put(a.box(0, h - 7, W, 7), 'W3'); a.put(a.box(0, h - 7, W, 1), 'W4'); a.put(a.box(0, h - 8, W, 1), 'W0'); a.put(a.box(0, h - 2, W, 1), 'W1'); a.put(a.box(0, h - 1, W, 1), 'W0')
    return a


picture('wall')(lambda: wall(118, 34)); picture('wall-small')(lambda: wall(112, 26))


def floor(late=0):
    'Boards that get wider towards us, then sink cell by cell into the dark earth.'
    W, H = 320, 132 + late; a = Art(W, H); rng = np.random.default_rng(11); y = 0
    tones = [('W3', 'W2', 'W4'), ('W3', 'W2', 'W4'), ('W4', 'W3', 'W5'), ('W2', 'W1', 'W3')]
    while y < H:
        t = min(14, 4 + round(y / 11)); x = int(rng.integers(0, 90)); start = x; row = a.box(0, y, W, t); joints = []
        while x < start + W:
            n = int(rng.integers(38, 84) * (1 + y / 200)); n = min(n, start + W - x); n = start + W - x if start + W - x - n < 24 else n
            pick = tones[int(rng.choice([0, 0, 1, 2, 3], p=[.3, .2, .2, .15, .15]))]
            col = np.isin(np.arange(W), [(x + i) % W for i in range(n)])[None, :]; m = row & col; a.put(m, pick[0])
            for _ in range(max(2, n * t // 90)):
                gy, gx, gn = int(rng.integers(y + 1, y + t - 1)) if t > 2 else y, x + int(rng.integers(2, max(3, n - 12))), int(rng.integers(5, 22))
                a.put(m & (a.y > gy) & (a.y < gy + 1) & np.isin(np.arange(W), [(gx + i) % W for i in range(gn)])[None, :], pick[1])
            a.put(m & (a.y < y + 1), pick[2]); joints.append(x % W)
            x += n
        for j in joints: a.put(row & (np.arange(W) == j)[None, :], 'W1')
        a.put(a.box(0, y + t - 1, W, 1), 'W1'); y += t
    dark = {'W5': 'W4', 'W4': 'W3', 'W3': 'W2', 'W2': 'W1', 'W1': 'W0', 'W0': 'I0', 'I0': 'I0'}
    old = a.a.copy(); a.put(a.box(0, 0, W, 2), 'W1')  # where the wall stands
    for y0, y1 in FADE:
        y0, y1 = y0 + late, y1 + late; old = a.a.copy(); m = (a.y - y0) / (y1 - y0) > a.bayer * .98
        for c, d in dark.items(): a.a[m & (old == AT[c])] = AT[d]
    a.a[(a.y - 92 - late) / 38 > a.bayer * .98] = OFF  # and the earth of the burrow shows through
    return a


picture('floor')(floor); picture('floor-late')(lambda: floor(30))
FADE = [(54, 74), (66, 84), (76, 94), (86, 106), (98, 130)]


# ---------- light: grey rings in five steps, every step dithered into the next; den.css gives them their colour ----------
def glow(w, h, steps=6):
    y, x = np.mgrid[0:h, 0:w] + .5; r = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)); b = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    k = np.clip(np.floor((1 - r) * steps * 1.25 + (b - .5) * .5), 0, steps) / steps
    return Image.fromarray((k ** .8 * 255).astype(np.uint8), 'L').convert('RGB')


picture('glow-room')(lambda: glow(480, 340, 7)); picture('glow-lamp')(lambda: glow(150, 150)); picture('glow-small')(lambda: glow(64, 64, 5))


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True); used = set()
    for name in sys.argv[1:] or MADE:
        made = MADE[name](); im = made if isinstance(made, Image.Image) else made.image()
        im.save(OUT / f'{name}.webp', lossless=True, quality=100, method=6, exact=False)
        used |= {c for _, c in im.convert('RGBA').getcolors(1 << 16)}
    print(len(sys.argv[1:] or MADE), 'pictures,', len(used), 'colours,', sum(f.stat().st_size for f in OUT.glob('*.webp')), 'bytes in the folder')
