/* island.js: everything nobody built. the ground, the roads, the trees, the cove, the
   forest, the clouds and the rocks out at sea. the shape comes from terrain.js; this file
   only dresses it. all of it is placed by one seeded random, so the island is the same
   island every time. */
import { CELL, HALF, GROUND, RING, RAMP, SPOKES, PLACES, cells, cell, height, noise, onRoad, inPlace } from './terrain.js';
import { rng } from './engine.js';

const PI = Math.PI, HP = PI / 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
const GRASS = ['#b2d09a', '#b9d5a0', '#a9c992', '#c3d8a3', '#a1c38d'], SAND = ['#ecdcb4', '#f0e2be', '#e8d6aa'], WET = '#d9c79c', BED = ['#c3bd9f', '#a3b3a4', '#84a0a0'];
const STONE = ['#c0bab0', '#b4aea5', '#cbc6bb', '#aaa69f'], EARTH = '#b49a7c', SNOW = '#f3f1ea', WOOD = '#c79a6b', WOOD2 = '#b08558', WOOD3 = '#9a7450', CREAM = '#f6f1e6', INK = '#3b3835';
const LEAF = [['#9dc98b', '#aed79b'], ['#8fbf80', '#a3cf92'], ['#a9cf8c', '#bddf9f'], ['#93c294', '#a8d3a6']], PINE = [['#7ba583', '#8ab391'], ['#6f9a7c', '#7fab8a'], ['#86ac80', '#97bb90']];
const PEACH = ['#f3b87a', '#f8cc9a', '#f6bd78'], PURPLE = ['#cbb4ea', '#dccbf3', '#c0a8e2'], TAR = '#aaa39a', KERB = '#ece6d9', LINE = '#f3eee2';

export default function install(G) {
  const S = G.scene, R = rng(20261223), rnd = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];
  const crowns = [], put = (g) => { S.addStatic(g); crowns.forEach(bake); };
  /* circles nothing is planted in: the pen, the lookout and its stairs, the camp, pond, tent, boat, washing line */
  const keep = [[70, -70, 12.6], [87, -86, 4.6], [88, -79, 3.6], [-78, 82, 6.2], [-65, 88, 5.2], [-71.5, 90, 3.4], [-89.5, 88.5, 4], [-66, 71, 5]];
  const onTrail = (x, z, p) => { const r = hyp(x, z); if (r > 64 && r < 78 && Math.abs(Math.abs(x) - Math.abs(z)) / 1.414 < 1.5 + p) return true; for (const t of TRAILS) for (let i = 0; i + 1 < t.length; i++) { const [a, b] = t[i], [c, d] = t[i + 1], l = (c - a) ** 2 + (d - b) ** 2, f = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); if (hyp(x - a - (c - a) * f, z - b - (d - b) * f) < 1.3 + p) return true; } return false; };
  ground(); roads(); street(); wild(); cove(); forest(); sea(); clouds();

  // ---- the ground: 2 m cells, joined into the biggest rectangles that share a height and a tint
  function ground() {
    const g = new G.Group(), N = cells, done = new Uint8Array(N * N), at = (i) => (i + .5) * CELL - HALF;
    const tint = (i, j) => {
      const h = cell(i, j), x = at(i), z = at(j);
      if (h < 0) return 20 + Math.min(2, Math.floor(-h / .9));
      if (h < .9) return 13; if (h < GROUND) return 10 + (noise(x * .09, z * .09) > .55 ? 1 : h > 1.2 ? 2 : 0);
      if (hyp(x + 76, z + 76) < 34) { const n = noise(x * .3, z * .3); if (h >= 12 + n * 2) return 30; if (h >= 8 + n * 4) return 31 + (h + (n > .5 ? 1 : 0)) % 3; }
      const a = noise(x * .036 + 3, z * .036 + 7), b = noise(x * .11 + 31, z * .11 + 11); return a + b * .28 < .42 ? 4 : a + b * .28 < .56 ? 2 : a + b * .28 < .72 ? 0 : a + b * .3 < .9 ? 1 : 3;
    };
    const col = (t) => t >= 31 ? STONE[t - 31] : t === 30 ? SNOW : t >= 20 ? BED[t - 20] : t === 13 ? WET : t >= 10 ? SAND[t - 10] : GRASS[t];
    const K = new Int32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = cell(i, j); K[j * N + i] = h < -2.4 ? -1 : (h + 4) * 200 + tint(i, j); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = K[j * N + i]; if (k < 0 || done[j * N + i]) continue; let w = 1, d = 1;
      while (w < 12 && i + w < N && K[j * N + i + w] === k && !done[j * N + i + w]) w++;
      grow: while (d < 12 && j + d < N) { for (let q = 0; q < w; q++) if (K[(j + d) * N + i + q] !== k || done[(j + d) * N + i + q]) break grow; d++; }
      let low = 99; for (let b = -1; b <= d; b++) for (let a = -1; a <= w; a++) { if (b < 0 || b === d || a < 0 || a === w) low = Math.min(low, cell(i + a, j + b)); else done[(j + b) * N + i + a] = 1; }
      const h = cell(i, j), t = k % 100, x = i * CELL - HALF + w * CELL / 2, z = j * CELL - HALF + d * CELL / 2, W = w * CELL, D = d * CELL, o = { ink: 0 }, drop = h - low;
      if (h > GROUND && drop >= .5 && t < 31 || h === GROUND && drop > 1) {   // a cap of grass or snow on a body of stone
        const cap = t === 30 ? .5 : .34; g.box(W, cap, D, col(t), x, h - cap / 2, z, o); let y = h - cap, n = Math.round(h * 2);
        const end = low - .4; while (y > end) { const b = Math.min(y - end, drop > 3 ? 1.15 : 3); g.box(W, b, D, h < 4 && drop < 1.1 ? EARTH : STONE[n++ % 4], x, y - b / 2, z, o); y -= b; }
      } else { const b = Math.max(.4, drop + .4); g.box(W, b, D, col(t), x, h - b / 2, z, o); }
    }
    // a few stones stand proud of the big wall under the homelab
    for (let i = 0; i < 46; i++) { const side = R() < .72, x = side ? rnd(4.6, 21.5) * pick([-1, 1]) : 22.02 * pick([-1, 1]), z = side ? -77.98 : rnd(-106, -79); if (cell(Math.floor((x + (side ? 0 : Math.sign(x)) + HALF) / CELL), Math.floor((z + (side ? 1 : 0) + HALF) / CELL)) > 2.1) continue; const w = rnd(.5, 1.5), h = rnd(.35, .7); g.box(side ? w : .16, h, side ? .16 : w, pick(STONE), x + (side ? 0 : i * .0016 * Math.sign(x)), rnd(2.3, 5), z + (side ? i * .0016 : 0), { ink: .35 }); }
    // turf hanging over the edges of the cliffs, so they don't end in a ruler line
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const h = cell(i, j); if (h <= GROUND) continue; const t = K[j * N + i] % 100; if (t > 30) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const dr = h - cell(i + a, j + b); if (dr < 1 || R() < .5) continue; const x = at(i) + a * 1.02, z = at(j) + b * 1.02; if (Math.abs(x) < 4.6 && z > -80 && z < -65) continue; const w = rnd(.35, 1.1), hh = Math.min(dr * .7, rnd(.25, .7)), off = rnd(-.5, .5); g.box(a ? .1 : w, hh + .3, a ? w : .1, col(t), x + (a ? 0 : off), h - .012 - (hh + .3) / 2, z + (a ? off : 0), { ink: 0 }); }
    }
    put(g);
  }

  // ---- roads ----------------------------------------------------------------------------
  /* a band of thin boxes laid along a circle. a = 0 is south, a = pi/2 is east */
  function arc(g, r, w, h, top, c, a0, a1, len, o = { ink: 0 }) { const n = Math.max(1, Math.round((a1 - a0) * r / len)), da = (a1 - a0) / n, L = 2 * (r + w / 2) * Math.tan(da / 2) + (o.gap ? -o.gap : .01); for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * da; g.box(L, h, w, Array.isArray(c) ? c[i % c.length] : c, sin(a) * r, top - h / 2, cos(a) * r, { ...o, ry: a }); } }
  function roads() {
    const g = new G.Group(), Y = GROUND, none = { ink: 0 }, soft = { ink: .3 };
    arc(g, RING.r, RING.w, .3, Y + .055, TAR, 0, PI * 2, 4);
    for (const r of [RING.r - 4.12, RING.r + 4.12]) for (let k = 0; k < 4; k++) { const q = Math.asin(3.62 / r); arc(g, r, .26, .4, Y + .13, KERB, k * HP + q, (k + 1) * HP - q, 2.4, soft); }
    for (let i = 0; i < 96; i++) { const a = (i + .5) / 96 * PI * 2, ax = Math.abs((a + HP / 2) % HP - HP / 2) * RING.r, dg = Math.abs(a % HP - HP / 2) * RING.r; if (ax < 6 || dg < 3) continue; g.box(1.9, .05, .18, LINE, sin(a) * RING.r, Y + .06, cos(a) * RING.r, { ink: 0, ry: a }); }
    for (const s of SPOKES) {
      const v = s.x0 === s.x1, a = Math.min(v ? s.z0 : s.x0, v ? s.z1 : s.x1), b = Math.max(v ? s.z0 : s.x0, v ? s.z1 : s.x1), sg = Math.sign(a + b), north = v && sg < 0, inner = Math.abs(a + b) < 100; if (!inner && north) continue;
      const q = g.group(0, 0, 0, v ? (sg > 0 ? 0 : PI) : sg * HP), from = inner ? 12.4 : 65.6, to = inner ? 58.4 : Math.max(Math.abs(a), Math.abs(b)), L = to - from, m = (from + to) / 2;   // local z runs outwards
      q.box(7, .3, L, TAR, 0, Y + .03 - .15, m, none);
      const k0 = inner ? 13.6 : 66.1, k1 = inner ? 57.75 : to; for (const e of [-3.62, 3.62]) for (let z = k0; z < k1 - .2; z += 2.4) { const l = Math.min(2.4, k1 - z); q.box(.26, .4, l, KERB, e, Y + .13 - .2, z + l / 2, soft); }
      if (inner) { for (let z = 21; z < 51; z += 4) q.box(.18, .05, 1.9, LINE, 0, Y + .035, z, none); for (const z of [17, 53.6]) { for (let i = -3; i <= 3; i++) q.box(.5, .05, 2.5, LINE, i * .95, Y + .035, z, none); } q.box(3, .05, .3, LINE, -1.65, Y + .035, 56.6, none); }
      else for (let z = 70; z < to - 1; z += 4) q.box(.18, .05, 1.9, LINE, 0, Y + .035, z, none);
    }
    for (let k = 0; k < 4; k++) { const q = g.group(sin(HP * (k + .5)) * RING.r, 0, cos(HP * (k + .5)) * RING.r, HP * (k + .5)); for (let i = -3; i <= 3; i++) q.box(2.5, .05, .55, LINE, 0, Y + .06, i * 1.05, none); }
    // repairs and manhole covers: a road that has been used
    for (let i = 0; i < 22; i++) { const a = rnd(0, PI * 2), r = RING.r + pick([-2, 2]) + rnd(-.4, .4); if (Math.abs(a % HP - HP / 2) < .07) continue; if (i % 3) g.box(rnd(1.2, 3), .04, rnd(.8, 1.5), pick(['#a19a91', '#b2aba2']), sin(a) * r, Y + .056, cos(a) * r, { ink: 0, ry: a }); else { g.cyl(.45, .05, '#8f8a83', sin(a) * r, Y + .055, cos(a) * r, none); g.box(.55, .05, .08, '#a8a29a', sin(a) * r, Y + .065, cos(a) * r, { ink: 0, ry: a }); } }

    // the slope up to the homelab, with a stone wall either side
    const len = RAMP.z1 - RAMP.z0, hi = RAMP.y1 - RAMP.y0, mid = (RAMP.z0 + RAMP.z1) / 2, my = (RAMP.y0 + RAMP.y1) / 2, th = Math.atan2(-hi, len), sl = hyp(len, hi);
    g.wedge(7, -hi, len, '#b3aca1', 0, my, mid, none); g.box(6.9, .1, sl, TAR, 0, my, mid, { ink: 0, rx: th }); g.box(7, .3, 1.6, TAR, 0, 6.03 - .15, -78.5, none);
    for (let z = -67.6; z > -77.5; z -= 3.2) g.box(.18, .05, 1.7, LINE, 0, height(0, z) + .045, z, { ink: 0, rx: th });
    for (const e of [-1, 1]) {
      const x = e * 3.78; g.box(.5, 1.1, sl, STONE[2], x, my + .12, mid, { ink: .5, rx: th }); g.box(.66, .16, sl + .1, KERB, x, my + .78, mid, { ink: .6, rx: th });
      for (const [z, y] of [[-65.9, 2], [-78.1, 6]]) { g.box(.86, 1.9, .86, STONE[0], x, y + .75, z, { solid: true }); g.box(1.04, .2, 1.04, KERB, x, y + 1.78, z); g.box(.4, .42, .4, '#ffe9b4', x, y + 2.1, z, { glow: 1 }); g.box(.52, .1, .52, INK, x, y + 2.36, z); }
      for (let i = 0; i < 6; i++) { const z = RAMP.z1 - 1 - i * 2; G.phys.add({ x, z, hw: .25, hd: 1, y0: 0, y1: height(0, z) + .95, ghost: true }); }
      for (let i = 0; i < 5; i++) { const z = -69 - i * 2.1, t = height(0, z); if (t - 2 > .6) g.box(.1, rnd(.3, .5), rnd(.6, 1), pick(STONE), e * 4.03, rnd(2.2, t - .1), z, { ink: .3 }); }
    }

    // the plaza: a round of slabs, laid in rings
    const disc = (r, n, h, top, c) => { for (let i = 0; i < n; i++) g.box(r * 2, h, 2 * r * Math.tan(PI / n / 2), c, 0, top - h / 2, 0, { ink: 0, ry: i / n * PI }); };
    disc(13.1, 24, .3, Y + .045, '#cec5b5');
    const slabs = [['#e3dccd', '#ddd5c5', '#e8e1d3'], ['#d8cfbf', '#e0d8c9'], ['#e6dfd1', '#ddd5c5', '#e3dccd'], ['#e9cfac', '#e6c8a2'], ['#e3dccd', '#e8e1d3', '#d9d1c1'], ['#ddd5c5', '#e6dfd1'], ['#cddae0', '#c5d4dc']];
    for (let k = 0, r = 2.14; k < 11; k++, r += 1.045) { const n = Math.round(2 * PI * r / 1.36), L = 2 * PI * r / n - .05, o = k * .37; for (let i = 0; i < n; i++) { const a = (i + o) / n * PI * 2; g.box(L, .2, .98, pick(slabs[k % 11 === 10 || k === 9 ? 6 : k === 5 ? 3 : k % 3]), sin(a) * r, Y + .085 - .1 + R() * .012, cos(a) * r, { ink: 0, ry: a }); } }
    disc(1.6, 8, .2, Y + .085, '#d8cfbf');
    for (let k = 0; k < 4; k++) { const q = Math.asin(3.62 / 13.25); arc(g, 13.25, .34, .4, Y + .16, KERB, k * HP + q, (k + 1) * HP - q, 1.7, soft); }

    // footpaths from the ring to the corners of the map
    for (let k = 0; k < 4; k++) for (let r = 67.2; r < 75.5; r += .95) for (const e of [-.62, .62]) { const a = HP * (k + .5), x = sin(a) * r + cos(a) * (e + rnd(-.12, .12)), z = cos(a) * r - sin(a) * (e + rnd(-.12, .12)); slab(g, x, z, rnd(.85, 1.12), rnd(.7, .85), a + rnd(-.12, .12)); }
    put(g);
  }
  function slab(g, x, z, w, d, ry) { g.box(w, .2, d, pick(['#ded6c6', '#d5ccba', '#e4dccd', '#cfc6b5']), x, height(x, z) + .05 - .1, z, { ink: .25, ry }); }
  function trail(g, pts) { for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = hyp(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); for (let t = 0; t < L; t += .95) for (const e of [-.55, .55]) { if (R() < .1) continue; const f = t / L, o = e + rnd(-.18, .18); slab(g, ax + (bx - ax) * f + cos(yaw) * o, az + (bz - az) * f - sin(yaw) * o, rnd(.75, 1.05), rnd(.65, .82), yaw + rnd(-.18, .18)); } } }

  // ---- lamps, benches, signs, fences -----------------------------------------------------------
  function lamp(g, x, z, yaw) {
    const y = height(x, z), q = g.group(x, y, z, yaw); q.box(.5, .3, .5, '#8b867e', 0, .15, 0); q.box(.3, .5, .3, '#77736d', 0, .5, 0, { solid: { hw: .16, hd: .16, y0: y, y1: y + 4.5, ghost: true } }); q.box(.15, 3.7, .15, '#6b6863', 0, 2.5, 0); q.box(.26, .12, .26, '#77736d', 0, 3.2, 0);
    q.box(.12, .12, 1.3, '#6b6863', 0, 4.3, .55); q.box(.08, .08, .72, '#6b6863', 0, 3.98, .3, { rx: -.8 }); q.box(.66, .13, .66, '#6b6863', 0, 4.22, 1.25); q.box(.46, .4, .46, '#ffefc4', 0, 3.96, 1.25, { glow: 1 }); q.box(.56, .06, .56, '#6b6863', 0, 3.74, 1.25);
    G.phys.add({ x: x + sin(yaw) * 1.25, z: z + cos(yaw) * 1.25, hw: .4, hd: .4, yaw, y0: y + 3.6, y1: y + 4.4 });      // not a ghost: keeps the camera out of the lamp
    S.lights.push({ x: x + sin(yaw) * 1.25, y: y + 3.7, z: z + cos(yaw) * 1.25, r: 15, i: 1.7, c: '#ffcf8a' });
  }
  function bench(g, x, z, yaw, c = WOOD) {
    const q = g.group(x, height(x, z), z, yaw); for (const e of [-.8, .8]) { q.box(.12, .46, .5, '#77736d', e, .23, 0); q.box(.12, .6, .1, '#77736d', e, .76, -.25, { rx: -.16 }); }
    for (const e of [-.18, .02, .22]) q.box(2, .08, .17, c, 0, .5, e, { ink: .7 }); for (const e of [.72, .96]) q.box(2, .17, .07, c, 0, e, -.24 - (e - .7) * .16, { ink: .7, rx: -.16 }); G.phys.add({ x, z, hw: 1, hd: .3, yaw, y0: 0, y1: height(x, z) + .56, ghost: true });
  }
  /* a road sign: rows of [arrow, words] on one board */
  function sign(g, x, z, yaw, rows, o = {}) {
    const y = height(x, z), q = g.group(x, y, z, yaw), sz = o.size || .3, w = o.w || 2.9, h = rows.length * sz * 1.3 + .34, b = o.y || 2.15; q.box(w, h, .12, CREAM, 0, b + h / 2, 0); q.box(w + .16, .1, .2, WOOD2, 0, b + h + .03, 0); q.box(w + .16, .1, .2, WOOD2, 0, b - .03, 0);
    for (const e of [-w / 2 + .3, w / 2 - .3]) { q.box(.14, b + h, .14, WOOD2, e, (b + h) / 2, -.14, { solid: { ghost: true } }); q.box(.34, .16, .34, STONE[1], e, .08, -.14); }
    q.box(.05, h - .16, .02, pick(['#9CCDE8', '#F6BD78', '#CDB6EC']), -w / 2 + .1, b + h / 2, .07, { ink: 0 }); q.text(rows.join('\n'), { size: sz, px: 40, align: 'left', x: .12, y: b + h / 2, z: .075, color: INK });
  }
  function post(g, x, z, yaw, label, c) { const q = g.group(x, height(x, z), z, yaw); q.box(.18, 2.1, .18, WOOD2, 0, 1.05, 0, { solid: { ghost: true } }); q.box(.28, .1, .28, WOOD3, 0, 2.13, 0); const t = q.text(label, { size: .28, px: 40, x: 0, y: 1.72, z: .165, color: INK }); q.box(t.w + .4, .46, .1, c, 0, 1.72, .1); q.box(t.w * .7, .07, .06, WOOD, 0, 1.36, .1); }
  function fence(g, pts) {
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i], y = height(x, z); g.box(.17, 1.15, .17, WOOD2, x, y + .5, z, { ry: rnd(-.2, .2), rz: rnd(-.04, .04) }); if (i + 1 === pts.length) continue; const [u, w] = pts[i + 1], L = hyp(u - x, w - z), yaw = Math.atan2(u - x, w - z), v = height(u, w);
      for (const e of [.45, .85]) g.box(.08, .13, L + .1, WOOD, (x + u) / 2, (y + v) / 2 + e, (z + w) / 2, { ry: yaw, rx: rnd(-.025, .025) - Math.atan2(v - y, L), ink: .8 }); G.phys.add({ x: (x + u) / 2, z: (z + w) / 2, hw: .08, hd: L / 2, yaw, y0: 0, y1: Math.max(y, v) + 1, ghost: true });
    }
  }
  function round(r, a0, a1, step = 2.3) { const n = Math.round(Math.abs(a1 - a0) * r / step); return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [sin(a) * r, cos(a) * r]; }); };
  function street() {
    const g = new G.Group(), polar = (k, along, side) => { const a = k * HP; return [sin(a) * along + cos(a) * side, cos(a) * along - sin(a) * side]; };
    for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * PI * 2, out = i % 2, r = out ? 67.1 : 56.9; if (out && Math.abs(a % HP - HP / 2) < .06) continue; lamp(g, sin(a) * r, cos(a) * r, out ? a + PI : a); }
    for (let k = 0; k < 4; k++) {     // k: 0 south, 1 east, 2 north, 3 west. each road out has its own street trees
      const a = k * HP, blossom = k === 2 ? [PURPLE, PEACH] : k === 0 ? [PEACH, PURPLE] : null;
      for (const [d, e] of [[27.5, 1], [35.5, -1], [46.5, 1]]) { const [x, z] = polar(k, d, e * 4.9); lamp(g, x, z, a - e * HP); }
      for (const e of [-1, 1]) for (const d of [31, 39.5, 43.5, 50.5]) { if (d === 50.5 && e < 0 || d === 43.5 && e > 0) continue; const [x, z] = polar(k, d, e * 6.2); tree(g, x, z, blossom ? 'bloom' : 'street', rnd(.86, 1), blossom ? blossom[(d > 40 ? 1 : 0) ^ (e > 0 ? 1 : 0)] : null); planter(g, x, z); }
      for (const [d, e] of [[35.4, 1], [31, -1]]) { const [x, z] = polar(k, d + (e < 0 ? -3.6 : 0), e * 5.4); bench(g, x, z, a - e * HP); const [u, w] = polar(k, d + 1.7 + (e < 0 ? -3.6 : 0), e * 5.5); g.box(.5, .8, .5, '#a9b7a5', u, height(u, w) + .4, w, { solid: true }); g.box(.58, .1, .58, '#7f8c7e', u, height(u, w) + .85, w); }
    }
    // outbound signs, on the right hand side just before the ring
    const at = (k, rows) => { const [x, z] = polar(k, 50.6, k === 0 || k === 1 || k === 2 || k === 3 ? -5.75 : 0); sign(g, x, z, k * HP + PI, rows, { w: 3.1 }); };
    at(2, ['↑ the homelab', '← mount uptime', '→ quiet forest']); at(1, ['↑ the arcade', '← quiet forest', '→ the alley']); at(0, ['↑ home', '← the alley', '→ the cove']); at(3, ['↑ the harbour', '← the cove', '→ mount uptime']);
    post(g, 48.7, -46.3, -PI * .75 + PI, 'quiet forest', '#cfe6c2'); post(g, 46.3, 48.7, -PI * .75, 'the alley', '#e2d5f3'); post(g, -48.7, 46.3, PI * .75, 'the cove', '#cfe5f1'); post(g, -46.3, -48.7, PI * .25, 'mount uptime', '#f8ddb9');
    // fences along the outside of the ring, and benches that look at something
    for (const [a, b] of [[.2, .62], [.95, 1.3], [1.86, 2.2], [2.5, 2.86], [3.5, 3.8], [4.2, 4.5], [4.95, 5.3], [5.68, 6]]) fence(g, round(68.6, a, b));
    for (const a of [.36, 1.12, 2.02, 2.7, 3.62, 4.4, 5.15, 5.86]) { const r = a > 3 && a < 4.5 ? 55.6 : 67.6; bench(g, sin(a) * r, cos(a) * r, a + (r < 60 ? 0 : PI), pick([WOOD, '#d3a878'])); }
    put(g);
  }
  function planter(g, x, z) { const y = height(x, z); g.box(1.5, .3, 1.5, STONE[2], x, y + .1, z, { ink: .7 }); g.box(1.26, .3, 1.26, '#a98a6b', x, y + .13, z, { ink: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.26 + .5; g.box(.16, .16, .16, pick(['#F7DD72', '#fbf6ea', '#F6BD78', '#CDB6EC']), x + sin(a) * .44, y + .36, z + cos(a) * .44, { ink: 0, ry: a, sway: .02 }); } }

  // ---- trees ------------------------------------------------------------------------------
  function tree(g, x, z, kind, s = 1, tone) {
    const y = height(x, z), q = g.group(x, y, z, rnd(0, PI * 2)), sw = .1, leaf = new G.Group(x, y, z, q.ry), f = (w, h, d, c, a, b, e, ry = 0) => leaf.box(w * s, h * s, d * s, c, a * s, b * s, e * s, { ink: .16, sway: sw, ry });
    const trunk = (w, h, c) => { q.box(w * s, h * s, w * s, c, 0, h * s / 2, 0, { ink: .6 }); G.phys.add({ kind: 'cyl', x, z, r: w * s * .62, y0: y - 1, y1: y + h * s, ghost: true }); };
    if (kind === 'oak') {
      const [a, b] = tone || pick(LEAF); trunk(.5, 2.4, WOOD3); q.box(.22 * s, 1.1 * s, .22 * s, WOOD3, .5 * s, 2 * s, 0, { rz: -.8, ink: .4 });
      f(3.1, 1.9, 2.9, a, 0, 3.2, 0); f(2.3, 1.2, 2.2, b, .1, 4.6, -.05, .3); f(1.5, 1.2, 1.7, b, 1.35, 2.9, .7, .2); f(1.4, 1.1, 1.4, a, -1.35, 3.5, -.8, -.3); f(1.2, .9, 1.3, b, -.9, 2.6, 1.15, .4); f(1.1, .6, 1.1, b, -.3, 5.4, .1, .1);
    } else if (kind === 'street') { const [a, b] = tone || pick(LEAF); trunk(.26, 2.4, WOOD3); f(1.9, 1.5, 1.9, a, 0, 2.95, 0); f(1.4, .8, 1.4, b, .05, 4, 0, .4); f(.8, .7, .8, b, .75, 2.8, .6, .2); }
    else if (kind === 'bloom') {
      const [a, b, c] = tone || pick([PEACH, PURPLE]); trunk(.3, 2.2, '#8f7360'); q.box(.16 * s, 1 * s, .16 * s, '#8f7360', -.35 * s, 2 * s, .1 * s, { rz: .7, ink: .4 });
      f(2, 1.3, 1.9, a, 0, 2.95, 0); f(1.5, .9, 1.4, b, .15, 3.95, 0, .4); f(1.1, .9, 1, b, -.85, 2.75, .55, .3); f(.9, .8, 1, c, .85, 2.7, -.5, -.2); f(.8, .5, .8, b, -.1, 4.55, .1, .2);
      for (let i = 0; i < 8; i++) { const t = rnd(0, 6.28), r = rnd(.9, 2.3), u = x + sin(t) * r, v = z + cos(t) * r; if (onRoad(u, v, .5) || height(u, v) !== y) continue; g.box(.17, .03, .17, pick([a, b]), u, y + .02, v, { ink: 0, ry: t }); }
    } else if (kind === 'poplar') { const [a, b] = tone || ['#a3c786', '#b4d496']; trunk(.34, 1.4, WOOD3); f(1.5, 2.6, 1.5, a, 0, 2.5, 0); f(1.25, 2.4, 1.25, b, .05, 4.8, 0, .3); f(.8, 1.5, .8, a, 0, 6.6, 0, .1); f(.4, .8, .4, b, 0, 7.6, 0); }
    else if (kind === 'pine') {
      const [a, b] = tone || pick(PINE); trunk(.42, 1.5, '#8d6b4d'); const p = (w, h, c, b0, ry) => leaf.pyr(w * s, h * s, w * s, c, 0, (b0 + h / 2) * s, 0, { ink: 0, sway: sw, ry });
      p(3.3, 2, a, 1, 0); p(2.75, 1.9, b, 2.15, .25); p(2.15, 1.8, a, 3.3, -.1); p(1.5, 1.8, b, 4.4, .2);
    } else if (kind === 'palm') {
      const lean = rnd(.1, .24), n = 6; let px = 0, py = 0; for (let i = 0; i < n; i++) { const t = lean * (i / 2.4), h = .85 * s; px += sin(t) * h; py += cos(t) * h; q.box(.36 * s - i * .025, h + .06, .36 * s - i * .025, i % 2 ? '#bd9a70' : '#cba87e', px - sin(t) * h / 2, py - cos(t) * h / 2, 0, { rz: -t, ink: .5 }); }
      G.phys.add({ kind: 'cyl', x, z, r: .28, y0: y - 1, y1: y + 3, ghost: true });
      const c = q.group(px, py, 0); c.box(.5, .3, .5, '#a5875e', 0, 0, 0, { ink: .3 }); for (let i = 0; i < 7; i++) { const l = c.group(0, .1, 0, i / 7 * PI * 2 + .2), w = i % 2 ? '#9ccb8b' : '#8bbd7e'; l.box(.55, .07, 1.3, w, 0, .16, .7, { rx: -.22, ink: .2, sway: .1 }); l.box(.5, .07, 1.2, w, 0, .12, 1.82, { rx: .42, ink: .2, sway: .1 }); l.box(.3, .06, .7, w, 0, -.36, 2.55, { rx: .85, ink: 0, sway: .1 }); }
      for (const [a, b] of [[.25, .1], [-.1, .28], [-.2, -.2]]) c.box(.24, .24, .24, '#9a7450', a, -.18, b, { ink: .4 });
    }
    if (leaf.parts.length) { const [r, a, b] = { oak: [1.75, 2, 5.7], street: [1.1, 2.1, 4.4], bloom: [1.25, 2.1, 4.8], poplar: [.85, 1.1, 8], pine: [1.25, .9, 5.6] }[kind]; crowns.push({ g: leaf, x, z, y: y + (a + b) / 2 * s, r: r * s, y0: y + a * s, y1: y + b * s, k: 1, runs: null }); }
    return q;
  }
  /* the crowns are baked like everything else, but each one remembers where in the buffers it
     went, so a tree that gets between the camera and the player can fold itself away */
  function bake(t) {
    if (t.runs) return; const near = [], ci = Math.floor(t.x / 32), cj = Math.floor(t.z / 32), all = () => { const l = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = S.chunks.get((ci + i) + ',' + (cj + j)); if (c) for (const k in c.bufs) l.push([c, c.bufs[k]]); } return l; };
    for (const [, b] of all()) near.push([b, b.n]); S.addStatic(t.g); t.g = null; t.runs = [];
    for (const [c, b] of all()) { const o = near.find((q) => q[0] === b), from = o ? o[1] : 0; if (b.n > from) t.runs.push({ c, b, i: from * 20, o: b.a.slice(from * 20, b.n * 20) }); }
  }
  function fold(t) { for (const { c, b, i, o } of t.runs) { for (let p = 0; p < o.length; p += 20) for (let r = 0; r < 3; r++) { const q = p + r * 4, m = r === 0 ? t.x : r === 1 ? t.y : t.z; b.a[i + q] = o[q] * t.k; b.a[i + q + 1] = o[q + 1] * t.k; b.a[i + q + 2] = o[q + 2] * t.k; b.a[i + q + 3] = m + (o[q + 3] - m) * t.k; } c.dirty = true; } }
  G.on('late', (dt) => {
    const [cx, cy, cz] = G.E.cam.pos, [tx, ty, tz] = G.E.cam.target, dx = cx - tx, dz = cz - tz, l = dx * dx + dz * dz || 1e-6, L = Math.sqrt(l);
    for (const t of crowns) {
      let hide = false; if (Math.abs(t.x - tx) < L + 4 && Math.abs(t.z - tz) < L + 4) { const f = Math.max(0, Math.min(1, ((t.x - tx) * dx + (t.z - tz) * dz) / l)), d = hyp(t.x - tx - dx * f, t.z - tz - dz * f), w = Math.sqrt(Math.max(0, t.r * t.r - d * d)) / L, y0 = ty + (cy - ty) * Math.max(0, f - w), y1 = ty + (cy - ty) * Math.min(1, f + w); hide = d < t.r + .25 + f * .7 && Math.max(y0, y1) > t.y0 - .4 && Math.min(y0, y1) < t.y1 + .3; }
      const to = hide ? .001 : 1; if (t.k === to) continue; t.k = G.time < 1.5 ? to : Math.abs(t.k - to) < .02 ? to : t.k + (to - t.k) * (1 - Math.exp(-(hide ? 14 : 6) * dt)); fold(t);
    }
  });
  function bush(g, x, z, s, berry) { const y = height(x, z), q = g.group(x, y, z, rnd(0, 6)), [a, b] = pick(LEAF), o = { ink: .12, sway: .04 }; q.box(1.2 * s, .8 * s, 1.1 * s, a, 0, .36 * s, 0, o); q.box(.8 * s, .6 * s, .8 * s, b, .55 * s, .28 * s, .25 * s, { ...o, ry: .3 }); q.box(.7 * s, .5 * s, .7 * s, b, -.2 * s, .85 * s, 0, { ...o, ry: .4 }); if (berry) for (let i = 0; i < 6; i++) q.box(.12, .12, .12, berry, rnd(-.6, .6) * s, rnd(.4, .8) * s, .57 * s, { ink: 0, sway: .04 }); }
  function rock(g, x, z, s, y = height(x, z)) { const q = g.group(x, y, z, rnd(0, 6)), c = pick(STONE); q.box(1.3 * s, .9 * s, 1.1 * s, c, 0, .32 * s, 0, { rz: rnd(-.14, .14), rx: rnd(-.12, .12), ink: .45 }); q.box(.8 * s, .55 * s, .75 * s, pick(STONE), .7 * s, .16 * s, .35 * s, { ry: .6, rz: .12, ink: .45 }); if (R() < .5) q.box(.7 * s, .08, .6 * s, '#a9c992', -.1 * s, .78 * s, 0, { ink: 0 }); if (s > .55) G.phys.add({ kind: 'cyl', x, z, r: .72 * s, y0: y - 1, y1: y + .74 * s }); }
  function tuft(g, x, z, c) { const y = height(x, z), a = rnd(0, 6), h = rnd(.28, .55); g.box(.09, h, .09, c, x, y + h / 2 - .02, z, { ink: 0, sway: .05, ry: a, rz: .12 }); g.box(.08, h * .7, .08, c, x + .14, y + h * .35 - .02, z + .06, { ink: 0, sway: .04, ry: a, rz: -.3 }); g.box(.08, h * .6, .08, c, x - .12, y + h * .3 - .02, z - .05, { ink: 0, sway: .04, ry: a, rx: .3 }); }
  function flower(g, x, z, c) { const y = height(x, z), h = rnd(.22, .42); g.box(.04, h, .04, '#8fb87e', x, y + h / 2, z, { ink: 0, sway: .04 }); g.box(.17, .11, .17, c, x, y + h, z, { ink: 0, sway: .04, ry: rnd(0, 1.5) }); g.box(.07, .13, .07, c === '#F7DD72' ? '#f6f1e6' : '#F7DD72', x, y + h + .01, z, { ink: 0, sway: .04 }); }
  function mushroom(g, x, z, s, c) { const q = g.group(x, height(x, z), z, rnd(0, 6)); q.box(.16 * s, .34 * s, .16 * s, '#f1e8d6', 0, .16 * s, 0, { ink: .4 }); q.box(.5 * s, .2 * s, .5 * s, c, 0, .4 * s, 0, { ink: .5 }); q.box(.32 * s, .1 * s, .32 * s, c, 0, .53 * s, 0, { ink: .4 }); q.box(.1 * s, .04, .1 * s, CREAM, .12 * s, .51 * s, .17 * s, { ink: 0 }); q.box(.08 * s, .04, .08 * s, CREAM, -.17 * s, .51 * s, -.1 * s, { ink: 0 }); }

  // ---- where wild things may grow
  function free(x, z, pad, road = 2) {
    const h = height(x, z); if (h < GROUND || h > 5 && !(z < -78)) return null; if (onRoad(x, z, road + pad * .5)) return null; const p = inPlace(x, z, .6 + pad); if (p && p !== 'cove' && p !== 'forest') return null;
    if (Math.min(Math.abs(x), Math.abs(z)) < 9 && Math.max(Math.abs(x), Math.abs(z)) < 25) return null; if (p) for (const [a, b, r] of keep) if (hyp(x - a, z - b) < r + pad) return null; if (onTrail(x, z, pad * .6)) return null;
    for (const [a, b] of [[pad, 0], [-pad, 0], [0, pad], [0, -pad]]) if (height(x + a, z + b) !== h) return null; if (Math.abs(x) < 6 + pad && z < -64 && z > -80) return null; return p || 'wild';
  }
  function wild() {
    const g = new G.Group(), taken = [], clear = (x, z, r) => { for (const t of taken) if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < (r + t[2]) ** 2) return false; return true; };
    for (let k = 0; k < 4; k++) for (const e of [-1, 1]) for (const d of [27.5, 31, 35.5, 39.5, 43.5, 46.5, 50.5]) { const a = k * HP; taken.push([sin(a) * d + cos(a) * e * 6, cos(a) * d - sin(a) * e * 6, 1.6]); }
    const shore = (x, z) => 118 - Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2);
    // trees gather in groves: a slow noise says how thick, another says which kind
    for (let i = 0, n = 0; i < 5200 && n < 330; i++) {
      const x = rnd(-116, 116), z = rnd(-116, 116), where = free(x, z, 1.1); if (!where) continue; const s = shore(x, z), wood = noise(x * .045 + 20, z * .045 + 40), kindN = noise(x * .03 + 70, z * .03 + 15); let kind, r = 1.7;
      if (where === 'forest') { kind = R() < .84 ? 'pine' : 'oak'; r = 1.45; } else if (s < 13) { if (x > 40 && z < -40) kind = 'pine'; else if (R() < .55) kind = 'palm'; else continue; r = 2; }
      else { if (wood < .4 && R() < .8) continue; kind = kindN < .3 ? 'pine' : kindN < .46 ? 'poplar' : kindN < .8 ? 'oak' : 'bloom'; if (R() < .12) kind = 'bloom'; if (z < -40 && x > 30 && R() < .7) kind = 'pine'; if (where === 'cove' && kind === 'pine') kind = 'oak'; }
      if (kind === 'oak' && onRoad(x, z, 2.6)) kind = 'street'; if (!clear(x, z, r) || onTrail(x, z, 2.2)) continue; taken.push([x, z, r]); n++; tree(g, x, z, kind, rnd(.82, 1.22) * (kind === 'pine' && where === 'forest' ? rnd(1, 1.25) : 1));
    }
    for (let i = 0, n = 0; i < 2600 && n < 150; i++) { const x = rnd(-114, 114), z = rnd(-114, 114); if (!free(x, z, .7, 1) || !clear(x, z, .2)) continue; taken.push([x, z, .7]); n++; bush(g, x, z, rnd(.7, 1.25), R() < .3 ? pick(['#F6BD78', '#e7a08f', '#CDB6EC']) : null); }
    for (let i = 0, n = 0; i < 1500 && n < 62; i++) { const x = rnd(-116, 116), z = rnd(-116, 116); if (!free(x, z, .6, 1.4) || !clear(x, z, .2)) continue; taken.push([x, z, .8]); n++; rock(g, x, z, rnd(.35, 1.15)); }
    for (let i = 0, n = 0; i < 2600 && n < 120; i++) {                    // flowers come in patches of one colour
      const x = rnd(-112, 112), z = rnd(-112, 112); if (!free(x, z, .2, .7) || noise(x * .06, z * .06 + 50) < .42) continue; n++; const c = pick(['#F7DD72', '#fbf6ea', '#F6BD78', '#CDB6EC', '#9CCDE8', '#fbf6ea']), m = 4 + Math.floor(R() * 7);
      for (let k = 0; k < m; k++) { const a = rnd(0, 6.28), r = rnd(.2, 1.5), u = x + sin(a) * r, v = z + cos(a) * r; if (free(u, v, .1, .5)) flower(g, u, v, c); }
    }
    for (let i = 0, n = 0; i < 4200 && n < 620; i++) { const x = rnd(-114, 114), z = rnd(-114, 114); if (!free(x, z, .15, .5)) continue; n++; tuft(g, x, z, pick(['#97bd84', '#a3c98f', '#8db27c', '#b9d398'])); }
    // the beach: rocks, reeds, driftwood, a few shells
    for (let i = 0, n = 0; i < 5000 && n < 210; i++) {
      const x = rnd(-128, 128), z = rnd(-128, 128), h = height(x, z); if (h >= GROUND || h < -2 || onRoad(x, z, 3) || Math.abs(z) < 26 && x < -98 || hyp(x + 89.5, z - 88.5) < 4.5) continue; const p = inPlace(x, z, 1); if (p && p !== 'cove' && p !== 'forest') continue; const t = R();
      if (h < 0) { if (t < .22) { n++; rock(g, x, z, rnd(.9, 2.1), h); } else if (t < .5 && h > -.8) { n++; for (let k = 0; k < 5; k++) { const u = x + rnd(-.8, .8), v = z + rnd(-.8, .8), l = rnd(1, 1.9); g.box(.07, l, .07, '#a9b87e', u, h + l / 2, v, { ink: 0, sway: .07, rz: rnd(-.1, .1) }); if (k % 2) g.box(.13, .34, .13, WOOD3, u, h + l, v, { ink: 0, sway: .07 }); } } }
      else { n++; if (t < .16) { const q = g.group(x, h, z, rnd(0, 6)); q.box(rnd(1.6, 2.8), .24, .26, '#cbb594', 0, .1, 0, { ink: .5, rz: .04 }); q.box(.7, .15, .15, '#bfa884', .5, .3, .1, { ink: .4, rz: .7 }); q.box(.5, .13, .13, '#cbb594', -.5, .2, -.2, { ink: .4, ry: .9 }); }
        else if (t < .36) rock(g, x, z, rnd(.3, .8)); else if (t < .62) tuft(g, x, z, '#c3c48d'); else { const c = pick(['#f2c9b0', '#fbf3e4', '#e4d3f1', '#F6BD78']); g.box(.2, .07, .16, c, x, h + .03, z, { ink: .2, ry: t * 20 }); g.box(.1, .1, .1, c, x + .04, h + .06, z, { ink: 0, ry: t * 9 }); } }
    }
    put(g);
  }

  // ---- the cove: somebody's camp ---------------------------------------------------------------
  function cove() {
    const g = new G.Group(), Y = GROUND, FX = -78, FZ = 82; trail(g, TRAILS[0]); trail(g, TRAILS[1]);
    // the fire, in a ring of stones on bare sand
    for (let i = 0; i < 8; i++) { g.box(8.2, .1, 1.64, '#d8d1a2', FX, Y - .025, FZ, { ink: 0, ry: i / 8 * PI }); g.box(7.2, .1, 1.44, '#e3d0a5', FX, Y, FZ, { ink: 0, ry: i / 8 * PI }); } for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; g.box(.46, .34, .36, STONE[i % 4], FX + sin(a) * .95, Y + .15, FZ + cos(a) * .95, { ry: a, rz: rnd(-.12, .12) }); }
    g.box(1.3, .08, 1.3, '#6d625a', FX, Y + .05, FZ, { ink: 0, ry: .4 }); for (const a of [.3, 1.4, 2.5]) g.box(.2, .2, 1.4, WOOD3, FX, Y + .2, FZ, { ry: a, rx: .12 }); G.phys.add({ kind: 'cyl', x: FX, z: FZ, r: 1, y0: 0, y1: Y + .8, ghost: true });
    for (const e of [-1, 1]) { g.box(.1, 1.9, .1, WOOD2, FX + e * 1.35, Y + .95, FZ, { ry: .2, ink: .6 }); } g.box(2.9, .08, .08, WOOD2, FX, Y + 1.86, FZ, { ink: .6 }); g.box(.04, .5, .04, INK, FX, Y + 1.6, FZ, { ink: 0 }); g.box(.46, .34, .46, '#77736d', FX, Y + 1.24, FZ);
    // logs to sit on
    const seats = []; for (const [a, l] of [[.55, 2.4], [2.1, 2.1], [3.7, 2.4], [5.2, 1.9]]) { const x = FX + sin(a) * 3, z = FZ + cos(a) * 3, q = g.group(x, Y, z, a); q.box(l, .56, .56, WOOD3, 0, .28, 0); q.box(l + .02, .1, .42, '#a9825b', 0, .54, 0, { ink: 0 }); for (const e of [-1, 1]) { q.box(.03, .36, .4, '#e0c096', e * (l / 2 + .005), .24, 0, { ink: .4 }); q.box(.035, .16, .18, WOOD, e * (l / 2 + .01), .24, 0, { ink: .4 }); } seats.push({ x, z, a, c: G.phys.add({ x, z, hw: l / 2, hd: .27, yaw: a, y0: 0, y1: Y + .58 }) }); }
    // a tent with the light left on
    const t = g.group(-71.5, Y, 90, -2.45); t.box(3.6, .08, 4.2, '#d9c7a5', 0, .05, 0); t.box(.09, 3, 4, '#9ccde8', -.86, 1.16, 0, { rz: -.66 }); t.box(.09, 3, 4, '#8bbcd9', .86, 1.16, 0, { rz: .66 }); t.box(.14, .14, 4.4, CREAM, 0, 2.34, 0); for (const z of [-1.9, 1.94]) t.box(.09, 2.3, .09, WOOD2, 0, 1.15, z);
    for (let i = 0; i < 5; i++) t.box(3.1 - i * .62, .44, .05, i % 2 ? '#e9dfca' : '#efe6d3', 0, .3 + i * .44, -1.82, { ink: .2, glow: .5 }); t.box(1.1, .16, 2.4, '#f6bd78', -.55, .17, -.3); t.box(.8, .18, .5, CREAM, -.55, .3, -1.2); t.box(.26, .34, .26, '#ffe9b4', .6, .3, -.8, { glow: 1 });
    for (const e of [-1, 1]) for (const z of [-2, 2]) { t.box(.05, .05, 1, CREAM, e * 2.2, .3, z, { ry: e * HP, rx: .5, ink: 0 }); t.box(.09, .3, .09, WOOD2, e * 2.6, .1, z, { rz: e * -.2 }); } for (const e of [-.95, .95]) G.phys.add({ x: -71.5 + cos(-2.45) * e, z: 90 - sin(-2.45) * e, hw: .85, hd: 2, yaw: -2.45, y0: 0, y1: Y + 1.7, ghost: true }); S.lights.push({ x: -71.7, y: Y + 1.2, z: 89.8, r: 6, i: 1.1, c: '#ffd9a0' });
    // a washing line, a crate table, a guitar left out
    for (const [x, z] of [[-67.5, 84.2], [-71.8, 82.6]]) g.box(.12, 2.2, .12, WOOD2, x, Y + 1.1, z, { solid: { ghost: true } }); { const yaw = Math.atan2(-4.3, -1.6), q = g.group(-69.65, Y + 2.05, 83.4, yaw + HP); q.box(4.6, .03, .03, INK, 0, 0, 0, { ink: 0 }); for (const [x, w, h, c] of [[-1.5, .7, .8, CREAM], [-.5, .5, .5, '#CDB6EC'], [.3, .7, .9, '#F7DD72'], [1.4, .34, .5, '#9CCDE8'], [1.8, .34, .5, '#9CCDE8']]) q.box(w, h, .05, c, x, -h / 2, 0, { ink: .7, sway: .1 }); }
    { const q = g.group(-82.6, Y, 85.4, .5); q.box(1, .7, .8, WOOD, 0, .35, 0, { solid: true }); q.box(1.04, .07, .84, WOOD2, 0, .1, 0); q.box(1.04, .07, .84, WOOD2, 0, .6, 0); q.box(.2, .24, .2, CREAM, -.2, .82, .1); q.box(.2, .24, .2, '#F6BD78', .2, .82, -.1); lantern(q, .32, .7, .2); }
    { const q = g.group(-75.1, Y + .28, 84.45, -2.4); q.rx = -.35; q.box(.55, .5, .14, '#d9a066', 0, .1, 0); q.box(.42, .4, .15, '#d9a066', 0, .5, 0); q.box(.1, .9, .07, WOOD3, 0, 1.1, 0); q.box(.17, .2, .08, WOOD3, 0, 1.6, 0); q.box(.16, .16, .16, INK, 0, .36, .01, { ink: 0 }); }
    // lanterns on sticks along the way in
    for (const [x, z] of [[-59.6, 63.2], [-66.6, 72.8], [-72.4, 75.6], [-84.6, 84.2], [-86.2, 92.4]]) { const y = height(x, z); g.box(.1, 1.7, .1, WOOD2, x, y + .85, z, { solid: { ghost: true } }); g.box(.5, .08, .08, WOOD2, x + .2, y + 1.68, z); const q = g.group(x + .38, y + 1.08, z); lantern(q, 0, 0, 0); S.lights.push({ x: x + .38, y: y + 1.5, z, r: 8, i: 1.2, c: '#ffcf8a' }); }
    function lantern(q, x, y, z) { q.box(.26, .06, .26, INK, x, y + .03, z); q.box(.2, .3, .2, '#ffe9b4', x, y + .21, z, { glow: 1 }); q.box(.28, .07, .28, INK, x, y + .4, z); q.box(.1, .1, .1, INK, x, y + .48, z, { ink: 0 }); }
    // the boat, pulled up on the sand
    { const x = -89.5, z = 88.5, y = height(x, z), q = g.group(x, y + .16, z, -.72), c = '#e7a08f'; q.rz = .07; q.box(1.25, .14, 3.7, WOOD, 0, .1, -.1); for (const e of [-1, 1]) { q.box(.12, .62, 3.7, CREAM, e * .74, .4, -.1, { rz: e * -.2 }); q.box(.17, .14, 3.75, c, e * .82, .72, -.1); const b = q.group(e * .43, .42, 2.15, e * -.62); b.box(.12, .62, 1.25, CREAM, 0, 0, .05, { rz: e * -.12 }); b.box(.17, .14, 1.35, c, 0, .31, .05); } q.box(1.5, .62, .12, CREAM, 0, .42, -1.95); q.box(1.7, .14, .17, c, 0, .74, -1.95); q.box(.2, .8, .22, c, 0, .5, 2.62); for (const e of [-1.1, .5]) q.box(1.45, .09, .42, WOOD2, 0, .52, e); q.box(.08, .08, 3.2, WOOD, .3, .62, .1, { ry: .1 }); q.box(.24, .06, .7, WOOD, .15, .62, 1.75, { ry: .1 }); q.box(.08, .08, 3.2, WOOD, -.35, .62, .1, { ry: -.06 }); q.box(.24, .06, .7, WOOD, -.45, .62, 1.75, { ry: -.06 }); q.text('uptime 2', { size: .26, px: 40, x: 0, y: .43, z: -2.02, ry: PI, color: INK }); G.phys.add({ x, z, hw: .85, hd: 2.3, yaw: -.72, y0: -1, y1: y + .75 }); }
    // the pond, with stones round it and lily pads on it
    { const x = -65, z = 88, q = g.group(x, Y, z); const lay = (r, y, c) => { for (let i = 0; i < 8; i++) q.box(r * 2 * (i % 2 ? .94 : 1), .1, r * .42, c, 0, y - .05, 0, { ink: 0, ry: i / 8 * PI }); }; lay(4, .03, '#d9c79c'); lay(3.5, .055, '#a9d3d8'); lay(2.6, .08, '#8fc1cf'); for (let i = 0; i < 19; i++) { const a = i / 19 * PI * 2 + rnd(-.06, .06), r = 3.75 + rnd(-.15, .25), s = rnd(.5, .95); q.box(s, s * .55, s * .8, pick(STONE), sin(a) * r, .12, cos(a) * r, { ry: a + rnd(-.3, .3), rz: rnd(-.1, .1), ink: .5 }); }
      for (const [a, r, s] of [[.4, 2, .7], [1.1, 1.2, .5], [2.6, 2.3, .8], [3.3, 1.4, .55], [4.6, 2.2, .65]]) { q.box(s, .05, s, '#93c28c', sin(a) * r, .1, cos(a) * r, { ry: a, ink: .3 }); if (s > .6) { q.box(.24, .16, .24, '#f5d6e0', sin(a) * r, .2, cos(a) * r, { ry: a, ink: .3 }); q.box(.1, .2, .1, '#F7DD72', sin(a) * r, .22, cos(a) * r, { ink: 0 }); } }
      for (let i = 0; i < 26; i++) { const a = rnd(1.8, 4.1), r = rnd(3, 4.3), l = rnd(.9, 1.9), u = sin(a) * r, v = cos(a) * r; q.box(.07, l, .07, pick(['#a9b87e', '#98b07a']), u, l / 2, v, { ink: 0, sway: .07, rz: rnd(-.1, .1) }); if (i % 3 === 0) q.box(.14, .36, .14, WOOD3, u, l, v, { ink: 0, sway: .07 }); }
      for (const [a, l] of [[0, 1.5], [.25, 1], [-.2, .8]]) q.box(.05, l, .05, '#98b07a', sin(a) * 3, l / 2, cos(a) * 3, { ink: 0, sway: .06 }); }
    // tide pools
    for (const [x, z, s] of [[-83, 97, 1], [-96.4, 83, .9], [-78.4, 100, .75]]) { const q = g.group(x, height(x, z), z, rnd(0, 3)); q.box(2.2 * s, .1, 1.8 * s, '#a9d3d8', 0, .01, 0, { ink: 0 }); q.box(1.4 * s, .1, 1.1 * s, '#8fc1cf', .1, .025, 0, { ink: 0 }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; q.box(.6 * s, .4 * s, .5 * s, pick(STONE), sin(a) * 1.35 * s, .08, cos(a) * 1.15 * s, { ry: a, rz: rnd(-.2, .2), ink: .5 }); } q.box(.26, .06, .08, '#F6BD78', .2, .1, .2, { ink: .2, ry: .5 }); q.box(.26, .06, .08, '#F6BD78', .2, .1, .2, { ink: .2, ry: 2 }); }
    for (const [x, z] of [[-94.5, 79], [-90.6, 84.5], [-84.4, 92.8], [-79.6, 94.6], [-70.6, 97]]) tree(g, x, z, 'palm', rnd(.95, 1.2));
    put(g);

    // the flames move, so they are the only part of this that isn't baked
    const f = new G.Group(FX, Y + .2, FZ), fl = []; f.cull = 4; for (const [w, h, c, x, z] of [[.62, .9, '#f0a765', 0, 0], [.44, 1.25, '#F6BD78', .08, -.05], [.34, .8, '#F7DD72', -.14, .1], [.26, .6, '#F7DD72', .2, .14], [.2, .5, '#fbf0c4', 0, .06]]) fl.push(Object.assign(f.box(w, h, w, c, x, h / 2, z, { e: .75, ink: 0 }), { H: h })); const puffs = []; for (let i = 0; i < 5; i++) puffs.push(f.box(.2, .2, .2, '#e9e5db', 0, 0, 0, { ink: 0, e: .12 })); S.add(f);
    const L = { x: FX, y: Y + 1.3, z: FZ, r: 13, i: 2.2, c: '#ffb066' }; S.lights.push(L); let seat = null;
    G.on('update', () => {
      const P = G.player, T = G.time; if (hyp(P.x - FX, P.z - FZ) < 80) { fl.forEach((p, i) => { const h = p.H * (.78 + .24 * sin(T * (7 + i * 1.7) + i * 2) + .1 * sin(T * 17 + i)); p.set({ h, y: h / 2, ry: T * (.6 + i * .2), rz: sin(T * 5 + i) * .08 }); }); puffs.forEach((p, i) => { const t = (T * .22 + i / 5) % 1, s = (.1 + t * .26) * Math.min(1, (1 - t) * 3); p.set({ w: s, h: s, d: s, x: sin(t * 5 + i) * .25 + t * .8, y: 1.1 + t * 4.2, z: cos(t * 4 + i) * .2, ry: t * 3 + i }); }); } L.i = 2 + .3 * sin(T * 9) + .2 * sin(T * 23);
      if (seat) { const a = G.input.axis(); if (hyp(a.x, a.y) > .4 || G.input.eat('jump') || G.input.eat('use') || P.vehicle) stand(); }
    });
    function stand() { const s = seat; if (!s) return; seat = null; const P = G.player; P.control = true; P.model.pose = null; P.x = s.x - sin(s.a) * .8; P.z = s.z - cos(s.a) * .8; s.c.on = true; }
    for (const s of seats) G.addInteract({ x: s.x - sin(s.a) * .3, z: s.z - cos(s.a) * .3, y: Y, r: 1.35, label: 'sit by the fire', when: () => !seat, use() { const P = G.player; seat = s; s.c.on = false; P.x = s.x - sin(s.a) * .04; P.z = s.z - cos(s.a) * .04; P.y = Y; P.vx = P.vy = P.vz = 0; P.yaw = s.a + PI; P.control = false; P.model.pose = 'sit'; } });
    G.on('gamestart', stand);
  }

  // ---- the quiet forest: pines come from wild(), this is the floor and the lookout ----------------
  function forest() {
    const g = new G.Group(); trail(g, TRAILS[2]); trail(g, TRAILS[3]);
    for (let i = 0, n = 0; i < 900 && n < 46; i++) { const x = rnd(55, 97), z = rnd(-97, -55); if (free(x, z, .3) !== 'forest') continue; n++; const c = pick(['#e7a08f', '#F6BD78', '#e7a08f', '#CDB6EC']); mushroom(g, x, z, rnd(.7, 1.3), c); if (R() < .6) mushroom(g, x + .4, z + .2, rnd(.4, .7), c); }
    for (let i = 0, n = 0; i < 900 && n < 60; i++) { const x = rnd(55, 97), z = rnd(-97, -55); if (free(x, z, .2) !== 'forest') continue; n++; const y = height(x, z), a = rnd(0, 6); for (let k = 0; k < 5; k++) g.box(.13, .05, .8, pick(['#8fb58a', '#9dc296']), x + sin(a + k * 1.256) * .3, y + .26, z + cos(a + k * 1.256) * .3, { ink: 0, ry: a + k * 1.256, rx: -.35, sway: .03 }); }
    { const x = 61, z = -88, y = height(x, z), q = g.group(x, y, z, .7); q.box(.9, .9, 5.4, '#a07a56', 0, .42, 0); q.box(.7, .12, 5.2, '#a9c992', .02, .9, 0, { ink: 0 }); for (const e of [-1, 1]) { q.box(.74, .74, .04, '#e0c096', 0, .42, e * 2.71); q.box(.36, .36, .05, WOOD, 0, .42, e * 2.72); } q.box(.24, .9, .24, '#a07a56', .3, 1.1, 1, { rz: -.6 }); q.box(.5, .12, .4, '#F6BD78', .55, .5, -1, { ink: .5 }); q.box(.4, .12, .34, '#f8cc9a', .5, .68, -.7, { ink: .5 }); q.box(1.1, .8, 1.1, '#a07a56', 0, .3, 4); q.box(.86, .05, .86, '#e0c096', 0, .72, 4); G.phys.add({ x, z, hw: .45, hd: 2.7, yaw: .7, y0: 0, y1: y + .9, ghost: true }); G.phys.add({ kind: 'cyl', x: x + sin(.7) * 4, z: z + cos(.7) * 4, r: .55, y0: 0, y1: y + .7, ghost: true }); }
    // the lookout. stairs up the south side, a roof, a telescope pointed at nothing much
    const X = 87, Z = -86, Y = height(X, Z), H = 3.2, q = g.group(X, Y, Z);
    q.box(4.4, .2, 4.4, WOOD, 0, H - .1, 0, { solid: true }); for (let i = -3; i <= 3; i++) q.box(.04, .02, 4.3, WOOD3, i * .6, H + .005, 0, { ink: 0 });
    for (const a of [-1.95, 1.95]) for (const b of [-1.95, 1.95]) { q.box(.26, H + 3.7, .26, WOOD2, a, (H + 3.7) / 2 - .3, b, { solid: { ghost: true } }); q.box(.44, .3, .44, STONE[1], a, .1, b); }
    for (const e of [-1, 1]) { q.box(.12, .16, 4.9, WOOD3, e * 1.95, H / 2, 0, { rx: .68, ink: .6 }); q.box(.12, .16, 4.9, WOOD3, e * 1.95, H / 2, 0, { rx: -.68, ink: .6 }); }
    const rail = (w, x, z, ry) => { const r = q.group(x, H, z, ry); r.box(w, .12, .12, WOOD2, 0, 1, 0, { solid: { y0: Y + H - .2, y1: Y + H + 1.06, ghost: true, hd: .08 } }); r.box(w, .1, .08, WOOD, 0, .55, 0, { ink: .6 }); for (let i = -w / 2 + .4; i < w / 2 - .2; i += .55) r.box(.09, .9, .06, WOOD, i, .5, 0, { ink: .6 }); };
    rail(3.7, 0, -1.95, 0); rail(3.7, -1.95, 0, HP); rail(3.7, 1.95, 0, HP); rail(1.1, -1.35, 1.95, 0); rail(1.1, 1.35, 1.95, 0);
    q.pyr(5.4, 1.5, 5.4, '#c98f7d', 0, H + 4.1, 0); q.box(5.5, .16, 5.5, '#b57f6f', 0, H + 3.4, 0, { solid: true }); q.box(.12, 1.5, .12, WOOD2, 0, H + 5.4, 0); q.box(.8, .45, .05, '#F7DD72', .44, H + 5.85, 0, { sway: .06 });
    for (let i = 0; i < 7; i++) { const h = H - (i + 1) * .4, z = 2.2 + .3 + i * .6; q.box(1.6, .16, .64, WOOD, 0, h - .08, z, { solid: { y0: Y - .5 } }); q.box(1.5, .3, .06, WOOD3, 0, h - .3, z + .2, { ink: .3 }); } for (const e of [-1, 1]) { q.box(.12, .22, 5.1, WOOD2, e * .84, H / 2 - .1, 4.35, { rx: .588 }); q.box(.1, .1, 5.1, WOOD2, e * .84, H / 2 + .95, 4.35, { rx: .588 }); for (const i of [0, 2, 4, 6]) q.box(.09, 1.1, .09, WOOD2, e * .84, H - (i + 1) * .4 + .5, 2.5 + i * .6, { ink: .6 }); G.phys.add({ x: X + e * .9, z: Z + 4.35, hw: .06, hd: 2, y0: 0, y1: Y + H * .5 + .5, ghost: true }); }
    { const t = q.group(1.05, H, -1.05, 2.4); for (const a of [0, 2.1, 4.2]) t.box(.07, 1.2, .07, WOOD3, sin(a) * .22, .55, cos(a) * .22, { rx: cos(a) * -.32, rz: sin(a) * .32, ink: .5 }); t.box(.24, .24, 1, '#cfa15e', 0, 1.28, .1, { rx: -.12 }); t.box(.3, .3, .2, '#b98a4a', 0, 1.35, .62, { rx: -.12 }); }
    q.box(.3, .4, .3, '#ffe9b4', 0, H + 2.95, 0, { glow: 1 }); q.box(.36, .07, .36, INK, 0, H + 3.18, 0); q.box(.05, .2, .05, INK, 0, H + 3.28, 0, { ink: 0 }); S.lights.push({ x: X, y: Y + H + 1.8, z: Z, r: 10, i: 1.4, c: '#ffcf8a' });
    put(g);
  }

  // ---- out at sea
  function islet(g, x, z, s, kind) {
    const solid = Math.max(Math.abs(x), Math.abs(z)) < 158, q = g.group(x, 0, z, rnd(0, 1.5)), c = pick(STONE); q.box(5.4 * s, 1.6, 4.4 * s, SAND[0], 0, -.45, 0, { ink: 0 }); q.box(3.2 * s, 1.5, 5.6 * s, SAND[2], .6 * s, -.55, 0, { ink: 0 }); q.box(3.7 * s, 1.8 * s + 1, 3 * s, c, 0, .9 * s - .5, 0, { ink: .3, solid }); q.box(3.76 * s, .3, 3.06 * s, '#b2d09a', 0, 1.8 * s + .15, 0, { ink: 0 }); q.box(2 * s, 1.1 * s, 1.7 * s, pick(STONE), 1.6 * s, .4 * s, 1.3 * s, { ry: .5, ink: .3, solid });
    if (kind === 'rock') { q.box(1.5 * s, 2 * s, 1.3 * s, pick(STONE), -.4 * s, 2.6 * s, .1, { ry: .3, ink: .3 }); return; } const top = 1.8 * s + .3, n = Math.max(1, Math.round(s * 1.3));
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = n > 1 ? s : 0, u = sin(a) * r, v = cos(a) * r * .8, k = rnd(.8, 1.1); if (kind === 'pine') { q.box(.4 * k, 1.4 * k, .4 * k, WOOD3, u, top + .7 * k, v, { ink: .3 }); for (let j = 0; j < 3; j++) q.pyr((3.2 - j * .8) * k, 2 * k, (3.2 - j * .8) * k, PINE[i % 3][j % 2], u, top + (1.8 + j * 1.2) * k, v, { ink: 0 }); } else { q.box(.4, 2, .4, WOOD3, u, top + 1, v, { ink: .3 }); q.box(2.6 * k, 1.8 * k, 2.6 * k, '#9dc98b', u, top + 2.6, v, { ink: .1 }); q.box(1.8 * k, 1 * k, 1.8 * k, '#aed79b', u, top + 3.9, v, { ink: .1 }); } }
  }
  /* the far islands are only ever seen through the haze, so they are three terraces and some big trees */
  function isle(g, x, z, s, kind) {
    const q = g.group(x, 0, z, rnd(0, 1.5)), step = [[7, 5.4, 1.1, 0, 0], [4.8, 3.9, 2, -.5, .2], [2.6, 2.3, 3.1, -1, -.1]]; q.box(8.6 * s, 1.4, 6 * s, SAND[0], 0, -.3, 0, { ink: 0 }); q.box(6 * s, 1.4, 7.4 * s, SAND[2], .5 * s, -.4, 0, { ink: 0 });
    step.forEach(([w, d, h, u, v], i) => { q.box(w * s, h * s, d * s, STONE[i], u * s, h * s / 2, v * s, { ink: .3 }); q.box(w * s, .22 * s, d * s, i === 2 && kind === 'rock' ? SNOW : GRASS[i], u * s, h * s + .1 * s, v * s, { ink: 0 }); });
    for (const [u, v, h] of [[2.7, 1.6, 1.2], [2.9, -1.4, 1.2], [1.3, 1.6, 2.1], [1.4, -1.1, 2.1], [-1.4, .4, 3.2], [-.5, -.5, 3.2], [-3.2, 2, 1.2], [.2, 2.2, 1.2]]) { if (kind === 'rock' && h > 2) continue; const k = s * rnd(.36, .5), a = u * s, b = v * s, y = h * s; q.box(.4 * k, 1.6 * k, .4 * k, WOOD3, a, y + .8 * k, b, { ink: 0 }); if (kind === 'pine') for (let j = 0; j < 3; j++) q.pyr((3.2 - j * .8) * k, 2 * k, (3.2 - j * .8) * k, PINE[j][j % 2], a, y + (1.9 + j * 1.2) * k, b, { ink: 0 }); else { q.box(2.6 * k, 1.9 * k, 2.6 * k, '#9dc98b', a, y + 2.4 * k, b, { ink: 0 }); q.box(1.7 * k, 1.1 * k, 1.7 * k, '#aed79b', a, y + 3.8 * k, b, { ink: 0 }); } }
  }
  function sea() {
    const g = new G.Group(); for (const [x, z, s, k] of [[139, -88, 1.7, 'pine'], [-140, -46, 1.3, 'rock'], [46, -143, 1.5, 'oak'], [-52, 146, 1.6, 'oak'], [144, 62, 1.4, 'rock'], [-146, 104, 2, 'pine'], [30, 149, 1.1, 'rock'], [-128, -132, 1.8, 'pine'], [120, 128, 1.5, 'oak'], [-24, -148, 1.1, 'rock'], [214, -170, 5, 'pine'], [-236, 52, 5.5, 'oak'], [-64, -238, 6, 'pine'], [96, -250, 4, 'rock'], [250, 116, 5, 'oak'], [60, 246, 5, 'pine'], [-190, 206, 5, 'oak']]) (s > 3 ? isle : islet)(g, x, z, s > 3 ? s * .62 : s, k); put(g);
    const boats = [[190, -120, '#f6f1e6', '#e7a08f', 1.7, .05], [-60, -196, '#f7e3b6', '#9CCDE8', 1.5, -.04], [70, 200, '#f6f1e6', '#CDB6EC', 1.6, .045]].map(([x, z, sail, hull, s, v], i) => {
      const b = new G.Group(x, 0, z); b.scale = s; b.box(1.9, .9, 5, hull, 0, .35, -.4); b.box(1.96, .16, 5.06, CREAM, 0, .8, -.4); b.wedge(1.9, 1.9, .9, hull, 0, .35, 2.55, { rx: HP }); b.box(1.1, .6, 1.4, CREAM, 0, 1.1, -1.4); b.box(.16, 7.4, .16, WOOD2, 0, 4.4, .5); b.wedge(.08, 6, 3, sail, 0, 4.7, -1.15, { ry: PI }); b.wedge(.08, 4.6, 2, sail, 0, 3.9, 1.75); b.box(.1, .1, 3.2, WOOD2, 0, 1.6, -1.1); b.box(.06, .4, .8, '#F6BD78', 0, 8.2, .1); S.add(b); return { b, r: hyp(x, z), a: Math.atan2(x, z), v: v * .16, i };
    });
    G.on('update', () => { for (const o of boats) { const a = o.a + G.time * o.v, b = o.b; b.at(sin(a) * o.r, sin(G.time * .8 + o.i * 2) * .14, cos(a) * o.r, a + Math.sign(o.v) * HP); b.rz = sin(G.time * .7 + o.i) * .05; } });
  }
  function clouds() {
    const list = []; for (const [x, y, z, s] of [[-70, 52, -120, 1.5], [24, 60, -150, 1.8], [104, 50, -96, 1.2], [-128, 58, -20, 1.4], [70, 63, 30, 1], [-40, 55, 88, 1.3], [128, 56, 96, 1.6], [-8, 48, -196, 1.3], [-150, 62, -170, 2], [-120, 47, -285, 1.7], [36, 52, -320, 2.2], [150, 46, -270, 1.6]]) {
      const g = new G.Group(x, y, z, rnd(-.2, .2)); g.scale = s; const o = { ink: 0, e: .16 }, a = '#fbf9f3', b = '#f1efe9'; g.box(14, 2.4, 7, b, 0, 0, 0, o); g.box(9, 3.6, 5.6, a, -1.2, 1.8, .2, o); g.box(5.4, 3.4, 4.4, a, 1.6, 3.2, -.3, o); g.box(6, 2, 5, a, 6.6, .9, .8, o); g.box(4.6, 1.7, 4.2, b, -7.6, .3, -.6, o); S.add(g); list.push({ g, v: rnd(.5, .95) });
    }
    G.on('update', (dt) => { for (const c of list) { c.g.x += c.v * dt; if (c.g.x > 190) c.g.x -= 380; } });
  }
}

/* stepping stones through the two places this file looks after: the cove, then the forest */
const TRAILS = [[[-54, 54], [-62, 64], [-69, 74], [-75.5, 78.5]], [[-81, 85], [-85.5, 88.5]], [[54, -54], [60, -59.5]], [[59, -56.5], [72, -56], [85, -62], [88.5, -70], [87.4, -78]]];
