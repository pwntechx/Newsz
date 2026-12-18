# Full page at half size with a labelled 100px grid, for placing shots precisely. usage: pageview.py page.jpg out.jpg [y0 y1]
import sys
from PIL import Image, ImageDraw
import os
PW0, PH0 = int(os.environ.get('PW', 1120)), int(os.environ.get('PH', 2240))
src, out = sys.argv[1:3]; y0, y1 = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, PH0)
im = Image.open(src).convert('RGB').crop((0, y0, PW0, y1)); S = 0.6
im = im.resize((int(PW0*S), int((y1-y0)*S))); d = ImageDraw.Draw(im)
for x in range(0, 1121, 100):
    d.line([(x*S, 0), (x*S, im.size[1])], fill=(0, 255, 255) if x % 500 else (255, 80, 80), width=1)
for y in range((y0//100)*100, y1+1, 100):
    yy = (y-y0)*S; d.line([(0, yy), (im.size[0], yy)], fill=(255, 255, 0) if y % 500 else (255, 80, 80), width=1)
    d.rectangle([0, yy, 34, yy+12], fill=(0, 0, 0)); d.text((2, yy+1), str(y), fill=(255, 255, 0))
for x in range(100, PW0, 100):
    d.rectangle([x*S+1, 0, x*S+30, 12], fill=(0, 0, 0)); d.text((x*S+3, 1), str(x), fill=(0, 255, 255))
im.save(out, quality=88)
