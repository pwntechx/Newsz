# usage: hand2json2.py HAND.txt PAGESDIR OUT.json [DBGDIR]
# line: NN item item ...   item: x0,y0,x1,y1[>ex0,ey0,ex1,ey1][@pace][#fx]  fx: ! shake ~ smooth w warm c cold v violet g gold d dark r red-pulse x faded f flash t toxic-green   (played in written order)
import sys, json, os
import numpy as np
from PIL import Image, ImageDraw
hand, pages, out = sys.argv[1:4]; dbg = sys.argv[4] if len(sys.argv) > 4 else None
import os
W, H = int(os.environ.get("PW", 1120)), int(os.environ.get("PH", 2240))
def cl(r): x0, y0, x1, y1 = r; return [max(0, min(W, x0)), max(0, min(H, y0)), max(0, min(W, x1)), max(0, min(H, y1))]
def white(img, r):
    a = np.asarray(img.crop(r).convert('L'))[::4, ::4]; return round(float((a > 228).mean()), 3)
res = {}
for line in open(hand):
    t = line.split()
    if not t: continue
    k = t[0]; img = Image.open(f'{pages}/{k}.jpg').convert('RGB'); lst = []
    for it in t[1:]:
        fx = ''
        if '#' in it: it, fx = it.split('#')
        while it[-1] in '!~': fx += it[-1]; it = it[:-1]
        pace = None
        if '@' in it: it, pc = it.split('@'); pace = float(pc)
        a, _, b = it.partition('>')
        ra = cl([int(v) for v in a.split(',')]); rb = cl([int(v) for v in b.split(',')]) if b else None
        tx = max(white(img, ra), white(img, rb)) if rb else white(img, ra)
        beat = [*ra, tx]
        if rb or pace or fx: beat.append(rb)
        if pace or fx: beat.append(pace)
        if fx: beat.append(fx)
        lst.append(beat)
    res[k] = lst
    if dbg:
        os.makedirs(dbg, exist_ok=True); im = img.copy(); d = ImageDraw.Draw(im)
        cols = ['red','lime','cyan','yellow','magenta','orange','white','blue','pink','green']
        for j, b in enumerate(lst):
            c = cols[j % len(cols)]; d.rectangle(b[:4], outline=c, width=10); d.text((b[0]+16, b[1]+12), str(j+1), fill=c, font_size=70) if hasattr(d,'text') else None
            if len(b) > 5 and b[5]: d.rectangle(b[5], outline=c, width=4); d.line([( (b[0]+b[2])/2,(b[1]+b[3])/2 ), ((b[5][0]+b[5][2])/2,(b[5][1]+b[5][3])/2)], fill=c, width=8)
        im.resize((280, 560)).save(f'{dbg}/{k}.jpg')
json.dump(res, open(out, 'w'), separators=(',', ':'))
n = len(os.listdir(pages)) ; ks = sorted(f[:2] for f in os.listdir(pages) if f.endswith('.jpg'))
print(out, len(res), 'pages', sum(len(v) for v in res.values()), 'beats', sum(1 for v in res.values() for b in v if len(b) > 5 and b[5]), 'slides; missing', [k for k in ks if k not in res])
