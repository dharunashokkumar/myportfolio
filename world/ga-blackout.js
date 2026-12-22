/* ga-blackout.js: "power cut". the home server has no ups, so when the mains goes everything goes.
   22 guests have to come back, in an order they all agree with. the real one does it in 53 seconds
   on its own. the names are real kinds of guests, the wiring between them is simplified. */
import { defineGame, mood, blend, smooth, C } from './ga-kit.js';
import { clamp, damp, angDiff, rng } from './engine.js';
import { createPhysics } from './physics.js';
import { makePerson, animatePerson } from './people.js';

const TARGET = 53, GUESTS = [ // name, x, z, tier (0 network, 1 data, 2 the rest), what must be up first
  ['photos', -10.5, -6.3, 2, 'postgres redis'], ['files', -7, -6.3, 2, 'postgres'], ['documents', -3.5, -6.3, 2, 'postgres redis'], ['passwords', 0, -6.3, 2, 'proxy'], ['git', 3.5, -6.3, 2, 'postgres'], ['rss', 7, -6.3, 2, 'timescale'], ['automations', 10.5, -6.3, 2, 'queue'],
  ['postgres', -8.4, -2.1, 1, 'proxy'], ['redis', -4.2, -2.1, 1, 'proxy'], ['dns', 0, -2.1, 0, ''], ['mongodb', 4.2, -2.1, 1, 'proxy'], ['timescale', 8.4, -2.1, 1, 'proxy'],
  ['queue', -6.3, 2.1, 1, 'redis'], ['proxy', -2.1, 2.1, 0, 'dns'], ['tunnel', 2.1, 2.1, 0, 'dns'], ['uptime', 6.3, 2.1, 2, 'tunnel'],
  ['editor', -9, 6.3, 2, 'tunnel'], ['prometheus', -5.4, 6.3, 2, 'proxy'], ['loki', -1.8, 6.3, 2, 'proxy'], ['grafana', 1.8, 6.3, 2, 'prometheus loki'], ['india api', 5.4, 6.3, 2, 'tunnel'], ["d's labs", 9, 6.3, 2, 'mongodb redis tunnel']];
const COL = [C.yellow, C.blue, C.green, C.purple, C.peach], DARK = '#59626b';

function room(G, s) {
  const g = new G.Group(), B = (...a) => g.box(...a), r = rng(3); B(27, .5, 20, '#8a8f90', 0, -.5, 0, { ink: 0 });
  for (let i = 0; i < 13; i++) for (let j = 0; j < 9; j++) { const x = (i - 6) * 2, z = (j - 4) * 2, vent = r() < .1; B(1.94, .2, 1.94, (i + j) % 2 ? '#cbc6ba' : '#c1bdb3', x, -.12, z, { ink: .35 }); if (vent) for (let k = 0; k < 5; k++) B(1.4, .02, .12, '#8b8982', x, -.01, z - .6 + k * .3, { ink: 0 }); }
  B(27, 3.6, .5, '#9aa7ae', 0, 1.6, -9.3, { solid: true }); B(27, .16, .7, C.cream, 0, 3.45, -9.3); for (const k of [-1, 1]) { B(.5, 2, 18.8, '#9aa7ae', k * 13.3, .8, 0, { solid: true }); B(.7, .16, 18.8, C.cream, k * 13.3, 1.85, 0); } B(27, .7, .5, '#9aa7ae', 0, .1, 9.3, { solid: true }); B(27, .14, .7, C.cream, 0, .5, 9.3);
  B(3, 1.8, .12, C.wood, -6, 2, -9.0); B(2.7, 1.5, .06, '#5a7286', -6, 2, -8.92, { ink: .5 }); B(.1, 1.5, .08, C.wood, -6, 2, -8.88, { ink: 0 }); B(2.7, .1, .08, C.wood, -6, 2, -8.88, { ink: 0 });                       // window
  B(1.7, 2.7, .14, C.wood, 11, 1.2, -9.0); B(.16, .16, .16, C.yellow, 10.4, 1.2, -8.88); B(1.4, 1.7, .3, '#77808a', 5, 1.9, -8.95); B(1.1, 1.4, .06, '#e9e2d3', 5, 1.9, -8.78, { ink: .6 }); for (let i = 0; i < 6; i++) B(.24, .3, .12, i % 3 ? '#77808a' : C.roof, 4.7 + i % 2 * .6, 2.35 - (i >> 1) * .42, -8.72); g.text('mains', { size: .24, px: 30, bg: '#f7e7a6', pad: .3, x: 5, y: 2.95, z: -8.76, e: .2 });
  B(3.4, .14, .6, '#a7adb1', 0, 3, -8.7); for (let i = 0; i < 4; i++) B(26, .1, .1, [C.blue, C.peach, C.green, C.purple][i], 0, 2.75 - i * .14, -8.98, { ink: 0 });
  // tidy cable runs in the floor, one along each row, so the machines look plugged in
  for (const z of [-7.15, -2.95, 1.25, 5.45]) for (let i = 0; i < 3; i++) B(z < 0 ? 22 : 19, .05, .08, [C.blueD, C.peachD, C.greenD][i], 0, .01, z + i * .13, { ink: 0 }); for (let i = 0; i < 3; i++) B(.08, .05, 16, [C.blueD, C.peachD, C.greenD][i], -12.2 + i * .13, .012, 0, { ink: 0 });
  for (const [x, z, w] of [[12, -7.9, 1], [12.1, 7.8, 1.1], [-12, 8, .9]]) { B(w, w * .8, w, C.card, x, w * .4, z, { solid: true, ry: .2 }); B(w * .16, .02, w * 1.01, '#e3c594', x, w * .8 + .01, z, { ry: .2, ink: 0 }); } g.cyl(.4, .6, C.roof, -12.1, .3, -8.2, { solid: true }); for (let i = 0; i < 6; i++) B(.14, 1.1, .4, '#94b87c', -12.1 + Math.sin(i * 2.4) * .3, 1, -8.2 + Math.cos(i * 2.4) * .3, { ink: 0, rz: Math.sin(i * 2.4) * .5, rx: Math.cos(i * 2.4) * .5 });
  B(60, .4, 60, '#3a434b', 0, -1.2, 0, { ink: 0 }); s.addStatic(g);
}

/* a guest: a small machine with a face. asleep, waiting, starting or up */
function makeGuest(G, s, [name, x, z, tier, need], i) {
  const g = new G.Group(x, 0, z), col = tier === 2 ? COL[2 + i % 3] : COL[tier], b = g.group(0, 0, 0); g.cull = 3;
  const body = b.box(1.8, 1.4, 1.1, col, 0, .82, 0), top = b.box(1.9, .12, 1.2, C.cream, 0, 1.54, 0), scr = b.box(1.5, .78, .06, '#4a5259', 0, .95, .56, { ink: .7 }); for (const k of [-.7, .7]) b.box(.24, .14, .8, '#5f6870', k, .06, 0); for (let k = 0; k < 6; k++) b.box(.14, .1, .04, '#5f6870', -.62 + k * .17, .36, .56, { ink: 0 });
  const led = b.box(.16, .12, .05, '#d98f83', .66, .36, .57, { ink: 0, e: 1 }), eL = b.box(.16, .05, .03, '#8d979d', -.32, .98, .6, { ink: 0, e: .5 }), eR = b.box(.16, .05, .03, '#8d979d', .32, .98, .6, { ink: 0, e: .5 }), mo = b.box(.26, .05, .03, '#8d979d', 0, .74, .6, { ink: 0, e: .5 });
  const lab = b.text(name, { size: name.length > 9 ? .3 : .36, px: 30, bg: '#f7e7a6', pad: .3, y: 1.615, z: .05, rx: -Math.PI / 2, e: .3 }); const beam = g.group(0, 0, 0), rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => beam.box(a ? .12 : 2.5, .06, a ? 1.8 : .12, '#ffe38a', a * 1.25, .03, c * .9, { ink: 0, e: 1 }));
  const arrow = g.group(0, 2.6, 0); arrow.rx = -.75; arrow.box(.2, .42, .2, '#ffe38a', 0, .32, 0, { e: 1, ink: .4 }); arrow.pyr(.6, .4, .6, '#ffe38a', 0, 0, 0, { rx: Math.PI, e: 1 }); const bar = g.group(0, 2.15, 0), bk = bar.box(1.7, .28, .1, C.ink, 0, 0, 0, { ink: 0 }), fill = bar.box(.01, .18, .12, '#a4e08c', 0, 0, .02, { ink: 0, e: 1 }); bar.rx = -.7;
  s.phys.add({ kind: 'box', x, z, hw: .95, hd: .6, y0: 0, y1: 1.6 }); s.add(g); const light = { x, y: 1.4, z: z + 1.1, r: 4.2, i: .75, c: '#dff0c0', night: false, on: false }; s.lights.push(light);
  const q = { name, x, z, tier, need: need ? need.split(' ') : [], g, b, i, st: 'up', p: 0, hop: 0, wob: 0, light, t: i };
  q.show = () => { const st = q.st, up = st === 'up', rd = st === 'ready' || st === 'boot'; body.set({ c: up || rd ? col : DARK, e: up ? .16 : rd ? .1 : 0 }); top.set({ c: up || rd ? C.cream : '#7d858b' }); scr.set({ c: up ? '#dff0d4' : rd ? '#6a6a55' : '#3f474d', e: up ? .75 : rd ? .3 : 0 }); led.set({ c: up ? '#a4e08c' : rd ? '#ffe38a' : '#d98f83' }); lab.set({ e: up ? .35 : rd ? .6 : .16 }); const c = up ? C.ink : rd ? '#ffe38a' : '#8d979d'; eL.set({ c, h: up ? .24 : rd ? .12 : .05, e: up ? 0 : .8 }); eR.set({ c, h: up ? .24 : rd ? .12 : .05, e: up ? 0 : .8 }); mo.set({ c, w: up ? .34 : .2, h: up ? .08 : .05, e: up ? 0 : .8 }); beam.visible = rd; arrow.visible = st === 'ready'; bar.visible = st === 'boot'; light.on = up; };
  q.tick = (dt, clock) => { q.t += dt; q.hop = Math.max(0, q.hop - dt * 2.4); q.wob = Math.max(0, q.wob - dt * 2.6); b.y = Math.sin((1 - q.hop) * Math.PI) * q.hop * 1.1; b.rz = Math.sin(q.wob * 34) * q.wob * .1; const u = q.st === 'boot' ? Math.sin(clock * 40) * .025 : q.st === 'up' ? Math.sin(q.t * 3) * .012 : 0; b.sy = 1 + u + q.hop * .1; if (arrow.visible) { arrow.y = 2.5 + Math.abs(Math.sin(clock * 4.5)) * .4; arrow.ry = Math.sin(clock * 3) * .3; const w = 1 + Math.sin(clock * 6) * .05; beam.sx = beam.sz = w; } if (q.st === 'boot') fill.set({ w: 1.6 * q.p + .01, x: -.8 + .8 * q.p }); if (q.st === 'up') { const bl = q.t % 4.1 < .13 ? .04 : .24; if (eL.h !== bl) { eL.set({ h: bl }); eR.set({ h: bl }); } } };
  q.rim = rim; return q;
}

function build(kit) {
  const { G } = kit, phys = createPhysics(() => 0), s = new G.Scene(phys); s.sky = false; s.env = {}; s.shadowR = 19; room(G, s);
  const lit = mood(10, { sun: '#fff0d4', sunp: .62, amb: '#d6dde0', ambp: .62, gnd: '#a89f8e', gndp: .5, fog: '#59646c', fogd: .002, night: 0, dir: [-.4, 1, .5] }), dark = mood(23, { sun: '#7f9cc0', sunp: .16, amb: '#6f86a6', ambp: .17, gnd: '#3f4a5a', gndp: .14, fog: '#1b232a', fogd: .002, night: 1, dir: [-.4, 1, .5] });
  const you = makePerson(); s.add(you); const torch = you.armR.group(0, -.62, .1); torch.box(.18, .18, .42, C.ink, 0, 0, .1); torch.box(.24, .24, .1, '#fff3c0', 0, 0, .34, { e: 1 });
  const tl = { x: 0, y: 1.7, z: 0, r: 7.5, i: 2.1, c: '#ffe2ae', night: false }, near = { x: 0, y: 2.2, z: 0, r: 4.2, i: .8, c: '#ffe8c4', night: false }; s.lights.push(tl, near);
  const all = GUESTS.map((d, i) => makeGuest(G, s, d, i)), by = {}; for (const q of all) by[q.name] = q;
  // cables that have come loose, and one large fan
  const snakes = [[-6.4, -4.2, 2.6, .55, 0], [6.2, -4.2, 2.8, .5, 2], [-3.4, 0, 2.2, .7, 1], [4.6, 0, 2.6, .62, 3], [-7.4, 4.2, 2.2, .6, 4], [3.6, 4.2, 3, .52, 5]].map(([x, z, a, v, w]) => { const g = new G.Group(x, 0, z); const p = []; for (let i = 0; i < 7; i++) p.push(g.box(.15, .15, .36, i % 2 ? '#e8b45c' : C.ink, 0, .09, (i - 3) * .3, { ink: 0, e: i % 2 ? .55 : 0 })); const hd = g.box(.26, .2, .24, C.greyD, 0, .11, 1.1); g.cull = 3; s.add(g); return { g, p, hd, x0: x, a, v, w, x, z, cd: 0 }; });
  const fan = new G.Group(-12.3, 0, 0); fan.box(1.1, .2, 1.1, '#5f6870', 0, .1, 0); fan.box(.2, 1, .2, C.greyD, 0, .6, 0); const head = fan.group(0, 1.35, 0); for (const [w, h, x, y] of [[1.9, .14, 0, .9], [1.9, .14, 0, -.9], [.14, 1.9, .9, 0], [.14, 1.9, -.9, 0]]) head.box(w, h, .44, '#77808a', x, y, 0); head.box(.4, .4, .5, C.yellow, 0, 0, 0); const bl = head.group(0, 0, .05); for (let i = 0; i < 4; i++) { const q = bl.group(0, 0, 0); q.rz = i * Math.PI / 2; q.box(.36, .74, .06, C.blue, 0, .48, 0, { rx: 0, ry: .5, ink: .6 }); } fan.text('load-bearing fan', { size: .24, px: 30, bg: '#f7e7a6', pad: .3, x: .3, y: .06, z: 1.1, rx: -Math.PI / 2, e: .3 }); s.add(fan); phys.add({ kind: 'cyl', x: -12.3, z: 0, r: .6, y0: 0, y1: 2 });
  const dots = new G.Group(), dp = Array.from({ length: 14 }, () => dots.box(.2, .2, .2, '#ffb48a', 0, 0, 0, { ink: 0, e: 1 })); dots.visible = false; s.add(dots);
  const way = new G.Group(), wp = way.group(0, 0, 1.25); wp.box(.2, .06, .5, '#ffe38a', 0, 0, -.1, { e: 1, ink: 0 }); for (const k of [-1, 1]) wp.box(.2, .06, .5, '#ffe38a', k * .15, 0, .12, { e: 1, ink: 0, ry: -k * .8 }); way.visible = false; s.add(way);      // points at the nearest one that is ready
  const P = { x: 0, y: 0, z: 4.2, vx: 0, vy: 0, vz: 0, r: .36, h: 1.9, grounded: true, yaw: Math.PI }, S = {}, focus = [0, 0, 0]; let clock = 0, glow = 1, flick = 0, cam0 = null;

  const count = () => all.reduce((n, q) => n + (q.st === 'up'), 0), missing = (q) => q.need.map((n) => by[n]).filter((d) => d.st !== 'up');
  function wake() { for (const q of all) { if (q.st === 'off' && !missing(q).length) { q.st = 'ready'; q.show(); q.hop = .5; } else if (q.st === 'ready' && missing(q).length) { q.st = 'off'; q.show(); } } }
  function reset() {
    Object.assign(P, { x: 0, y: 0, z: 4.2, vx: 0, vy: 0, vz: 0, grounded: true, yaw: Math.PI }); Object.assign(S, { phase: 'calm', t: 0, time: 0, up: 22, combo: 0, comboT: 0, trip: 0, flicks: 0, hit: null, last: null, tries: 0, trips: 0, boot: null, line: 0, warn: 0, flickAt: 0 });
    for (const q of all) { q.st = 'up'; q.p = 0; q.wob = q.hop = 0; q.show(); } glow = 1; flick = 0; you.pose = null; dots.visible = false; scene(0);
  }
  function cut() { S.phase = 'dark'; for (const q of all) { q.st = 'off'; q.show(); q.wob = .6; } wake(); kit.sound('zap', 1); kit.sound('lose', .5, .7); kit.shake(.35); G.ui.big('power cut', { ms: 850 }); G.ui.toast("start with dns. it's always dns", { ms: 3200 }); }
  function flicker(n) {                                                           // the mains hiccups and a few leaves of the tree go down again
    S.flicks++; const pick = []; for (let k = 0; k < n; k++) { const l = all.filter((q) => q.st === 'up' && !all.some((d) => d.st === 'up' && d.need.includes(q.name))); if (!l.length) break; const q = l[Math.random() * l.length | 0]; q.st = 'off'; q.show(); q.wob = 1; pick.push(q); kit.fx.burst({ x: q.x, y: 1.2, z: q.z, n: 10, c: ['#ffe38a', '#fff3c0'], v: 4, size: .12, e: 1 }); } wake(); flick = 1; kit.sound('zap', .9, 1.2); kit.shake(.3); G.ui.toast(pick.length + ' just went down again', { ms: 2400 });
  }
  function target() { let b = null, bd = 1e9; for (const q of all) { if (q.st === 'up') continue; const dx = Math.max(0, Math.abs(P.x - q.x) - .9), dz = Math.max(0, Math.abs(P.z - q.z) - .55), d = Math.hypot(dx, dz) + (q.st === 'off' ? .35 : 0); if (d < 1.25 && d < bd) { b = q; bd = d; } } return b; }
  function begin(q) { S.boot = q; q.st = 'boot'; q.p = 0; q.show(); kit.sound('beep', .4, 1 + S.combo * .05); }
  function refuse(q) { const m = missing(q)[0]; q.wob = 1; S.tries++; S.combo = 0; kit.sound('honk', .5, .8); kit.pop(q.x, 2.3, q.z, 'needs ' + m.name, 19, 1.2); if (missing(m).length === 0) m.hop = 1; S.line = 1.4; S.la = m; S.lb = q; }
  function done(q) {
    q.st = 'up'; q.p = 0; q.hop = 1; q.show(); S.boot = null; S.combo = S.comboT > 0 ? S.combo + 1 : 0; S.comboT = 2.4; wake(); const n = count(); S.up = n; kit.sound('power', .55, 1 + Math.min(S.combo, 12) * .06); kit.fx.burst({ x: q.x, y: 1.6, z: q.z, n: 14, c: ['#a4e08c', '#dff0d4', C.yellow], v: 4, up: 3, size: .15, e: .8, floor: 0 }); kit.shake(.05); if (S.combo > 1) kit.pop(q.x, 2.4, q.z, 'quick x' + S.combo, 17 + Math.min(8, S.combo)); if (S.warn && n >= 22) S.warn = 0;
    if (n === 13 && S.flicks === 0) S.flickAt = .7; else if (n === 20 && S.flicks === 1) S.flickAt = .7; else if (n === 22) win();
  }
  function win() {
    S.phase = 'won'; you.pose = 'cheer'; const t = Math.round(S.time * 10) / 10, fast = t <= TARGET; kit.sound('fanfare', .8); G.ui.big(t.toFixed(1) + ' s', { ms: 1800 }); for (const q of all) q.hop = 1;
    kit.over({ title: fast ? 'faster than the real one' : 'all 22 are back', score: t, won: true, wait: 2.6, lines: [fast ? `the real server takes ${TARGET} seconds. it does have to do it without you.` : `the real server does it in ${TARGET} seconds, with nobody in the room.`, 'before the fix in october 2026 a cold boot took up to 13 minutes.', S.tries ? `${S.tries} started too early, ${S.trips} cables tripped over.` : `nothing started out of order. ${S.trips} cables tripped over.`] });
  }
  function scene(dt) {
    const tgt = S.phase === 'calm' || S.phase === 'won' ? 1 : count() / 22 * .5; glow = damp(glow, tgt, S.phase === 'dark' && glow > tgt + .3 ? 14 : 2.5, dt); flick = Math.max(0, flick - dt * 1.3); let k = glow; if (flick > 0) k = Math.sin(flick * 60) > 0 ? .9 : .02; blend(s.env, dark, lit, clamp(k, 0, 1)); const td = 1 - smooth(.55, 1, glow); tl.i = 2.1 * td + .001; near.i = .8 * td + .001;
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw); tl.x = P.x + sy * 2.3; tl.z = P.z + cy * 2.3; near.x = P.x; near.z = P.z; for (const q of all) { q.tick(dt, clock); q.light.i = .75 * (1 - smooth(.6, 1, glow)); }
    const on = S.phase !== 'calm'; head.ry = Math.PI / 2 + Math.sin(clock * .55) * .75; bl.rz += dt * (on ? 16 : 3);
    for (const c of snakes) { c.x = c.x0 + Math.sin(clock * c.v + c.w) * c.a; c.g.x = c.x; const live = on; c.p.forEach((q, i) => q.set({ x: Math.sin(clock * 6 + i * .9 + c.w) * .15, y: .09 + (live ? Math.max(0, Math.sin(clock * 9 + i)) * .05 : 0) })); c.hd.set({ x: Math.sin(clock * 6 + 6.3 + c.w) * .15 }); if (live && Math.random() < dt * 2.2) kit.fx.burst({ x: c.x, y: .25, z: c.z + 1.15, n: 4, c: ['#ffe38a', '#fff3c0'], v: 2.5, up: 2, size: .08, life: .35, e: 1 }); }
    if (S.line > 0) { S.line -= dt; dots.visible = true; const a = S.la, b = S.lb; dp.forEach((q, i) => { const t = ((i / dp.length + clock * .7) % 1); q.set({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: 1.9 + Math.sin(t * Math.PI) * 1.4, visible: true }); }); } else dots.visible = false;
    { let b = null, bd = 1e9; if (S.phase === 'dark' && !S.boot) for (const q of all) if (q.st === 'ready') { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; b = q; } } way.visible = !!b && bd > 2.6; if (way.visible) { way.at(P.x, .05, P.z); way.ry += angDiff(way.ry, Math.atan2(b.x - P.x, b.z - P.z)) * Math.min(1, dt * 12); wp.z = 1.25 + Math.sin(clock * 8) * .12; } }
    you.at(P.x, P.y, P.z, P.yaw); if (S.trip > 0) { you.rz = Math.sin(S.trip * 26) * .25; } else you.rz = damp(you.rz, 0, 14, dt); animatePerson(you, dt, Math.hypot(P.vx, P.vz), P.grounded, P.vy); if (!you.pose) { you.armR.rx = -1.35; you.armR.rz = 0; } focus[0] = P.x; focus[2] = P.z;
  }
  function move(dt) {
    const a = G.input.axis(); S.trip -= dt; const slow = S.trip > 0 ? .3 : 1, top = 7.6 * slow; P.vx = damp(P.vx, a.x * top, 13, dt); P.vz = damp(P.vz, -a.y * top, 13, dt); const m = Math.hypot(a.x, a.y); if (m > .05) P.yaw += angDiff(P.yaw, Math.atan2(a.x, -a.y)) * (1 - Math.exp(-16 * dt));
    if (G.input.eat('jump') && P.grounded && S.trip <= 0) { P.vy = 7.6; P.grounded = false; kit.sound('jump', .5, 1.1); } P.vy -= 25 * dt; let wx = 0, wz = 0;
    if (S.phase === 'dark') { const dx = P.x - fan.x, dz = P.z, d = Math.hypot(dx, dz), an = Math.abs(angDiff(Math.atan2(dx, dz), head.ry)); if (an < .3 && d < 15) { const f = (1 - d / 15) * 9 * (1 - an / .3 * .5); wx = Math.sin(head.ry) * f; wz = Math.cos(head.ry) * f; if (!S.blown) { S.blown = true; kit.pop(P.x, 2.7, P.z, 'whoosh', 18); kit.sound('whoosh', .5, .7); } } else if (an > .5) S.blown = false; if (Math.random() < dt * 34) { const e = head.ry + (Math.random() - .5) * .5, v = 11; kit.fx.burst({ x: fan.x + Math.sin(e) * 1.2, y: .6 + Math.random() * 1.6, z: Math.cos(e) * 1.2, n: 1, c: '#dfe8ec', v: .3, vx: Math.sin(e) * v, vz: Math.cos(e) * v, g: 0, life: 1.1, size: .1, e: .4 }); } }
    P.vx += wx; P.vz += wz; const air = !P.grounded; phys.move(P, dt, { step: .3 }); P.vx -= wx; P.vz -= wz; P.x = clamp(P.x, -12.6, 12.6); P.z = clamp(P.z, -8.6, 8.6); if (air && P.grounded) { you.squash = .5; kit.sound('land', .4); } S.st = (S.st || 0) + Math.hypot(P.vx, P.vz) * dt; if (P.grounded && S.st > 2.3) { S.st = 0; kit.sound('step', .35); }
    if (S.phase === 'dark') for (const c of snakes) { c.cd -= dt; if (c.cd <= 0 && P.y < .22 && Math.abs(P.x - c.x) < .42 && Math.abs(P.z - c.z) < 1.35) { c.cd = 1.4; S.trip = .5; S.trips++; S.combo = 0; kit.sound('zap', .6, 1.4); kit.shake(.22); kit.pop(P.x, 2.6, P.z, 'tripped', 19); kit.fx.burst({ x: P.x, y: .4, z: P.z, n: 12, c: ['#ffe38a', '#fff3c0'], v: 4, up: 2, size: .1, e: 1 }); } }
  }
  function use(dt) {
    S.comboT -= dt; const t = target(), pressed = kit.tap2(), held = G.input.down('use'); if (S.boot) { const q = S.boot; if (t !== q && Math.hypot(P.x - q.x, P.z - q.z) > 2.6) { q.st = 'ready'; q.p = 0; q.show(); S.boot = null; } else { q.p += dt / Math.max(.3, .62 - S.combo * .045); if (q.p >= 1) done(q); return; } }
    if (!t) return; if (t.st === 'ready' && (pressed || held)) begin(t); else if (t.st === 'off' && pressed) refuse(t);
  }
  kit.tap2 = () => { const a = G.input.eat('use'), c = S.tap; S.tap = false; return a || c; };
  return {
    scene: s, focus, reset, debug: { S, P, all, missing },
    enter() { S.tap = false; kit.listen('pointerdown', () => { S.tap = true; }); },
    go() { S.t = 0; kit.stat('t', 'time', '0.0 s'); kit.stat('u', 'guests up', '22 / 22'); kit.stat('r', 'the real one', TARGET + ' s'); },
    idle(dt) { clock += dt; scene(dt); },
    update(dt) {
      clock += dt; kit.clearTap(); if (S.phase === 'calm') { S.t += dt; S.tap = false; if (S.t > 1.2) cut(); } move(dt);
      if (S.phase === 'dark') { S.time += dt; use(dt); if (S.flickAt > 0 && (S.flickAt -= dt) <= 0) { S.flickAt = 0; flicker(S.flicks ? 2 : 4); } if (S.phase === 'dark') kit.stat('t', 'time', S.time.toFixed(1) + ' s'); } kit.stat('u', 'guests up', count() + ' / 22'); scene(dt);
      if (S.phase === 'won' && Math.random() < dt * 9) kit.fx.burst({ x: P.x + (Math.random() - .5) * 14, y: 6, z: P.z + (Math.random() - .5) * 8, n: 7, c: [C.blue, C.peach, C.yellow, C.green, C.purple], v: 2, g: 5, life: 1.6, size: .2, floor: 0 });
    },
    camera(cam, dt) {
      const asp = G.E.canvas.width / G.E.canvas.height, w = clamp((asp - .6) / 1, 0, 1), fx = P.x * (.92 - w * .62), fz = P.z * (.75 - w * .45); if (!cam0) cam0 = [fx, fz]; cam0[0] = damp(cam0[0], fx, 6, dt); cam0[1] = damp(cam0[1], fz, 6, dt); cam.fov = 42; cam.roll = 0; cam.near = 1; const k = asp > 1.5 ? 1 : 1.12, z = S.phase === 'won' ? .86 : 1;
      cam.pos[0] = cam0[0]; cam.pos[1] = 20.2 * k * z; cam.pos[2] = cam0[1] + 11.8 * k * z; cam.target[0] = cam0[0]; cam.target[1] = 0; cam.target[2] = cam0[1] - 1.1 * w;
    }
  };
}

export default function install(G, at) {
  defineGame(G, { id: 'blackout', title: 'power cut', blurb: 'the mains went, and there is no ups. twenty-two guests need starting again, and they are particular about the order.', ...at, lower: true, fmt: (v) => v.toFixed(1) + ' s', 
    how: (t) => [t ? 'move with the stick. tap to start the machine next to you' : 'move with wasd or the arrows. e starts the machine next to you', 'only glowing ones will start: dns, then the proxy, then databases, then the rest', (t ? 'hop' : 'space hops') + ' over loose cables. the real server takes 53 seconds'], build });
}
