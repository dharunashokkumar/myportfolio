/* gw-kit.js: small things the island games share: colours, confetti, signs, fences, bunting. */
export const C = { ink: '#3b3835', cream: '#f6f1e6', blue: '#9CCDE8', peach: '#F6BD78', yellow: '#F7DD72', green: '#B7DFA4', purple: '#CDB6EC', grey: '#D1D1D1', wood: '#c79a6b', wood2: '#b98a5d', dark: '#7d6a58', card: '#cf9f68', card2: '#b98750', tape: '#e3c594', stone: '#bdb8ae', stone2: '#a9a398', red: '#c98f7d', blue2: '#7fa9c0', green2: '#8fb383', peach2: '#cf9a62', yellow2: '#cdb45e', purple2: '#a693c2', grey2: '#a5a29d', slate: '#5d6874' };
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

/* a wooden board on two posts. front faces the group's +z */
export function sign(g, x, y, z, ry, title, sub, o = {}) {
  const s = g.group(x, y, z, ry), w = o.w || 2.6, h = o.h || 1.25, b = o.base || 1.1;
  s.box(.14, b + h + .15, .14, C.wood2, -w / 2 + .2, (b + h + .15) / 2, -.1, { solid: true }); s.box(.14, b + h + .15, .14, C.wood2, w / 2 - .2, (b + h + .15) / 2, -.1, { solid: true });
  s.box(w, h, .1, o.c || C.cream, 0, b + h / 2, 0); s.box(w + .16, .12, .18, C.wood, 0, b + h + .06, 0); s.box(w, .08, .14, C.wood, 0, b, 0);
  s.text(title, { size: o.size || .3, x: 0, y: b + h * (sub ? .66 : .5), z: .065 }); if (sub) s.text(sub, { size: o.sub || .15, weight: 700, px: 40, color: '#6d665f', x: 0, y: b + h * .27, z: .065 });
  return s;
}
export function lamp(G, g, x, y, z, h = 3.2, o = {}) {
  g.box(.42, .16, .42, C.stone2, x, y + .08, z); g.box(.13, h, .13, C.dark, x, y + h / 2, z, { solid: true }); g.box(.44, .06, .44, C.dark, x, y + h + .02, z); g.box(.32, .38, .32, '#ffe2a6', x, y + h + .24, z, { glow: 1 }); g.pyr(.52, .22, .52, C.dark, x, y + h + .54, z);
  G.scene.lights.push({ x, y: y + h + .1, z, r: o.r || 12, i: o.i || 1.5, c: '#ffcf8a' });
}
/* paper flags on a sagging string between two points */
export function bunting(g, x0, y0, z0, x1, y1, z1, sag = .7, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(3, Math.round(L / .62)), ry = Math.atan2(-(z1 - z0), x1 - x0), at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * sag, z0 + (z1 - z0) * t]; let p = at(0);
  for (let i = 1; i <= n; i++) { const q = at(i / n), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, mz = (p[2] + q[2]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); g.box(l, .03, .03, C.dark, mx, my, mz, { ry, rz: Math.asin((q[1] - p[1]) / l), ink: 0 }); if (o.bulbs) g.box(.13, .17, .13, '#ffe2a6', mx, my - .12, mz, { glow: 1, ink: 0 }); else { g.box(.3, .22, .025, PASTEL[i % 5], mx, my - .13, mz, { ry, ink: .4 }); g.box(.17, .17, .024, PASTEL[i % 5], mx, my - .245, mz, { ry, rz: .785, ink: 0 }); } p = q; }
}
export function bench(g, x, y, z, ry, w = 2) { const b = g.group(x, y, z, ry); b.box(w, .1, .5, C.wood, 0, .5, 0, { solid: { y0: y } }); b.box(w, .34, .08, C.wood, 0, .92, -.26); for (const s of [-1, 1]) { b.box(.12, .48, .46, C.dark, s * (w / 2 - .25), .24, 0); b.box(.1, .6, .08, C.dark, s * (w / 2 - .25), .8, -.24); } return b; }
/* post and rail fence with one thin collider per run */
export function fence(g, x0, z0, x1, z1, y, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), f = g.group((x0 + x1) / 2, y, (z0 + z1) / 2, ry), h = o.h || 1.05, n = Math.max(1, Math.round(L / 1.5)); f.box(L, .11, .07, C.wood, 0, h * .82, 0, { solid: { y0: y - .5, y1: y + h, hd: .12, ghost: true } }); f.box(L, .11, .07, C.wood, 0, h * .45, 0); for (let i = 0; i <= n; i++) f.box(.16, h, .16, C.wood2, -L / 2 + L * i / n, h / 2, 0); return f;
}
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
