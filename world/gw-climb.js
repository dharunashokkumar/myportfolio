/* gw-climb.js: mount uptime. a marked trail to the summit, then a tower of crates that has no business standing. */
import { clamp, damp, rng } from './engine.js';
import { CELL, HALF, cell } from './terrain.js';
import { C, PASTEL, makeFx, shell, sign, lamp, bench } from './gw-kit.js';

const SX = -75, SZ = -75, TOP = 18.3;                                      // the summit, and the deck on it
const at = (i) => (i + .5) * CELL - HALF, idx = (v) => Math.floor((v + HALF) / CELL);
/* gentlest way between two cells: never more than one terrace at a time */
function trail(x0, z0, x1, z1) {
  const N = 160, k = (i, j) => j * N + i, s = k(idx(x0), idx(z0)), t = k(idx(x1), idx(z1)), D = new Map([[s, 0]]), from = new Map(), open = new Set([s]);
  while (open.size) { let c = -1, b = 1e9; for (const o of open) if (D.get(o) < b) { b = D.get(o); c = o; } open.delete(c); if (c === t) break; const i = c % N, j = c / N | 0, h = cell(i, j); for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = k(i + a, j + e), q = cell(i + a, j + e), dh = q - h; if (q < 1.9 || Math.abs(dh) > 1) continue; const prev = from.get(c), turn = prev !== undefined && c - prev !== n - c ? .35 : 0, w = b + 1 + Math.abs(dh) * .4 + (dh < 0 ? 1.2 : 0) + turn; if (w < (D.get(n) ?? 1e9)) { D.set(n, w); from.set(n, c); open.add(n); } } }
  const out = []; for (let c = t; c !== undefined; c = from.get(c)) out.unshift({ x: at(c % N), z: at(c / N | 0), y: cell(c % N, c / N | 0) }); return out;
}

export default function climb(G) {
  const fx = makeFx(G), P = G.player, phys = G.phys, g = new G.Group(), R = rng(7);
  const A = trail(-55, -55, -79, -63), B = trail(-79, -63, -79, -75), path = [...A, ...B.slice(1)], cp1 = A.length - 1;

  // ---- the trail: worn planks, half steps where it climbs, little flags and rope
  path.forEach((p, i) => {
    const n = path[i + 1], q = path[i - 1]; for (let k = 0; k < 3; k++) { const ry = n && n.x !== p.x ? Math.PI / 2 : 0; g.box(1.45, .07, .5, k % 2 ? C.wood : '#d4ab7d', p.x + (ry ? (k - 1) * .62 : (R() - .5) * .1), p.y + .02, p.z + (ry ? 0 : (k - 1) * .62), { ry: ry + (R() - .5) * .08, ink: .5 }); }
    if (n && n.y > p.y) { const dx = (n.x - p.x) / 2, dz = (n.z - p.z) / 2; g.box(1.3, .5, .72, i % 3 ? C.card : C.wood, p.x + dx * .62, p.y + .25, p.z + dz * .62, { ry: dx ? Math.PI / 2 : 0, solid: { ghost: true } }); g.box(1.32, .02, .14, C.tape, p.x + dx * .62, p.y + .5, p.z + dz * .62, { ry: dx ? Math.PI / 2 : 0, ink: 0 }); }
    if (i % 4 === 2 && n && q) { const sx = n.z !== p.z ? 1 : 0, s = (i >> 2) % 2 ? 1 : -1, x = p.x + (sx ? s : 0) * .85, z = p.z + (sx ? 0 : s) * .85; g.box(.09, 1.5, .09, C.wood2, x, p.y + .75, z); g.box(.46, .28, .03, PASTEL[(i >> 2) % 5], x + .25, p.y + 1.32, z, { sway: .02, ink: .5 }); }
  });
  // ---- start gate
  { const s = g.group(-54.2, 2, -54.2, Math.PI / 4); for (const t of [-1, 1]) { s.box(.34, 3.6, .34, C.wood2, t * 2, 1.8, 0, { solid: true }); s.box(.6, .3, .6, C.stone2, t * 2, .15, 0); s.box(.5, .5, .5, PASTEL[t + 1], t * 2, 3.85, 0, { ry: .3 }); } s.box(4.6, .9, .18, C.cream, 0, 3, 0); s.box(4.8, .12, .3, C.wood, 0, 3.5, 0); s.text('mount uptime', { size: .5, x: 0, y: 3.02, z: .1 }); s.text('the way down is quicker', { size: .26, x: 0, y: 3, z: -.1, ry: Math.PI, px: 40 }); s.box(3.6, .05, .5, C.cream, 0, .03, 0, { ink: .3 }); for (let i = 0; i < 9; i++) s.box(.4, .052, .25, C.ink, -1.6 + i * .4, .032, i % 2 ? .125 : -.125, { ink: 0 }); }
  const st = sign(g, -51.6, 2, -56, .7, 'to the top', 'follow the flags. bring your own knees', { w: 2.9, h: 1.1, size: .32 }); st.box(.5, .4, .5, C.card, 1.9, .2, .1, { ry: .3 }); lamp(G, g, -55.6, 2, -51.4, 3);

  // ---- summit deck, bench, checkpoints
  const crate = (x, y, z, w, d, c, o = {}) => { g.box(w, .3, d, c, x, y - .15, z, { solid: { ghost: true } }); g.box(w + .06, .09, .12, C.dark, x, y - .15, z - d / 2 + .1, { ink: 0 }); g.box(w + .06, .09, .12, C.dark, x, y - .15, z + d / 2 - .1, { ink: 0 }); if (o.box !== false) { g.box(w * .8, .62, d * .8, C.card, x, y - .62, z); g.box(w * .81, .63, .16, C.tape, x, y - .62, z, { ink: 0 }); } if (o.pole !== false) { const n = o.poles || [[0, 0]]; for (const [px, pz] of n) { const gy = phys.height(x + px, z + pz), H = y - .3 - gy; g.box(.17, H, .17, C.wood2, x + px, gy + H / 2, z + pz); g.box(.42, .16, .42, C.stone2, x + px, gy + .08, z + pz); for (let k = 1.6; k < H - .8; k += 2.4) g.box(.62, .09, .09, C.wood, x + px, gy + k, z + pz, { ry: k + x, ink: .5 }); } } };
  for (let i = 0; i < 6; i++) g.box(5, .22, .8, i % 2 ? C.wood : '#d4ab7d', SX, TOP - .11, SZ - 2.08 + i * .832, { ink: .6 }); g.box(5, .3, 5, C.wood2, SX, TOP - .17, SZ, { ink: 0, solid: { ghost: true, y0: TOP - .5 } }).set({ w: 4.96, d: 4.94 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = SX + s * 2.3, z = SZ + t * 2.3, gy = phys.height(x, z); g.box(.24, TOP - gy, .24, C.wood2, x, (TOP + gy) / 2 - .2, z); }
  bench(g, SX + .9, TOP, SZ + 1.1, Math.PI / 4, 2.1); { const p = g.group(SX - 1.8, TOP, SZ + 1.7, .5); p.box(.12, 1.5, .12, C.wood2, 0, .75, 0); p.box(1.7, .5, .08, C.cream, 0, 1.6, 0); p.text('18 m, all of it uphill', { size: .16, x: 0, y: 1.6, z: .05, px: 40 }); }
  // steps from the last terrace onto the deck, on the west side where the trail arrives
  for (let i = 0; i < 3; i++) { const h = .56 * (i + 1); g.box(.74, h, 1.44, i % 2 ? C.wood : C.card, SX - 4.56 + i * .74, 16 + h / 2, SZ - .3, { solid: { ghost: true } }); g.box(.2, .02, 1.45, C.tape, SX - 4.56 + i * .74, 16 + h, SZ - .3, { ink: 0 }); }
  lamp(G, g, SX - 2.2, TOP, SZ - 2.1, 2.2, { r: 14, i: 1.7 });

  // ---- the tower. offsets from the summit, y is the top of each piece
  const T = [[4, .2, 19.2, 1.7], [5.6, -2.4, 20.1, 1.7], [4.7, -5.2, 21, 1.7]].map(([x, z, y, w]) => ({ x: SX + x, z: SZ + z, y, w })); T.forEach((c, i) => crate(c.x, c.y, c.z, c.w, c.w, PASTEL[i]));
  const L = { x: SX - 5.8, z: SZ - 6.2, y: 22 }; crate(L.x, L.y, L.z, 2.4, 2.4, C.green, { poles: [[-.8, -.8], [.8, .8]] });
  const K = { x: SX - 6.4, z: SZ + 3.7, y: 23 }; crate(K.x, K.y, K.z, 3, 3, C.purple, { box: false, poles: [[-1.2, -1.2], [1.2, 1.2]] });
  const Q = { x: SX + 6.5, z: SZ + 1.5, y: 26 }; crate(Q.x, Q.y, Q.z, 3, 3, C.blue, { box: false, poles: [[-1.2, -1.2], [1.2, 1.2]] });
  const F = { x: SX + 2, z: SZ - .4, y: 29.2 }; crate(F.x, F.y, F.z, 3.6, 3.6, C.yellow, { box: false, poles: [[-1.2, 1.35]] }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1]]) { const x = F.x + a * 1.6, z = F.z + b * 1.6; g.box(.1, .7, .1, C.wood2, x, F.y + .35, z); } g.box(3.3, .07, .07, C.wood, F.x, F.y + .62, F.z - 1.6); g.box(.07, .07, 3.3, C.wood, F.x - 1.6, F.y + .62, F.z);
  g.box(.14, 4.6, .14, C.cream, F.x - .9, F.y + 2.3, F.z - .9); g.sphere(.17, C.yellow, F.x - .9, F.y + 4.7, F.z - .9); g.box(.5, .18, .5, C.stone, F.x - .9, F.y + .09, F.z - .9);
  // balloons hold the top up. nobody has checked how
  for (const [x, z, y, c] of [[1.9, -1.9, 4.2, C.peach], [2.3, 1.2, 5, C.purple], [-2.1, 1.9, 4.6, C.blue]]) { const X = F.x + x, Z = F.z + z; g.box(.04, y - .5, .04, C.dark, X, F.y + (y - .5) / 2, Z, { ink: 0 }); g.box(1.15, 1.3, 1.15, c, X, F.y + y, Z, { sway: .06, ry: x }); g.box(.24, .2, .24, c, X, F.y + y - .75, Z, { sway: .06, ink: 0 }); }
  G.scene.lights.push({ x: F.x, y: F.y + 2, z: F.z, r: 13, i: 1.6, c: '#ffcf8a' }); G.scene.addStatic(g);

  // ---- moving parts, all under one group
  const O = { x: SX, y: 23, z: SZ }, dyn = new G.Group(O.x, O.y, O.z); dyn.cull = 12; G.scene.add(dyn);
  const flag = dyn.group(F.x - .82 - O.x, F.y + 3.9 - O.y, F.z - .9 - O.z), strips = Array.from({ length: 7 }, (_, i) => flag.box(.32, 1.1, .05, i % 2 ? C.cream : C.green, .16 + i * .3, 0, 0, { ink: 0 }));
  function plat(w, h, d, c, x, y, z) { const m = dyn.group(x - O.x, y - O.y, z - O.z); m.box(w, h, d, c, 0, -h / 2, 0); return { m, w, d, x, y, z, yaw: 0, c: phys.add({ kind: 'box', x, z, hw: w / 2, hd: d / 2, y0: y - h, y1: y, ghost: true }) }; }
  const mv = plat(2.3, .3, 2.3, C.peach, SX - .8, 21.5, SZ - 6.9); for (const s of [-1, 1]) { mv.m.box(.05, 2.4, .05, C.dark, s * 1.05, 1.1, -1.05, { ink: 0 }); mv.m.box(.95, 1.1, .95, s > 0 ? C.blue : C.yellow, s * 1.05, 2.7, -1.05); mv.m.box(.2, .16, .2, C.dark, s * 1.05, 2.1, -1.05, { ink: 0 }); } mv.m.box(2.32, .1, .2, C.peach2, 0, -.12, .6, { ink: 0 });
  const beam = plat(1.3, .28, 6.2, C.cream, SX - 7.4, 22.5, SZ - 1.5); for (let i = 0; i < 6; i++) beam.m.box(1.31, .285, .5, i % 2 ? C.red : C.cream, 0, -.14, -2.6 + i * 1.04, { ink: 0 }); beam.m.cyl(.3, .5, C.slate, 0, -.5, 0); { const gy = phys.height(beam.x, beam.z), s = new G.Group(); s.box(.36, 22 - gy, .36, C.slate, beam.x, (22 + gy) / 2, beam.z); s.box(.8, .3, .8, C.stone2, beam.x, gy + .15, beam.z); G.scene.addStatic(s); }
  const drops = [[-3.2, 5.6, 23.8], [-.4, 6.5, 24.5], [2.3, 5.9, 25.1], [4.6, 4.4 + .2, 25.6]].map(([x, z, y]) => { const p = plat(1.6, .9, 1.6, C.card, SX + x, y, SZ + z); p.m.box(1.62, .02, .3, C.tape, 0, .002, 0, { ink: 0 }); p.m.box(.5, .3, .02, C.tape, 0, -.3, .806, { ink: 0 }); p.t = 0; p.s = 'up'; return p; });
  const tr = dyn.group(Q.x - O.x, Q.y - O.y, Q.z - O.z), pad = tr.box(2, .12, 2, C.card, 0, .4, 0); tr.box(1.3, .02, 1.3, C.tape, 0, .47, 0, { ink: .3 }); for (const a of [-1, 1]) for (const b of [-1, 1]) tr.box(.12, .42, .12, C.slate, a * .95, .2, b * .95); for (const s of [-1, 1]) { tr.box(2.2, .14, .14, C.red, 0, .4, s * 1.06); tr.box(.14, .14, 2.2, C.red, s * 1.06, .4, 0); } const trc = phys.add({ kind: 'box', x: Q.x, z: Q.z, hw: 1.1, hd: 1.1, y0: Q.y, y1: Q.y + .46, ghost: true }); let boing = 0;
  // checkpoints: a post whose flag goes up when you get there
  const c1 = path[cp1], CP = [{ x: c1.x, y: c1.y, z: c1.z, yaw: Math.atan2(SX - c1.x, SZ - c1.z), r: 1.9 }, { x: SX - 1.2, y: TOP, z: SZ - .9, yaw: Math.PI / 2, r: 2.6 }, { x: K.x, y: K.y, z: K.z, yaw: Math.PI / 2 - .6, r: 1.7 }];
  CP.forEach((c, i) => { const off = [[.85, .85], [-1.1, -1.2], [-1.2, 1.2]][i], m = i ? dyn.group(c.x + off[0] - O.x, c.y - O.y, c.z + off[1] - O.z) : G.scene.add(new G.Group(c.x + off[0], c.y, c.z + off[1])); m.cull = i ? 0 : 3; m.box(.5, .2, .5, C.stone, 0, .1, 0); m.box(.12, 2.3, .12, C.cream, 0, 1.2, 0); c.flag = m.group(0, .8, 0); c.cloth = c.flag.box(.8, .5, .05, C.grey, .46, 0, 0); m.text('save ' + (i + 1), { size: .14, x: 0, y: .1, z: .26, bg: null }); });

  // ---- parcels that roll down the trail while the clock runs
  const mail = new G.Group(c1.x, 8, c1.z); mail.cull = 30; mail.visible = false; G.scene.add(mail); const parcels = Array.from({ length: 5 }, (_, i) => { const m = mail.group(), n = m.group(); n.box(.86, .86, .86, i % 2 ? C.card : '#d9b07c', 0, 0, 0); n.box(.87, .87, .16, C.tape, 0, 0, 0, { ink: 0 }); n.box(.3, .22, .02, C.cream, .2, .2, .435, { ink: 0 }); m.visible = false; return { m, n, on: false, u: 0, y: 0, vy: 0, roll: 0, hit: 0 }; });

  const S = { on: false, stage: 0 }, fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }; let mark = null, visited = false;
  const sh = shell(G, 'climb', { x: -52.6, z: -52.6, title: 'mount uptime', blurb: 'the flag is at the top. the clock starts now and it is not on your side.', how: ['wasd to move, shift to run, space to jump. hold space to go higher', 'follow the flags to the summit, then climb the tower of crates', 'three save points. fall off the tower and you are back at the last one', 'cardboard boxes drop when you stand on them. do not stand on them'], howTouch: ['stick to move, push it all the way to run, jump to jump. hold it to go higher', 'follow the flags to the summit, then climb the tower of crates', 'three save points. fall off the tower and you are back at the last one', 'cardboard boxes drop when you stand on them. do not stand on them'], begin, end, higher: false, fmt });
  G.games.register(sh.game); G.addInteract({ x: -52.6, y: 2, z: -52.6, r: 3, label: 'climb mount uptime', use: () => G.games.start('climb') });
  G.addInteract({ x: SX + .9, y: TOP, z: SZ + 1.1, r: 1.7, label: 'look at the view', use: () => G.ui.toast(['from here the outages look small', 'you can see the homelab. it can see you', 'that is the whole island. i counted'][Math.random() * 3 | 0]) });
  const goal = () => S.stage < 3 ? { ...CP[S.stage], label: ['save 1', 'the summit', 'save 3'][S.stage] } : { ...F, label: 'the flag' }, point = () => { const o = goal(), m = { x: o.x, y: o.y + 3, z: o.z, label: o.label }; if (mark) mark.remove(); mark = G.ui.marker(m); };
  function begin() { S.on = true; S.stage = 0; S.t = 0; S.falls = 0; S.mail = 1; S.over = 0; P.control = true; P.teleport(-55.2, -58.6, -Math.PI / 2 - .12); parcels.forEach((p) => { p.on = p.m.visible = false; }); mail.visible = true; point(); G.ui.big('go'); G.audio.play('go'); stat(); }
  function end() { if (!S.on) return; S.on = false; S.over = 0; mail.visible = false; if (mark) mark.remove(); mark = null; G.ui.buttons(); P.model.pose = null; P.control = true; }
  const stat = () => { G.ui.stat('time', 'time', fmt(S.t)); G.ui.stat('cp', 'saves', Math.min(3, S.stage) + ' of 3'); if (S.falls) G.ui.stat('falls', 'falls', S.falls); };
  const standing = (p) => P.grounded && Math.abs(P.y - p.y) < .12 && phys.over(p.c, P.x, P.z, .16);

  G.on('update', (dt) => {
    if (S.on && sh.live && G.input.eat('back')) { G.games.stop(); return; }
    const near = Math.abs(P.x - SX) < 60 && Math.abs(P.z - SZ) < 60; if (!near && !S.on) return;
    // platforms, and whoever stands on them
    const t = G.time, on = !P.vehicle; { const nx = SX - .7 + Math.sin(t * .95) * 2.6, ny = 21.5 + Math.sin(t * 1.9) * .12, s = on && standing(mv); if (s) { P.x += nx - mv.x; P.y = ny; } mv.x = nx; mv.y = ny; mv.c.move(nx, mv.z, 0, ny - .3, ny); mv.m.x = nx - O.x; mv.m.y = ny - O.y; mv.m.rz = Math.cos(t * .95) * .03; }
    { const w = .42 * dt, s = on && standing(beam); beam.yaw += w; if (s) { const dx = P.x - beam.x, dz = P.z - beam.z, c = Math.cos(w), n = Math.sin(w); P.x = beam.x + dx * c + dz * n; P.z = beam.z - dx * n + dz * c; P.yaw += w; if (G.cam.idle > .3) G.cam.yaw += w * .5; } beam.c.move(beam.x, beam.z, beam.yaw); beam.m.ry = beam.yaw; }
    for (const p of drops) { p.t += dt; const m = p.m; if (p.s === 'up') { m.y = damp(m.y, p.y - O.y, 12, dt); m.scale = damp(m.scale, 1, 12, dt); m.rz = 0; if (on && standing(p)) { p.s = 'shake'; p.t = 0; G.audio.play('tick', { p: .7 }); } } else if (p.s === 'shake') { m.rz = Math.sin(p.t * 48) * .035 * (1 + p.t * 2); if (p.t > .85) { p.s = 'gone'; p.t = 0; p.c.on = false; G.audio.play('fall', { v: .6 }); fx.burst(p.x, p.y - .4, p.z, { n: 10, v: 2, up: 2, size: .12, colors: [C.card, C.tape] }); } } else { m.y -= p.t * 14 * dt; m.rz += dt * .8; m.scale = Math.max(.01, 1 - p.t * 1.1); m.visible = p.t < .9; if (p.t > 2.4) { p.s = 'up'; p.c.on = true; m.visible = true; m.y = p.y - O.y; m.scale = .2; m.rz = 0; G.audio.play('pop', { v: .4 }); } } }
    if (on && P.grounded && Math.abs(P.y - trc.y1) < .1 && phys.over(trc, P.x, P.z, 0)) { P.vy = 14.2; P.y += .08; P.grounded = false; boing = 1; P.model.squash = 1; G.audio.play('bounce'); fx.burst(P.x, P.y, P.z, { n: 8, v: 2.5, up: 2, size: .1, colors: [C.card, C.tape] }); } boing = damp(boing, 0, 5, dt); pad.set({ y: .4 - Math.sin(boing * 9) * .18 * boing });
    for (let i = 0; i < 7; i++) strips[i].set({ z: Math.sin(t * 4 - i * .75) * .035 * (i + 1), ry: Math.cos(t * 4 - i * .75) * .18, y: -i * .015 }); CP.forEach((c, i) => { const up = S.on && S.stage > i; c.flag.y = damp(c.flag.y, up ? 1.95 : .8, 6, dt); c.flag.ry = Math.sin(t * 2 + i) * .2; if (up !== c.up) { c.up = up; c.cloth.set({ c: up ? C.green : C.grey }); } });
    const atTop = P.y > F.y - .1 && Math.abs(P.x - F.x) < 1.9 && Math.abs(P.z - F.z) < 1.9 && P.grounded;
    if (!S.on) { if (atTop && !visited) { visited = true; G.ui.toast('you came up without the clock. i respect that', { ms: 3200 }); fx.burst(F.x, F.y + 2, F.z, { n: 30, v: 4, up: 6, flat: true, life: 2 }); G.audio.play('win'); } if (P.y < 10) visited = false; return; }
    if (S.over) { S.over -= dt; if (S.over <= 0) { S.over = 0; P.model.pose = null; P.control = true; sh.result(Math.round(S.t * 10) / 10, [S.falls === 0 ? 'no falls. suspicious' : S.falls === 1 ? 'one fall' : S.falls + ' falls', 'you can also just jump down. it is cardboard, it is fine']); } return; } if (!sh.live) return;
    S.t += dt; S.k = (S.k || 0) + dt; if (S.k > .1) { S.k = 0; stat(); }
    // save points and the flag
    for (let i = S.stage; i < 3; i++) { const c = CP[i]; if (P.grounded && Math.hypot(P.x - c.x, P.z - c.z) < c.r && Math.abs(P.y - c.y) < 1.2) { S.stage = i + 1; S.mail = .5; G.audio.play('coin'); G.audio.play('perfect', { v: .6 }); fx.burst(c.x, c.y + 1.5, c.z, { n: 22, v: 3, up: 5, flat: true, size: .16 }); G.ui.toast(['saved. halfway up, roughly', 'saved. that was the easy half', 'saved. mind the boxes, they are on spot pricing'][i]); point(); stat(); break; } }
    if (S.stage === 3 && atTop) { S.over = 1.9; P.control = false; P.model.pose = 'cheer'; if (mark) mark.remove(); mark = null; G.audio.play('bell'); G.audio.play('fanfare'); G.audio.play('firework'); G.ui.big(fmt(S.t), { ms: 1700 }); for (let i = 0; i < 3; i++) fx.burst(F.x + i - 1, F.y + 2, F.z, { n: 30, v: 5, up: 8, flat: true, life: 2.4, size: .2 }); return; }
    const c = CP[S.stage - 1]; if (S.stage >= 2 && P.y < c.y - 3.2 || P.swimming) { S.falls++; const q = c || { x: -55.2, y: 2, z: -58.6, yaw: -Math.PI / 2 }; G.audio.play('whoosh'); G.ui.toast(['back to the last save', 'gravity is up. you were not', 'restored from backup'][S.falls % 3], { ms: 1400 }); P.teleport(q.x, q.z, q.yaw, q.y + .4); P.model.squash = .8; fx.burst(q.x, q.y + 1, q.z, { n: 12, v: 2, up: 3 }); stat(); }
    post(dt);
  });

  function post(dt) {
    const lo = S.stage === 0 ? 0 : cp1, hi = S.stage === 0 ? cp1 : path.length - 1; S.mail -= dt;
    if (S.stage < 2 && S.mail < 0) { const p = parcels.find((q) => !q.on); S.mail = 2.7; if (p) { p.on = true; p.u = hi - .6; p.lo = lo; p.y = path[Math.floor(p.u)].y + 2.5; p.vy = 0; p.hit = 0; } }
    for (const p of parcels) {
      if (!(p.m.visible = p.on)) continue; p.u -= dt * 2.35; if (p.u <= p.lo + .4 || S.stage > 1) { p.on = p.m.visible = false; fx.burst(p.x, p.y + .4, p.z, { n: 8, v: 2, up: 2, size: .12, colors: [C.card, C.tape] }); continue; }
      const i = Math.floor(p.u), a = path[i], b = path[i + 1] || a, f = p.u - i, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, gy = f > .5 ? b.y : a.y; p.vy -= 17 * dt; p.y += p.vy * dt; if (p.y <= gy) { if (p.vy < -4 && near(x, z)) G.audio.play('thud', { v: .35 }); p.y = gy; p.vy = p.vy < -3 ? 2.6 : 0; } p.x = x; p.z = z; p.roll += dt * 9; const r = p.roll, up = .43 * (Math.abs(Math.cos(r)) + Math.abs(Math.sin(r)));
      p.m.at(x - mail.x, p.y + up - mail.y, z - mail.z, Math.atan2(a.x - b.x, a.z - b.z)); p.n.rx = r; p.hit -= dt; const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz);
      if (p.hit <= 0 && d < .82 && P.y < p.y + .72 && P.y + 1.9 > p.y) { p.hit = 1.2; const s = Math.atan2(a.x - b.x, a.z - b.z); P.vx = Math.sin(s) * 9 + dx * 3; P.vz = Math.cos(s) * 9 + dz * 3; P.vy = 5; P.grounded = false; P.y += .1; P.model.squash = .7; G.shake(.3); G.audio.play('thud'); fx.burst(x, p.y + .8, z, { n: 10, v: 3, up: 3, size: .12, colors: [C.card, C.tape] }); if (Math.random() < .5) G.ui.toast('parcel delivered', { ms: 1100 }); }
    }
  }
  const near = (x, z) => Math.hypot(P.x - x, P.z - z) < 14;
  G.gwRoute = { path, cp1, T, mv, L, beam, K, drops, Q, F };        // for tests
}
