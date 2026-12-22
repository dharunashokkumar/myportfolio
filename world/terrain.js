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

function raw(x, z) {
  const s = Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2);
  const t = 118 - s + (noise(x * .05 + 9, z * .05 + 3) - .5) * 13;       // distance in from the shore
  if (t <= 0) return Math.max(-4, Math.floor(t * .28 * 2) / 2);
  let y = t < 9 ? .5 + Math.floor(t / 9 * 3) / 2 : GROUND;
  const p = PLACES.homelab;
  if (Math.abs(x - p.x) <= p.hw + 2 && z <= p.z + p.hd + 1 && z >= p.z - p.hd - 2 && t > 2) return p.y;
  // mount uptime: one metre terraces, so it can be climbed by jumping
  const m = Math.hypot(x + 76, z + 76) + (noise(x * .11, z * .11) - .5) * 8;
  if (m < 27) y = Math.max(y, GROUND + Math.floor((27 - m) * .62));
  // a low rise under the forest
  const f = Math.hypot(x - 84, z + 84) + (noise(x * .12 + 5, z * .12) - .5) * 7;
  if (f < 21) y = Math.max(y, GROUND + Math.min(3, Math.floor((21 - f) * .22)) * .5);
  return y;
}
const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = raw((i + .5) * CELL - HALF, (j + .5) * CELL - HALF);

/* height of the 2 m cell under a point (stepped, like the blocks you see) */
export function cell(i, j) { return i < 0 || j < 0 || i >= N || j >= N ? -4 : H[j * N + i]; }
export const cells = N;
export function height(x, z) {
  if (x >= RAMP.x0 && x <= RAMP.x1 && z >= RAMP.z0 && z <= RAMP.z1) return RAMP.y0 + (RAMP.y1 - RAMP.y0) * (z - RAMP.z0) / (RAMP.z1 - RAMP.z0);
  return cell(Math.floor((x + HALF) / CELL), Math.floor((z + HALF) / CELL));
}
export function onRoad(x, z, pad = 0) {
  if (Math.abs(Math.hypot(x, z) - RING.r) <= RING.w / 2 + pad) return true;
  for (const s of SPOKES) { const w = s.w / 2 + pad; if (x >= Math.min(s.x0, s.x1) - w && x <= Math.max(s.x0, s.x1) + w && z >= Math.min(s.z0, s.z1) - (s.x0 === s.x1 ? 0 : w) && z <= Math.max(s.z0, s.z1) + (s.x0 === s.x1 ? 0 : w) && (s.x0 === s.x1 ? Math.abs(x - s.x0) <= w : Math.abs(z - s.z0) <= w)) return true; }
  return false;
}
export function inPlace(x, z, pad = 0) { for (const k in PLACES) { const p = PLACES[k]; if (Math.abs(x - p.x) <= p.hw + pad && Math.abs(z - p.z) <= p.hd + pad) return k; } return null; }
export const placeAt = (x, z) => inPlace(x, z, 3);
export { clamp };
