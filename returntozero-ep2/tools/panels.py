#!/usr/bin/env python3
"""Find the panels on each comic page, plus a rough text score per panel, for the reader's auto-read.

usage: python3 tools/panels.py pages/ beats.json

Pages are read in name order (01.jpg, 02.jpg, ...). Output: beats.json
  {"01": [[x0, y0, x1, y1, text], ...], ...}   in page pixels.
The auto-read glides the camera from panel to panel and stays longer where text is higher.
It finds panels by their gutters: rows, then columns, that are uniform or calm (no detail).
Pages without clear gutters get one beat for the whole page, and auto-read still works.
Needs Pillow (pip install pillow).
"""
import json, os, sys
from PIL import Image

def near(a, b, t=22): return abs(a[0]-b[0]) + abs(a[1]-b[1]) + abs(a[2]-b[2]) <= t

def uniform_line(px, coords):
    vals = [px[x, y] for x, y in coords]
    ref = sorted(vals, key=lambda c: c[0] + c[1] + c[2])[len(vals) // 2]
    return sum(near(v, ref) for v in vals) / len(vals) >= 0.93

def calm(gray, coords, step):
    """mean absolute difference between neighbours along a line: low on gutters, even textured ones"""
    s = n = 0
    for (x, y), (x2, y2) in zip(coords, coords[step:]):
        s += abs(gray[x, y] - gray[x2, y2]); n += 1
    return s / max(n, 1) < 2.2

def runs(flags, start=0):
    out, s = [], None
    for i, f in enumerate(flags):
        if f and s is None: s = i
        if not f and s is not None: out.append((start + s, start + i - 1)); s = None
    if s is not None: out.append((start + s, start + len(flags) - 1))
    return out

def min_run(flags, k=5):
    out = [False] * len(flags)
    for a, b in runs(flags):
        if b - a + 1 >= k:
            for i in range(a, b + 1): out[i] = True
    return out

def analyse(path):
    im = Image.open(path).convert('RGB'); px = im.load(); gray = im.convert('L').load()
    W, H = im.size
    # rows that are gutters: uniform, or calm, across the page width; at least 5 px tall
    gut_row = min_run([uniform_line(px, [(x, y) for x in range(8, W - 8, 6)]) or
                       calm(gray, [(x, y) for x in range(60, W - 60)], 4) for y in range(H)])
    content = [(a, b) for a, b in runs([not g for g in gut_row]) if b - a >= 60]
    bands = []                                   # merge bands split by thin calm rows inside art
    for a, b in content:
        if bands and a - bands[-1][1] < 10: bands[-1] = (bands[-1][0], b)
        else: bands.append((a, b))
    cells = []
    for a, b in bands:
        if b - a < 110: continue                 # title strips ride along with the next beat
        ys = range(a + 4, b - 4, 5)
        gut_col = min_run([uniform_line(px, [(x, y) for y in ys]) or
                           calm(gray, [(x, y) for y in range(a + 4, b - 4)], 4) for x in range(W)])
        cols = [(c0, c1) for c0, c1 in runs([not g for g in gut_col]) if c1 - c0 >= 140]
        if len(cols) <= 1:
            cols = [(min(c[0] for c in cols), max(c[1] for c in cols))] if cols else [(0, W - 1)]
        for c0, c1 in cols:
            n = t = 0                            # text score: share of near-white pixels (balloons, captions)
            for y in range(a, b, 4):
                for x in range(c0, c1, 4):
                    r, g, bl = px[x, y]; n += 1
                    if r > 228 and g > 228 and bl > 228: t += 1
            cells.append([c0, a, c1 + 1, b + 1, round(t / max(n, 1), 3)])
    return cells or [[0, 0, W, H, 0.1]]

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    files = sorted(f for f in os.listdir(src) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')))
    beats = {}
    for i, f in enumerate(files):
        key = f'{i + 1:02d}'
        beats[key] = analyse(os.path.join(src, f))
        print(f, len(beats[key]), 'panels', flush=True)
    json.dump(beats, open(out, 'w'), separators=(',', ':'))
    print('wrote', out)
