import sys
p = sys.argv[1]; s = open(p).read()
FXJS = r"""
// ---------- scene fx, cued per beat: w warm, c cold, v violet, g gold glow, d dark vignette, r red pulse, x faded memory, f white flash
const FX = (() => {
  const css = document.createElement('style');
  css.textContent = `.fxl{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity 1.2s ease}
.fx-w{background:rgb(255,150,60);mix-blend-mode:soft-light}
.fx-c{background:rgb(50,100,255);mix-blend-mode:soft-light}
.fx-v{background:rgb(150,60,255);mix-blend-mode:soft-light}
.fx-g{background:radial-gradient(ellipse at 50% 50%,rgba(255,214,120,.9),rgba(255,180,60,.25) 55%,transparent 80%);mix-blend-mode:screen}
.fx-d{background:radial-gradient(ellipse at 50% 50%,transparent 38%,rgba(0,0,0,.85) 100%)}
.fx-r{background:radial-gradient(ellipse at 50% 50%,transparent 35%,rgba(210,0,30,.9) 100%);mix-blend-mode:multiply}
.fx-r.on{animation:fxpulse 1.1s ease-in-out infinite}
@keyframes fxpulse{0%,100%{opacity:.3}50%{opacity:.75}}
.fx-f{background:#fff;transition:opacity .55s ease-out}
#stage{transition:filter 1.2s ease}`;
  document.head.appendChild(css);
  const lvl = { w: 0.5, c: 0.45, v: 0.45, g: 0.4, d: 0.9, r: 0.5 }, el = {};
  for (const k of 'wcvgdrf') { const d = document.createElement('div'); d.className = 'fxl fx-' + k; document.body.appendChild(d); el[k] = d; }
  return {
    set(fx) {
      fx = fx || '';
      for (const k in lvl) { const on = fx.includes(k); el[k].classList.toggle('on', on && !reduceMotion); el[k].style.opacity = on ? lvl[k] : 0; }
      canvas.style.filter = fx.includes('x') ? 'saturate(.35) sepia(.25) brightness(.95)' : '';
    },
    hit(fx) {
      if (!fx || !fx.includes('f') || reduceMotion) return;
      const f = el.f; f.style.transition = 'none'; f.style.opacity = 0.85; void f.offsetWidth; f.style.transition = ''; f.style.opacity = 0;
    },
    clear() { this.set(''); }
  };
})();
"""
R = [
 ("const canvas = $('stage');\n", "const canvas = $('stage');\n" + FXJS),
 ("    this.glide = { from: { ...view }, to, t: 0, dur,", "    FX.set(b.fx);\n    this.glide = { from: { ...view }, to, t: 0, dur,"),
 ("this.shakeT = (this.shots[this.i].fx || '').includes('!') && !reduceMotion ? 0 : -1; }",
  "this.shakeT = (this.shots[this.i].fx || '').includes('!') && !reduceMotion ? 0 : -1; FX.hit(this.shots[this.i].fx); }"),
 ("    this.playing = false; setPlayIcon(false); showHud();", "    this.playing = false; setPlayIcon(false); showHud(); FX.clear();"),
]
for a, b in R:
    assert s.count(a) == 1, (p, a[:50]); s = s.replace(a, b)
open(p, 'w').write(s)
