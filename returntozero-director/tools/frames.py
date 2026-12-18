# Render what a screen shows for each camera shot on one page, replicating viewer.js layout()+planBase().
# usage: frames.py beats.json pagesdir page out.jpg [VW VH]
import sys, json
from PIL import Image, ImageDraw
beats_path, pages_dir, page, out = sys.argv[1:5]
VW, VH = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (390, 844)
import os
PW, READ = int(os.environ.get("PW", 1120)), 0.56
sFit = min(VW, 820) / PW
clamp = lambda v, a, b: max(a, min(b, v))
lerp = lambda a, b, t: a + (b - a) * t
raw = json.load(open(beats_path))[page]
img = Image.open(f"{pages_dir}/{page}.jpg").convert('RGB'); PH = img.size[1]
beats = []
for b in raw:
    d = dict(x0=b[0], y0=b[1], x1=b[2], y1=b[3], text=b[4], slide=(b[5] if len(b) > 5 else None), pace=(b[6] if len(b) > 6 and b[6] else 1), fx=(b[7] if len(b) > 7 else ''))
    beats.append(d)
shots = []
for i, b in enumerate(beats):
    w, h = b['x1']-b['x0'], b['y1']-b['y0']
    sCell = min(VW*0.94/w, VH*0.9/h); sW = VW*0.96/w
    b['id'] = str(i+1)
    if b['slide'] or sCell >= READ or sCell >= sFit*1.9: shots.append(dict(b)); continue
    if sW >= READ: shots.append(dict(b, minS=READ)); continue
    sc = min(READ, sFit*2.4); Vw, Vh = VW*0.96/sc, VH*0.86/sc
    cols, rows = -(-int(w*1000)//int(Vw*1000)), -(-int(h*1000)//int(Vh*1000))
    import math; cols, rows = math.ceil(w/Vw), math.ceil(h/Vh); n = cols*rows; k = 0
    for r in range(rows):
        cy = (b['y0']+b['y1'])/2 if rows == 1 else lerp(b['y0']+Vh/2, b['y1']-Vh/2, r/(rows-1))
        for c in range(cols):
            cx = (b['x0']+b['x1'])/2 if cols == 1 else lerp(b['x0']+Vw/2, b['x1']-Vw/2, c/(cols-1))
            k += 1
            shots.append(dict(x0=cx-Vw/2, x1=cx+Vw/2, y0=cy-Vh/2, y1=cy+Vh/2, text=b['text']/n*1.6, minS=sc, sub=True, slide=None, pace=b['pace'], fx=b['fx'], id=f"{i+1}.{k}"))
def cv(cx, cy, s):
    hw = VW/2/s
    cx = PW/2 if hw*2 >= PW else clamp(cx, hw, PW-hw)
    return (cx, cy, s)
def plan(b):
    if b['slide']:
        sl = b['slide']
        fit = lambda r, hi: clamp(min(VW*0.94/(r[2]-r[0]), VH*0.9/(r[3]-r[1])), sFit*0.95, hi)
        sA = fit((b['x0'], b['y0'], b['x1'], b['y1']), max(sFit*3.2, 0.9)); sB = fit(sl, max(sFit*2.0, 0.56))
        return [((b['x0']+b['x1'])/2, (b['y0']+b['y1'])/2, sA), cv((sl[0]+sl[2])/2, (sl[1]+sl[3])/2, sB)], 'slide'
    w, h = b['x1']-b['x0'], b['y1']-b['y0']; cx = (b['x0']+b['x1'])/2; m = b.get('minS', 0)
    s = clamp(min(VW*0.94/w, VH*0.9/h), max(sFit*0.95, m), max(sFit*2.0, m))
    if h*s > VH*0.92:
        s = clamp(VW*0.96/w, max(sFit*0.95, m), max(sFit*1.6, m))
        a = b['y0'] + VH/2/s - 24/s; z = max(a, b['y1'] - VH/2/s + 24/s)
        return [cv(cx, a, s), cv(cx, z, s)], 'pan'
    return [cv(cx, (b['y0']+b['y1'])/2, s)], ('sub' if b.get('sub') else 'hold')
TW, TH = 180, int(180*VH/VW)
def frame(cx, cy, s):
    hw, hh = VW/2/s, VH/2/s
    box = (int(cx-hw), int(cy-hh), int(cx+hw), int(cy+hh))
    f = Image.new('RGB', (box[2]-box[0], box[3]-box[1]), (12, 10, 20))
    f.paste(img.crop((max(0, box[0]), max(0, box[1]), min(PW, box[2]), min(PH, box[3]))), (max(0, -box[0]), max(0, -box[1])))
    return f.resize((TW, TH))
import numpy as np
from PIL import ImageChops
def fxsim(t, fx):
    a = np.asarray(t).astype(np.float32) / 255; H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]; r = np.sqrt(((xx - W/2)/(W/2))**2 + ((yy - H/2)/(H/2))**2) / 1.414
    def soft(a, col, op):
        c = np.array(col, np.float32)/255; sl = np.where(c < .5, 2*a*c + a*a*(1-2*c), 2*a*(1-c) + np.sqrt(a)*(2*c-1)); return a*(1-op) + sl*op
    if 'x' in fx: g = a.mean(2, keepdims=True); a = a*.35 + g*.65; a = a * np.array([1.05, .98, .85])
    if 'w' in fx: a = soft(a, (255,150,60), .5)
    if 'c' in fx: a = soft(a, (50,100,255), .45)
    if 'v' in fx: a = soft(a, (150,60,255), .45)
    if 'g' in fx: m = np.clip(1 - r/0.8, 0, 1)[..., None] * .4; a = 1 - (1-a)*(1 - m*np.array([1, .84, .47]))
    if 'd' in fx: m = np.clip((r-.38)/.62, 0, 1)[..., None] * .85 * .9; a = a*(1-m)
    if 'r' in fx: m = np.clip((r-.35)/.65, 0, 1)[..., None] * .55; a = a*(1-m) + a*np.array([.82, 0, .12])*m
    return Image.fromarray((np.clip(a, 0, 1)*255).astype(np.uint8))
tiles = []
for b in shots:
    views, kind = plan(b)
    for j, v in enumerate(views):
        t = fxsim(frame(*v), b.get('fx', '')); d = ImageDraw.Draw(t)
        lab = f"{b['id']}{'ab'[j] if len(views) > 1 else ''} {kind} {v[2]/sFit:.1f}x {b.get('fx','')}"
        d.rectangle([0, 0, 110, 14], fill=(0, 0, 0)); d.text((3, 1), lab, fill=(255, 255, 0))
        tiles.append(t)
cols = 7; rows = (len(tiles)+cols-1)//cols
sheet = Image.new('RGB', (cols*(TW+4), rows*(TH+4)), 'white')
for k, t in enumerate(tiles): sheet.paste(t, ((k % cols)*(TW+4), (k//cols)*(TH+4)))
sheet.save(out, quality=85)
print(out, len(raw), 'beats ->', len(shots), 'shots,', len(tiles), 'frames')
