/* ga-runner.js: "packet runner". three lanes of cable from the home server to a browser tab.
   the player stays at z = 0 and the world comes to them, bent over a small horizon. */
import { defineGame, mood, blend, smooth, C, PASTEL } from './ga-kit.js';
import { clamp, damp, lerp, rng } from './engine.js';
import { makePerson, animatePerson } from './people.js';

const L = 14, LANE = 2.3, AHEAD = 140, LEGS = [
  { id: 'rack', name: 'the home server', len: 230 }, { id: 'city', name: 'the street', len: 330 }, { id: 'sea', name: 'the sea cable', len: 330 }, { id: 'web', name: 'the browser', len: 330 }];
const LOOP = LEGS.reduce((a, b) => a + b.len, 0);
const legAt = (s) => { let d = ((s % LOOP) + LOOP) % LOOP; for (let i = 0; i < LEGS.length; i++) { if (d < LEGS[i].len) return i; d -= LEGS[i].len; } return 0; };

// ---- the road and what stands beside it. every piece is 14 m long and starts at its own centre --------------
const LANES = [C.blue, C.peach, C.green], EDGE = [C.blueD, C.peachD, C.greenD];
function road(g, base, tie) {
  g.box(7.9, .5, L + .12, base, 0, -.29, 0, { ink: 0 });
  for (let i = 0; i < 3; i++) { const x = (i - 1) * LANE; g.box(1.9, .05, L + .12, LANES[i], x, -.03, 0, { ink: 0 }); for (const s of [-1, 1]) g.box(.1, .07, L + .12, EDGE[i], x + s * .95, -.02, 0, { ink: 0 }); }
  for (let z = -L / 2 + 1.75; z < L / 2; z += 3.5) { g.box(7.9, .03, .22, tie, 0, .002, z, { ink: 0 }); }
  for (const s of [-1, 1]) { g.box(.26, .3, L + .12, tie, s * 3.95, .05, 0, { ink: 0 }); for (let z = -L / 2 + 1.75; z < L / 2; z += 7) g.box(.34, .5, .5, C.cream, s * 3.95, .12, z, { ink: .6 }); }
}
const SIDES = {
  rack(g, v, r) {
    g.box(60, .4, L + .3, '#b9b4a8', 0, -.62, 0, { ink: 0 }); road(g, '#8c8f90', '#a7a59d'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const z = -L / 2 + 1.75 + i * 3.5, c = PASTEL[(v * 2 + i + (s > 0 ? 2 : 0)) % 5], q = g.group(s * 6.5, 0, z, -s * Math.PI / 2), h = 7 + (i + v) % 2 * .6; q.box(3.1, h, 2.2, '#77808a', 0, h / 2 - .4, 0);
      for (let j = 0; j < 8; j++) { const y = .3 + j * .8; if (r() < .15) { q.box(2.7, .6, .04, '#565d64', 0, y, 1.1, { ink: 0 }); continue; } q.box(2.75, .66, .12, j % 3 ? '#e9e2d3' : c, 0, y, 1.1, { ink: .7 }); q.box(.09, .09, .03, r() < .8 ? '#a4e08c' : '#ffc27a', -1.15, y, 1.18, { ink: 0, e: 1 }); q.box(.09, .09, .03, '#a4e08c', -.98, y, 1.18, { ink: 0, e: r() < .5 ? 1 : .2 }); q.box(1.5, .06, .03, '#8b867c', .4, y + .12, 1.18, { ink: 0 }); q.box(1.5, .06, .03, '#8b867c', .4, y - .08, 1.18, { ink: 0 }); } }
    if (v % 2 === 0) { g.box(15, .16, 1.5, '#a7adb1', 0, 7.6, 0); for (let i = 0; i < 6; i++) g.box(14.6, .16, .16, PASTEL[i % 5], 0, 7.76, -.55 + i * .22, { ink: 0 }); } else { g.box(.3, .24, 6, '#fff4cf', -2.2, 8, 0, { e: 1, ink: 0 }); g.box(.3, .24, 6, '#fff4cf', 2.2, 8, 0, { e: 1, ink: 0 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(.13, .13, L + .1, PASTEL[(i + v) % 5], s * (4.4 + i * .2), 6.9 - i * .18, 0, { ink: 0 });
  },
  city(g, v, r) {
    g.box(110, .4, L + .6, '#b2d295', 0, -.62, 0, { ink: 0 }); for (const s of [-1, 1]) g.box(4, .16, L + .4, '#ddd6c6', s * 6.1, -.36, 0, { ink: 0 }); road(g, '#cbc4b6', '#b5ada0');
    for (const s of [-1, 1]) { let z = -L / 2; while (z < L / 2 - 3) { const w = 4 + r() * 2.6, h = 3.4 + (r() * 4 | 0) * 1.5, x = s * (11 + r() * 1.5), c = ['#f0dcc0', '#dbe5e8', '#ecd3cb', '#e8e2c0', '#dcd8ea'][r() * 5 | 0], q = g.group(x, -.4, z + w / 2, -s * Math.PI / 2); q.box(w - .3, h, 5, c, 0, h / 2, 0); if (r() < .6) q.prism(w + .2, 1.8, 5.6, [C.roof, '#8fa3b0', '#a9977c'][r() * 3 | 0], 0, h + .9, 0, { ink: .6 }); else { q.box(w, .3, 5.3, C.cream, 0, h + .1, 0); q.box(1, .8, 1, C.greyD, w * .2, h + .6, -.5); } for (let y = 1.2; y < h - .5; y += 1.5) for (const k of [-.26, .26]) q.box(w * .28, .85, .08, '#a9cfe0', w * k, y + .3, 2.52, { glow: .9 }); if (r() < .5) { q.box(w * .8, .16, 1.1, PASTEL[r() * 5 | 0], 0, 2.35, 3, { rx: .2 }); } z += w; }
      const t = s * 7.4, z2 = (v % 3 - 1) * 4; g.box(.4, 1.8, .4, '#a5825f', t, .5, z2, { ink: .4 }); g.box(2, 1.8, 2, '#9dbf83', t, 2.1, z2, { ink: 0, ry: r() }); g.box(1.2, 1.1, 1.2, '#b4d49b', t, 3.3, z2, { ink: 0, ry: r() }); }
    const p = v % 2 ? 5.2 : -5.2; g.box(.24, 6.6, .24, C.wood, p, 2.9, 4); g.box(2.2, .16, .16, C.wood, p, 5.6, 4); for (const k of [-.9, 0, .9]) g.box(.14, .2, .14, C.cream, p + k, 5.76, 4, { ink: 0 }); g.box(.7, .5, .2, C.yellow, -p, 1.6, -3); g.box(.1, 2, .1, C.greyD, -p, .6, -3, { ink: 0 });
  },
  sea(g, v, r) {
    g.box(110, .5, L + .6, '#d9cfae', 0, -.72, 0, { ink: 0 }); road(g, '#8fa3a6', '#7d9196');
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const x = s * (5.4 + r() * 9), z = (r() - .5) * L, c = [C.purple, '#eab4a4', C.peach, '#e8c6cf'][r() * 4 | 0], h = .8 + r() * 1.6; g.box(.36, h, .36, c, x, h / 2 - .5, z, { ink: .5 }); g.box(.28, h * .6, .28, c, x + .4, h * .7 - .3, z, { ink: .5 }); g.box(.5, .26, .3, c, x + .22, h * .45 - .3, z, { ink: 0 }); g.box(.28, h * .5, .28, c, x - .36, h * .6 - .3, z + .1, { ink: .5 }); g.box(.4, .24, .3, c, x - .2, h * .4 - .3, z + .1, { ink: 0 }); }
      for (let i = 0; i < 5; i++) { const x = s * (4.9 + r() * 7), z = (r() - .5) * L, h = 1.4 + r() * 2.8; g.box(.24, h, .12, i % 2 ? '#86b08c' : '#a3c79a', x, h / 2 - .5, z, { ink: 0, sway: .06 * h }); }
      g.box(2 + r() * 2, 1.4 + r() * 2.4, 2 + r() * 2, '#a5aca6', s * (9 + r() * 5), .2, (r() - .5) * 8, { ry: r() * 2 }); g.box(1.5, 1, 1.4, '#b9beb4', s * (7.4 + r() * 3), -.1, (r() - .5) * 9, { ry: r() * 2 }); g.box(9, 9 + r() * 9, L * .8, '#8ea9ac', s * 25, 2, 0, { ink: .3, ry: r() * .4 }); }
    if (v === 1) { const q = g.group(-9, 0, 2, .7); q.box(3, 2.2, 5, C.wood, 0, .5, 0, { rz: .2 }); q.box(2.2, 1.2, 1.6, '#b98d60', .2, 2, -1, { rz: .2 }); q.box(.2, 3.6, .2, '#a8825a', -.3, 3, .8, { rz: .3 }); } if (v === 2) { const q = g.group(8.4, -.3, -2, -.8); q.box(2.8, .8, 1.8, '#6b7680', 0, .4, 0, { rz: -.12 }); for (const k of [-1, 1]) q.box(.1, 1.8, .1, '#6b7680', k, 1.5, -.6, { rz: -.12 - k * .1 }); for (let i = 0; i < 5; i++) q.box(.14, .14, .04, i % 2 ? '#a4e08c' : '#ffc27a', -.9 + i * .4, .5, .92, { e: 1, ink: 0, rz: -.12 }); }
  },
  web(g, v, r) {
    g.box(110, .4, L + .6, '#efe9dc', 0, -.62, 0, { ink: 0 }); for (const x of [-30, -22, -14, 14, 22, 30]) g.box(.12, .05, L + .6, '#d5cdbd', x, -.4, 0, { ink: 0 }); for (const z of [-3.5, 3.5]) for (const s of [-1, 1]) g.box(40, .05, .12, '#d5cdbd', s * 25, -.4, z, { ink: 0 }); road(g, '#d8d2c6', '#bfb8aa');
    for (const s of [-1, 1]) {
      const k = v + (s > 0 ? 2 : 0), c = PASTEL[k % 5], w = 6 + r() * 2.4, h = 4.6 + r() * 2.4, q = g.group(s * (7.6 + r()), r() * .8 - .2, (r() - .5) * 4, -s * .75); q.box(w, h, .3, '#fbf8f1', 0, h / 2, 0); q.box(w, .8, .36, c, 0, h - .4, 0); for (let i = 0; i < 3; i++) q.box(.26, .26, .06, [C.roof, C.yellow, '#8fca78'][i], -w / 2 + .45 + i * .42, h - .4, .2, { ink: .4 }); q.box(w * .5, .36, .06, C.cream, .5, h - .4, .2, { ink: .5 });
      if (k % 3 === 0) { q.box(w - 1, 1.7, .06, '#cfe3ec', 0, h - 2.1, .17, { ink: .5 }); q.box(1, .9, .04, C.greenD, -1, h - 2.5, .21, { ink: 0 }); q.box(1.8, .6, .04, C.green, .4, h - 2.64, .21, { ink: 0 }); q.box(.5, .5, .04, C.yellow, 1.6, h - 1.7, .21, { ink: 0 }); } else if (k % 3 === 1) for (let i = 0; i < 5; i++) { const b = .5 + r() * (h - 3); q.box(.6, b, .06, PASTEL[i], -w / 2 + 1.2 + i * .95, .6 + b / 2, .18, { ink: .5 }); } else q.box(1.6, 1.6, .06, C.grey, -w / 2 + 1.5, h - 2.1, .18, { ink: .5 });
      if (k % 3 !== 1) for (let i = 0; i < 3; i++) q.box((w - 1.2) * (1 - i * .22), .2, .05, '#c9c2b4', -(w - 1.2) * i * .11, 1.6 - i * .45, .17, { ink: 0 });
      if (k % 2) { const f = g.group(s * 13.5, 1.5 + r() * 3, (r() - .5) * 9, -s * .6); f.box(3, 2.1, .5, C.yellow, 0, 0, 0); f.box(1.2, .4, .5, C.yellow, -.9, 1.2, 0); f.box(3.04, .3, .52, '#efcf5e', 0, .5, 0, { ink: 0 }); } else { const f = g.group(s * 14, 2 + r() * 2, (r() - .5) * 9, -s * .5); for (let i = 0; i < 6; i++) f.box(.5, 3 - i * .5, .4, C.ink, -1 + i * .4, 1 - i * .28, 0, { ink: 0 }); f.box(.5, 1.6, .4, C.ink, .3, -.9, 0, { rz: .4, ink: 0 }); }
    }
  }
};

// ---- obstacles. each builder returns a group facing the player -----------------------------------------------
const brick = (g, w, h, d, y0 = 0) => { g.box(w, h, d, '#b9705f', 0, y0 + h / 2, 0); const n = Math.round(h / .32); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const o = j % 2 ? .13 : -.13, x = (i - 1.5) * w / 4 + o; if (Math.abs(x) + w / 8 > w / 2 + .02) continue; g.box(w / 4 - .07, h / n - .07, .05, (i * 3 + j * 5) % 4 ? '#d68d7a' : '#e2a48f', x, y0 + (j + .5) * h / n, d / 2 + .01, { ink: 0 }); } };
const flames = (g, w, y) => { const f = []; for (let i = 0; i < 5; i++) { const x = (i - 2) * w / 5; f.push(g.box(w / 5.6, .5, .34, C.peach, x, y + .2, 0, { ink: 0, e: .8 })); f.push(g.box(w / 10, .3, .38, C.yellow, x, y + .12, 0, { ink: 0, e: 1 })); } g.tick = (t) => { for (let i = 0; i < f.length; i++) { const h = (i % 2 ? .24 : .46) * (1 + Math.sin(t * 13 + i * 1.9) * .4); f[i].set({ h, y: y + h / 2 }); } }; };
const MAKE = {
  low(G) { const g = new G.Group(); brick(g, 2.1, .72, .55); flames(g, 2, .7); return g; },
  wall(G) { const g = new G.Group(); brick(g, 2.2, 3, .7); flames(g, 2.1, 2.98); g.box(1.3, .62, .08, C.cream, 0, 1.75, .39); g.text('denied', { size: .32, px: 34, color: '#a8513f', z: .44, y: 1.75 }); return g; },
  arch(G) { const g = new G.Group(); g.box(2.5, .6, .8, C.green, 0, 3.1, 0); g.text('allow 443', { size: .36, px: 34, z: .41, y: 3.1 }); for (const s of [-1, 1]) g.box(.16, 2.9, .74, C.greenD, s * 1.17, 1.4, 0); return g; },
  bar(G) { const g = new G.Group(); for (const s of [-1, 1]) { g.box(.2, 2.6, .3, '#77808a', s * 1.05, 1.3, 0); g.box(.4, .2, .6, '#5f6870', s * 1.05, .1, 0); } const b = g.group(0, 1.6, .12); b.box(2.2, .56, .22, C.cream); for (let i = 0; i < 4; i++) b.box(.28, .57, .23, '#d98f83', -.8 + i * .54, 0, .005, { ink: 0 }); g.box(1.3, .7, .16, '#5f6870', 0, 2.75, 0); g.text('429', { size: .46, px: 34, color: '#f7dd72', z: .09, y: 2.75, e: .8 }); g.tick = (t) => { b.y = 1.58 + Math.abs(Math.sin(t * 4)) * .3; b.rz = Math.sin(t * 4) * .07; }; return g; },
  table(G) { const g = new G.Group(); g.box(2.2, .18, 1.5, C.wood, 0, .9, 0); g.box(1.9, .24, 1.2, '#b38557', 0, .72, 0, { ink: .4 }); for (const x of [-.9, .9]) for (const z of [-.55, .55]) g.box(.18, .84, .18, '#a8825a', x, .42, z); g.box(1.5, .34, .05, C.cream, 0, .72, .63); g.text('drop table', { size: .24, px: 34, z: .67, y: .72 }); g.box(.4, .5, .3, C.blue, .5, 1.24, 0); return g; },
  rat(G) { const g = new G.Group(), b = g.group(0, 0, 0); b.box(.8, .66, 1.3, '#a7a19b', 0, .5, -.1); b.box(.56, .5, .6, '#b5afa8', 0, .52, .75); b.box(.2, .16, .2, '#e2a7a0', 0, .44, 1.1, { ink: .4 }); for (const s of [-1, 1]) { b.box(.3, .34, .1, '#d8aaa4', s * .3, .9, .6, { ink: .6 }); b.box(.09, .12, .04, C.ink, s * .15, .62, 1.06, { ink: 0 }); } b.box(.16, .16, .06, C.cream, 0, .26, 1.05, { ink: 0 }); const tl = b.group(0, .4, -.75); tl.box(.1, .1, 1.1, '#d8aaa4', 0, 0, -.5, { ink: .4 }); const f = [0, 1, 2, 3].map((i) => b.box(.16, .24, .24, '#d8aaa4', i % 2 ? .3 : -.3, .1, i < 2 ? .35 : -.5, { ink: .4 })); b.box(1.2, .12, .12, C.blueD, .1, .3, 1.16, { ink: 0 }); g.tick = (t) => { b.y = Math.abs(Math.sin(t * 16)) * .1; tl.ry = Math.sin(t * 9) * .5; f.forEach((q, i) => q.set({ z: (i < 2 ? .35 : -.5) + Math.sin(t * 22 + i * 2) * .16 })); }; return g; },
  box1: (G) => crate(G, 6.4, C.blue, C.blueD, 'nginx:latest'), box2: (G) => crate(G, 6.4, C.peach, C.peachD, 'fragile'), box3: (G) => crate(G, 6.4, C.purple, C.purpleD, 'works on my machine'),
  ramp(G) { const g = new G.Group(); g.wedge(2, 2.5, 4, C.wood, 0, 1.25, 0); for (let i = 0; i < 6; i++) g.box(1.7, .06, .16, '#a8825a', 0, .22 + i * .4, 1.66 - i * .64, { rx: .559, ink: 0 }); return g; }
};
function crate(G, len, c, d, t) { const g = new G.Group(); g.box(2.1, 2.2, len, c, 0, 1.4, 0); g.box(1.9, .3, len - .3, '#5f6870', 0, .2, 0, { ink: 0 }); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) g.box(.08, 1.9, .3, d, s * 1.06, 1.4, -len / 2 + .5 + i * (len - 1) / 7, { ink: 0 }); for (const s of [-1, 1]) { g.box(.94, 1.96, .08, c, s * .5, 1.4, len / 2 + .03); g.box(.07, 1.8, .07, C.cream, s * .28, 1.4, len / 2 + .1, { ink: 0 }); g.box(.26, .1, .1, C.cream, s * .28, 1.2, len / 2 + .13, { ink: 0 }); } g.text(t, { size: .23, px: 30, bg: C.cream, pad: .35, y: 2.1, z: len / 2 + .12 }); for (let i = 0; i < 4; i++) g.box(2, .04, .3, d, 0, 2.515, -len / 2 + 1 + i * 1.5, { ink: 0 }); return g; }
const WHY = {
  low: ['port closed', 'the wall was knee high and on fire. you can jump over those.'], wall: ['dropped by the firewall', 'one lane was allowed. you were in another one.'], bar: ['429: too many requests', 'slow down, or slide under the bar.'],
  table: ['hit by a dropped table', 'somebody forgot the where clause.'], rat: ['connection reset by rat', 'it was hungry and you were in the way.'], train: ['the container did not stop', 'it was asked to, gracefully, for ten seconds.'] };

function build(kit) {
  const { G } = kit, s = new G.Scene(); s.env = {}; s.shadowR = 42;
  const envs = [mood(10, { top: '#5d666c', fog: '#8d918e', fogs: '#a5a298', fogd: .0125, sun: '#ffe9c8', sunp: .75, amb: '#c9d2d6', ambp: .6, night: .4, dir: [-.22, 1, .3] }), mood(9, { dir: [.45, .9, .35], fogd: .0095, fog: '#f0e6d2', fogs: '#fff0d0' }), mood(12, { top: '#4f8fa0', fog: '#7fb4bd', fogs: '#a5cfd0', fogd: .016, sun: '#d8f3ea', sunp: .8, amb: '#a9d3da', ambp: .7, gnd: '#7fa39d', dir: [.2, 1, .25] }), mood(17.6, { dir: [-.12, .75, .8], top: '#b9b3d6', fog: '#f1dfd6', fogs: '#ffe6c8', fogd: .0095 })];
  const hero = makePerson(); hero.neck.text('to: you', { size: .2, px: 34, bg: C.cream, pad: .4, y: .5, z: -.35, ry: Math.PI }); hero.neck.box(.16, .2, .02, C.green, .22, .68, -.335, { ink: .5 }); s.add(hero);
  const guard = new G.Group(), gs = []; for (let i = 0; i < 4; i++) { const q = guard.group(0, 0, 0, i * Math.PI / 2); q.box(.5, .42, .12, C.yellow, 0, 0, 1.05, { e: .3 }); for (const k of [-1, 1]) q.box(.08, .26, .08, C.greyD, k * .14, .32, 1.05, { ink: 0 }); q.box(.36, .08, .08, C.greyD, 0, .46, 1.05, { ink: 0 }); q.box(.1, .16, .02, C.ink, 0, 0, 1.12, { ink: 0 }); gs.push(q); } s.add(guard);
  // scenery pools: for each leg, enough pieces to fill the view
  const segN = Math.ceil(AHEAD / L) + 2, pool = {}, segs = []; LEGS.forEach((l, i) => { const r = rng(31 + i); pool[l.id] = Array.from({ length: segN }, (_, k) => { const g = new G.Group(); SIDES[l.id](g, k % 4, r); g.visible = false; g.cull = 60; s.add(g); return g; }); });
  const gates = LEGS.map((l) => { const g = new G.Group(); for (const k of [-1, 1]) { g.box(.9, 7, .9, C.cream, k * 4.7, 3, 0); g.box(1.3, .8, 1.3, '#77808a', k * 4.7, 0, 0); } g.box(11.4, 1.7, 1, C.yellow, 0, 7, 0); g.text(l.name, { size: .85, px: 40, y: 7, z: .52 }); for (let i = 0; i < 9; i++) g.box(.3, .3, .2, '#fff3c0', -5 + i * 1.25, 6, .4, { e: 1, ink: .5 }); g.visible = false; g.cull = 14; s.add(g); return g; });
  const items = {}; const get = (k, make) => { const l = items[k] || (items[k] = []); let g = l.find((x) => !x.visible); if (!g) { g = make(G); g.cull = 6; l.push(g); s.add(g); } g.visible = true; g.scale = 1; g.rx = g.rz = 0; return g; };
  const bit = (one) => (G2) => { const g = new G2.Group(), c = one ? C.green : C.yellow, d = { e: .35, ink: .8 }; if (one) { g.box(.2, .66, .2, c, 0, 0, 0, d); g.box(.44, .15, .21, c, 0, -.3, 0, d); g.box(.2, .15, .21, c, -.12, .22, 0, d); } else { for (const k of [-1, 1]) { g.box(.16, .66, .2, c, k * .17, 0, 0, d); g.box(.2, .15, .2, c, 0, k * .26, 0, d); } } return g; };
  const PU = { tls: (G2) => { const g = new G2.Group(); g.box(1, .84, .4, C.yellow, 0, 0, 0, { e: .3 }); for (const k of [-1, 1]) g.box(.16, .5, .18, C.greyD, k * .28, .6, 0); g.box(.72, .16, .18, C.greyD, 0, .88, 0); g.box(.18, .32, .04, C.ink, 0, 0, .22, { ink: 0 }); return g; }, magnet: (G2) => { const g = new G2.Group(); for (const k of [-1, 1]) { g.box(.32, .8, .32, C.roof, k * .4, .1, 0, { e: .2 }); g.box(.34, .28, .34, C.cream, k * .4, .6, 0); } g.box(1.12, .34, .32, C.roof, 0, -.4, 0, { e: .2 }); return g; } };
  // things that live beside the road: fish, a whale, birds, open tabs
  const extra = []; { const r = rng(8); for (let i = 0; i < 9; i++) { const g = new G.Group(), c = PASTEL[i % 5]; g.box(.5, .7, 1.2, c); g.box(.3, .5, .34, c, 0, 0, -.72); g.box(.12, .9, .4, c, 0, 0, -1); for (const k of [-1, 1]) g.box(.03, .16, .16, C.ink, k * .26, .12, .36, { ink: 0 }); g.leg = 2; g.o = [(i % 2 ? 1 : -1) * (4.8 + r() * 5), 1.5 + r() * 4, -r() * 90, 3 + r() * 4, .8 + r() * .8]; extra.push(g); } const w = new G.Group(); w.box(4, 3.4, 8, C.blueD); w.box(3.6, 1, 7.6, C.cream, 0, -1.4, .2, { ink: 0 }); w.box(2.4, 2, 3, C.blueD, 0, 0, -5); w.box(5, .5, 1.8, C.blueD, 0, .3, -7); for (const k of [-1, 1]) { w.box(2.6, .4, 1.4, C.blueD, k * 3, -.8, 1); w.box(.06, .4, .4, C.ink, k * 2.02, .1, 2.8, { ink: 0 }); } w.leg = 2; w.o = [-17, 7, -60, 2.5, 1]; extra.push(w); for (let i = 0; i < 5; i++) { const g = new G.Group(); g.box(.24, .22, .7, C.cream, 0, 0, 0, { ink: .5 }); g.wL = g.box(.9, .06, .36, C.grey, -.5, .05, 0, { ink: 0 }); g.wR = g.box(.9, .06, .36, C.grey, .5, .05, 0, { ink: 0 }); g.leg = 1; g.o = [-9 + i * 4.5, 8 + i % 2 * 1.4, -20 - i * 12, 5, 1]; extra.push(g); } for (const g of extra) { g.cull = 10; g.visible = false; s.add(g); } }

  const obs = [], bits = [], S = {}, focus = [0, 1, -14]; let clock = 0, bend = 0, sw = null, ax0 = 0, ay0 = 0, roll = 0, env0 = 0;
  const K = .00105, fy = (z) => -K * z * z, fx = (z) => bend * z * z;
  const put = (g, z, x = 0, y = 0) => { g.x = x + fx(z); g.y = y + fy(z); g.z = z; };
  const add = (type, lane, d, o = {}) => { const kind = o.kind || type, g = get(kind, MAKE[kind]); const e = { type, g, lane, x: (lane - 1) * LANE, d, len: .6, y: 0, done: false, t: Math.random() * 6, ...o }; g.ry = 0; obs.push(e); return e; };
  const addBit = (lane, d, y = .75) => { const g = get(S.nb++ % 2 ? 'b1' : 'b0', bit(S.nb % 2 === 0)); bits.push({ g, x: (lane - 1) * LANE, y, d, k: 0 }); };
  const SAFE = ['low', 'bar', 'table', 'rat'];

  /* one row of trouble. there is always a lane that can be survived: it wanders by one lane at a time */
  function row() {
    const d = S.row, dif = clamp(d / 1700, 0, 1), free = (l) => S.busy[l] < d, R = Math.random; let sp = 17 + S.speed * (.62 - dif * .17); const opts = [0, 1, 2].filter((l) => Math.abs(l - S.safe) <= 1 && free(l)); const was = S.safe; if (opts.length && R() < .75) S.safe = opts[R() * opts.length | 0]; const sf = S.safe, others = [0, 1, 2].filter((l) => l !== sf && free(l)); const p = R(), n = S.rows++;
    const kind = n < 6 ? ['low', 'gate', 'bar', 'lows', 'rat', 'train'][n] : p < .2 ? 'gate' : p < .32 ? 'bars' : p < .42 ? 'lows' : p < .64 ? 'train' : p < .7 ? 'rest' : 'mixed'; let arc = false;
    if (kind === 'gate' && others.length === 2) { for (const l of others) add('wall', l, d); add('arch', sf, d, { ghost: true }); if (dif > .35 && R() < dif * .6) add(R() < .5 ? 'low' : 'bar', sf, d + S.speed * .75 + 6); line(was, sf, d - 9, 4); }
    else if (kind === 'bars' || kind === 'bar') { for (const l of [0, 1, 2]) if (free(l) && (kind === 'bars' || l === sf || R() < .5)) add('bar', l, d); for (let i = -2; i < 3; i++) addBit(sf, d + i * 1.7, .45); }
    else if (kind === 'lows' || kind === 'low') { for (const l of [0, 1, 2]) if (free(l) && (kind === 'lows' || l === sf || R() < .5)) add('low', l, d); arc = true; }
    else if (kind === 'train' && others.length) {
      const both = others.length === 2 && R() < .3 + dif * .4, ls = both ? others : [others[R() * others.length | 0]]; let end = d;
      for (const l of ls) { const c = 1 + (R() * (2 + dif * 2) | 0), ramp = R() < .62; let q = d + 3.2; if (ramp) add('ramp', l, d - 2.1, { len: 4 }); for (let i = 0; i < c; i++, q += 6.5) add('train', l, q, { kind: 'box' + (1 + (R() * 3 | 0)), len: 6.4 }); S.busy[l] = q + 3; end = Math.max(end, q); if (ramp) for (let i = 0; i < c * 3; i++) addBit(l, d + 1 + i * 2.1, 3.25); }
      if (!both || dif > .3) { if (R() < .75) add(SAFE[R() * 4 | 0], sf, d + 9 + R() * 4); } else line(sf, sf, d, 6); sp = Math.max(sp, 20);
    } else if (kind === 'rest') { line(sf, sf, d - 6, 8); sp *= .8; }
    else { const t = SAFE[R() * 4 | 0]; add(t, sf, d); arc = t !== 'bar'; if (!arc) for (let i = -2; i < 3; i++) addBit(sf, d + i * 1.7, .45); for (const l of others) if (R() < .45 + dif * .4) add(R() < .4 ? 'wall' : SAFE[R() * 4 | 0], l, d + (R() - .5) * 2); }
    if (arc) for (let i = -3; i < 4; i++) addBit(sf, d + i * S.speed * .105, .8 + 1.75 * (1 - (i / 3.4) ** 2));
    if (d > S.nextPU && kind !== 'train') { const k = S.pu++ % 2 ? 'magnet' : 'tls', l = [0, 1, 2].find((q) => free(q) && q !== sf) ?? sf; const g = get(k, PU[k]); bits.push({ g, x: (l - 1) * LANE, y: 1.1, d: d + sp / 2, k }); S.nextPU = d + 260; }
    S.row = d + sp;
  }
  const line = (a, b, d, n) => { for (let i = 0; i < n; i++) addBit(i < n / 2 ? a : b, d + i * 1.9); };
  function clearAll() { for (const o of obs.splice(0)) o.g.visible = false; for (const b of bits.splice(0)) b.g.visible = false; for (const q of segs.splice(0)) q.g.visible = false; }
  function reset() {
    clearAll(); Object.assign(S, { dist: 0, speed: 13, x: 0, lane: 1, from: 1, moved: 9, y: 0, vy: 0, air: false, slide: 0, buf: 0, bits: 0, bonus: 0, streak: 0, streakT: 0, shield: 0, magnet: 0, safe: 1, busy: [0, 0, 0], row: 46, rows: 0, nb: 0, nextPU: 170, pu: 0, dead: false, cause: null, leg: -1, seg: -1, bump: 0, inv: 0, stepT: 0, spin: 0 });
    hero.body.rx = 0; hero.rz = hero.rx = 0; hero.scale = 1; hero.pose = null; bend = 0; roll = 0; env0 = 0; Object.assign(s.env, blend({}, envs[0], envs[0], 0)); world(0); draw(0);
  }
  function world(dt) {                                                             // lay the pieces out along the bend
    bend = damp(bend, Math.sin(S.dist * .0052) * .00115 * smooth(20, 160, S.dist), 1, dt);
    const first = Math.floor((S.dist - L) / L), last = first + segN - 1; for (let i = segs.length - 1; i >= 0; i--) if (segs[i].i < first) { segs[i].g.visible = false; segs.splice(i, 1); }
    for (let i = Math.max(first, S.seg + 1); i <= last; i++) { const l = LEGS[legAt((i + .5) * L)].id, g = pool[l].find((q) => !q.visible); if (g) { g.visible = true; segs.push({ i, g }); } S.seg = i; }
    for (const q of segs) { const z = S.dist - (q.i + .5) * L, a = z - L / 2, b = z + L / 2, ya = fy(a), yb = fy(b), xa = fx(a), xb = fx(b); q.g.x = (xa + xb) / 2; q.g.y = (ya + yb) / 2; q.g.z = z; q.g.rx = -Math.atan((yb - ya) / L); q.g.ry = Math.atan((xb - xa) / L); }
    const lap = Math.floor((S.dist + 20) / LOOP) * LOOP; let at = lap; LEGS.forEach((l, i) => { const g = gates[i]; let d = at; at += l.len; if (d < S.dist - 12) d += LOOP; const z = S.dist - d; g.visible = z > -AHEAD && z < 12 && d > 1; if (g.visible) { put(g, z); g.ry = Math.atan(2 * bend * z); } });
    const leg = legAt(S.dist); if (leg !== S.leg) { S.leg = leg; if (kit.playing && S.dist > 5) { G.ui.toast(LEGS[leg].name + (leg === 3 ? '. nearly there, for now' : '')); kit.sound('go', .4, 1.2); } } let d = ((S.dist % LOOP) + LOOP) % LOOP; for (let i = 0; i < leg; i++) d -= LEGS[i].len; const next = (leg + 1) % 4, t = smooth(LEGS[leg].len - 45, LEGS[leg].len + 5, d); blend(s.env, envs[leg], envs[next], t);
    if (leg !== env0 && t === 0) env0 = leg; s.shadowR = 42;
    for (const g of extra) { const on = legAt(S.dist + 25) === g.leg; g.visible = on; if (!on) continue; const o = g.o; o[2] += (S.speed - (g.leg === 2 ? -o[3] * .3 : o[3])) * dt; if (o[2] > 16) o[2] -= 105; put(g, o[2], o[0] + Math.sin(clock * .7 + o[4] * 9) * .8, o[1] + Math.sin(clock + o[4] * 7) * .4); g.scale = o[4]; g.ry = g.leg === 2 ? Math.sin(clock * 3 + o[4] * 20) * .22 : Math.PI; if (g.wL) { const w = Math.sin(clock * 11 + o[4] + o[0]) * .5; g.wL.set({ rz: w }); g.wR.set({ rz: -w }); } }
    if (leg === 2 && Math.random() < dt * 9) kit.fx.burst({ x: (Math.random() - .5) * 18, y: .3, z: -8 - Math.random() * 30, n: 3, c: ['#e8f6f4', '#cfeaea'], v: .4, up: 2.4, g: -2, life: 1.6, size: .17, vz: S.speed * .8 });
  }
  function draw(dt) {
    for (const o of obs) { const z = S.dist - o.d; put(o.g, z, o.x, o.y); o.g.rx = Math.atan(2 * K * z); o.g.ry = Math.atan(2 * bend * z) + (o.ry || 0); if (o.g.tick && z > -70) o.g.tick(clock + o.t); }
    for (const b of bits) { const z = S.dist - b.d; put(b.g, z, b.x, b.y + (b.k ? Math.sin(clock * 3) * .15 : 0)); b.g.ry = clock * 3.4 + b.d * .3; }
    const slide = S.slide > 0; hero.at(S.x, S.y, 0, Math.PI + clamp((S.lane - 1) * LANE - S.x, -1, 1) * -.5); if (!S.dead) { animatePerson(hero, dt, slide ? 0 : S.speed * .8, !S.air || slide, S.vy); hero.body.rx = damp(hero.body.rx, slide ? -1.25 : 0, 20, dt); if (slide) { hero.body.y = .42; hero.hipL.rx = -.5; hero.hipR.rx = -.2; hero.armL.rx = hero.armR.rx = -2.6; } hero.rz = clamp((S.x - (S.lane - 1) * LANE) * .13, -.3, .3); if (S.spin > 0) { S.spin = Math.max(0, S.spin - dt * 2.2); hero.ry += S.spin * Math.PI * 2; } }
    guard.visible = S.shield > 0 && !S.dead; if (guard.visible) { guard.at(S.x, S.y + (slide ? .6 : 1.1), 0, clock * 2.6); }
  }
  function hop() { if (!S.air) { S.vy = 13.4; S.air = true; S.slide = 0; S.buf = 0; kit.sound('jump', .6, .95 + Math.random() * .1); kit.fx.puff(S.x, S.y + .05, .1, 5); if (Math.random() < .22) S.spin = 1; } else S.buf = .16; }
  function duck() { if (S.air) { S.vy = -26; } S.slide = .62; S.buf = 0; kit.sound('slide', .4, 1.2); }
  function step(k) { const t = clamp(S.lane + k, 0, 2); if (t === S.lane) { kit.sound('tick', .3, .7); return; } S.from = S.lane; S.lane = t; S.moved = 0; kit.sound('whoosh', .3, 1.2 + Math.random() * .2); }
  function controls(dt) {
    const I = G.input; if (I.eat('left')) step(-1); if (I.eat('right')) step(1); if (I.eat('up') || I.eat('jump')) hop(); if (I.eat('down_') || I.eat('use')) duck();
    const x = I.touch.x, y = I.touch.y; if (Math.abs(x) > .55 && Math.abs(ax0) <= .55) step(Math.sign(x)); if (y > .6 && ay0 <= .6) hop(); if (y < -.6 && ay0 >= -.6) duck(); ax0 = x; ay0 = y;
    if (sw && sw.act) { const a = sw.act; sw.act = null; if (a === 'l') step(-1); else if (a === 'r') step(1); else if (a === 'u') hop(); else duck(); } kit.clearTap();
  }
  function hit(o) {
    if (S.inv > 0) return; if (S.shield > 0) { S.shield = 0; S.inv = 1.1; kit.sound('zap', .7); kit.sound('hit', .6); kit.shake(.4); kit.fx.burst({ x: S.x, y: S.y + 1, z: -.4, n: 26, c: [C.yellow, '#fff3c0', C.cream], v: 7, up: 2, size: .2, e: .5 }); kit.pop(S.x, S.y + 2.6, 0, 'encrypted. carry on', 22); o.done = true; if (o.type !== 'train') { kill(o); } else S.y = Math.max(S.y, 2.5); return; }
    S.dead = true; S.cause = o.type; const w = WHY[o.type]; kit.sound('hit', 1); kit.sound(o.type === 'rat' ? 'splash' : 'thud', .7); kit.shake(.8); kit.fx.burst({ x: S.x, y: S.y + 1, z: .2, n: 34, c: [C.card, '#e3c594', C.cream, C.blue], v: 7, up: 4, g: 13, life: 1.3, size: .2, floor: 0 }); S.vy = 7; S.kick = 7;
    const m = Math.floor(S.dist), best = score(); kit.over({ title: w[0], score: best, won: m > 900, wait: 1.5, lines: [w[1], `${m} metres of cable and ${S.bits} bits delivered${S.bonus ? `, plus ${S.bonus} for close calls` : ''}.`] });
  }
  const kill = (o) => { o.g.visible = false; const i = obs.indexOf(o); if (i >= 0) obs.splice(i, 1); kit.fx.burst({ x: o.x, y: 1, z: -.5, n: 18, c: ['#d68d7a', '#e2a48f', C.wood], v: 6, up: 3, life: 1, size: .26, box: [2, 1.6, .5], vz: 4 }); };
  const score = () => Math.floor(S.dist) + S.bits * 5 + S.bonus;
  function close(txt = 'close') { S.bonus += 25; kit.pop(S.x, S.y + 2.7, 0, txt + ' +25', 19, .7); kit.sound('tick', .6, 1.6); }

  function play(dt) {
    S.speed = Math.min(31, 13 + S.dist * .0098); S.dist += S.speed * dt; S.moved += dt; S.inv -= dt; S.slide -= dt; S.buf -= dt; S.bump -= dt; S.magnet -= dt; S.streakT -= dt; if (S.streakT < 0) S.streak = 0; controls(dt);
    while (S.row < S.dist + AHEAD - 8) row();
    S.x = damp(S.x, (S.lane - 1) * LANE, 15, dt);
    // what is under the feet: the cable, a ramp, or the top of a container
    let gy = 0; for (const o of obs) { if (o.type !== 'train' && o.type !== 'ramp') continue; const z = S.dist - o.d; if (Math.abs(z) > o.len / 2 + .2 || Math.abs(S.x - o.x) > 1.25) continue; const top = o.type === 'ramp' ? 2.5 * clamp(.5 - z * -1 / o.len, 0, 1) : 2.5; if (S.y >= top - .75) gy = Math.max(gy, top); }
    S.vy -= 43 * dt; S.y += S.vy * dt; if (S.y <= gy) { if (S.air && S.vy < -5) { hero.squash = .8; kit.sound('land', .4); kit.fx.puff(S.x, gy + .05, .1, 4); } S.y = gy; S.vy = Math.min(0, S.vy); if (S.vy < 0) S.vy = 0; S.air = false; if (S.buf > 0) hop(); } else if (S.y > gy + .25) S.air = true;
    if (!S.air && S.slide <= 0) { S.stepT += dt * S.speed; if (S.stepT > 4.4) { S.stepT = 0; kit.sound('step', .25); } } if (S.slide > 0 && !S.air) kit.fx.burst({ x: S.x, y: S.y + .1, z: .5, n: 1, c: '#efe8da', v: 1, up: 1, vz: 6, g: 2, life: .4, size: .16 });
    const h = S.slide > 0 ? .85 : 1.75;
    for (let i = obs.length - 1; i >= 0; i--) {
      const o = obs[i]; let z = S.dist - o.d; if (z > 14) { o.g.visible = false; obs.splice(i, 1); continue; } o.t += dt;
      if (o.type === 'table') { const eta = -z / S.speed, want = eta > 1.5 ? 11 : 0; if (eta < 1.5 && o.y0 === undefined) { o.y0 = 11; o.v = 0; kit.sound('fall', .25, 1.4); } if (o.y0 > 0) { o.v += 95 * dt; o.y0 = Math.max(0, o.y0 - o.v * dt); if (!o.y0) { kit.sound('thud', .6); kit.shake(.16); kit.fx.puff(o.x + fx(z), .1 + fy(z), z, 9); } } o.y = o.y0 === undefined ? want : o.y0; o.ry = o.y * .12; }
      if (o.type === 'rat') { if (z > -60) { o.d -= 4.5 * dt; z = S.dist - o.d; } if (z > -26 && !o.sq) { o.sq = 1; kit.sound('beep', .2, 2.4); } }
      if (o.ghost || o.done) continue; const f = z + o.len / 2, dx = Math.abs(S.x - o.x);
      if (!o.past && f >= -.32) {                                                // its front has just reached us
        o.past = true; if (o.type === 'ramp') continue;
        if (dx < 1.32) { const y = S.y; let bad = false; if (o.type === 'low') bad = y < .5; else if (o.type === 'rat') bad = y < .5; else if (o.type === 'bar') bad = S.slide <= 0 && y < 1.9 || y > .9 && y < 1.9; else if (o.type === 'table') bad = y < .7; else if (o.type === 'train') bad = y < 1.9; else bad = y < 2.9; if (bad) { hit(o); if (S.dead) return; continue; } if ((o.type === 'low' || o.type === 'table' || o.type === 'rat') && y < .95) close('just'); }
        else if (dx < 2.2 && S.moved < .28 && (S.from - 1) * LANE === o.x && o.type !== 'bar') close();
      } else if (o.type === 'train' && o.past && z < o.len / 2 && dx < 1.3 && S.y < 1.7 && S.bump <= 0) { S.lane = S.from; S.moved = 9; S.bump = .4; S.streak = 0; kit.sound('hit', .5, 1.4); kit.shake(.3); hero.squash = .6; kit.fx.burst({ x: (S.x + o.x) / 2, y: S.y + 1, z: -.3, n: 8, c: C.cream, v: 4, size: .12 }); if (S.x > o.x) S.x = Math.max(S.x, o.x + 1.35); else S.x = Math.min(S.x, o.x - 1.35); }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i], z = S.dist - b.d; if (z > 6) { b.g.visible = false; bits.splice(i, 1); continue; } const cy = S.y + h / 2;
      if (S.magnet > 0 && !b.k && z > -13) { b.x = damp(b.x, S.x, 9, dt); b.y = damp(b.y, cy, 9, dt); b.d = damp(b.d, S.dist, 5, dt); }
      if (Math.abs(z) < 1 && Math.abs(b.x - S.x) < 1.05 && Math.abs(b.y - cy) < 1.35) {
        b.g.visible = false; bits.splice(i, 1);
        if (b.k === 'tls') { S.shield = 1; kit.sound('power', .7); G.ui.toast('tls: one free mistake'); kit.fx.burst({ x: S.x, y: cy, z: 0, n: 16, c: C.yellow, v: 5, size: .16, e: .6 }); } else if (b.k === 'magnet') { S.magnet = 8; kit.sound('power', .7, 1.2); G.ui.toast('magnet: bits come to you'); kit.fx.burst({ x: S.x, y: cy, z: 0, n: 16, c: [C.roof, C.cream], v: 5, size: .16 }); }
        else { S.bits++; S.streak++; S.streakT = .8; kit.sound('packet', .45, 1 + Math.min(S.streak, 16) * .045); kit.fx.burst({ x: b.x, y: b.y, z: 0, n: 3, c: [C.yellow, C.green], v: 2.4, life: .35, size: .1, e: .6 }); }
      }
    }
    kit.stat('s', 'score', score()); kit.stat('b', 'bits', S.bits); kit.stat('d', 'cable', Math.floor(S.dist) + ' m');
  }
  function dead(dt) { S.speed = damp(S.speed, 0, 7, dt); S.dist -= S.kick * dt * .4; S.kick = damp(S.kick, 0, 3, dt); S.vy -= 20 * dt; S.y = Math.max(.1, S.y + S.vy * dt); if (S.y <= .1) S.vy = 0; hero.body.rx = damp(hero.body.rx, 1.45, 5, dt); hero.body.y = damp(hero.body.y, .4, 5, dt); hero.armL.rx = hero.armR.rx = -2.6; hero.neck.rz += dt * (S.y > .1 ? 6 : 0); }
  return {
    scene: s, focus, reset, debug: { S, obs, step, hop, duck, LANE },
    enter() {
      sw = null; ax0 = ay0 = 0; kit.listen('pointerdown', (e) => { sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), act: null, used: false }; });
      kit.listen('pointermove', (e) => { if (!sw || sw.id !== e.pointerId || sw.used) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, m = Math.max(Math.abs(dx), Math.abs(dy)); if (m < 26) return; sw.act = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u'; sw.used = true; });
      kit.listen('pointerup', (e) => { if (sw && sw.id === e.pointerId && !sw.used && performance.now() - sw.t < 350) { sw.act = 'u'; sw.used = true; } });
    },
    go() { kit.stat('s', 'score', 0); kit.stat('b', 'bits', 0); kit.stat('d', 'cable', '0 m'); G.ui.big('run', { ms: 700 }); kit.sound('go', .7); },
    idle(dt) { clock += dt; draw(dt); },
    update(dt) { clock += dt; if (S.dead) dead(dt); else play(dt); world(dt); draw(dt); },
    camera(cam, dt) {
      const asp = G.E.canvas.width / G.E.canvas.height, back = 7.6 * Math.max(1, .8 / asp), sp = (S.speed - 13) / 18; roll = damp(roll, -bend * 34 + clamp((S.lane - 1) * LANE - S.x, -2, 2) * .012, 4, dt); cam.roll = G.reduced ? 0 : roll; cam.near = .3; cam.fov = lerp(55, 66, clamp(sp, 0, 1)); const y = Math.max(0, S.y);
      cam.pos[0] = S.x * .62; S._cy = damp(S._cy || 0, y, 6, dt); cam.pos[1] = 4.3 + S._cy * .55; cam.pos[2] = back; cam.target[0] = S.x * .72; cam.target[1] = 1.35 + S._cy * .7; cam.target[2] = -7; if (S.dead) { cam.pos[1] = damp(cam.pos[1], 3.4, 2, dt); }
    }
  };
}

export default function install(G, at) {
  defineGame(G, { id: 'runner', title: 'packet runner', blurb: 'you are a packet. deliver yourself from the home server to a browser before something eats you.', ...at, fmt: (v) => v.toLocaleString('en-GB'), buttons: [{ action: 'use', label: 'slide' }],
    how: (t) => t ? ['swipe left or right to change lane', 'swipe up or tap to jump, swipe down to slide', 'a padlock forgives one mistake'] : ['left and right change lane', 'up or space jumps, down slides', 'a padlock forgives one mistake'], build });
}
