// PWNTECHX hub: the repository as a map. Six category worlds orbit the Codex core; each subject inside a world
// has its own 3D emblem. The catalogue itself is plain HTML in index.html (#catalog): this file only reads it.
import * as THREE from 'three';
window.__hub = true;
const root = document.documentElement;
root.classList.add('app');
const $ = (id) => document.getElementById(id);
const css = getComputedStyle(root);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobileQ = matchMedia('(max-width:860px), (max-aspect-ratio:9/10)');
const GOLD = 0xe8b84b;
const TAU = Math.PI * 2;
const SHORT = { live: 'LIVE', science: 'SCIENCE', survival: 'SURVIVAL', nodes: 'NODES', society: 'SOCIETY', creative: 'CREATIVE', lab: 'LAB' };

// ---------- catalogue (read from the page)
const cats = [...document.querySelectorAll('#catalog .cat')].map((sec) => ({
  id: sec.dataset.cat, name: sec.querySelector('h2').textContent.trim(), blurb: sec.dataset.blurb,
  color: css.getPropertyValue(sec.dataset.var).trim() || '#e8b84b', world: sec.dataset.world !== 'no',
  subs: [...sec.querySelectorAll('.sub')].map((s) => ({ id: s.dataset.sub, name: s.querySelector('h3').textContent.trim(), emblem: s.dataset.emblem, cards: [...s.querySelectorAll('a.card')] })),
}));
cats.forEach((c) => { c.count = c.subs.reduce((n, s) => n + s.cards.length, 0); c.subs.forEach((s) => (s.cat = c)); });
const worlds = cats.filter((c) => c.world);
const titleOf = (a) => [...a.querySelectorAll('.card-title')].map((e) => e.textContent.trim()).join(' · ');
const textOf = (el) => (el ? el.innerHTML.replace(/<br\s*\/?>/g, ' · ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '');

// NEW marks for the latest works
const latest = ($('latest').dataset.hrefs || '').split(',').filter(Boolean);
latest.forEach((h) => {
  const a = document.querySelector(`#catalog a.card[href="${CSS.escape(h)}"]`);
  if (!a) return;
  const t = a.querySelector('.card-title'); if (t) t.insertAdjacentHTML('beforeend', '<span class="new">NEW</span>');
  const l = document.createElement('a'); l.href = h; l.target = '_blank'; l.textContent = titleOf(a).replace('NEW', '').trim().toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase());
  $('latest').appendChild(l);
});

// ---------- dock and map labels
const dock = $('dockRow');
worlds.forEach((c, i) => {
  const b = document.createElement('button'); b.className = 'cb'; b.style.setProperty('--c', c.color); b.dataset.cat = c.id;
  b.innerHTML = `${SHORT[c.id] || c.name}<em>${c.count}</em>`; b.title = `${c.name} · ${c.count} works (${i + 1})`;
  b.onclick = () => go(c); b.onmouseenter = () => setHover(c); b.onmouseleave = () => setHover(null);
  dock.appendChild(b); c.dockBtn = b;
});
const labels = $('labels');
const satLayer = document.createElement('div'); satLayer.className = 'layer sats'; document.querySelector('.hub').appendChild(satLayer);
worlds.forEach((c) => {
  const l = document.createElement('button'); l.className = 'wl'; l.style.setProperty('--c', c.color);
  l.innerHTML = `<b><span class="full">${c.name}</span><span class="short">${SHORT[c.id]}</span></b><span>${c.count} WORKS · ${c.subs.length} ${c.subs.length > 1 ? 'SUBJECTS' : 'SUBJECT'}</span><i>${c.blurb}</i>`;
  l.onclick = () => go(c); l.onmouseenter = () => setHover(c); l.onmouseleave = () => setHover(null);
  labels.appendChild(l); c.label = l;
  c.subs.forEach((s) => {
    const sl = document.createElement('button'); sl.className = 'sl'; sl.style.setProperty('--c', c.color);
    sl.textContent = s.name.toUpperCase(); sl.onclick = () => go(c, s, true);
    satLayer.appendChild(sl); s.label = sl;
  });
});

// ---------- routing: #science, #science/physics
let route = { cat: null, sub: null };
function parse() {
  const [c, s] = decodeURIComponent(location.hash.slice(1)).split('/');
  const cat = cats.find((x) => x.id === c);
  if (!cat) return { cat: null, sub: null };
  return { cat, sub: cat.subs.find((x) => x.id === s) || cat.subs[0] };
}
function go(cat, sub, replace) {
  const h = cat ? `#${cat.id}${sub && sub !== cat.subs[0] ? '/' + sub.id : ''}` : '';
  if (location.hash === h || (!h && !location.hash)) return apply();
  const url = location.pathname + location.search + h;
  if (replace && route.cat) history.replaceState(null, '', url); else history.pushState(null, '', url);
  apply();
}
addEventListener('popstate', apply);
addEventListener('hashchange', apply);

function apply() {
  const r = parse(); const was = route; route = r;
  if (was.cat === r.cat && was.sub === r.sub && document.body.dataset.ready) return;
  document.body.dataset.ready = '1';
  document.body.dataset.view = r.cat ? 'cat' : 'home';
  if (r.cat) {
    root.style.setProperty('--c', r.cat.color);
    renderPanel(was.cat !== r.cat);
    document.title = `${r.sub.name} · ${r.cat.name} — PWNTECHX`;
    if (r.cat.id === 'creative') world3d?.loadComic();
  } else {
    root.style.removeProperty('--c');
    document.title = 'PWNTECHX — Solution Repository';
  }
  setHover(null);
  world3d?.onRoute(r);
}

// ---------- panel
const tabs = $('tabs'), body = $('pBody');
function renderPanel(newCat) {
  const { cat, sub } = route;
  const wi = worlds.indexOf(cat);
  $('pNum').textContent = wi >= 0 ? `0${wi + 1} / 0${worlds.length}` : 'LAB';
  $('pCount').textContent = `· ${cat.count} WORKS`;
  $('pName').innerHTML = cat.name.replace(/ & /, ' <span>&amp;</span> ');
  $('pBlurb').textContent = cat.blurb;
  tabs.innerHTML = '';
  cat.subs.forEach((s) => {
    const t = document.createElement('button'); t.className = 'tab'; t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', String(s === sub)); t.innerHTML = `${s.name.toUpperCase()}<em>${s.cards.length}</em>`;
    t.onclick = () => go(cat, s, true);
    tabs.appendChild(t);
    if (s === sub) requestAnimationFrame(() => t.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
  });
  body.innerHTML = `<div class="subhead"><b>${sub.name}</b><span>${sub.cards.length} ${sub.cards.length > 1 ? 'WORKS' : 'WORK'}</span></div>`;
  const grid = document.createElement('div'); grid.className = 'card-grid';
  sub.cards.forEach((a, i) => { const c = a.cloneNode(true); c.style.animationDelay = `${i * 35}ms`; grid.appendChild(c); });
  body.appendChild(grid); body.scrollTop = 0;
  const foot = document.querySelector('.panel .foot');
  if (wi >= 0) {
    const p = worlds[(wi + worlds.length - 1) % worlds.length], n = worlds[(wi + 1) % worlds.length];
    foot.style.display = '';
    $('prevCat').textContent = `← ${SHORT[p.id]}`; $('prevCat').onclick = () => go(p, null, true);
    $('nextCat').textContent = `${SHORT[n.id]} →`; $('nextCat').onclick = () => go(n, null, true);
  } else foot.style.display = 'none';
  if (newCat && !mobileQ.matches) $('back').focus({ preventScroll: true });
}
$('back').onclick = () => go(null);
// ---------- the title: tapping it pings the network
// A charge runs through the letters from both ends to the middle, over the core, then the core broadcasts to every world.
const homeLink = $('homeLink');
const letters = [...homeLink.textContent].map((ch) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true'); return s; });
homeLink.textContent = ''; letters.forEach((s) => homeLink.append(s)); homeLink.classList.add('split');
let waving = false;
function chargeTitle() {
  if (waving) return; waving = true;
  const mid = (letters.length - 1) / 2, step = reduce ? 0 : 70;
  letters.forEach((s, i) => s.animate(reduce
    ? [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }]
    : [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateY(-.12em) scale(1.07)', filter: 'brightness(1.9)', offset: 0.35 }, { transform: 'none', filter: 'brightness(1)' }],
    { duration: reduce ? 500 : 650, delay: (mid - Math.abs(i - mid)) * step, easing: 'cubic-bezier(.2,.8,.2,1)' }));
  setTimeout(() => { waving = false; }, 900);
}
homeLink.onclick = (e) => {
  e.preventDefault();
  const fromCat = !!route.cat;
  go(null); chargeTitle();
  if (world3d && world3d.ping) setTimeout(() => world3d.ping(), fromCat ? 950 : 430);   // the charge reaches the middle, then drops into the core
};

// ---------- the tagline: one phrase at a time, arriving as a scrambled signal that decodes left to right
(() => {
  const tag = document.querySelector('.brand .tagline'); if (!tag) return;
  const full = tag.textContent.replace(/\s+/g, ' ').trim();
  const PHRASES = full.split(' · ').map((x) => x.trim()).filter(Boolean);
  if (reduce || PHRASES.length < 2) return;                          // reduced motion: the static line stays
  tag.innerHTML = '';
  const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = full;
  const rot = document.createElement('span'); rot.className = 'rot'; rot.setAttribute('aria-hidden', 'true');
  tag.append(sr, rot);
  const GLYPHS = '01<>/\\[]{}#*+=~:';
  let k = 0;
  function show(text) {
    let r = 0;
    const iv = setInterval(() => {
      if (document.hidden) return;
      let out = text.slice(0, r).replace(/&/g, '&amp;').replace(/</g, '&lt;'), noise = '';
      for (let i = r; i < text.length; i++) noise += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      rot.innerHTML = out + (noise ? '<i>' + noise.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</i>' : '');
      if (r >= text.length) { clearInterval(iv); setTimeout(next, 3400); }
      r += text.length > 12 ? 1 : 0.5;
    }, 45);
  }
  function next() { show(PHRASES[k]); k = (k + 1) % PHRASES.length; }
  next();
})();

// ---------- search
const pal = $('palette'), q = $('q'), results = $('results');
const index = [];
cats.forEach((c) => c.subs.forEach((s) => {
  index.push({ sub: s, c, title: s.name, k: SHORT[c.id], d: `${s.cards.length} works`, href: `#${c.id}${s !== c.subs[0] ? '/' + s.id : ''}`, text: `${s.name} ${c.name}`.toLowerCase() });
  s.cards.forEach((a) => index.push({ c, title: titleOf(a).replace(/NEW$/, ''), k: textOf(a.querySelector('.card-tag')), d: s.name, href: a.getAttribute('href'), card: true,
    text: `${a.textContent} ${s.name} ${c.name}`.replace(/\s+/g, ' ').toLowerCase() }));
}));
let sel = 0, shown = [];
function search() {
  const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  shown = terms.length ? index.filter((it) => terms.every((t) => it.text.includes(t))).slice(0, 60) : index.filter((it) => !it.card);
  sel = 0;
  results.innerHTML = shown.length ? '' : '<li class="empty">Nothing matches. Try a broader word.</li>';
  shown.forEach((it, i) => {
    const li = document.createElement('li'); const a = document.createElement('a');
    a.href = it.href; if (it.card) a.target = '_blank'; a.style.setProperty('--c', it.c.color); a.setAttribute('role', 'option');
    a.innerHTML = `<span class="k"></span><span class="t"></span><span class="d"></span>`;
    a.querySelector('.k').textContent = it.card ? it.k : `SUBJECT · ${it.k}`; a.querySelector('.t').textContent = it.title; a.querySelector('.d').textContent = it.d;
    a.onclick = () => closeSearch();
    a.onmousemove = () => { if (sel !== i) { sel = i; mark(); } };
    li.appendChild(a); results.appendChild(li);
  });
  mark();
}
function mark() { [...results.querySelectorAll('a')].forEach((a, i) => a.classList.toggle('sel', i === sel)); results.querySelectorAll('a')[sel]?.scrollIntoView({ block: 'nearest' }); }
function openSearch() { pal.classList.add('open'); q.value = ''; search(); setTimeout(() => q.focus(), 0); }
function closeSearch() { pal.classList.remove('open'); }
$('openSearch').onclick = openSearch;
q.addEventListener('input', search);
q.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length); mark(); }
  else if (e.key === 'Enter') { e.preventDefault(); results.querySelectorAll('a')[sel]?.click(); }
});
pal.addEventListener('click', (e) => { if (e.target === pal) closeSearch(); });

// ---------- keyboard
let hoverIdx = -1;
addEventListener('keydown', (e) => {
  if (pal.classList.contains('open')) { if (e.key === 'Escape') closeSearch(); return; }
  if (e.target.closest?.('input, textarea')) return;
  if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(); return; }
  if (e.key === 'Escape' && route.cat) { go(null); return; }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= worlds.length && !e.ctrlKey && !e.metaKey && !e.altKey) { go(worlds[n - 1]); return; }
  if (route.cat && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const subs = route.cat.subs, i = subs.indexOf(route.sub);
    go(route.cat, subs[(i + (e.key === 'ArrowRight' ? 1 : -1) + subs.length) % subs.length], true); e.preventDefault();
  } else if (!route.cat && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    hoverIdx = (hoverIdx + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + worlds.length) % worlds.length;
    setHover(worlds[hoverIdx]); e.preventDefault();
  } else if (!route.cat && e.key === 'Enter' && hover) go(hover);
});

let hover = null;
function setHover(c) {
  if (route.cat) c = null;
  if (c?.id === 'creative') world3d?.loadComic();      // fetch the comic art only when someone heads that way
  hover = c;
  worlds.forEach((w) => { w.label?.classList.toggle('hot', w === c); w.dockBtn?.classList.toggle('hot', w === c); });
  if (c) hoverIdx = worlds.indexOf(c);
}

// ======================================================================= 3D
let world3d = null;
try { world3d = build3D(); } catch (err) { console.warn('3D unavailable:', err); root.classList.add('nogl'); }
apply();

function build3D() {
  const canvas = $('world');
  // Quality follows the device: software GPUs and very weak machines start low, and the frame rate decides from there.
  let soft = (navigator.hardwareConcurrency || 4) <= 2;
  try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
        if (ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))) soft = true;
        gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) {}
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !soft && (devicePixelRatio || 1) < 2 });
  const maxScale = Math.min(devicePixelRatio || 1, 1.5);
  let scale = soft && !location.search.includes('hq') ? Math.min(maxScale, 0.6) : maxScale;
  renderer.setPixelRatio(scale);
  renderer.setClearColor(0x090909, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090909, 0.012);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
  const TAN = Math.tan(THREE.MathUtils.degToRad(20));
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2); sun.position.set(6, 9, 12); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8899ff, 0.7); rim.position.set(-8, -4, -6); scene.add(rim);
  const coreLight = new THREE.PointLight(GOLD, 60, 0, 2); scene.add(coreLight);

  // ----- shared textures and helpers
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const dotTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const col = (c) => new THREE.Color(c);
  // Phong instead of PBR: the same faceted, lit look for a fraction of the per-pixel cost.
  // Materials are shared by look, so dozens of meshes use a handful of materials.
  const matCache = new Map();
  const std = (c, o = {}) => {
    const key = new THREE.Color(c).getHex() + JSON.stringify(o, (k, v) => (v && v.isColor ? v.getHex() : v));
    let m = matCache.get(key);
    if (!m) {
      const { metal, ...rest } = o;
      m = new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: 0.22, flatShading: true, shininess: metal ? 90 : 28, specular: metal ? 0x9a9a9a : 0x2a2a2a, ...rest });
      matCache.set(key, m);
    }
    return m;
  };
  const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, ...o });
  const additive = (c, op) => basic(c, { opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const lineMat = (c, op = 0.8) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: op });
  const edges = (geo, c, op = 0.6) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(c, op));
  const glow = (c, size, op = 0.6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); return s; };
  const pointsMat = (c, size, op = 0.9) => new THREE.PointsMaterial({ color: c, size, map: dotTex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
  const line = (pts, c, op) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(c, op));
  const dynLine = (n, c, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return new THREE.Line(g, lineMat(c, op)); };
  const dynPoints = (n, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return new THREE.Points(g, mat); };
  const G = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; };
  const fract = (x) => x - Math.floor(x);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ----- emblems: one per subject, each fits a sphere of radius ~1
  const E = {
    radar(c) {
      const plate = G(new THREE.Mesh(new THREE.CircleGeometry(1, 48), basic(c, { opacity: 0.07, side: THREE.DoubleSide })));
      [0.36, 0.68, 1].forEach((r) => plate.add(new THREE.Mesh(new THREE.RingGeometry(r - 0.014, r, 72), basic(c, { opacity: 0.55, side: THREE.DoubleSide }))));
      plate.add(line([new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)], c, 0.25), line([new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 1, 0)], c, 0.25));
      const sweep = new THREE.Mesh(new THREE.CircleGeometry(1, 32, 0, 0.9), additive(c, 0.3)); plate.add(sweep);
      const blips = [0, 1, 2, 3, 4].map(() => { const a = rnd() * TAU, r = 0.25 + rnd() * 0.65; const b = G(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), basic(0xffffff)), glow(c, 0.35, 0.8)); b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.01); b.userData.a = a; plate.add(b); return b; });
      plate.rotation.x = -0.95;
      return { g: G(plate), tick(t) { const a = t * 1.5; sweep.rotation.z = a; blips.forEach((b) => { const d = fract((a + 0.9 - b.userData.a) / TAU) * TAU; const k = Math.max(0.12, 1 - d / 3); b.children[1].material.opacity = k; b.scale.setScalar(0.7 + k * 0.6); }); } };
    },
    entangle(c) {
      const A = G(new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), std(c, { flatShading: false })), glow(c, 0.8, 0.7));
      const B = G(new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), std(GOLD, { flatShading: false })), glow(GOLD, 0.8, 0.7));
      const link = dynLine(2, 0xffffff, 0.5);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.006, 6, 96), basic(c, { opacity: 0.45 })); ring.rotation.x = 1.2;
      const wave = dynLine(90, GOLD, 0.6); wave.position.z = -0.25;
      const g = G(A, B, link, ring, wave); g.rotation.z = 0.2;
      return { g, tick(t) {
        const a = t * 1.3, p = new THREE.Vector3(Math.cos(a) * 0.66, Math.sin(a) * 0.66 * Math.cos(1.2), Math.sin(a) * 0.66 * Math.sin(1.2));
        A.position.copy(p); B.position.copy(p).multiplyScalar(-1);
        const lp = link.geometry.attributes.position; lp.setXYZ(0, p.x, p.y, p.z); lp.setXYZ(1, -p.x, -p.y, -p.z); lp.needsUpdate = true;
        const wp = wave.geometry.attributes.position;
        for (let i = 0; i < 90; i++) { const x = -1.15 + 2.3 * i / 89; wp.setXYZ(i, x, 0.16 * Math.sin(x * 9 - t * 4) * Math.cos(x * 1.35), 0); }
        wp.needsUpdate = true;
      } };
    },
    math(c) {
      const dodec = edges(new THREE.DodecahedronGeometry(0.62), GOLD, 0.75);
      const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2), std(c));
      const PHI = (1 + Math.sqrt(5)) / 2, pts = [], dots = [];
      for (let i = 0; i <= 320; i++) { const th = i / 320 * 12.6, r = 0.018 * Math.pow(PHI, th / (Math.PI / 2)); pts.push(new THREE.Vector3(Math.cos(th) * r, Math.sin(th) * r, 0)); }
      for (let k = 0; k <= 8; k++) { const th = k * Math.PI / 2, r = 0.018 * Math.pow(PHI, k); dots.push(new THREE.Vector3(Math.cos(th) * r, Math.sin(th) * r, 0)); }
      const spiral = G(line(pts, c, 0.9), new THREE.Points(new THREE.BufferGeometry().setFromPoints(dots), pointsMat(0xffffff, 0.09)));
      spiral.position.z = 0.05;
      return { g: G(dodec, inner, spiral), tick(t) { dodec.rotation.set(t * 0.17, t * 0.3, 0); inner.rotation.set(-t * 0.4, t * 0.2, 0); spiral.rotation.z = -t * 0.18; } };
    },
    space(c) {
      const base = col(c);
      const bands = canvasTex(256, 128, (g, w, h) => { for (let y = 0; y < h; y += 4) { const k = 0.55 + 0.45 * Math.sin(y * 0.21) * Math.cos(y * 0.057); const cc = base.clone().multiplyScalar(0.45 + 0.55 * k); g.fillStyle = `#${cc.getHexString()}`; g.fillRect(0, y, w, 4); } });
      const planet = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), new THREE.MeshPhongMaterial({ map: bands, shininess: 8, specular: 0x111111, emissive: c, emissiveIntensity: 0.08 }));
      const ring = G(new THREE.Mesh(new THREE.RingGeometry(0.7, 0.98, 96), basic(c, { opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })),
        new THREE.Mesh(new THREE.RingGeometry(0.74, 0.755, 96), basic(GOLD, { opacity: 0.7, side: THREE.DoubleSide })));
      ring.rotation.set(-1.25, 0.28, 0);
      const ship = G(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 8), std(0xffffff)), glow(GOLD, 0.3, 0.9));
      ship.children[0].rotation.z = -Math.PI / 2;
      return { g: G(planet, ring, ship), tick(t) {
        planet.rotation.y = t * 0.25; const a = t * 0.7;
        ship.position.set(Math.cos(a) * 1.08, Math.sin(a) * 0.32, Math.sin(a) * 0.6); ship.rotation.z = a + Math.PI / 2;
      } };
    },
    helix(c) {
      const g = new THREE.Group(), n = 120, s1 = [], s2 = [], rungs = [];
      for (let i = 0; i < n; i++) { const y = -0.95 + 1.9 * i / (n - 1), a = i * 0.13; s1.push(new THREE.Vector3(Math.cos(a) * 0.38, y, Math.sin(a) * 0.38)); s2.push(new THREE.Vector3(-Math.cos(a) * 0.38, y, -Math.sin(a) * 0.38)); if (i % 6 === 0) rungs.push(s1[i], s2[i]); }
      g.add(line(s1, c, 0.9), line(s2, GOLD, 0.9));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rungs), lineMat(0xffffff, 0.35)));
      g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(rungs), pointsMat(c, 0.1)));
      const w = G(g); w.rotation.z = 0.35;
      return { g: w, tick(t) { g.rotation.y = t * 0.6; } };
    },
    lattice(c) {
      const g = new THREE.Group(), cells = [], segs = [];
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), std(0xffffff, { emissive: col(c), emissiveIntensity: 0.25 }), 27);
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        const p = new THREE.Vector3(x * 0.46, y * 0.46, z * 0.46); cells.push({ p, k: x + y + z });
        if (x < 1) segs.push(p, new THREE.Vector3((x + 1) * 0.46, y * 0.46, z * 0.46));
        if (y < 1) segs.push(p, new THREE.Vector3(x * 0.46, (y + 1) * 0.46, z * 0.46));
        if (z < 1) segs.push(p, new THREE.Vector3(x * 0.46, y * 0.46, (z + 1) * 0.46));
      }
      g.add(inst, new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), lineMat(GOLD, 0.3)));
      const M = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), base = col(c), lit = col(c).lerp(col(0xffffff), 0.6), cc = new THREE.Color();
      return { g: G(g), tick(t) {
        g.rotation.set(0.5 + t * 0.12, t * 0.25, 0);
        cells.forEach((e, i) => { const k = Math.max(0, Math.sin(t * 2.2 - e.k * 1.1)); inst.setMatrixAt(i, M.compose(e.p, Q, S.setScalar(1 + k * 0.8))); inst.setColorAt(i, cc.copy(base).lerp(lit, k)); });
        inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
      } };
    },
    pulse(c) {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), std(c));
      const shell = edges(new THREE.IcosahedronGeometry(0.6, 1), c, 0.35);
      const halo = glow(c, 2.2, 0.35);
      const ecg = dynLine(160, GOLD, 0.8);
      return { g: G(halo, core, shell, ecg), tick(t) {
        const ph = t * 2.4, beat = Math.pow(Math.max(0, Math.sin(ph)), 12) * 0.16 + Math.pow(Math.max(0, Math.sin(ph - 0.55)), 12) * 0.09;
        core.scale.setScalar(1 + beat); halo.material.opacity = 0.3 + beat * 2; shell.rotation.y = t * 0.2; core.rotation.y = -t * 0.1;
        const p = ecg.geometry.attributes.position;
        for (let i = 0; i < 160; i++) { const a = i / 159 * TAU, d = fract((a - t * 1.8) / TAU) * TAU, spike = d < 0.25 ? Math.sin(d / 0.25 * Math.PI) * (d < 0.12 ? 0.22 : -0.1) : 0, r = 0.9 + spike; p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, 0); }
        p.needsUpdate = true;
      } };
    },
    terrain(c) {
      const geo = new THREE.PlaneGeometry(1.5, 1.5, 30, 30); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.max(0, 1 - Math.max(Math.abs(x), Math.abs(z)) / 0.75); p.setY(i, (0.16 * Math.sin(x * 4.2) * Math.cos(z * 3.6) + 0.07 * Math.sin(x * 9 + z * 7) + 0.05) * Math.pow(edge, 0.4)); }
      geo.computeVertexNormals();
      const land = new THREE.Mesh(geo, std(c, { emissiveIntensity: 0.12 }));
      const water = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), basic(0x4a9eff, { opacity: 0.32, depthWrite: false })); water.rotation.x = -Math.PI / 2; water.position.y = 0.02;
      const hut = G(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.12), std(GOLD)), glow(GOLD, 0.4, 0.6)); hut.position.set(0.18, 0.22, -0.12);
      const g = G(land, water, hut); g.rotation.y = Math.PI / 4;
      const w = G(g); w.rotation.x = 0.55;
      return { g: w, tick(t) { g.rotation.y = Math.PI / 4 + t * 0.15; water.position.y = 0.02 + Math.sin(t * 0.8) * 0.015; } };
    },
    city(c) {
      const g = new THREE.Group(), towers = [];
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 1.5), std(0x1a1a1a, { emissive: col(0x000000) })); g.add(base);
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(0xffffff, { emissive: col(c), emissiveIntensity: 0.18 }), 36);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const d = Math.hypot(i - 2.5, j - 2.5), h = 0.12 + (1 - d / 3.6) * 0.7 * (0.5 + rnd() * 0.5);
        inst.setColorAt(towers.length, col(c).multiplyScalar(0.55 + rnd() * 0.45));
        towers.push({ x: (i - 2.5) * 0.23, z: (j - 2.5) * 0.23, h, ph: rnd() * TAU });
      }
      g.add(inst); g.position.y = -0.3; const w = G(g); w.rotation.x = 0.5;
      const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion();
      return { g: w, tick(t) {
        g.rotation.y = t * 0.18;
        towers.forEach((e, i) => { const h = e.h * (0.8 + 0.2 * Math.sin(t * 0.7 + e.ph)); inst.setMatrixAt(i, M.compose(P.set(e.x, h / 2, e.z), Q, S.set(0.17, h, 0.17))); });
        inst.instanceMatrix.needsUpdate = true;
      } };
    },
    solids(c) {
      const tet = edges(new THREE.TetrahedronGeometry(0.42), GOLD, 0.9), oct = edges(new THREE.OctahedronGeometry(0.66), c, 0.7), ico = edges(new THREE.IcosahedronGeometry(0.95), GOLD, 0.35);
      const heart = G(new THREE.Mesh(new THREE.DodecahedronGeometry(0.17), std(GOLD)), glow(GOLD, 1.0, 0.6));
      return { g: G(ico, oct, tet, heart), tick(t) { tet.rotation.set(t * 0.5, t * 0.3, 0); oct.rotation.set(-t * 0.2, -t * 0.35, 0); ico.rotation.set(t * 0.08, t * 0.12, 0); heart.rotation.y = t; } };
    },
    network(c) {
      const g = new THREE.Group(), nodes = [], n = 6;
      for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; nodes.push(new THREE.Vector3(Math.cos(a) * r * 0.75, y * 0.75, Math.sin(a) * r * 0.75)); }
      const segs = []; nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i) segs.push(a, b); }));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), lineMat(c, 0.28)));
      nodes.forEach((p, i) => { const m = G(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), std(i % 2 ? GOLD : c, { flatShading: false })), glow(i % 2 ? GOLD : c, 0.6, 0.6)); m.position.copy(p); g.add(m); });
      const pulses = [0, 1, 2, 3].map((k) => { const s = glow(0xffffff, 0.22, 0.9); s.userData = { a: nodes[k], b: nodes[(k * 2 + 3) % n], o: k * 0.27 }; g.add(s); return s; });
      return { g: G(g), tick(t) { g.rotation.y = t * 0.25; g.rotation.x = Math.sin(t * 0.3) * 0.2; pulses.forEach((s) => s.position.lerpVectors(s.userData.a, s.userData.b, fract(t * 0.5 + s.userData.o))); } };
    },
    ufo(c) {
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.66, 40, 14), std(col(0x9aa0a8).lerp(col(c), 0.25), { metal: true, emissiveIntensity: 0.05, flatShading: false })); disc.scale.y = 0.2;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 12, 0, TAU, 0, Math.PI / 2), basic(c, { opacity: 0.55 })); dome.position.y = 0.08;
      const lg = new THREE.BufferGeometry(), lp = [], lcol = new Float32Array(36);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; lp.push(Math.cos(a) * 0.6, -0.02, Math.sin(a) * 0.6); }
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lcol, 3));
      const lm = pointsMat(0xffffff, 0.09, 1); lm.vertexColors = true; const lights = new THREE.Points(lg, lm), lc = col(c);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 40, 1, true), additive(c, 0.13)); beam.position.y = -0.6;
      const craft = G(disc, dome, lights);
      const g = G(beam, craft, glow(c, 1.4, 0.25)); g.position.y = 0.3;
      const w = G(g); w.rotation.x = 0.25;
      return { g: w, tick(t) { craft.rotation.y = t * 0.6; g.position.y = 0.3 + Math.sin(t * 1.1) * 0.06; for (let i = 0; i < 12; i++) { const k = 0.25 + 0.75 * Math.max(0, Math.sin(t * 3 - i * 0.52)); lcol[i * 3] = lc.r * k; lcol[i * 3 + 1] = lc.g * k; lcol[i * 3 + 2] = lc.b * k; } lg.attributes.color.needsUpdate = true; beam.material.opacity = 0.1 + 0.05 * Math.sin(t * 2); } };
    },
    vortex(c) {
      const n = 700, pts = dynPoints(n, pointsMat(c, 0.05, 0.85)), u0 = Float32Array.from({ length: n }, () => rnd()), sp = Float32Array.from({ length: n }, () => 0.7 + rnd() * 0.6);
      const g = G(pts, glow(GOLD, 0.9, 0.8)); const w = G(g); w.rotation.x = 0.55;
      return { g: w, tick(t) {
        const p = pts.geometry.attributes.position;
        for (let i = 0; i < n; i++) { const u = fract(u0[i] - t * 0.07 * sp[i]), r = 0.06 + 0.94 * u, a = u * 11 + t * (1.6 - u); p.setXYZ(i, Math.cos(a) * r, (u - 0.5) * 0.9 * u - 0.1, Math.sin(a) * r); }
        p.needsUpdate = true;
      } };
    },
    breath(c) {
      const n = 180, a = dynPoints(n, pointsMat(c, 0.06)), b = dynPoints(n, pointsMat(GOLD, 0.045, 0.7)), core = glow(c, 1.4, 0.5);
      const jit = Float32Array.from({ length: n }, () => rnd());
      return { g: G(core, a, b), tick(t) {
        const br = Math.sin(t * 0.85), pa = a.geometry.attributes.position, pb = b.geometry.attributes.position;
        for (let i = 0; i < n; i++) { const ang = i / n * TAU, r1 = 0.6 + br * 0.16 + Math.sin(ang * 5 + t) * 0.03 + jit[i] * 0.04, r2 = 0.85 - br * 0.1 + Math.cos(ang * 3 - t * 0.7) * 0.04; pa.setXYZ(i, Math.cos(ang) * r1, Math.sin(ang) * r1, 0); pb.setXYZ(i, Math.cos(ang + t * 0.1) * r2, Math.sin(ang + t * 0.1) * r2, -0.05); }
        pa.needsUpdate = pb.needsUpdate = true; core.material.opacity = 0.35 + br * 0.2; core.scale.setScalar(1.3 + br * 0.3);
      } };
    },
    solar(c) {
      const sea = new THREE.PlaneGeometry(1.8, 1.8, 22, 22); sea.rotateX(-Math.PI / 2);
      const waves = new THREE.Mesh(sea, basic(c, { opacity: 0.35, wireframe: true }));
      const panels = new THREE.Group(), pg = new THREE.BoxGeometry(0.36, 0.02, 0.24);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const m = new THREE.Mesh(pg, std(0x18233a, { emissive: col(c), emissiveIntensity: 0.18, metal: true })); m.add(edges(pg, GOLD, 0.6)); m.position.set((i - 1) * 0.44, 0.22, (j - 0.5) * 0.4); m.rotation.x = -0.45; panels.add(m); }
      const sunG = glow(GOLD, 1.0, 0.9); sunG.position.set(0.55, 0.85, -0.5);
      const g = G(waves, panels, sunG); g.position.y = -0.15; const w = G(g); w.rotation.x = 0.4;
      return { g: w, tick(t) {
        g.rotation.y = Math.sin(t * 0.2) * 0.5; const p = sea.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.05 * Math.sin(x * 4 + t * 1.5) + 0.035 * Math.cos(z * 5 + t)); }
        p.needsUpdate = true;
      } };
    },
    comic(c) {
      const pages = [-1, 0, 1].map((k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), basic(0x1a1a22, { side: THREE.DoubleSide, transparent: false }));
        m.add(edges(new THREE.PlaneGeometry(0.6, 1.2), c, 0.8));
        m.position.set(k * 0.44, -k * k * 0.04, -Math.abs(k) * 0.12 + (k === 0 ? 0.1 : 0)); m.rotation.z = -k * 0.2; m.userData.k = k; return m;
      });
      return { g: G(...pages, glow(c, 1.8, 0.2)), pages, tick(t) { pages.forEach((m) => { m.rotation.y = Math.sin(t * 0.6 + m.userData.k) * 0.18; m.position.y = -(m.userData.k ** 2) * 0.04 + Math.sin(t * 0.8 + m.userData.k * 2) * 0.03; }); } };
    },
    book(c) {
      const paper = 0xe9e2cf;
      const lines = canvasTex(128, 176, (g, w, h) => { g.fillStyle = '#ece5d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#b7ad95'; for (let y = 14; y < h - 10; y += 9) g.fillRect(12, y, (w - 24) * (0.6 + 0.4 * Math.abs(Math.sin(y * 1.7))), 2.5); });
      const pageGeo = new THREE.PlaneGeometry(0.6, 0.84); pageGeo.rotateX(-Math.PI / 2);
      const pageMat = new THREE.MeshLambertMaterial({ map: lines }), flipMat = new THREE.MeshLambertMaterial({ map: lines, side: THREE.DoubleSide });
      const half = (x) => { const blk = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.84), std(paper, { emissive: 0x000000, flatShading: false })); blk.position.set(x, 0, 0); const top = new THREE.Mesh(pageGeo, pageMat); top.position.y = 0.031; blk.add(top); return blk; };
      const cover = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.92), std(c)); cover.position.y = -0.045;
      const flips = [0, 0.5].map(() => { const pg = pageGeo.clone(); pg.translate(0.3, 0, 0); const m = new THREE.Mesh(pg, flipMat); const pivot = G(m); pivot.position.y = 0.035; return pivot; });
      const g = G(cover, half(-0.31), half(0.31), ...flips, glow(GOLD, 1.6, 0.18)); const w = G(g); w.rotation.x = 0.95;
      return { g: w, tick(t) { g.rotation.y = Math.sin(t * 0.35) * 0.25; flips.forEach((p, i) => { const f = fract(t * 0.22 + i * 0.5), e = f < 0.6 ? 0.5 - 0.5 * Math.cos(f / 0.6 * Math.PI) : 1; p.rotation.z = e * Math.PI * 0.98; p.visible = f < 0.62; }); } };
    },
    ribbon(c) {
      const rib = [[c, 0, 1], [GOLD, 2.1, 0.8], [0xffffff, 4.2, 0.45]].map(([cc, ph, op]) => ({ l: dynLine(160, cc, op), ph }));
      const sparks = dynPoints(24, pointsMat(GOLD, 0.07));
      return { g: G(...rib.map((r) => r.l), sparks), tick(t) {
        rib.forEach(({ l, ph }, k) => { const p = l.geometry.attributes.position; for (let i = 0; i < 160; i++) { const x = -1.1 + 2.2 * i / 159, env = Math.cos(x * 1.4); p.setXYZ(i, x, env * (0.35 * Math.sin(x * 3 + t * 1.1 + ph) + 0.1 * Math.sin(x * 7 - t * 1.7)), env * 0.3 * Math.cos(x * 2 + t * 0.6 + k)); } p.needsUpdate = true; });
        const lp = rib[0].l.geometry.attributes.position, sp = sparks.geometry.attributes.position;
        for (let i = 0; i < 24; i++) { const j = Math.floor(fract(i / 24 + t * 0.05) * 159); sp.setXYZ(i, lp.getX(j), lp.getY(j) + 0.06 * Math.sin(i + t * 2), lp.getZ(j)); }
        sp.needsUpdate = true;
      } };
    },
    bowl(c) {
      const prof = [[0, -0.36], [0.3, -0.35], [0.52, -0.22], [0.66, 0], [0.72, 0.16], [0.69, 0.17], [0.62, 0.02], [0.48, -0.17], [0.26, -0.28], [0, -0.3]].map(([x, y]) => new THREE.Vector2(x, y));
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), std(c, { flatShading: false, side: THREE.DoubleSide }));
      const soup = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), std(0xe6a52a, { flatShading: false, emissiveIntensity: 0.3 })); soup.rotation.x = -Math.PI / 2; soup.position.y = 0.06;
      const steam = [0, 1, 2].map((k) => ({ l: dynLine(40, 0xffffff, 0.3), k }));
      const g = G(bowl, soup, ...steam.map((s) => s.l)); g.position.y = -0.25; const w = G(g); w.rotation.x = 0.35;
      return { g: w, tick(t) { steam.forEach(({ l, k }) => { const p = l.geometry.attributes.position; for (let i = 0; i < 40; i++) { const u = i / 39, y = 0.1 + u * 0.95; p.setXYZ(i, (k - 1) * 0.22 + Math.sin(u * 6 - t * 2 + k * 2) * 0.07 * u, y, Math.cos(u * 5 - t * 1.6 + k) * 0.05 * u); } p.needsUpdate = true; l.material.opacity = 0.22 + 0.1 * Math.sin(t + k); }); } };
    },
    grid(c) {
      const box = edges(new THREE.BoxGeometry(1.1, 1.1, 1.1), c, 0.5), inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), std(c));
      return { g: G(box, inner, glow(c, 1.2, 0.3)), tick(t) { box.rotation.set(t * 0.15, t * 0.2, 0); inner.rotation.set(-t * 0.5, t * 0.7, 0); } };
    },
  };

  // ----- illustrated worlds (prototype): a wire globe holding a small scene, cel-shaded with ink outlines
  const toonRamp = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toonCache = new Map();
  const toon = (c) => { const k = new THREE.Color(c).getHex(); if (!toonCache.has(k)) toonCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: toonRamp })); return toonCache.get(k); };
  const INK = 0x0b0b0e;
  function ink(geo, fill, line = INK, op = 0.9) { const m = new THREE.Mesh(geo, toon(fill)); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), lineMat(line, op))); return m; }
  function platform(c) {
    const g = new THREE.Group();
    const top = ink(new THREE.CylinderGeometry(0.66, 0.7, 0.07, 48), 0x23232c, c, 0.9); g.add(top);
    g.position.y = -0.46; return g;
  }
  function screenTex(c, draw) { return canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#0a0f08'; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.fillStyle = c; draw(g, w, h); }); }
  // Bake a scene's still parts into one toon fill and one outline (2 draws instead of dozens).
  // What moves or changes colour is found by running the scene's own tick at several times, and is left alone.
  function bakeStatic(root, d) {
    const snap = new Map(), moved = new Set();
    const key = (o) => (o.material && o.material.color ? o.material.color.getHex() + ':' + o.material.opacity : '') + (o.visible ? 'v' : 'h');
    root.updateMatrixWorld(true);
    root.traverse((o) => snap.set(o, [o.matrixWorld.clone(), key(o)]));
    for (const tt of [0.37, 1.9, 3.3, 6.1, 11.7, 17.3]) {
      d.tick(tt); root.updateMatrixWorld(true);
      root.traverse((o) => { const s0 = snap.get(o); if (!s0 || !s0[0].equals(o.matrixWorld) || s0[1] !== key(o)) moved.add(o); });
    }
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
    const shown = (o) => { for (let a = o; a; a = a.parent) { if (!a.visible) return false; if (a === root) return true; } return true; };
    const fillOk = (o) => o.isMesh && !o.isInstancedMesh && o.material && o.material.isMeshToonMaterial && !o.material.map && !o.material.transparent;
    const lineOk = (o) => o.isLineSegments && o.material && o.material.isLineBasicMaterial && !o.material.vertexColors;
    const fills = [], lines = [];
    root.traverse((o) => {
      if (moved.has(o) || !shown(o)) return;
      if (lineOk(o)) lines.push(o);
      else if (fillOk(o)) { let ok = true; o.traverse((c) => { if (c !== o && (!lineOk(c) || moved.has(c))) ok = false; }); if (ok) fills.push(o); }
    });
    if (fills.length + lines.length < 4) return;
    const P = [], N = [], C = [], LP = [], LC = [];
    for (const o of fills) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld));
      const p = g.attributes.position, n = g.attributes.normal, c = o.material.color;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); }
    }
    for (const o of lines) {
      const g = o.geometry.clone(); g.applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld));
      const p = g.attributes.position, c = o.material.color, a = o.material.opacity;
      for (let i = 0; i < p.count; i++) { LP.push(p.getX(i), p.getY(i), p.getZ(i)); LC.push(c.r, c.g, c.b, a); }
    }
    // remove the originals (outline children of baked fills go with them)
    for (const o of lines) o.parent && o.parent.remove(o);
    for (const o of fills) o.parent && o.parent.remove(o);
    if (P.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      root.add(new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: toonRamp })));
    }
    if (LP.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(LC, 4));
      root.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true })));
    }
  }
  const DIORAMA = {
    science(c) {
      const g = new THREE.Group();
      const bench = new THREE.Group();
      bench.add(ink(new THREE.BoxGeometry(1.0, 0.06, 0.5), 0xe9e4d8));
      [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]].forEach(([x, z]) => { const l = ink(new THREE.BoxGeometry(0.05, 0.36, 0.05), 0x2a2a33); l.position.set(x, -0.21, z); bench.add(l); });
      bench.position.y = -0.06; bench.scale.set(0.95, 1, 1.1); g.add(bench);
      // conical flask with liquid
      const flaskP = [[0, 0], [0.16, 0], [0.17, 0.02], [0.06, 0.24], [0.05, 0.34], [0.065, 0.36]].map(([x, y]) => new THREE.Vector2(x, y));
      const flask = ink(new THREE.LatheGeometry(flaskP, 20), 0xcfeee6, 0x0b0b0e, 0.7); flask.position.set(-0.22, -0.03, 0.02); flask.scale.setScalar(1.35);
      const liquid = ink(new THREE.LatheGeometry([[0, 0], [0.15, 0], [0.155, 0.02], [0.1, 0.11], [0, 0.11]].map(([x, y]) => new THREE.Vector2(x, y)), 20), c);
      flask.add(liquid); g.add(flask);
      // microscope (removed at this scale)
      const mic = new THREE.Group(); mic.visible = false;
      mic.add(ink(new THREE.BoxGeometry(0.2, 0.04, 0.16), 0x2a2a33));
      const arm = ink(new THREE.BoxGeometry(0.05, 0.3, 0.05), 0xe9e4d8); arm.position.set(-0.06, 0.16, 0); arm.rotation.z = 0.25; mic.add(arm);
      const stage = ink(new THREE.BoxGeometry(0.14, 0.02, 0.12), 0x2a2a33); stage.position.set(0.02, 0.12, 0); mic.add(stage);
      const tube = ink(new THREE.CylinderGeometry(0.03, 0.035, 0.2, 12), 0xe9e4d8); tube.position.set(0.03, 0.27, 0); tube.rotation.z = 0.3; mic.add(tube);
      const lens = ink(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 10), c); lens.position.set(0.06, 0.17, 0); mic.add(lens);
      mic.position.set(0.22, -0.01, -0.04); g.add(mic);
      // test tube rack
      const rack = ink(new THREE.BoxGeometry(0.26, 0.04, 0.08), 0x2a2a33); rack.position.set(0.22, 0.0, 0.05); rack.scale.setScalar(1.3);
      [c, GOLD, 0xe46a7a].forEach((cc, i) => { const t = ink(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), cc); t.position.set(-0.08 + i * 0.08, 0.08, 0); rack.add(t); });
      g.add(rack);
      // the atom above the bench
      const atom = new THREE.Group(); atom.position.y = 0.5; atom.scale.setScalar(1.25);
      atom.add(ink(new THREE.IcosahedronGeometry(0.07, 1), GOLD));
      const shells = [0, 1, 2].map((k) => { const sh = new THREE.Group(); sh.rotation.set(k * 1.05, k * 0.6, 0); sh.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.006, 6, 64), basic(c, { opacity: 0.9 }))); const e = ink(new THREE.SphereGeometry(0.028, 10, 8), 0xffffff); e.position.x = 0.24; sh.add(e); atom.add(sh); return sh; });
      g.add(atom);
      return { g, tick(t) { shells.forEach((sh, k) => (sh.children[1].position.set(Math.cos(t * (1.6 + k * 0.4) + k) * 0.24, Math.sin(t * (1.6 + k * 0.4) + k) * 0.24, 0))); atom.rotation.y = t * 0.4; liquid.scale.y = 1 + 0.06 * Math.sin(t * 2); } };
    },
    live(c) {
      const g = new THREE.Group();
      const wave = screenTex(c, (x, w, h) => { x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= w; i++) { const y = h / 2 + Math.sin(i / w * TAU * 2) * 28 + Math.sin(i / w * TAU * 7) * 10; i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); x.globalAlpha = 0.25; for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 1, h); });
      wave.wrapS = THREE.RepeatWrapping;
      const bars = screenTex(c, (x, w, h) => { for (let i = 0; i < 9; i++) { const bh = 20 + Math.abs(Math.sin(i * 1.7)) * 100; x.fillRect(14 + i * 26, h - 14 - bh, 16, bh); } });
      const feed = screenTex(c, (x, w, h) => { x.font = 'bold 18px monospace'; ['SIGNAL ▲ 24', 'SCIENCE  12', 'SPACE    08', 'NATURE   05', 'YOUTUBE  ✓'].forEach((l, i) => x.fillText(l, 14, 32 + i * 27)); });
      const screens = [[-0.5, wave, 0.55], [0, bars, 0], [0.5, feed, -0.55]].map(([x, tex, ry]) => {
        const s = new THREE.Group();
        s.add(ink(new THREE.BoxGeometry(0.46, 0.3, 0.03), 0x1d1d24, c, 0.8));
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ map: tex })); face.position.z = 0.017; s.add(face);
        const post = ink(new THREE.BoxGeometry(0.03, 0.22, 0.03), 0x2a2a33); post.position.y = -0.26; s.add(post);
        s.position.set(x * 1.05, 0.02, Math.abs(x) * 0.35); s.rotation.y = ry; s.scale.setScalar(1.15); g.add(s); return s;
      });
      // dish antenna with signal rings
      const dish = new THREE.Group(); dish.position.set(0, 0.46, -0.18); dish.scale.setScalar(1.3);
      const bowl = ink(new THREE.SphereGeometry(0.16, 20, 10, 0, TAU, 0, Math.PI / 2.4), 0xe9e4d8); bowl.rotation.x = Math.PI; dish.add(bowl);
      const tip = ink(new THREE.SphereGeometry(0.025, 8, 6), c); tip.position.y = 0.1; dish.add(tip);
      const mast = ink(new THREE.BoxGeometry(0.03, 0.3, 0.03), 0x2a2a33); mast.position.set(0, 0.25, -0.18); g.add(mast, dish);
      const rings = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 48), basic(c, { opacity: 0.8 })); r.rotation.x = Math.PI / 2; g.add(r); return r; });
      return { g, tick(t) {
        wave.offset.x = t * 0.25; dish.rotation.y = Math.sin(t * 0.5) * 0.8; dish.rotation.x = -0.5;
        tip.visible = Math.sin(t * 5) > -0.3;
        rings.forEach((r, i) => { const f = fract(t * 0.35 + i * 0.5); r.position.set(0, 0.6 + f * 0.35, -0.18); r.scale.setScalar(1 + f * 2.2); r.material.opacity = 0.8 * (1 - f); });
      } };
    },
    survival(c) {
      const g = new THREE.Group(), FLOOR = -0.42;
      const cabin = new THREE.Group(); cabin.position.set(-0.2, FLOOR + 0.13, -0.08);
      cabin.add(ink(new THREE.BoxGeometry(0.42, 0.26, 0.4), 0xc98a55));
      const tri = new THREE.Shape([new THREE.Vector2(-0.2, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, 0.17)]);
      const rg = new THREE.ExtrudeGeometry(tri, { depth: 0.48, bevelEnabled: false }); rg.translate(0, 0, -0.24); rg.rotateY(Math.PI / 2);
      const roof = ink(rg, 0x8a3b2a); roof.position.y = 0.13; cabin.add(roof);
      const chimney = ink(new THREE.BoxGeometry(0.05, 0.12, 0.05), 0x6b6b72); chimney.position.set(0.12, 0.25, -0.05); cabin.add(chimney);
      const door = ink(new THREE.BoxGeometry(0.08, 0.15, 0.01), 0x3a2418); door.position.set(-0.08, -0.055, 0.202); cabin.add(door);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.01), basic(0xffd27a, { transparent: false })); win.position.set(0.1, 0.0, 0.202); cabin.add(win);
      g.add(cabin);
      const tank = new THREE.Group(); tank.position.set(0.28, FLOOR, -0.18);
      const tb = ink(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 16), 0x8aa0b4); tb.position.y = 0.2; tank.add(tb);
      const tt = ink(new THREE.ConeGeometry(0.11, 0.07, 16), 0x5f7386); tt.position.y = 0.375; tank.add(tt);
      [[-0.06, -0.05], [0.06, -0.05], [0, 0.07]].forEach(([x, z]) => { const l = ink(new THREE.BoxGeometry(0.02, 0.07, 0.02), 0x2a2a33); l.position.set(x, 0.035, z); tank.add(l); });
      g.add(tank);
      const tree = new THREE.Group(); tree.position.set(0.32, FLOOR, 0.2);
      const trunk = ink(new THREE.CylinderGeometry(0.025, 0.03, 0.1, 8), 0x5a3a26); trunk.position.y = 0.05; tree.add(trunk);
      [[0.15, 0.17, 0x3d7a4f], [0.12, 0.27, 0x4c9460], [0.08, 0.36, 0x5aa86e]].forEach(([r, y, cc]) => { const k = ink(new THREE.ConeGeometry(r, 0.16, 8), cc); k.position.y = y; tree.add(k); });
      g.add(tree);
      const panel = new THREE.Group(); panel.position.set(-0.3, FLOOR, 0.3);
      const pp = ink(new THREE.BoxGeometry(0.025, 0.14, 0.025), 0x2a2a33); pp.position.y = 0.07; panel.add(pp);
      const pv = ink(new THREE.BoxGeometry(0.3, 0.015, 0.18), 0x1d2c4d, GOLD, 0.9); pv.position.y = 0.15; pv.rotation.x = -0.6; panel.add(pv);
      g.add(panel);
      const fire = new THREE.Group(); fire.position.set(0.06, FLOOR, 0.24);
      [[0, 0, 0x2a2a33, 0.06, 0.02]].forEach(([x, z, cc, r, h]) => { const st = ink(new THREE.CylinderGeometry(r, r, h, 10), cc); st.position.y = h / 2; fire.add(st); });
      const f1 = ink(new THREE.ConeGeometry(0.045, 0.12, 6), c, 0x0b0b0e, 0.5), f2 = ink(new THREE.ConeGeometry(0.025, 0.08, 6), 0xffd27a, 0x0b0b0e, 0.4);
      f1.position.y = 0.08; f2.position.y = 0.07; fire.add(f1, f2); g.add(fire);
      return { g, tick(t) { f1.scale.set(1, 0.85 + 0.25 * Math.sin(t * 13) * Math.sin(t * 7.1), 1); f2.scale.set(1, 0.8 + 0.3 * Math.sin(t * 17 + 1), 1); tree.rotation.z = Math.sin(t * 1.3) * 0.03; win.material.color.setHSL(0.11, 1, 0.68 + 0.06 * Math.sin(t * 3)); } };
    },
    nodes(c) {
      const g = new THREE.Group(), FLOOR = -0.42, racks = [];
      [[-0.36, -0.08, 0.5], [0.36, -0.08, -0.5], [0, -0.3, 0]].forEach(([x, z, ry]) => { const r = ink(new THREE.BoxGeometry(0.2, 0.56, 0.2), 0x4a4463, 0x0b0b0e, 0.9); r.position.set(x, FLOOR + 0.28, z); r.rotation.y = ry; g.add(r); racks.push(r); });
      const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.022, 0.008), new THREE.MeshBasicMaterial({ color: 0xffffff }), 48);
      const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(), ledPh = [];
      let k = 0;
      racks.forEach((r) => { for (let row = 0; row < 8; row++) for (let colm = 0; colm < 2; colm++) {
        P.set(colm ? 0.045 : -0.045, -0.2 + row * 0.06, 0.102).applyEuler(E.set(0, r.rotation.y, 0)).add(r.position);
        leds.setMatrixAt(k, M.compose(P, Q.setFromEuler(E), ONE)); ledPh.push(rnd() * TAU); k++; } });
      g.add(leds);
      const node = new THREE.Group(); node.position.y = 0.3;
      node.add(ink(new THREE.IcosahedronGeometry(0.13, 0), c, 0xffffff, 0.6));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.008, 6, 64), basic(GOLD, { opacity: 0.9 })); halo.rotation.x = 1.2; node.add(halo);
      g.add(node, glow(c, 0.9, 0.5)); g.children[g.children.length - 1].position.y = 0.3;
      const tops = racks.map((r) => r.position.clone().setY(FLOOR + 0.56));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tops.flatMap((p) => [node.position, p])), lineMat(c, 0.6)));
      const dots = tops.map(() => { const d = ink(new THREE.SphereGeometry(0.022, 8, 6), 0xffffff); g.add(d); return d; });
      const on = col(c).lerp(col(0xffffff), 0.25), off = col(0x15131c), gold = col(GOLD), cc = new THREE.Color();
      return { g, tick(t) {
        node.rotation.y = t * 0.8; halo.rotation.z = t * 0.6; node.position.y = 0.3 + Math.sin(t * 1.4) * 0.025;
        for (let i = 0; i < 48; i++) { const v = Math.sin(t * (2 + (i % 5)) + ledPh[i]); leds.setColorAt(i, v > 0.3 ? (i % 7 ? on : gold) : cc.copy(off)); }
        leds.instanceColor.needsUpdate = true;
        dots.forEach((d, i) => d.position.lerpVectors(tops[i], node.position, fract(t * 0.6 + i / 3)));
      } };
    },
    society(c) {
      const g = new THREE.Group(), FLOOR = -0.42;
      const windows = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#26334a'; x.fillRect(0, 0, w, h); for (let yy = 6; yy < h - 6; yy += 12) for (let xx = 6; xx < w - 6; xx += 12) { const r = rnd(); x.fillStyle = r > 0.55 ? '#ffd27a' : r > 0.4 ? c : '#2c3a52'; x.fillRect(xx, yy, 7, 7); } });
      const facade = new THREE.MeshBasicMaterial({ map: windows });
      [[-0.38, -0.25, 0.18, 0.5], [-0.16, -0.32, 0.16, 0.72], [0.06, -0.26, 0.18, 0.42], [0.27, -0.32, 0.15, 0.62], [0.44, -0.18, 0.12, 0.34]].forEach(([x, z, wd, h]) => {
        const geo = new THREE.BoxGeometry(wd, h, wd); const b = new THREE.Mesh(geo, facade); b.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(INK, 0.9)));
        b.position.set(x, FLOOR + h / 2, z); g.add(b);
        const cap = ink(new THREE.BoxGeometry(wd * 1.06, 0.02, wd * 1.06), 0x2a3346, c, 0.8); cap.position.set(x, FLOOR + h + 0.01, z); g.add(cap);
      });
      const water = ink(new THREE.BoxGeometry(1.0, 0.012, 0.22), 0x2f6fb0, 0x0b0b0e, 0.5); water.position.set(0, FLOOR + 0.006, 0.12); g.add(water);
      const deck = ink(new THREE.BoxGeometry(0.56, 0.025, 0.08), 0xd8d2c4); deck.position.set(-0.05, FLOOR + 0.1, 0.12); g.add(deck);
      [-0.25, 0.15].forEach((x) => { const tw = ink(new THREE.BoxGeometry(0.03, 0.22, 0.03), 0xd8d2c4); tw.position.set(x, FLOOR + 0.11, 0.12); g.add(tw); });
      const cable = []; for (let i = 0; i <= 16; i++) { const u = i / 16, x = -0.33 + 0.56 * u; cable.push(new THREE.Vector3(x, FLOOR + 0.22 - Math.sin(u * Math.PI) * 0.1 + (u < 0.15 || u > 0.85 ? 0 : 0), 0.12)); }
      g.add(line(cable, c, 0.9));
      const turbine = new THREE.Group(); turbine.position.set(0.4, FLOOR, 0.3);
      const tower = ink(new THREE.CylinderGeometry(0.012, 0.022, 0.5, 8), 0xe9e4d8); tower.position.y = 0.25; turbine.add(tower);
      const rotor = new THREE.Group(); rotor.position.set(0, 0.5, 0.025);
      for (let i = 0; i < 3; i++) { const bl = ink(new THREE.BoxGeometry(0.02, 0.2, 0.008), 0xe9e4d8); bl.geometry.translate(0, 0.1, 0); bl.rotation.z = i / 3 * TAU; rotor.add(bl); }
      rotor.add(ink(new THREE.SphereGeometry(0.022, 8, 6), c)); turbine.add(rotor); g.add(turbine);
      return { g, tick(t) { rotor.rotation.z = -t * 2.2; } };
    },
    creative(c) {
      const g = new THREE.Group(), FLOOR = -0.42;
      const comic = canvasTex(128, 160, (x, w, h) => {
        x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, w, h); x.lineWidth = 3; x.strokeStyle = '#111';
        x.fillStyle = c; x.fillRect(8, 8, 112, 64); x.strokeRect(8, 8, 112, 64);
        x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(40, 60, 14, Math.PI, 0); x.fill(); x.fillRect(30, 60, 20, 12);
        x.fillStyle = '#fff'; x.beginPath(); x.ellipse(88, 30, 24, 14, 0, 0, TAU); x.fill(); x.stroke(); x.beginPath(); x.moveTo(76, 40); x.lineTo(70, 52); x.lineTo(84, 42); x.fill();
        x.fillStyle = '#555'; x.fillRect(74, 26, 28, 3); x.fillRect(74, 32, 20, 3);
        x.fillStyle = '#d9cfba'; x.fillRect(8, 80, 52, 72); x.strokeRect(8, 80, 52, 72);
        x.fillStyle = '#3a6fb0'; x.fillRect(68, 80, 52, 72); x.strokeRect(68, 80, 52, 72);
        x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(94, 104, 10, 0, TAU); x.fill();
      });
      const easel = new THREE.Group(); easel.position.set(-0.14, FLOOR, -0.12); easel.scale.setScalar(1.3);
      [[-0.14, 0.12, 0.12], [0.14, -0.12, 0.12], [0, 0, -0.25]].forEach(([x, rz, rx]) => { const l = ink(new THREE.BoxGeometry(0.025, 0.7, 0.025), 0x8a5a36); l.position.set(x, 0.33, rx > 0 ? 0.03 : -0.1); l.rotation.set(rx, 0, rz); easel.add(l); });
      const board = new THREE.Group(); board.position.set(0, 0.42, 0.06); board.rotation.x = -0.12;
      board.add(ink(new THREE.BoxGeometry(0.38, 0.47, 0.02), 0x2a2a33));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.44), new THREE.MeshBasicMaterial({ map: comic })); face.position.z = 0.011; board.add(face);
      const shelf = ink(new THREE.BoxGeometry(0.4, 0.025, 0.06), 0x8a5a36); shelf.position.set(0, -0.25, 0.02); board.add(shelf);
      easel.add(board); g.add(easel);
      const books = new THREE.Group(); books.position.set(0.32, FLOOR, 0.08);
      [[0x9a3b3b, 0.06], [0x2f5d8a, 0.05], [c, 0.07]].forEach(([cc, hgt], i) => { const b = ink(new THREE.BoxGeometry(0.26 - i * 0.03, hgt, 0.18 - i * 0.015), cc); b.position.y = (i ? 0.065 + (i - 1) * 0.06 + 0.03 : 0.03) + i * 0.0; b.rotation.y = (i - 1) * 0.18; books.add(b); });
      books.children[1].position.y = 0.085; books.children[2].position.y = 0.145; g.add(books);
      const open = new THREE.Group(); open.position.set(0.05, FLOOR + 0.02, 0.3);
      [-1, 1].forEach((sd) => { const pg = ink(new THREE.BoxGeometry(0.16, 0.012, 0.2), 0xf2ecdc); pg.position.x = sd * 0.08; pg.rotation.z = -sd * 0.18; open.add(pg); });
      g.add(open);
      const pencil = new THREE.Group(); pencil.position.set(0.3, 0.25, 0.1);
      pencil.add(ink(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), 0xf2c230)); const tip = ink(new THREE.ConeGeometry(0.018, 0.05, 6), 0xe8c9a0); tip.position.y = -0.175; pencil.add(tip);
      const lead = ink(new THREE.ConeGeometry(0.006, 0.016, 6), 0x222222); lead.position.y = -0.2; pencil.add(lead);
      pencil.rotation.z = 0.6; g.add(pencil);
      return { g, tick(t) { pencil.position.y = 0.25 + Math.sin(t * 1.5) * 0.03; pencil.rotation.y = t * 0.6; } };
    },
  };

  // ----- background: stars and drifting gold dust
  const starG = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 1400; i++) { const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(60 + rnd() * 70); sp.push(v.x, v.y, v.z); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xd8d4c4, size: 0.35, map: dotTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  scene.add(stars);
  const dustG = new THREE.BufferGeometry(), dp = [];
  for (let i = 0; i < 500; i++) dp.push((rnd() * 2 - 1) * 16, (rnd() * 2 - 1) * 10, (rnd() * 2 - 1) * 8);
  dustG.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustG, pointsMat(GOLD, 0.06, 0.45)); scene.add(dust);

  // ----- the Codex core
  const coreEm = E.solids(GOLD); const core = G(coreEm.g, glow(GOLD, 4.6, 0.4)); core.scale.setScalar(1.55); scene.add(core);
  // the core is the top layer: every line, packet and arc passes behind it (own material copies, drawn last, no depth test)
  core.traverse((o) => { if (!o.material) return; o.material = o.material.clone(); Object.assign(o.material, { depthTest: false, depthWrite: false, transparent: true }); o.renderOrder = 20; });

  // ----- worlds
  const picks = [];
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  worlds.forEach((w) => {
    const c = col(w.color);
    const sphere = G(new THREE.Mesh(new THREE.IcosahedronGeometry(0.82, 1), std(c, { emissiveIntensity: 0.3 })), edges(new THREE.IcosahedronGeometry(1.0, 1), c, 0.35), glow(c, 3.2, 0.38));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.008, 6, 120), basic(c, { opacity: 0.45 })); ring.rotation.x = 1.25; sphere.add(ring);
    const d = DIORAMA[w.id](w.color);
    const stage = G(d.g, platform(w.color));
    bakeStatic(stage, d);
    const frame = G(new THREE.Mesh(new THREE.CircleGeometry(1.08, 72), basic(0x0c0c11, { opacity: 0.92, depthWrite: false })),
                    new THREE.Mesh(new THREE.RingGeometry(1.08, 1.115, 96), basic(c, { opacity: 0.95 })),
                    new THREE.Mesh(new THREE.RingGeometry(1.16, 1.168, 96), basic(c, { opacity: 0.35 })));
    frame.children[0].position.z = -1.0; frame.children[0].renderOrder = -1;
    stage.visible = frame.visible = false; stage.scale.setScalar(0.001); frame.scale.setScalar(0.001);
    const orb = G(sphere, stage, frame);
    w.dio = d; w.sphere = sphere; w.stage = stage; w.frame = frame; w.glowS = sphere.children[2]; w.rev = 0;
    const group = G(orb); group.userData.world = w; scene.add(group);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), invisible); hit.userData.world = w; group.add(hit); picks.push(hit);
    w.g = group; w.orb = orb; w.ring = ring; w.home = new THREE.Vector3(); w.hov = 0;
    w.sats = w.subs.map((s, i) => {
      const em = E[s.emblem](w.color); const wrap = G(em.g); group.add(wrap);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), invisible); sh.userData.sub = s; wrap.add(sh); picks.push(sh);
      s.wrap = wrap; s.em = em;
      return { s, wrap, em, i, scl: 0.3 };
    });
    w.link = line([new THREE.Vector3(), new THREE.Vector3()], GOLD, 0.16); w.link.frustumCulled = false; w.link.renderOrder = -2; scene.add(w.link);
    w.pulse = glow(GOLD, 0.5, 0.8); w.pulse.renderOrder = -2; scene.add(w.pulse); w.c3 = c; w.openUntil = 0; w.traf = 0;
  });

  // ----- comic pages: real art from Return to Zero, loaded only when someone heads there
  let comicLoaded = false;
  function loadComic() {
    if (comicLoaded) return; comicLoaded = true;
    const s = cats.find((c) => c.id === 'creative')?.subs.find((x) => x.emblem === 'comic');
    if (!s) return;
    const loader = new THREE.ImageLoader();
    ['01', '06', '25'].forEach((p, i) => loader.load(`returntozero/pages/${p}.jpg`, (img) => {
      // the emblem shows a page about 200 px tall, so a 256x512 copy is all the GPU needs (vs 1120x2240 + mipmaps)
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; cv.getContext('2d').drawImage(img, 0, 0, 256, 512);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const m = s.em.pages[[1, 0, 2][i]]; m.material.map = t; m.material.color.set(0xffffff); m.material.needsUpdate = true;
    }));
  }

  // ----- layout and camera
  let vw = 1, vh = 1, mobile = false, ws = 1;
  const spread = new THREE.Vector2(7, 3.6);
  const camPos = new THREE.Vector3(0, 0, 30), camLook = new THREE.Vector3(), tPos = new THREE.Vector3(), tLook = new THREE.Vector3();
  function layout() {
    vw = innerWidth; vh = innerHeight; mobile = mobileQ.matches;
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix();
    const a = vw / vh, portrait = a < 0.9;
    const rx = portrait ? 2.75 : Math.min(7.4, 4.3 * a), ry = portrait ? 4.9 : 3.6;
    ws = portrait ? 0.66 : 1; spread.x = rx; spread.y = ry;
    worlds.forEach((w, i) => { const ang = Math.PI / 2 - i * TAU / worlds.length; w.home.set(Math.cos(ang) * rx, Math.sin(ang) * ry, 0); });
    const fv = portrait ? 0.68 : 0.6;
    homeDist = Math.max((ry + 1.9 * ws) / (TAN * fv), (rx + 1.7 * ws) / (TAN * a * 0.95));
    if (!placed) { worlds.forEach((w) => w.g.position.copy(w.home)); placed = true; }
    aim(true);
  }
  let homeDist = 26, placed = false, mx = 0, my = 0;

  function aim(snap) {
    const r = route;
    if (!r.cat || !r.cat.world) {
      tLook.set(0, 0.15, 0); tPos.set(mx * 1.2, 0.15 + my * 0.8, homeDist);
    } else {
      const p = r.cat.home, a = vw / vh;
      let fx, fy, cx, cy;
      if (mobile) { const top = 64, bottom = vh * 0.4; fx = 1; fy = (bottom - top) / vh; cx = 0; cy = 1 - (top + bottom) / vh; }
      else { const pw = Math.min(560, vw * 0.46), top = 70; fx = (vw - pw) / vw; fy = (vh - top) / vh * 0.95; cx = ((vw - pw) / 2) / vw * 2 - 1; cy = -top / vh; }
      const ex = mobile ? 2.45 : 3.2, ey = mobile ? 2.25 : 2.4;
      const d = Math.max(ey / (TAN * fy), ex / (TAN * a * fx));
      const hh = d * TAN, hw = hh * a;
      tLook.set(p.x - cx * hw, p.y - cy * hh, 0);
      tPos.set(tLook.x + mx * 0.3, tLook.y + my * 0.2, d);
    }
    if (snap || reduce) { camPos.copy(tPos); camLook.copy(tLook); }
  }

  // ----- picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hoverSat = null;
  function pick(x, y) {
    ndc.set(x / vw * 2 - 1, -(y / vh) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(picks, false);
    for (const h of hits) {
      const u = h.object.userData;
      if (!route.cat && u.world) return { world: u.world };
      if (route.cat && u.sub && u.sub.cat === route.cat && u.sub !== route.sub) return { sub: u.sub };
    }
    return null;
  }
  let pendingPick = null;
  canvas.addEventListener('pointermove', (e) => {
    mx = (e.clientX / vw - 0.5) * 2; my = -(e.clientY / vh - 0.5) * 2; aim(false);
    if (e.pointerType === 'mouse') pendingPick = { x: e.clientX, y: e.clientY };
  });
  function hoverPick() {
    if (!pendingPick) return;
    const p = pick(pendingPick.x, pendingPick.y); pendingPick = null;
    if (!route.cat) { if ((p?.world || null) !== hover) setHover(p?.world || null); }
    hoverSat = p?.sub || null;
    const cur = p ? 'pointer' : 'default'; if (canvas.style.cursor !== cur) canvas.style.cursor = cur;
    if (p?.world?.id === 'creative') loadComic();
  }
  canvas.addEventListener('pointerleave', () => { if (!route.cat) setHover(null); hoverSat = null; });
  canvas.addEventListener('click', (e) => {
    const p = pick(e.clientX, e.clientY);
    if (p?.world) go(p.world); else if (p?.sub) go(p.sub.cat, p.sub, true);
  });
  addEventListener('resize', layout);
  mobileQ.addEventListener?.('change', layout);

  // ----- frame loop (30 fps when settled, full rate while flying; stops with the tab)
  const v3 = new THREE.Vector3(), tmp = new THREE.Vector3(), goldC = col(GOLD);
  const ZB = -1.9;   // transmissions run on this plane, behind the worlds (the core still draws over everything)
  let t = 0, lastDraw = 0, calm = false;
  // ----- one seed, drawn once at load: every roll below comes from it, each mechanism on its own stream.
  // The same seed plays the same show (?seed=N replays one; ?debug shows window.__seed).
  const SEED = (() => { const m = /[?&]seed=(\d+)/.exec(location.search); return m ? (+m[1] >>> 0) : crypto.getRandomValues(new Uint32Array(1))[0]; })();
  function rng(k) { let a = (SEED ^ Math.imul(k + 1, 0x9E3779B1)) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  const RT = rng(1), RC = rng(2), RE = rng(3);                 // transmissions, core movement, engulf bursts
  const rr = (r, a, b) => a + r() * (b - a), ri = (r, n) => Math.floor(r() * n);
  if (location.search.includes('debug')) window.__seed = SEED;
  const roll = { last: null, next: rr(RT, 2, 4) };
  // the core's own roll: it picks top-left, top-right, bottom-right, bottom-left or centre, moves there
  // pulling the worlds slightly along by their lines, holds, then returns to centre
  const drift = { off: new THREE.Vector3(), tgt: new THREE.Vector3(), next: 9, away: false };
  const PULL = 0.16, SPOTS = [[-1, 1], [1, 1], [1, -1], [-1, -1], [0, 0]];
  function coreRoll(inCat, dt) {
    if (inCat || reduce) { drift.tgt.set(0, 0, 0); drift.away = false; drift.next = Math.max(drift.next, t + 6); }
    else if (t >= drift.next) {
      if (drift.away) { drift.tgt.set(0, 0, 0); drift.away = false; drift.next = t + rr(RC, 12, 20); }
      else {
        const [sx, sy] = SPOTS[ri(RC, SPOTS.length)];
        if (sx) { const reach = rr(RC, 0.3, 0.52); drift.tgt.set(sx * spread.x * reach, sy * spread.y * reach, 0); drift.away = true; drift.next = t + 3 + 5; }
        else drift.next = t + rr(RC, 10, 16);                      // centre: it stays put this time
      }
    }
    drift.off.lerp(drift.tgt, reduce ? 1 : 1 - Math.exp(-dt * 1.3));
    core.position.copy(drift.off);
    engulfCheck(inCat, dt);
  }
  const REVEAL_ALL = location.search.includes('revealall');   // review aid: every scene open at once
  function setVis(el, vis) { if (el._vis !== vis) { el._vis = vis; el.style.opacity = vis ? '' : 0; el.style.pointerEvents = vis ? '' : 'none'; } }
  function place(el, pos, show) {
    if (!show) { setVis(el, false); return; }
    v3.copy(pos).project(camera);
    const vis = v3.z < 1 && Math.abs(v3.x) < 1.2 && Math.abs(v3.y) < 1.2;
    setVis(el, vis);
    if (!vis) return;
    const x = Math.round((v3.x + 1) / 2 * vw * 2) / 2, y = Math.round((1 - v3.y) / 2 * vh * 2) / 2;
    if (el._x !== x || el._y !== y) { el._x = x; el._y = y; el.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`; }
  }
  // ----- transmissions: the timed roll picks where traffic goes, and a world opens only when it arrives.
  // Most rolls send from the core; some send world to world along an arc, and the receiver replies (ping-pong).
  const PK = 64;
  const pkPos = new Float32Array(PK * 3), pkCol = new Float32Array(PK * 3), pkSize = new Float32Array(PK);
  const pkGeo = new THREE.BufferGeometry();
  pkGeo.setAttribute('position', new THREE.BufferAttribute(pkPos, 3)); pkGeo.setAttribute('color', new THREE.BufferAttribute(pkCol, 3)); pkGeo.setAttribute('psize', new THREE.BufferAttribute(pkSize, 1));
  const pkMat = new THREE.PointsMaterial({ size: 1 / TAN, map: glowTex, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  pkMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float psize;').replace('gl_PointSize = size;', 'gl_PointSize = size * psize;'); };
  const pkPts = new THREE.Points(pkGeo, pkMat); pkPts.frustumCulled = false; pkPts.renderOrder = -2; pkGeo.setDrawRange(0, 0); scene.add(pkPts);
  const pkC = new THREE.Color();
  const arcs = [0, 1].map(() => { const l = dynLine(40, GOLD, 0); l.frustumCulled = false; l.renderOrder = -2; l.visible = false; scene.add(l); return l; });
  const streams = [], later = [];
  const ctrl = new THREE.Vector3(), pp = new THREE.Vector3();
  function pathPoint(st, u, out) {
    const A = st.from ? st.from.g.position : core.position, B = st.to.g.position;
    if (!st.from) return out.lerpVectors(A, B, u).setZ(ZB);
    ctrl.addVectors(A, B).multiplyScalar(0.5);
    const len = ctrl.length();
    if (len > 0.5) ctrl.multiplyScalar(1 + 2.6 / len); else ctrl.set(A.y - B.y, B.x - A.x, 0).normalize().multiplyScalar(3);
    const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
    return out.set(A.x * a + ctrl.x * b + B.x * c, A.y * a + ctrl.y * b + B.y * c, ZB);
  }
  // a transmission, rolled whole: its size, how many packets, each packet's size and spacing, speed, and how long the world stays open
  function spec(r, arc, burst) {
    const mag = burst ? 0.8 : r();
    const n = burst ? 3 + ri(r, 5) : Math.round(3 + mag * 12 + r() * 3);
    const base = burst ? 0.3 : 0.2 + mag * 0.3, pk = [];
    let off = 0;
    for (let i = 0; i < n; i++) { pk.push({ off, size: base * rr(r, 0.55, 1.6) }); off += burst ? rr(r, 0.035, 0.09) : rr(r, 0.05, 0.24); }
    const travel = burst ? rr(r, 0.4, 0.65) : (arc ? 1.35 : 1) * rr(r, 0.75, 1.7);
    return { burst, mag, pk, travel, dur: travel + pk[n - 1].off, hold: burst ? 2 : 2.5 + mag * 4 + r(), wait: rr(r, 1.6, 3.4) };
  }
  function launch(from, to, sp, onArrive) { streams.push({ from, to, start: t, arrived: false, onArrive, ...sp }); }
  // the roll: every 6-10 s. A ping-pong rally is decided in full when it is rolled (65% per extra leg, up to 8).
  function rollNext() {
    const n = worlds.length;
    if (RT() < 0.35) {
      const ia = ri(RT, n); let ib = ri(RT, n - 1); if (ib >= ia) ib++;
      const a = worlds[ia], b = worlds[ib];
      let L = 2; while (L < 8 && RT() < 0.65) L++;
      const legs = Array.from({ length: L }, () => spec(RT, true, false));
      const run = (i) => launch(i % 2 ? b : a, i % 2 ? a : b, legs[i], () => { if (i + 1 < L) later.push({ at: t + legs[i].wait, fn: () => run(i + 1) }); });
      run(0); roll.last = a;
    } else {
      const pool = worlds.filter((x) => x !== roll.last); roll.last = pool[ri(RT, pool.length)];
      launch(null, roll.last, spec(RT, false, false));
    }
    roll.next = t + rr(RT, 6, 10);
    if (window.__seed !== undefined) (window.__rolls || (window.__rolls = [])).push(streams[streams.length - 1].from ? 'pp ' + streams[streams.length - 1].from.id + '>' + streams[streams.length - 1].to.id : 'core>' + roll.last.id + ' n' + streams[streams.length - 1].pk.length);
  }
  function transmissions(inCat) {
    if (inCat || REVEAL_ALL) { streams.length = 0; later.length = 0; worlds.forEach((w) => (w.openUntil = 0)); return; }
    for (let i = later.length - 1; i >= 0; i--) if (t >= later[i].at) { const f = later[i].fn; later.splice(i, 1); f(); }
    for (let i = streams.length - 1; i >= 0; i--) {
      const st = streams[i];
      if (!st.arrived && t - st.start >= st.travel) {
        st.arrived = true;
        if (st.ping) { st.to.hov = 1.5; if (st.onArrive) st.onArrive(); continue; }   // a ping only makes the world flare
        st.to.openUntil = Math.max(st.to.openUntil, t + st.dur - st.travel + st.hold);
        if (!st.burst) worlds.forEach((w) => { if (w !== st.to && w !== eng.w) w.openUntil = Math.min(w.openUntil, t); });   // one at a time, except alongside an engulf
        if (st.onArrive) st.onArrive();
      }
      if (t - st.start > st.dur) streams.splice(i, 1);
    }
    if (t >= roll.next && !reduce) {
      if (eng.w || later.length || streams.some((x) => x.from)) roll.next = t + 0.25;   // a rally or an engulf is still playing
      else rollNext();
    }
  }
  // ----- engulf: a world the roaming core comes too close to gets rapid transmissions,
  // and a copy of the core's outlines leaves the core and closes around it, until the core drifts away.
  const eng = { w: null, amt: 0, next: 0, at: new THREE.Vector3(), r: 1 };
  const engG = G(edges(new THREE.IcosahedronGeometry(0.95), GOLD, 0.35), edges(new THREE.OctahedronGeometry(0.66), GOLD, 0.7));   // the core's outer two shells (same look); the centre stays in the core
  const coreShells = [coreEm.g.children[0], coreEm.g.children[1]];   // the core's own icosahedron and octahedron
  engG.traverse((o) => { if (!o.material) return; o.material = o.material.clone(); Object.assign(o.material, { depthTest: false, depthWrite: false, transparent: true }); o.renderOrder = 20; o.userData.op = o.material.opacity; });
  engG.visible = false; scene.add(engG);
  const NEAR_IN = 0.6, NEAR_OUT = 0.68;                     // closeness = distance to the core / the world's usual distance
  function closeness(w) { const hx = w.home.x, hy = w.home.y; return Math.hypot(w.g.position.x - core.position.x, w.g.position.y - core.position.y) / Math.max(0.5, Math.hypot(hx, hy)); }
  function engulfCheck(inCat, dt) {
    if (inCat || reduce || REVEAL_ALL) eng.w = null;
    else if (!eng.w) {
      let best = null, bc = NEAR_IN;
      for (const w of worlds) { const c = closeness(w); if (c < bc) { bc = c; best = w; } }
      if (best) { eng.w = best; eng.next = t; }   // traffic already in flight carries on: rarely, two worlds are open at once
    } else if (closeness(eng.w) > NEAR_OUT) eng.w = null;       // the core drifted away: let go
    if (eng.w && t >= eng.next) { launch(null, eng.w, spec(RE, false, true)); eng.next = t + rr(RE, 0.18, 0.42); }
    // the outlines travel out from the core, grow around the world, and come back when released
    eng.amt += ((eng.w ? 1 : 0) - eng.amt) * (reduce ? 1 : 1 - Math.exp(-dt * 2.6));
    if (eng.w) { eng.at.copy(eng.w.g.position); eng.r = eng.w.g.scale.x; }
    engG.visible = eng.amt > 0.01;
    coreShells.forEach((o) => (o.visible = !engG.visible));          // the shells leave the core while they engulf, and come back after
    if (!engG.visible) return;
    const a = eng.amt, e = a * a * (3 - 2 * a);
    engG.position.lerpVectors(core.position, eng.at, e);
    engG.scale.setScalar(core.scale.x * (1 - e) + 2.1 * eng.r * e);
    const [ico, oct] = engG.children, sp = 1 + 2 * e;
    ico.rotation.set(t * 0.08 * sp, t * 0.12 * sp, 0); oct.rotation.set(-t * 0.2 * sp, -t * 0.35 * sp, 0);
    engG.rotation.y = core.rotation.y;
  }

  function drawTraffic() {
    let k = 0, ai = 0;
    for (const st of streams) {
      const fc = st.from ? st.from.c3 : goldC;
      if (st.from && ai < arcs.length) {
        const l = arcs[ai++], p = l.geometry.attributes.position;
        for (let i = 0; i < 40; i++) { pathPoint(st, i / 39, pp); p.setXYZ(i, pp.x, pp.y, pp.z); }
        p.needsUpdate = true; l.visible = true;
        const age = t - st.start;
        l.material.opacity = (0.4 + 0.45 * st.mag) * Math.min(1, age * 4, (st.dur - age) * 2);
        l.material.color.copy(fc).lerp(st.to.c3, 0.5);
      }
      for (let j = 0; j < st.pk.length && k < PK; j++) {
        const u = (t - st.start - st.pk[j].off) / st.travel;
        if (u < 0 || u > 1) continue;
        pathPoint(st, u, pp); pkPos[k * 3] = pp.x; pkPos[k * 3 + 1] = pp.y; pkPos[k * 3 + 2] = pp.z;
        pkC.copy(fc).lerp(st.to.c3, u); pkCol[k * 3] = pkC.r; pkCol[k * 3 + 1] = pkC.g; pkCol[k * 3 + 2] = pkC.b;
        pkSize[k] = st.pk[j].size * (0.6 + 0.4 * Math.sin(Math.PI * u)); k++;
      }
    }
    pkGeo.setDrawRange(0, k); pkPts.visible = k > 0;
    if (k) { pkGeo.attributes.position.needsUpdate = pkGeo.attributes.color.needsUpdate = pkGeo.attributes.psize.needsUpdate = true; }
    for (; ai < arcs.length; ai++) arcs[ai].visible = false;
  }

  function step(dt) {
    if (!reduce) t += dt;
    hoverPick();
    const k = reduce ? 1 : 1 - Math.exp(-dt * 3.2), kf = reduce ? 1 : 1 - Math.exp(-dt * 7);
    camPos.lerp(tPos, k); camLook.lerp(tLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    calm = camPos.distanceToSquared(tPos) < 1e-4;

    coreEm.tick(t); core.rotation.y = t * 0.05;
    const inWorld = !!(route.cat && route.cat.world);
    core.scale.lerp(tmp.setScalar(inWorld ? 0.001 : 1.55), reduce ? 1 : 1 - Math.exp(-dt * 7)); core.visible = core.scale.x > 0.02;
    stars.rotation.y = t * 0.004; dust.rotation.y = t * 0.012; dust.position.y = Math.sin(t * 0.1) * 0.3;
    const inCat = route.cat && route.cat.world ? route.cat : null;
    transmissions(inCat);
    coreRoll(inCat, dt);
    worlds.forEach((w, wi) => {
      const active = w === inCat;
      w.hov += ((hover === w ? 1 : 0) - w.hov) * kf;
      const eR = w.rev * w.rev * (3 - 2 * w.rev);                              // how far this world's scene is revealed
      w.g.position.lerp(tmp.copy(w.home).addScaledVector(drift.off, PULL).setZ(1.2 * eR), kf);   // pulled slightly with the core                   // the revealed world steps forward…
      const gs = active ? 1 : inCat ? 0.001 : ws * (1 + w.hov * 0.12) * (1 + 0.55 * eR); w.g.scale.lerp(tmp.setScalar(gs), kf);   // …and grows; in a category the others step aside
      w.g.visible = w.g.scale.x > 0.01;
      // sphere by default; the illustrated scene when its turn in the roll comes (or on hover)
      w.sphere.rotation.y = t * 0.12 + wi;
      const want = inCat ? 0 : REVEAL_ALL ? 1 : (w.openUntil > t ? 1 : 0);      // open only while a transmission holds it
      w.rev += (want - w.rev) * (reduce ? 1 : 1 - Math.exp(-dt * 4.5));
      const e = w.rev * w.rev * (3 - 2 * w.rev), pop = e + Math.sin(e * Math.PI) * 0.08;
      w.sphere.scale.setScalar(Math.max(0.001, 1 - e)); w.sphere.visible = e < 0.98;
      w.stage.scale.setScalar(Math.max(0.001, 1.25 * pop)); w.frame.scale.setScalar(Math.max(0.001, pop));
      w.stage.visible = w.frame.visible = e > 0.02;
      if (w.stage.visible) { w.stage.rotation.set(0.42, Math.sin(t * 0.25 + wi) * 0.7, 0); w.dio.tick(t); }
      w.ring.rotation.z = t * 0.2;
      const os = active ? 0.001 : 1; w.orb.scale.lerp(tmp.setScalar(os), kf); w.orb.visible = w.orb.scale.x > 0.02;
      w.glowS.material.opacity = 0.32 + w.hov * 0.3;
      const n = w.sats.length, others = active ? w.sats.filter((x) => x.s !== route.sub) : null;
      w.sats.forEach((st) => {
        let target, sc;
        if (!active) { const a = t * 0.3 + st.i * TAU / n + wi; target = tmp.set(Math.cos(a) * 1.75, Math.sin(a) * 0.55, Math.sin(a) * 1.1); sc = 0.3 + w.hov * 0.05; }
        else if (st.s === route.sub) { target = tmp.set(0, 0, 0.4); sc = 1.45; }
        else {
          const j = others.indexOf(st), m = others.length, a = (m === 1 ? -Math.PI / 4 : j / m * TAU) + Math.PI / 2 + t * 0.05;
          target = tmp.set(Math.cos(a) * (mobile ? 1.85 : 2.55), Math.sin(a) * (mobile ? 1.3 : 1.75), -0.5); sc = st.s === hoverSat ? 0.6 : 0.48;
        }
        st.wrap.position.lerp(target, kf); st.scl += (sc - st.scl) * kf; st.wrap.scale.setScalar(st.scl);
        const visible = w.g.scale.x * st.scl > 0.05 && (active || calm || !inCat);
        if (visible) st.em.tick(t + st.i * 3.1);
        // subject labels: only inside the open world
        if (active) { st.wrap.getWorldPosition(v3); v3.y -= st.scl * (st.s === route.sub ? 1.15 : 1.05); place(st.s.label, v3, true); st.s.label.classList.toggle('act', st.s === route.sub); }
        else place(st.s.label, null, false);
      });
      // map label under the world
      const ls = w.g.scale.x / (1 + 0.55 * eR);                                   // labels stay put while a world grows
      place(w.label, tmp.set(w.home.x + drift.off.x * PULL, w.home.y + drift.off.y * PULL - 1.75 * ls, w.g.position.z), !inCat);
      // links from the core
      const lp = w.link.geometry.attributes.position; lp.setXYZ(0, core.position.x, core.position.y, ZB); lp.setXYZ(1, w.g.position.x, w.g.position.y, ZB); lp.needsUpdate = true;
      let tg = 0; for (const x of streams) if (!x.from && x.to === w) tg = Math.max(tg, 0.45 + 0.55 * x.mag);
      w.traf += (tg - w.traf) * kf;                                               // traffic lights the line, brighter for bigger transmissions
      w.link.material.opacity = inCat ? 0.05 : 0.14 + w.hov * 0.2 + 0.6 * w.traf;
      w.link.material.color.copy(goldC).lerp(w.c3, w.traf * 0.8);
      w.pulse.position.lerpVectors(core.position, w.g.position, fract(t * 0.18 + wi / worlds.length)).setZ(ZB); w.pulse.material.opacity = inCat ? 0 : 0.45;
    });
    drawTraffic();
    if (satLayer._on !== !!inCat) { satLayer._on = !!inCat; satLayer.classList.toggle('on', !!inCat); }
  }
  // adaptive resolution: a slow average lowers the internal resolution, a fast one raises it again
  let avg = 33, judged = 0, background = !document.hasFocus();
  addEventListener('blur', () => (background = true));
  addEventListener('focus', () => (background = false));
  function adapt(gap, now) {
    if (gap > 400 || background || location.search.includes('hq')) return;                     // stalls and background throttling say nothing about the GPU
    avg += (gap - avg) * 0.05;
    if (now - judged < 1500) return;
    if (avg > 50 && scale > 0.5) { scale = Math.max(0.5, scale - 0.15); renderer.setPixelRatio(scale); renderer.setSize(vw, vh, false); judged = now; }
    else if (avg < 36 && scale < maxScale) { scale = Math.min(maxScale, scale + 0.1); renderer.setPixelRatio(scale); renderer.setSize(vw, vh, false); judged = now + 3000; }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const gap = now - lastDraw;
    if (pal.classList.contains('open')) return;                          // the search box covers the scene
    if (calm && gap < (reduce ? 250 : background ? 100 : 31)) return;   // 30 fps settled, 10 fps when another window has focus
    if (lastDraw) adapt(gap, now);
    lastDraw = now;
    const t0 = performance.now();
    step(Math.min(0.1, gap / 1000));
    const t1 = performance.now();
    renderer.render(scene, camera);
    if (window.__scene) { const P = window.__perf || (window.__perf = { step: 0, render: 0, n: 0 }); P.step += t1 - t0; P.render += performance.now() - t1; P.n++; P.calls = renderer.info.render.calls; P.mem = renderer.info.memory; }
    if (window.__scene) { window.__frames = (window.__frames || 0) + 1; window.__q = { scale, avg: Math.round(avg), soft }; }
  }
  layout();
  if (location.search.includes('debug')) Object.assign(window, { __scene: scene, __renderer: renderer, __THREE: THREE });
  requestAnimationFrame(loop);
  // the title's ping: the core pulses and broadcasts one burst to all six worlds at once (own seeded stream, so the roll is undisturbed)
  const RP = rng(4);
  function ping() {
    if (reduce || REVEAL_ALL || (route.cat && route.cat.world)) return;
    if (streams.filter((x) => x.ping).length > 12) return;            // a burst is still out: don't pile up
    core.scale.setScalar(core.scale.x * 1.28);                       // the pulse; it settles back on its own
    worlds.forEach((w) => { const sp = spec(RP, false, true); sp.travel = 0.55 + RP() * 0.15; sp.dur = sp.travel + sp.pk[sp.pk.length - 1].off; launch(null, w, { ...sp, mag: 0.75, ping: true }); });
    calm = false;
  }
  return { onRoute() { aim(false); calm = false; }, loadComic, ping };
}
