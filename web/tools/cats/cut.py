"""Cuts the sheet of cats into single pictures with their outlines, ready for build.py.
The Checker is not on it any more: its picture, with the paw held up, is a file of its own.

  uv run --with numpy --with opencv-python-headless --with pillow python -I tools/cats/cut.py <sheet.jpg> <photos>
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

BOXES = {
    'pacer': (435, 30, 725, 385), 'night-owl': (780, 55, 1075, 385), '3-am-regular': (60, 435, 390, 765), 'doomscroller': (435, 445, 695, 765), 'binge-watcher': (740, 440, 1105, 770),
    'night-texter': (95, 845, 355, 1165), 'light-sleeper': (410, 825, 745, 1165), 'deep-scroller': (780, 845, 1045, 1185), 'group-chat-mvp': (295, 1245, 590, 1545), 'main-character': (625, 1230, 850, 1545),
}
sheet, out = np.array(Image.open(sys.argv[1]).convert('RGB')), Path(sys.argv[2])
(out / 'm').mkdir(parents=True, exist_ok=True)
for key, (x0, y0, x1, y1) in BOXES.items():
    small = sheet[y0:y1, x0:x1]; f = 1000 / (y1 - y0)
    big = cv2.resize(small, None, fx=f, fy=f, interpolation=cv2.INTER_LANCZOS4).astype(float)
    big = np.clip(big + .7 * (big - cv2.GaussianBlur(big, (0, 0), 4)), 0, 255).astype(np.uint8)
    Image.fromarray(big).save(out / f'{key}.png')
    # The paper is a flat light grey. Whatever it can't reach from the corner is cat.
    solid = np.pad((cv2.GaussianBlur(np.abs(small.astype(int) - 246).max(2).astype(np.float32), (0, 0), .7) > 14).astype(np.uint8), 1)
    cv2.floodFill(solid, np.zeros((solid.shape[0] + 2, solid.shape[1] + 2), np.uint8), (0, 0), 2)
    cat = (solid[1:-1, 1:-1] != 2).astype(np.uint8)
    count, label, stats, _ = cv2.connectedComponentsWithStats(cat)
    for i in range(1, count):
        if stats[i, 4] < 60: cat[label == i] = 0
    mask = cv2.resize(cv2.GaussianBlur(cat.astype(np.float32), (0, 0), .8), (big.shape[1], 1000), interpolation=cv2.INTER_CUBIC) > .5
    Image.fromarray(mask.astype(np.uint8) * 255).save(out / f'm/{key}.png')
