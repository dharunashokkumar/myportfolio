/* deco.js: the kit every walk-in building is made with. coastal deco: smooth pastel walls, rounded corners,
   thin white ledges, tall bronze-framed glass, doors that slide open when you walk up, and a real lit room behind them.

   const B = building(G, { id, x, z, yaw, w, d, name, wall, accent, ... });     // x, z: middle of the footprint. the front is +z
   ... add furniture to B.in (y 0 is the floor inside) and anything outdoors to B.g (y 0 is the ground) ...
   B.done();                                                                      // bake it. nothing can be added after

   everything that is the same in all of them lives here on purpose, so the island reads as one town. */
import { damp, clamp, hex } from './engine.js';
import { makePerson, animatePerson } from './people.js';

const { PI } = Math;
export const T = {        // one palette. buildings differ by wall and accent, never by trim, frame or floor
  trim: '#f4ecdc', frame: '#4a3f36', sill: '#d9cfbd', cap: '#fff8ea', floor: '#d8cfbf', inner: '#f0e7d6', wood: '#a87c52', wood2: '#7d5839', oak: '#c39867', brass: '#c9a45a', dark: '#3a3d40', steel: '#8b9498', soil: '#5f4a38', leaf: '#6f9a4a', warm: '#ffdcae',
  // walls: warm and pale. accents: one each, a step deeper
  shell: '#f0d3c0', sand: '#ecd9b4', mint: '#c3dcc8', sky: '#bcd6de', lilac: '#d6cbe0', butter: '#f0dea2', bone: '#eee5d3', coral: '#e8a88f',
  terracotta: '#c0694c', teal: '#3f8a88', navy: '#3f6480', olive: '#7c8f55', plum: '#7d6190', gold: '#c4943a', rust: '#a8553a', forest: '#4a7a5c'
};
const mt = (mat, o) => ({ mat, ...o });
const mix = (a, b, k) => { const p = hex(a), q = hex(b); return p.map((v, i) => v + (q[i] - v) * k); };

/* one update for every building: doors, lamps, people behind the desks, and which room the player is in */
function hub(G) {
  if (G.town) return G.town; const all = [], P = () => G.player; G.town = { all, at: (x, z) => all.find((b) => b.holds(x, z)) || null }; G.inside = null;
  G.on('update', (dt) => {
    const p = P(); if (!p) return; const night = G.env ? G.env.night : 0; let now = null;
    for (const b of all) {
      const dx = p.x - b.x, dz = p.z - b.z, far = Math.hypot(dx, dz) - b.reach; const lit = far < 26; for (const l of b.lamps) { l.on = lit; l.i = l.base * (1 - .62 * night); } if (far > 45) continue;
      if (b.holds(p.x, p.z) && p.y < b.y + b.h) now = b;
      for (const q of b.doors) {
        const l = b.local(p.x, p.z), want = !p.vehicle && Math.abs(l.x - q.x) < q.w / 2 + 1.6 && Math.abs(l.z - q.z) < 3.4 ? 1 : 0; if (want !== q.want) { q.want = want; if (G.playing && far < 12) G.audio.play('slide', { v: .16, p: want ? 1.25 : 1.05 }); }
        q.t = damp(q.t, want, want ? 7 : 4, dt); if (Math.abs(q.t - want) < .002) q.t = want; q.hit.on = q.t < .55; const s = q.w / 4 + q.t * (q.w / 2 - .1); q.l.x = q.x - s; q.r.x = q.x + s;
      }
      for (const f of b.staff) {
        const w = f.p, d = Math.hypot(p.x - f.x, p.z - f.z), to = Math.atan2(p.x - f.x, p.z - f.z), off = Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)); f.hi -= dt; if (d < 4.5 && f.hi < -14 && now === b) { f.hi = 1.7; } w.pose = f.pose || (f.hi > 0 ? 'wave' : null);
        animatePerson(w, dt, 0, true, 0); w.neck.ry = damp(w.neck.ry, d < 7 ? clamp(off, -1.1, 1.1) : 0, 5, dt);
      }
    }
    if (now !== G.inside) { const was = G.inside; G.inside = now; G.emit('inside', now, was); }
  });
  return G.town;
}

/* a slab with two rounded front corners: ledges, roofs, canopies. y is its underside */
function slab(g, w, d, r, h, c, y, o = {}) {
  const m = mt(o.mat || 'stucco', { solid: o.solid || false }), z = o.z || 0, x = o.x || 0;
  g.box(w - 2 * r, h, d - .02, c, x, y + h / 2, z - .01, m); g.box(w, h, d - r, c, x, y + h / 2, z - r / 2, m); for (const s of [-1, 1]) g.cyl(r, h, c, x + s * (w / 2 - r), y + h / 2, z + d / 2 - r, { mat: m.mat });
}
/* something solid with nothing to look at. w x d on the group's axes, heights in world metres. the camera sees through it */
export function block(g, x, z, w, d, y0, y1, ry = 0) { g.box(.01, .01, .01, T.trim, x, .02, z, { ry, solid: { hw: w / 2, hd: d / 2, y0, y1, ghost: true } }); }
/* a pane you can see through: two faint quads, one for each side. faces +z of its group */
export function pane(g, w, h, x, y, z, o = {}) {
  const draw = (c, W, H) => { c.fillStyle = 'rgba(196,226,232,.10)'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.13)'; for (const [a, b] of [[.12, .16], [.36, .05], [.74, .09]]) { c.beginPath(); c.moveTo(W * a, H); c.lineTo(W * (a + b), H); c.lineTo(W * (a + b + .3), 0); c.lineTo(W * (a + .3), 0); c.fill(); } };
  for (const s of [0, PI]) g.paint(96, 128, draw, { w, h, x, y, z: z + (s ? -.012 : .012), ry: s, key: 'deco|pane', ...o });
}

export function building(G, o) {
  const H = o.h || 4.4, w = o.w, d = o.d, y0 = o.y ?? 2, FY = .14, r = o.r ?? .8, tk = .3, wall = o.wall || T.bone, acc = o.accent || T.teal, inner = o.inner || T.inner, up = o.floors ?? 1, UH = o.uh || 3.3;
  const g = new G.Group(o.x, y0, o.z, o.yaw || 0), inn = g.group(0, FY, 0), cs = Math.cos(o.yaw || 0), sn = Math.sin(o.yaw || 0), S = G.scene;
  const world = (x, z) => ({ x: o.x + x * cs + z * sn, z: o.z - x * sn + z * cs }), local = (x, z) => { const a = x - o.x, b = z - o.z; return { x: a * cs - b * sn, z: a * sn + b * cs }; };
  const B = { id: o.id, name: o.name, G, g, in: inn, w, d, h: H, x: o.x, y: y0, z: o.z, yaw: o.yaw || 0, reach: Math.hypot(w, d) / 2, doors: [], lamps: [], staff: [], world, local, accent: acc, wall, floorY: y0 + FY, room: { x0: -w / 2 + tk, x1: w / 2 - tk, z0: -d / 2 + tk, z1: d / 2 - tk, h: H - FY } };
  B.holds = (x, z, pad = 0) => { const l = local(x, z); return Math.abs(l.x) < w / 2 - tk + pad && Math.abs(l.z) < d / 2 - tk + pad; };
  hub(G).all.push(B);

  // ---- the floor, and a stone apron in front ------------------------------------------------------------
  g.box(w - .1, .3, d - .1, o.floor || T.floor, 0, FY - .15, 0, mt('terrazzo', { solid: { y0: y0 - 3 } }));
  const door = { x: 0, w: 3, h: 3, ...o.door }, ap = o.apron ?? 2.2;
  if (ap) { slab(g, door.w + 3.4, ap + .6, .7, .1, T.sill, 0, { mat: 'concrete', z: d / 2 + ap / 2 - .3, x: door.x }); g.box(door.w + .1, .16, .9, acc, door.x, .04, d / 2 + .2, mt('stone')); }
  g.box(door.w - .3, .03, 1.7, mix(acc, '#2a2826', .62), door.x, FY + .012, d / 2 - 1.3, mt('fabric'));                  // the mat

  // ---- walls. a run is one side of the building with holes in it. holes: { x, w, y0, y1, bars } --------------
  const foot = mix(wall, '#6f6456', .42), wallM = mt(o.wm || 'stucco'), solid = { ...wallM, solid: true };
  function run(q, len, holes, front) {
    holes = holes.filter((a) => a.w > .2).sort((a, b) => a.x - b.x); let x = -len / 2;
    const seg = (a, b, y, h) => { if (b - a > .02 && h > .02) { q.box(b - a, h, tk - .06, wall, (a + b) / 2, y + h / 2, .03, solid); if (!y && h > .3) q.box(b - a, .3, .08, foot, (a + b) / 2, .15, tk / 2 + .02, mt('concrete')); q.box(b - a, h, .06, inner, (a + b) / 2, y + h / 2, -tk / 2 + .03, mt('stucco')); } };
    for (const a of holes) {
      seg(x, a.x - a.w / 2, 0, H); seg(a.x - a.w / 2, a.x + a.w / 2, 0, a.y0); seg(a.x - a.w / 2, a.x + a.w / 2, a.y1, H - a.y1); x = a.x + a.w / 2; const h = a.y1 - a.y0, cy = (a.y0 + a.y1) / 2, F = mt('metal'); if (a.open) continue;
      for (const s of [-1, 1]) q.box(.1, h, .18, T.frame, a.x + s * (a.w / 2 - .05), cy, 0, F); q.box(a.w, .1, .18, T.frame, a.x, a.y1 - .05, 0, F); if (!a.door) { q.box(a.w, .1, .18, T.frame, a.x, a.y0 + .05, 0, F); q.box(a.w + .2, .1, .46, T.sill, a.x, a.y0 - .05, .06, mt('concrete')); }
      if (!a.door) { const n = a.bars ?? Math.max(1, Math.round(a.w / 1.5)); for (let i = 1; i < n; i++) q.box(.06, h, .12, T.frame, a.x - a.w / 2 + a.w * i / n, cy, 0, F); if (h > 1.8) q.box(a.w, .05, .1, T.frame, a.x, a.y1 - .62, 0, F); pane(q, a.w, h, a.x, cy, 0); block(q, a.x, 0, a.w, .2, y0 + a.y0 - .2, y0 + a.y1); }
    }
    seg(x, len / 2, 0, H); if (front) return; q.box(len, .22, .05, T.sill, 0, FY + .11, -tk / 2 - .02, mt('wood'));
  }
  const gy1 = o.glass?.y1 ?? 3.2, gy0 = o.glass?.y0 ?? .5, fl = w - 2 * r, side = (L, k, n) => k === 'glass' ? [{ x: 0, w: L - 2.2, y0: gy0, y1: gy1 }] : Array.isArray(k) ? k : k === 'windows' ? Array.from({ length: n || Math.max(1, Math.floor(L / 3)) }, (_, i, N = n || Math.max(1, Math.floor(L / 3))) => ({ x: (i + .5 - N / 2) * L / N, w: 1.5, y0: 1, y1: gy1 })) : [];
  { // the front: glass from pier to pier, the way in wherever the plan puts it
    const pl = .62, a0 = -fl / 2 + .15, a1 = door.x - door.w / 2 - pl, b0 = door.x + door.w / 2 + pl, b1 = fl / 2 - .15, holes = [{ x: door.x, w: door.w, y0: 0, y1: door.h, door: true }]; if (o.front !== 'solid') { if (a1 - a0 > .9) holes.push({ x: (a0 + a1) / 2, w: a1 - a0, y0: gy0, y1: gy1 }); if (b1 - b0 > .9) holes.push({ x: (b0 + b1) / 2, w: b1 - b0, y0: gy0, y1: gy1 }); }
    run(g.group(0, 0, d / 2 - tk / 2), fl, holes, true);
  }
  run(g.group(0, 0, -d / 2 + tk / 2, PI), w, side(w, o.back)); run(g.group(-w / 2 + tk / 2, 0, -r / 2, -PI / 2), d - r, side(d - r, o.left)); run(g.group(w / 2 - tk / 2, 0, -r / 2, PI / 2), d - r, side(d - r, o.right));
  for (const s of [-1, 1]) { g.cyl(r, H, wall, s * (w / 2 - r), H / 2, d / 2 - r, solid); g.cyl(r + .05, .3, foot, s * (w / 2 - r), .15, d / 2 - r, mt('concrete')); }
  g.box(w - .7, .1, d - .7, inner, 0, H - .05, 0, mt('stucco'));                                          // the ceiling

  // ---- above: one or more storeys of window bands under thin ledges ------------------------------------------
  const top = H + up * UH, W2 = o.setback || 0; slab(g, w + .5, d + .5, r + .25, .26, T.trim, H - .1, { mat: 'stucco' });
  if (up) {
    slab(g, w - W2, d - W2 / 2, r, up * UH, wall, H, { solid: true, z: -W2 / 4, mat: o.wm }); const FZ = d / 2 - W2 / 2;
    for (let f = 0; f < up; f++) {
      const y = H + f * UH, wy = y + UH * .52, wh = UH * .48; slab(g, w - W2 + .56, d - W2 / 2 + .56, r + .28, .16, T.trim, y + UH - .5, { mat: 'stucco', z: -W2 / 4 });
      const band = (q, L) => { const n = Math.max(1, Math.round(L / 2.3)), u = L / n; for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * u; q.box(u - .5, wh, .06, '#e8c98c', x, wy, 0, mt('glass', { glow: .9 })); q.box(u - .4, .07, .16, T.trim, x, wy - wh / 2, .04, mt('paint')); q.box(u - .4, .06, .1, T.frame, x, wy + wh / 2, .02, mt('metal')); for (const s of [-1, 0, 1]) q.box(.05, wh, .1, T.frame, x + s * (u / 2 - .25), wy, .02, mt('metal')); } };
      band(g.group(0, 0, FZ + .01), fl - W2 - .2); if (o.sides !== false) { band(g.group(-w / 2 + W2 / 2 - .01, 0, -r / 2 - W2 / 4, -PI / 2), d - r - W2 / 2 - .6); band(g.group(w / 2 - W2 / 2 + .01, 0, -r / 2 - W2 / 4, PI / 2), d - r - W2 / 2 - .6); }
    }
  } else g.box(w - .3, .3, d - .3, wall, 0, H + .1, 0, solid);
  // the parapet, and a stepped crest over the door
  { const e = w - W2, k = d - W2 / 2; slab(g, e + .1, k + .1, r + .05, .5, wall, top, { z: -W2 / 4, mat: o.wm }); slab(g, e + .36, k + .36, r + .18, .14, T.trim, top + .46, { mat: 'stucco', z: -W2 / 4 }); const cz = d / 2 - W2 / 2, st = o.crest ?? 1;
    if (st) { for (let i = 0; i < 3; i++) g.box(door.w + 1.5 - i * 1.15, .55 + i * .42 * st, .5 - i * .06, i === 1 ? acc : wall, door.x, top + .5 + (.55 + i * .42 * st) / 2, cz - .12 + i * .06, wallM); for (const s of [-1, 0, 1]) g.box(.1, up * UH * .92 + 1, .1, T.trim, door.x + s * .34, top + .5 - up * UH * .46, cz + .06, mt('concrete')); } }

  // ---- the way in: two fluted piers, a rounded canopy with the name on it, a line of light ------------------------
  const cz = d / 2, cw = door.w + 2, cd = o.canopy ?? 1.7, cy = door.h + .16;
  for (const s of [-1, 1]) { const x = door.x + s * (door.w / 2 + .31); g.box(.62, H - .1, .5, acc, x, H / 2, cz + .02, mt('stucco', { solid: true })); for (const k of [-1, 0, 1]) g.cyl(.075, H - .5, mix(acc, '#ffffff', .16), x + k * .19, H / 2 - .1, cz + .27, mt('stucco')); }
  slab(g, cw, cd + .5, .75, .5, acc, cy, { z: cz + cd / 2 - .25, x: door.x, mat: 'stucco' }); slab(g, cw + .16, cd + .58, .8, .08, T.trim, cy + .48, { z: cz + cd / 2 - .25, x: door.x, mat: 'stucco' }); slab(g, cw - .12, cd + .4, .7, .05, T.warm, cy - .04, { z: cz + cd / 2 - .25, x: door.x, mat: 'flat' }); g.parts[g.parts.length - 1].glow = 0;
  for (const s of [-1, 0, 1]) g.cyl(.11, .03, '#fff0cf', door.x + s * door.w * .33, cy - .06, cz + cd * .5, mt('flat', { glow: 1, e: .5 }));
  { const t = String(o.name || ''), size = Math.min(o.signSize || .74, (cw + 2) / Math.max(4, t.length) * 1.75), q = g.group(door.x, cy + .92, cz + cd - .5); const p = q.text(t, { size, px: 64, color: '#fff3dc', z: .1, y: size * .52, glow: 1, e: .42, pad: .08 }); q.box(p.w + .2, .05, .12, T.brass, 0, -.03, 0, mt('metal')); for (const s of [-1, 0, 1]) q.cyl(.03, .42, T.brass, s * p.w * .4, -.2, 0, mt('metal')); q.box(p.w + .34, size * 1.24, .07, mix(acc, '#1f1c1a', .55), 0, size * .55 + .03, .03, mt('paint')); B.sign = p; }
  if (o.fin) { const s = o.fin === 'left' ? -1 : 1, x = s * (w / 2 - r - .1), fh = Math.max(3.4, up * UH + 1.4), t = [...String(o.short || o.name)].join('\n'), n = t.split('\n').length, sz = Math.min(.62, (fh - .7) / n / 1.3), q = g.group(x, H + .3 + fh / 2, cz + .75); q.soft(.34, fh, 1.25, acc, 0, 0, 0, mt('stucco', { round: .5 })); q.soft(.2, fh + .24, 1.42, T.trim, 0, 0, -.02, mt('concrete', { round: .5 })); for (const e of [-1, 1]) q.text(t, { size: sz, px: 40, color: '#fff3dc', x: e * .185, ry: e * PI / 2, glow: 1, e: .15 }); q.box(.36, fh - .5, .05, '#ffd9a0', 0, 0, .66, mt('flat', { glow: 1, e: .3 })); }
  { // the doors themselves: two leaves of glass on a rail
    const m = S.add(new G.Group(o.x, y0, o.z, o.yaw || 0)); m.cull = 6; const leaf = (s) => { const q = m.group(door.x + s * door.w / 4, FY, cz - tk / 2 + .02 + s * .035), lw = door.w / 2 - .02, h = door.h - FY - .1; for (const e of [-1, 1]) q.box(.09, h, .07, T.frame, e * (lw / 2 - .045), h / 2, 0, mt('metal')); for (const y of [.09, h - .05]) q.box(lw, y < 1 ? .18 : .1, .07, T.frame, 0, y, 0, mt('metal')); pane(q, lw - .16, h - .2, 0, h / 2, 0); q.cyl(.022, 1.1, T.brass, -s * (lw / 2 - .17), 1.1, .07, mt('metal')); q.cyl(.022, 1.1, T.brass, -s * (lw / 2 - .17), 1.1, -.07, mt('metal')); return q; };
    const p = world(door.x, cz - tk / 2), hit = G.phys.add({ x: p.x, z: p.z, hw: door.w / 2, hd: .12, yaw: o.yaw || 0, y0: y0 - 1, y1: y0 + door.h, tag: 'door' }); B.doors.push({ x: door.x, z: cz - tk / 2, w: door.w, t: 0, want: 0, l: leaf(-1), r: leaf(1), hit, m });
  }
  B.front = world(door.x, cz + Math.max(1.6, ap * .8)); B.mid = world(door.x, cz - 2.2); B.face = (o.yaw || 0) + PI;       // where you stand before going in, just inside, and which way you look

  // ---- what you can ask it for ---------------------------------------------------------------------------------------
  /* a lamp that is always on while you are near. x, y, z inside */
  B.lamp = (x, y, z, r = 10, i = 2.6, c = '#ffe0b4') => { const p = world(x, z), l = { x: p.x, y: y0 + FY + y, z: p.z, r, i, base: i, c, night: false, on: false }; S.lights.push(l); B.lamps.push(l); return l; };
  /* round lights sunk in the ceiling. they only glow, B.lamp does the lighting */
  B.downlights = (list) => { for (const [x, z] of list) { inn.cyl(.2, .05, T.trim, x, H - FY - .12, z, mt('paint')); inn.cyl(.15, .03, '#fff1d6', x, H - FY - .15, z, mt('flat', { e: .8 })); } };
  /* something to press e at. x, z inside; dot is how high above the floor the marker floats */
  B.spot = (s) => { const p = world(s.x, s.z), t = s.look ? world(s.look[0], s.look[1]) : p, inn = Math.abs(s.x) < w / 2 - tk && Math.abs(s.z) < d / 2 - tk; return G.addInteract({ x: p.x, y: y0 + FY + (s.y || 0), z: p.z, r: s.r || 1.9, label: s.label, use: s.use, when: s.when, kind: s.kind || 'read', dot: [t.x, y0 + FY + (s.dot ?? 1.5), t.z], b: inn ? B : null }); };
  /* the building on the map and in the route finder. the pin is the door, not the middle of the roof */
  B.landmark = (l) => { G.landmarks = G.landmarks || []; const e = { id: o.id, name: o.name, x: B.front.x, z: B.front.z, y: y0, at: [B.front.x, B.front.z], yaw: B.face, door: true, b: B, accent: acc, ...l }; G.landmarks.push(e); return e; };
  /* a moving group in the same coordinates as B.in */
  B.moving = (cull = 12) => { const q = S.add(new G.Group(o.x, y0 + FY, o.z, o.yaw || 0)); q.cull = cull; return q; };
  /* somebody behind a desk. they look at you, wave once, and talk: lines is a list of short scripts */
  B.person = (s) => { const p = makePerson({ head: 'plain', shirt: s.shirt || acc, legs: s.legs || '#4d5560', hair: s.hair || '#2f2a28', skin: s.skin || '#a9714d', long: true, tuck: true, ...s.look }), c = world(s.x, s.z), yaw = (o.yaw || 0) + (s.ry || 0); p.cull = 2; S.add(p); p.at(c.x, y0 + FY + (s.y || 0), c.z, yaw); const f = { p, x: c.x, z: c.z, yaw, hi: -20, n: 0, pose: s.pose }; B.staff.push(f); G.phys.add({ kind: 'cyl', x: c.x, z: c.z, r: .3, y0, y1: y0 + 1.9, ghost: true });
    const at = s.from || [s.x + Math.sin(s.ry || 0) * 1.7, s.z + Math.cos(s.ry || 0) * 1.7]; B.spot({ x: at[0], z: at[1], r: s.r || 1.7, look: [s.x, s.z], dot: 2.15, kind: 'talk', label: s.label || 'talk to ' + s.name, use: () => { const L = s.lines[f.n++ % s.lines.length]; G.audio.play('pop', { v: .5 }); G.ui.dialog({ name: s.name, lines: L, choices: s.choices ? s.choices() : undefined }); } }); return f; };
  B.done = () => { S.addStatic(g); return B; };
  return B;
}

/* ---- furniture. every piece takes the group first, stands on y 0 of it, and is solid unless it is thin ------------------ */
/* a reception desk: curved ends, a fluted front in the accent, a stone top. its public side faces +z */
export function desk(g, x, z, ry = 0, w = 3.4, c = T.wood, o = {}) { const q = g.group(x, 0, z, ry); q.soft(w, 1.02, .8, c, 0, .53, 0, mt('wood', { round: .9, solid: { hw: w / 2, hd: .42, ghost: true } })); const n = Math.round((w - .8) / .16); for (let i = 0; i < n; i++) q.cyl(.05, .84, mix(o.slat ? o.slat : '#8a6240', '#ffffff', .05), -(w - .8) / 2 + (i + .5) * (w - .8) / n, .5, .39, mt('wood')); q.soft(w + .16, .08, .98, '#efe8da', 0, 1.08, 0, mt('terrazzo', { round: .9 })); q.soft(w - .2, .1, .66, T.dark, 0, .06, .02, mt('paint', { round: .8 })); lampOn(q, w / 2 - .5, 1.12, -.08); return q; }
export function lampOn(g, x, y, z, c = T.brass) { g.cyl(.1, .03, c, x, y + .015, z, mt('metal')); g.cyl(.014, .3, c, x, y + .17, z, mt('metal')); g.part('cone', .3, .2, .3, '#f3e3c2', x, y + .4, z, mt('fabric', { glow: 1, e: .45 })); }
/* a plinth for one object, with a small brass plate. the object goes at y o.h (default 1) */
export function plinth(g, x, z, w = 1, d = w, o = {}) { const h = o.h ?? 1, q = g.group(x, 0, z, o.ry || 0); q.box(w, h - .08, d, o.c || '#efe8da', 0, h / 2 - .04, 0, mt('stucco', { solid: { ghost: true } })); q.box(w + .1, .08, d + .1, o.top || T.trim, 0, h - .04, 0, mt('terrazzo')); q.box(w - .1, .08, d - .1, T.dark, 0, .04, 0, mt('paint')); if (o.label) { const p = q.text(o.label, { size: o.size || .13, px: 40, color: '#3b2f20', y: h * .62, z: d / 2 + .032, pad: .3 }); q.box(Math.min(w - .1, p.w + .06), p.h + .03, .02, T.brass, 0, h * .62, d / 2 + .012, mt('metal')); } return q; }
/* a picture or a panel on a wall. it faces +z of ry. draw is (ctx, w, h) on a canvas of pw x ph */
export function framed(g, x, y, z, ry, w, h, pw, ph, draw, o = {}) { const q = g.group(x, y, z, ry); q.box(w + .14, h + .14, .06, o.frame || T.frame, 0, 0, .03, mt(o.fm || 'wood')); const p = q.paint(pw, ph, draw, { w, h, z: .066, key: o.key || null, glow: o.glow || 0, e: o.e || 0 }); if (o.lamp) { q.box(w * .5, .05, .09, T.brass, 0, h / 2 + .2, .2, mt('metal', { glow: .4 })); q.cyl(.012, .2, T.brass, 0, h / 2 + .16, .12, mt('metal', { rx: PI / 2 })); } return p; }
/* a lit screen on a wall: dark, thin, no bezel to speak of. returns the painted part (repaint() if live) */
export function display(g, x, y, z, ry, w, h, pw, ph, draw, o = {}) { const q = g.group(x, y, z, ry); q.box(w + .08, h + .08, .07, '#26282b', 0, 0, .035, mt('metal')); return q.paint(pw, ph, draw, { w, h, z: .075, glow: .5, e: .55, key: o.key || null }); }
export function sofa(g, x, z, ry = 0, w = 2.2, c = T.teal) { const q = g.group(x, 0, z, ry), F = (r) => mt('fabric', { round: r }); q.soft(w, .3, .9, c, 0, .28, 0, { ...F(.5), solid: { hw: w / 2, hd: .45, ghost: true } }); const n = Math.max(1, Math.round(w / .8)); for (let i = 0; i < n; i++) q.soft((w - .3) / n - .02, .2, .72, mix(c, '#ffffff', .08), -(w - .3) / 2 + (i + .5) * (w - .3) / n, .5, .07, F(.7)); q.soft(w, .62, .24, c, 0, .6, -.36, F(.7)); for (const s of [-1, 1]) q.soft(.2, .42, .9, c, s * (w / 2 - .06), .5, 0, F(.8)); for (const s of [-1, 1]) for (const e of [-1, 1]) q.cyl(.025, .16, T.wood2, s * (w / 2 - .16), .07, e * .34, mt('wood')); return q; }
export function chair(g, x, z, ry = 0, c = T.terracotta) { const q = g.group(x, 0, z, ry); q.soft(.56, .1, .54, c, 0, .46, 0, mt('fabric', { round: .8, solid: { ghost: true } })); q.soft(.54, .5, .1, c, 0, .78, -.26, mt('fabric', { round: .9, rx: -.12 })); for (const s of [-1, 1]) for (const e of [-1, 1]) q.cyl(.02, .44, T.wood2, s * .2, .22, e * .19, mt('wood', { rx: e * .12, rz: -s * .12 })); return q; }
export function table(g, x, z, r = .5, h = .45, c = T.oak) { g.cyl(r, .05, c, x, h, z, mt('wood', { solid: { ghost: true } })); g.cyl(.05, h, T.dark, x, h / 2, z, mt('metal')); g.cyl(r * .55, .03, T.dark, x, .02, z, mt('metal')); }
export function rug(g, x, z, w, d, c = T.teal, ry = 0) { const q = g.group(x, 0, z, ry); q.box(w, .02, d, mix(c, T.trim, .55), 0, .012, 0, mt('fabric')); q.box(w - .3, .022, d - .3, c, 0, .014, 0, mt('fabric')); q.box(w - .5, .024, d - .5, mix(c, T.trim, .25), 0, .015, 0, mt('fabric')); }
/* a big indoor plant in a round pot */
export function plant(g, x, z, s = 1, c = T.trim) { g.cyl(.27 * s, .5 * s, c, x, .25 * s, z, mt('stucco', { solid: { ghost: true } })); g.cyl(.24 * s, .02, T.soil, x, .505 * s, z, mt('soil')); g.part('limb', .06 * s, 1.1 * s, .06 * s, T.wood2, x, 1 * s, z, mt('bark')); for (let i = 0; i < 8; i++) g.part('frond', .5 * s, .9 * s, 1.2 * s, ['#6f9a45', '#5f8c45', '#7fa84e'][i % 3], x, (.95 + (i % 3) * .22) * s, z, { ry: i * 2.4, rx: [-.75, -.3, -1.05][i % 3], sway: .012 }); }
/* a pendant lamp. y is the height of the shade above the floor, top the ceiling height */
export function pendant(g, x, y, z, top, c = T.brass, r = .32) { g.cyl(.01, top - y, T.dark, x, (top + y) / 2, z, mt('rubber')); g.part('cone', r * 2, r * 1.1, r * 2, c, x, y, z, mt('metal')); g.sphere(r * .42, '#fff0d0', x, y - r * .5, z, mt('flat', { glow: .3, e: .85 })); }
/* open shelves with books or whatever `fill(group, x, y, width, height, row)` puts there. back to the wall at -z */
export function shelves(g, x, z, ry, w, h, rows, fill, c = T.wood) { const q = g.group(x, 0, z, ry); q.box(w, h, .04, mix(c, '#2a211a', .35), 0, h / 2, -.17, mt('wood', { solid: { hd: .22, ghost: true } })); for (const s of [-1, 1]) q.box(.06, h, .4, c, s * (w / 2), h / 2, 0, mt('wood')); for (let i = 0; i <= rows; i++) { q.box(w, .05, .4, c, 0, .03 + i * (h - .06) / rows, 0, mt('wood')); if (fill && i < rows) fill(q, 0, .055 + i * (h - .06) / rows, w - .1, (h - .06) / rows - .06, i); } return q; }
const SPINE = ['#7d3b32', '#35566b', '#4c6847', '#b08a3e', '#5f4d78', '#8a6a4a', '#d8cbb0', '#3f6f74', '#a8553a'];
export function books(q, x, y, w, h, seed = 0) { let p = -w / 2, i = seed * 7; const f = (n) => { const v = Math.sin(n * 91.7 + seed * 13.1) * 43758.5; return v - Math.floor(v); }; while (p < w / 2 - .06) { const t = Math.min(.05 + f(++i) * .08, w / 2 - p), H = h * (.62 + f(i + .5) * .34); if (f(i + .2) > .08) q.box(t - .006, H, .24, SPINE[Math.floor(f(i + .8) * SPINE.length)], x + p + t / 2, y + H / 2, 0, mt('fabric')); p += t; } }
/* big raised letters on a wall */
export function letters(g, s, x, y, z, ry = 0, size = .5, c = '#4a3f36', o = {}) { const q = g.group(x, y, z, ry); return q.text(s, { size, px: o.px || 48, color: c, z: .02, ...o }); }
/* brass posts and a rope. pts: [[x, z], ...] */
export function ropes(g, pts, c = '#8d3a3a') { pts.forEach(([x, z], i) => { g.cyl(.15, .04, T.brass, x, .02, z, mt('metal')); g.cyl(.025, .92, T.brass, x, .46, z, mt('metal', { solid: { r: .08, ghost: true } })); g.sphere(.05, T.brass, x, .95, z, mt('metal')); const n = pts[i + 1]; if (!n) return; for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1) / 6, s = (t) => .84 - Math.sin(t * PI) * .16, L = Math.hypot(n[0] - x, n[1] - z) / 6, dy = s(b) - s(a); g.part('bPipe', .045, .045, Math.hypot(L, dy) + .02, c, x + (n[0] - x) * (a + b) / 2, (s(a) + s(b)) / 2, z + (n[1] - z) * (a + b) / 2, mt('fabric', { ry: Math.atan2(n[0] - x, n[1] - z), rx: -Math.atan2(dy, L) })); } }); }

/* ---- outdoors -------------------------------------------------------------------------------------------------------- */
/* clean paving in big slabs with a border. x0..x1, z0..z1 in the group. c2 is the border */
export function pave(g, x0, x1, z0, z1, o = {}) { const s = o.s || 1.9, w = x1 - x0, d = z1 - z0, nx = Math.max(1, Math.round(w / s)), nz = Math.max(1, Math.round(d / s)), y = o.y ?? 0; g.box(w + .5, .12, d + .5, o.c2 || '#b9ad98', (x0 + x1) / 2, y - .01, (z0 + z1) / 2, mt('concrete', { solid: { ghost: true } })); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.box(w / nx - .04, .12, d / nz - .04, mix(o.c || '#d9cfbc', '#b7ab96', ((i * 7 + j * 13) % 5) * .07), x0 + (i + .5) * w / nx, y + .012, z0 + (j + .5) * d / nz, mt('concrete')); }
/* a tall coast palm */
export function palm(g, x, z, h = 6, lean = .06) { const n = 6; let px = x, py = -.1, pz = z, a = x * 3.1 + z; const dx = Math.sin(a) * lean, dz = Math.cos(a) * lean; for (let i = 0; i < n; i++) { const L = h / n, k = i / n, r = .34 - k * .16; g.part('trunk', r, L * 1.12, r, '#9c8464', px + dx * L * k, py + L / 2, pz + dz * L * k, mt('bark', { rx: dz * k * 1.6, rz: -dx * k * 1.6 })); px += dx * L * (k + .2) * 1.6; pz += dz * L * (k + .2) * 1.6; py += L; } g.box(.01, .01, .01, '#9c8464', x, 1, z, { solid: { kind: 'cyl', r: .24, ghost: true } }); for (let i = 0; i < 13; i++) { const u = i % 3; g.part('frond', 1.1, [1.5, 1.2, 1.7][u], [2.4, 2.6, 2.2][u], ['#6f9a45', '#7fa84e', '#628c42'][u], px, py, pz, { ry: i / 13 * PI * 2.04, rx: [-.12, .28, -.52][u], sway: .05 }); } for (let i = 0; i < 3; i++) g.sphere(.12, '#7b5a3a', px + Math.sin(i * 2.1) * .17, py - .2, pz + Math.cos(i * 2.1) * .17, mt('bark')); }
/* a low planter with a hedge or flowers. never in front of a door */
export function hedge(g, x, z, w, ry = 0, o = {}) { const q = g.group(x, 0, z, ry), h = o.h || .5; q.soft(w, h, .8, o.c || T.trim, 0, h / 2, 0, mt('concrete', { round: .5, solid: { hw: w / 2, hd: .4, ghost: true } })); q.box(w - .16, .03, .64, T.soil, 0, h, 0, mt('soil')); const n = Math.max(2, Math.round(w / .55)); for (let i = 0; i < n; i++) q.part('leaf', .8, .6, .74, i % 3 === 1 && o.bloom ? o.bloom : ['#6f9a4a', '#5f8c45', '#7a9d48'][i % 3], -(w - .5) / 2 + i * (w - .5) / Math.max(1, n - 1), h + .24, 0, { ry: i * 1.7, sway: .015, leaf: i % 3 === 1 && o.bloom ? 'blossom' : 'broad' }); }
/* a knee-high bollard light for the edge of a path */
export function bollard(g, x, z) { g.cyl(.09, .72, T.dark, x, .36, z, mt('metal', { solid: { r: .1, ghost: true } })); g.cyl(.092, .1, '#ffe2ab', x, .62, z, mt('flat', { glow: 1, e: .2 })); g.cyl(.11, .05, T.dark, x, .74, z, mt('metal')); }
export { slab, mix, mt };
