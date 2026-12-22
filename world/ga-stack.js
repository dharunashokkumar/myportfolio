/* ga-stack.js: "rack and stack". drop servers on a tower; what hangs over is cut off. it starts on
   the floor of a small room and has been known to leave the atmosphere. */
import { defineGame, mood, blend, smooth, ease, C, PASTEL } from './ga-kit.js';
import { clamp, damp, lerp, hex, rng } from './engine.js';
import { makePerson, animatePerson } from './people.js';

const W0 = 3.2, D0 = 2.8, U = .5, SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];       // perfect drops climb a major scale
const NAMES = ['dns', 'proxy', 'git', 'photos', 'files', 'rss', 'backups', 'grafana', 'loki', 'postgres', 'redis', 'cron'];
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), PH = PASTEL.map(hex), CR = hex('#f3eee3');
const tint = (n) => { const k = n / 6, i = Math.floor(k), t = smooth(.35, .65, k - i); return mix(mix(PH[i % 5], PH[(i + 1) % 5], t), CR, n % 2 ? .16 : 0); };

/* one server, w wide, d deep, h tall, standing on its origin. faces +z and +x are dressed */
function server(G, w, d, h, n, plain) {
  const g = new G.Group(), c = tint(n), dark = mix(c, hex('#4a4643'), .62), r = rng(n * 77 + 5); g.box(w, h - .03, d, c, 0, h / 2, 0);
  if (plain) { if (w > .3) g.box(w * .7, h * .4, .02, dark, 0, h / 2, d / 2 + .012, { ink: 0 }); return g; }
  const face = (len, ry, x, z, front) => {
    const f = g.group(x, h / 2, z, ry), L = len / 2; if (len < .28) return;
    f.box(len - .1, h - .13, .05, mix(c, CR, .72), 0, 0, .02, { ink: .8 });
    if (len < .7) { f.box(.07, .07, .03, '#9fcf8a', 0, 0, .055, { ink: 0, e: .8 }); return; }
    for (const s of [-1, 1]) { f.box(.06, h - .2, .1, C.greyD, s * (L - .14), 0, .09, { ink: .6 }); }                              // the handles you pull it out by
    let x0 = -L + .28; const x1 = L - .28; if (x1 - x0 < .3) return;
    f.box(.07, .07, .03, '#8fca78', x0 + .02, h * .16, .055, { ink: 0, e: .9 }); f.box(.07, .07, .03, r() < .3 ? '#e8a25e' : '#8fca78', x0 + .02, -h * .16, .055, { ink: 0, e: .9 }); x0 += .16;
    if (front && x1 - x0 > 1.5) { const s = f.text(NAMES[n % NAMES.length], { size: .21, px: 30, bg: '#f7e7a6', pad: .3, x: 0, y: 0, z: .062 }); s.x = x1 - s.w / 2; s.dirty = true; x0 += 0; const e = x1 - s.w - .1; fill(f, x0, e, h); } else fill(f, x0, x1, h);
  };
  const fill = (f, a, b, hh) => {
    const kind = (n + (f.ry ? 1 : 0)) % 3, W = b - a; if (W < .15) return;
    if (kind === 0) { const m = Math.max(1, Math.floor(W / .16)); for (let i = 0; i < m; i++) f.box(.07, hh - .26, .02, dark, a + (i + .5) * W / m, 0, .05, { ink: 0 }); }              // vents
    else if (kind === 1) { const m = Math.max(1, Math.floor(W / .42)), rows = hh > .7 ? 2 : 1, H = (hh - .24) / rows; for (let i = 0; i < m; i++) for (let j = 0; j < rows; j++) { const X = a + (i + .5) * W / m, Y = (j - (rows - 1) / 2) * H; f.box(W / m - .05, H - .05, .04, '#ddd6c8', X, Y, .055, { ink: .6 }); f.box(.05, .05, .02, r() < .7 ? '#8fca78' : C.blueD, X + W / m / 2 - .08, Y, .085, { ink: 0, e: .8 }); f.box(W / m - .22, .03, .02, dark, X - .05, Y, .08, { ink: 0 }); } }   // drives
    else { const rows = Math.max(2, Math.round((hh - .2) / .11)); for (let j = 0; j < rows; j++) f.box(W, .045, .02, dark, (a + b) / 2, (j - (rows - 1) / 2) * .105, .05, { ink: 0 }); }     // slats
  };
  face(w, 0, 0, d / 2, true); face(d, Math.PI / 2, w / 2, 0, false); return g;
}

function room(G, s) {
  const g = new G.Group(), B = (...a) => g.box(...a);
  // the planet is a box. of course it is
  B(150, 34, 150, '#d6c9ae', 0, -17.6, 0, { ink: 0 }); B(150.4, 1.2, 150.4, '#a9cb90', 0, -.72, 0, { ink: 0 }); B(150.2, 7, 150.2, '#c4ad86', 0, -5, 0, { ink: 0 });
  B(7, .1, 150.6, '#cfc9bd', -17, -.07, 0, { ink: 0 }); B(150.6, .1, 7, '#cfc9bd', 0, -.068, -20, { ink: 0 }); for (let i = -70; i < 72; i += 5) { B(.3, .04, 2, C.cream, -17, 0, i, { ink: 0 }); B(2, .04, .3, C.cream, i, 0, -20, { ink: 0 }); }
  B(30, .5, 30, '#9cc6d6', 45, -.3, -48, { ink: 0 }); B(24, .06, 9, '#cfe3a8', 6, -.1, 16, { ink: 0 });
  const r = rng(21), house = (x, z, w, h, d, ry) => { const q = g.group(x, 0, z, ry), c = ['#f0dcc0', '#dfe6e6', '#ecd8d2', '#e6e2c8', '#d9dfe9'][r() * 5 | 0], t = [C.roof, '#8fa3b0', '#a9977c'][r() * 3 | 0]; q.box(w, h, d, c, 0, h / 2, 0); q.prism(w + .8, h * .5, d + .8, t, 0, h * 1.25, 0, { ink: .5 }); q.box(.9, 1.7, .1, C.wood, -w * .2, .85, d / 2 + .04); for (let y = 1.6; y < h - .6; y += 2) for (const k of [-.33, .1, .36]) if (y > 2 || k > 0) q.box(.9, .9, .08, '#a9cfe0', w * k, y, d / 2 + .04, { glow: .9 }); if (r() < .5) q.box(.6, 1.6, .6, '#b9a08c', w * .3, h * 1.4, 0); };
  for (let i = 0; i < 46; i++) { const a = i * 2.399, R = 15 + i * 1.18, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x + 17) < 7 || Math.abs(z + 20) < 7 || (x > 28 && z < -30) || (x > 0 && z > 0 && R < 34)) continue; house(Math.round(x), Math.round(z), 5 + r() * 3, 3 + (r() * 3 | 0) * 1.6, 5 + r() * 2, (r() * 4 | 0) * Math.PI / 2); }
  for (let i = 0; i < 110; i++) { const x = (r() - .5) * 140, z = (r() - .5) * 140; if (Math.hypot(x, z) < 11 || Math.abs(x + 17) < 5 || Math.abs(z + 20) < 5 || (x > 2 && z > 2 && x + z < 34)) continue; const h = 1.4 + r() * 1.6, c = r() < .5 ? '#9dbf83' : '#afd095'; g.box(.4, h, .4, '#a5825f', x, h / 2, z, { ink: .4 }); g.box(2.2, 1.8, 2.2, c, x, h + .7, z, { ink: 0, ry: r() }); g.box(1.3, 1.2, 1.3, c, x + .2, h + 1.9, z, { ink: 0, ry: r() }); }
  // the room: a floor, two walls, and everything that ends up in a server room
  B(13, .4, 13, '#b59a78', .3, -.2, .3); for (let i = 0; i < 12; i++) B(1.02, .03, 12.6, i % 2 ? '#dcc19a' : '#d3b68d', -5.35 + i * 1.04, .015, .4, { ink: .35 });
  B(.35, 6.4, 13, '#f0e4cf', -6, 3.2, .3); B(12.7, 6.4, .35, '#ead9c4', .35, 3.2, -6); B(.1, .4, 12.4, C.cream, -5.78, .2, .3); B(12.2, .4, .1, C.cream, .4, .2, -5.78);
  for (let i = 0; i < 11; i++) { B(1.18, .22, 2.4, i % 2 ? C.roof : '#bf8574', -5.6 + i * 1.18, 6.9, -6.7, { rx: -.5 }); B(2.4, .22, 1.18, i % 2 ? C.roof : '#bf8574', -6.7, 6.9, -5.6 + i * 1.18, { rz: .5 }); }
  for (const x of [-4.4, -1.6, 1.2, 4, 6.2]) { B(.22, .26, 1.5 + (x * 7 % 1), C.wood, x, 6.35, -5.2); if (x > -4) B(1.4 + (x * 3 % 1), .26, .22, C.wood, -5.2, 6.35, x); }
  // window, shelf, posters
  B(2.8, 2.2, .12, C.wood, 2.9, 3.5, -5.8); B(2.5, 1.9, .06, '#cfe6ef', 2.9, 3.5, -5.72, { ink: .5 }); B(.1, 1.9, .06, C.wood, 2.9, 3.5, -5.67, { ink: 0 }); B(2.5, .1, .06, C.wood, 2.9, 3.5, -5.67, { ink: 0 }); B(3.1, .14, .5, C.cream, 2.9, 2.34, -5.6);
  B(3.4, .12, .8, C.wood, -3, 3.6, -5.45); for (let i = 0; i < 9; i++) B(.24, .5 + r() * .35, .5, PASTEL[i % 5], -4.4 + i * .27, 3.95, -5.45); B(.7, .22, .5, '#5f6a73', -1.75, 3.78, -5.45); B(.04, .5, .04, '#5f6a73', -2, 4.05, -5.5); B(.04, .5, .04, '#5f6a73', -1.5, 4.05, -5.5);
  const p1 = g.group(-5.8, 3.4, -1.6, Math.PI / 2); p1.box(2.1, 1.5, .06, C.wood); p1.text('days since\nlast outage\n0', { size: .3, px: 34, bg: C.cream, pad: .4, z: .05 });
  // desk with a monitor, a chair, a plant, cable, boxes
  const k = g.group(-4.6, 0, 2.7, Math.PI / 2); k.box(3, .14, 1.4, C.wood, 0, 1.4, 0); for (const x of [-1.35, 1.35]) k.box(.14, 1.4, 1.2, '#a8825a', x, .7, 0); k.box(1.4, .95, .12, '#5f6a73', -.3, 2.15, -.3); k.box(1.22, .76, .03, '#cfe0d2', -.3, 2.17, -.23, { e: .5, ink: .4 }); for (let i = 0; i < 4; i++) k.box(.5 + (i * .37 % .4), .06, .02, i % 2 ? C.greenD : C.greyD, -.45, 2.4 - i * .14, -.2, { ink: 0, e: .4 }); k.box(.3, .4, .2, '#5f6a73', -.3, 1.6, -.35); k.box(1.1, .06, .36, C.cream, -.3, 1.5, .25); k.cyl(.12, .26, C.peach, .9, 1.6, .2); k.box(.8, .12, .8, C.blueD, -.2, .85, 1.5); k.box(.8, .9, .12, C.blueD, -.2, 1.35, 1.95); k.box(.14, .8, .14, C.greyD, -.2, .42, 1.5);
  g.cyl(.42, .7, C.roof, 5.4, .35, -5); for (let i = 0; i < 7; i++) B(.16, 1.3, .5, i % 2 ? '#94b87c' : '#a9ca8e', 5.4 + Math.sin(i * 2.4) * .4, 1.25, -5 + Math.cos(i * 2.4) * .35, { ink: 0, rz: Math.sin(i * 2.4) * .5, rx: Math.cos(i * 2.4) * .5 });
  B(1.3, 1, 1.1, C.card, -1, .5, -4.9, { ry: .15 }); B(1.31, .02, .2, '#e3c594', -1, 1.01, -4.9, { ry: .15, ink: 0 }); B(.9, .7, .8, C.card, -.85, 1.36, -4.85, { ry: -.25 }); B(1, .8, .9, '#c4935c', .5, .4, -5.1, { ry: -.1 });
  g.cyl(.5, .16, C.purpleD, 4.6, .1, 4.6); g.cyl(.42, .16, C.purple, 4.6, .26, 4.6); g.cyl(.34, .5, '#8a857c', -5, .27, -3.5); B(.09, .06, 3.4, C.purpleD, 4.6, .05, 2.6, { ink: 0 }); B(2.4, .06, .09, C.purpleD, 3.4, .05, .92, { ink: 0 });
  // the base the rack stands on
  B(W0 + .7, .26, D0 + .7, '#6b7680', 0, .26, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) g.cyl(.17, .16, '#4e555c', x * 1.7, .08, z * 1.5); B(W0 + .74, .08, .1, C.yellow, 0, .26, D0 / 2 + .36, { ink: 0 }); B(.1, .08, D0 + .74, C.yellow, W0 / 2 + .36, .26, 0, { ink: 0 });
  s.addStatic(g);
}

/* everything you pass on the way up */
function sky(G, s) {
  const M = [], r = rng(4), add = (x, y, z, ry = 0) => { const g = new G.Group(x, y, z, ry); g.cull = 6; s.add(g); return g; };
  const cloud = (x, y, z, k) => { const g = add(x, y, z), c = '#f6f2ea', q = { ink: 0, e: .3 }; g.box(4, 1.2, 2.4, c, 0, 0, 0, q); g.box(2.4, 1.3, 1.8, c, -.5, .8, .1, q); g.box(1.8, 1, 1.9, c, 1.7, .4, .2, q); g.box(1.6, .9, 1.7, c, -2.3, -.1, -.1, q); g.scale = k; const x0 = x, w = r() * 6, v = .1 + r() * .15; M.push((t) => { g.x = x0 + Math.sin(t * v + w) * 2.2; }); return g; };
  for (let i = 0; i < 19; i++) { const a = 2.2 + r() * 3.6 + (i % 5 === 0 ? 2.4 : 0), R = 9 + r() * 14; cloud(Math.cos(a) * R, 11 + i * .75, Math.sin(a) * R, .7 + r() * .9); }
  for (let i = 0; i < 6; i++) { const g = add(0, 9.5 + i * 1.6, 0), a = g.group(0, 0, 0), b = g.group(0, 0, 0); g.box(.24, .22, .7, i % 2 ? C.cream : C.grey, 0, 0, 0, { ink: .5 }); g.box(.2, .2, .2, C.cream, 0, .1, .42, { ink: .4 }); g.box(.07, .06, .16, C.peach, 0, .08, .58, { ink: 0 }); a.box(.8, .05, .36, C.grey, .5, 0, 0, { ink: .3 }); b.box(.8, .05, .36, C.grey, -.5, 0, 0, { ink: .3 }); const w = i * 1.7, R = 6.5 + i * .7, v = .28 + i * .02, y = g.y; M.push((t) => { const q = t * v + w; g.at(Math.cos(q) * R, y + Math.sin(t + i) * .3, Math.sin(q) * R, -q); a.rz = Math.sin(t * 8 + i) * .5; b.rz = -a.rz; }); }
  { const g = add(-7, 17, -5); g.box(3, 2.6, 3, C.peach, 0, 3.6, 0); g.box(3.1, .5, 3.1, C.cream, 0, 3.6, 0, { ink: .5 }); g.box(2.2, .7, 2.2, C.peachD, 0, 5.2, 0); g.box(2, .7, 2, C.yellow, 0, 2, 0); for (const x of [-.5, .5]) for (const z of [-.5, .5]) g.box(.05, 1.6, .05, C.wood, x, 1, z, { ink: 0 }); g.box(1.3, .9, 1.3, C.wood, 0, 0, 0); const p = g.add(makePerson({ shirt: C.blue })); p.y = -.6; p.ry = .8; p.pose = 'wave'; M.push((t, dt) => { g.y = 17 + Math.sin(t * .5) * .6; g.ry = Math.sin(t * .2) * .3; animatePerson(p, dt, 0); }); }
  { const g = add(0, 23, -9); g.box(4.4, 1, 1, C.cream); g.box(.9, .7, .8, C.blue, 2.4, -.05, 0); g.box(1.3, .14, 5, C.blue, .3, .1, 0); g.box(.8, 1.2, .14, C.blue, -2, .9, 0); g.box(.8, .12, 2, C.blue, -2, .3, 0); const p = g.group(2.95, 0, 0); p.box(.06, 1.7, .16, C.ink, 0, 0, 0, { ink: 0 }); for (const z of [.51]) for (let i = 0; i < 4; i++) g.box(.34, .3, .04, '#a9cfe0', -1 + i * .7, .15, z, { ink: .4 }); g.box(1.4, .03, .03, C.ink, -3.1, .1, 0, { ink: 0 }); g.text('uptime is a journey', { size: .7, px: 34, bg: C.cream, pad: .4, x: -7.6, y: .1, z: .05 }); M.push((t) => { g.x = ((t * 3) % 44) - 18; p.rx = t * 20; g.y = 23 + Math.sin(t * .8) * .3; }); }
  const sat = (x, y, z, c, v) => { const g = add(x, y, z); g.box(1, 1.1, 1, c); g.box(.7, .5, .04, C.cream, 0, .1, .52, { ink: .5 }); for (const k of [-1, 1]) { g.box(.5, .08, .08, C.greyD, k * .75, 0, 0); g.box(2, .06, 1, C.blueD, k * 2, 0, 0); for (let i = 0; i < 3; i++) g.box(.04, .07, 1.01, C.cream, k * (1.5 + i * .5), 0, 0, { ink: 0 }); } g.cone(.4, .3, C.cream, 0, .85, 0, { rx: Math.PI }); g.box(.14, .14, .14, C.peach, 0, 1.05, 0, { ink: 0, e: 1 }); M.push((t) => { g.ry = t * v; g.rz = Math.sin(t * .3) * .25; g.y = y + Math.sin(t * .4 + x) * .4; }); return g; };
  sat(-6, 33, -3, C.yellow, .3); sat(3, 46, -8, C.green, -.22).text('the cloud', { size: .26, px: 30, bg: C.cream, pad: .3, y: -.75, z: .52 });
  { const g = add(-5.2, 40, -3.6); g.add(new G.Group()); const p = g.add(makePerson({ shirt: C.cream, legs: C.cream })); p.pose = 'wave'; p.box(.7, .8, .3, C.grey, 0, 1.2, -.34); p.y = -1; M.push((t, dt) => { animatePerson(p, dt, 0, false, 1); p.armR.rx = -2.9; p.armR.rz = Math.sin(t * 3) * .4; g.rz = Math.sin(t * .35) * .6; g.ry = .9 + Math.sin(t * .2) * .5; g.y = 40 + Math.sin(t * .5) * .5; }); }
  { const g = add(-20, 46, -26); g.cull = 14; g.box(9, 9, 9, '#e8e3d4', 0, 0, 0, { e: .35, ink: .5 }); for (const [x, y, w] of [[-2, 2, 2], [1.6, .4, 2.8], [-1.6, -2.4, 1.5], [2.6, 3, 1.2]]) { g.box(w, w, .1, '#cfc8b6', x, y, 4.5, { e: .3, ink: .4 }); g.box(.1, w, w, '#cfc8b6', 4.5, y, -x, { e: .3, ink: .4 }); } M.push((t) => { g.ry = .5 + Math.sin(t * .05) * .2; }); }
  { const g = add(0, 60, -12); g.box(1.1, 3, 1.1, C.cream); g.pyr(1.2, 1, 1.2, C.roof, 0, 2, 0); for (const k of [-1, 1]) g.box(.5, .9, .14, C.roof, k * .75, -1.2, 0); g.box(.5, .5, .05, C.blue, 0, .5, .56); const f = g.box(.6, 1, .6, C.yellow, 0, -2, 0, { e: 1, ink: 0 }); M.push((t) => { g.y = 28 + (t * 2.2 % 40); g.x = 7 - (t * 2.2 % 40) * .5; g.rz = .42; f.set({ h: .7 + Math.sin(t * 30) * .3 }); }); }
  const st = new G.Group(); s.add(st); for (let i = 0; i < 240; i++) { const a = r() * 6.283, y = r() * 130 - 20, R = 70 + r() * 30, k = .16 + r() * .3; st.box(k, k, k, '#fdf6df', Math.cos(a) * R, y, Math.sin(a) * R, { ink: 0, e: 1 }); }
  return { stars: st, update: (t, dt) => { for (const f of M) f(t, dt); } };
}

const LEGS = [[6.4, 'through the roof'], [11, 'you have reached the cloud. the wet one'], [18, "the planning permission said two floors"], [26, 'please switch your servers to flight mode'], [34, 'space. the ping from here is terrible'], [46, 'the cooling problem is solved, at least'], [60, 'nobody can hear your fans']];

function build(kit) {
  const { G } = kit, s = new G.Scene(); s.env = {}; s.shadowR = 24; s.lights.push({ x: -3, y: 4.6, z: 2.5, r: 9, i: .5, c: '#ffd9a0', night: false });
  const envs = [[3, mood(10, { fogd: .006 })], [12, mood(12, { fogd: .007, fog: '#d9ebf0' })], [23, mood(16.5, { fogd: .010, fog: '#f3dfc3' })], [30, mood(18.4, { fogd: .008, fog: '#c9a5a8' })], [38, mood(22, { fogd: .0016, fog: '#2b3642', top: '#1c2630', amb: '#a9b4cc', ambp: .75, sun: '#e4e2ee', sunp: .95, night: 1 })]];
  room(G, s); const air = sky(G, s), watch = makePerson(); s.add(watch.at(5.1, .03, 2.7, -2.05));
  const tower = new G.Group(); s.add(tower); const ring = new G.Group(), rp = [0, 1, 2, 3].map(() => ring.box(1, .07, 1, '#fff6cf', 0, 0, 0, { ink: 0, e: 1 })); s.add(ring); const guide = tower.box(1, .02, 1, '#fff3c0', 0, 0, 0, { ink: 0, e: .5 });
  const focus = [0, 1, 0], S = {}, fall = []; let blocks = [], cur = null, ringT = 1, camY = 1, camD = 1, punch = 0, clock = 0;

  function place(w, d, h, x, z, n) { const g = tower.add(server(G, w, d, h, n)); g.at(x, S.top, z); const b = { g, w, d, h, x, z, y: S.top, q: 1 }; blocks.push(b); S.top += h; return b; }
  function next() {
    const n = blocks.length, h = n % 5 === 4 ? U * 1.8 : U, ax = n % 2 ? 'x' : 'z', g = server(G, S.w, S.d, h, n); tower.add(g); const k = S.count, from = (k * 7) % 3 === 0 ? 1 : -1;
    S.speed = Math.min(8.8, 3.3 + k * .085); cur = { g, h, ax, n, dir: -from, p: from * 5.2, t: 0, drop: 0, u: h > U ? 2 : 1 }; draw();
  }
  function draw() { if (!cur) return; const g = cur.g; g.x = S.x + (cur.ax === 'x' ? cur.p : 0); g.z = S.z + (cur.ax === 'z' ? cur.p : 0); g.y = S.top + (cur.drop ? .5 * (1 - ease.in(Math.min(1, cur.drop / .1))) : .5 + Math.sin(cur.t * 5) * .03); g.sy = Math.min(1, .12 + cur.t * 7); }
  function toss(g, vx, vz, hard) { tower.remove(g); s.add(g); fall.push({ g, vx, vz, vy: hard ? 1 : .6, a: (Math.random() - .5) * 2, wx: vz * 1.1, wz: -vx * 1.1, t: 4 }); }
  function land() {
    const a = cur.ax, size = a === 'x' ? S.w : S.d, off = cur.p, abs = Math.abs(off), y = S.top, g = cur.g; const cx = S.x + (a === 'x' ? off : 0), cz = S.z + (a === 'z' ? off : 0);
    if (abs >= size - .02) { toss(g, a === 'x' ? Math.sign(off) * 1.6 : 0, a === 'z' ? Math.sign(off) * 1.6 : 0, true); cur = null; end(); return; }
    tower.remove(g); S.count++; S.u += cur.u; const perfect = abs < .13;
    if (perfect) {
      S.streak++; S.perf++; S.bestStreak = Math.max(S.bestStreak, S.streak); let grew = false; if (S.streak >= 3) { const w = S.w, d = S.d; S.w = Math.min(W0, S.w + .16); S.d = Math.min(D0, S.d + .14); grew = S.w > w || S.d > d; S.x = damp(S.x, 0, 1, grew ? .1 : 0); S.z = damp(S.z, 0, 1, grew ? .1 : 0); }
      kit.sound('perfect', .8, 2 ** (SCALE[Math.min(S.streak - 1, 14)] / 12)); kit.pop(S.x, y + 1.3, S.z, S.streak > 1 ? 'perfect x' + S.streak : 'perfect', Math.min(34, 21 + S.streak)); if (grew && S.streak % 3 === 0) kit.pop(S.x + 2, y + .3, S.z, 'wider', 17);
      ring.at(S.x, y + .04, S.z); ringT = 0; S.rw = S.w; S.rd = S.d; kit.fx.burst({ x: S.x, y: y + .2, z: S.z, n: 10 + Math.min(14, S.streak * 2), c: ['#fff3c0', C.yellow, tint(cur.n)], v: 3.4, up: 1.6, g: 5, life: .7, size: .13, box: [S.w, .1, S.d], e: .5 }); watch.pose = 'cheer'; S.cheer = 1; kit.shake(.05);
    } else {
      S.streak = 0; const keep = size - abs, sg = Math.sign(off), mid = off / 2, cut = abs, cutAt = sg * (size / 2 + abs / 2) * 1; const px = S.x, pz = S.z;
      if (a === 'x') { S.w = keep; S.x += mid; } else { S.d = keep; S.z += mid; }
      if (cut > .04) { const p = server(G, a === 'x' ? cut : S.w, a === 'z' ? cut : S.d, cur.h, cur.n, cut < .5); p.at(a === 'x' ? px + cutAt : S.x, y, a === 'z' ? pz + cutAt : S.z); s.add(p); tower.add(p); toss(p, a === 'x' ? sg * 1.9 : 0, a === 'z' ? sg * 1.9 : 0); const ex = a === 'x' ? S.x + sg * S.w / 2 : S.x, ez = a === 'z' ? S.z + sg * S.d / 2 : S.z; kit.fx.burst({ x: ex, y: y + cur.h / 2, z: ez, n: 12, c: ['#f0e6d2', tint(cur.n), C.greyD], v: 2.6, up: 1, life: .6, size: .1, box: a === 'x' ? [.1, cur.h, S.d] : [S.w, cur.h, .1] }); }
      kit.sound('slide', .35, 1.3); kit.shake(.14); if (Math.min(S.w, S.d) < .7) kit.pop(S.x, y + 1.2, S.z, 'steady', 18);
    }
    kit.sound('place', .8, 1 - Math.min(.3, cur.h * .2)); kit.fx.puff(S.x, y + .05, S.z, 6); place(S.w, S.d, cur.h, S.x, S.z, cur.n); punch = 1; for (let i = 0; i < Math.min(7, blocks.length); i++) blocks[blocks.length - 1 - i].q = -i * .035;
    kit.stat('u', 'rack', S.u + 'u'); kit.stat('m', 'height', (S.top - .4).toFixed(1) + ' m'); if (S.leg < LEGS.length && S.top > LEGS[S.leg][0]) { G.ui.toast(LEGS[S.leg][1], { ms: 2600 }); if (S.leg === 0) { kit.fx.burst({ x: 0, y: 6.4, z: 0, n: 26, c: [C.wood, C.roof, '#e3c594'], v: 5, up: 3, life: 1.1, size: .24, box: [7, .4, 7] }); kit.sound('hit', .6); kit.shake(.2); } S.leg++; }
    next();
  }
  function end() {
    kit.sound('fall', .8); kit.shake(.25); S.done = true; watch.pose = null; const h = (S.top - .4).toFixed(1);
    kit.over({ title: S.u < 8 ? 'unplanned downtime' : S.top < 11 ? 'that one was load-bearing' : S.top < 34 ? 'gravity has filed a ticket' : 'lost in orbit', score: S.u, won: S.u >= 30, wait: 2.6, lines: [`${S.count} servers, ${h} metres, ${S.perf} perfect drops.`, S.bestStreak > 2 ? `longest perfect streak: ${S.bestStreak}.` : 'three perfect drops in a row make the next server wider.'] });
  }
  function reset() {
    for (const b of blocks) tower.remove(b.g); blocks = []; for (const f of fall.splice(0)) s.remove(f.g); if (cur) tower.remove(cur.g); cur = null;
    Object.assign(S, { top: .39, w: W0, d: D0, x: 0, z: 0, u: 0, count: 0, streak: 0, bestStreak: 0, perf: 0, leg: 0, done: false, cheer: 0, speed: 3.2 }); for (let i = 0; i < 3; i++) place(W0, D0, i === 1 ? .9 : U, 0, 0, i); next(); camY = S.top; camD = 1; ringT = 1; watch.pose = null; common(0);
  }
  function common(dt) {
    clock += dt; air.update(clock, dt); for (const b of blocks) { if (b.q < 1) { b.q = Math.min(1, b.q + dt * 3.2); const q = Math.max(0, b.q), e = Math.sin(q * 9) * (1 - q) * .13; b.g.sy = 1 - e; b.g.sx = b.g.sz = 1 + e * .28; } b.g.visible = S.done || b.y > camY - 11; }
    for (let i = fall.length - 1; i >= 0; i--) { const f = fall[i]; f.vy -= 15 * dt; f.g.x += f.vx * dt; f.g.y += f.vy * dt; f.g.z += f.vz * dt; f.g.rx += f.wx * dt; f.g.rz += f.wz * dt; f.g.ry += f.a * dt; f.t -= dt; if (f.g.y < .1 && f.vy < 0 && Math.abs(f.g.x) < 6.5 && Math.abs(f.g.z) < 6.5) { f.g.y = .1; if (f.vy < -4) { kit.fx.puff(f.g.x, .1, f.g.z, 6); kit.sound('thud', .3, 1.2); } f.vy *= -.25; f.vx *= .6; f.vz *= .6; f.wx *= .3; f.wz *= .3; } if (f.t <= 0) { s.remove(f.g); fall.splice(i, 1); } }
    if (ringT < 1) { ringT = Math.min(1, ringT + dt * 2.2); const e = ease.out(ringT) * 1.1, w = S.rw + e * 2, d = S.rd + e * 2, k = .16 * (1 - ringT); ring.visible = true; rp[0].set({ w: w + k, d: k, z: d / 2 }); rp[1].set({ w: w + k, d: k, z: -d / 2 }); rp[2].set({ w: k, d, x: w / 2 }); rp[3].set({ w: k, d, x: -w / 2 }); } else ring.visible = false;
    if (S.cheer > 0) { S.cheer -= dt; if (S.cheer <= 0) watch.pose = null; } animatePerson(watch, dt, 0); watch.neck.rx = -clamp((S.top - 2) * .09, 0, .75); if (S.cheer > 0) watch.y = .03 + Math.abs(Math.sin(clock * 9)) * .16; else watch.y = .03;
    const i = Math.max(0, envs.findIndex((e, n) => n === envs.length - 1 || camY < envs[n + 1][0])), a = envs[i], b = envs[Math.min(i + 1, envs.length - 1)]; blend(s.env, a[1], b[1], a === b ? 0 : smooth(a[0], b[0], camY)); air.stars.visible = camY > 25; focus[1] = camY - 1;
  }
  return {
    scene: s, focus, reset, debug: { S, cur: () => cur }, go() { kit.stat('u', 'rack', '0u'); kit.stat('m', 'height', '0 m'); common(0); },
    idle(dt) { common(dt); if (cur) slide(dt); },
    update(dt) {
      common(dt); const tap = kit.tap(); if (!cur) return; if (cur.drop) { cur.drop += dt; draw(); if (cur.drop >= .1) land(); return; }
      slide(dt); if (cur.t > .12 && tap) { cur.drop = .001; kit.sound('whoosh', .3, 1.6); } 
    },
    camera(cam, dt) {
      const asp = G.E.canvas.width / G.E.canvas.height; camY = damp(camY, S.done ? Math.max(3, S.top * .56) : S.top, S.done ? 1.6 : 3.6, dt); camD = damp(camD, S.done ? Math.max(1, S.top / 9) : 1, 1.6, dt); punch = damp(punch, 0, 9, dt);
      const D = Math.max(1, .92 / asp) * camD, a = .72 + Math.sin(clock * .1) * .06 + (S.done ? .1 : 0); cam.fov = 36; cam.roll = 0; cam.near = .5; cam.pos[0] = S.x * .4 + Math.sin(a) * 18.5 * D; cam.pos[1] = camY + 6.6 * D - punch * .12; cam.pos[2] = S.z * .4 + Math.cos(a) * 18.5 * D; cam.target[0] = S.x * .4; cam.target[1] = camY + .25 - punch * .16; cam.target[2] = S.z * .4;
    }
  };
  function slide(dt) { cur.t += dt; cur.p += cur.dir * S.speed * dt; if (Math.abs(cur.p) > 5.2) { cur.p = Math.sign(cur.p) * 5.2; cur.dir *= -1; } draw(); const near = Math.abs(cur.p) < .13; guide.set({ w: S.w + .03, d: S.d + .03, x: S.x, y: S.top + .012, z: S.z, e: near ? .9 : .25 }); }
}

export default function install(G, at) {
  defineGame(G, { id: 'stack', title: 'rack and stack', blurb: 'servers go on top of servers. what hangs over the edge is no longer a server.', ...at, fmt: (v) => v + 'u', buttons: [{ action: 'jump', label: 'drop' }],
    how: (t) => [t ? 'tap anywhere to drop the server' : 'space, e or a click drops the server', 'line it up exactly: it stays whole, and the note goes up', 'three perfect drops in a row and it grows back'], build });
}
