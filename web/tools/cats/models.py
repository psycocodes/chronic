"""The cats themselves. Outlines are percent of each photo, read off by eye; see build.py for the tools."""
PINK, INK, GOLD = '#d99a94', '#1d1b20', '#f2b93b'


def oval(cx, cy, rx, ry, n=12): return [(cx + rx * math.cos(math.tau * i / n), cy + ry * math.sin(math.tau * i / n)) for i in range(n)]


def ear(c, name, at, size, lean, fur, parent='head', inner=PINK, face=0):
    """A pointed shell with a pink hollow, standing on its pivot."""
    w, h, d = size; R = rot(0, face, lean); o = c.at(*at)
    pts = [o + R @ np.array(p) for p in ((-w / 2, 0, d * .3), (w / 2, 0, d * .3), (0, -h * .06, -d), (0, h, -d * .1))]
    c.shell(name, pts, [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], fur, at, parent)
    pts = [o + R @ np.array(p) for p in ((-w * .3, h * .04, d * .36), (w * .3, h * .04, d * .36), (0, h * .74, d * .1), (0, h * .1, -d * .2))]
    c.shell(name, pts, [(0, 1, 2), (1, 3, 2), (3, 0, 2), (0, 3, 1)], inner, at, parent)


def tail(c, cx, floor, r, fur, side=1, z=-14, long=34):
    """Curls round from behind and lies along the floor. The tip is a part of its own, so it can flick."""
    k = 1 / c.k
    c.loft('body', [(cx, floor - r, z - 6, r, r), (cx + side * long * .4 * k, floor - r, z - 8, r, r), (cx + side * long * .75 * k, floor - r, z, r * .95, r * .95)], 6, fur)
    joint = (cx + side * long * .75 * k, floor - r, z)
    c.loft('tail', [joint + (r * .95,) * 2, (cx + side * long * .95 * k, floor - r * 1.1, z + 13, r * .85, r * .85), (cx + side * long * .92 * k, floor - r * 1.3, z + 24, r * .35, r * .35)], 6, fur, pivot=joint)


def sit(c, fur, cx, neck, floor, wide, deep, front=None, z=-4):
    """A sitting body for photos that end at the neck: pear, haunches, front legs and paws."""
    k = 1 / c.k; tall = floor - neck
    c.loft('body', [(cx, neck, z, wide * .52, deep * .55), (cx, neck + tall * .22, z, wide * .66, deep * .74), (cx, neck + tall * .55, z - 2, wide * .84, deep * .95), (cx, neck + tall * .84, z - 3, wide, deep * 1.08), (cx, floor, z - 3, wide * .9, deep)], 10, fur)
    for s in (-1, 1):
        c.loft('body', [(cx + s * wide * .34 * k, neck + tall * .3, z + deep * .5, wide * .2, deep * .22), (cx + s * wide * .36 * k, neck + tall * .7, z + deep * .86, wide * .17, deep * .2), (cx + s * wide * .36 * k, floor - 1, z + deep * .92, wide * .19, deep * .22)], 7, front or fur)
        c.ball('body', (cx + s * wide * .36 * k, floor - wide * .12, z + deep * 1.12), (wide * .22, wide * .13, deep * .3), front or fur, 7, 4)
        c.ball('body', (cx + s * wide * .86 * k, floor - tall * .2, z + deep * .2), (wide * .34, tall * .24, deep * .7), fur, 7, 4)


def ring(c, name, at, rx, ry, thick, color, n=14, tilt=(0, 0, 0), **more):
    R = rot(*tilt); o = c.at(*at); pts, faces = [], []
    for i in range(n):
        a = math.tau * i / n
        for j in range(5):
            b = math.tau * j / 5
            pts.append(o + R @ np.array([(rx + thick * math.cos(b)) * math.cos(a), thick * math.sin(b), (ry + thick * math.cos(b)) * math.sin(a)]))
    for i in range(n):
        for j in range(5):
            a, b, d, e = i * 5 + j, i * 5 + (j + 1) % 5, (i + 1) % n * 5 + j, (i + 1) % n * 5 + (j + 1) % 5
            faces += [[a, b, d], [b, e, d]]
    c.shell(name, pts, faces, color, **more)


def spinner(c, key):  # 45, a tabby seen from above; its body is built straight behind it, so it turns like a real one.
    legs = c.patch((41, 72, 49, 86))
    dark = lambda p, back=False: ['front', max(18, min(41, 38 + p[2] * .34)), max(23, min(64, 24 + (68 - p[1]) * .95))]  # Its flank, laid along the body.
    head = [(44.5, 7), (47, 6), (51, 9), (55, 13), (62, 12), (69, 12), (74, 9), (79, 7.5), (82, 9), (80.5, 18), (81, 28), (80.5, 38), (79, 46), (74, 53), (66, 56), (57, 55), (49, 51), (44, 44), (41.5, 36), (42, 27), (45, 20)]
    c.puff('head', head, 13, 15, z=16, cell=7, bumps=[(61, 42, 7, 5), (52, 47, 7, 2), (70, 47, 7, 2), (61, 24, 14, 2)], marks=[(53.5, 32, -.5), (69, 32.5, -.5), (61, 42, 1.5), (61, 48, .6)], pivot=(61, 46, 8))
    c.puff('body', [(42, 48), (80, 48), (78, 60), (74, 74), (66, 77), (56, 78), (46, 76), (39, 70), (38, 58)], 14, 10, z=2, cell=8)
    c.loft('body', [(60, 61, 10, 17, 14), (60, 58, 0, 19, 17.5), (60, 56, -18, 20, 19), (60, 56, -34, 20.5, 19.5), (60, 58, -46, 16, 15), (60, 61, -53, 6, 6)], 9, dark)
    c.keep([(37, 62), (77, 62), (77, 94), (64, 94), (64, 80), (52, 80), (52, 97), (39, 97)])
    for x, foot in ((45.6, 96), (70.4, 93)):
        c.loft('body', [(x, 62, 4, 7.4, 8.5), (x, 76, 4, 5.4, 6), (x + .2, 86, 4, 5, 5.2), (x + .4, foot, 5, 5.4, 6)], 7)
        c.ball('body', (x + .4, 93.6, 10), (5.6, 2.8, 5.6), legs, 7, 4)
    for x in (47, 73):
        c.loft('body', [(x, 64, -38, 9, 12), (x, 78, -38, 6, 8), (x, 86, -42, 4.6, 5), (x, 95, -39, 4.8, 5.5)], 7, dark)
        c.ball('body', (x, 93.7, -35), (5, 2.7, 6.5), legs, 7, 4)
    c.loft('tail', [(60, 54, -47, 4.6, 4.6), (62, 46, -59, 4.4, 4.4), (66, 34, -64, 4, 4), (68, 23, -60, 3.4, 3.4), (68, 16, -55, 1.4, 1.4)], 6, dark, pivot=(60, 54, -47))
    c.save(key, [[(44, 21), (80, 21), (80, 46), (72, 55), (58, 56), (44, 45)], [(44, 5), (57, 14), (46, 21)], [(82, 6), (68, 14), (80, 22)]], (22, 28, 37, 56), middle=(60, 60, -18), eyes=[(53.5, 32, 28), (69, 32.5, 28), (61, 42, 32), (61, 47, 30), (46, 6, 16), (80, 7.5, 16)])


def star(c, key):  # 37
    head = [(14.5, 3), (18, 2.5), (25, 5), (32, 9), (40, 8), (50, 7), (60, 8), (67, 8), (74, 4), (81, 2.5), (84, 4), (83, 13), (80.5, 22), (79.5, 30), (76, 38), (68, 44), (58, 48), (47, 49), (36, 47), (26, 43), (20.5, 36), (17.5, 26), (17, 14)]
    c.puff('head', head, 17, 17, z=3, cell=7, bumps=[(47, 38, 6, 4.5), (38, 41, 6, 2), (56, 41, 6, 2), (48, 18, 14, 2)], marks=[(35, 29, -.5), (60, 29.5, -.5), (47, 37, 1), (47, 42, .5)], pivot=(48, 44, 0))
    c.puff('body', [(26, 38), (72, 38), (76, 48), (79, 60), (77, 80), (70, 87), (24, 87), (16, 74), (17, 55), (21, 46)], 16, 15, z=-1, cell=8, bumps=[(24, 64, 7, 3), (71, 64, 7, 3), (47, 62, 10, 1.5)])
    c.puff('body', [(26, 80), (44, 80), (43, 91), (39, 95.5), (30, 95), (27, 90)], 8, 8, z=5, cell=6, bumps=[(34, 93, 5, 4)])
    c.puff('body', [(42, 80), (64, 80), (60, 91), (55, 97.5), (47, 97), (43, 90)], 8, 8, z=5, cell=6, bumps=[(51, 95, 5, 4)])
    fur = c.patch((18, 50, 30, 72))
    c.loft('tail', [(56, 90, -12, 4, 4), (76, 88, -22, 4, 4), (96, 78, -24, 3.8, 3.8), (103, 64, -22, 3.4, 3.4), (99, 55, -20, 1.2, 1.2)], 6, fur, pivot=(56, 90, -12))
    # Crown: a band, five points with a pearl each, and gems.
    top = (48.5, 8.5, 0)
    c.lathe('crown', top, [(9.6, 0), (10.4, 1), (10.4, 4.2), (9.9, 5)], ['#c98a1c', GOLD, '#c98a1c'], 10, pivot=top, parent='head')
    for i in range(5):
        a = math.tau * i / 5 + math.pi / 2; o = c.at(*top)
        way, side = np.array([math.cos(a), 0, math.sin(a)]), np.array([-math.sin(a), 0, math.cos(a)])
        pts = [o + way * 10.2 + side * s + [0, 4, 0] for s in (-5.4, 5.4)] + [o + way * 8.8 + side * s + [0, 4, 0] for s in (-5, 5)] + [o + way * 12 + [0, 14, 0]]
        c.shell('crown', pts, [(0, 1, 4), (1, 3, 4), (3, 2, 4), (2, 0, 4), (0, 2, 1), (1, 2, 3)], GOLD, parent='head')
        p = o + way * 12 + [0, 14.6, 0]; c.ball('crown', (p[0] / c.k, 100 - p[1], p[2]), 1.5, '#fff4d8', 6, 4, parent='head')
        p = o + way * 10.6 + [0, 2.6, 0]; c.ball('crown', (p[0] / c.k, 100 - p[1], p[2]), 1.4, '#e0315b' if i % 2 == 0 else '#3d7be0', 5, 4, parent='head')
    # Cape: a curved sheet behind, with an ermine collar.
    o = c.at(47, 100); pts, faces, looks = [], [], []
    rows = [(50, 18, 15), (38, 22, 20), (22, 27, 26), (3, 32, 31)]; n = 9
    for y, rx, rz in rows:
        for i in range(n + 1):
            a = math.pi * (1.06 + .88 * i / n) if y > 40 else math.pi * (1.02 + .96 * i / n); wave = 1 + (.05 if i % 2 else -.05) * (50 - y) / 47
            pts.append(o + [math.cos(a) * rx * wave, y, math.sin(a) * rz * wave - 2])
    for r in range(len(rows) - 1):
        for i in range(n):
            a = r * (n + 1) + i; faces += [[a, a + 1, a + n + 1], [a + 1, a + n + 2, a + n + 1]]
    c.add('cape', pts, [paint('#b3122f')] * len(pts), faces, pivot=(47, 50, -8))
    hem = [(p, q) for p, q in zip(pts[-n - 1:], pts[-n:])]
    for a, b in hem: c.shell('cape', [a, b, a + [0, 5, 0], b + [0, 5, 0], a * [1, 1, 1] + [0, 2.5, -2], b + [0, 2.5, -2]], [(0, 1, 5), (0, 5, 4), (4, 5, 3), (4, 3, 2), (0, 2, 3), (0, 3, 1), (0, 4, 2), (1, 3, 5)], '#f7efe4')
    ring(c, 'body', (47, 49, -1), 16, 15, 3.6, '#f7efe4', 14)
    for i in range(9):
        a = math.tau * i / 9 + .2; p = c.at(47, 48, -1) + [math.cos(a) * 18.6, -1, math.sin(a) * 17.6]; c.box('body', (p[0] / c.k, 100 - p[1], p[2]), (1.2, 2.2, 1.2), INK, (0, -math.degrees(a), 0))
    c.save(key, [head], (20, 50, 31, 72), middle=(47, 60, -2), eyes=[(35, 29, 18), (60, 29.5, 18), (47, 37, 23), (47, 42, 22), (15, 3, 3), (83, 3, 3)])


def dancer(c, key):  # 38
    head = [(30, 28.5), (34, 28.5), (39, 30), (43, 26.5), (50, 24.5), (58, 25), (63, 27.5), (67, 25.5), (71, 25), (71.5, 30), (71, 45), (68, 53), (63, 59), (57, 60.5), (51, 59), (43, 57), (35, 52), (33, 46), (32, 36)]
    c.puff('head', head, 16, 16, z=4, cell=6, bumps=[(56, 40, 6, 5), (48, 43, 6, 2), (63, 42, 5, 2), (55, 52, 6, -2)], marks=[(45, 35.5, 0), (62, 34.5, 0), (56, 39, 1), (56, 52, -2)], pivot=(52, 55, 0))
    c.puff('body', [(34, 50), (66, 52), (66, 68), (62, 77), (54, 79), (36, 79)], 13, 13, z=-2, cell=6)
    for a, b, z in ((37, 44.5, 5), (46.5, 55, 6)): c.puff('body', [(a, 70), (b, 70), (b + .5, 86), (a, 86)], 5, 5, z=z, cell=5, bumps=[((a + b) / 2, 83, 4, 3)])
    fur = c.patch((40, 63, 60, 71))
    for x in (40, 61): c.ball('body', (x, 79, -9), (6, 6.5, 10), fur, 7, 4)
    c.loft('tail', [(60, 81, -14, 2.6, 2.6), (72, 78, -20, 2.6, 2.6), (80, 68, -20, 2.4, 2.4), (79, 60, -18, .9, .9)], 6, fur, pivot=(60, 81, -14))
    arc = [(51.5 - 25.5 * math.cos(math.pi * i / 10) / 1.02, 40 - 23 * math.sin(math.pi * i / 10), 0, 1.6, 3.2) for i in range(11)]
    c.loft('phones', arc, 6, INK, pivot=(52, 55, 0), parent='head')
    c.loft('phones', [(x, y + 1.6, z, .7, 2.6) for x, y, z, _, _ in arc[2:9]], 5, '#8f8b96', parent='head')
    for x, s in ((26.5, -1), (76.5, 1)):
        c.loft('phones', [(x - s * 5, 41, 0, 9.4, 9.4), (x - s * 1.4, 41, 0, 10.4, 10.4)], 10, '#38343f', parent='head')
        c.loft('phones', [(x - s * 1.4, 41, 0, 9.4, 9.4), (x + s * 2.2, 41, 0, 8.6, 8.6), (x + s * 3.6, 41, 0, 5.4, 5.4)], 10, INK, parent='head')
        c.loft('phones', [(x + s * 3.5, 41, 0, 3, 3), (x + s * 4.1, 41, 0, 3, 3)], 8, '#ff4a3d!', parent='head')
    # Notes that float up while it sings.
    for i, (x, y) in enumerate(((81, 24), (21, 30))):
        name = f'note{i}'; at = (x, y, 6); shade = ('#ff5a48!', '#ffd34d!')[i]
        c.ball(name, (x, y, 6), (2.5, 1.9, 1.6), shade, 7, 4, pivot=at); c.box(name, (x + 2, y - 5, 6), (.9, 10, .9), shade); c.box(name, (x + 3.7, y - 9, 6), (4, 1.6, .9), shade, (0, 0, -28))
    c.save(key, [head], (40, 63, 60, 71), middle=(51, 60, -2), eyes=[(45, 35.5, 19), (62, 34.5, 19), (56, 39, 24), (55, 52, 18), (31, 28, 4), (71, 25, 4)])


def scroller(c, key):  # 39
    head = [(33.5, 9.5), (37, 10), (41, 14), (50, 14.5), (58, 12.5), (62, 6.5), (66, 4.5), (69.5, 7.5), (70, 18), (72, 26), (70.5, 33), (65, 39), (58, 41.5), (50, 41), (42, 37), (37.5, 30), (36, 20), (33.5, 14)]
    c.puff('head', head, 15, 15, z=8, cell=6, bumps=[(56, 32, 6, 4), (49, 35, 6, 1.5), (62, 34, 6, 1.5)], marks=[(48, 26, -.4), (62, 24, -.4), (57, 32.5, 1), (57, 37.5, .4)], pivot=(55, 40, 2))
    c.puff('body', [(36, 34), (72, 32), (80, 45), (84, 56), (80, 72), (74, 80), (24, 82), (16, 72), (14, 58), (17, 46), (27, 40)], 27, 27, z=-4, cell=8, power=2.3)
    for a, b, d in ((34, 45, 90.5), (61.5, 72, 89.5)): c.puff('body', [(a, 66), (b, 66), (b, d), (a, d)], 7, 7, z=17, cell=6, bumps=[((a + b) / 2, 86, 4, 4)])
    white = c.patch((30, 46, 48, 66))
    for x in (28, 72): c.ball('body', (x, 80, -2), (12, 10, 20), white, 8, 4)
    c.loft('tail', [(22, 82, -20, 4.4, 4.4), (8, 82, -14, 4.4, 4.4), (0, 83, 2, 4.2, 4.2), (4, 84, 14, 1.6, 1.6)], 6, INK, pivot=(22, 82, -20))
    # The phone lies at its feet, leaning towards us, and the feed runs up it.
    lean = (-52, 0, 0); at = (53.5, 81.5, 38); R = rot(*lean); o = c.at(*at)
    spot = lambda x, y, z: (lambda p: (p[0] / c.k, 100 - p[1], p[2]))(o + R @ np.array([x, y, z], float))
    c.box('phone', at, (17, 29, 2.2), INK, lean, pivot=at)
    c.box('phone', spot(0, 0, 1.3), (15.2, 26.4, .5), '#cfe4ff!', lean)
    for i, shade in enumerate(('#ff5a48!', '#ffd34d!', '#5fd08a!', '#5a8bff!')):
        c.box(f'post{i}', spot(0, 9.6 - i * 6.4, 1.9), (12.6, 5.2, .5), shade, lean, pivot=at)
    c.save(key, [head], (30, 46, 48, 64), floor=8.5, middle=(54, 60, 0), eyes=[(48, 26, 21), (62, 24, 21), (57, 32.5, 27), (57, 37.5, 24), (34, 9, 8), (67, 4.5, 8)])


def owl(c, key):  # 40
    head = [(36.5, .8), (41, 1), (46, 7), (55, 8.5), (63, 8), (69, 3), (75, .8), (79, 1.5), (78.5, 11), (78, 20), (78.5, 27), (72, 31), (62, 33), (52, 33), (44, 32), (38.5, 28), (36.5, 22), (38.5, 12)]
    c.puff('head', head, 16, 16, z=5, cell=6, bumps=[(53, 25, 6, 3.5), (47, 28, 6, 1.5), (60, 28, 6, 1.5)], marks=[(46, 18, -.4), (65, 18.5, -.4), (53, 26, 1), (53, 30, .4)], pivot=(56, 30, 0))
    c.puff('body', [(40, 28), (74, 28), (81, 40), (84, 56), (82, 72), (74, 80), (45, 80), (39, 66), (34, 52), (35, 40)], 20, 19, z=0, cell=7)
    for a, b in ((47, 58), (60, 70.5)): c.puff('body', [(a, 74), (b, 74), (b, 89.5), (a, 89.5)], 6, 6, z=9, cell=5, bumps=[((a + b) / 2, 87, 4, 4)])
    feather = c.patch((77, 50, 85, 78))
    wing = [(75, 33), (79, 34), (84, 42), (87, 52), (87.5, 66), (84, 82), (79, 89), (73, 88), (71.5, 76), (73, 62), (76, 50)]
    mid = c.at(57, 0)[0]
    for name, s in (('wing-right', 1), ('wing-left', -1)):
        # Hangs at the side, edge on, and opens from the shoulder.
        def place(p, s=s):
            q = rot(0, 38 * s, 0) @ np.array([(p[0] - c.at(75, 0)[0]) * s, p[1], (p[2]) * 1.0])
            return np.array([mid + s * 19 + q[0], q[1], q[2] - 2])
        shoulder = ((mid + s * 19) / c.k, 35, -2)
        c.puff(name, wing, 4, 4, cell=7, place=place, pivot=shoulder, fur='photo')
        for i, (y, l) in enumerate(((78, 15), (84, 12), (89, 9))):
            root = c.at(shoulder[0], y - 6, -4) + [s * (9 - i * 2.5), 0, -4]
            tip = root + rot(0, 0, 0) @ np.array([s * 4, -l, -5]); wide = np.array([2.6, 0, -2.6 * s])
            c.shell(name, [root - wide, root + wide, root + [0, 0, 1.6], tip], [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)], feather)
    c.loft('body', [(30, 90.5, 6, 3, 3), (44, 92, 9, 4.2, 4.2), (62, 92, 9, 4.6, 4.6), (80, 91, 6, 4, 4), (96, 88.5, 4, 2.4, 2.4)], 7, '#6b4526')
    c.loft('body', [(82, 90, 6, 1.8, 1.8), (90, 84, 8, 1.4, 1.4), (94, 80, 9, .7, .7)], 6, '#6b4526')
    for x, y, z, t in ((94, 79, 9, 30), (89, 84, 11, -40), (33, 89, 6, 60)):
        c.prism('body', (x, y, z), [(0, 0), (2.6, 2), (3, 5), (0, 8.5), (-3, 5), (-2.6, 2)], .7, '#6f9b45', (20, 20, t))
    c.save(key, [head], (77, 48, 85, 80), middle=(57, 60, 0), eyes=[(46, 18, 20), (65, 18.5, 20), (53, 26, 25), (53, 30, 23), (38, 1, 5), (78, 1, 5)])


def nerd(c, key):  # 42
    head = [(20.5, 11), (23, 9.5), (27, 11.5), (31, 17), (36, 24), (45, 24.5), (55, 24.5), (64, 23.5), (69, 18), (75, 11.5), (81, 7), (85, 7), (86.5, 13), (86, 24), (85.5, 34), (87, 46), (86.5, 56), (84, 66), (77, 73), (66, 78), (52, 79), (40, 78), (30, 74), (25.5, 66), (22, 57), (19.5, 47), (19, 38), (20.5, 28)]
    c.puff('head', head, 23, 24, z=6, cell=8, free=True, bumps=[(51, 55, 8, 6), (41, 63, 8, 3), (61, 63, 8, 3), (51, 30, 16, 3)], marks=[(33, 40, 0), (70, 40, 0), (51, 54, 1.5), (51, 66, 1)], pivot=(52, 74, 0))
    fur = c.patch((58, 82, 84, 97))
    sit(c, fur, 53, 70, 128, 32, 25)
    c.puff('body', [(35, 72), (80, 70), (85, 80), (78, 92), (66, 99), (56, 99.6), (44, 96), (36, 86)], 11, 8, z=8, cell=8, free=True)
    tail(c, 60, 128, 5, fur, 1, -16, 50)
    for x in (32, 72):
        o = oval(x, 45, 13.6, 11.6, 14)
        c.loft('glasses', [(a, b, 27.5 - abs(a - 52) * .12, 1.5, 1.5) for a, b in o + o[:1]], 5, INK, pivot=(52, 45, 26), parent='head', caps=False)
        c.loft('glasses', [(a, b, 27.5 - abs(a - 52) * .12, 1.9, 1.9) for a, b in oval(x, 45, 13.8, 12, 14)[8:14]], 5, INK, parent='head')
    c.loft('glasses', [(44.5, 41, 27.5, 1.7, 1.7), (52, 38, 29, 1.7, 1.7), (59.5, 41, 27.5, 1.7, 1.7)], 5, INK, parent='head')
    for s in (-1, 1): c.loft('glasses', [(52 + s * 33.5, 40, 23.5, 1.7, 1.7), (52 + s * 37, 39, 18, 1.5, 1.5), (52 + s * 36, 39, -4, 1.4, 1.4)], 5, INK, parent='head')
    hand = [(13, 50), (15, 47.8), (18, 48.3), (20, 52), (22.5, 60), (25, 69), (28.5, 78), (31.5, 84), (31.5, 91), (29, 97), (25, 99.8), (4, 99.8), (.4, 95), (.4, 71), (4, 69.5), (8, 69.5), (11, 66.5), (15, 66.5), (15, 58)]
    c.puff('hand', hand, 9, 9, z=24, cell=7, free=True, place=lambda p: p + [-14, -14, 0], pivot=(4, 110, 24), bumps=[(15, 84, 8, 2)])
    c.save(key, [[(19, 30), (87, 30), (87, 58), (78, 72), (52, 79), (28, 72), (19, 50)], [(19, 8), (36, 24), (20, 32)], [(88, 5), (64, 24), (87, 34)]], (60, 82, 84, 97), middle=(53, 90, 0), eyes=[(33, 40, 27), (70, 40, 27), (51, 54, 34), (51, 64, 31), (22, 10, 6), (84, 7, 6)])


def checker(c, key):  # 43
    head = [(17, 16), (20, 13.5), (25, 14), (31, 17.5), (40, 16.5), (50, 16.5), (60, 16.5), (65, 13.5), (71, 12), (76, 14), (76, 22), (77.5, 30), (78, 38), (75, 46), (66, 51), (48, 53), (30, 51), (21, 47), (18.5, 38), (18.5, 28), (17, 21)]
    c.puff('head', head, 18, 18, z=6, cell=6.5, bumps=[(48, 41, 6, 5), (40, 44, 6, 2), (56, 44, 6, 2)], marks=[(33, 29, -.4), (61, 29, -.4), (48, 40, 1), (48, 46, .4)], pivot=(48, 48, 0))
    c.puff('body', [(20, 42), (78, 42), (81, 56), (83, 72), (87, 90), (88, 99.5), (7, 99.5), (10, 84), (14, 66), (16, 54)], 20, 20, z=-2, cell=8, power=2.4, stand=True, fur='cover', rear=(fur := c.patch((66, 54, 80, 92))))
    paw = [(33, 63), (38, 59), (47, 57.5), (56, 58.5), (62, 63), (65, 70), (64, 78), (60, 85), (52, 89), (42, 88.5), (35, 83), (31.5, 74)]
    c.puff('paw', paw, 7, 9, z=36, cell=6, free=True, bumps=[(49, 75, 6, 2), (43, 63, 3, 2), (54, 62, 3, 2), (36, 69, 3, 2), (60, 68, 3, 2)], pivot=(30, 84, 8))
    c.loft('paw', [(28, 86, 6, 9, 9), (36, 82, 18, 8.6, 8.6), (46, 75, 33, 8.4, 8.4)], 8, fur)
    c.loft('body', [(66, 76, 16, 7.5, 7), (68, 90, 21, 7, 6.5), (68, 98, 23, 7.5, 7)], 7, fur); c.ball('body', (68, 97, 27), (8, 3.6, 8), fur, 7, 4)
    for x in (12, 84): c.ball('body', (x, 90, -2), (11, 10, 17), fur, 7, 4)
    tail(c, 60, 100, 5.4, fur, 1, -18, 44)
    c.save(key, [head, [(30, 58), (66, 58), (66, 90), (30, 90)]], (16, 54, 31, 84), middle=(48, 60, 0), eyes=[(33, 29, 22), (61, 29, 22), (48, 40, 28), (48, 46, 25), (18, 14, 6), (75, 12.5, 6)])


def texter(c, key):  # 44
    head = [(17, 20.5), (21, 20.3), (30, 25), (38, 28), (50, 27.5), (61, 27.5), (70, 27), (78, 22), (84, 20.5), (87, 21), (85, 28), (81, 36), (84, 44), (83.5, 52), (78, 60), (66, 64), (54, 65), (40, 64), (30, 61), (25, 56), (22.5, 46), (25, 38), (22, 31)]
    c.puff('head', head, 21, 22, z=4, cell=7.5, bumps=[(54, 50, 7, 6), (44, 54, 8, 3), (64, 54, 8, 3)], marks=[(38, 39, 0), (69, 39, 0), (54, 49, 1), (54, 58, .3)], pivot=(54, 60, 0))
    c.puff('body', [(27, 56), (80, 56), (83, 70), (82, 84), (82, 99.5), (30, 99.5), (25, 84), (25, 70)], 19, 20, z=-2, cell=9, power=2.4, stand=True, fur='cover', rear=(white := c.patch((30, 74, 46, 94))))
    floor = 100
    for s in (-1, 1): c.ball('body', (54 + s * 29, floor - 11, 0), (9, 11, 17), white, 7, 4); c.ball('body', (54 + s * 13, floor - 4, 20), (8.5, 4.2, 9), white, 8, 4)
    tail(c, 56, floor, 4.8, white, 1, -18, 50)
    c.puff('tongue', [(47, 59), (62, 59), (63.5, 66), (61, 72), (56, 74), (50, 72), (46.5, 66)], 3, 2, z=20, cell=5, free=True, pivot=(54, 59, 20), fur='photo')
    lean = (-12, -24, 4); at = (20, 84, 32); R = rot(*lean); o = c.at(*at)
    spot = lambda x, y, z: (lambda p: (p[0] / c.k, 100 - p[1], p[2]))(o + R @ np.array([x, y, z], float))
    c.box('phone', at, (17, 31, 2.4), '#e23b5a', lean, pivot=at); c.box('phone', spot(0, 0, 1.3), (15, 27.6, .6), '#eaf6ff!', lean)
    for i, (x, y, w, shade) in enumerate(((-2, 9, 9, '#9aa7b8!'), (2, 3.4, 9, '#2f8cff!'), (-3, -2.2, 7, '#9aa7b8!'), (1.4, -7.8, 10, '#2f8cff!'))):
        c.box(f'text{i}', spot(x, y, 1.9), (w, 3.8, .7), shade, lean, pivot=spot(x, y, 1.9), parent='phone')
    c.loft('phone', [(32, 78, 8, 7, 7), (27, 84, 20, 6, 6), (23, 90, 32, 6.4, 5)], 7, white)
    c.save(key, [head, [(24, 54), (84, 54), (84, 72), (72, 86), (36, 86), (24, 72)]], (30, 74, 46, 94), middle=(54, 80, 0), eyes=[(38, 39, 23), (69, 39, 23), (54, 49, 30), (54, 58, 27), (18, 20.5, 4), (86, 20.5, 4)], tone=1.5)


def regular(c, key):  # 41
    fur, chest = c.patch((42, 23, 54, 30)), c.patch((40, 76, 70, 94))
    head = [(25, 27), (32, 24), (40, 21.5), (48, 20.5), (56, 20.5), (63, 22.5), (70, 26), (76, 32), (80, 39), (84, 47), (85.5, 56), (83, 65), (74, 69), (60, 68), (47, 69), (33, 68), (23, 67), (17.5, 62), (16.5, 54), (18, 45), (20, 35)]
    c.puff('head', head, 23, 25, z=4, cell=8, bumps=[(48, 43, 7, 7), (38, 52, 8, 3), (60, 52, 8, 3), (50, 62, 7, 2)], marks=[(33, 33, 0), (64, 31.5, 0), (48, 42, 1.5), (48, 56, 0)], pivot=(50, 66, 0), free=True)
    ear(c, 'ear-left', (31, 29, -2), (20, 24, 9), 16, fur); ear(c, 'ear-right', (67, 28, -2), (20, 24, 9), -16, fur)
    c.puff('body', [(20, 62), (84, 62), (90, 78), (92, 99.5), (18, 99.5), (18, 80)], 22, 24, z=-2, cell=9, power=2.5, stand=True, rear=fur)
    floor = 100
    for s in (-1, 1): c.ball('body', (55 + s * 34, floor - 12, 0), (10, 12, 19), fur, 7, 4)
    for s in (-1, 1): c.ball('body', (54 + s * 14, floor - 4.4, 23), (9.4, 4.8, 9), chest, 8, 4)
    tail(c, 50, floor, 5.4, fur, -1, -20, 54)
    c.puff('tongue', [(44, 57), (47, 53.5), (54, 51.5), (55, 56), (52, 60.5), (47, 61)], 2.4, 1, z=26, cell=4, free=True, pivot=(50, 53, 26), fur='photo')
    # An alarm clock that says three.
    at = (97, floor - 15, 30); o = c.at(*at); turn = rot(0, -16, 0)
    spot = lambda x, y, z: (lambda p: (p[0] / c.k, 100 - p[1], p[2]))(o + turn @ np.array([x, y, z], float))
    disc = lambda name, z0, z1, r, shade, n=14: c.loft(name, [spot(0, 0, z0) + (r, r), spot(0, 0, z1) + (r, r)], n, shade)
    c.part('clock', (97, floor, 30)); disc('clock', -5, 4, 13, '#e2382e'); disc('clock', 4, 5, 11, '#fff3c9!')
    for i in range(12):
        a = math.tau * i / 12; c.box('clock', spot(9.2 * math.sin(a), 9.2 * math.cos(a), 5.3), (1 if i % 3 else 1.6, 1.4 if i % 3 else 2.4, .5), INK, (0, -16, -math.degrees(a)))
    c.box('clock', spot(2.8, 0, 5.8), (6.4, 1.6, .6), INK, (0, -16, 0)); c.box('clock', spot(0, 3.8, 5.8), (1.1, 8.6, .6), INK, (0, -16, 0))
    for s in (-1, 1):
        c.ball('clock', spot(s * 8.4, 13.4, -.5), (5.4, 4, 5), GOLD, 8, 4, turn=(0, -16, -s * 32)); c.loft('clock', [spot(s * 7, -10, 0) + (1.6, 1.6), spot(s * 9.4, -15, 0) + (1.2, 1.2)], 6, '#6a5a52')
    c.box('hammer', spot(0, 15.6, -.5), (1.4, 6.4, 1.4), '#6a5a52', (0, -16, 0), pivot=spot(0, 12.6, -.5), parent='clock'); c.ball('hammer', spot(0, 19, -.5), 2, '#6a5a52', 6, 4, parent='clock')
    c.save(key, [[(17, 24), (84, 24), (86, 58), (76, 69), (24, 68), (17, 58)]], (42, 23, 54, 30), middle=(53, 80, 0), eyes=[(33, 33, 25), (64, 31.5, 25), (48, 42, 33), (48, 56, 28), (24, 4, -4), (74, 4, -4)])


def thrower(c, key):  # 48
    fur = c.patch((66, 24, 76, 29)); dark = c.patch((70, 76, 92, 96))
    head = [(59.5, 38), (61, 32), (65, 27), (72, 23.2), (79, 22.3), (86, 24), (91, 27.5), (95, 34), (96.4, 42), (95.5, 48), (91, 52), (82, 53), (73, 52), (66, 48), (61.5, 43)]
    c.puff('head', head, 21, 21, z=4, cell=6.5, bumps=[(87.5, 40, 6, 6), (84, 45, 6, 3), (76, 28, 12, 2)], marks=[(76, 34, 0), (91.5, 33.5, 0), (88, 40, 1.5), (86, 45, .5)], pivot=(77, 50, 0), power=3.2)
    c.puff('body', [(63, 46), (90, 46), (94, 56), (97, 72), (98.6, 88), (98.8, 99.6), (58.5, 99.6), (57.5, 86), (60, 70), (59, 58)], 20, 20, z=-2, cell=8, bumps=[(88, 73, 6, 5)], power=2.4, stand=True)
    c.ball('body', (63, 53, 2), (8, 8.5, 9), dark, 7, 4)
    c.puff('arm', [(40.3, 42), (43, 39), (49, 38.6), (56, 40), (62, 43.5), (64, 50), (62, 57), (57, 58), (51, 52), (47, 47.5), (42, 46.5)], 7, 7, z=6, cell=6, pivot=(61.5, 51, 4))
    # The other paw reaches up for the second ear.
    for x in (68, 88): c.ball('body', (x, 96.4, 19), (8.5, 3.8, 8.5), dark, 8, 4)
    tail(c, 82, 100, 5, dark, 1, -16, 46)
    ear(c, 'ear-left', (67, 28, 0), (20, 22, 9), 20, fur); ear(c, 'ear-right', (88, 27, 0), (19, 22, 9), -18, fur)
    for name, at, bend in (('dash0', (52, 26, 8), 1), ('dash1', (45, 34, 8), .7)):
        c.loft(name, [(at[0] + x * bend, at[1] + (x * x) * .035 * bend, at[2], .7, .7) for x in (-6, -3, 0, 3, 6)], 5, '#ffffff!', pivot=at)
    c.save(key, [head], (70, 76, 92, 96), turn=(0, 9, 0), middle=(78, 60, -2), eyes=[(76, 34, 24), (91.5, 33.5, 18), (88, 40, 28), (86, 45, 26), (62, 8, 0), (93, 8, 0)])


def diner(c, key):  # 51
    head = [(15.5, 18), (20, 20.5), (29, 25.5), (40, 25), (50, 24.5), (56, 26.5), (62, 25.5), (72, 20.5), (73.5, 21), (69, 30), (64.5, 38), (65.5, 48), (65.5, 58), (64, 61.5), (22, 61.5), (20, 56), (20, 46), (21, 38), (23, 32), (19, 26)]
    c.puff('head', head, 22, 23, z=0, cell=7, bumps=[(32, 47, 6, 5), (33, 54, 6, 2)], marks=[(26.5, 39, 0), (43, 40, 0), (32, 46.5, 1.5), (32, 54, .5)], pivot=(43, 58, 0))
    white = c.patch((36, 27, 52, 35))
    c.loft('body', [(43, 54, -4, 17, 16), (43, 66, -4, 22, 19), (43, 84, -6, 27, 23), (43, 112, -6, 26, 22)], 10, white)
    # Table, plate and the salad it did not order.
    top = 86
    c.lathe('table', (43, 112, 34), [(20, 0), (4.4, 2.4), (3.6, 21), (6, 24), (45, 24.4), (46, 26), (45, 27.4), (0, 27.6)], ['#5a3522', '#5a3522', '#6d422b', '#5a3522', '#5a3522', '#8a5636', '#a86a43'], 16, .66)
    c.lathe('plate', (43, top - 1.2, 38), [(9, 0), (18, 1.4), (23, 4), (23.4, 4.6), (17, 2.6), (0, 2.2)], ['#d9d6cf', '#eceae4', '#ffffff', '#ffffff', '#e8e5de'], 16, .72, pivot=(43, top, 38))
    rng = np.random.default_rng(3)
    for i in range(20):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, 1) ** .6 * 15; x, z = 43 + r * math.cos(a) / c.k, 38 + r * .68 * math.sin(a); s = rng.uniform(3.4, 5.4)
        c.shell('plate', [c.at(x, top - 4 - (15 - r) * .22, z) + rot(*rng.uniform(-60, 60, 3)) @ (np.array(p) * s) for p in ((-1, 0, 0), (0, .25, .8), (1, 0, .1), (.1, .3, -.8), (0, .65, 0))], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 1), (1, 3, 2)], ('#5e9c35', '#86bf4a', '#3f7d2c', '#a5d060')[i % 4])
    for x, z, y in ((36, 46, 8), (52, 42, 7.5), (45, 32, 9.5)): c.ball('plate', (x, top - y, z), 2.9, '#e5382c', 7, 5)
    for x, z, y, t in ((42, 47, 7, 40), (31, 38, 7.4, -30), (55, 35, 7.4, 25)):
        o = c.at(x, top - y, z); w = rot(-58, t, 0) @ np.array([0, 0, 1.])
        for s, r, shade in ((.7, 3.5, '#4f8f3a'), (1, 2.9, '#e4f2bf')): c.loft('plate', [(o[0] / c.k, 100 - o[1], o[2], r, r), ((o + w * s)[0] / c.k, 100 - (o + w * s)[1], (o + w * s)[2], r, r)], 9, shade)
    for s in (-1, 1):
        c.loft('paws', [(43 + s * 21, 74, 6, 7, 7), (43 + s * 27, 82, 20, 6, 6), (43 + s * 26, top - 4, 31, 6, 4.4)], 7, white, pivot=(43, 78, 6)); c.ball('paws', (43 + s * 26, top - 4, 34), (6.6, 4, 6.4), white, 7, 4)
    c.save(key, [head], (36, 27, 52, 35), turn=(0, 14, 0), middle=(43, 80, 8), eyes=[(26.5, 39, 22), (43, 40, 22), (32, 46.5, 29), (32, 54, 26), (16, 18, 0), (73, 20.5, 0)], tone=1.2)


MODELS = {
    'deep-scroller': (45, spinner), 'main-character': (37, star), 'pacer': (38, dancer), 'doomscroller': (39, scroller), 'night-owl': (40, owl),
    'group-chat-mvp': (42, nerd), 'checker': (43, checker), 'night-texter': (44, texter), '3-am-regular': (41, regular), 'light-sleeper': (48, thrower), 'binge-watcher': (51, diner),
}
