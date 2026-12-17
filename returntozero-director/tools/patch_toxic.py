import sys
p = sys.argv[1]; s = open(p).read()
if '.fx-t' in s: print(p, 'already'); sys.exit()
R = [
 ("f white flash\n", "f white flash, t toxic green\n"),
 (".fx-f{background:#fff;", ".fx-t{background:radial-gradient(ellipse at 50% 60%,rgba(120,255,60,.55),rgba(40,200,40,.35) 60%,rgba(0,60,0,.6) 100%);mix-blend-mode:soft-light}\n.fx-t.on{animation:fxtox 2.4s ease-in-out infinite}\n@keyframes fxtox{0%,100%{opacity:.35}50%{opacity:.6}}\n.fx-f{background:#fff;"),
 ("r: 0.5 }, el = {};", "r: 0.5, t: 0.5 }, el = {};"),
 ("for (const k of 'wcvgdrf')", "for (const k of 'wcvgdrtf')"),
]
for a, b in R:
    assert s.count(a) == 1, (p, a); s = s.replace(a, b)
open(p, 'w').write(s); print(p, 'ok')
