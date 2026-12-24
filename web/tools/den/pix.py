"""A small pixel-art kit: one shared palette, shapes without soft edges, shading in clean steps, coloured outlines."""
import math
import numpy as np
from PIL import Image

RAMPS = dict(  # dark to light; the shadows lean to blue or red, the lights to yellow
    W=['#2c1712', '#4a281c', '#6f3d25', '#955832', '#bb7c43', '#dca45f'],  # wood, fur
    B=['#191d3d', '#28325f', '#384884', '#4d63a3', '#6c88c2', '#9ab4dc'],  # the sofa
    S=['#2b3b35', '#42564a', '#5a705c', '#748b70', '#90a484'],             # the wall
    G=['#4b3414', '#7b5a22', '#ac8434', '#d6b152', '#f3dd8c'],             # brass
    C=['#85705c', '#b59f82', '#dac9a6', '#f7edd2', '#fffdf6'],             # cream, white
    A=['#9a4514', '#d9741d', '#f7a233', '#ffce5c', '#fff0a8'],             # lamp light
    H=['#84943a', '#b6c858', '#d4e57a', '#f0f7b8'],                        # the cat lamp: a soft lime
    R=['#541a1a', '#8a2a22', '#c04030', '#e86a3c'],
    L=['#18342a', '#27553a', '#418047', '#6ea850', '#a8cf66'],             # leaves
    E=['#323852', '#4e5876', '#74809e', '#9ea9bf', '#cbd3dc'],             # grey, silver
    Q=['#10265a', '#17499c', '#2479cc', '#45b4e6', '#a5ebf3'],             # water
    V=['#46316b', '#7454a4', '#a98bd0'],
    U=['#2f1430', '#4a2040', '#683052', '#834566', '#a0647e'],             # the wallpaper: a warm purple
    P=['#5c1741', '#9a2a66', '#cf4f8c', '#ee8db6', '#fbc9da', '#fff0ec'],  # lilies, the shell lamp, pink fur
    D=['#5c2438', '#8f3f55', '#ba5f74', '#d98a99', '#efb7bc'],             # the knitted throw
    T=['#142032', '#25405a', '#40687c', '#719ba4', '#bcd5ca'],             # glazed clay
    Y=['#a6cbea', '#cfe6f8'],                                              # a drawn sky
    N=['#14131b', '#2b2934'],
    K=['#ee86a0'], I=['#1d120e'], X=['#1d120e'])
NAMES = [f'{r}{i}' for r, cs in RAMPS.items() for i in range(len(cs))]
AT = {n: i for i, n in enumerate(NAMES)}
RGBA = np.array([[int(RAMPS[n[0]][int(n[1])][k:k + 2], 16) for k in (1, 3, 5)] + [255] for n in NAMES] + [[0, 0, 0, 0]], np.uint8)
RGBA[AT['X0'], 3] = 150  # the one see-through colour: hard-edged shadows on the floor
OFF = len(NAMES)
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16


class Art:
    def __init__(self, w, h):
        self.w, self.h, self.a = w, h, np.full((h, w), OFF, np.int16)
        self.y, self.x = np.mgrid[0:h, 0:w] + .5
        self.bayer = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]

    # shapes
    def box(self, x, y, w, h): return (self.x > x) & (self.x < x + w) & (self.y > y) & (self.y < y + h)

    def oval(self, cx, cy, rx, ry, turn=0):
        u, v = self._turn(cx, cy, turn)
        return (u / rx) ** 2 + (v / ry) ** 2 <= 1

    def _turn(self, cx, cy, turn):
        t, dx, dy = math.radians(turn), self.x - cx, self.y - cy
        return dx * math.cos(t) + dy * math.sin(t), dy * math.cos(t) - dx * math.sin(t)

    def curl(self, cx, cy, r, turns, start=0, way=1, t=1):
        'A spiral that winds in towards its middle.'
        n = int(60 * turns); return self.path([(cx + r * (1 - .86 * k / n) * math.cos(math.radians(start) + way * k / n * turns * 2 * math.pi) - .5, cy + r * (1 - .86 * k / n) * math.sin(math.radians(start) + way * k / n * turns * 2 * math.pi) - .5) for k in range(n + 1)], t)

    def round(self, x, y, w, h, r):
        r = (r,) * 4 if isinstance(r, (int, float)) else r  # top left, top right, bottom right, bottom left
        m = self.box(x, y, w, h)
        for (cx, cy, sx, sy), q in zip([(x, y, 1, 1), (x + w, y, -1, 1), (x + w, y + h, -1, -1), (x, y + h, 1, -1)], r):
            ox, oy = cx + sx * q, cy + sy * q
            m &= ~(((self.x - ox) * sx < 0) & ((self.y - oy) * sy < 0) & ((self.x - ox) ** 2 + (self.y - oy) ** 2 > q * q))
        return m

    def poly(self, *pts):
        m = np.zeros_like(self.a, bool)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            if y0 != y1:
                m ^= ((self.y > min(y0, y1)) & (self.y <= max(y0, y1))) & (self.x > x0 + (self.y - y0) * (x1 - x0) / (y1 - y0))
        return m

    def path(self, pts, t=1):
        """A line through cells, one cell wide without doubled corners, or `t` cells thick."""
        m = np.zeros_like(self.a, bool)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(1, round(max(abs(x1 - x0), abs(y1 - y0))))
            for i in range(n + 1):
                x, y = math.floor(x0 + (x1 - x0) * i / n + .5), math.floor(y0 + (y1 - y0) * i / n + .5)
                m[max(0, y):max(0, y + t), max(0, x):max(0, x + t)] = True
        return m

    def curve(self, *p, t=1):
        """A bezier through its control points."""
        p, out = [np.array(q, float) for q in p], []
        for s in np.linspace(0, 1, 40):
            q = p
            while len(q) > 1: q = [a + (b - a) * s for a, b in zip(q, q[1:])]
            out.append(tuple(q[0]))
        return self.path(out, t)

    # colour
    def put(self, m, c): self.a[m] = AT[c] if c else OFF; return m

    def band(self, m, ramp, v, dither=0):
        """Fills with a ramp ('B1-4' or a list of names) by v from 0 (dark) to 1 (light)."""
        names = [f'{ramp[0]}{i}' for i in range(int(ramp[1]), int(ramp[3]) + 1)] if isinstance(ramp, str) else ramp
        k = np.clip(np.floor(np.broadcast_to(v, self.a.shape) * len(names) + (self.bayer - .5) * dither), 0, len(names) - 1).astype(int)
        self.a[m] = np.array([AT[n] for n in names])[k][m]
        return m

    def ball(self, cx, cy, rx, ry, ramp, turn=0, light=(-.45, -.75), dither=0, only=None, bias=0):
        m = self.oval(cx, cy, rx, ry, turn)
        if only is not None: m = m & only
        nx, ny = (self.x - cx) / max(rx, 1), (self.y - cy) / max(ry, 1)
        nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
        return self.band(m, ramp, .5 + bias + .5 * (nx * light[0] + ny * light[1]) + .28 * (nz - .5), dither)

    def draw(self, rows, x, y, /, **key):
        for j, row in enumerate(rows.strip('\n').split('\n')):
            for i, ch in enumerate(row):
                if ch in key and 0 <= y + j < self.h and 0 <= x + i < self.w: self.a[y + j, x + i] = AT[key[ch]]

    def on(self): return self.a != OFF

    def edge(self, m):
        """The inner rim of a shape."""
        p = np.pad(m, 1)
        return m & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])

    def outline(self, m=None):
        """One dark cell around the shape, tinted by the material beside it."""
        tint = {'W': 'W0', 'B': 'B0', 'S': 'S0', 'G': 'G0', 'C': 'W1', 'A': 'W1', 'H': 'W1', 'R': 'R0', 'L': 'L0', 'E': 'E0', 'Q': 'Q0', 'V': 'V0', 'N': 'N0', 'K': 'R0', 'I': 'I0', 'X': 'I0', 'U': 'U0', 'P': 'P0', 'D': 'D0', 'T': 'T0', 'Y': 'B1'}
        src, out = self.a.copy(), self.a.copy()
        solid = (src != OFF) & (src != AT['X0'])
        if m is not None: solid &= m
        for dy, dx in ((1, 0), (0, 1), (0, -1), (-1, 0)):
            for y, x in zip(*np.nonzero(solid)):
                j, i = y + dy, x + dx
                if 0 <= j < self.h and 0 <= i < self.w and not solid[j, i] and src[j, i] in (OFF, AT['X0']): out[j, i] = AT[tint[NAMES[src[y, x]][0]]]
        self.a = out

    def shade(self, cx, cy, rx, ry):
        """A shadow on the floor under what is already drawn: solid in the middle, every other cell at the rim."""
        m = self.oval(cx, cy, rx, ry) & ~self.on()
        inner = self.oval(cx, cy, rx - 3, max(.6, ry - 1.2))
        self.put(m & (inner | ((self.x + self.y).astype(int) % 2 == 0)), 'X0')

    def paste(self, other, x, y):
        for j, i in zip(*np.nonzero(other.on())):
            if 0 <= y + j < self.h and 0 <= x + i < self.w: self.a[y + j, x + i] = other.a[j, i]

    def flip(self): self.a = self.a[:, ::-1].copy(); return self

    def image(self): return Image.fromarray(RGBA[self.a], 'RGBA')


def photo(img, w, h, ramps, contrast=1.0, light=0):
    """A picture made of cells: every cell takes the nearest colour of the given ramps."""
    a = Art(w, h); names = [f'{r[0]}{i}' for r in ramps for i in range(int(r[1]), int(r[3]) + 1)]
    small = np.asarray(img.convert('RGB').resize((w, h), Image.BOX), float); small = (small - small.mean()) * contrast + small.mean() + light
    pal = np.array([RGBA[AT[n], :3] for n in names], float)
    near = ((small[:, :, None] - pal) ** 2 * [.3, .59, .11]).sum(3).argmin(2)
    a.a[:] = np.array([AT[n] for n in names])[near]; return a


def lean(art, degrees, squash=1.0, room=8, middle=False):
    """Tips a finished picture over without soft edges: it is enlarged eight times by the Scale2x rule, turned, and read back cell by cell.
    It turns round its foot, or round its `middle`."""
    big = np.where(art.a == AT['X0'], OFF, art.a)
    for _ in range(3):
        p = np.pad(big, 1, mode='edge'); u, d, l, r = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
        out = np.repeat(np.repeat(big, 2, 0), 2, 1)
        out[0::2, 0::2] = np.where((l == u) & (l != d) & (u != r), u, big); out[0::2, 1::2] = np.where((u == r) & (u != l) & (r != d), r, big)
        out[1::2, 0::2] = np.where((d == l) & (d != r) & (l != u), l, big); out[1::2, 1::2] = np.where((r == d) & (r != u) & (d != l), d, big)
        big = out
    b = Art(art.w + 2 * room, art.h + room * (1 + middle)); t = math.radians(degrees); below = art.h / 2 if middle else 2; foot = (b.w / 2, b.h - below - room * middle)
    dx, dy = (b.x - foot[0]), b.y - foot[1]
    x = (dx * math.cos(t) + dy * math.sin(t)) / squash + art.w / 2; y = dy * math.cos(t) - dx * math.sin(t) + art.h - below
    i, j = np.floor(x * 8).astype(int), np.floor(y * 8).astype(int); ok = (i >= 0) & (j >= 0) & (i < art.w * 8) & (j < art.h * 8)
    b.a[ok] = big[j[ok], i[ok]]; return b


def strip(frames):
    """Frames side by side, for a picture that moves in steps."""
    out = Art(sum(f.w for f in frames), frames[0].h); x = 0
    for f in frames: out.a[:, x:x + f.w] = f.a; x += f.w
    return out


def sway(art, foot, reach):
    """Five frames from left to right: every row above `foot` moves by whole cells, the top the most."""
    frames = []
    for k in (-2, -1, 0, 1, 2):
        f = Art(art.w, art.h)
        for y in range(art.h):
            d = round(k * reach / 2 * (max(0, foot - y) / foot) ** 1.6)
            row = np.full(art.w, OFF, np.int16)
            if d >= 0: row[d:] = art.a[y, :art.w - d]
            else: row[:d] = art.a[y, -d:]
            f.a[y] = row
        frames.append(f)
    return strip(frames)
