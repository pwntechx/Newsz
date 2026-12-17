# usage: addfx.py HAND.txt "NN:i=fx,i=fx;NN:..."   (i is 1-based beat index; replaces any existing flags)
import sys
p, spec = sys.argv[1], sys.argv[2]
m = {}
for part in spec.split(';'):
    k, items = part.split(':'); m[k] = {int(a): b for a, b in (x.split('=') for x in items.split(','))}
out = []
for line in open(p):
    t = line.split()
    if t and t[0] in m:
        for i, f in m[t[0]].items():
            it = t[i].split('#')[0].rstrip('!~'); t[i] = it + ('#' + f if f else '')
        line = ' '.join(t) + '\n'
    out.append(line)
open(p, 'w').write(''.join(out))
