# Add a letter (A/B) to a printed page label: lift the original glyphs, inpaint the spot,
# put the glyphs back (shifted/scaled), and render the new letter in the same colour ramp.
import sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, letter, kind, font = sys.argv[1:6]
img = np.asarray(Image.open(src).convert('RGB')).copy()
if kind == 'banner':      # purple "PAGE TWELVE" banner
    box = (942, 180, 1109, 205); thr = 105; dil = 2; scale = 1.0; shift = -2; gap = 6; stroke = 0
else:                     # gold "28" under EPISODE 8
    box = (196, 204, 272, 259); thr = 70; dil = 3; scale = 0.83; shift = 0; gap = 2; stroke = 2
x0, y0, x1, y1 = box
reg = img[y0:y1, x0:x1].astype(np.float32)
lum = reg.mean(2)
core = (lum > thr).astype(np.uint8)
mask = cv2.dilate(core, np.ones((2*dil+1, 2*dil+1), np.uint8))
full = np.zeros(img.shape[:2], np.uint8); full[y0:y1, x0:x1] = mask * 255
bg = cv2.inpaint(img, full, 6, cv2.INPAINT_TELEA)
# glyph layer (RGBA) from the original pixels
alpha = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 0.8)
glyph = Image.fromarray(np.dstack([reg.astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]), 'RGBA')
ys, xs = np.nonzero(core); gx0, gx1, gy0, gy1 = xs.min(), xs.max(), ys.min(), ys.max()
cap = gy1 - gy0 + 1
# colour ramp per row of the original text
ramp = []
for r in range(gy0, gy1 + 1):
    px = reg[r][core[r] > 0]
    ramp.append(np.median(px, 0) if len(px) else (ramp[-1] if ramp else reg[r].max(0)))
ramp = np.array(ramp)
if scale != 1.0:
    gw, gh = glyph.size
    glyph = glyph.resize((round(gw * scale), round(gh * scale)), Image.LANCZOS)
    gx0, gx1, gy0, gy1 = [round(v * scale) for v in (gx0, gx1, gy0, gy1)]
    cap = gy1 - gy0 + 1
# render the letter at 4x, sized to the same cap height
S = 4
f = None
for size in range(8, 400):
    f = ImageFont.truetype(font, size * S)
    b = f.getbbox(letter)
    if b[3] - b[1] >= cap * S: break
b = f.getbbox(letter); lw = (b[2] - b[0]) // S + 1
tw = (gx1 - gx0 + 1) + gap + lw
cx = (x0 + x1) / 2 + (shift if kind == 'banner' else 0)
left = round(cx - tw / 2)
base = Image.fromarray(bg)
gpos = (left - gx0, y0 + (box[3] - box[1] - (gy1 - gy0 + 1)) // 2 - gy0 if scale != 1.0 else y0)
if scale == 1.0: gpos = (left - gx0, y0)
base.paste(glyph, gpos, glyph)
top = gpos[1] + gy0
lx = left + (gx1 - gx0 + 1) + gap
L = Image.new('L', (lw * S + 8 * S, cap * S + 8 * S), 0)
ImageDraw.Draw(L).text((4 * S - b[0], 4 * S - b[1]), letter, font=f, fill=255)
L = L.resize((L.width // S, L.height // S), Image.LANCZOS)
col = np.zeros((L.height, L.width, 3), np.uint8)
for r in range(L.height):
    i = min(max(r - 4, 0), len(ramp) - 1) * len(ramp) // max(cap, 1) if scale != 1.0 else min(max(r - 4, 0), len(ramp) - 1)
    col[r] = ramp[min(i, len(ramp) - 1)]
colim = Image.fromarray(col)
if stroke:
    St = L.filter(ImageFilter.MaxFilter(2 * stroke + 1)).filter(ImageFilter.GaussianBlur(0.7))
    dark = Image.new('RGB', L.size, (40, 18, 4))
    base.paste(dark, (lx - 4, top - 4), St)
base.paste(colim, (lx - 4, top - 4), L)
base.save(out, quality=95, subsampling=0)
print('cap', cap, 'letter w', lw, 'span', left, lx + lw, 'top', top)
