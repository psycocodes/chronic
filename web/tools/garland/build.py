"""The paper chain, the stars on a string and the satin bow that hang on a room's cork board, as real geometry in real light.

  python3 web/tools/garland/build.py [name ...]     needs numpy, pillow and g++; writes public/assets/room/garland-<name>.webp

One unit is the width of a paper strip. lib/group-picture.js knows how many units each picture is wide, so keep SIZES there in step.
"""
import math
import subprocess
import sys
import tempfile
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'public/assets/room'
BOARD = -.8
MATS = dict(  # colour (linear), gloss, sharpness, share that mirrors, share that shines through
    pink=((.90, .34, .47), .10, 16, 0, .1), red=((.66, .02, .045), .10, 18, 0, .05), wine=((.30, .008, .022), .10, 18, 0, .03),
    star=((.98, .74, .10), .05, 26, .34, .04), foil=((.92, .60, .10), .05, 60, .72, 0), thread=((.55, .47, .36), 0, 1, 0, 0),
    satin=((.31, .55, .84), .05, 12, .5, .04))
NAMES = list(MATS)


class Scene:
    def __init__(self): self.t = []

    def grid(self, p, mat):
        'A sheet through a grid of points, smooth to the light.'
        du, dv = np.gradient(p, axis=0), np.gradient(p, axis=1); n = np.cross(du, dv); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
        a, b, c, d = [(p[i, j], n[i, j]) for i, j in ((slice(None, -1), slice(None, -1)), (slice(1, None), slice(None, -1)), (slice(1, None), slice(1, None)), (slice(None, -1), slice(1, None)))]
        for q in ((a, b, c), (a, c, d)): self.add([x[0].reshape(-1, 3) for x in q], [x[1].reshape(-1, 3) for x in q], mat)

    def flat(self, tris, mat):
        t = np.asarray(tris, float); n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True); self.add([t[:, i] for i in range(3)], [n] * 3, mat)

    def add(self, p, n, mat):
        row = np.zeros(len(p[0]), [('v', '<f4', 18), ('m', '<i4')]); row['v'] = np.hstack([*p, *n]); row['m'] = NAMES.index(mat); self.t.append(row)

    def picture(self, name, box, scale, samples=300):
        x0, y1, x1, y0 = box; w, h = round((x1 - x0) * scale), round((y1 - y0) * scale); t = np.concatenate(self.t)
        with tempfile.TemporaryDirectory() as tmp:
            exe, scene, raw = (f'{tmp}/{n}' for n in ('trace', 'scene', 'raw')); subprocess.run(['g++', '-O3', '-march=native', '-ffast-math', '-pthread', str(HERE / 'trace.cpp'), '-o', exe], check=True)
            with open(scene, 'wb') as f:
                f.write(np.array([len(MATS), len(t)], '<i4').tobytes() + np.array([x0, y1, x1 - x0, BOARD], '<f4').tobytes())
                f.write(np.array([[*c, *rest] for c, *rest in MATS.values()], '<f4').tobytes() + t.tobytes())
            subprocess.run([exe, scene, raw, str(w), str(h), str(samples)], check=True); a = np.fromfile(raw, '<f4').reshape(h, w, 4)
        rgb = np.clip(a[..., :3], 0, None) * 1.4; rgb = np.where(rgb > .75, .75 + .25 * (1 - np.exp(-(rgb - .75) / .25)), rgb)  # highlights roll off instead of clipping
        rgb = np.where(rgb < .0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-9) ** (1 / 2.4) - .055); alpha = a[..., 3]
        edge = np.minimum.outer(np.minimum(np.arange(h), h - 1 - np.arange(h)), np.minimum(np.arange(w), w - 1 - np.arange(w))) / (.45 * scale); dark = rgb.max(2) < .02  # the shadow is gone before the picture ends
        alpha = np.where(dark, np.clip((alpha - .1) / .9, 0, .8) * np.clip(edge, 0, 1), alpha)
        im = Image.fromarray((np.dstack([rgb, alpha]).clip(0, 1) * 255 + .5).astype(np.uint8), 'RGBA'); im.save(OUT / f'garland-{name}.webp', quality=82, alpha_quality=70, method=6)
        print(name, im.size, f'{x1 - x0:.2f} by {y1 - y0:.2f} units', (OUT / f'garland-{name}.webp').stat().st_size, 'bytes')


def along(line, step, start=0.):
    'Points and directions at even distances on a line.'
    p = line(np.linspace(0, 1, 4000)); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; step = d[-1] / round(d[-1] / step); at = np.arange(start, d[-1] - step * .3, step)
    q = np.stack([np.interp(at, d, p[:, i]) for i in range(3)], 1); e = np.stack([np.interp(at + .05, d, p[:, i]) - np.interp(at - .05, d, p[:, i]) for i in range(3)], 1)
    return q, e / np.linalg.norm(e, axis=1, keepdims=True)


STEP = 1.36


def chain(s, line, colors, seed):
    'Strips of glossy paper glued into rings, each through the last.'
    rng = np.random.default_rng(seed); q, e = along(line, STEP, STEP / 2)
    for i, (c, t) in enumerate(zip(q, e)):
        z = np.array([0, 0, 1.]); side = np.cross(z, t); turn = math.radians((52 if i % 2 else -38) + rng.normal(0, 9)); u = side * math.cos(turn) + z * math.sin(turn); v = np.cross(t, u)
        a, b, k = .88 * rng.normal(1, .02), .72 * rng.normal(1, .03), 2 / 2.5; start = rng.uniform(-.9, .9) + (0 if rng.random() < .5 else math.pi)
        th = start + np.linspace(0, math.tau + .62, 84); lap = .018 * np.clip((th - th[0]) / math.tau * 2 - 1, -1, 1)  # the end is glued over the beginning
        x = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** k * (a + lap); y = np.sign(np.sin(th)) * np.abs(np.sin(th)) ** k * (b + lap)
        w = np.linspace(-.5, .5, 7); lean, cone = rng.normal(0, .05), rng.normal(0, .06)  # paper never stands quite straight
        W, X = np.meshgrid(w, x); _, Y = np.meshgrid(w, y); X = X + W * lean + .02 * np.sin(3 * th + i)[:, None] * W; Y = Y * (1 + W * cone)
        s.grid(c + X[..., None] * t + Y[..., None] * u + W[..., None] * v * rng.normal(1, .015), colors[i % len(colors)])


def star(s, c, r, turn, tilt, mat, seed):
    'Cut out of thin card by hand, with a faint fold to every point.'
    rng = np.random.default_rng(seed); k = np.arange(10); ang = math.pi / 2 + k * math.pi / 5 + rng.normal(0, .025, 10); rad = np.where(k % 2, .47, 1) * r * rng.normal(1, .03, 10)
    rim = np.stack([np.cos(ang) * rad, np.sin(ang) * rad, np.where(k % 2, .015, -.03) * r], 1); mid = np.array([0, 0, .1 * r])
    bend = rng.normal(0, .1); rim[:, 2] += bend * rim[:, 0] ** 2 / r
    cx, sx, cy, sy, cz, sz = [f(x) for x in (tilt[0], tilt[1], turn) for f in (math.cos, math.sin)]
    R = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    rim, mid = rim @ R.T + c, mid @ R.T + c; s.flat([[mid, rim[i], rim[(i + 1) % 10]] for i in range(10)], mat)


def thread(s, p, r=.024):
    e = np.gradient(p, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); a = np.cross(e, [0, 0, 1.]); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(e, a); th = np.linspace(0, math.tau, 7)
    s.grid(p[:, None] + r * (np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None]), 'thread')


def stars(s, line, step, start, r, seed, tilt=.3):
    rng = np.random.default_rng(seed); q, e = along(line, step, start); thread(s, line(np.linspace(0, 1, 300)))
    for i, (c, t) in enumerate(zip(q, e)):
        star(s, c + [0, 0, .05], r * rng.normal(1, .05), rng.normal(0, .22), (rng.normal(0, tilt), rng.normal(.0, tilt)), 'foil' if i % 4 == 2 else 'star', seed * 100 + i)


def sag(x0, x1, y, deep, z=0., wave=0.):
    return lambda t: np.stack([x0 + (x1 - x0) * t, y - 4 * deep * t * (1 - t) + wave * np.sin(t * 17), np.full_like(t, z)], 1)


def drop(x, y, long, z=0., wave=.05): return lambda t: np.stack([x + wave * np.sin(t * 5 + 1), y - long * t, np.full_like(t, z)], 1)


TOP = ('red', 'pink', 'wine', 'pink')


def swag(name, wide, count, scale):
    s = Scene(); chain(s, sag(.45, wide - .55, -1.0, 1.25), TOP, 3)
    first = (wide - 1.6) / count; stars(s, sag(.9, wide - .9, -1.0, 2.75, .95), first * 1.0, first * .5, .72, 5); s.picture(name, (0, 0, wide, -5.3), scale)


def side(name, links, seed, colors):
    long = links * STEP; s = Scene(); chain(s, drop(1.05, -.4, long), colors, seed)
    stars(s, drop(1.0, -.3, long - .7, .98, .12), 2.05, 1.5, .62, seed + 1, .26); s.picture(name, (-.15, 0, 2.45, -(long + 1.2)), 64)


def ribbon(s, mid, across, wide, mat='satin', n=11):
    'A band along a line. `across` is the direction of its width and `wide` how wide it is, at every point.'
    w = np.linspace(-.5, .5, n); s.grid(mid[:, None] + (across * wide[:, None])[:, None] * w[None, :, None], mat)


def bow():
    s = Scene(); t = np.linspace(0, 1, 90); z = np.array([0, 0, 1.])
    for d, long, seed in ((-1, 6.3, 0), (1, 9.2, 1)):  # the tails: they fall, and turn a little on the way
        x = d * (.18 + .62 * t ** .6) + .16 * np.sin(t * (7 + seed) + seed * 2) * t; y = -long * t; zz = .15 + .3 * np.sin(t * 9 + seed * 2.1) * np.minimum(1, t * 3)
        mid = np.stack([x, y, zz], 1); turn = .55 * np.sin(t * 8.5 + 1 + seed * 1.7) + .25 * d; across = np.stack([np.cos(turn), .12 * d * np.ones_like(t), np.sin(turn)], 1); wide = .3 + .52 * np.minimum(1, t * 5) ** .7
        w = np.linspace(-.5, .5, 13); p = mid[:, None] + (across * wide[:, None])[:, None] * w[None, :, None]; p[..., 2] += .09 * np.sin(w * 9 + 3 * t[:, None]) * np.exp(-t * 6)[:, None]
        p[..., 1] += np.where(t[:, None] > .9, (t[:, None] - .9) * 10 * (.55 * np.abs(w) * 2 - .1) * -1 * wide[:, None], 0); s.grid(p, 'satin')  # cut to two points
    for d in (-1, 1):  # the loops: out from the knot in front, back behind it, gathered in the middle
        a = np.linspace(0, math.tau, 120); r = np.sin(a / 2); x = d * (.16 + 2.15 * r ** 1.05); y = .1 + (.62 * np.sin(a) * r ** .6) + .5 * r - .62 * r ** 2.4; zz = .55 * -np.sin(a) * .55 + .42
        mid = np.stack([x, y, zz], 1); wide = .36 + .95 * r ** .9; w = np.linspace(-.5, .5, 15); lean = np.array([.18 * d, .42, .9]); lean /= np.linalg.norm(lean)
        p = mid[:, None] + (lean * wide[:, None])[:, None] * w[None, :, None]; p[..., 1] += .07 * np.sin(w * 11 + d) * (1 - r ** .8)[:, None]; p[..., 0] += .05 * np.sin(w * 7) * (r ** 4)[:, None]; s.grid(p, 'satin')
    a = np.linspace(0, math.tau, 40); w = np.linspace(-.5, .5, 13); p = np.zeros((40, 13, 3)); p[..., 0] = w * (.52 + .06 * np.cos(a))[:, None] + .03 * np.sin(a * 2)[:, None]; bulge = 1 - .5 * (2 * w) ** 4 + .05 * np.sin(w * 16)
    p[..., 1] = .1 + .36 * np.sin(a)[:, None] * bulge; p[..., 2] = .5 + .42 * np.cos(a)[:, None] * bulge; s.grid(p, 'satin')  # the knot
    s.picture('bow', (-2.6, 1.35, 2.6, -9.9), 56)


MADE = {'long': lambda: swag('long', 34, 13, 64), 'short': lambda: swag('short', 22, 9, 58), 'left': lambda: side('left', 7, 21, ('pink', 'red', 'pink')), 'right': lambda: side('right', 11, 31, ('red', 'pink', 'wine')), 'bow': bow}
if __name__ == '__main__':
    for name in sys.argv[1:] or MADE: MADE[name]()
