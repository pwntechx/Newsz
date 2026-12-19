# Append a letter (A/B) right after a printed page number that sits on a plain plate.
# Keeps the original digits where they are; draws the letter in the digits' own colour ramp.
# usage: ab_append.py src out letter font x0,y0,x1,y1 [thr] [gap] [stroke] [scale]
# scale < 1 draws a smaller letter that shares the digits' baseline (for tight plates).
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, letter, font, box = sys.argv[1:6]
thr = float(sys.argv[6]) if len(sys.argv) > 6 else 90
gap = int(sys.argv[7]) if len(sys.argv) > 7 else 3
stroke = int(sys.argv[8]) if len(sys.argv) > 8 else 1
scale = float(sys.argv[9]) if len(sys.argv) > 9 else 1.0
x0, y0, x1, y1 = map(int, box.split(','))
img = Image.open(src).convert('RGB')
reg = np.asarray(img).astype(np.float32)[y0:y1, x0:x1]
lum = reg.mean(2)
core = lum > thr
ys, xs = np.nonzero(core)
gx1, gy0, gy1 = xs.max(), ys.min(), ys.max()
cap0 = gy1 - gy0 + 1
ramp = []
for r in range(gy0, gy1 + 1):
    px = reg[r][core[r]]
    ramp.append(np.median(px, 0) if len(px) else (ramp[-1] if ramp else reg[r].max(0)))
ramp = np.array(ramp)
cap = round(cap0 * scale)
S = 4
for size in range(8, 400):
    f = ImageFont.truetype(font, size * S)
    b = f.getbbox(letter)
    if b[3] - b[1] >= cap * S: break
b = f.getbbox(letter); lw = (b[2] - b[0]) // S + 1
L = Image.new('L', (lw * S + 8 * S, cap * S + 8 * S), 0)
ImageDraw.Draw(L).text((4 * S - b[0], 4 * S - b[1]), letter, font=f, fill=255)
L = L.resize((L.width // S, L.height // S), Image.LANCZOS)
col = np.zeros((L.height, L.width, 3), np.uint8)
for r in range(L.height):
    col[r] = ramp[min(max(r - 4, 0) * cap0 // max(cap, 1), len(ramp) - 1)]
lx = x0 + gx1 + 1 + gap; top = y0 + gy1 + 1 - cap
if stroke:
    St = L.filter(ImageFilter.MaxFilter(2 * stroke + 1)).filter(ImageFilter.GaussianBlur(0.7))
    img.paste(Image.new('RGB', L.size, (30, 14, 4)), (lx - 4, top - 4), St)
img.paste(Image.fromarray(col), (lx - 4, top - 4), L)
img.save(out, quality=95, subsampling=0)
print('cap', cap0, '->', cap, 'letter', lx, lx + lw, 'top', top)
