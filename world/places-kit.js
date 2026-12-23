/* places-kit.js: small parts for places.js. shapes that start with a b (bPost, bLant, bPipe...) are made in shapes-build.js. */
import { clamp, lerp } from './engine.js';

const PEACH = '#e6b078', CARD = '#cf9f68', CARD2 = '#b98750', TAPE = '#e3c594', STONE = '#c6bba8', STONE2 = '#d8cdb9', IRON = '#3f474a', STEEL = '#8b9498', BRASS = '#c9a352';
const { PI } = Math, GHOST = { ghost: true };          // solid to the player, invisible to the camera
const m = (mat, o) => o ? { ...o, mat } : { mat };

/* ---- small things used all over ---------------------------------------------------- */
function lantern(g, x, y, z, s = 1, c = IRON) { g.part('bLantF', .46 * s, .74 * s, .46 * s, c, x, y, z, m('paint')); g.part('bLant', .36 * s, .40 * s, .36 * s, '#ffe3ad', x, y - .06 * s, z, m('paint', { glow: 1, e: .12 })); }
function lamp(g, x, z, h = 4) { g.part('bPost', .52, h, .52, IRON, x, h / 2, z, m('paint', { solid: { ghost: true, r: .14, hw: .13, hd: .13 } })); lantern(g, x, h + .34, z); }
/* a hanging cable or rope: a sagging row of pipes */
function cable(g, a, b, sag, n, c, r = .06, mat = 'rubber') {
  const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
  for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], h = Math.hypot(dx, dz); g.part('bPipe', r * 2, r * 2, Math.hypot(h, dy) + r * .4, c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, m(mat, { ry: Math.atan2(dx, dz), rx: -Math.atan2(dy, h) })); }
  return at;
}
/* text and pictures wait in a queue and go into the shared texture tallest first, which packs far tighter */
const Q = [];
const say = (g, s, size, x, y, z, o = {}) => { const px = o.px || Math.round(clamp(size * 100, 17, 40)), h = String(s).split('\n').length * 1.3 * px; Q.push({ h, run() { const p = g.text(s, { size, x, y, z, weight: 700, ...o, px }); if (o.left) p.x += p.w / 2; } }); };

/* run the builders of one file: fill the text queue, sort it, then bake every group in `done` */
export function district(G, build) {
  const { PLACES } = G.terrain, L = G.scene.lights, near = (p, r = 70) => Math.hypot(G.player.x - p.x, G.player.z - p.z) < r;
  const base = (id) => { const p = PLACES[id]; return new G.Group(p.x, p.y ?? 2, p.z); };
  const light = (id, x, y, z, r = 12, i = 1.5, c = '#ffcf8a') => { const p = PLACES[id], l = { x: p.x + x, y: (p.y ?? 2) + y, z: p.z + z, r, i, c }; L.push(l); return l; };
  /* a spot in district coordinates where e opens something */
  const spot = (id, x, z, label, use, r = 2.6) => G.addInteract({ x: PLACES[id].x + x, y: PLACES[id].y ?? 2, z: PLACES[id].z + z, r, label, use });
  G.landmarks = G.landmarks || [];
  const landmark = (id, blurb, href, panel) => { const p = PLACES[id]; G.landmarks.push({ id, name: p.name, x: p.x, z: p.z, y: p.y ?? 2, blurb, href, panel }); };
  const open = (o) => () => G.ui.panel(o);
  const done = []; try { build({ PLACES, L, near, base, light, spot, landmark, open, done }); } catch (e) { console.error('[places]', e); }
  Q.sort((a, b) => b.h - a.h).forEach((t) => t.run()); Q.length = 0; for (const g of done) G.scene.addStatic(g);
}
export { BRASS, CARD, CARD2, GHOST, PEACH, PI, STONE, STONE2, STEEL, TAPE, cable, lamp, m, say };
