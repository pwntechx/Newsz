import sys
p = sys.argv[1]; s = open(p).read()
R = [
 ("const list = (cells[pad(p)] || [[0, 0, PW, PH, 0.1]]).slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);",
  "const list = (cells[pad(p)] || [[0, 0, PW, PH, 0.1]]).slice();   // directed order: beats play in the order written"),
 ("for (const [x0, y0, x1, y1, text, sl] of list) this.beats.push({ page: p, x0: x0 - PW / 2, x1: x1 - PW / 2, y0: pageTop(p) + y0, y1: pageTop(p) + y1, text,\n",
  "for (const [x0, y0, x1, y1, text, sl, pace] of list) this.beats.push({ page: p, x0: x0 - PW / 2, x1: x1 - PW / 2, y0: pageTop(p) + y0, y1: pageTop(p) + y1, text, pace: pace || 1,\n"),
 ("shots.push({ page: b.page, x0: cx - Vw / 2, x1: cx + Vw / 2, y0: cy - Vh / 2, y1: cy + Vh / 2, text: b.text / n * 1.6, minS: sc, sub: true });",
  "shots.push({ page: b.page, x0: cx - Vw / 2, x1: cx + Vw / 2, y0: cy - Vh / 2, y1: cy + Vh / 2, text: b.text / n * 1.6, minS: sc, sub: true, pace: b.pace });"),
 ("  planFor(b) {\n", "  planFor(b) { const P = this.planBase(b); P.dur *= (b.pace || 1); return P; },   // pace: <1 faster (action), >1 slower (quiet)\n  planBase(b) {\n"),
 ("    let dur = clamp(0.55 + dist / 1500, 0.6, 1.6) / Math.sqrt(this.speed);",
  "    let dur = clamp(0.55 + dist / 1500, 0.6, 1.6) / Math.sqrt(this.speed) * Math.sqrt(b.pace || 1);"),
]
for a, b in R:
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)
open(p, 'w').write(s); print('ok', p)
