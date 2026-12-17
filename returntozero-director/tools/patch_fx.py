import sys
p = sys.argv[1]; s = open(p).read()
R = [
 ("for (const [x0, y0, x1, y1, text, sl, pace] of list) this.beats.push({ page: p, x0: x0 - PW / 2, x1: x1 - PW / 2, y0: pageTop(p) + y0, y1: pageTop(p) + y1, text, pace: pace || 1,",
  "for (const [x0, y0, x1, y1, text, sl, pace, fx] of list) this.beats.push({ page: p, x0: x0 - PW / 2, x1: x1 - PW / 2, y0: pageTop(p) + y0, y1: pageTop(p) + y1, text, pace: pace || 1, fx: fx || '',"),
 ("text: b.text / n * 1.6, minS: sc, sub: true, pace: b.pace });",
  "text: b.text / n * 1.6, minS: sc, sub: true, pace: b.pace, fx: b.fx });"),
 ("    let dur = clamp(0.55 + dist / 1500, 0.6, 1.6) / Math.sqrt(this.speed) * Math.sqrt(b.pace || 1);\n",
  "    let dur = clamp(0.55 + dist / 1500, 0.6, 1.6) / Math.sqrt(this.speed) * Math.sqrt(b.pace || 1);\n    const smooth = (b.fx || '').includes('~') && !reduceMotion;          // smooth: a longer, softer glide in\n    if (smooth) dur *= 1.6;\n"),
 ("this.glide = { from: { ...view }, to, t: 0, dur, breath: newPage && !reduceMotion ? 0.12 : 0 };",
  "this.glide = { from: { ...view }, to, t: 0, dur, breath: newPage && !reduceMotion ? 0.12 : 0, ease: smooth ? easeSine : easeInOut };"),
 ("      const e = easeInOut(g.t);\n", "      const e = g.ease(g.t);\n"),
 ("      if (g.t >= 1) { this.phase = 'hold'; this.t = 0; this.holdFrom = { ...view }; }",
  "      if (g.t >= 1) { this.phase = 'hold'; this.t = 0; this.holdFrom = { ...view }; this.shakeT = (this.shots[this.i].fx || '').includes('!') && !reduceMotion ? 0 : -1; }"),
 ("      view.s = Math.exp(lerp(Math.log(this.holdFrom.s), Math.log(P.end.s), e));\n      if (this.t >= 1) {",
  "      view.s = Math.exp(lerp(Math.log(this.holdFrom.s), Math.log(P.end.s), e));\n"
  "      if (this.shakeT >= 0 && this.shakeT < 0.7) {                     // impact: a short, decaying camera shake\n"
  "        this.shakeT += dt; const k = Math.max(0, 1 - this.shakeT / 0.7), a = 11 * k * k / view.s, w = this.shakeT * 60;\n"
  "        view.cx += a * (Math.sin(w * 1.3) + 0.5 * Math.sin(w * 2.9)); view.cy += a * (Math.cos(w * 1.7) + 0.5 * Math.sin(w * 3.7));\n"
  "      }\n      if (this.t >= 1) {"),
]
for a, b in R:
    assert s.count(a) == 1, (p, a[:60]); s = s.replace(a, b)
open(p, 'w').write(s)
