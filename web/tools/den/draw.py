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
def sofa(w, seats, h=51):
    'Higher sofas get a higher back; the seat and the arms keep their size.'
    a = Art(w, h); k = h - 51; arm = 11; inner = w - 2 * arm
    a.put(a.round(arm - 4, 5, inner + 8, 38 + k, 4), 'B1')
    step = inner / seats
    for i in range(seats):  # back cushions
        x0, x1 = arm - 1 + i * (inner + 2) / seats, arm - 1 + (i + 1) * (inner + 2) / seats
        top = 1 if seats == 3 and i == 1 else 2
        m = a.round(round(x0), top, round(x1) - round(x0), 29 + k, (6, 6, 2, 2))
        v = 1 - (a.y - top) / (30 + k) - .16 * np.abs((a.x - (x0 + x1) / 2) / step * 2) ** 3
        a.band(m, 'B1-4', v * .92 + .06, .55)
        a.put(a.edge(m) & (a.y > 5) & (a.x > round(x1) - 1), 'B1')
        a.put(a.path([(round(x0) + 6, top), (round(x1) - 7, top)]), 'B5')
        for fx, fy, n in ((.3, 12, 4), (.62, 17, 5), (.42, 21, 3)):  # soft folds
            x = round(x0 + step * fx); a.put(a.path([(x, fy + k // 2), (x + n, fy + k // 2 + 1)]), 'B2')
    for i in range(seats):  # seat cushions
        x0, x1 = round(arm - 2 + i * (inner + 4) / seats), round(arm - 2 + (i + 1) * (inner + 4) / seats)
        a.put(a.round(x0, 26 + k, x1 - x0, 12, (3, 3, 2, 2)), 'B3')
        a.put(a.round(x0 + 1, 26 + k, x1 - x0 - 2, 5, (3, 3, 1, 1)), 'B4')
        a.put(a.path([(x0 + 3, 26 + k), (x1 - 4, 26 + k)]), 'B5')
        a.put(a.box(x0, 35 + k, x1 - x0, 2) & ((a.y > 36 + k) | ((a.x + a.y).astype(int) % 2 == 0)), 'B2')
        a.put(a.path([(x1 - 1, 28 + k), (x1 - 1, 36 + k)]), 'B1')
    a.put(a.box(6, 37 + k, w - 12, 10), 'B2')
    a.put(a.box(6, 37 + k, w - 12, 1), 'B0'); a.put(a.box(6, 38 + k, w - 12, 1), 'B3'); a.put(a.box(6, 45 + k, w - 12, 2), 'B1')
    a.put(a.box(6, 41 + k, w - 12, 1) & (a.x.astype(int) % 3 > 0), 'B1')
    for side in (0, 1):  # arms, rolled at the front
        b = Art(w, h); y = 15 + k
        m = b.round(1, y, arm + 1, 32, (6, 6, 1, 1)); b.band(m, 'B1-4', .95 - (b.x - 1) / (arm + 2) - (b.y - y) / 70, .35)
        cx = 6.5; roll = b.oval(cx, y + 6, 6, 6); b.put(roll, 'B3'); b.put(b.oval(cx - .5, y + 5, 4.6, 4.6), 'B4'); b.put(b.edge(b.oval(cx, y + 6, 3.4, 3.4)), 'B2'); b.put(b.oval(cx, y + 6, 1.2, 1.2), 'B1')
        b.put(b.path([(4, y), (arm - 3, y)]), 'B5'); b.put(b.path([(3, y + 12), (3, y + 29)]), 'B4'); b.put(b.path([(arm - 2, y + 13), (arm - 2, y + 30)]), 'B1')
        b.put(b.box(1, y + 30, arm + 1, 2), 'B1')
        if side: b.flip()
        a.paste(b, 0, 0)
    for x in (4, w - 9): a.put(a.box(x, 47 + k, 5, 3), 'W2'); a.put(a.box(x, 47 + k, 5, 1), 'W1')
    out = Art(w + 2, h + 2); out.paste(a, 1, 0); out.outline(); out.shade(w / 2 + 1, h - 1.5, w / 2, 3.4)
    return out


picture('sofa')(lambda: sofa(172, 3, 68))
picture('sofa-small')(lambda: sofa(86, 2))


# Two cushions lean in each corner of the sofa: a big square one against the back, and a round one tucked in front of it.
def creases(a, m, lines, tone={'C3': 'C2', 'C2': 'C1', 'C1': 'C0', 'N1': 'N0'}):
    'Folds: every colour under them drops one step.'
    for pts in lines:
        fold = a.path(pts) & m; before = a.a.copy()
        for c, k in tone.items(): a.a[fold & (before == AT[c])] = AT[k]


def pillow(a, cx, cy, deg, w=26, h=27):
    'A stuffed square: the sides draw in and the corners stay out. Returns its cells, its own axes, and `at`, which finds a place on it.'
    u, v = a._turn(cx, cy, deg); p, q, t = u / (w / 2), v / (h / 2), math.radians(deg)
    m = (np.abs(u) < w / 2 - 1.9 * (1 - q * q)) & (np.abs(v) < h / 2 - 1.7 * (1 - p * p)) & (np.abs(u) + np.abs(v) < (w + h) / 2 - 3)
    a.band(m, 'C1-3', .84 - .2 * p - .26 * q - .3 * np.clip(np.hypot(p, q) - .6, 0, 1), .35)
    return m, u, v, lambda x, y: (cx + x * math.cos(t) - y * math.sin(t), cy + x * math.sin(t) + y * math.cos(t))


CORNERS = [(-1, -1), (1, -1), (-1, 1), (1, 1)]


@picture('pillow-dice')
def dice():
    a = Art(32, 34); m, _, _, at = pillow(a, 16, 17, -9)
    creases(a, m, [[at(11 * i, 11.5 * j), at(8 * i, 8.5 * j)] for i, j in CORNERS])
    for i, j in CORNERS: x, y = at(5.2 * i - .6, 6.2 * j); a.put(a.box(round(x - 2.5), round(y - 2.5), 5, 5), 'N1')
    a.outline(); return a


@picture('pillow-check')
def check():
    a = Art(32, 34); m, u, v, at = pillow(a, 16, 17, 10)
    dark = (np.floor(u / 5.2 + 50.5) + np.floor(v / 5.4 + 50.5)).astype(int) % 2 == 0
    a.put(m & dark, 'N1'); a.put(m & dark & (u + v > 9), 'N0')
    creases(a, m, [[at(11 * i, 11.5 * j), at(8 * i, 8.5 * j)] for i, j in CORNERS]); a.outline(); return a


@picture('pillow-heart')
def heart(deg=-16):
    'It rests against the dice, so it is tipped over towards it.'
    a = Art(26, 24); u, v = a._turn(13, 12, deg); p, q = u / 9.7, (.6 - v) / 8.7; m = (p * p + q * q - 1) ** 3 - p * p * q ** 3 <= 0
    t = math.radians(deg); at = lambda x, y: (13 + x * math.cos(t) - y * math.sin(t) - .5, 12 + x * math.sin(t) + y * math.cos(t) - .5)
    a.band(m, 'P1-4', 1.02 - np.hypot((a.x - 7) / 30, (a.y - 5) / 21), .35)
    a.put(m & a.path([at(0, -8), at(0, -4), at(-1.5, -1.5)]), 'P1')
    for x in (-5.6, 4.2): a.put(m & a.path([at(x - 1, -7), at(x + 1.4, -7.6)]), 'P5')
    creases(a, m, [[at(1, -4), at(3.4, -1.6)], [at(8, 1), at(5.4, 1.6)]], {'P4': 'P3', 'P3': 'P2', 'P2': 'P1'})
    a.outline(); a.shade(15, 22.5, 8, 1.3); return a


@picture('pillow-eight')
def eight():
    a = Art(24, 23); m = a.oval(12, 11.3, 10.8, 10.2)
    a.band(m, ['I0', 'N0', 'N1', 'E0'], 1.02 - np.hypot((a.x - 8) / 21, (a.y - 4) / 19), .35)
    a.put(a.oval(11.5, 10.5, 6, 6), 'C2'); a.put(a.oval(11.1, 10.1, 5.4, 5.4), 'C3')
    a.draw('.nnn.\nn...n\nn...n\n.nnn.\nn...n\nn...n\n.nnn.', 9, 7, n='N0')
    creases(a, m, [[(5, 19), (7, 17)], [(9, 20), (10, 18)], [(15, 20), (14, 18)], [(19, 18), (17, 16)]], {'E0': 'N1', 'N1': 'I0', 'N0': 'I0'})
    a.outline(); a.a[a.on() & ~m] = AT['I0']; a.shade(12, 21.5, 10, 1.4); return a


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
def drawer(n):
    'One drawer of the sideboard in five frames: closed (transparent so the cabinet shows), then sliding out so its contents emerge behind the lip.'
    items = Art(28, 8)
    if n == 1:    # letters, a roll of film and a ball of wool
        items.draw('ccccccc\ncdccdcc\ncccrccc', 5, 3, c='C2', d='C1', r='R2'); items.put(items.oval(16, 5, 2.8, 2.4), 'V1'); items.put(items.path([(14, 4), (17, 6)]), 'V2'); items.put(items.box(20, 3, 3, 4), 'G2'); items.put(items.box(20, 3, 3, 1), 'G4'); items.put(items.box(21, 5, 1, 1), 'G0')
    elif n == 2:  # a cassette, a key and two sweets
        items.draw('ppppppppp\npcccccccp\npcncccncp\npppnnnppp', 4, 2, p='P3', c='C3', n='N0'); items.draw('.gg....\ng..gggg\n.gg.g.g', 14, 2, g='G4'); items.draw('r.rr.r\nrrrrrr', 15, 5, r='R3'); items.draw('q.q\nqqq', 22, 4, q='Q4')
    else:         # a game pad, a rubber duck and a pair of dice
        items.draw('.eeeeeeee.\neneeeeerre\nnnneeeerre\nene....eee', 4, 2, e='E3', n='N0', r='R2'); items.draw('.yy.\noyny\n.yyyy\n.yyyy', 15, 2, y='A3', o='R3', n='N0'); items.draw('ccc\ncnc\nccc', 21, 3, c='C3', n='N0')
    frames = []
    for spec in (None, (3, 22, 11, 3, 3), (5, 24, 11, 3, 2), (6, 26, 12, 3, 1), (7, 26, 12, 3, 1)):
        a = Art(28, 20)
        if spec is None: frames.append(a); continue
        yf, fw, fh, stx, sbx = spec; x0 = 14 - fw // 2
        a.put(a.poly((stx, 1), (28 - stx, 1), (28 - sbx, yf + 1), (sbx, yf + 1)), 'W1')
        a.put(a.poly((stx + 1, 1), (27 - stx, 1), (27 - sbx, yf), (sbx + 1, yf)), 'I0')
        a.put(a.box(stx, 0, 28 - 2 * stx, 1), 'W0')
        dy = yf - 7  # contents ride forward with the drawer front, emerging beneath the cabinet lip
        for j, i in zip(*np.nonzero(items.on())):
            ty = j + dy
            if 1 <= ty < yf and (sbx + 1) <= i < (27 - sbx): a.a[ty, i] = items.a[j, i]
        a.put(a.box(x0, yf, fw, fh), 'W3'); a.put(a.box(x0, yf, fw, 1), 'W5'); a.put(a.box(x0, yf, 1, fh), 'W4')
        a.put(a.box(x0, yf + fh - 1, fw, 1), 'W1'); a.put(a.box(x0 + fw - 1, yf + 1, 1, fh - 1), 'W1')
        for gx, gy, m in ((3, 3, 7), (fw - 11, 4, 6), (4, fh - 4, 6), (fw - 13, fh - 3, 7)):
            a.put(a.path([(x0 + gx, yf + gy), (x0 + min(fw - 3, gx + m), yf + gy)]), 'W2')
        a.draw('.ggg.\nghhgg\ngggdd\n.ddd.\n.kkk.', 12, yf + (fh - 5) // 2 + 1, g='G3', h='A4', d='G1', k='W1')
        a.outline(); frames.append(a)
    return strip(frames)


picture('drawer-1')(lambda: drawer(1)); picture('drawer-2')(lambda: drawer(2)); picture('drawer-3')(lambda: drawer(3))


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


@picture('tank')
def tank():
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
    a.outline(); a.shade(a.w / 2, 47.5, a.w / 2 - 2, 1.6); return a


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
    'Four frames: standing, then tipping to the right until the last one leans on the rabbit.'
    frames = []
    for turn in (0, 7, 14, 20):
        a = Art(32, 19); x = 1
        for w, h, c, d, g, bands in ((3, 15, 'Q0', 'N0', 'G3', (3, 9)), (3, 14, 'C2', 'C1', 'G1', (2, 7)), (2, 13, 'C3', 'C1', 'R2', (4,)), (3, 15, 'W2', 'W1', 'G3', (2, 11)),
                                     (3, 16, 'S3', 'S2', 'C3', (4, 8, 12)), (3, 14, 'G2', 'G1', 'W1', (3, 9)), (3, 15, 'R1', 'R0', 'G3', (2, 5))):
            b = Art(w, h + 2); b.put(b.box(0, 0, w, h), c); b.put(b.box(w - 1, 0, 1, h), d)
            for y in bands: b.put(b.box(0, y, w - 1, 1), g)
            b = lean(b, turn) if turn else b; ys, xs = np.nonzero(b.on()); low = xs[ys == ys.max()].min()
            for j, i in zip(ys, xs):
                if 0 <= x + i - low < 31: a.a[17 + j - ys.max(), x + i - low] = b.a[j, i]
            x += w
        a.outline(); frames.append(a)
    return strip(frames)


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
    a.put(a.box(12, 32, 3, 1) | a.box(11, 33, 1, 2), 'H2' if on else 'R3')
    m = a.poly((5, 1), (29, 1), (33, 27), (1, 27)); s = np.abs(a.x - 16.5) / 16
    a.band(m, ['H0', 'H1', 'H2', 'H3'] if on else ['G1', 'G2', 'G3'], (1.14 - s * .62 - np.abs(a.y - 14) / 50) if on else .95 - s * .5 - (a.x - 16) / 60, .4)
    cat = Art(34, 43); ink = 'W0' if on else 'N1'; eye = 'H3' if on else 'G4'
    cat.draw(CAT, 10, 6, **{'#': ink, 'o': eye}); cat.draw(CAT_SIDE, 26, 7, **{'#': ink, 'o': eye})
    left = Art(34, 43); left.draw(CAT_SIDE, 26, 7, **{'#': ink, 'o': eye}); left.flip(); cat.paste(left, 0, 0)
    cat.a[~m] = OFF; a.paste(cat, 0, 0)
    a.put(m & (a.y < 2), 'W1'); a.put(m & (a.y > 25), 'W1'); a.put(m & (a.y > 24) & (a.y < 25), 'H0' if on else 'G1')
    a.outline(); a.shade(17, 41.5, 10, 1.4); return a


picture('lamp')(lambda: lamp(True)); picture('lamp-off')(lambda: lamp(False))


# ---------- the record table and what stands on it ----------
@picture('table')
def table():
    a = Art(62, 50)
    def disc(cx, cy, rx, ry, label=True):
        a.put(a.oval(cx, cy + 1.6, rx, ry), 'N0'); a.put(a.oval(cx, cy, rx, ry), 'N1')
        for r in (.86, .62): a.put(a.edge(a.oval(cx, cy, rx * r, ry * r)) & ((a.x - cx) * (a.y - cy) > 0), 'E0')
        a.put(a.oval(cx, cy, rx * .86, ry * .8) & ((np.abs((a.x - cx) / rx - (a.y - cy) / ry * .6 + .35)) < .08), 'E1')
        if label: a.put(a.oval(cx, cy, rx * .34, ry * .42), 'C2'); a.put(a.box(cx - 1, cy - .5, 2, 1), 'N0')
    def post(x, y0, y1):
        a.put(a.box(x - 1.5, y0, 3, y1 - y0), 'N1'); a.put(a.box(x - 1.5, y0, 1, y1 - y0), 'E0')
        for y in (y0 + 3, y1 - 5): a.put(a.box(x - 2.5, y, 5, 2), 'N1'); a.put(a.box(x - 2.5, y, 2, 1), 'E1')
    a.put(a.poly((8, 41), (54, 41), (51, 46), (38, 45), (36, 48), (26, 48), (24, 45), (11, 46)), 'N1'); a.put(a.poly((9, 41), (53, 41), (52, 42), (10, 42)), 'E0')
    post(15.5, 8, 41); post(46.5, 12, 41); disc(15.5, 6, 14, 4.2); disc(46.5, 10, 14, 4.2)
    post(31.5, 28, 44); disc(31.5, 26, 19, 5, False)
    a.outline(); a.a[(a.a == AT['E0']) & a.edge(a.on())] = AT['N0']
    a.shade(31, 47.5, 26, 2.4); return a


@picture('flowers')
def flowers():
    'Yellow lilies, blue hydrangeas and white roses in an off-white vase with a feathered glaze, after a photo of them.'
    img = Image.open(REF / 'bouquet.webp').convert('RGB'); w, h = 46, 53; big = np.asarray(img.filter(ImageFilter.MedianFilter(3)), float); H, W = big.shape[:2]; r, g, b = big[..., 0], big[..., 1], big[..., 2]
    yy, xx = np.mgrid[0:H, 0:W]; spot = lambda x, y, rx, ry: ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2 <= 1
    vase = spot(271, 512, 104, 100) & (yy < 611) | (np.abs(xx - 268) < 44) & (yy > 380) & (yy < 440); up = (yy < 460) & ~(vase & (yy > 402))
    white = np.zeros((H, W), bool)
    for s in ((337, 96, 30, 26), (472, 137, 38, 38), (337, 181, 44, 34), (362, 268, 52, 52), (434, 246, 28, 30), (287, 230, 50, 30), (42, 303, 33, 40), (120, 344, 28, 40)): white |= spot(*s)
    yellow = up & (r > 165) & (g > 120) & (b < g - 55) & (r > g - 5); green = up & (g > r + 3) & (g > b + 22); blue = up & (b > r + 26)
    cover = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX), float) / 255
    parts = [(vase, ['C2-4'], 1.2, 62), (white & up, ['C2-4', 'E3-4'], 1.6, 14), (green, ['L1-4'], 1.4, 6), (blue, ['B2-5'], 1.35, 0), (yellow, ['A2-4', 'G4-4'], 1.5, 34)]
    seen = np.array([cover(m) for m, *_ in parts]); best = seen.argmax(0); a = Art(w, h)
    for n, (_, ramp, c, light) in enumerate(parts): p = photo(img, w, h, ramp, c, light); k = (best == n) & (seen.max(0) > .36); a.a[k] = p.a[k]
    pale = {'C4': 'C3', 'C3': 'C2', 'C2': 'C1'}; body = (best == 0) & (a.y > 34) & a.on(); old = a.a.copy()
    for c, d in pale.items(): a.a[body & (old == AT[c]) & (((a.y.astype(int)) % 3 == 0) & ((a.x + (a.y.astype(int) // 3 % 2) * 2).astype(int) % 4 > 0) | (a.y.astype(int) % 3 == 1) & ((a.x + (a.y.astype(int) // 3 % 2) * 2).astype(int) % 4 == 0))] = AT[d]  # feathers in the glaze
    a.put(a.box(19, 40, 2, 3), 'C4')
    a.outline(); wide = Art(52, 54); wide.paste(a, 3, 1); return sway(wide, 34, 4)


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
        a = Art(27, 18)
        for y in range(17):
            x = 13.5 + k * 2.2 * (y / 16) ** 1.35 + math.sin(y / 16 * math.pi) * (1 - k * .4); r = 1.8 + .8 * (y / 16)
            a.put((np.abs(a.x - x) < r) & (a.y > y) & (a.y < y + 1), 'N0'); a.put((a.x > x - r) & (a.x < x - r + 1.1) & (a.y > y) & (a.y < y + 1) & (y > 1) & (y < 13), 'E0')
        a.outline(); f.append(a)
    return strip(f)


HUGGED = '''
......nn.nn...
.....npnnpn...
.....npnnpn...
....nnynnynn..
...nyyyyyyyyn.
..nyyyyyyyyyyn
..nynnyyynnyyn
..nynwyyynwyyn
..nppyynyyppyn
...nyyynyyyyn.
....nyyyyyyn..
...nnyyyyyynn.
...nynyyyynyn.
....nyyyyyyn..
....nyynnyyn..
....nnn..nnn..
'''


@picture('portrait')
def portrait():
    'Hachiware and Usagi in a chrome frame with round corners: straight, half tipped, tipped, always round its own middle.'
    img = Image.open(REF / 'hug.webp').convert('RGB'); w, h = 34, 37; big = np.asarray(img, float); r, g, b = big[..., 0], big[..., 1], big[..., 2]; lum = big.mean(2)
    cover = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX), float) / 255
    kinds = [('Y1', (b > 225) & (r < 222)), ('Y0', (b > 215) & (r < 192) & (r > 150)), ('B4', (b > 190) & (r < 150)), ('C3', (r > 244) & (b > 235)), ('G4', (r > 230) & (b < 222) & (g > 222)), ('P4', (r > 225) & (g < 214))]
    k = np.array([cover(m & (lum > 110)) for _, m in kinds]).argmax(0); p = Art(w, h); p.a[:] = np.array([AT[n] for n, _ in kinds])[k]; p.a[p.a == AT['G4']] = AT['A4']; p.a[p.a == AT['C3']] = AT['C4']; p.put(cover(lum < 105) > np.where(p.y > 31, .24, .36), 'I0')
    p.put(p.oval(18.2, 19, 13, 6) | p.oval(24.3, 24.3, 6.5, 5.7) & (p.a == AT['I0']), 'C4')
    eye, cheek = 'nwn\nnnn\nnnn', '.pp.\npppp'  # the faces are too small for the photo: drawn by hand, and never turned
    faces = ((eye, 13, 16), (eye, 22, 15), (cheek, 8, 20), (cheek, 27, 18), ('nn', 13, 14), ('nn', 22, 13), ('n.n.n\n.n.n.', 16, 19), (HUGGED, 18, 20))
    f = Art(w + 8, h + 8); m = f.round(0, 0, f.w, f.h, 8); f.put(m, 'E0')
    for d, lit, dim in ((1, 'C4', 'E2'), (2, 'E4', 'E1'), (3, 'E2', 'E4')):  # chrome: every step of the round edge mirrors something else
        ring = f.round(d, d, f.w - 2 * d, f.h - 2 * d, 8 - d); f.put(ring, dim); f.put(ring & (f.x * f.h + f.y * f.w < f.w * f.h), lit)
        if d < 3: f.put(ring & (np.abs(f.x + f.y - 68) < 4), 'C4')  # a window mirrored in the lower corner
    inner = f.round(4, 4, w, h, 4); pic = Art(f.w, f.h); pic.paste(p, 4, 4); f.a[inner] = pic.a[inner]
    frames = []
    for turn in (0, 2.5, 5):
        o = lean(f, turn, room=4, middle=True); s, c = math.sin(math.radians(turn)), math.cos(math.radians(turn))
        for rows, x, y in faces:
            r = rows.strip('\n').split('\n'); w2, h2 = len(r[0]) / 2, len(r) / 2; u, v = x + 4 + w2 - f.w / 2, y + 4 + h2 - f.h / 2
            o.draw(rows, round(o.w / 2 + u * c - v * s - w2), round(o.h / 2 + u * s + v * c - h2), n='I0', w='C4', y='A4', p='P4')
        frames.append(o)
    return strip(frames)


@picture('sconce')
def sconce():
    'A wooden star on the wall, with a shelf for the lamp.'
    a = Art(50, 50); c = (25, 25); pts = []
    for k in range(16):
        r = (24 if k % 4 == 0 else 20) if k % 2 == 0 else 11.5; t = math.radians(22.5 * k - 90); pts.append((c[0] + r * math.cos(t), c[1] + r * math.sin(t)))
    m = a.poly(*pts)
    for k in range(16):  # carved points: one half in the light
        a.put(a.poly(c, pts[k], pts[(k + 1) % 16]) & m, 'R3' if k in (0, 13, 15) else 'R2' if k in (1, 2, 3, 11, 12, 14) else 'R1')
    a.put(m & ((a.x * .4 + a.y).astype(int) % 6 == 0) & ((a.x.astype(int) // 5) % 3 > 0) & (a.a == AT['R2']), 'R1')
    a.put(a.box(11, 31, 28, 2), 'W4'); a.put(a.box(11, 31, 28, 1), 'W5'); a.put(a.box(13, 33, 24, 2), 'W2'); a.outline(); return a


@picture('shell')
def shell():
    'A pink clam, after a photo of one. Lit it stands open and the pearl fills it with pink light; switched off it shuts. Three frames: open, half shut, shut.'
    img = Image.open(REF / 'shell.webp').convert('RGB'); w, h = 25, 23; frames = []
    crop = img.crop((55, 70, 515, 515)); grey = np.asarray(crop.convert('L').resize((w, h), Image.BOX), float) / 255
    LID = (62, 292), (70, 240), (118, 196), (130, 160), (190, 130), (222, 100), (280, 92), (322, 76), (370, 84), (416, 98), (440, 130), (452, 176), (448, 206), (386, 236), (333, 262), (300, 262), (200, 290), (118, 314)
    BOWL = (114, 312), (200, 290), (300, 258), (340, 262), (400, 290), (490, 316), (508, 360), (490, 420), (440, 470), (380, 490), (320, 508), (262, 508), (200, 480), (140, 446), (96, 412), (90, 370)
    UNDER, IN = ((74, 298), (150, 218), (240, 138), (330, 106), (420, 124), (440, 182), (380, 226), (330, 254), (210, 284), (120, 308)), ((116, 330), (210, 300), (330, 272), (400, 300), (486, 330), (478, 384), (420, 426), (330, 450), (230, 458), (140, 424), (102, 380))
    for turn in (0, 15):
        a = Art(w + 2, h + 2); b = Art(w, h); s, c = math.sin(math.radians(turn)), math.cos(math.radians(turn)); lit = turn == 0
        px = lambda pts, t=False: b.poly(*[((x - 55) / 460 * w, (y - 70) / 445 * h) for x, y in ([(90 + (x - 90) * c - (y - 300) * s, 300 + (x - 90) * s + (y - 300) * c) for x, y in pts] if t else pts)])
        lid, bowl, under, inside = px(LID, True), px(BOWL), px(UNDER, True), px(IN)
        rib = np.sin(np.arctan2(b.y - 14, b.x - 12.5) * 11); outside, lining = ['P1', 'P2', 'P3', 'P4'], ['P2', 'P2', 'P3', 'P3', 'P4'] if lit else ['P1', 'P2', 'P2', 'P3']
        def half(whole, part): b.band(whole, outside, grey * 1.3 + .1 * rib, .3); b.band(part, lining, (grey - .25) * 1.6 + .22 * rib, .3); b.put(b.edge(whole) & (b.y > 12), 'P2')
        half(bowl, inside); b.ball((288 - 55) / 460 * w, (351 - 70) / 445 * h, 4.4, 4.3, ['P5', 'C4', 'C4'] if lit else ['P3', 'P4', 'P5'], light=(-.3, -.6), bias=.2 if lit else 0); half(lid, under)
        a.paste(b, 1, 1); a.outline(); frames.append(a)
    a = Art(w + 2, h + 2); lip = 15.5 + .9 * np.sin(a.x * 1.25); fan = np.sin(np.arctan2(a.x - 13.5, a.y - 1) * 13)  # shut: ribs run from the hinge at the back to a wavy lip
    top = a.oval(13.5, 15.5, 11.6, 8.6) & (a.y < lip); low = a.oval(13.5, 14.5, 11.6, 9.2) & (a.y >= lip)
    a.band(top, ['P1', 'P2', 'P3', 'P4'], .92 - np.hypot(a.x - 9, a.y - 9) / 26 + .16 * fan, .2); a.band(low, ['P1', 'P2', 'P3'], .8 - (a.y - 15) / 12 - np.abs(a.x - 11) / 30 + .16 * np.sin(np.arctan2(a.x - 13.5, 28 - a.y) * 13), .2)
    a.put((top | low) & (np.abs(a.y - lip) < .7), 'P0'); a.put(a.path([(8, 10), (10, 9)]) | a.path([(7, 12), (7, 12)]), 'P5'); a.outline(); frames.append(a)
    return strip(frames)


@picture('beads')
def beads():
    a = Art(28, 21)
    for x, n, cs in ((3, 13, ('C3', 'R3', 'E4')), (10, 18, ('E4', 'G4', 'V2')), (17, 16, ('Q3', 'C3', 'P4')), (24, 11, ('C3', 'P3', 'R3'))):
        for k in range(n): a.put(a.box(x, k, 1 + (k % 4 == 1), 1), 'W1' if k % 4 == 3 else cs[k // 4 % 3])
        a.put(a.box(x - 1, n - 1, 3, 1) | a.box(x, n, 1, 1), cs[0])
    b = Art(28, 21); b.a = a.a[::-1].copy(); s = sway(b, 20.5, 4); s.a = s.a[::-1].copy(); return s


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
    'One great leaf over a few smaller ones, in a rough round clay pot, after a photo of it.'
    W, H = 70, 80; a = Art(W, H); foot = (34, 62)
    for x, p in ((-4, (29, 12)), (3, (49, 20)), (1, (41, 26)), (-2, (25, 41)), (0, (19, 54)), (2, (51, 44)), (3, (49, 55))):
        c = a.curve((foot[0] + x, foot[1]), (foot[0] + x * 1.2, p[1] + 14), p, t=2 if p[1] < 30 else 1); a.put(c, 'L3'); a.put(c & ~np.roll(c, 1, 1), 'L4')
    a.outline()
    for x, y, s, t, cuts, b in ((48, 55, 8, -78, False, -.1), (50, 44, 9, -66, False, -.16), (20, 54, 8, 74, False, 0), (25, 41, 13, 34, False, .14), (41, 26, 16, -8, False, -.2), (49, 18, 21, -44, True, -.12), (28, 11, 31, 12, True, .12)):
        l = Art(W, H); leaf(l, x, y, s, t, cuts, b); l.outline(); a.paste(l, 0, 0)
    p = Art(W, H); m = p.poly((24, 60), (44, 60), (45, 66), (44, 72), (41, 77), (27, 77), (24, 72), (23, 66)); v = 1.02 - (p.x - 23) / 24 - (p.y - 60) / 60
    p.band(m, ['W1', 'C0', 'C0', 'C1', 'C2', 'C2'], v, .5); rng = np.random.default_rng(6)
    for x, y in zip(rng.integers(24, 44, 26), rng.integers(62, 77, 26)): p.put(p.box(x, y, int(rng.integers(1, 4)), 1) & m, 'S3' if rng.random() < .6 else 'C0')
    p.put(p.box(25, 60, 18, 2), 'W0'); p.put(p.box(24, 60, 20, 1), 'C2'); p.outline(); a.paste(p, 0, 0)
    a.a[:, :5] = OFF; a.shade(34, 77.5, 13, 1.8); return sway(a, 60, 4)


@picture('strelitzia')
def strelitzia():
    W, H = 50, 88; a = Art(W, H); foot = (25, 75)
    def blade(x, y, rx, ry, t, bias=0):
        l = Art(W, H); u, v = l._turn(x, y, t); m = (np.abs(u) < rx * np.clip(1 - np.abs(v / ry) ** 2.2, 0, 1))
        l.band(m, 'L1-4', .68 + bias - .3 * (u > 0) - .1 * v / ry, .3); l.put(m & (np.abs(u) < .55), 'L4')
        l.put(m & (np.abs(u) > .55) & ((v + np.abs(u) * .8).astype(int) % 4 == 0) & (u < 0), 'L2')
        l.outline(); a.paste(l, 0, 0)
    for p in ((24, 28), (35, 33), (13, 42), (36, 54), (14, 59)): a.put(a.curve(foot, (25, 58), p), 'L2'); a.put(a.curve((26, 75), (26, 58), (p[0] + 1, p[1])), 'L1')
    a.outline()
    for q in ((37, 51, 4.2, 11, 38, -.14), (13, 56, 4.2, 11, -38, -.12), (37, 27, 4.8, 15, 26, -.06), (12, 34, 5, 15, -22, -.04), (24, 17, 6.6, 17, 4, .06)): blade(*q)
    p = Art(W, H); pot(p, 25, 73, 15, 12, ['R0', 'R1', 'R2', 'R3']); p.put(p.box(18, 73, 14, 1), 'W0'); p.outline(); a.paste(p, 0, 0)
    a.shade(25, 85.5, 10, 1.8); return sway(a, 74, 4)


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


picture('rug')(lambda: rug(202, 44)); picture('rug-small')(lambda: rug(94, 30))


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


ROD = [(45, 50), (58, 42), (72, 55), (65, 72), (45, 78), (25, 66), (18, 44), (30, 21), (60, 12), (100, 24), (135, 55), (165, 92), (195, 130), (225, 158), (260, 172), (290, 165), (312, 140), (312, 110), (295, 86), (267, 78), (244, 92), (240, 115), (256, 131), (278, 124)]


def rod_line():
    'The rod as points, one cell apart: a scroll, a long slope down to the right, and a second scroll.'
    p = [np.array(((x - 18) * .292 + 2, (y - 12) * .23 + 2)) for x, y in ROD]; p = [p[0]] + p + [p[-1]]; out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for s in np.arange(0, 1, .06): out.append(tuple(.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s ** 2 + (3 * b - a - 3 * c + d) * s ** 3)))
    return out


@picture('rod')
def rod():
    'A brass rod over the doorway, wrought into one long curve.'
    a = Art(92, 43); line = [(x - .5, y - .5) for x, y in rod_line()]
    for p in ([(42, 17), (47, 12), (49, 16)], [(40, 15), (43, 10), (39, 8)], [(63, 35), (66, 29), (62, 27)]): a.put(a.curve(*p, t=2), 'G2'); a.put(a.curve(*p), 'G4')
    m = a.path(line, 3); a.put(m, 'G2'); a.a[m & ~np.roll(m, 1, 0)] = AT['G4']; a.a[m & ~np.roll(m, -1, 0)] = AT['G1']
    for x, y in ((44, 18), (65, 36), (83, 18)): a.draw('.ggg.\nghhdg\ngggdd\n.ddd.', x - 2, y - 1, g='G3', h='A4', d='G1')
    for x, y in (line[0], line[-1]): a.draw('.g.\nghg\n.d.', round(x), round(y), g='G3', h='A4', d='G1')
    a.outline(); return a


@picture('curtain')
def curtain():
    'Lace that hangs from the slope of the rod. Six frames: held back by its beads, then falling over the steps, then closed.'
    W, H = 56, 98; frames = []
    slope = rod_line(); first = min(range(len(slope)), key=lambda i: slope[i][1]); slope = [(x - 18, y - 5) for x, y in slope[first:first + 105] if x < 76]
    top = np.interp(np.arange(W) + .5, [p[0] for p in slope], [p[1] for p in slope])[None, :] + 4.5
    for k in (0, .14, .4, .72, 1.06, 1):
        l = Art(W, H); t = np.clip((l.y - 4) / 57, 0, 1); low = np.clip((l.y - 61) / 36, 0, 1)
        tied = np.where(l.y < 61, 3 + 38 * t ** 1.5, 41 - 6 * low ** .8); left = np.maximum(3, tied + (3 - tied) * np.clip(k * (1.15 - .25 * np.abs(l.y / H - .5)), 0, 1.02))
        m = (l.x > left) & (l.x < W - 2) & (l.y > top + .8 * np.sin(l.x * .9)) & (l.y < H - 1 - (2 if k == 0 else 0))
        fold = np.sin((l.x - left) / np.maximum(W - 2 - left, 1) * (15 + 5 * k) + .6 + .5 * k * np.sin(l.y / 15))
        l.band(m, 'C0-3', .64 + .32 * fold - .1 * low, .45); eyelet = m & (l.x.astype(int) % 4 == 0) & (l.y.astype(int) % 5 == 1); l.put(eyelet & (fold > -.2), 'C1'); l.put(eyelet & (fold <= -.2), 'C0')
        l.put(m & (l.y > top + 3) & (l.y < top + 4) & (l.x.astype(int) % 3 > 0), 'C1')
        for y in (H - 9, H - 6): l.put(m & (l.y > y) & (l.y < y + 1) & (l.x.astype(int) % 3 > 0), 'C1')
        l.put(l.edge(m) & (l.x < left + 1.5) & (l.y.astype(int) % 2 == 0), 'C3')
        for x in range(4, W - 3, 7): y = int(top[0, x]); l.put(l.box(x, y - 3, 1, 4), 'C3')  # loops over the rod
        for y in range(int(top[0, 4]) + 4, H - 6, 9):  # tassels down the open side
            x = int(left[y, 0]); l.put(l.box(x - 1, y, 2, 1), 'C2'); l.put(l.box(x - 2, y + 1, 2, 3), 'C3')
        l.outline(); frames.append(l)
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


picture('wall')(lambda: wall(118, 34)); picture('wall-small')(lambda: wall(92, 26))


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


picture('floor')(floor); picture('floor-small')(lambda: floor(-20))
FADE = [(54, 74), (66, 84), (76, 94), (86, 106), (98, 130)]


# ---------- light: grey pictures that fall off softly, each step dithered into the next; den.css gives them their colour ----------
def light(v, steps=20):
    h, w = v.shape; b = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    return Image.fromarray((np.clip(np.floor(np.clip(v, 0, 1) * steps + b), 0, steps) / steps * 255).astype(np.uint8), 'L').convert('RGB')


def glow(w, h, hard=2.2):
    y, x = np.mgrid[0:h, 0:w] + .5; r = np.clip(np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)), 0, 1)
    return light((1 - r ** 1.5) ** hard)


def cone():
    'What the ceiling lamp does: a halo round the shade, a soft cone below it and a pool of light on the floor. The shade ends at (240, 66).'
    y, x = np.mgrid[0:250, 0:480] + .5; x = np.abs(x - 240); halo = np.exp(-(x / 62) ** 2 - ((y - 56) / 44) ** 2)
    down = np.clip((y - 60) / 8, 0, 1); beam = down * np.exp(-(x / (30 + (y - 60).clip(0) * .85)) ** 4) * (1 - .3 * (y - 60).clip(0) / 190)
    pool = np.exp(-(x / 150) ** 2 - ((y - 160) / 44) ** 2); room = np.exp(-(x / 210) ** 2 - ((y - 100) / 105) ** 2)
    return light((.52 * room + .3 * halo + .28 * beam + .32 * pool) * np.clip((228 - y) / 62, 0, 1), 24)


picture('glow-room')(cone); picture('glow-lamp')(lambda: glow(150, 150)); picture('glow-small')(lambda: glow(64, 64, 1.8))


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True); used = set()
    for name in sys.argv[1:] or MADE:
        made = MADE[name](); im = made if isinstance(made, Image.Image) else made.image()
        im.save(OUT / f'{name}.webp', lossless=True, quality=100, method=6, exact=False)
        used |= {c for _, c in im.convert('RGBA').getcolors(1 << 16)}
    print(len(sys.argv[1:] or MADE), 'pictures,', len(used), 'colours,', sum(f.stat().st_size for f in OUT.glob('*.webp')), 'bytes in the folder')
