/* gw-herd.js: container herding. ten small services on legs that behave like sheep. */
import { clamp, damp, angDiff } from './engine.js';
import { C, makeFx, shell, sign, lamp, fence, bench } from './gw-kit.js';

const CX = 70, CZ = -70, PX0 = 60.6, PX1 = 67.6, PZ0 = -78.2, PZ1 = -72.4, GX = 64.1, GHW = 1.35, TIME = 90;     // the pen, and its gate in the south fence
const LIST = [['kafka', C.slate, C.blue], ['jenkins', C.red, C.peach], ['n8n', C.purple2, C.purple], ['grafana', C.peach2, C.yellow], ['minio', C.red, C.grey], ['airflow', C.blue2, C.green], ['keycloak', C.grey2, C.blue], ['gitlab', C.peach2, C.peach], ['jupyter', C.yellow2, C.yellow], ['juice shop', C.green2, C.green]];

export default function herd(G) {
  const fx = makeFx(G), P = G.player, g = new G.Group(), Y = 2;
  // ---- pen, trough, hut
  fence(g, PX0, PZ0, PX1, PZ0, Y); fence(g, PX0, PZ0, PX0, PZ1, Y); fence(g, PX1, PZ0, PX1, PZ1, Y); fence(g, PX0, PZ1, GX - GHW, PZ1, Y); fence(g, GX + GHW, PZ1, PX1, PZ1, Y);
  const wings = [[PX0, PZ1, 58.4, PZ1 + 1.4], [PX1, PZ1, 70.6, PZ1 - .5], [70.6, PZ1 - .5, 74, PZ1 - 1.6]]; for (const w of wings) fence(g, ...w, Y);
  for (const s of [-1, 1]) { g.box(.26, 2.7, .26, C.wood2, GX + s * GHW, Y + 1.35, PZ1, { solid: true }); g.box(.36, .12, .36, C.wood, GX + s * GHW, Y + 2.74, PZ1); } g.box(GHW * 2 + .9, .62, .14, C.cream, GX, Y + 2.55, PZ1); g.text('the registry', { size: .36, x: GX, y: Y + 2.55, z: PZ1 + .08 });
  for (let i = 0; i < 16; i++) g.box(1.75, .05, 1.45, i % 3 ? '#cdb891' : '#d8c49c', PX0 + .9 + (i % 4) * 1.75, Y + .005 + (i % 2) * .006, PZ0 + .75 + (i >> 2) * 1.44, { ink: 0 });
  g.box(2.4, .1, .7, C.wood, PX0 + 1.9, Y + .22, PZ0 + .75, { solid: { y1: Y + .55, ghost: true } }); for (const s of [-1, 1]) { g.box(2.4, .4, .09, C.wood2, PX0 + 1.9, Y + .36, PZ0 + .75 + s * .35); g.box(.09, .4, .7, C.wood2, PX0 + 1.9 + s * 1.2, Y + .36, PZ0 + .75); } g.box(2.2, .06, .6, C.blue, PX0 + 1.9, Y + .46, PZ0 + .75, { ink: 0 }); for (let i = 0; i < 5; i++) g.box(.15, .1, .15, [C.yellow, C.cream, C.green][i % 3], PX0 + 1.1 + i * .4, Y + .52, PZ0 + .65 + (i % 2) * .2, { ry: i, ink: .4 }); g.text('ram, 32 gb', { size: .2, x: PX0 + 1.9, y: Y + .36, z: PZ0 + 1.155 });
  const bale = (x, y, z, r) => { g.box(1.1, .6, .7, C.yellow, x, y + .3, z, { ry: r, solid: { ghost: true } }); for (const s of [-1, 1]) g.box(.06, .615, .715, C.peach2, x + Math.cos(r) * s * .3, y + .3, z - Math.sin(r) * s * .3, { ry: r, ink: 0 }); }; bale(66.6, Y, -77.5, .1); bale(69, Y, -78.4, .3); bale(69.4, Y, -77.4, 1.2); bale(69.15, Y + .6, -77.95, .5);
  // the shepherd's hut, on wheels
  const h = g.group(60.6, Y, -66.2, 1.15); h.box(3, 2, 2.1, C.green, 0, 1.65, 0, { solid: { y0: Y } }); for (let i = 0; i < 9; i++) h.box(.04, 1.9, .03, C.green2, -1.35 + i * .34, 1.65, 1.06, { ink: 0 }); h.box(3.5, .14, 1.45, C.red, 0, 2.98, .58, { rx: .5 }); h.box(3.5, .14, 1.45, C.red, 0, 2.98, -.58, { rx: -.5 }); h.prism(2.98, .58, 2.08, C.green, 0, 2.94, 0); h.box(3.55, .14, .3, C.red, 0, 3.31, 0);
  h.box(.85, 1.6, .08, C.wood, -.7, 1.5, 1.08); h.box(.08, .08, .08, C.yellow, -.4, 1.5, 1.15, { ink: 0 }); h.box(.9, .7, .07, '#ffe6b0', .75, 1.85, 1.07, { glow: 1 }); h.box(.05, .7, .1, C.cream, .75, 1.85, 1.09, { ink: 0 }); h.box(.9, .05, .1, C.cream, .75, 1.85, 1.09, { ink: 0 }); h.box(1.1, .14, .3, C.wood, .75, 1.42, 1.17); for (let i = 0; i < 4; i++) h.box(.14, .18, .14, [C.purple, C.yellow][i % 2], .4 + i * .23, 1.58, 1.17, { ink: 0, sway: .02 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { h.cyl(.36, .14, C.dark, x * 1, .36, z * .95, { rx: Math.PI / 2 }); h.cyl(.12, .16, C.yellow, x * 1, .36, z * .96, { rx: Math.PI / 2 }); } for (let i = 0; i < 2; i++) h.box(1, .16, .34, C.wood, -.7, .16 + i * .24, 1.62 - i * .32, { solid: true }); h.box(.26, 1, .26, C.stone2, 1, 3.4, -.3); h.box(.36, .1, .36, C.dark, 1, 3.92, -.3);
  bench(g, 61.4, Y, -62.6, 2.6, 1.9); lamp(G, g, 59.6, Y, -73.6, 2.8, { r: 13 }); lamp(G, g, 68.4, Y, -73.5, 2.8);
  sign(g, 64.7, Y, -61.4, .35, 'container herding', 'ten are loose. ninety seconds', { w: 3, h: 1.2, size: .32 }); G.scene.addStatic(g);

  // ---- the flock
  const walls = [[PX0, PZ0, PX1, PZ0], [PX0, PZ0, PX0, PZ1], [PX1, PZ0, PX1, PZ1], [PX0, PZ1, GX - GHW, PZ1], [GX + GHW, PZ1, PX1, PZ1], ...wings], posts = [[60.6, -66.2, 2], [64.7, -61.4, .9], [69.2, -78, 1.2], [68.4, -73.5, .3], [59.6, -73.6, .3], [61.4, -62.6, .9]];
  const inPen = (x, z, p = 0) => x > PX0 - p && x < PX1 + p && z > PZ0 - p && z < PZ1 + p, root = new G.Group(CX, 0, CZ); root.cull = 18; G.scene.add(root);
  const flock = LIST.map(([name, dark, light], i) => {
    const m = root.group(), b = m.group(0, .46, 0), W = .72, H = .68, L = 1.12; b.box(W, H, L, light, 0, H / 2, 0); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) b.box(.05, H - .14, .09, dark, s * (W / 2 + .012), H / 2, -L / 2 + .16 + k * .2, { ink: 0 }); b.box(W + .05, .07, L + .05, dark, 0, H, 0, { ink: .5 }); b.box(W + .05, .07, L + .05, dark, 0, .03, 0, { ink: .5 });
    for (const s of [-1, 1]) { const w = Math.min(.92, .2 + name.length * .105); b.box(.03, .26, w, C.cream, s * (W / 2 + .035), H * .56, 0, { ink: .4 }); b.text(name, { size: .19, x: s * (W / 2 + .054), y: H * .56, z: 0, ry: s * Math.PI / 2 }); }
    const f = b.group(0, H * .52, L / 2 + .1); f.box(.52, .5, .22, C.cream, 0, 0, 0); const eyes = [-1, 1].map((s) => f.box(.07, .11, .02, C.ink, s * .12, .06, .115, { ink: 0 })); f.box(.2, .1, .03, dark, 0, -.12, .115, { ink: 0 }); for (const s of [-1, 1]) f.box(.2, .1, .06, dark, s * .34, .14, 0, { rz: s * -.35 }); b.box(.12, .12, .16, C.cream, 0, H * .7, -L / 2 - .06, { ink: .5 });
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = m.group(x * .22, .46, z * .36); l.box(.13, .42, .13, C.slate, 0, -.21, 0, { ink: .5 }); l.box(.16, .08, .18, C.ink, 0, -.42, .02, { ink: 0 }); return l; });
    return { name, m, b, f, legs, eyes, x: 0, z: 0, vx: 0, vz: 0, y: Y, yaw: i * 2.1, ph: i, hop: 0, hv: 0, tw: i, wx: 0, wz: 0, fear: 0, pen: true, graze: Math.random() * 4, stub: name === 'jenkins', left: false, baa: 2 + i, eat: 0 };
  });
  const home = () => flock.forEach((s, i) => { s.x = PX0 + 1.2 + (i % 4) * 1.55; s.z = PZ0 + 2 + (i / 4 | 0) * 1.45; s.vx = s.vz = 0; s.pen = true; s.fear = 0; s.left = false; }); home();

  const dog = { on: false, t: 0, cd: 0 }; let mark = null;
  const sh = shell(G, 'herd', { x: 64.7, z: -61, title: 'container herding', blurb: 'ten services have left the registry. walk them home.', how: ['they run from you, so stand on the far side and push', 'walk to move them, sprint and they panic and scatter', 'space jumps as usual, e claps, which carries further', 'get all ten through the gate in ninety seconds. jenkins has its own ideas'], howTouch: ['they run from you, so stand on the far side and push', 'move slowly. running makes them scatter', 'clap to push from further away', 'get all ten through the gate in ninety seconds. jenkins has its own ideas'], begin, end });
  G.games.register(sh.game); G.addInteract({ x: 64.7, y: Y, z: -60.7, r: 2.8, label: 'herd the containers', use: () => G.games.start('herd') });

  G.gwHerd = { flock, dog };        // for tests
  function begin() {
    dog.on = true; dog.t = TIME; dog.cd = 0; dog.last = 11; dog.over = 0; G.ui.buttons([{ action: 'use', label: 'clap' }]); if (!mark) mark = G.ui.marker({ x: GX, y: Y + 3.4, z: PZ1, label: 'the gate' });
    flock.forEach((s, i) => { const a = -.9 + i * .33, r = 5 + (i * 7 % 4); s.x = 74 + Math.sin(a) * r * .9; s.z = -68 + Math.cos(a) * r * .9 - 1; s.vx = s.vz = 0; s.pen = false; s.left = false; s.fear = 0; s.hv = 3; s.hop = .01; }); P.teleport(70.5, -64, 2.85); G.cam.want = 9.5; G.audio.play('baa'); G.ui.big('go'); hud();
  }
  function end() { if (!dog.on) return; dog.on = false; if (mark) { mark.remove(); mark = null; } G.ui.buttons(); G.cam.want = 7.5; P.control = true; P.model.pose = null; home(); P.teleport(64.6, -60.2, Math.PI); }
  const count = () => flock.reduce((n, s) => n + s.pen, 0), hud = () => { G.ui.stat('in', 'home', count() + ' of 10'); G.ui.stat('time', 'time', Math.ceil(Math.max(0, dog.t)) + ' s'); };
  function finish(all) {
    const n = count(), left = Math.max(0, Math.floor(dog.t)), pts = n * 100 + (all ? left * 10 : 0); dog.over = 1; G.audio.play(all ? 'fanfare' : n > 5 ? 'win' : 'lose'); if (all) { fx.burst(GX, Y + 3, PZ1, { n: 60, v: 5, up: 8, flat: true, life: 2.2, size: .2 }); G.audio.play('crowd'); G.ui.big('all home', { ms: 1600 }); flock.forEach((s) => { s.hv = 4 + Math.random() * 2; s.hop = .01; }); } else G.ui.big('time', { ms: 1200 });
    P.model.pose = n > 5 ? 'cheer' : null; dog.end = { t: 1.7, fn: () => { P.model.pose = null; const out = flock.filter((s) => !s.pen).map((s) => s.name); sh.result(pts, [n + ' of 10 containers are home', all ? left + ' seconds left, ten points each' : 'still outside: ' + out.slice(0, 3).join(', ') + (out.length > 3 ? ' and ' + (out.length - 3) + ' more' : '')]); } };
  }

  G.on('update', (dt) => {
    const far = Math.abs(P.x - CX) > 60 || Math.abs(P.z - CZ) > 60; if (far && !dog.on) return; const play = dog.on && sh.live && !dog.over;
    if (dog.on && sh.live && G.input.eat('back')) { G.games.stop(); return; }
    if (dog.end) { dog.end.t -= dt; if (dog.end.t <= 0) { const f = dog.end.fn; dog.end = null; if (dog.on) f(); } } if (!dog.on) dog.end = null;
    if (play) {
      dog.t -= dt; dog.cd -= dt; const s = Math.ceil(dog.t); if (s !== dog.sec) { dog.sec = s; hud(); if (s <= 10 && s > 0) G.audio.play('tick'); }
      if (dog.cd <= 0 && G.input.eat('use')) { dog.cd = 1.2; G.audio.play('thud', { p: 1.8 }); P.model.armL.rx = P.model.armR.rx = -1.6; fx.burst(P.x, P.y + 1.4, P.z, { n: 10, v: 5, up: 1.5, size: .09, life: .5, colors: [C.cream, C.yellow] }); for (const q of flock) if (!q.pen) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 10) { const k = 7 * (1 - d / 12) / (d || 1); q.vx += (q.x - P.x) * k; q.vz += (q.z - P.z) * k; q.fear = Math.max(q.fear, .7); q.hv = 3; q.hop = .01; } } }
      if (dog.t <= 0) finish(false);
    }
    for (const s of flock) sheep(s, dt, play); for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const a = flock[i], b = flock[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; if (d < .98) { const k = (.98 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
    for (const s of flock) { solid(s); pose(s, dt); }
  });

  function sheep(s, dt, play) {
    let ax = 0, az = 0, top = 1.1; const dx = s.x - P.x, dz = s.z - P.z, d = Math.hypot(dx, dz) || .01, run = P.speed > 6.2, R = run ? 7.5 : 5;
    s.tw -= dt; if (s.tw < 0) { s.tw = 1 + Math.random() * 2.6; const a = Math.random() * 6.283, go = Math.random() < .55 ? 1 : 0; s.wx = Math.sin(a) * go; s.wz = Math.cos(a) * go; s.eat = go ? 0 : 1; }
    if (s.pen || !dog.on) { // at home: graze, look round, keep off the gate
      ax = s.wx * 1.4; az = s.wz * 1.4; const m = .9; if (s.x < PX0 + m) ax += 4; if (s.x > PX1 - m) ax -= 4; if (s.z < PZ0 + 1.6) az += 3; if (s.z > PZ1 - m) az -= 9; top = s.z > PZ1 - 1.4 && dog.on ? 3.2 : .75; s.fear = damp(s.fear, 0, 3, dt);
      if (play && s.stub && !s.left && count() >= 5 && Math.hypot(P.x - GX, P.z - PZ1) > 3.2 && (s.stay = (s.stay || 0) + dt) > 5) { s.left = true; s.pen = false; s.x = clamp(s.x, GX - .6, GX + .6); s.z = PZ1 + .8; s.vz = 5; s.vx = 0; s.fear = .8; s.hv = 4; s.hop = .01; s.stay = 0; G.ui.toast('jenkins restarted itself and left'); G.audio.play('baa', { p: .7 }); hud(); }
    } else {
      let cx = 0, cz = 0, vx = 0, vz = 0, n = 0; for (const o of flock) if (o !== s && !o.pen) { const ox = o.x - s.x, oz = o.z - s.z, q = Math.hypot(ox, oz) || .01; if (q < 6.5) { cx += ox; cz += oz; vx += o.vx; vz += o.vz; n++; if (q < 1.7) { ax -= ox / q * (1.7 - q) * 5; az -= oz / q * (1.7 - q) * 5; } if (o.fear > .6) s.fear = Math.max(s.fear, o.fear * .75); } }
      if (n) { ax += cx / n * .55 + vx / n * .35; az += cz / n * .55 + vz / n * .35; } ax += s.wx * .9; az += s.wz * .9;
      if (d < R) { let nx = dx / d, nz = dz / d; const k = (1 - d / R); if (s.stub && Math.sin(G.time * .55) > .55) { const t = nx; nx = nz * .9 + nx * .3; nz = -t * .9 + nz * .3; } ax += nx * (6 + 22 * k); az += nz * (6 + 22 * k); s.fear = Math.max(s.fear, run ? 1 : .35 + k * .3); }
      top = s.fear > .75 ? 7.4 : s.fear > .1 ? 4.6 : 1.3; if (s.fear > .75) { const w = Math.sin(G.time * 5 + s.ph * 7) * 7; ax += -s.vz / (Math.hypot(s.vx, s.vz) || 1) * w; az += s.vx / (Math.hypot(s.vx, s.vz) || 1) * w; }
      const gx = GX - s.x, gz = PZ1 + .4 - s.z, gd = Math.hypot(gx, gz); if (gd < 5.5 && s.z > PZ1 && s.fear > .05) { ax += gx / gd * 8; az += (gz - 1) / gd * 8; }          // the gate pulls a little, to be kind
      if (s.z < PZ1 + 1.7 && s.x < 76 && Math.abs(s.x - GX) > GHW - .45) { az += (PZ1 + 1.7 - s.z) * 9; ax += clamp((GX - s.x) * 2, -5, 5) * (s.fear > .05); }                       // and nobody gets stuck along the fence
      const ex = s.x - CX, ez = s.z - CZ, e = Math.hypot(ex, ez); if (e > 10.6) { const k = (e - 10.6) * 7; ax -= ex / e * k; az -= ez / e * k; if (e > 11) { const q = s.vx * ex / e + s.vz * ez / e; if (q > 0) { s.vx -= ex / e * q; s.vz -= ez / e * q; } } }
      s.fear = Math.max(0, s.fear - dt * .45);
      if (inPen(s.x, s.z, -.35)) { s.pen = true; s.stay = 0; s.hv = 3.5; s.hop = .01; G.audio.play('coin', { p: .9 + count() * .05 }); G.audio.play('baa', { v: .5, p: 1.2 }); fx.burst(s.x, Y + 1.2, s.z, { n: 12, v: 2, up: 4, size: .12 }); hud(); if (play) { if (count() === 10) finish(true); else if (count() === 9) G.ui.toast('one left'); } }
    }
    s.vx += ax * dt; s.vz += az * dt; const f = Math.exp(-1.9 * dt); s.vx *= f; s.vz *= f; const v = Math.hypot(s.vx, s.vz); if (v > top) { const k = Math.max(top / v, 1 - 6 * dt); s.vx *= k; s.vz *= k; } s.x += s.vx * dt; s.z += s.vz * dt;
    s.baa -= dt * (1 + s.fear * 3); if (s.baa < 0) { s.baa = 5 + Math.random() * 10; if (d < 22) { G.audio.play('baa', { v: clamp(1 - d / 24, .05, .7) * (dog.on ? 1 : .5), p: .8 + s.ph * .06 }); s.say = .4; } }
  }
  function solid(s) {
    const r = .5; if (!(s.pen && inPen(s.x, s.z))) { for (const [x, z, q] of posts) { const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz) || .01; if (d < q + r) { s.x = x + dx / d * (q + r); s.z = z + dz / d * (q + r); } } }
    for (const [x0, z0, x1, z1] of walls) { const lx = x1 - x0, lz = z1 - z0, t = clamp(((s.x - x0) * lx + (s.z - z0) * lz) / (lx * lx + lz * lz), 0, 1), dx = s.x - x0 - lx * t, dz = s.z - z0 - lz * t, d = Math.hypot(dx, dz) || .01; if (d < r) { const nx = dx / d, nz = dz / d; s.x += nx * (r - d); s.z += nz * (r - d); const v = s.vx * nx + s.vz * nz; if (v < 0) { s.vx -= nx * v; s.vz -= nz * v; } } }
    if (s.pen) { s.x = clamp(s.x, PX0 + r, PX1 - r); s.z = clamp(s.z, PZ0 + r, PZ1 - r * .5); }
  }
  function pose(s, dt) {
    const v = Math.hypot(s.vx, s.vz), gy = G.phys.height(s.x, s.z); if (gy > s.y + .2 && s.hop <= 0) { s.hv = 3.2; s.hop = .01; } s.y = damp(s.y, gy, 14, dt); if (v > .25) s.yaw += angDiff(s.yaw, Math.atan2(s.vx, s.vz)) * (1 - Math.exp(-8 * dt)); s.ph += dt * (3 + v * 3.2);
    if (s.hop > 0) { s.hv -= 16 * dt; s.hop += s.hv * dt; if (s.hop <= 0) { s.hop = 0; s.hv = 0; s.sq = .3; } } s.sq = damp(s.sq || 0, 0, 9, dt); const k = Math.min(1, v / 3), bob = Math.abs(Math.sin(s.ph)) * .13 * k;
    s.m.at(s.x - root.x, s.y + s.hop + bob, s.z - root.z, s.yaw); s.b.sy = 1 - s.sq; s.b.sx = 1 + s.sq * .4; s.b.rz = Math.sin(s.ph) * .07 * k; s.b.rx = s.hop > 0 ? -.12 : Math.cos(s.ph) * .05 * k; const sw = Math.sin(s.ph) * .75 * k; s.legs[0].rx = s.legs[3].rx = sw; s.legs[1].rx = s.legs[2].rx = -sw; s.say = Math.max(0, (s.say || 0) - dt);
    s.f.y = damp(s.f.y, v < .3 && s.eat && !s.say ? .02 : .36, 6, dt); s.f.rx = damp(s.f.rx, v < .3 && s.eat && !s.say ? .7 : s.say ? -.5 : 0, 8, dt); const e = s.fear > .5 ? .17 : (G.time + s.yaw) % 4 < .1 ? .02 : .11; for (const q of s.eyes) if (q.h !== e) q.set({ h: e });
  }
}
