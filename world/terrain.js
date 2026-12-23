/* terrain.js: the shape of the island, and nothing else. every module asks this file
   how high the ground is and where the districts are. x is east, z is south, y is up.
   the sea is y = 0, ordinary ground is y = 2. */
import { clamp } from './engine.js';

export const HALF = 160, CELL = 2, GROUND = 2;
const N = HALF * 2 / CELL;

/* centre and half size of the flat pad each district may build on */
export const PLACES = {
  plaza: { x: 0, z: 0, hw: 13, hd: 13, name: 'the plaza' },
  dslabs: { x: 24, z: -24, hw: 16, hd: 16, name: "d's labs" },
  indiaapi: { x: -24, z: -24, hw: 16, hd: 16, name: 'india api' },
  workshops: { x: 24, z: 24, hw: 16, hd: 16, name: 'the workshops' },
  library: { x: -24, z: 24, hw: 16, hd: 16, name: 'the library' },
  homelab: { x: 0, z: -93, hw: 20, hd: 14, y: 6, name: 'the homelab' },
  arcade: { x: 91, z: 0, hw: 18, hd: 22, name: 'the arcade' },
  home: { x: 0, z: 91, hw: 22, hd: 17, name: 'home' },
  harbour: { x: -91, z: 0, hw: 17, hd: 22, name: 'the harbour' },
  mountain: { x: -76, z: -76, hw: 22, hd: 22, name: 'mount uptime' },
  forest: { x: 76, z: -76, hw: 22, hd: 22, name: 'the quiet forest' },
  alley: { x: 76, z: 76, hw: 22, hd: 22, name: 'the alley' },
  cove: { x: -76, z: 76, hw: 22, hd: 22, name: 'the cove' }
};
export const RING = { r: 62, w: 8 };           // the ring road: a circle, centre line r, width w
export const SPOKES = [                         // straight roads: from, to (centre line), width
  { x0: 0, z0: -13, x1: 0, z1: -58, w: 7 }, { x0: 0, z0: 13, x1: 0, z1: 58, w: 7 },
  { x0: 13, z0: 0, x1: 58, z1: 0, w: 7 }, { x0: -13, z0: 0, x1: -58, z1: 0, w: 7 },
  { x0: 0, z0: -66, x1: 0, z1: -79, w: 7 }, { x0: 0, z0: 66, x1: 0, z1: 76, w: 7 },
  { x0: 66, z0: 0, x1: 76, z1: 0, w: 7 }, { x0: -66, z0: 0, x1: -76, z1: 0, w: 7 }
];
/* the one sloped bit of ground: the road up to the homelab plateau */
export const RAMP = { x0: -3.5, x1: 3.5, z0: -78, z1: -66, y0: 6, y1: 2 };

const fract = (v) => v - Math.floor(v);
const h2 = (x, z) => fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453);
export function noise(x, z) { const i = Math.floor(x), j = Math.floor(z); let f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; }

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* metres to the nearest road or flat pad, 0 on one. the land only rolls where nobody built */
const FLAT = Object.keys(PLACES).filter((k) => k !== 'mountain' && k !== 'forest').map((k) => PLACES[k]);
export function roadDist(x, z) {
  let d = Math.abs(Math.hypot(x, z) - RING.r) - RING.w / 2;
  for (const s of SPOKES) { const ax = Math.max(Math.min(s.x0, s.x1) - x, 0, x - Math.max(s.x0, s.x1)), az = Math.max(Math.min(s.z0, s.z1) - z, 0, z - Math.max(s.z0, s.z1)); d = Math.min(d, Math.hypot(ax, az) - s.w / 2); }
  return Math.max(0, d);
}
function openness(x, z) { let d = roadDist(x, z); for (const p of FLAT) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - p.x) - p.hw), Math.max(0, Math.abs(z - p.z) - p.hd))); return d; }

function raw(x, z) {
  const s = Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2);
  const t = 118 - s + (noise(x * .05 + 9, z * .05 + 3) - .5) * 13;       // distance in from the shore
  if (t <= 0) return Math.max(-7, t * .26 - .12 * sm(0, -30, t) * 10 + (noise(x * .13, z * .13) - .5) * Math.min(1, -t * .1) * .8);
  let y = t < 10 ? .02 + t * .2 - Math.max(0, t - 8) ** 2 * .005 : GROUND;
  const open = openness(x, z), wild = sm(2, 15, open) * sm(9, 22, t);
  y += wild * (noise(x * .042 + 17, z * .042 + 5) * 1.5 + noise(x * .12, z * .12 + 9) * .32);
  const p = PLACES.homelab, dx = Math.max(0, Math.abs(x - p.x) - p.hw - 1.6), dz = Math.max(0, z - (p.z + p.hd + .8), p.z - p.hd - 1.6 - z), d = Math.hypot(dx, dz), rough = noise(x * .3 + 2, z * .3);
  if (d < 6 && t > 0) y = Math.max(y, GROUND + (p.y - GROUND) * (1 - sm(0, 2.6 + rough * 2.2, d)) * sm(0, 4, t));      // a rock shelf for the server
  if (z >= RAMP.z0 - 1 && z <= RAMP.z1 + 1 && Math.abs(x) < 10) { const k = Math.max(0, Math.min(1, (RAMP.z1 - z) / (RAMP.z1 - RAMP.z0))), ry = RAMP.y1 + (RAMP.y0 - RAMP.y1) * k; y = Math.abs(x) <= 4.01 ? ry : Math.max(y, ry + (y - ry) * sm(4.2, 9.5, Math.abs(x))); }
  // mount uptime: ridges and gullies, steep but walkable
  const m = Math.hypot(x + 76, z + 76) + (noise(x * .11, z * .11) - .5) * 8;
  if (m < 30) { const up = Math.max(0, 27 - m) * .62, r = 1 - Math.abs(noise(x * .16 + 40, z * .16) * 2 - 1), q = 1 - Math.abs(noise(x * .37, z * .37 + 8) * 2 - 1), e = Math.min(1, up / 5); y = Math.max(y, GROUND + up + ((r - .5) * 1.7 + (q - .5) * .7) * e * sm(2.5, 7, Math.hypot(x + 76, z + 76))); }
  // a low rise under the forest
  const f = Math.hypot(x - 84, z + 84) + (noise(x * .12 + 5, z * .12) - .5) * 7;
  if (f < 24) y = Math.max(y, GROUND + sm(24, 6, f) * 1.6);
  return y;
}
/* one height a metre, joined up smoothly. the ground you see is drawn from the same numbers */
export const GRID = HALF * 2 + 1; export const H = new Float32Array(GRID * GRID);
for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) H[j * GRID + i] = raw(i - HALF, j - HALF);
export function height(x, z) {
  const u = Math.max(0, Math.min(GRID - 1.001, x + HALF)), v = Math.max(0, Math.min(GRID - 1.001, z + HALF)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * GRID + i;
  return f + g < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + GRID] - H[k]) * g : H[k + GRID + 1] + (H[k + GRID] - H[k + GRID + 1]) * (1 - f) + (H[k + 1] - H[k + GRID + 1]) * (1 - g);
}
/* the old 2 m cells, still handy for drawing a map */
export const cells = N;
export function cell(i, j) { return i < 0 || j < 0 || i >= N || j >= N ? -7 : height((i + .5) * CELL - HALF, (j + .5) * CELL - HALF); }
export function onRoad(x, z, pad = 0) {
  if (Math.abs(Math.hypot(x, z) - RING.r) <= RING.w / 2 + pad) return true;
  for (const s of SPOKES) { const w = s.w / 2 + pad; if (x >= Math.min(s.x0, s.x1) - w && x <= Math.max(s.x0, s.x1) + w && z >= Math.min(s.z0, s.z1) - (s.x0 === s.x1 ? 0 : w) && z <= Math.max(s.z0, s.z1) + (s.x0 === s.x1 ? 0 : w) && (s.x0 === s.x1 ? Math.abs(x - s.x0) <= w : Math.abs(z - s.z0) <= w)) return true; }
  return false;
}
export function inPlace(x, z, pad = 0) { for (const k in PLACES) { const p = PLACES[k]; if (Math.abs(x - p.x) <= p.hw + pad && Math.abs(z - p.z) <= p.hd + pad) return k; } return null; }
export const placeAt = (x, z) => inPlace(x, z, 3);
export { clamp };
