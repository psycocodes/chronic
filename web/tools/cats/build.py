"""Sews low-poly 3D cats out of pictures.

A cat is a set of parts. `puff` blows up an outline cut from the photo, `loft` runs a tube through rings, and props are plain coloured shapes.
Every point keeps the spot in the photo it came from, so the photo is the skin; the back of the head gets fur instead of a second face.
Units: a photo is 100 high, x and y in models.py are percent of its width and height, z comes towards the viewer.

  uv run --with numpy --with scipy --with opencv-python-headless --with pillow python -I tools/cats/build.py <photos> [cat ...]

<photos> holds <key>.png and its cut-out m/<key>.png, one of each per cat (cut.py makes them from the sheet). Writes public/assets/room/cats/<key>.json and <key>.webp.
"""
import json, math, runpy, sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy.spatial import Delaunay

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public/assets/room/cats'
SKIN = 640


def rot(rx=0, ry=0, rz=0):
    x, y, z = (math.radians(a) for a in (rx, ry, rz))
    X = np.array([[1, 0, 0], [0, math.cos(x), -math.sin(x)], [0, math.sin(x), math.cos(x)]])
    Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    Z = np.array([[math.cos(z), -math.sin(z), 0], [math.sin(z), math.cos(z), 0], [0, 0, 1]])
    return Y @ X @ Z


class Cat:
    def __init__(self, photos, n):
        file = next(f for f in photos.glob(f'{n}.*'))
        self.img = np.array(Image.open(file).convert('RGB'))
        self.h, self.w = self.img.shape[:2]
        self.k = self.w / self.h
        self.mask = np.array(Image.open(photos / f'm/{n}.png').convert('L')) > 127
        self.photo = self.img
        self.parts, self.faces, self.used = {}, [], np.zeros((self.h, self.w), np.uint8)
        self.rng = np.random.default_rng(7)

    # Percent of the photo <-> model units.
    def at(self, x, y, z=0): return np.array([x * self.k, 100 - y, z], float)
    def px(self, pts): return np.round(np.array(pts, float) * [self.w / 100, self.h / 100]).astype(np.int32)

    def part(self, name, pivot=(0, 0, 0), parent=None):
        return self.parts.setdefault(name, dict(pivot=self.at(*pivot), parent=parent, at=[], look=[], tri=[]))

    def add(self, name, points, looks, triangles, pivot=None, parent=None):
        part = self.part(name, pivot or (0, 0, 0), parent)
        first = len(part['at'])
        part['at'] += [np.asarray(p, float) for p in points]
        part['look'] += looks
        part['tri'] += [[first + i for i in t] for t in triangles]

    def skin(self, p, back=False):
        """The spot in the photo under a model point."""
        return ['back' if back else 'front', p[0] / self.k, 100 - p[1]]

    def wipe(self, *things):
        """Paints over whatever is held in front of the cat (and everything around the cat) with the fur next to it."""
        gone = np.where(self.mask, 0, 255).astype(np.uint8); gone = cv2.dilate(gone, np.ones((9, 9), np.uint8))
        for thing in things:
            if isinstance(thing, np.ndarray): gone[thing > 0] = 255
            else: cv2.fillPoly(gone, [self.px(thing)], 255)
        small = tuple(v // 4 for v in (self.w, self.h))
        guess = cv2.inpaint(cv2.resize(self.img, small, interpolation=cv2.INTER_AREA), (cv2.resize(gone, small, interpolation=cv2.INTER_AREA) > 0).astype(np.uint8), 4, cv2.INPAINT_TELEA)
        soft = cv2.GaussianBlur(cv2.dilate(gone, np.ones((5, 5), np.uint8)), (0, 0), 2)[..., None] / 255
        self.photo, self.img = self.img, (self.img * (1 - soft) + cv2.resize(guess, (self.w, self.h), interpolation=cv2.INTER_CUBIC) * soft).astype(np.uint8)

    def patch(self, box):
        """Fur from one clean rectangle of the photo, laid out so that it repeats without a seam."""
        x0, y0, x1, y1 = box
        fold = lambda v, span: abs((v / span) % 2 - 1)
        return lambda p, back=False: ['front', x0 + (x1 - x0) * fold(p[0] + p[2], 26), y0 + (y1 - y0) * fold(p[1], 26)]

    def puff(self, name, region, depth, back=None, z=0, cell=9, eps=1.0, reach=None, bumps=(), marks=(), free=False, fur=None, place=None, pivot=None, parent=None, inset=.5, power=2.1, rear=None, stand=False):
        """region: polygon in percent. free: ignore the cut-out and take the polygon as it is. 
        fur: a look, or 'photo' for the photo on both sides, or 'cover' for the photo with the face painted over. rear: a look for the back only. stand: cut off flat at the bottom instead of closing round."""
        own = fur in (None, 'photo', 'cover')
        if fur == 'photo': fur = lambda p, back=False: ['photo', *self.skin(p)[1:]]
        if fur == 'cover': fur = lambda p, back=False: self.skin(p, True)
        m = np.zeros((self.h, self.w), np.uint8)
        cv2.fillPoly(m, [self.px(region)], 255)
        if not free: m[~self.mask] = 0
        unit = self.h / 100
        r = max(1, round(inset * unit))
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(unit) + 1,) * 2))
        m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2), borderType=cv2.BORDER_CONSTANT, borderValue=0 if inset else 255)
        outline = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
        if own: cv2.drawContours(self.used, [outline], -1, 255, -1)
        ring = cv2.approxPolyDP(outline, eps * unit, True)[:, 0].astype(float)
        edge = []
        for a, b in zip(ring, np.roll(ring, -1, 0)):
            n = max(1, round(np.hypot(*(b - a)) / unit / cell))
            edge += [a + (b - a) * i / n for i in range(n)]
        edge = np.array(edge)
        solid = np.zeros_like(m); cv2.fillPoly(solid, [np.round(edge).astype(np.int32)], 255)
        far = cv2.distanceTransform(cv2.copyMakeBorder(solid, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1] / unit
        inner = [self.px([q[:2]])[0].astype(float) for q in marks]
        x0, y0 = edge.min(0); x1, y1 = edge.max(0); s = cell * unit
        for j, y in enumerate(np.arange(y0, y1, s * .87)):
            for x in np.arange(x0 + (j % 2) * s / 2, x1, s):
                q = np.array([x, y]) + self.rng.uniform(-.08, .08, 2) * s
                i = np.clip(np.round(q).astype(int), 0, [self.w - 1, self.h - 1])
                if far[i[1], i[0]] > cell * .42 and all(np.hypot(*(q - o)) > s * .62 for o in inner[:len(marks)]): inner.append(q)
        flat = np.array(list(edge) + inner)
        lift = {len(edge) + i: q[2] for i, q in enumerate(marks)}
        tris = [t for t in Delaunay(flat).simplices if far[tuple(np.clip(np.round(flat[t].mean(0)).astype(int), 0, [self.w - 1, self.h - 1])[::-1])] > 0]
        reach = reach or far.max()
        back = depth if back is None else back

        full = far
        if stand:
            full = solid.copy(); full[int(y1) - 1:] = full[int(y1) - 1]
            full = cv2.distanceTransform(cv2.copyMakeBorder(full, 1, round(reach * unit), 1, 1, cv2.BORDER_REPLICATE), cv2.DIST_L2, 5)[1:self.h + 1, 1:-1] / unit

        def high(i):
            if i < len(edge) and not (stand and flat[i][1] > y1 - unit): return 0
            q = np.clip(np.round(flat[i]).astype(int), 0, [self.w - 1, self.h - 1]); d = min(1, full[q[1], q[0]] / reach)
            return (1 - (1 - d) ** power) ** (1 / power)
        points, looks = [], []
        for side in (1, -1):
            for i, (x, y) in enumerate(flat):
                p = self.at(x / self.w * 100, y / self.h * 100, z)
                h = high(i)
                if side > 0:
                    rise = depth * h + lift.get(i, 0)
                    if i >= len(edge): rise += sum(a * math.exp(-1.8 * (((p[0] - bx * self.k) ** 2 + (100 - p[1] - by) ** 2) / br ** 2)) for bx, by, br, a in bumps)
                    p[2] += rise
                else: p[2] -= back * h
                looks.append((rear if rear and side < 0 else fur or self.skin)(p, side < 0)); points.append(p)
        if place is not None: points = [place(p) for p in points]
        n = len(flat); faces = []
        for a, b, c in tris:
            u, v = flat[b] - flat[a], flat[c] - flat[a]
            if u[0] * v[1] - u[1] * v[0] > 0: b, c = c, b  # Photo y runs down; the front has to face the viewer.
            faces += [[a, b, c], [n + a, n + c, n + b]]
        self.add(name, points, looks, faces, pivot, parent)

    def keep(self, region):
        """Part of the photo that a loft is going to wear."""
        m = np.zeros_like(self.used); cv2.fillPoly(m, [self.px(region)], 255); self.used[(m > 0) & self.mask] = 255

    def loft(self, name, rings, sides=8, look=None, caps=True, pivot=None, parent=None, start=0):
        """rings: (x, y, z, rx, ry) along a path; x and y in percent, radii in model units. look: a colour, or fur, or None for the photo."""
        mids = [self.at(*r[:3]) for r in rings]
        pts = []
        for i, (c, r) in enumerate(zip(mids, rings)):
            way = mids[min(i + 1, len(mids) - 1)] - mids[max(i - 1, 0)]; way /= np.linalg.norm(way) or 1
            side = np.cross(way, [0, 0, 1.]) if abs(way[2]) < .8 else np.cross([0, 1., 0], way)
            side /= np.linalg.norm(side); up = np.cross(side, way)
            pts += [c + side * math.cos(a) * r[3] + up * math.sin(a) * r[4] for a in (start + math.tau * k / sides for k in range(sides))]
        faces = []
        for i in range(len(rings) - 1):
            for k in range(sides):
                a, b = i * sides + k, i * sides + (k + 1) % sides
                faces += [[a, b, a + sides], [b, b + sides, a + sides]]
        if caps:
            pts += [mids[0], mids[-1]]; e = len(pts); last = (len(rings) - 1) * sides
            for k in range(sides): faces += [[e - 2, (k + 1) % sides, k], [e - 1, last + k, last + (k + 1) % sides]]
        self.shell(name, pts, faces, look, pivot, parent)

    def shell(self, name, pts, faces, look=None, pivot=None, parent=None):
        """Any closed shape. Turns each face outwards and gives it its own corners, so front and back can wear different skin."""
        mid = np.mean(pts, 0); points, looks, out = [], [], []
        volume = sum(np.dot(np.array(pts[a]) - mid, np.cross(np.array(pts[b]) - mid, np.array(pts[c]) - mid)) for a, b, c in faces)
        for f in faces:
            a, b, c = f if volume > 0 else f[::-1]
            normal = np.cross(np.array(pts[b]) - pts[a], np.array(pts[c]) - pts[a])
            for i in (a, b, c):
                points.append(np.array(pts[i])); looks.append(paint(look) if isinstance(look, str) else (look or self.skin)(np.array(pts[i]), normal[2] < 0))
            n = len(points); out.append([n - 3, n - 2, n - 1])
        self.add(name, points, looks, out, pivot, parent)

    def box(self, name, c, size, color, turn=(0, 0, 0), pivot=None, parent=None):
        R, c = rot(*turn), self.at(*c)
        pts = [c + R @ (np.array([x, y, z]) * np.array(size) / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        quads = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        self.shell(name, pts, [t for a, b, d, e in quads for t in ((a, b, d), (a, d, e))], color, pivot, parent)

    def ball(self, name, c, r, look, sides=7, rows=4, pivot=None, parent=None, turn=(0, 0, 0)):
        R, c = rot(*turn), self.at(*c); r = np.array(r if np.ndim(r) else [r] * 3, float)
        pts = [c + R @ (np.array([math.sin(v) * math.cos(u), math.cos(v), math.sin(v) * math.sin(u)]) * r)
               for v in (math.pi * i / rows for i in range(1, rows)) for u in (math.tau * (k + (i % 2) / 2 * 0) / sides for i in [0] for k in range(sides))]
        top, low = len(pts), len(pts) + 1; pts += [c + R @ np.array([0, r[1], 0]), c - R @ np.array([0, r[1], 0])]
        faces = []
        for i in range(rows - 2):
            for k in range(sides):
                a, b = i * sides + k, i * sides + (k + 1) % sides; faces += [[a, b, a + sides], [b, b + sides, a + sides]]
        last = (rows - 2) * sides
        for k in range(sides): faces += [[top, (k + 1) % sides, k], [low, last + k, last + (k + 1) % sides]]
        self.shell(name, pts, faces, look, pivot, parent)

    def lathe(self, name, c, profile, color, sides=12, squash=1, pivot=None, parent=None):
        """profile: (radius, height) from the bottom up. color: one, or one per band."""
        c = self.at(*c)
        for i, ((r0, y0), (r1, y1)) in enumerate(zip(profile, profile[1:])):
            ring = lambda r, y: [c + [r * math.cos(math.tau * k / sides), y, r * squash * math.sin(math.tau * k / sides)] for k in range(sides)]
            pts = ring(r0, y0) + ring(r1, y1); faces = [t for k in range(sides) for t in ([k, k + sides, (k + 1) % sides], [(k + 1) % sides, k + sides, (k + 1) % sides + sides])]
            shade = paint(color if isinstance(color, str) else color[i])
            self.add(name, pts, [shade] * len(pts), faces, pivot, parent)

    def prism(self, name, c, outline, thick, color, turn=(0, 0, 0), pivot=None, parent=None):
        """A flat cut-out with some thickness. outline: (x, y) in model units, going round."""
        R, c = rot(*turn), self.at(*c); n = len(outline)
        pts = [c + R @ np.array([x, y, z]) for z in (thick / 2, -thick / 2) for x, y in outline]
        poly = np.array(outline, np.float32); solid = [t for t in Delaunay(poly).simplices if cv2.pointPolygonTest(poly, tuple(map(float, poly[t].mean(0))), False) > 0]
        faces = []
        for a, b, d in solid:
            u, v = poly[b] - poly[a], poly[d] - poly[a]
            if u[0] * v[1] - u[1] * v[0] < 0: b, d = d, b
            faces += [[a, b, d], [n + a, n + d, n + b]]
        way = 1 if sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(outline, outline[1:] + outline[:1])) > 0 else -1
        for k in range(n):
            a, b = (k, (k + 1) % n)[::way]; faces += [[a, n + a, b], [b, n + a, n + b]]
        shade = paint(color); points = [pts[i] for f in faces for i in f]
        self.add(name, points, [shade] * len(points), [[i, i + 1, i + 2] for i in range(0, len(points), 3)], pivot, parent)

    def save(self, key, face, fur, turn=(0, 0, 0), floor=None, tall=None, middle=None, eyes=(), tone=1):
        """face: polygons that must not show on the back. fur: the rectangle that covers them. turn: undoes the camera's angle. tone: above 1 deepens a pale photo."""
        img = ((self.img / 255) ** tone * 255).astype(np.uint8); solid = cv2.erode(self.used, np.ones((3, 3), np.uint8))
        # Past the outline the colour of the nearest fur carries on, so no background can show at an edge.
        _, near = cv2.distanceTransformWithLabels(255 - solid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        colours = np.zeros((near.max() + 1, 3), np.uint8); colours[near[solid > 0]] = img[solid > 0]
        front = np.where(solid[..., None] > 0, img, colours[near])
        x0, y0, x1, y1 = (round(v * s / 100) for v, s in zip(fur, (self.w, self.h, self.w, self.h)))
        tile = front[y0:y1, x0:x1]; tile = np.concatenate([tile, tile[:, ::-1]], 1); tile = np.concatenate([tile, tile[::-1]], 0)
        fill = np.tile(tile, (self.h // tile.shape[0] + 1, self.w // tile.shape[1] + 1, 1))[:self.h, :self.w]
        cover = np.zeros((self.h, self.w), np.uint8)
        for poly in face: cv2.fillPoly(cover, [self.px(poly)], 255)
        soft = cv2.GaussianBlur(cover, (0, 0), self.h * .012)[..., None] / 255
        behind = (front * (1 - soft) + fill * soft).astype(np.uint8)
        xs, ys = np.where(solid.any(0))[0], np.where(solid.any(1))[0]; bx, by, bw, bh = xs[0], ys[0], xs[-1] - xs[0] + 1, ys[-1] - ys[0] + 1
        # A third panel holds the picture as it was, for things that wear it unpainted (a wing, a pillow, a star).
        panels = [front, behind]
        if any(l[0] == 'photo' for part in self.parts.values() for l in part['look']):
            whole = cv2.erode(self.mask.astype(np.uint8) * 255, np.ones((13, 13), np.uint8)); _, near = cv2.distanceTransformWithLabels(255 - whole, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
            colours = np.zeros((near.max() + 1, 3), np.uint8); colours[near[whole > 0]] = self.photo[whole > 0]; panels.append(np.where(whole[..., None] > 0, self.photo, colours[near]))
        skin = Image.new('RGB', (SKIN * len(panels), SKIN))
        for i, side in enumerate(panels): skin.paste(Image.fromarray(side[by:by + bh, bx:bx + bw]).resize((SKIN, SKIN), Image.LANCZOS), (i * SKIN, 0))
        OUT.mkdir(parents=True, exist_ok=True); skin.save(OUT / f'{key}.webp', quality=84, method=6)

        def look(l):
            if not isinstance(l[0], str): return l
            u = np.clip((l[1] / 100 * self.w - bx) / bw, .004, .996); v = np.clip((l[2] / 100 * self.h - by) / bh, .004, .996)
            return [round((u + ('front', 'back', 'photo').index(l[0])) / len(panels), 4), round(v, 4), 0, 0]
        R = rot(*turn); every = np.array([R @ p for part in self.parts.values() for p in part['at']])
        low = floor if floor is not None else every[:, 1].min(); high = tall or every[:, 1].max() - low
        mid = np.array([(every[:, 0].min() + every[:, 0].max()) / 2 if middle is None else (R @ self.at(*middle))[0], low, 0 if middle is None else (R @ self.at(*middle))[2]])
        fit = lambda p: [round(float(v), 4) for v in (R @ p - mid) / high]
        parts = []
        for name, part in self.parts.items():
            pivot = np.array(fit(part['pivot'])) if part['pivot'].any() else np.zeros(3)
            parts.append(dict(name=name, parent=part['parent'], pivot=[round(float(v), 4) for v in pivot], at=[round(float(v), 4) for p in part['at'] for v in np.array(fit(p))], look=[v for l in part['look'] for v in look(l)], tri=[int(i) for t in part['tri'] for i in t]))
        (OUT / f'{key}.json').write_text(json.dumps(dict(face=[fit(self.at(*e)) for e in eyes], parts=parts), separators=(',', ':')))
        print(key, sum(len(p['tri']) // 3 for p in parts), 'triangles', [p['name'] for p in parts], (OUT / f'{key}.json').stat().st_size // 1000, 'kB', (OUT / f'{key}.webp').stat().st_size // 1000, 'kB')


def paint(color):
    """'#rrggbb', with a trailing ! for something that glows."""
    return [round(int(color[i:i + 2], 16) / 255, 3) for i in (1, 3, 5)] + [2 if color.endswith('!') else 1]


if __name__ == '__main__':
    photos = Path(sys.argv[1]); models = runpy.run_path(str(HERE / 'models.py'), init_globals=dict(rot=rot, paint=paint, np=np, math=math, cv2=cv2))['MODELS']
    for key in sys.argv[2:] or models:
        models[key](Cat(photos, key), key)
