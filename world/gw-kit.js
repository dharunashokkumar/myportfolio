/* gw-kit.js: what the island games share: colours, confetti, and the street furniture (signs, lamps,
   benches, fences, crates, flowers). village.js and ga-hall.js build with the furniture too. */
export const C = { ink: '#3b3835', cream: '#efe6d2', blue: '#7fabc0', peach: '#dfa264', yellow: '#dcb953', green: '#94b27c', purple: '#a594bd', grey: '#c4c0b6', wood: '#b98a5b', wood2: '#94683f', dark: '#5e564e', card: '#cf9f68', card2: '#b98750', tape: '#e3c594', stone: '#c6bca9', stone2: '#a69c8b', red: '#b8604a', blue2: '#54809a', green2: '#6b8a58', peach2: '#c07f45', yellow2: '#b7923c', purple2: '#7f6c9c', grey2: '#97938a', slate: '#59646e', iron: '#4b4a48', brass: '#c9a24f' };
export const PASTEL = [C.blue, C.peach, C.yellow, C.green, C.purple, C.grey];

/* one pool of paper bits for all the games. burst(x, y, z, {n, colors, v, up, size, life}) */
export function makeFx(G) {
  if (G._gwfx) return G._gwfx; const N = G.low ? 60 : 130, g = new G.Group(), ps = []; for (let i = 0; i < N; i++) { const p = g.box(.1, .1, .1, '#ffffff', 0, 0, 0, { ink: 0 }); p.visible = false; ps.push({ p, t: 0 }); }
  g.visible = false; G.scene.add(g); let next = 0, live = 0;
  const fx = {
    burst(x, y, z, o = {}) {
      const n = Math.min(N, o.n || 16), cs = o.colors || PASTEL, v = o.v ?? 3, s = o.size || .14;
      for (let i = 0; i < n; i++) { const q = ps[next = (next + 1) % N], a = Math.random() * 6.283, r = Math.random(); Object.assign(q, { x: x + Math.cos(a) * r * (o.r || .2), y, z: z + Math.sin(a) * r * (o.r || .2), vx: Math.cos(a) * v * r, vz: Math.sin(a) * v * r, vy: (o.up ?? 4) * (.5 + Math.random() * .7), t: (o.life || 1.1) * (.7 + Math.random() * .6), g: o.g ?? 11, s: s * (.6 + Math.random() * .8), f: o.flat ? .25 : 1, sp: Math.random() * 12 - 6 }); q.p.set({ c: cs[Math.random() * cs.length | 0] }); q.p.visible = true; }
      g.visible = true;
    },
    step(dt) {
      if (!g.visible) return; live = 0;
      for (const q of ps) { if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0) { q.p.visible = false; continue; } live++; q.vy -= q.g * dt; q.vx *= 1 - 1.4 * dt; q.vz *= 1 - 1.4 * dt; if (q.vy < -3 && q.f < 1) q.vy = -3; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = q.s * Math.min(1, q.t * 3); q.p.set({ x: q.x, y: q.y, z: q.z, w: k, h: k * q.f, d: k, rx: q.t * q.sp, ry: q.t * q.sp * .7 }); }
      if (!live) g.visible = false;
    }
  };
  G.on('update', fx.step); return G._gwfx = fx;
}

// ---- street furniture. every one takes the group, a place, and leaves its own collider ---------------------
const PI = Math.PI, W = { mat: 'wood' }, IR = { mat: 'metal' }, LEAVES = ['#6f9a4a', '#86ad58', '#5f8c45', '#7a9d48'], PETALS = ['#e8b84e', '#e08a70', '#c884b8', '#f2ead8', '#d9698a'];
/* a painted board between two turned posts. front faces the group's +z */
export function sign(g, x, y, z, ry, title, sub, o = {}) {
  const s = g.group(x, y, z, ry), w = o.w || 2.6, h = o.h || 1.25, b = o.base || 1.1;
  for (const e of [-1, 1]) { s.cyl(.075, b + h + .28, C.wood2, e * (w / 2 + .02), (b + h + .28) / 2, -.02, { ...W, solid: true }); s.sphere(.1, C.wood, e * (w / 2 + .02), b + h + .34, -.02, W); s.part('rock1', .42, .24, .4, C.stone2, e * (w / 2 + .02), .06, 0, { mat: 'rock', ry: e }); }
  s.box(w - .04, h, .07, o.c || C.cream, 0, b + h / 2, 0, { mat: 'paint' }); s.box(w + .02, .1, .13, C.wood, 0, b + h + .02, 0, W); s.box(w + .02, .1, .13, C.wood, 0, b - .02, 0, W);
  s.text(title, { size: o.size || .3, x: 0, y: b + h * (sub ? .66 : .5), z: .042 }); if (sub) s.text(sub, { size: o.sub || .15, weight: 700, px: 40, color: '#5d564f', x: 0, y: b + h * .27, z: .042 });
  return s;
}
/* a cast iron lamp with six panes and a hat */
export function lampModel(g, x, y, z, h = 3.2, o = {}) {
  g.part('cylpost', .5, h, .5, C.iron, x, y + h / 2, z, { mat: 'paint', solid: { r: .12 } }); g.part('vlamp', .36, .44, .36, '#ffd89a', x, y + h + .2, z, { mat: 'paint', glow: 1, e: .12 }); g.part('vcap', .52, .4, .52, C.iron, x, y + h + .58, z, { mat: 'paint' }); g.cyl(.17, .05, C.iron, x, y + h - .02, z, { mat: 'paint' });
  if (o.arm !== false) g.box(.56, .035, .035, C.iron, x, y + h * .89, z, { mat: 'paint' });
}
export function lamp(G, g, x, y, z, h = 3.2, o = {}) { lampModel(g, x, y, z, h, o); G.scene.lights.push({ x, y: y + h + .1, z, r: o.r || 12, i: o.i || 1.5, c: '#ffcf8a' }); }
/* cloth pennants, or bulbs, on a sagging string between two points */
export function bunting(g, x0, y0, z0, x1, y1, z1, sag = .7, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(3, Math.round(L / (o.step || .62))), ry = Math.atan2(-(z1 - z0), x1 - x0), at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(PI * t) * sag, z0 + (z1 - z0) * t], cs = o.colors || PASTEL; let p = at(0);
  for (let i = 1; i <= n; i++) { const q = at(i / n), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, mz = (p[2] + q[2]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); g.box(l + .02, .025, .025, '#6b6257', mx, my, mz, { ry, rz: Math.asin((q[1] - p[1]) / l), mat: 'fabric' }); if (o.bulbs) { g.sphere(.065, '#ffd490', mx, my - .11, mz, { glow: 1, e: .1, mat: 'paint' }); g.cyl(.03, .07, '#4b4a48', mx, my - .035, mz, { mat: 'rubber' }); } else g.part('vpenn', .34, .42, .02, cs[i % cs.length], mx, my - .21, mz, { ry, sway: .03, mat: 'fabric' }); p = q; }
}
/* slats on curled iron legs. sits facing +z */
export function benchModel(g, x, y, z, ry, w = 2, c = C.wood) {
  const b = g.group(x, y, z, ry); for (let i = 0; i < 3; i++) b.box(w, .05, .13, c, 0, .47, -.16 + i * .165, { mat: 'wood' }); for (let i = 0; i < 2; i++) b.box(w, .13, .045, c, 0, .68 + i * .17, -.29 - i * .04, { mat: 'wood', rx: -.2 });
  for (const s of [-1, 1]) b.part('vbenl', .07, .94, .7, C.iron, s * (w / 2 - .2), .47, .02, { mat: 'paint' }); return b;
}
export function bench(g, x, y, z, ry, w = 2) { const b = benchModel(g, x, y, z, ry, w); b.box(w - .1, .3, .34, C.wood2, 0, .27, 0, { mat: 'wood' }).set({ w: .02, h: .02, d: .02, solid: { y0: y, y1: y + .52, hw: w / 2, hd: .27 } }); return b; }
/* two peeled rails on round posts, with one thin collider per run */
export function fence(g, x0, z0, x1, z1, y, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), f = g.group((x0 + x1) / 2, y, (z0 + z1) / 2, ry), h = o.h || 1.05, n = Math.max(1, Math.round(L / 1.9)); f.box(L, .02, .02, C.wood, 0, h * .82, 0, { solid: { y0: y - .5, y1: y + h, hd: .12, ghost: true }, mat: 'wood' });
  for (let i = 0; i < n; i++) for (const k of [.42, .82]) f.cyl(.05, L / n + .1, i % 2 ? '#a88560' : '#b8946b', -L / 2 + L * (i + .5) / n, h * k + Math.sin(i * 5 + k * 9) * .02, .06 * (i % 2 ? 1 : .6), { rz: PI / 2 + Math.sin(i * 3 + k * 7) * .025, mat: 'wood' });
  for (let i = 0; i <= n; i++) f.cyl(.075, h + .1, '#8f6c48', -L / 2 + L * i / n, h / 2, 0, { mat: 'bark', rz: Math.sin(i * 7 + L) * .03 }); return f;
}
/* a slatted crate, s metres a side */
export function crate(g, x, y, z, s = .9, ry = 0, c = '#b98f5e', solid = true) { return g.part('vcrate', s, s, s, c, x, y + s / 2, z, { ry, mat: 'wood', solid }); }
export function parcel(g, x, y, z, w = .6, h = w * .8, d = w, ry = 0, solid = false) { const q = g.group(x, y, z, ry); q.box(w, h, d, C.card, 0, h / 2, 0, { mat: 'card', solid }); q.box(w * .16, h + .01, d + .01, C.tape, 0, h / 2, 0, { mat: 'paint' }); return q; }
export function barrel(g, x, y, z, c = '#a9784a', s = 1, solid = true) { g.part('cylbar', .84 * s, 1.08 * s, .84 * s, c, x, y + .54 * s, z, { mat: 'planks', solid }); for (const k of [.2, .82]) g.cyl(.4 * s, .06 * s, '#6a645d', x, y + k * 1.08 * s, z, IR); g.cyl(.345 * s, .05 * s, '#8d6239', x, y + 1.04 * s, z, W); }
/* leaves and flowers over an area w by d. y is the top of the soil */
export function flowers(g, x, y, z, w, d, n = 4, s = .5, petals = PETALS) { for (let i = 0; i < n; i++) { const px = x + ((i + .5) / n - .5) * w, pz = z + Math.sin(i * 12.9) * d * .32, k = s * (.85 + .3 * Math.abs(Math.sin(i * 7.7))); g.part('tuft', k, k, k, petals[(i * 7 + n) % petals.length], px, y + k * .42, pz, { sway: .03, ry: i * 1.3, leaf: 'flower' }); if (i % 2 === 0) g.part('leaf', k * .8, k * .55, k * .7, LEAVES[i % 4], px, y + k * .16, pz, { sway: .015, ry: i }); } }
/* a clay pot. grow: 'flower' | 'bush' | 'palm' */
export function pot(g, x, y, z, s = 1, grow = 'bush', c = '#b9714c', solid = true) {
  g.part('cylvase', .9 * s, .78 * s, .9 * s, c, x, y + .39 * s, z, { mat: 'concrete', solid }); g.cyl(.32 * s, .04, '#5f4a38', x, y + .7 * s, z, { mat: 'soil' });
  if (grow === 'palm') { for (let i = 0; i < 9; i++) g.part('frond', .42 * s, .9 * s, 1.15 * s, ['#6f9a45', '#7fa84e', '#628c42'][i % 3], x, y + .8 * s, z, { ry: i * 2.4, rx: [-.7, -.25, -1][i % 3], sway: .04 }); g.cyl(.06 * s, .4 * s, '#8f7a5d', x, y + .8 * s, z, { mat: 'bark' }); }
  else if (grow === 'flower') flowers(g, x, y + .68 * s, z, .5 * s, .4 * s, 3, .6 * s); else g.part('leaf', 1.05 * s, 1 * s, 1.05 * s, LEAVES[(x * 3 + z | 0) & 3], x, y + 1.12 * s, z, { sway: .02, ry: x });
}
/* a rope with some slack */
export function rope(g, a, b, sag = .3, n = 6, r = .03, c = '#c9b083') { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * sag, a[2] + (b[2] - a[2]) * t], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); g.box(l + r, r * 2, r * 2, c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, { ry: Math.atan2(-(q[2] - p[2]), q[0] - p[0]), rz: Math.asin((q[1] - p[1]) / l), mat: 'fabric' }); p = q; } }
/* red and white, eight pieces of a ring */
export function lifebuoy(g, x, y, z, ry = 0, r = .42) { const q = g.group(x, y, z, ry); for (let i = 0; i < 8; i++) q.part('vseg', r * 2.05, r * 2.05, r * .42, i % 2 ? '#efe8da' : '#c4513a', 0, 0, 0, { rz: i * PI / 4, mat: 'paint' }); return q; }
/* how a game begins and ends, so all three behave the same */
export function shell(G, id, o) {
  let live = false; const best = () => { const b = G.games.best(id); return b === null || b === undefined ? null : o.fmt ? o.fmt(b) : String(b); };
  const intro = () => G.ui.intro({ title: o.title, blurb: o.blurb, how: G.touch && o.howTouch ? o.howTouch : o.how, best: best(), start: () => { live = true; o.begin(); }, cancel: () => G.games.stop() });
  return {
    game: { id, title: o.title, blurb: o.blurb, x: o.x, z: o.z, start: intro, stop() { live = false; o.end(); } },
    get live() { return live; },
    result(score, lines, title) { live = false; const b = G.games.best(id, score, o.higher !== false); G.ui.result({ title: title || o.title, score: o.fmt ? o.fmt(score) : String(score), best: o.fmt ? o.fmt(b.best) : String(b.best), fresh: b.fresh, lines, again: () => { live = true; o.begin(); }, done: () => G.games.stop() }); }
  };
}
