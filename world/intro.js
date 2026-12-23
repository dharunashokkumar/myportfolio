/* intro.js: the opening. stars while the island loads, then a warp, two slow shots with
   credits, a cut to black, and the name of the place dropped on the table from a height.
   any key skips ahead. starting sends the camera up through the cloud and down to you. */
import { clamp, damp } from './engine.js';
import { height } from './terrain.js';

const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
/* from and to: camera, target, field of view. h: the hour it was filmed at */
const CARDS = [
  { a: [[-58, 2.4, -26], [-104, 7.5, 2]], b: [[-54, 3.4, -19], [-104, 8.5, 4]], f: 38, h: 18.55, say: ['dharun ashokkumar', 'presents'] },
  { a: [[-47, 3.2, 108], [-96, 3.4, 96]], b: [[-51, 4.4, 112], [-98, 4.6, 92]], f: 46, h: 18.72, say: ['a portfolio', 'you can walk around in'] }
];
const SHOTS = [
  { a: [[84, 30, -34], [-8, 1, 6]], b: [[70, 24, -52], [-8, 3, 2]], f: 44 }, { a: [[9, 3.2, 21], [-3, 5.4, -6]], b: [[13, 3.6, 17], [-4, 5.8, -6]], f: 48 }, { a: [[-62, 5, 27], [-106, 8, 0]], b: [[-66, 8, 21], [-106, 8.5, 0]], f: 42 },
  { a: [[44, 4.2, -44], [78, 7, -84]], b: [[48, 5.2, -40], [78, 7.5, -84]], f: 50 }, { a: [[-28, 9, -58], [2, 11, -96]], b: [[-23, 7, -62], [2, 12, -96]], f: 46 }, { a: [[24, 5, 116], [-2, 4, 84]], b: [[17, 4, 118], [-2, 5, 84]], f: 46 }
];
const NAMES = { audio: 'tuning the birds', ui: 'drawing a map', player: 'folding a head', island: 'planting trees', places: 'putting up buildings', village: 'waking the neighbours', vehicles: 'parking the cars', life: 'letting the birds out', 'games-world': 'setting up the games', 'games-arcade': 'plugging in the arcade', light: 'waiting for the sun' };

/* worn ink: a mask with specks and scratches missing */
function worn() {
  const c = document.createElement('canvas'), W = c.width = 900, H = c.height = 520, g = c.getContext('2d'); let s = 11; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 26; k++) { const x = r() * W, y = r() * H, n = 40 + r() * 130, sp = 20 + r() * 70; for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * r() * sp; g.globalAlpha = .4 + r() * .6; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, .5 + r() * r() * 2.6, 0, 7); g.fill(); } }
  for (let i = 0; i < 1500; i++) { g.globalAlpha = r() * .9; g.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6); } g.strokeStyle = '#000'; for (let i = 0; i < 34; i++) { g.globalAlpha = .25 + r() * .55; g.lineWidth = .5 + r() * 1.3; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .3) * 190, y + (r() - .5) * 34); g.stroke(); }
  return `url(${c.toDataURL()})`;
}
const FACE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#e3b27c" d="M6 20 22 5 95 3 88 18Z"/><path fill="#d29a62" d="M6 20 88 18 90 95 8 97Z"/><path fill="#9c6a38" d="M88 18 95 3 98 78 90 95Z"/><path fill="#f0d9ae" d="M38 19.200 47 4.300 62 3.900 56 18.800 56.600 42 38.600 42.400Z"/><path fill="#22160e" d="M20 50h17v22H20zM59 49.500h17v22H59z"/></svg>';
const SUN = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".5" stop-color="#ff8a4c"/><stop offset="1" stop-color="#e2487a"/></linearGradient></defs><path fill="url(#sg)" d="M50 6a44 44 0 0 1 41.500 58.600H8.500A44 44 0 0 1 50 6Z"/><path fill="url(#sg)" d="M11 70h78l-3.600 6H14.600zM19 81.500h62l-6 5.500H25zM35 91.500h30l-15 3z"/></svg>';

export default function makeIntro(G, { h, root, touch, onStart }) {
  const E = G.E, fx = E.fx, au = (n, o) => { try { G.audio && G.audio.play(n, o); } catch (e) { /* a quiet opening is still an opening */ } }, seen = (() => { try { return sessionStorage.getItem('boxworld.seen'); } catch (e) { return null; } })();
  const go = h('button.start', { onclick: (e) => { e.stopPropagation(); if (S === 'menu') onStart(); } }, 'start walking'), k = (...x) => x.map((q) => h('kbd', null, q)), legend = touch ? h('p.legend', null, 'left thumb walks, drag to look, buttons do the rest.') : h('ul.legend', null, h('li', null, ...k('w', 'a', 's', 'd'), 'walk'), h('li', null, ...k('mouse'), 'look'), h('li', null, ...k('shift'), 'run'), h('li', null, ...k('e'), 'use'), h('li', null, ...k('m'), 'map'));
  const box = h('span.lw.w1', { 'aria-hidden': 'true' }), world = h('span.lw.w2', { 'aria-hidden': 'true' }); box.innerHTML = 'b<i>' + FACE + '</i>x'; world.innerHTML = 'w<i>' + SUN + '</i>rld'; const logo = h('p.biglogo', { role: 'heading', 'aria-level': '1', 'aria-label': 'box world' }, box, world); { const m = worn(); for (const q of [box, world]) q.style.webkitMaskImage = q.style.maskImage = m; }
  const menu = h('div.t-menu', null, h('p.lede', null, 'the same portfolio, except you can walk around in it.'), h('div.go-row', null, go, h('a.normal', { href: '/' }, 'or read the normal site', h('span', { 'aria-hidden': 'true' }, ' →'))), legend);
  const l1 = h('span.c1'), l2 = h('span.c2'), card = h('p.credit', { 'aria-hidden': 'true' }, l1, l2), say = h('p.loadsay', { role: 'status' }, 'unpacking'), fill = h('span.bar-f'), load = h('div.loader', null, say, h('span.bar', { 'aria-hidden': 'true' }, fill)), gate = h('p.gate', { hidden: true }, touch ? 'tap to begin' : 'press any key'), dust = h('canvas.dust', { 'aria-hidden': 'true' }), skip = h('p.skip', { hidden: true }, touch ? 'tap to skip' : 'any key skips');
  const node = h('section.title', { 'aria-label': 'box world' }, h('i.bars.top'), h('i.bars.bot'), dust, h('div.t-in', null, logo, menu), card, load, gate, skip); root.append(node);
  let S = 'load', t = 0, n = 0, ci = -1, shot = 0, st = 0, gain = 1, hit = 0, did = 0, raf = 0, last = 0, dead = false; const bits = [], rings = [], hour0 = G.hour, clock0 = G.clock;
  const set = (s) => { S = s; t = 0; did = 0; node.dataset.s = s; }; set('load');

  // ---- dust, splinters and a ring in the air: a 2d canvas over the logo -------------------------------------
  const g = dust.getContext('2d'); let W = 1, H = 1; const fit = () => { const r = Math.min(devicePixelRatio || 1, 1.5); W = dust.width = innerWidth * r | 0; H = dust.height = innerHeight * r | 0; }; fit(); addEventListener('resize', fit);
  function smash(el, big) {
    const r = el.getBoundingClientRect(), k = W / innerWidth, x = (r.left + r.width / 2) * k, y = (r.top + r.height * .62) * k, w = r.width * k, m = G.reduced ? 0 : G.low ? .4 : 1;
    for (let i = 0; i < 190 * m * big; i++) { const u = (Math.random() - .5), a = Math.random() * 6.28, v = (240 + Math.random() * 1150) * k * (.45 + big * .5); bits.push({ x: x + u * w, y: y + (Math.random() - .5) * r.height * k * .7, vx: Math.cos(a) * v * .9 + u * 700 * k, vy: Math.sin(a) * v * .7 - 260 * k, s: (.8 + Math.random() ** 3 * 9) * k, l: .5 + Math.random() * 1.5, t: 0, r: a, w: (Math.random() - .5) * 16, c: Math.random() < .3 ? '#cf9760' : Math.random() < .5 ? '#f3e6cf' : '#ff9a5c' }); }
    for (let i = 0; i < 46 * m; i++) { const u = Math.random() - .5; bits.push({ smoke: 1, x: x + u * w * 1.15, y: y + (Math.random() - .1) * r.height * k * .5, vx: u * 900 * k * (.4 + Math.random()), vy: (30 - Math.random() * 190) * k, s: (30 + Math.random() ** 2 * 190) * k, l: 1 + Math.random() * 2, t: 0 }); } rings.push({ x, y, t: 0, w: w * .5, b: big });
  }
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(205,170,135,.20)'); r.addColorStop(.5, 'rgba(150,115,95,.08)'); r.addColorStop(1, 'rgba(120,90,80,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return c; })();
  function paint(dt) {
    if (!bits.length && !rings.length) { if (dust.dirty) { g.clearRect(0, 0, W, H); dust.dirty = false; } return; } dust.dirty = true; g.clearRect(0, 0, W, H);
    for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt; const u = r.t / .65; if (u > 1) { rings.splice(i, 1); continue; } g.strokeStyle = `rgba(255,214,170,${(1 - u) ** 2 * .55})`; g.lineWidth = (1 - u) * 26 * r.b; g.beginPath(); g.ellipse(r.x, r.y, r.w * (.5 + out(u) * 2.2), r.w * (.16 + out(u) * .8), 0, 0, 7); g.stroke(); }
    for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.l) { bits.splice(i, 1); continue; } const u = 1 - b.t / b.l; b.x += b.vx * dt; b.y += b.vy * dt; if (b.smoke) { b.vx *= 1 - 1.8 * dt; const s = b.s * (1 + (1 - u) * 1.9); g.globalAlpha = Math.min(1, u * 1.4) * Math.min(1, b.t * 9); g.drawImage(puff, b.x - s, b.y - s * .8, s * 2, s * 1.6); continue; } b.vy += 1500 * dt * W / innerWidth; b.vx *= 1 - 1.3 * dt; b.r += b.w * dt; g.globalAlpha = Math.min(1, u * 2); g.fillStyle = b.c; g.setTransform(Math.cos(b.r), Math.sin(b.r), -Math.sin(b.r), Math.cos(b.r), b.x, b.y); g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); g.setTransform(1, 0, 0, 1, 0, 0); } g.globalAlpha = 1;
  }

  // ---- what happens when ------------------------------------------------------------------------------------------
  const unlock = () => { try { if (G.audio && G.audio.unlock) G.audio.unlock(); } catch (e) { /* silent then */ } }, stars = () => window.Stars;
  function drop(el, big) { el.classList.add('hit'); hit = big; smash(el, big); fx.flash = big * .9; node.style.setProperty('--k', big); node.classList.remove('jolt'); void node.offsetWidth; if (!G.reduced) node.classList.add('jolt'); au(big > .8 ? 'slam' : 'slam2'); }
  function flip(fn) { const a = logo.getBoundingClientRect(); fn(); const b = logo.getBoundingClientRect(); if (G.reduced || !a.width) return; logo.style.transition = 'none'; logo.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})`; void logo.offsetWidth; logo.style.transition = ''; logo.style.transform = ''; }
  function toMenu() { if (stars()) stars().stop(); card.className = 'credit'; box.classList.add('hit'); world.classList.add('hit'); skip.hidden = gate.hidden = true; load.hidden = true; G.hour = 18.35; shot = 0; st = 0; gain = 0; set('menu'); setTimeout(() => { if (S === 'menu') go.focus({ preventScroll: true }); }, 60); try { sessionStorage.setItem('boxworld.seen', '1'); } catch (e) { /* fine */ } }
  function cards(i) { ci = i; const c = CARDS[i]; G.hour = c.h; l1.textContent = c.say[0]; l2.textContent = c.say[1]; card.className = 'credit'; void card.offsetWidth; card.className = 'credit show p' + i; au('boom', { v: .8 }); }
  function tick(dt) {
    t += dt; if (S === 'load') { gain = 0; return; }
    if (S === 'gate') { gain = 0; if (t > 5.5) begin(); return; }
    if (S === 'warp') { gain = 0; if (t > 1.05) fx.flash = 0; if (t > 1.75) { if (stars()) stars().stop(); fx.flash = 1.6; set('cards'); skip.hidden = false; cards(0); } return; }
    if (S === 'cards') { const L = 3.5; gain = ci === 0 && t < .8 ? 1 : ease(t / .5) * ease((L - t) / .45); if (t > L) { if (ci + 1 < CARDS.length) { cards(ci + 1); t = 0; } else { card.className = 'credit'; set('slam'); G.hour = 18.35; shot = 0; st = 0; } } return; }
    if (S === 'slam') { gain = t < 2.5 ? 0 : ease((t - 2.5) / 1.5); if (!did && t > .55) { did = 1; drop(box, 1); } else if (did === 1 && t > 1.12) { did = 2; drop(world, .78); } if (t > 2.5 && node.dataset.s !== 'menu') { flip(() => { node.dataset.s = 'menu'; }); skip.hidden = true; } if (t > 3.4) { const a = st; toMenu(); st = a; gain = 1; } return; }
    if (S === 'menu') { const L = 11; st += G.reduced ? 0 : dt; if (st > L) { st = 0; shot = (shot + 1) % SHOTS.length; } gain = damp(gain, st > L - .5 ? 0 : 1, st > L - .5 ? 9 : 3.2, dt); }
  }
  function begin() { if (S !== 'gate') return; unlock(); gate.hidden = true; load.hidden = true; if (G.reduced) { toMenu(); return; } set('warp'); if (stars()) stars().warp(3.1); au('riser'); au('warp'); }
  const T = {
    node, go, get state() { return S; },
    loading(m) { n++; fill.style.transform = `scaleX(${Math.min(.72, n / 15)})`; say.textContent = NAMES[m] || 'unpacking'; },
    light(v) { fill.style.transform = `scaleX(${.72 + v * .28})`; say.textContent = NAMES.light; },
    ready() {
      G.clock = false; const held = () => { set('gate'); load.classList.add('done'); if (seen || G.reduced) { toMenu(); return; } gate.hidden = false; if (G.audio && G.audio.ready) begin(); }; const wait = seen ? 0 : 1900 - (performance.now() - (stars() ? stars().born : 0)); if (G.q.has('menu')) { toMenu(); return; } setTimeout(held, Math.max(0, wait));
    },
    /* any key or click. returns true when it means "start" */
    poke() { unlock(); if (S === 'load') return false; if (S === 'gate') { begin(); return false; } if (S === 'menu') return st > .35 || shot > 0; if (S === 'slam' && t > .3 && t < 1.2) return false; if (S !== 'gone') { fx.flash = .5; toMenu(); } return false; },
    drift(cam) {
      const c = S === 'cards' ? CARDS[ci] : SHOTS[shot], u = S === 'cards' ? t / 3.5 : G.reduced ? .5 : st / 11, wide = innerWidth / innerHeight > 1.15, k = u; for (let i = 0; i < 3; i++) { cam.pos[i] = c.a[0][i] + (c.b[0][i] - c.a[0][i]) * k; cam.target[i] = c.a[1][i] + (c.b[1][i] - c.a[1][i]) * k; }
      cam.pos[1] = Math.max(cam.pos[1], Math.max(0, height(cam.pos[0], cam.pos[2])) + 1); if (!G.reduced) { const q = G.time; cam.pos[0] += Math.sin(q * .7) * .05; cam.pos[1] += Math.sin(q * .93 + 1) * .04; if (hit > .01) { cam.pos[0] += (Math.random() - .5) * hit; cam.pos[1] += (Math.random() - .5) * hit; } } cam.fov = c.f * (wide ? 1 : 1.35); cam.roll = 0;
    },
    /* up through the cloud, then straight down to the player */
    leave(P, C, landed) {
      set('gone'); dead = true; node.classList.add('bye'); node.inert = true; setTimeout(() => { node.remove(); removeEventListener('resize', fit); }, 900); fx.flash = 0; au('whooshbig'); const cam = E.cam, from = [...cam.pos], to = [...cam.target], f0 = cam.fov; let q = 0, cut = false;
      const land = () => { fx.gain = [1, 1, 1]; fx.flash = 0; G.cam.override = null; G.cam.snap = true; G.clock = clock0; landed(); }, over = () => { cut = true; G.hour = hour0; }; if (G.reduced) { over(); land(); return; }
      const fly = (c, dt) => { q += dt; const UP = .85, DN = 2.35;
        if (q < UP) { const u = (q / UP) ** 2.4; for (let i = 0; i < 3; i++) { c.pos[i] = from[i] * (1 - u * .35); c.target[i] = to[i] * (1 - u * .35); } c.pos[1] = from[1] + u * 150; c.target[1] = to[1] + u * 60; c.fov = f0 + u * 24; fx.flash = u ** 3 * 1.5; const v = 1 + u; fx.gain = [v, v, v]; return; }
        if (!cut) over(); const u = clamp((q - UP) / DN, 0, 1), e = 1 - (1 - u) ** 3.6, cp = Math.cos(C.pitch), E1 = [P.x - Math.sin(C.yaw) * cp * C.want, P.y + C.eye + Math.sin(C.pitch) * C.want, P.z - Math.cos(C.yaw) * cp * C.want], tw = (1 - e) * 1.5, hi = 190 * (1 - e) ** 1.15, bk = 62 * (1 - e); c.pos[0] = E1[0] - Math.sin(C.yaw + tw) * bk; c.pos[2] = E1[2] - Math.cos(C.yaw + tw) * bk; c.pos[1] = Math.max(E1[1] + hi, height(c.pos[0], c.pos[2]) + 1.2); c.target[0] = P.x; c.target[1] = P.y + C.eye; c.target[2] = P.z; c.fov = 55 + (1 - e) * 22; c.roll = (1 - e) * .22; fx.flash = Math.max(0, 1 - u * 5) ** 2 * 1.5; const v = 1 + Math.max(0, 1 - u * 4); fx.gain = [v, v, v]; if (u >= 1) { au('boom', { v: .5 }); G.shake(.12); land(); } };
      G.cam.override = fly;
    },
    get over() { return S === 'gone'; }
  };
  function frame(now) { if ((dead && !bits.length) || G.stopIntro) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!dead && !G.manualTitle) { tick(dt); fx.gain = [gain, gain, gain]; fx.flash = S === 'warp' ? 0 : damp(fx.flash, 0, 6.5, dt); hit = damp(hit, 0, 6, dt); } paint(dt); } raf = requestAnimationFrame(frame);
  T.tick = (dt) => { tick(dt); fx.gain = [gain, gain, gain]; hit = damp(hit, 0, 6, dt); fx.flash = damp(fx.flash, 0, 6.5, dt); paint(dt); };      // for tests
  return T;
}
