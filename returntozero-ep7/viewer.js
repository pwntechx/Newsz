// Webtoon reader · three.js. Configure everything in book.json (see README).
// Pages are textured planes stacked top to bottom; an orthographic camera does scrolling, zoom and auto-read.
// Frames are drawn only while something moves (idle = no work), and only pages near the view hold textures.
import * as THREE from 'three';

const BOOK = await fetch('book.json').then((r) => r.json());
const N = BOOK.pages, PW = BOOK.pageWidth, PH = BOOK.pageHeight, GAP = BOOK.gap ?? 26;
const DOC_H = N * PH + (N - 1) * GAP;
const TITLES = Array.from({ length: N }, (_, i) => (BOOK.titles && BOOK.titles[i]) || `Page ${i + 1}`);
const SPEEDS = [0.5, 0.75, 1, 1.5];
const BASE = 2; // 1x = the old 2x pace; 0.5x = the old 1x
const pad = (i) => String(i + 1).padStart(BOOK.pad ?? 2, '0');
const src = (i) => (BOOK.pagePattern || 'pages/{n}.jpg').replace('{n}', pad(i));
const pageTop = (i) => i * (PH + GAP);
// the trailer sits above page 1 as part of the strip: a 16:9 video the strip's width, a label over it and a gap below
const HEAD = BOOK.trailer ? Math.round(PW * 9 / 16) + 60 + 110 : 0;
const STORE = 'webtoon.pos.' + (BOOK.id || BOOK.title || 'book');
const $ = (id) => document.getElementById(id);
{
  const set = (id, t) => { const e = $(id); if (e && t != null) e.textContent = t; };
  document.title = BOOK.title + (BOOK.subtitle ? ' · ' + BOOK.subtitle : '');
  for (const id of ['series', 'loaderTitle', 'endTitle']) set(id, BOOK.title.toUpperCase());
  for (const id of ['pageLabel', 'drawerTitle', 'epPill']) set(id, (BOOK.subtitle || '').toUpperCase());
  set('credit', BOOK.credit || ''); set('endText', BOOK.endText || 'The end.');
  for (const a of document.querySelectorAll('.backlink')) {
    if (BOOK.back) { a.href = BOOK.back.href; a.textContent = BOOK.back.label; } else a.remove();
  }
  $('scrub').setAttribute('aria-valuemax', N);
  if (BOOK.trailer) {
    const v = $('trailerVid'); v.poster = BOOK.trailerPoster || ''; v.src = BOOK.trailer;
    set('trailerLabel', (BOOK.trailerLabel || 'Trailer').toUpperCase());
  } else { $('embed').remove(); $('trailerBtn').remove(); }
}
const DEBUG = location.search.includes('debug');
let fpsN = 0;
const dbg = DEBUG ? Object.assign(document.body.appendChild(document.createElement('pre')), { style: 'position:fixed;left:8px;top:60px;z-index:20;color:#0f0;font:12px monospace;background:#000a;padding:4px;margin:0' }) : null;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

// ---------- renderer (or a plain image strip when WebGL is unavailable)
const canvas = $('stage');

// ---------- scene fx, cued per beat: w warm, c cold, v violet, g gold glow, d dark vignette, r red pulse, x faded memory, f white flash, t toxic green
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
.fx-t{background:radial-gradient(ellipse at 50% 60%,rgba(120,255,60,.55),rgba(40,200,40,.35) 60%,rgba(0,60,0,.6) 100%);mix-blend-mode:soft-light}
.fx-t.on{animation:fxtox 2.4s ease-in-out infinite}
@keyframes fxtox{0%,100%{opacity:.35}50%{opacity:.6}}
.fx-f{background:#fff;transition:opacity .55s ease-out}
#stage{transition:filter 1.2s ease}`;
  document.head.appendChild(css);
  const lvl = { w: 0.5, c: 0.45, v: 0.45, g: 0.4, d: 0.9, r: 0.5, t: 0.5 }, el = {};
  for (const k of 'wcvgdrtf') { const d = document.createElement('div'); d.className = 'fxl fx-' + k; document.body.appendChild(d); el[k] = d; }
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
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
} catch (e) {
  renderer = null;
}
if (!renderer) {
  const f = document.createElement('div'); f.className = 'fallback';
  for (let i = 0; i < N; i++) { const im = new Image(); im.loading = 'lazy'; im.src = src(i); im.alt = `Page ${pad(i)}: ${TITLES[i]}`; f.appendChild(im); }
  document.body.appendChild(f); $('loader').classList.add('done');
  throw new Error('WebGL unavailable: showing the plain strip');
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.autoClear = false;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

// ---------- viewport and view (doc coordinates: x centred on the strip, y downward from the first page's top)
let vw = innerWidth, vh = innerHeight;
let sFit = 1;                                   // screen px per page px when the strip fits the column width
const view = { cx: 0, cy: 0, s: 1 };
function measure() {
  vw = innerWidth; vh = innerHeight;
  renderer.setSize(vw, vh, false);
  sFit = Math.min(vw, 820) / PW;
}
const sMin = () => sFit * 0.45, sMax = () => Math.max(sFit * 4, 2.2);
function clampView(v) {
  v.s = clamp(v.s, sMin(), sMax());
  const halfH = vh / 2 / v.s, halfW = vw / 2 / v.s;
  const minY = halfH - 64 / v.s - HEAD, maxY = DOC_H - halfH + 96 / v.s;
  v.cy = minY > maxY ? DOC_H / 2 : clamp(v.cy, minY, maxY);
  v.cx = PW / 2 <= halfW ? 0 : clamp(v.cx, -PW / 2 + halfW, PW / 2 - halfW);
  return v;
}

// ---------- scene
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
const pages = [];
const loader = new THREE.TextureLoader();
const geo = new THREE.PlaneGeometry(PW, PH);
for (let i = 0; i < N; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x12131d, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -(pageTop(i) + PH / 2), 0);
  scene.add(mesh);
  pages.push({ mesh, mat, tex: null, state: 'empty', fade: 1 });
}

// background: the current page, blurred through its mipmaps and sunk into the dark, cross-faded on page change
const bgScene = new THREE.Scene();
const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const bgMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { uA: { value: null }, uB: { value: null }, uHas: { value: new THREE.Vector2(0, 0) }, uMix: { value: 1 },
              uAspect: { value: 1 }, uShift: { value: 0 }, uBase: { value: new THREE.Color(0x07080d) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D uA, uB; uniform vec2 uHas; uniform float uMix, uAspect, uShift; uniform vec3 uBase; varying vec2 vUv;
    vec3 look(sampler2D t){
      vec2 uv = vUv - 0.5;
      uv.x *= uAspect / 0.5 > 1.0 ? 1.0 : uAspect / 0.5;            // cover the screen with a 1:2 page
      uv.y *= uAspect / 0.5 > 1.0 ? 0.5 / uAspect : 1.0;
      uv += vec2(0.5, 0.5 + uShift);
      vec3 c = texture2D(t, clamp(uv, 0.0, 1.0), 7.0).rgb;
      return c;
    }
    void main(){
      vec3 a = uHas.x > 0.5 ? look(uA) : uBase;
      vec3 b = uHas.y > 0.5 ? look(uB) : uBase;
      vec3 c = mix(a, b, uMix);
      c = mix(uBase, c * 0.42, 0.9);
      float v = smoothstep(1.15, 0.25, length((vUv - 0.5) * vec2(1.0, 1.25)));
      gl_FragColor = vec4(mix(uBase, c, v), 1.0);
    }`
});
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));
let bgPage = -1, bgFade = 1;

function loadPage(i) {
  const p = pages[i];
  if (p.state !== 'empty') return;
  p.state = 'loading';
  loader.load(src(i), (t) => {
    if (p.state !== 'loading') { t.dispose(); return; }
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    p.tex = t; p.mat.map = t; p.mat.color.set(0xffffff); p.mat.needsUpdate = true;
    p.state = 'ready'; p.fade = 0;
    if (i === currentPage) setBackground(i, true);
    firstReady();
    wake();
  }, undefined, () => { p.state = 'empty'; });
}
function unloadPage(i) {
  const p = pages[i];
  if (p.state === 'ready') { p.tex.dispose(); p.tex = null; p.mat.map = null; p.mat.color.set(0x12131d); p.mat.needsUpdate = true; }
  p.state = 'empty';   // (the background may still point at the texture; three.js re-uploads it from its image if needed)
}
function manageTextures() {
  const top = view.cy - vh / 2 / view.s, bottom = view.cy + vh / 2 / view.s;
  const first = clamp(Math.floor(top / (PH + GAP)), 0, N - 1), last = clamp(Math.floor(bottom / (PH + GAP)), 0, N - 1);
  for (let i = 0; i < N; i++) {
    if (i >= first - 1 && i <= last + 2) loadPage(i);
    else if (i < first - 3 || i > last + 4) unloadPage(i);
  }
}
function setBackground(i, instant) {
  const t = pages[i].tex;
  if (!t) return;
  const u = bgMat.uniforms;
  if (bgPage === -1 || instant && !u.uB.value) { u.uB.value = t; u.uHas.value.y = 1; u.uMix.value = 1; bgPage = i; bgFade = 1; return; }
  if (u.uB.value === t) return;
  u.uA.value = u.uB.value; u.uHas.value.x = u.uHas.value.y;
  u.uB.value = t; u.uHas.value.y = 1; u.uMix.value = 0; bgFade = 0; bgPage = i;
}

// ---------- frame loop: runs only while something is moving
let rafId = 0, last = 0;
const motion = { inertia: { x: 0, y: 0 }, smooth: null, tween: null };
function wake() { if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(frame); } }
function frame(now) {
  rafId = 0;
  const dt = Math.min(0.25, (now - last) / 1000); last = now;   // real time: slow devices skip frames instead of slowing down
  let busy = false;

  if (director.playing) { director.step(dt); busy = true; }
  if (motion.tween) { busy = stepTween(dt) || busy; }
  if (motion.smooth) {
    const k = 1 - Math.exp(-dt * 14);
    view.cy += (motion.smooth.cy - view.cy) * k; view.cx += (motion.smooth.cx - view.cx) * k;
    if (Math.abs(motion.smooth.cy - view.cy) < 0.3 / view.s && Math.abs(motion.smooth.cx - view.cx) < 0.3 / view.s) motion.smooth = null;
    busy = true;
  }
  const iv = motion.inertia;
  if (Math.abs(iv.x) + Math.abs(iv.y) > 4) {
    view.cx += iv.x * dt / view.s; view.cy += iv.y * dt / view.s;
    const k = Math.exp(-dt * 4.2); iv.x *= k; iv.y *= k; busy = true;
  } else { iv.x = iv.y = 0; }

  for (const p of pages) if (p.state === 'ready' && p.fade < 1) { p.fade = Math.min(1, p.fade + dt * 4); p.mat.opacity = p.fade; busy = true; }
  if (bgFade < 1) { bgFade = Math.min(1, bgFade + dt * 1.4); bgMat.uniforms.uMix.value = easeSine(bgFade); busy = true; }

  clampView(view);
  draw();
  if (DEBUG) { fpsN++; dbg.textContent = `s ${view.s.toFixed(3)} fit ${sFit.toFixed(3)} vw ${vw} vh ${vh} shot ${director.i}/${director.shots ? director.shots.length : 0} ${director.phase} t ${director.t.toFixed(2)} dt ${(dt * 1000) | 0}ms frames ${fpsN} at ${(performance.now() / 1000).toFixed(1)}s`; }
  if (busy || dragging) rafId = requestAnimationFrame(frame);
}
function draw() {
  const halfW = vw / 2 / view.s, halfH = vh / 2 / view.s;
  camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH;
  camera.position.set(view.cx, -view.cy, 5);
  camera.updateProjectionMatrix();
  // background drifts a little with reading position inside the page: depth without touching the art
  const inPage = ((view.cy % (PH + GAP)) / PH) - 0.5;
  bgMat.uniforms.uAspect.value = vw / vh;
  bgMat.uniforms.uShift.value = reduceMotion ? 0 : inPage * 0.12;
  renderer.clear();
  renderer.render(bgScene, bgCam);
  renderer.render(scene, camera);
  placeEmbed();
  afterMove();
}

// the trailer embed follows the strip: same width, same scroll, same zoom; paused once it leaves the screen
const embed = $('embed'), tvid = $('trailerVid');
function placeEmbed() {
  if (!embed) return;
  const w = PW * view.s, vt = vh / 2 + (-HEAD + 60 - view.cy) * view.s;        // the video's top edge on screen
  const top = vt - 44, bottom = vt + w * 9 / 16 + 30;                          // label above it, credit below
  if (bottom < 0 || top > vh) { embed.style.visibility = 'hidden'; if (!tvid.paused) tvid.pause(); return; }
  embed.style.visibility = 'visible'; embed.style.width = w + 'px';
  embed.style.transform = `translate(${vw / 2 + (-PW / 2 - view.cx) * view.s}px, ${top}px)`;
}
if (embed) embed.addEventListener('wheel', (e) => { e.preventDefault(); canvas.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });

// ---------- after every move: page label, scrubber, textures, saved position
let currentPage = 0, saveTimer = 0;
function afterMove() {
  const cp = clamp(Math.floor(view.cy / (PH + GAP)), 0, N - 1);
  if (cp !== currentPage) { currentPage = cp; onPage(); }
  manageTextures();
  const f = clamp(view.cy / DOC_H, 0, 1);
  $('fill').style.width = (f * 100) + '%';
  $('knob').style.left = (f * 100) + '%';
  $('zoomFit').textContent = Math.round(view.s / sFit * 100) + '%';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify({ f, z: view.s / sFit })); } catch (e) {} }, 400);
}
function onPage() {
  $('pageLabel').textContent = `${pad(currentPage)} / ${N} · ${TITLES[currentPage].toUpperCase()}`;
  $('scrub').setAttribute('aria-valuenow', String(currentPage + 1));
  document.querySelectorAll('#pageList button').forEach((b, i) => b.classList.toggle('current', i === currentPage));
  setBackground(currentPage, false);
}

// ---------- tweens (page jumps, zoom buttons, auto-read glides)
function tweenTo(target, dur, opts = {}) {
  const from = { ...view }; clampView(target);
  motion.tween = { from, to: target, t: 0, dur: Math.max(0.01, dur), breath: opts.breath || 0, ease: opts.ease || easeInOut, done: opts.done };
  motion.inertia.x = motion.inertia.y = 0; motion.smooth = null;
  wake();
}
function stepTween(dt) {
  const tw = motion.tween;
  tw.t = Math.min(1, tw.t + dt / tw.dur);
  const e = tw.ease(tw.t);
  view.cx = lerp(tw.from.cx, tw.to.cx, e);
  view.cy = lerp(tw.from.cy, tw.to.cy, e);
  view.s = Math.exp(lerp(Math.log(tw.from.s), Math.log(tw.to.s), e)) * (1 - tw.breath * Math.sin(Math.PI * tw.t));
  if (tw.t >= 1) { motion.tween = null; tw.done && tw.done(); return false; }
  return true;
}
function goPage(i, dur = 0.7) {
  i = clamp(i, 0, N - 1);
  const s = view.s > sFit * 0.9 && view.s < sFit * 1.25 ? view.s : sFit;
  tweenTo({ cx: 0, cy: pageTop(i) + vh / 2 / s - 64 / s, s }, reduceMotion ? 0.01 : dur);
}
function zoomAt(px, py, factor, animate) {
  const s2 = clamp(view.s * factor, sMin(), sMax());
  const wx = view.cx + (px - vw / 2) / view.s, wy = view.cy + (py - vh / 2) / view.s;
  const t = { cx: wx - (px - vw / 2) / s2, cy: wy - (py - vh / 2) / s2, s: s2 };
  if (animate) tweenTo(t, 0.22, { ease: (x) => 1 - Math.pow(1 - x, 3) });
  else { Object.assign(view, t); clampView(view); wake(); }
}

// ---------- auto-read: glide from panel to panel, stay longer where there is more text
const director = {
  playing: false, beats: [], shots: null, lw: 0, lh: 0, i: 0, phase: 'glide', t: 0, plan: null, speed: 1,
  build(cells) {
    this.beats = [];
    for (let p = 0; p < N; p++) {
      const list = (cells[pad(p)] || [[0, 0, PW, PH, 0.1]]).slice();   // directed order: beats play in the order written
      for (const [x0, y0, x1, y1, text, sl, pace, fx] of list) this.beats.push({ page: p, x0: x0 - PW / 2, x1: x1 - PW / 2, y0: pageTop(p) + y0, y1: pageTop(p) + y1, text, pace: pace || 1, fx: fx || '',
        slide: Array.isArray(sl) ? { x0: sl[0] - PW / 2, x1: sl[2] - PW / 2, y0: pageTop(p) + sl[1], y1: pageTop(p) + sl[3] } : null });
      const lastY = Math.max(...list.map((c) => c[3]));
      if (lastY < PH - 60) this.beats.push({ page: p, x0: -PW / 2, x1: PW / 2, y0: pageTop(p) + Math.max(0, lastY - 240), y1: pageTop(p) + PH, text: 0.12, tail: true });
    }
  },
  // Lay the panels out as camera shots for THIS screen. A panel that would be too small to read
  // (lettering under ~10 px) is zoomed to a readable scale and swept in reading order.
  layout() {
    const READ = 0.15;
    const shots = [];
    for (const b of this.beats) {
      const w = b.x1 - b.x0, h = b.y1 - b.y0;
      const sCell = Math.min(vw * 0.94 / w, vh * 0.9 / h), sW = vw * 0.96 / w;
      if (b.slide || b.tail || sCell >= READ || sCell >= sFit * 1.9) { shots.push({ ...b }); continue; }   // slide beats are directed shots: never split
      if (sW >= READ) { shots.push({ ...b, minS: READ }); continue; }             // fits across: slow vertical pan
      const sc = Math.min(READ, sFit * 2.4);
      const Vw = vw * 0.96 / sc, Vh = vh * 0.86 / sc;
      const cols = Math.ceil(w / Vw), rows = Math.ceil(h / Vh), n = cols * rows;
      for (let r = 0; r < rows; r++) {
        const cy = rows === 1 ? (b.y0 + b.y1) / 2 : lerp(b.y0 + Vh / 2, b.y1 - Vh / 2, r / (rows - 1));
        for (let c = 0; c < cols; c++) {
          const cx = cols === 1 ? (b.x0 + b.x1) / 2 : lerp(b.x0 + Vw / 2, b.x1 - Vw / 2, c / (cols - 1));
          shots.push({ page: b.page, x0: cx - Vw / 2, x1: cx + Vw / 2, y0: cy - Vh / 2, y1: cy + Vh / 2, text: b.text / n * 1.6, minS: sc, sub: true, pace: b.pace, fx: b.fx });
        }
      }
    }
    this.shots = shots; this.lw = vw; this.lh = vh;
  },
  planFor(b) { const P = this.planBase(b); P.dur *= (b.pace || 1); return P; },   // pace: <1 faster (action), >1 slower (quiet)
  planBase(b) {
    if (b.slide && !reduceMotion) {                        // early zoom, then slide: open tight on a detail, then travel to reveal the scene
      const fit = (r, hi) => clamp(Math.min(vw * 0.94 / (r.x1 - r.x0), vh * 0.9 / (r.y1 - r.y0)), sFit * 0.95, hi);
      const sA = fit(b, Math.max(sFit * 3.2, 0.9)), sB = fit(b.slide, Math.max(sFit * 2.0, 0.56));
      const start = { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, s: sA };
      const end = clampView({ cx: (b.slide.x0 + b.slide.x1) / 2, cy: (b.slide.y0 + b.slide.y1) / 2, s: sB });
      const travel = Math.hypot(end.cx - start.cx, end.cy - start.cy) * Math.sqrt(sA * end.s);
      const dur = clamp(2.4 + travel / 240 + b.text * 12, 2.8, 8) / (this.speed * BASE);
      return { start, end, dur, pan: true };
    }
    const w = b.x1 - b.x0, h = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2;
    let s = clamp(Math.min(vw * 0.94 / w, vh * 0.9 / h), Math.max(sFit * 0.95, b.minS || 0), Math.max(sFit * 2.0, b.minS || 0));
    if (h * s > vh * 0.92) {                                // taller than the screen: read it as a slow pan
      s = clamp(vw * 0.96 / w, Math.max(sFit * 0.95, b.minS || 0), Math.max(sFit * 1.6, b.minS || 0));
      const a = b.y0 + vh / 2 / s - 24 / s, z = Math.max(a, b.y1 - vh / 2 / s + 24 / s);
      const travel = (z - a) * s;                           // screen pixels
      const dur = (Math.max(3, travel / 62) + b.text * 10) / (this.speed * BASE);
      return { start: { cx, cy: a, s }, end: { cx, cy: z, s }, dur, pan: true };
    }
    const cy = (b.y0 + b.y1) / 2;
    const dwell = b.tail ? 1.3 : b.sub ? clamp(1.2 + b.text * 16, 1.4, 5) : clamp(1.5 + b.text * 16 + (h * s / vh) * 1.2, 1.8, 7.5);
    return { start: { cx, cy, s }, end: { cx, cy: cy + (reduceMotion ? 0 : h * 0.015), s: s * (reduceMotion ? 1 : 1.045) }, dur: dwell / (this.speed * BASE), pan: false };
  },
  start(fromHere = true) {
    if (!this.beats.length) return;
    if (this.lw !== vw || this.lh !== vh || !this.shots) this.layout();
    if (fromHere) {
      const probe = view.cy - vh * 0.2 / view.s;
      this.i = this.shots.findIndex((b) => (b.y0 + b.y1) / 2 >= probe);
      if (this.i < 0) this.i = 0;
    }
    this.playing = true; endcard(false);
    motion.tween = null; motion.smooth = null; motion.inertia.x = motion.inertia.y = 0;
    this.beginGlide(true);
    setPlayIcon(true); hudAutoHide(); wake();
  },
  stop(reason) {
    if (!this.playing) return;
    this.playing = false; setPlayIcon(false); showHud(); FX.clear();
    if (reason) toast(reason);
  },
  beginGlide(first) {
    const b = this.shots[this.i];
    this.plan = this.planFor(b);
    const to = clampView({ ...this.plan.start });
    const dist = Math.hypot((to.cx - view.cx) * view.s, (to.cy - view.cy) * view.s);
    const prev = this.shots[this.i - 1];
    const newPage = !first && prev && prev.page !== b.page;
    let dur = clamp(0.55 + dist / 1500, 0.6, 1.6) / Math.sqrt(this.speed * BASE) * Math.sqrt(b.pace || 1);
    const smooth = (b.fx || '').includes('~') && !reduceMotion;          // smooth: a longer, softer glide in
    if (smooth) dur *= 1.6;
    if (newPage && !reduceMotion) dur += 0.3;
    if (reduceMotion) dur = Math.min(dur, 0.5);
    FX.set(b.fx);
    this.glide = { from: { ...view }, to, t: 0, dur, breath: newPage && !reduceMotion ? 0.12 : 0, ease: smooth ? easeSine : easeInOut };
    this.phase = 'glide';
  },
  step(dt) {
    if (this.phase === 'glide') {
      const g = this.glide; g.t = Math.min(1, g.t + dt / g.dur);
      const e = g.ease(g.t);
      view.cx = lerp(g.from.cx, g.to.cx, e); view.cy = lerp(g.from.cy, g.to.cy, e);
      view.s = Math.exp(lerp(Math.log(g.from.s), Math.log(g.to.s), e)) * (1 - g.breath * Math.sin(Math.PI * g.t));
      if (g.t >= 1) { this.phase = 'hold'; this.t = 0; this.holdFrom = { ...view }; this.shakeT = (this.shots[this.i].fx || '').includes('!') && !reduceMotion ? 0 : -1; FX.hit(this.shots[this.i].fx); }
    } else {
      const P = this.plan; this.t = Math.min(1, this.t + dt / P.dur);
      const e = P.pan ? easeSine(this.t) : easeSine(this.t);
      view.cx = lerp(this.holdFrom.cx, P.end.cx, e);
      view.cy = lerp(this.holdFrom.cy, P.end.cy, e);
      view.s = Math.exp(lerp(Math.log(this.holdFrom.s), Math.log(P.end.s), e));
      if (this.shakeT >= 0 && this.shakeT < 0.7) {                     // impact: a short, decaying camera shake
        this.shakeT += dt; const k = Math.max(0, 1 - this.shakeT / 0.7), a = 11 * k * k / view.s, w = this.shakeT * 60;
        view.cx += a * (Math.sin(w * 1.3) + 0.5 * Math.sin(w * 2.9)); view.cy += a * (Math.cos(w * 1.7) + 0.5 * Math.sin(w * 3.7));
      }
      if (this.t >= 1) {
        if (this.i >= this.shots.length - 1) { this.stop(); endcard(true); return; }
        this.i++; this.beginGlide(false);
      }
    }
  }
};
function setPlayIcon(on) {
  $('playIcon').innerHTML = on ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M8 5v14l11-7z"/>';
  $('play').setAttribute('aria-label', on ? 'Pause auto-read' : 'Start auto-read');
}
function interrupt() { if (director.playing) director.stop('Auto-read paused · Space or ▶ to continue'); motion.tween = null; }

// ---------- HUD
let hudTimer = 0, hudVisible = true;
function showHud() {
  hudVisible = true;
  for (const id of ['top', 'bottom']) $(id).classList.remove('hidden');
  $('credit').style.opacity = 1;
  clearTimeout(hudTimer);
  if (director.playing) hudAutoHide();
}
function hideHud() {
  hudVisible = false;
  for (const id of ['top', 'bottom']) $(id).classList.add('hidden');
  $('credit').style.opacity = 0;
}
function hudAutoHide() { clearTimeout(hudTimer); hudTimer = setTimeout(() => { if (director.playing && !drawerOpen) hideHud(); }, 2200); }
let toastTimer = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200); }
function endcard(on) { $('endcard').classList.toggle('show', on); if (on) showHud(); }

// ---------- input: wheel, drag with inertia, pinch, taps
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  interrupt();
  if (e.ctrlKey || e.metaKey) { zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01), false); return; }
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh : 1;
  const base = motion.smooth || { cx: view.cx, cy: view.cy };
  motion.smooth = { cx: base.cx + e.deltaX * unit / view.s, cy: base.cy + e.deltaY * unit / view.s };
  motion.inertia.x = motion.inertia.y = 0;
  wake();
}, { passive: false });

const pointers = new Map();
let dragging = false, pinch = null, tapInfo = null, lastTap = null, samples = [];
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  // a tap during auto-read only shows the controls; dragging or pinching pauses it (see pointermove)
  if (!director.playing) motion.tween = null;
  motion.inertia.x = motion.inertia.y = 0; motion.smooth = null;
  if (pointers.size === 1) {
    dragging = true; canvas.classList.add('dragging');
    tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, type: e.pointerType };
    samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    tapInfo = null;
  }
  wake();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !dragging) { showHudOnMouse(); return; }
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (director.playing) {
    if (pointers.size > 1 || (tapInfo && tapInfo.moved + Math.abs(dx) + Math.abs(dy) > 8)) interrupt();
    else { if (tapInfo) tapInfo.moved += Math.abs(dx) + Math.abs(dy); return; }
  }
  if (pointers.size === 1 && dragging) {
    view.cx -= dx / view.s; view.cy -= dy / view.s;
    if (tapInfo) tapInfo.moved += Math.abs(dx) + Math.abs(dy);
    samples.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (samples.length > 6) samples.shift();
  } else if (pointers.size === 2 && pinch) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    view.cx -= (mx - pinch.mx) / view.s; view.cy -= (my - pinch.my) / view.s;
    zoomAt(mx, my, d / pinch.d, false);
    pinch = { d, mx, my };
  }
  wake();
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size === 1) { pinch = null; const [p] = [...pointers.values()]; samples = [{ x: p.x, y: p.y, t: performance.now() }]; return; }
  if (pointers.size > 0) return;
  dragging = false; canvas.classList.remove('dragging'); pinch = null;
  const now = performance.now();
  const s0 = samples[0], s1 = samples[samples.length - 1];
  if (s0 && s1 && now - s1.t < 80 && s1.t - s0.t > 10) {
    const k = 1000 / (s1.t - s0.t);
    motion.inertia.x = -(s1.x - s0.x) * k; motion.inertia.y = -(s1.y - s0.y) * k;
  }
  if (tapInfo && tapInfo.moved < 8 && now - tapInfo.t < 280) {
    const tap = { x: tapInfo.x, y: tapInfo.y, t: now, type: tapInfo.type };
    if (lastTap && now - lastTap.t < 320 && Math.hypot(tap.x - lastTap.x, tap.y - lastTap.y) < 40) {
      clearTimeout(lastTap.timer); lastTap = null; toggleZoom(tap.x, tap.y);
    } else if (tap.type !== 'mouse') {
      tap.timer = setTimeout(() => { hudVisible ? hideHud() : showHud(); }, 320); lastTap = tap;
    } else lastTap = tap;
  }
  tapInfo = null;
  wake();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('dblclick', (e) => e.preventDefault());
function toggleZoom(x, y) {
  if (view.s < sFit * 1.5) zoomAt(x, y, (sFit * 2.2) / view.s, true);
  else tweenTo({ cx: 0, cy: view.cy, s: sFit }, 0.3);
}
let mouseHudTimer = 0;
function showHudOnMouse() {
  if (!hudVisible) showHud();
  clearTimeout(mouseHudTimer);
  if (director.playing) hudAutoHide();
}

// ---------- keyboard
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if ($('help').classList.contains('open')) { $('help').classList.remove('open'); if (e.key !== '?') return; }
  const k = e.key;
  if (k === 'Escape') { if (drawerOpen) setDrawer(false); endcard(false); return; }
  if (k === ' ' || k === 'k') { e.preventDefault(); director.playing ? director.stop() : director.start(); return; }
  if (k === '[' || k === ']') { cycleSpeed(k === ']' ? 1 : -1); return; }
  if (k === '?') { $('help').classList.add('open'); return; }
  const nav = { ArrowDown: 1, ArrowUp: 1, PageDown: 1, PageUp: 1, ArrowLeft: 1, ArrowRight: 1, Home: 1, End: 1, '+': 1, '=': 1, '-': 1, '0': 1 };
  if (nav[k]) { e.preventDefault(); interrupt(); }
  switch (k) {
    case 'ArrowDown': case 'ArrowUp': {
      const d = (k === 'ArrowDown' ? 1 : -1) * vh * 0.32 / view.s;
      const base = motion.smooth || { cx: view.cx, cy: view.cy };
      motion.smooth = { cx: base.cx, cy: base.cy + d }; wake(); break;
    }
    case 'ArrowRight': case 'PageDown': goPage(currentPage + 1); break;
    case 'ArrowLeft': case 'PageUp': goPage(atPageTop() ? currentPage - 1 : currentPage); break;
    case 'Home': goPage(0, 1); break;
    case 'End': tweenTo({ cx: 0, cy: DOC_H, s: view.s }, 1); break;
    case '+': case '=': zoomAt(vw / 2, vh / 2, 1.25, true); break;
    case '-': zoomAt(vw / 2, vh / 2, 0.8, true); break;
    case '0': tweenTo({ cx: 0, cy: view.cy, s: sFit }, 0.3); break;
    case 'f': case 'F': toggleFull(); break;
    case 'p': case 'P': setDrawer(!drawerOpen); break;
  }
});
function atPageTop() { return view.cy - vh / 2 / view.s <= pageTop(currentPage) + 4; }

// ---------- buttons
$('play').onclick = () => (director.playing ? director.stop() : director.start());
$('prev').onclick = () => { interrupt(); goPage(atPageTop() ? currentPage - 1 : currentPage); };
$('next').onclick = () => { interrupt(); goPage(currentPage + 1); };
$('zoomIn').onclick = () => { interrupt(); zoomAt(vw / 2, vh / 2, 1.25, true); };
$('zoomOut').onclick = () => { interrupt(); zoomAt(vw / 2, vh / 2, 0.8, true); };
$('zoomFit').onclick = () => { interrupt(); tweenTo({ cx: 0, cy: view.cy, s: sFit }, 0.3); };
$('full').onclick = toggleFull;
$('helpBtn').onclick = () => $('help').classList.add('open');
$('help').onclick = () => $('help').classList.remove('open');
$('speed').onclick = () => cycleSpeed(1);
if ($('trailerBtn')) $('trailerBtn').onclick = () => { interrupt(); tweenTo(clampView({ cx: 0, cy: -1e9, s: sFit }), reduceMotion ? 0.01 : 0.9); };
$('replay').onclick = () => { endcard(false); view.cy = 0; clampView(view); director.i = 0; director.start(false); };
function cycleSpeed(dir) {
  director.speed = SPEEDS[(SPEEDS.indexOf(director.speed) + dir + SPEEDS.length) % SPEEDS.length];
  $('speed').textContent = director.speed + '×';
  toast(`Auto-read speed ${director.speed}×`);
  if (director.playing && director.phase === 'hold') director.plan.dur = director.planFor(director.shots[director.i]).dur;   // re-time the current hold
}
function toggleFull() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.();
}

// page list
let drawerOpen = false;
const list = $('pageList');
TITLES.forEach((t, i) => {
  const li = document.createElement('li'); const b = document.createElement('button');
  b.innerHTML = `<span class="n">${pad(i)}</span><span class="t"></span>`; b.querySelector('.t').textContent = t;
  b.onclick = () => { setDrawer(false); interrupt(); goPage(i, 0.9); };
  li.appendChild(b); list.appendChild(li);
});
function setDrawer(on) {
  drawerOpen = on;
  $('drawer').classList.toggle('open', on); $('scrim').classList.toggle('open', on);
  $('drawer').setAttribute('aria-hidden', String(!on));
  if (on) { showHud(); list.querySelector('.current')?.scrollIntoView({ block: 'center' }); }
}
$('list').onclick = () => setDrawer(!drawerOpen);
$('closeList').onclick = () => setDrawer(false);
$('scrim').onclick = () => setDrawer(false);

// scrubber with page ticks
const scrub = $('scrub');
for (let i = 1; i < N; i++) { const t = document.createElement('div'); t.className = 'tick'; t.style.left = (pageTop(i) / DOC_H * 100) + '%'; scrub.appendChild(t); }
let scrubbing = false;
function scrubTo(e) {
  const r = scrub.getBoundingClientRect(); const f = clamp((e.clientX - r.left) / r.width, 0, 1);
  view.cy = f * DOC_H; clampView(view);
  const pg = clamp(Math.floor(f * DOC_H / (PH + GAP)), 0, N - 1);
  const tip = $('tip'); tip.textContent = `${pad(pg)} · ${TITLES[pg]}`; tip.style.left = (f * 100) + '%';
  wake();
}
scrub.addEventListener('pointerdown', (e) => { scrubbing = true; scrub.setPointerCapture(e.pointerId); scrub.classList.add('show-tip'); interrupt(); scrubTo(e); });
scrub.addEventListener('pointermove', (e) => { if (scrubbing) scrubTo(e); });
scrub.addEventListener('pointerup', () => { scrubbing = false; scrub.classList.remove('show-tip'); });
scrub.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); interrupt(); goPage(currentPage + (e.key === 'ArrowRight' ? 1 : -1)); }
});

// ---------- start
let started = false;
function firstReady() {
  if (started) return; started = true;
  setTimeout(() => $('loader').classList.add('done'), 150);
}
addEventListener('resize', () => {
  const z = view.s / sFit; measure(); view.s = sFit * z; clampView(view);
  if (director.playing) director.start(true);
  wake();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && director.playing) director.stop(); });

measure();
view.s = sFit; view.cy = vh / 2 / view.s - 64 / view.s - HEAD;    // open at the very top: the trailer, then page 1
try {
  const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (saved && saved.f > 0.01 && saved.f < 0.985) {
    view.s = sFit * clamp(saved.z || 1, 0.5, 4); view.cy = saved.f * DOC_H;
    setTimeout(() => toast(`Resumed at page ${pad(clamp(Math.floor(view.cy / (PH + GAP)), 0, N - 1))} · Home to start over`), 900);
  }
} catch (e) {}
clampView(view);
onPage();
fetch('beats.json').then((r) => r.json()).then((cells) => director.build(cells)).catch(() => director.build({}));
wake();
canvas.focus();
