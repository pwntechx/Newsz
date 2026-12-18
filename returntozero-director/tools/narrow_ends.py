# Narrow any box wider than MAXW (default 800) to 760 wide, same centre, kept on the page.
import sys, re
import os
PW = int(os.environ.get('PW', 1120)); K = PW / 1120
path = sys.argv[1]; MAXW = int(sys.argv[2]) if len(sys.argv) > 2 else int(800 * K)
def fix(m):
    x0, y0, x1, y1 = map(int, m.groups())
    if x1 - x0 <= MAXW: return m.group(0)
    c = (x0 + x1) / 2; w = int(760 * K)
    nx0 = int(max(0, min(PW - w, c - w / 2)))
    return f"{nx0},{y0},{nx0 + w},{y1}"
out = []
for line in open(path):
    parts = line.rstrip('\n').split(' ')
    for i in range(1, len(parts)):
        if '>' in parts[i]:
            a, b = parts[i].split('>', 1)
            b = re.sub(r'^(\d+),(\d+),(\d+),(\d+)', fix, b)
            parts[i] = a + '>' + b
    out.append(' '.join(parts))
open(path, 'w').write('\n'.join(out) + '\n')
# Second pass: keep each slide's start box centre between 180 and 945 so no black shows at the side.
lines = open(path).read().splitlines(); out = []
for line in lines:
    parts = line.split(' ')
    for i in range(1, len(parts)):
        if '>' in parts[i]:
            a, b = parts[i].split('>', 1)
            x0, y0, x1, y1 = map(int, a.split(','))
            c = (x0 + x1) / 2
            lo, hi = 180 * K, PW - 175 * K
            d = lo - c if c < lo else (hi - c if c > hi else 0)
            if d: x0, x1 = int(x0 + d), int(x1 + d)
            parts[i] = f"{x0},{y0},{x1},{y1}>" + b
    out.append(' '.join(parts))
open(path, 'w').write('\n'.join(out) + '\n')
