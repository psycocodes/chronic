"""Draws every picture of the room under the hill, one pixel per cell of the page (`--c`).

  python3 web/tools/den/draw.py [name ...]     needs numpy and pillow; writes public/assets/home/den/<name>.webp
"""
import math
import sys
from pathlib import Path
import numpy as np
from pix import AT, BAYER, OFF, Art, strip, sway
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'public/assets/home/den'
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


@picture('pillow-star')
def star():
    a = Art(21, 20); m = a.oval(10.5, 11, 5.2, 5.2)
    for k in range(5):  # plump arms
        t = math.radians(-90 + 72 * k); c, s = math.cos(t), math.sin(t)
        for r, w in ((4, 3.6), (5.5, 2.9), (7, 2.2)): m |= a.oval(10.5 + r * c, 11 + r * s, w, w)
    a.band(m, ['G2', 'G3', 'G4', 'A4'], .98 - (a.x + a.y * 1.5 - 12) / 40, .3)
    a.outline(); return a


@picture('pillow-check')
def check():
    a = Art(18, 18); m = a.round(1, 1, 16, 16, 2)
    m &= ~(a.box(5, 1, 8, 1) | a.box(5, 16, 8, 1) | a.box(1, 5, 1, 8) | a.box(16, 5, 1, 8))
    dark = (((a.x - 1) // 3.2).astype(int) + ((a.y - 1) // 3.2).astype(int)) % 2 == 0
    a.put(m, 'C3'); a.put(m & dark, 'N1'); low = m & (a.y > 14)
    a.put(low & ~dark, 'C2'); a.put(low & dark, 'N0'); 
    a.outline(); a.a[a.on() & ~m] = AT['N0']; return a


# ---------- the left side ----------
@picture('bench')
def bench():
    'A low one for the phone.'
    a = Art(56, 14); a.put(a.poly((4, 0), (52, 0), (55, 4), (1, 4)), 'W4'); a.put(a.box(8, 2, 16, 1) | a.box(30, 1, 12, 1), 'W3')
    a.put(a.box(1, 4, 54, 2), 'W3'); a.put(a.box(1, 4, 54, 1), 'W5'); a.put(a.box(1, 6, 54, 1), 'W0'); a.put(a.box(3, 7, 50, 3), 'W2'); a.put(a.box(3, 9, 50, 1), 'W1')
    for x in (4, 47): a.put(a.box(x, 9, 5, 4), 'W2'); a.put(a.box(x, 9, 1, 4), 'W3'); a.put(a.box(x + 4, 9, 1, 4), 'W1')
    a.outline(); a.shade(28, 12.4, 27, 1.6); return a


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


def lily(a, x, y, s=1):
    a.draw('r..r..r\n.r.r.r.\n..rar..\nrraarrr\n..rrr..\n.r...r.\nr.....r' if s else 'r...r\n.r.r.\n..a..\n.rrr.\nr...r', x, y, r='R3' if s else 'R2', a='A3')


@picture('flowers')
def flowers():
    a = Art(32, 46)
    for p in ([(16, 31), (15, 20), (8, 9)], [(16, 31), (17, 18), (20, 7)], [(15, 31), (10, 24), (6, 20)], [(17, 31), (22, 24), (26, 17)], [(16, 31), (17, 24), (14, 15)]): a.put(a.curve(*p), 'L2')
    for x, y, d in ((11, 26, -1), (20, 27, 1), (22, 21, 1)): a.put(a.oval(x + d * 2, y, 3, 1.6, 30 * d), 'L2'); a.put(a.oval(x + d * 2, y - .5, 2, .8, 30 * d), 'L3')
    def ball(x, y, r):  # hydrangeas: little lights and darks in a round head
        m = a.ball(x, y, r, r * .9, ['V0', 'V1', 'V2', 'E4'], bias=.02)
        k = ((a.x.astype(int) * 2 + a.y.astype(int) * 3) % 5 == 0) & m; a.a[k & (a.a == AT['V2'])] = AT['E4']; a.a[k & (a.a == AT['V1'])] = AT['V2']; a.a[k & (a.a == AT['V0'])] = AT['V1']
    ball(20, 7.5, 5); ball(14, 15, 5.2); ball(25, 18, 4.6); ball(7, 21, 4.6); ball(17, 25, 6)
    a.outline()
    b = Art(32, 46); lily(b, 4, 4); lily(b, 23, 8, 0); lily(b, 14, 18); lily(b, 25, 23, 0); a.paste(b, 0, 0)
    # the vase
    v = Art(32, 46); m = v.oval(16, 38, 6, 5.5) | v.box(12, 30, 8, 4) | v.box(11, 29, 10, 1) | v.box(12, 42, 8, 2)
    v.band(m, ['E0', 'E1', 'E2', 'E3'], .95 - (v.x - 10) / 13, .3); v.put(v.box(11, 29, 10, 1), 'E3'); v.put(v.box(12, 30, 8, 1), 'E0'); v.put(v.box(12, 36, 1, 3), 'E4')
    v.outline(); a.paste(v, 0, 0)
    wide = Art(38, 46); wide.paste(a, 3, 0); return sway(wide, 30, 4)


def mug(body, mark, side, ink='C3'):
    a = Art(17, 12); d, b, l = body
    a.draw('''
.wwwwwwwwwww....
.bbbbbbbbbbd....
.lbbbbbbbbbdbbb.
.lbbbbbbbbbd..bb
.lbbbbbbbbbd...b
.lbbbbbbbbbd..bb
.lbbbbbbbbbdbbd.
.lbbbbbbbbddd...
..lbbbbbbdd.....
...ddddddd......
''', 0, 1, w='W0', b=b, d=d, l=l)
    a.draw(mark, 3, 4, c=ink)
    a.outline()
    if side: a.flip()
    return a


picture('mug-moth')(lambda: mug(['E1', 'E3', 'E4'], 'c.....c\ncc.c.cc\n.ccccc.\n..ccc..\n.c...c.', True, 'E0'))
picture('mug-wave')(lambda: mug(['S0', 'S3', 'S4'], '.cc...c\nc..c.c.\nc.cc.c.\nc....c.\n.cccc..', False))


@picture('steam')
def steam():
    f = []
    for rows in ('...\n...\n...\n...\n...\n.c.\n.c.\nc..\n.c.', '...\n...\n.c.\n..c\n..c\n.c.\nc..\n.c.\n...', 'c..\n.c.\n.c.\nc..\nc..\n.c.\n...\n...\n...', '.c.\nc..\n...\n.c.\n...\n...\n...\n...\n...'):
        a = Art(5, 10); a.draw(rows, 1, 0, c='C3'); f.append(a)
    return strip(f)


# ---------- on the wall ----------
@picture('clock')
def clock():
    a = Art(25, 33); m = a.oval(12.5, 16.5, 11.5, 15.5)
    a.band(m, 'G1-3', 1 - (a.x + a.y - 10) / 48, .3)
    a.put(a.edge(m) & (a.x + a.y < 27), 'G4'); a.put(a.edge(m) & (a.x + a.y > 34), 'G0')
    n = a.oval(12.5, 16.5, 9, 13); a.put(a.edge(n) & (a.x + a.y < 28), 'G1'); a.put(a.edge(n) & (a.x + a.y >= 28), 'G4')
    f = a.oval(12.5, 16.5, 8, 12); a.band(f, 'G2-3', .3 + (a.x + a.y) / 70, .4)
    for k in range(12):
        t = math.radians(30 * k); x, y = round(12 + 6.4 * math.sin(t)), round(16 - 10.4 * math.cos(t)); a.put(a.box(x, y, 1, 1), 'C3'); a.put(a.box(x, y + 1, 1, 1), 'G0')
    a.outline(); return a


LOTUS = '''
..............c..............
.............ccc.............
.....c......ccccc......c.....
....ccc.....ccccc.....ccc....
....cccc...ccccccc...cccc....
.....cccc..ccccccc..cccc.....
.....ccccc.ccccccc.ccccc.....
......cccc.ccccccc.cccc......
.cc....cccc.ccccc.cccc....cc.
.cccc...ccc.ccccc.ccc...cccc.
..ccccc..ccc.ccc.ccc..ccccc..
...cccccc.cc.ccc.cc.cccccc...
.....cccccc.c.c.c.cccccc.....
...cc..ccccc.....ccccc..cc...
....cccccccccccccccccccccc...
.......ccccccccccccccc.......
'''


@picture('tapestry')
def tapestry():
    a = Art(47, 34); a.put(a.box(1, 1, 45, 32), 'G1'); a.put(a.box(1, 1, 45, 1), 'G4'); a.put(a.box(1, 1, 1, 32), 'G3'); a.put(a.box(2, 2, 43, 1), 'G2'); a.put(a.box(2, 32, 44, 1), 'G0'); a.put(a.box(45, 2, 1, 31), 'G0')
    a.put(a.box(3, 3, 41, 28), 'G3'); a.put(a.box(4, 4, 39, 26), 'R0'); a.put(a.box(5, 6, 38, 24), 'R1')
    lace = a.box(7, 7, 33, 20); a.put(lace, 'C1'); a.put(lace & (a.x.astype(int) % 2 == 0) & (a.y.astype(int) % 2 == 0), 'R0'); a.put(a.edge(lace), 'C2')
    for x in range(7, 40, 2): a.put(a.box(x, 6, 1, 1) | a.box(x, 27, 1, 1), 'C2')
    for y in range(7, 27, 2): a.put(a.box(6, y, 1, 1) | a.box(40, y, 1, 1), 'C2')
    a.draw(LOTUS, 9, 9, c='C3')
    a.outline(); return a


@picture('candle')
def candle():
    a = Art(42, 43); c = (21, 21); pts = []
    for k in range(16):
        r = (20 if k % 4 == 0 else 17.5) if k % 2 == 0 else 9.5; t = math.radians(22.5 * k - 90); pts.append((c[0] + r * math.cos(t), c[1] + r * math.sin(t)))
    m = a.poly(*pts)
    for k in range(16):  # folded points: one half in the light
        a.put(a.poly(c, pts[k], pts[(k + 1) % 16]) & m, ('R2' if k in (0, 11, 13, 14, 15, 12) else 'R1') if k not in (4, 5, 6, 7, 8, 9) else 'R1' if k in (5, 7, 9) else 'R0')
    glow = np.hypot(a.x - 21, (a.y - 16) * 1.1); a.band(m & (glow < 8), ['R2', 'R3', 'A1'], 1.1 - glow / 9, .7)
    a.put(a.box(11, 24, 20, 2), 'W3'); a.put(a.box(11, 24, 20, 1), 'W5'); a.put(a.box(13, 26, 16, 2), 'W2'); a.put(a.box(11, 26, 20, 1) & (a.x.astype(int) % 4 < 2), 'W3'); a.put(a.box(13, 27, 16, 1), 'W1')
    a.put(a.box(17, 21, 8, 3), 'C2'); a.put(a.box(17, 21, 3, 3), 'C3'); a.put(a.box(24, 21, 1, 3), 'C1'); a.put(a.box(20, 20, 1, 1), 'N0')
    a.outline(); return a


@picture('beads')
def beads():
    a = Art(20, 15)
    for x, n, cs in ((3, 12, ('C3', 'R2', 'E3')), (8, 14, ('E4', 'G3', 'V2')), (12, 13, ('C3', 'Q3', 'G3')), (17, 11, ('E3', 'C3', 'R3'))):
        for k in range(n): a.put(a.box(x - 1, k, 1, 1), 'W1' if k % 3 == 2 else cs[k // 3 % 3])
    b = Art(20, 15); b.a = a.a[::-1].copy(); s = sway(b, 14.5, 3); s.a = s.a[::-1].copy(); return s


@picture('flame')
def flame():
    f = []
    for rows in ('..a..\n..a..\n.aba.\n.abba\n.bcb.\n..c..', '.....\n..a..\n.ab..\n.aba.\n.bcb.\n..c..', '...a.\n..aa.\n..ba.\n.aba.\n.bcb.\n..c..', '.....\n.....\na....\naab..\n.bcb.\n..c..', '.....\n.....\n....a\n..baa\n.bcb.\n..c..', '.....\n.....\n.....\n..a..\n..b..\n..c..'):
        a = Art(5, 6); a.draw(rows, 0, 0, a='A2', b='A3', c='A4'); f.append(a)
    return strip(f)

# ---------- plushies: round shapes in one light, then their faces ----------
@picture('capybara')
def capybara():
    W, H = 74, 46; a = Art(W, H); fur = 'W2-5'
    def add(draw):
        b = Art(W, H); draw(b); b.outline(); a.paste(b, 0, 0)
    add(lambda b: b.ball(66, 38, 7, 5, 'W2-4'))                                                   # far foot
    add(lambda b: b.ball(51, 28, 20, 14, fur, dither=.35))                                        # body
    add(lambda b: (b.ball(61, 33, 10, 9.5, fur, dither=.3, bias=.04), b.ball(56, 41, 9, 3.6, fur)))  # hip and foot
    add(lambda b: b.ball(38, 39, 10, 5, fur, bias=.04))                                           # paws
    add(lambda b: b.ball(11, 39, 8, 4.4, fur, bias=-.06))
    # the head: a long loaf with a blunt, square muzzle
    b = Art(W, H); m = b.oval(29, 23, 13.5, 12.5) | b.round(3, 16, 26, 21, (8, 3, 6, 9)) | b.poly((7, 17), (24, 11), (26, 30), (7, 30))
    b.band(m, fur, 1.06 - (b.y - 11) / 34 - np.clip(b.x - 24, 0, 20) / 60 - np.clip(9 - b.x, 0, 9) / 40, .5); b.outline(); a.paste(b, 0, 0)
    a.put(a.round(3, 18, 11, 14, (6, 4, 5, 6)), 'W2'); a.put(a.round(3, 18, 10, 8, (6, 4, 3, 3)), 'W1'); a.put(a.path([(6, 18), (10, 18)]), 'W3')
    a.draw('nn..nn\n.n..n.', 5, 21, n='I0'); a.put(a.path([(8, 26), (8, 31)]), 'W0'); a.put(a.path([(8, 31), (13, 33), (20, 32)]), 'W1'); a.put(a.path([(4, 32), (8, 31)]), 'W1')
    a.draw('nnnnnn\n.nnnn.', 23, 19, n='W0'); a.put(a.path([(22, 17), (28, 16)]), 'W3'); a.put(a.path([(24, 22), (28, 22)]), 'W3')  # sleepy eye
    def ear(b): b.ball(40, 14, 3.4, 3.8, 'W2-4', bias=.1); b.put(b.oval(40, 15, 1.4, 1.8), 'W1')
    add(ear)
    for x, y in ((19, 27), (22, 29), (26, 27), (30, 29), (18, 22), (50, 20), (53, 19), (56, 21), (48, 24), (63, 28), (65, 30)): a.put(a.path([(x, y), (x + 1, y + 1)]), 'W3')
    for x, y in ((38, 42), (35, 42), (9, 41), (12, 41), (53, 43), (56, 43)): a.put(a.box(x, y, 1, 2), 'W1')
    def cap(b):
        b.put(b.round(23, 2, 15, 8, (6, 6, 1, 1)), 'Q3'); b.put(b.box(23, 2, 5, 7) & b.on(), 'Q4'); b.put(b.box(33, 3, 5, 7) & b.on(), 'Q2')
        b.put(b.poly((20, 9), (35, 9), (37, 12), (18, 12)), 'Q4'); b.put(b.box(19, 11, 18, 1) & b.on(), 'Q2'); b.put(b.path([(30, 3), (30, 8)]), 'Q2'); b.put(b.box(29, 1, 2, 1), 'Q4')
    add(cap)
    a.shade(38, 42.8, 33, 3); return a


@picture('eeyore')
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


@picture('tigger')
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
    # lace, gathered to one side
    l = Art(W, H); right = np.where(l.y < 60, 27 - 14 * np.clip((l.y - 9) / 51, 0, 1) ** 1.6, 13 + 4 * np.clip((l.y - 60) / 40, 0, 1))
    m = (l.x > 8) & (l.x < right) & (l.y > 11) & (l.y < 104); fold = np.sin((l.x - 8) / np.maximum(right - 8, 1) * 9.5 + .4)
    l.band(m, 'C0-3', .62 + .36 * fold, .4); l.put(m & (l.x.astype(int) % 3 == 0) & (l.y.astype(int) % 4 == 1) & (fold > .1), 'C1')
    l.put(l.edge(m) & (l.x > right - 1.5) & (l.y.astype(int) % 2 == 0), 'C3')
    l.outline(); l.put(l.box(7, 58, 7, 2), 'G3'); l.put(l.box(7, 60, 7, 1), 'G1'); a.paste(l, 0, 0)
    a.put(a.box(6, 10, 54, 1), 'G3'); a.put(a.box(6, 11, 54, 1), 'G1'); a.draw('.g.\nggg\n.g.', 5, 9, g='G4'); a.draw('.g.\nggg\n.g.', 58, 9, g='G4')
    return a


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
    W = 96; a = Art(W, h); top = h - dado
    a.put(a.box(0, 0, W, top), 'S2')
    a.put(a.box(0, 0, W, top) & (a.x.astype(int) % 24 < 12), 'S3')
    for x in range(0, W, 12):  # a sprig in every stripe, every other one half a step lower
        dark = (x // 12) % 2; c, d = ('S3', 'S1') if dark else ('S4', 'S2')
        for y in range(4 + (10 if dark else 0), top + 12, 20): a.draw('...c...\n..ccc..\n...c...\nc..d..c\ncc.d.cc\n.ccdcc.\n...d...\n...d...', x + 2, y, c=c, d=d)
    a.a[top:] = OFF
    for x in range(0, W, 24): a.put(a.box(x, 0, 1, top) , 'S2'); a.put(a.box(x + 12, 0, 1, top), 'S1')
    shade = a.box(0, 0, W, top) & ((26 - a.y) / 26 > a.bayer * .98); low = {f'S{k}': f'S{max(0, k - 1)}' for k in range(5)}
    for _ in range(2):
        old = a.a.copy()
        for k, v in low.items(): a.a[shade & (old == AT[k])] = AT[v]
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
