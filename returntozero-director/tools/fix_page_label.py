import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, fontp = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(src).convert('RGB')
S = 4
def render(text, size, track):
    f = ImageFont.truetype(fontp, size * S)
    ws = [f.getlength(c) for c in text]
    W = int(sum(ws) + track * S * (len(text) - 1)) + 8
    asc, desc = f.getmetrics()
    L = Image.new('L', (W, asc + desc), 0); d = ImageDraw.Draw(L)
    x = 0
    for c, w in zip(text, ws):
        d.text((x, 0), c, font=f, fill=255); x += w + track * S
    bb = L.getbbox(); L = L.crop(bb)
    return L.resize((max(1, L.width // S), max(1, L.height // S)), Image.LANCZOS)
# find size so cap height = 14, then tracking so "PAGE NINETEEN" = 137 px wide
size = 14
while render('PAGE', size, 0).height < 14: size += 0.5
track = 1.5
ref = render('PAGE NINETEEN', size, track)
k = 137 / ref.width
print('size', size, 'xscale', round(k,3))
m = render('PAGE TWENTY', size, track)
m = m.resize((max(1, round(m.width * k)), m.height), Image.LANCZOS)
d = ImageDraw.Draw(im)
import numpy as np
a = np.asarray(im).astype(float)
edge = np.concatenate([a[286:310, 912:922].reshape(-1,3), a[286:310, 1074:1082].reshape(-1,3)])
bg = tuple(int(v) for v in np.median(edge, 0)); print('bg', bg)
d.rectangle([924, 286, 1072, 309], fill=bg)
cx, cy = 998, 297.5
x0, y0 = int(round(cx - m.width / 2)), int(round(cy - m.height / 2))
col = Image.new('RGB', m.size, (196, 184, 236))
glow = m.filter(ImageFilter.GaussianBlur(2)).point(lambda v: int(v * 0.35))
im.paste(Image.new('RGB', m.size, (120, 90, 220)), (x0, y0), glow)
im.paste(col, (x0, y0), m.filter(ImageFilter.GaussianBlur(0.3)))
im.save(out, quality=95, subsampling=0)
im.crop((860, 240, 1120, 340)).resize((1040, 400)).save(out + '.crop.jpg')
