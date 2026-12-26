"""The cats themselves. Outlines are percent of each picture, read off by eye; see build.py for the tools.
Fur is the picture itself. Whatever a cat holds or wears is a solid of its own, so it can move and turn."""
INK, CREAM, GOLD = '#2b2b2e', '#ecdfba', '#dc9f22'


def oval(cx, cy, rx, ry, n=12): return [(cx + rx * math.cos(math.tau * i / n), cy + ry * math.sin(math.tau * i / n)) for i in range(n)]


def base(c, head, ears, body, feet=(), arms={}, eyes=(), nose=(50, 45), wipe=(), fur=(30, 60, 40, 70), tail=None, deep=17, chest=14, shut=None):
    """The part every cat has: a boxy head, two ears, a body cut flat at the floor, feet, arms and eyelids."""
    c.wipe(*wipe)
    rear = c.patch(fur)
    c.puff('body', body, chest, chest, z=-3, cell=13, reach=11, stand=True, free=True, fur='cover', rear=rear)
    for foot in feet:
        # Blocks that stick out under the body, wearing the paw from the picture.
        (x0, y0), (x1, y1) = np.min(foot, 0), np.max(foot, 0)
        c.box('body', ((x0 + x1) / 2, (y0 + y1) / 2, chest - 6), ((x1 - x0) * c.k * .94, y1 - y0, 13), None)
    for name, (outline, pivot, z) in arms.items(): c.puff(name, outline, 7, 8.5, z=z, cell=8, reach=6, free=True, pivot=(*pivot, z))
    mid = sum(x for x, _ in head) / len(head); low = max(y for _, y in head)
    c.puff('head', head, deep, deep - 1, z=1, cell=10, reach=11, free=True, bumps=[(*nose, 7, 3)], pivot=(mid, low - 4, 0), power=2.4)
    for name, (tip, a, b, *more) in zip(('ear-left', 'ear-right'), ears):
        # The base runs on inside the head, so that no gap opens when the ear turns.
        root = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); inside = lambda p: (p[0] + (root[0] - tip[0]) * .22, p[1] + (root[1] - tip[1]) * .22)
        c.puff(name, [tip, a, *more, inside(a), inside(b), b], 6, 7, z=4, cell=9, reach=5, free=True, pivot=(*root, 3), parent='head', rear=rear, inset=.9)
    for i, (x, y, rx, ry) in enumerate(eyes):
        # An eyelid wears the fur from right above the eye. It has no size until the cat blinks.
        above = lambda p, back=False, x=x, y=y, rx=rx, ry=ry: ['front', x + (p[0] / c.k - x) * .8, y - ry * 1.55 + (100 - p[1] - y) * .35]
        z = deep + 1; at = (x, y, z)
        c.puff(f'lid{i}', oval(x, y, rx, ry), 2.2, 1, z=z, cell=6, reach=2, free=True, inset=0, fur=above, pivot=at, parent='head')
        c.loft(f'lid{i}', [(x + rx * .86 * s, y + ry * (.62 - .3 * s * s), z + 2.3, .55, .55) for s in (-1, -.5, 0, .5, 1)], 5, INK, parent='head')
    if tail:
        x, y, r = tail
        c.loft('tail', [(x, y, -chest, r, r), (x + 3, y - 3, -chest - 12, r, r), (x + 7, y - 12, -chest - 20, r * .9, r * .9), (x + 8, y - 22, -chest - 19, r * .4, r * .4)], 6, rear, pivot=(x, y, -chest))


def reach(c, name, start, end, r, fur, bend=0):
    """An arm from the shoulder to whatever is in the paw."""
    mid = tuple((a + b) / 2 for a, b in zip(start, end)); c.loft(name, [(*start, r, r), (mid[0], mid[1] + bend, mid[2], r * 1.05, r * 1.05), (*end, r * .95, r * .95)], 6, fur)


def frame(c, at, turn):
    """Places things on a tilted object: spot(x, y, z) in its own units."""
    R, o = rot(*turn), c.at(*at)
    return lambda x, y, z: (lambda p: (p[0] / c.k, 100 - p[1], p[2]))(o + R @ np.array([x, y, z], float))


def finish(c, key, floor, tall, middle, head, fur, eyes, nose, mouth, tips, deep=17, tone=1):
    front = deep + 1
    c.save(key, [head], fur, floor=100 - floor, tall=tall, middle=(middle, 60, 0), eyes=[(*eyes[0][:2], front), (*eyes[1][:2], front), (*nose, front + 3), (*mouth, front + 1), *[(*tip, 5) for tip in tips]], tone=tone)


def checker(c, key):
    head = [(14.2, 22), (33, 11.6), (49.5, 10.8), (65.5, 11.6), (84.6, 22), (91.6, 36), (85, 49), (80, 51), (50, 52.2), (20.4, 52), (14, 49), (7, 36)]
    eyes, nose, fur = [(29.5, 26.7, 9.4, 4.9), (67, 26.3, 9.4, 4.9)], (48.5, 38), (22, 70.5, 60, 82)
    sleeve = [(20.5, 52.6), (29, 53.5), (33, 58), (33, 69.2), (20, 69.7), (14, 65.5), (13, 62), (15, 59.5)]
    paw = [(24.3, 61.5), (25.6, 58), (29, 56.7), (31, 54.9), (33.8, 54.4), (37, 55.5), (40.5, 55.1), (43, 57), (45.6, 58.6), (46.7, 61.6), (45.6, 65), (43, 68), (37.5, 69.4), (31, 69), (26, 66.6)]
    base(c, head, [((8.5, 4.8), (33, 11.6), (14.2, 22)), ((91, 4.5), (84.6, 22), (65.5, 11.6))], [(21, 50), (80, 50), (81, 60), (83, 74), (80, 80), (74, 89.8), (61, 89.8), (57, 85.8), (39.5, 85.8), (35.5, 89.8), (23.5, 89.8), (20.5, 84), (16.3, 76), (18, 69), (20, 60)],
         [[(23.3, 83), (35.6, 83), (35.5, 89.8), (23.5, 89.8)], [(61, 83), (73.7, 83), (73.5, 89.8), (61, 89.8)]],
         {'arm-right': ([(79.5, 53.6), (73, 55), (75, 65), (81, 73), (84, 74.3), (91, 73), (94.6, 67), (93, 64), (87.5, 61)], (78.5, 56), 3)},
         eyes, nose, [oval(75.8, 67, 13.8, 10.2), oval(76, 53, 8.2, 4.6), [(72, 54), (80, 54), (80, 60), (72, 60)], sleeve, oval(36, 62, 13, 9)], fur, (50, 80, 3.4))
    # The raised arm: down from the shoulder, round the elbow and forward, so that the paw is held up in front of the chest.
    forward = lambda p: p + np.array([0, 0, 10 * min(1, max(0, (p[0] / c.k - 15) / 13)) * min(1, max(0, (47 - p[1]) / 7))])
    c.puff('arm-left', sleeve, 6, 7, z=3, cell=6, reach=5, free=True, fur='photo', place=forward, pivot=(23, 55, 3))
    c.puff('arm-left', paw, 4.5, 4, z=16, cell=4, reach=4, free=True, fur='photo', inset=.3, eps=.35)
    reach(c, 'arm-left', (28, 58.5, 0), (34, 62.5, 14), 4.6, c.patch(fur)); reach(c, 'arm-right', (77, 58, 2), (81.5, 68, 10), 5, c.patch(fur)); at = (75.8, 67, 16); spot = frame(c, at, (0, 0, 0)); disc = lambda name, z0, z1, r, shade, more=None, n=12: c.loft(name, [spot(0, 0, z0) + (r, r), spot(0, 0, z1) + (more or r,) * 2], n, shade)
    c.part('watch', (81, 68, 8), 'arm-right'); disc('watch', -3.4, 1.4, 8, '#6d757b', 8.8); disc('watch', 1.4, 2.6, 8.8, '#8b9399', 7.2); disc('watch', 2.5, 2.9, 6.8, CREAM)
    c.loft('watch', [spot(0, 7.8, -.6) + (1.6, 1.6), spot(0, 11, -.6) + (1.9, 1.9)], 6, '#b9bec2')
    ring(c, 'watch', spot(0, 13.2, -.6), 4, 2.8, .8, '#a9aeb2', 10, (90, 0, 0))
    c.prism('tick', spot(0, 0, 3.2), [(-4.1, .5), (-2.7, 1.9), (-1.1, .1), (3, 4.4), (4.4, 3.1), (-1.1, -2.6)], .7, INK, pivot=spot(0, 0, 3), parent='watch')
    finish(c, key, 89.8, 85.2, 49.5, head, fur, eyes, nose, (48.5, 45), [(8.5, 4.8), (91, 4.5)])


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


def pacer(c, key):
    head = [(19.5, 27), (35, 21.8), (50, 21.4), (62, 21.8), (77.5, 27), (77, 40), (75, 53.5), (69, 57), (50, 58.4), (27, 57), (20.5, 53.5), (21, 40)]
    eyes, nose, fur = [(39, 32, 8, 3), (64, 31.5, 6, 3)], (55, 36), (36, 64, 60, 84)
    base(c, head, [((17.4, 17.4), (35, 21.8), (19.3, 28.5)), ((79.6, 17.4), (77.6, 28.5), (62, 21.8))], [(28, 55), (67, 55), (70, 66), (70, 79), (65, 93.4), (54.6, 93.4), (51, 89), (43, 89), (39.8, 93.4), (30.6, 93.4), (24, 79), (25, 66)],
         [[(29, 86), (41.4, 86), (39.8, 93.4), (30.6, 93.4)], [(53.6, 86), (66, 86), (65, 93.4), (54.6, 93.4)]],
         {'arm-left': ([(26.5, 58.5), (33, 61), (30, 70), (25, 77.8), (18.4, 76.6), (17, 71.6)], (28, 61), 3), 'arm-right': ([(68.2, 58.5), (63, 61), (66, 71), (71, 77.8), (77, 76.6), (78.4, 71.4)], (67, 61), 3)},
         (), nose, [[(4, 27), (22.4, 28), (22.4, 53), (10, 53), (4, 45)], [(75.8, 28), (92, 27), (92, 45), (86, 53), (76, 53)]], fur, (48, 84, 3.4))
    arc = [(12.5, 36), (13.5, 29), (17.5, 21.5), (25, 15), (36, 11.4), (48, 10.6), (60, 11.4), (71, 15), (79, 21.5), (83, 29), (84, 36)]
    c.loft('phones', [(x, y, 0, 1.9, 4) for x, y in arc], 6, INK, pivot=(48, 40, 0), parent='head')
    c.loft('phones', [(x, y + 1.7, 0, 1.2, 3.2) for x, y in arc[2:9]], 5, '#47474b', parent='head')
    for x, s in ((14, -1), (82.5, 1)):
        k = s / c.k
        c.loft('phones', [(x - k * 6.4, 40.5, 1, 10.6, 10.6), (x - k * 5, 40.5, 1, 11.8, 11.8), (x - k * .6, 40.5, 1, 11.8, 11.8), (x + k * .4, 40.5, 1, 10.8, 10.8)], 8, '#3b3b3f', parent='head')
        c.loft('phones', [(x + k * .4, 40.5, 1, 10.4, 10.4), (x + k * 4.4, 40.5, 1, 9.6, 9.6), (x + k * 6.6, 40.5, 1, 6, 6)], 8, INK, parent='head')
    # The notes it sings.
    a, b = '#d9ad2c', '#c9302c'; at = (13, 10, 8)
    for x, y in ((8, 15.4), (17, 12.6)): c.ball('note0', (x, y, 8), (3.3, 2.9, 2.4), a, 6, 4, pivot=at)
    for x, y in ((10.4, 10.2), (19.2, 7.6)): c.box('note0', (x, y, 8), (1.5, 11, 1.8), a, (0, 0, 4))
    c.box('note0', (14, 5.4, 8), (9.4, 3, 1.9), a, (0, 0, 14))
    at = (86, 12, 8); c.ball('note1', (83.5, 15.2, 8), (3.2, 2.8, 2.4), b, 6, 4, pivot=at); c.box('note1', (86.4, 9.6, 8), (1.5, 11.6, 1.8), b, (0, 0, -8)); c.box('note1', (89.8, 6.8, 8), (6.6, 2.8, 1.9), b, (0, 0, -24))
    finish(c, key, 93.4, 82, 48, head, fur, eyes, nose, (55, 49), [(17.4, 17.4), (79.6, 17.4)])


def owl(c, key):
    head = [(13.8, 23), (29, 14.2), (42, 13.9), (54, 14.2), (68.2, 23), (72.8, 36), (68.6, 47), (65, 49.4), (55, 51.8), (40, 52.4), (27, 51.6), (15, 48.6), (12.4, 47), (8.3, 38)]
    eyes, nose, fur = [(23, 29, 6.6, 4.4), (54, 29, 7, 4.4)], (34.5, 39), (29, 15.4, 38, 20)
    base(c, head, [((11.6, 7.8), (29, 14.2), (13.8, 23.4)), ((71.2, 7), (68.2, 23.4), (54, 14.2))], [(24, 49), (57, 49), (60, 64), (66, 78), (58.6, 91.5), (56.8, 93.2), (48.4, 93.2), (45, 88.6), (37, 88.6), (33.8, 93.2), (25.4, 93.2), (23.4, 90), (16, 77), (22, 66)],
         [[(26, 85.4), (35.6, 85.8), (33.8, 93.2), (25.4, 93.2)], [(47.4, 85.6), (57, 85.4), (56.8, 93.2), (48.4, 93.2)]], {}, eyes, nose,
         [[(15, 50), (28.5, 52.6), (24, 66), (15, 79), (6, 84), (6, 60)], [(66, 50), (54, 52.6), (58, 66), (67, 80), (77, 84), (77, 60)]], (30, 58, 52, 84), (41, 86, 3))
    wings = {'wing-left': [(16.4, 50), (27.6, 52.6), (24, 64), (20.4, 72), (15, 77.6), (11, 83), (9, 79), (7.8, 70), (7.8, 62)], 'wing-right': [(64.6, 50), (55.2, 52.6), (58, 63), (62, 73), (66.6, 78.6), (70.4, 83), (73, 78), (75, 68), (74.6, 61.4), (70, 55.6)]}
    for name, outline in wings.items(): c.puff(name, outline, 3.6, 3.4, z=6, cell=8, reach=4, free=True, fur='photo', pivot=(21.5 if name == 'wing-left' else 60.5, 53, 6))
    c.puff('moon', [(72, 3), (95, 3), (95, 26), (72, 26)], 4, 4, z=4, cell=7, reach=5, fur='photo', pivot=(85, 15, 4), inset=.9)
    c.puff('star', [(75, 27), (93, 27), (93, 41), (75, 41)], 3, 3, z=8, cell=5, reach=4, fur='photo', pivot=(83.8, 34.5, 8), inset=.9)
    finish(c, key, 93.2, 86, 41, head, fur, eyes, nose, (35, 45), [(11.6, 7.8), (71.2, 7)])


def regular(c, key):
    head = [(10.6, 27), (26, 15.2), (38, 13.8), (50, 15.2), (63.4, 26), (68.2, 39), (65.2, 54), (60, 57.6), (48, 60), (30, 60.2), (15, 58.2), (9, 54.6), (5.4, 42)]
    eyes, nose, fur = [(20, 29.5, 6.4, 5.4), (51, 28, 8, 4.8)], (35.5, 38), (8, 64, 17, 74)
    base(c, head, [((7, 6.8), (26, 15.2), (10.6, 27)), ((66.6, 5.8), (63.4, 26), (49.8, 15.2))], [(18, 56), (57, 56), (59, 68), (59, 79), (54.4, 93.8), (45.4, 93.8), (42, 90), (31, 90), (28, 93.8), (19.2, 93.8), (14, 79), (16, 68)],
         [[(18.8, 87), (27.4, 87), (28, 93.8), (19.2, 93.8)], [(45.2, 87), (54, 87), (54.4, 93.8), (45.4, 93.8)]],
         {'arm-left': ([(15, 59.6), (21.4, 61), (18, 72), (13, 78.4), (8.4, 77), (6.4, 73.6)], (17.6, 62), 3), 'arm-right': ([(58, 59.6), (52, 61), (55, 71), (60, 78.4), (65, 77), (67.4, 73.6)], (55.8, 62), 3)},
         eyes, nose, [[(61, 50), (99, 50), (99, 96), (61, 96)]], (6, 62, 16, 74), (37, 85, 3.8))
    c.puff('tongue', [(31.4, 51), (35, 48.6), (40.6, 49.4), (41, 53), (38, 55), (33, 55)], 2.4, 1, z=17, cell=5, reach=2, free=True, pivot=(37, 49, 17), parent='head', fur='photo')
    # An alarm clock that says three.
    at = (79, 76.6, 12); face = (0, -10, 0); spot = frame(c, at, face); disc = lambda z0, z1, r, shade, more=None: c.loft('clock', [spot(0, 0, z0) + (r, r), spot(0, 0, z1) + (more or r,) * 2], 8, shade, start=math.pi / 8)
    c.part('clock', (79, 93.8, 12)); disc(-6, 4, 16.6, '#a42c27'); disc(4, 5.4, 16.6, '#b8332d', 14.4); disc(5.2, 5.6, 13.4, CREAM)
    for i in range(12):
        a = math.tau * i / 12; big = i % 3 == 0; c.box('clock', spot(10.9 * math.sin(a), 10.9 * math.cos(a), 5.9), (1.7, 2.6 if big else 1.8, .6), INK, (0, face[1], -math.degrees(a)))
    c.box('minute', spot(0, 4.6, 6.4), (1.7, 11, .7), INK, face, pivot=spot(0, 0, 6.4), parent='clock'); c.box('clock', spot(4, 0, 6.4), (8.6, 1.7, .7), INK, face)
    for s in (-1, 1):
        c.ball('clock', spot(s * 10, 16.4, -1), (6, 4.7, 5.4), '#d7a62d', 8, 4, turn=(0, face[1], -s * 34)); c.loft('clock', [spot(s * 8.4, -12, -1) + (2.6, 3), spot(s * 10.6, -17.2, -1) + (3, 3)], 4, '#857872')
    c.box('hammer', spot(0, 19.4, -1), (1.8, 8, 1.8), '#857872', face, pivot=spot(0, 16, -1), parent='clock'); c.box('hammer', spot(0, 23.4, -1), (5, 4, 4), '#978a83', face, parent='clock')
    finish(c, key, 93.8, 88, 37, head, fur, eyes, nose, (36, 51), [(7, 6.8), (66.6, 5.8)])


def scroller(c, key):
    head = [(14, 22), (29, 12), (45, 10.6), (59, 12), (72.6, 21), (76.2, 33), (74.4, 49), (66, 53.6), (58, 54.8), (45, 55), (21, 53), (14.8, 49.6), (11.2, 34)]
    eyes, nose, fur = [(28.5, 37.5, 8.6, 5.2), (61.5, 37.5, 8.2, 5.2)], (46, 50), (33, 12, 57, 18)
    base(c, head, [((8.6, 6.8), (29, 12), (13.8, 22.4)), ((77.4, 6.8), (72.6, 21), (59, 12))], [(23, 51), (67, 51), (71, 64), (72, 76), (65.4, 93.8), (55.6, 93.8), (50, 88), (40, 88), (35.6, 93.8), (25.6, 93.8), (17, 77), (21, 64)],
         [[(24.6, 87), (37, 87), (35.6, 93.8), (25.6, 93.8)], [(54.4, 87), (66.6, 87), (65.4, 93.8), (55.6, 93.8)]],
         {'arm-left': ([(19.8, 54.2), (26, 55.4), (24, 65), (20, 73), (15, 76.6), (8.6, 74.4), (7.4, 71)], (22, 57), 3), 'arm-right': ([(66.6, 54), (61, 56), (65, 66), (74, 76), (84, 76), (89, 73), (89, 67.5), (79, 60)], (66, 57), 5)},
         eyes, nose, [[(47, 80), (61, 43), (90, 43), (96, 52), (80, 90), (52, 90)]], (12, 58, 19, 72), (45, 84, 3.4))
    lean = (-4, -8, -17); at = (71.4, 66.6, 22); spot = frame(c, at, lean); w, h, e = 10.6, 20.4, 3.4
    c.prism('phone', at, [(-w + e, h), (w - e, h), (w, h - e), (w, -h + e), (w - e, -h), (-w + e, -h), (-w, -h + e), (-w, h - e)], 3.6, '#37373a', lean, pivot=spot(4, -4, -6), parent='arm-right')
    for y in (18, -18): c.box('phone', spot(0, y, 2), (5, 1, .4), INK, lean, parent='arm-right')
    c.box('phone', spot(0, 0, 1.9), (15.6, 31.4, .5), '#22222a', lean, parent='arm-right')
    for i, shade in enumerate(('#d8393b', '#2f6fd8', '#d8393b', '#2f6fd8')):
        y = 10.4 - i * 10.4; c.box(f'post{i}', spot(0, y, 2.5), (15, 9.8, .6), shade, lean, pivot=spot(0, y, 2.4), parent='phone')
        for dy, wide in ((2, 10), (-1.8, 8)): c.box(f'post{i}', spot(wide / 2 - 5.6, y + dy, 2.95), (wide, 1.5, .4), '#e9d5d3' if i % 2 == 0 else '#cfdcf3', lean)
    c.ball('badge', spot(7.6, 16.6, 3), 3, '#e0322f', 7, 5, pivot=spot(7.6, 16.6, 2), parent='phone')
    c.puff('arm-right', [(77.4, 66), (87, 65.8), (89.4, 68), (88.4, 73.6), (84, 76.2), (76.6, 73.6)], 5, 4, z=25, cell=7, reach=4, free=True, fur=c.patch((9, 60, 19, 72)))
    reach(c, 'arm-right', (68, 60, 2), (86, 70.6, 21), 5, c.patch((9, 60, 19, 72)), 3)
    finish(c, key, 93.8, 87, 44, head, (33, 12, 57, 18), eyes, nose, (46, 53.6), [(8.6, 6.8), (77.4, 6.8)])


def diner(c, key):
    head = [(21, 18.4), (28, 12.4), (38, 10.8), (49.6, 17.6), (55.6, 22), (59.2, 30), (56.4, 40), (50, 44.6), (44, 46.6), (33, 49.2), (22, 45), (17.6, 42.4), (16.6, 37), (20, 26)]
    eyes, nose, fur = [(36, 28, 4.4, 3.8), (50.3, 21.2, 3.8, 3.6)], (47.6, 28), (20, 58, 30, 68)
    base(c, head, [((11.8, 19), (21.4, 18.4), (17, 35.6), (25.6, 23.4), (22.4, 30)), ((46.6, 5.2), (50, 17), (38, 10.8))], [(21, 46), (33, 48), (46, 46), (50, 55), (55, 62), (55, 70), (57, 80), (56, 87.4), (46, 87.4), (38, 87.6), (25, 87.6), (16.6, 87), (14.8, 77), (13, 67), (16, 57)], (),
         {'paw': ([(46.2, 43.4), (50, 38.8), (53.6, 39.6), (59.6, 53), (56.6, 61.6), (54, 65), (49.6, 60), (47.4, 50)], (54.5, 61), 13)},
         eyes, nose, (), fur, None, 18, 17)
    for outline, z in (([(25, 69), (34, 68.6), (36.6, 80), (37.4, 91.6), (28.6, 92.4), (25.6, 90), (23.6, 78), (22, 72)], 10), ([(46.6, 81), (57.2, 80.4), (57, 86.4), (50, 87.8), (46.4, 86.6)], 10)): c.puff('body', outline, 8, 6, z=z, cell=8, reach=6, free=True, stand=True, power=2.6)
    reach(c, 'paw', (50, 62, 4), (55, 58, 13), 6, c.patch(fur))
    c.puff('tail', [(5.4, 83.4), (13.6, 78.4), (17.6, 82), (16.6, 87), (9, 88), (5.4, 87.4)], 5, 5, z=-5, cell=7, reach=5, free=True, fur='photo', pivot=(16, 84, -5))
    # Popcorn: a square bucket seen from its corner, striped on every side.
    top, low = c.at(77, 64.6, 14), c.at(77, 88, 14); turn = rot(0, 38, 0)
    corner = lambda o, half, i: o + turn @ np.array([(-1, 1, 1, -1)[i % 4] * half, 0, (1, 1, -1, -1)[i % 4] * half])
    for side in range(4):
        a, b, d, e = corner(low, 9.2, side), corner(low, 9.2, side + 1), corner(top, 12, side), corner(top, 12, side + 1)
        for i in range(5):
            f, g = i / 5, (i + 1) / 5; quad = [a + (b - a) * f, a + (b - a) * g, d + (e - d) * f, d + (e - d) * g]
            c.add('bucket', quad, [paint(('#7e2023', '#dccdb6')[i % 2])] * 4, [[0, 1, 2], [1, 3, 2]], pivot=(77, 88, 14))
    c.add('bucket', [corner(top, 11.6, i) - [0, 1, 0] for i in range(4)], [paint('#a5803f')] * 4, [[0, 1, 2], [0, 2, 3]])
    rng = np.random.default_rng(4)
    heap = [(x, 0, z) for x in (-6.4, 0, 6.4) for z in (-6.4, 0, 6.4)] + [(-3.4, 4.6, 3), (3.6, 4.8, 2.4), (.4, 5, -4), (-4.8, 4, -3), (.6, 8.6, .4)]
    for i, (x, y, z) in enumerate(heap):
        p = top + turn @ np.array([x, y + 1.6, z]); name = {9: 'pop0', 10: 'pop1', 13: 'pop2'}.get(i, 'bucket'); at = (p[0] / c.k, 100 - p[1], p[2])
        c.ball(name, at, tuple(rng.uniform(3.7, 4.5, 3)), ('#e8cb8a', '#dfbb72', '#efd9a3')[i % 3], 5, 4, turn=tuple(rng.uniform(-40, 40, 3)), pivot=at)
    lean = (-62, 34, 0); at = (85.6, 87.6, 30); spot = frame(c, at, lean)
    c.box('remote', at, (12, 24, 4.4), '#3d3e42', lean, pivot=at); c.box('remote', spot(0, 8, 2.5), (7.6, 2.4, 1), '#b8332d', lean)
    for x in (-2.6, 2.6):
        for y in (2.6, -2.2, -7): c.box('remote', spot(x, y, 2.6), (3.4, 2.8, 1.2), '#a9a9ad', lean)
    finish(c, key, 92.4, 87, 45, head, fur, eyes, nose, (49, 32.4), [(11.8, 19), (46.6, 5.2)], 18)


def texter(c, key):
    head = [(24.6, 25), (41, 15.6), (55, 14.4), (70, 15.6), (86, 24.6), (90.2, 38), (86.4, 52), (80, 55), (65, 57.4), (56, 58), (38, 57), (27, 54), (20.8, 39)]
    eyes, nose, fur = [(39, 28, 8, 3), (73.5, 28, 8, 3)], (57, 38), (72, 62, 78, 76)
    base(c, head, [((20, 6.8), (41, 15.6), (24.4, 25.4)), ((90.6, 6.8), (86.2, 25), (70, 15.6))], [(36, 55), (79, 55), (82.6, 67), (84, 78), (77.4, 93.8), (67.4, 93.8), (63, 89), (50, 89), (45.6, 93.8), (36, 93.8), (29.4, 80), (33, 68)],
         [[(35.4, 87), (46, 87), (45.6, 93.8), (36, 93.8)], [(67, 87), (77.8, 87), (77.4, 93.8), (67.4, 93.8)]],
         {'arm-left': ([(32, 57), (38, 58.6), (35, 68), (28, 77.6), (15, 78), (9.6, 75), (8.8, 71), (14, 67), (24, 66)], (35, 60), 5), 'arm-right': ([(80.4, 57), (75, 59.4), (79, 69), (84, 77), (89, 77.8), (93, 73)], (79, 60), 3)},
         (), nose, [[(3, 41), (17, 41), (26, 49), (35, 77), (14, 83), (5, 60)], [(47, 46), (68, 46), (69, 56), (60, 61), (49, 58)]], fur, (57, 84, 3.6))
    lean = (-4, 12, 15); at = (19.6, 65.4, 15); spot = frame(c, at, lean); pink = '#d8748a'
    c.box('phone', at, (14, 28.6, 5), pink, lean, pivot=spot(0, -8, -4), parent='arm-left'); c.box('phone', spot(0, 0, 2.6), (12.4, 27, .8), '#e9dfd4', lean, parent='arm-left')
    c.loft('phone', [spot(-4.4, 14, -.4) + (2, 2), spot(-4.4, 21.4, -.4) + (1.7, 1.7)], 6, pink, parent='arm-left')
    c.box('phone', spot(0, 6.6, 3.1), (10, 11, .5), '#86cbe4!', lean, parent='arm-left')
    for i in range(9): c.box('phone', spot(-3.8 + i % 3 * 3.8, -2.6 - i // 3 * 3.9, 3.4), (3, 3, 1), '#fbf6ee', lean, parent='arm-left')
    for i, (x, y) in enumerate(((1, 9.2), (-1, 4.2))):
        c.prism(f'text{i}', spot(x, y, 3.6), [(-3, 1.8), (3, 1.8), (3.8, 1), (3.8, -1), (3, -1.8), (-1.6, -1.8), (-3.4, -2.8), (-3, -1.6), (-3.8, -1), (-3.8, 1)], .6, '#2a6cab', lean, pivot=spot(x, y, 3.6), parent='phone')
        for dx in (-1.7, 0, 1.7): c.box(f'text{i}', spot(x + dx, y, 4), (.8, .8, .4), '#ffffff', lean)
    c.puff('arm-left', [(8.6, 70.6), (13, 69.4), (16.6, 73), (16.4, 78.4), (11, 76.4)], 5, 4, z=16, cell=6, reach=4, free=True, fur=c.patch((78, 64, 84, 74)))
    reach(c, 'arm-left', (34, 61, 1), (17, 74, 10), 5, c.patch(fur), 2)
    c.puff('tongue', [(49, 47.6), (57, 46), (65.6, 47.6), (66.6, 52), (64.4, 56.6), (60.6, 58.6), (55, 57.8), (50.4, 55.4), (48.8, 50)], 3.6, 1, z=17, cell=5, reach=4, free=True, fur='photo', pivot=(57.4, 47, 17), parent='head')
    finish(c, key, 93.8, 87, 56, head, fur, eyes, nose, (57, 46), [(20, 6.8), (90.6, 6.8)])


def thrower(c, key):
    head = [(25, 38), (27, 33), (31, 28.4), (36.6, 24.8), (45, 22.8), (58, 21.8), (65.4, 26.4), (70.6, 37), (69, 45), (65, 49), (55, 49.6), (40, 48.4), (31, 45.4), (26, 41)]
    eyes, nose, fur = [(47, 31, 5.8, 4.4), (66, 31, 3.4, 4.4)], (62, 37.4), (26, 66, 48, 82)
    c.photo = c.img
    base(c, head, (), [(28, 45), (50, 47), (65, 47), (71.4, 62), (69, 71), (66, 80), (64.4, 88), (61.4, 92.6), (54, 92.6), (51, 90), (39, 90), (36.4, 92.6), (29.6, 92.6), (23, 82), (21, 68), (24, 58), (24, 50)],
         [[(28.6, 88), (39, 88), (36.4, 92.6), (29.6, 92.6)], [(51.6, 88), (63, 88), (61.4, 92.6), (54, 92.6)]],
         {'arm': ([(6, 42), (7, 38.6), (10.4, 37), (16, 37.4), (22, 40), (29, 45.6), (28, 50), (21.6, 50.4), (14, 46.4), (7, 44)], (26.5, 47.5), 8), 'arm-right': ([(53.8, 65), (57.4, 60.6), (63, 59), (69, 61), (71, 65.6), (66, 69.4), (59, 71.8), (53.8, 69.2)], (69, 63), 12)},
         eyes, nose, [[(62, 71), (72, 69.4), (99, 64), (99, 98), (65, 98)]], fur, (46, 84, 3.8))
    # Its ears are in the air in the picture. Here they stand on the head, until it throws them.
    for name, outline, foot, turn, to in (('ear-left', [(25.6, 5.6), (33, 10), (36.8, 18.2), (28, 18), (20.6, 16.4)], (28.6, 17.6), 6, (34.5, 27.5)), ('ear-right', [(24.2, 26.4), (18, 22), (8, 19.6), (9.6, 26), (12, 32.6), (18, 30)], (10.2, 26), 80, (57.5, 24.2))):
        o, g, R = c.at(*foot), c.at(*to, 2), rot(0, 0, turn)
        c.puff(name, outline, 3.6, 3.6, cell=7, reach=4, free=True, fur='photo', rear=c.patch(fur), place=lambda p, o=o, g=g, R=R: g + R @ (p - o), pivot=(*to, 2), parent='head', inset=.9)
    c.puff('pillow', [(60, 64), (97, 64), (97, 97), (64, 97), (64, 82), (62, 72.4), (68, 70.6), (72, 69)], 8, 8, z=12, cell=9, reach=12, fur='photo', pivot=(79, 92.6, 12), inset=.9)
    c.puff('star', [(67, 12), (88, 12), (88, 32), (67, 32)], 4, 4, z=8, cell=6, reach=5, fur='photo', pivot=(78.5, 23, 8), inset=.9)
    finish(c, key, 93.4, 82, 48, head, fur, eyes, nose, (62, 42), [(33, 15), (57.5, 10)])


def tuxedo(c, key):
    head = [(17.6, 29), (20, 20), (27.6, 12.4), (40, 6), (64, 9.8), (80, 14), (83.4, 24), (78.4, 38.6), (68.6, 46.4), (57, 48), (45, 48), (34, 45.4), (25.8, 40.4)]
    eyes, nose, fur = [(43, 35, 6, 4.6), (75.4, 33, 4, 5)], (57, 43), (28, 56, 34, 64)
    base(c, head, [((7, 18.8), (27.6, 12), (17.4, 29)), ((92, 8.6), (83.4, 24), (66, 9.8))], [(34, 45), (68, 45), (74, 56), (75, 62), (72.6, 67), (74, 74), (74, 86), (66, 86), (60, 83), (48, 83), (41, 86), (33, 86), (28, 78), (31, 68), (27, 65), (27, 57.5)], (), {}, eyes, nose,
         [[(43, 47.6), (67, 47.6), (66, 60), (64, 70), (66, 82), (82, 90), (82, 97), (58, 97), (48, 86), (46, 62)], *(PAWS := [[(37, 60), (41, 58.4), (47, 60), (47, 66), (43, 68), (37, 65.6)], [(61.6, 60), (66, 58), (71.6, 60), (71.6, 66.6), (66, 67.6), (61.6, 65)]])], fur, (50, 82, 4))
    paw, light = '#cdbfae', '#ded1c1'
    for s, x in ((-1, 35.6), (1, 71)): c.ball('body', (x, 82, 13), (5.4, 4.8, 5), paw, 7, 4)
    # The printer it holds, and the feed that never stops coming out of it. cat-moves.js runs the posts down the paper.
    c.box('printer', (55, 53.6, 22), (17.4, 9.6, 8), '#a297bd', (8, 0, 0), pivot=(55, 53, 22)); c.box('printer', (55, 48.8, 21), (18.4, 1.8, 9), '#c9c1dc', (8, 0, 0))
    for s, x in ((-1, 42.4), (1, 67)):
        c.loft(('arm-left', 'arm-right')[s > 0], [(x + s * 7, 55, 8, 5.4, 5.4), (x + s * 5, 61, 15, 5, 5), (x + s * 1.4, 63, 21, 4.4, 4.4)], 7, fur_ := c.patch(fur), pivot=(x + s * 7, 55, 8)); c.ball(('arm-left', 'arm-right')[s > 0], (x, 62.6, 24), (4.4, 4, 4.4), light, 7, 4)
    x, w = c.at(56, 0)[0], 12.6; path = [(57.4, 25.4), (72, 26.4), (82, 28.4), (85.4, 33), (86.2, 40), (86.4, 50)]
    for i, ((y0, z0), (y1, z1)) in enumerate(zip(path, path[1:])):
        a, b = c.at(0, y0, z0), c.at(0, y1, z1); n = np.cross(b - a, [1., 0, 0]); n = n / np.linalg.norm(n) * -.5
        c.shell('paper', [np.array([x + s * w / 2, 0, 0]) + p + m * n for p in (a, b) for s in (-1, 1) for m in (0, 1)], [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)], '#efeae6')
    for i, shade in enumerate(('#d99aa0', '#94abd0', '#a9cda9', '#a99bcb', '#ecb98a', '#b3b6dd')): c.box(f'post{i}', (56, 57.4, 26.3), (9, 4.8, .5), shade, pivot=(56, 57.4, 25.4))
    finish(c, key, 87, 81, 50, head, fur, eyes, nose, (57, 46.6), [(7, 18.8), (92, 8.6)], tone=.8)


def nerd(c, key):
    head = [(12, 24.6), (26, 15), (40, 14.2), (52, 15), (66.2, 24.6), (69.8, 38), (65.4, 53.6), (60, 56.4), (50, 58), (30, 58), (17.4, 56.6), (12, 54), (7.8, 38)]
    eyes, nose, fur = [(25, 32, 6, 4.6), (54.6, 32, 6, 4.6)], (40, 43), (44, 62, 56, 82)
    hand = [(18.8, 48.8), (21.4, 49), (24, 52.6), (28, 60.4), (33, 68.6), (35.4, 74), (34.6, 79.6), (30, 84), (24, 84.4), (18.8, 81.6), (16.4, 76), (15.6, 71), (18, 67.4), (20.4, 64.4), (24.6, 63), (21.4, 57), (18.6, 51.6)]
    dark = (cv2.cvtColor(c.img, cv2.COLOR_RGB2GRAY) < 62).astype(np.uint8); band = np.zeros_like(dark); cv2.fillPoly(band, [c.px([(7, 23.6), (71, 23.6), (71, 37), (66, 46), (46, 46), (43, 36), (37, 36), (34, 46), (12, 46), (7, 37)])], 1)
    for x, y in ((25, 32), (54.6, 32)): cv2.fillPoly(band, [c.px(oval(x, y, 6.6, 5.4))], 0)
    base(c, head, [((8.6, 6.8), (26, 15), (12, 24.8)), ((69, 6.8), (66.2, 24.8), (52, 15))], [(18, 56), (60, 56), (62, 67), (62, 78), (55.4, 94.6), (47.4, 94.6), (44, 90.6), (34, 90.6), (30.4, 94.6), (22, 94.6), (16.4, 78), (17, 66)],
         [[(21.8, 87), (30.4, 87), (30.4, 94.6), (22, 94.6)], [(47.2, 87), (55.8, 87), (55.4, 94.6), (47.4, 94.6)]],
         {'arm-left': ([(17.4, 58.6), (24, 60), (21, 70), (16, 77.4), (12.2, 78), (9, 74)], (20, 61), 3), 'arm-right': ([(60, 58.4), (54, 60), (58, 70), (62, 77.4), (66, 77.4), (68.6, 73)], (57.4, 61), 3)},
         eyes, nose, [cv2.dilate(dark * band, np.ones((13, 13), np.uint8)), [(16.5, 47), (22.6, 47), (30, 59.6), (37.4, 73), (36.4, 81), (31, 87), (23, 87), (16.6, 83), (13.6, 71), (22, 61), (16.6, 52)]], fur, (39, 86, 3.8))
    for i, x in enumerate((24, 55.4)):
        rim = [(x + 11.4 * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), 34.2 + 9 * math.copysign(abs(math.sin(a)) ** .8, math.sin(a)), 21 - abs(x - 39.7 + 11 * math.cos(a)) * .1) for a in (math.tau * j / 14 for j in range(15))]
        c.loft('glasses', [(*p, 1.3, 1.3) for p in rim], 5, INK, pivot=(39.7, 34, 20), parent='head', caps=False); c.loft('glasses', [(a, b - .5, d, 1.6, 2) for a, b, d in rim[7:15]], 5, INK, parent='head')
    c.loft('glasses', [(34.6, 30, 20.6, 1.5, 1.6), (39.7, 28, 22, 1.5, 1.6), (44.8, 30, 20.6, 1.5, 1.6)], 5, INK, parent='head')
    for s in (-1, 1): c.loft('glasses', [(39.7 + s * 27, 31, 18, 1.5, 1.6), (39.7 + s * 31, 30.6, 12, 1.4, 1.5), (39.7 + s * 30, 30.6, -4, 1.3, 1.4)], 5, INK, parent='head')
    c.puff('hand', hand, 5.6, 5.6, z=19, cell=7, reach=5, free=True, fur='photo', pivot=(26, 80, 16), parent='arm-left')
    reach(c, 'arm-left', (20.6, 63, 1), (25, 77, 14), 5, c.patch(fur), 2)
    c.puff('bubble', [(70.6, 24), (94, 24), (94, 46), (70.6, 46)], 1.6, 1.6, z=6, cell=9, reach=1, eps=.5, fur='photo', pivot=(75.4, 44, 6), inset=1)
    for i, x in enumerate((77.6, 82, 86.4)): c.box(f'dot{i}', (x, 33.8, 8.4), (2.5, 2.5, 1.4), '#2d3553', pivot=(x, 33.8, 8), parent='bubble')
    finish(c, key, 94.6, 88, 39, head, fur, eyes, nose, (40, 50), [(8.6, 6.8), (69, 6.8)])


def star(c, key):
    head = [(18.6, 28), (34, 20.4), (50, 19.6), (66, 20.4), (80.4, 28), (83.6, 41), (78.4, 51.6), (72, 55), (60, 57), (50, 57.4), (36, 56.6), (25, 53.6), (15, 43)]
    eyes, nose, fur = [(33.2, 38.6, 7.4, 4.8), (65.8, 38.6, 7.4, 4.8)], (49, 47), (36, 24, 62, 31)
    base(c, head, [((14.6, 13.2), (34, 20), (18.4, 28.4)), ((86.2, 13.2), (80.6, 28.4), (65, 20))], [(29, 55), (69, 55), (69, 68), (69, 81), (66.4, 90), (64.4, 94.8), (55.6, 94.8), (52, 91), (45, 91), (41.6, 94.8), (33, 94.8), (30.6, 88), (28.4, 80), (29, 68)],
         [[(31.4, 89), (43.6, 90), (41.6, 94.8), (33, 94.8)], [(54, 90), (66.4, 89), (64.4, 94.8), (55.6, 94.8)]],
         {'arm-left': ([(31, 65.4), (36, 68), (32.6, 76), (28, 81), (22, 80.4), (20.8, 76.6), (26, 70)], (32, 67), 6), 'arm-right': ([(66.8, 65.4), (62, 68), (66, 76), (70, 81), (75.8, 80.4), (77, 76.4), (72, 70)], (65.6, 67), 6)},
         eyes, nose, [[(31, 0), (67, 0), (67, 20.6), (50, 22.6), (33, 20.6)], [(25, 55.6), (50, 58.4), (74, 55.6), (74, 61), (54, 63.6), (54, 66), (44, 66), (44, 63.6), (25, 61)], [(20, 60), (30, 62), (20, 76), (6, 96), (4, 88)], [(78, 60), (68, 62), (78, 76), (96, 96), (96, 88)]], fur, (49, 86, 3.2))
    # Crown: a ring of folded gold, tallest in front.
    top = (49.5, 21.2, 2); o = c.at(*top); n = 6; shades = ('#e0a526', '#b97d14')
    for i in range(n):
        a, b = (math.tau * (j / n) - math.pi / 2 + math.pi / n for j in (i, i + 1)); m = (a + b) / 2
        out = lambda t, r, y: o + [r * math.cos(t), y, -r * math.sin(t)]
        tall = 17.6 if i == n - 1 else 12.6
        low, mid, tip = [out(t, 11.2, 0) for t in (a, b)], [out(t, 12.4, 6.4) for t in (a, b)], out(m, 13, tall); foot = out(m, 11, -.6)
        for shade, tri in ((shades[0], (low[0], foot, tip, mid[0])), (shades[1], (foot, low[1], mid[1], tip))):
            c.add('crown', [*tri], [paint(shade)] * 4, [[0, 1, 2], [0, 2, 3]], pivot=top, parent='head'); c.add('crown', [p - (p - o) * [.05, 0, .05] for p in tri], [paint('#8a5b0d')] * 4, [[0, 2, 1], [0, 3, 2]], parent='head')
    # Cape: five flat folds from the collar to the floor.
    o = c.at(49, 94); folds = 8; rows = [(34, 15, 14), (17, 23, 20), (3, 30, 25)]; pts = []
    for y, rx, rz in rows:
        for i in range(folds + 1):
            a = math.pi * (.96 + 1.08 * i / folds); wave = 1 + (.07 if i % 2 else -.05) * (36 - y) / 34
            pts.append(o + [math.cos(a) * rx * wave, y - (1.6 if i % 2 else 0) * (36 - y) / 34, math.sin(a) * rz * wave + 2])
    for r in range(len(rows) - 1):
        for i in range(folds):
            a = r * (folds + 1) + i; quad = [pts[a], pts[a + 1], pts[a + folds + 1], pts[a + folds + 2]]
            c.add('cape', quad, [paint(('#7d1824', '#641019')[i % 2])] * 4, [[0, 1, 2], [1, 3, 2]], pivot=(49, 60, -8)); c.add('cape', [p + [0, 0, .5] for p in quad], [paint(('#5c0f18', '#4d0b13')[i % 2])] * 4, [[0, 2, 1], [1, 2, 3]])
    c.loft('body', [(49, 62.4, -2, 15.6, 14.6), (49, 57.6, -2, 16.6, 15.6), (49, 55.6, -2, 14, 13)], 12, '#d3c5ac')
    c.box('body', (49, 60.4, 14.6), (6, 6, 3), GOLD); c.box('body', (49, 60.4, 16), (4, 4, 1.6), '#efbc45')
    finish(c, key, 94.8, 82, 49.5, head, fur, eyes, nose, (49, 53), [(14.6, 13.2), (86.2, 13.2)])


MODELS = {'checker': checker, 'pacer': pacer, 'night-owl': owl, '3-am-regular': regular, 'doomscroller': scroller, 'binge-watcher': diner, 'night-texter': texter, 'light-sleeper': thrower, 'deep-scroller': tuxedo, 'group-chat-mvp': nerd, 'main-character': star}
