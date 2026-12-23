/* land.js: decides where grass may grow. every static thing that touches the ground leaves a
   footprint here while the island is built, so no blade ever comes up through a floor, and
   tall things leave a soft dark patch where they meet the ground. */
import { HALF, GRID, H, height, noise, roadDist, PLACES } from './terrain.js';

const N = 1024, S = N / (2 * HALF), kill = new Uint8Array(N * N), tall = new Uint8Array(N * N);
/* called by scene.addStatic with the matrix of each part */
export function foot(m) {
  const ex = (Math.abs(m[0]) + Math.abs(m[4]) + Math.abs(m[8])) / 2, ey = (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) / 2, ez = (Math.abs(m[2]) + Math.abs(m[6]) + Math.abs(m[10])) / 2, x = m[12], y = m[13], z = m[14]; if (ex < .06 && ez < .06 || Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1) return;
  const g = height(x, z), up = y + ey - g; if (y - ey > g + .5 || up < .01) return; const pad = .12, sx = Math.hypot(m[0], m[1], m[2]) / 2, sz = Math.hypot(m[8], m[9], m[10]) / 2, up1 = Math.abs(m[5]) > .7 * Math.hypot(m[4], m[5], m[6]), yaw = Math.atan2(m[8], m[10]), c = Math.cos(yaw), s = Math.sin(yaw), t = Math.min(255, up * 190);
  for (let j = Math.max(0, Math.floor((z - ez - pad + HALF) * S)); j <= Math.min(N - 1, Math.ceil((z + ez + pad + HALF) * S)); j++) for (let i = Math.max(0, Math.floor((x - ex - pad + HALF) * S)); i <= Math.min(N - 1, Math.ceil((x + ex + pad + HALF) * S)); i++) { const dx = (i + .5) / S - HALF - x, dz = (j + .5) / S - HALF - z; if (up1 && (Math.abs(dx * c - dz * s) > sx + pad || Math.abs(dx * s + dz * c) > sz + pad)) continue; const k = j * N + i; kill[k] = 255; if (t > tall[k]) tall[k] = t; }
}
/* is there a floor, a path or a slab here? the route finder likes those better than grass */
export function paved(x, z) { const i = Math.floor((x + HALF) * S), j = Math.floor((z + HALF) * S); return i >= 0 && j >= 0 && i < N && j < N && kill[j * N + i] > 0; }
function blur(a, r) { const b = new Uint8Array(a.length), w = 2 * r + 1; for (let j = 0; j < N; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[j * N + Math.max(0, Math.min(N - 1, i))]; for (let i = 0; i < N; i++) { b[i * N + j] = s / w; s += a[j * N + Math.min(N - 1, i + r + 1)] - a[j * N + Math.max(0, i - r)]; } } return b; }
export function mask() {
  const ao = blur(blur(blur(blur(tall, 3), 3), 2), 2), d = new Uint8Array(N * N * 4), G = GRID, soil = new Float32Array(G * G * 2);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const h = H[j * G + i], x = i - HALF, z = j - HALF, k = (j * G + i) * 2; if (h < 1.3) continue; const sl = Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2, rd = roadDist(x, z); let pad = 9; for (const p in PLACES) if (p !== 'forest' && p !== 'mountain' && p !== 'cove') { const q = PLACES[p]; pad = Math.min(pad, Math.hypot(Math.max(0, Math.abs(x - q.x) - q.hw), Math.max(0, Math.abs(z - q.z) - q.hd))); }
    const st = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; soil[k] = st(1.45, 1.95, h) * (1 - st(.32, .55, sl)) * st(.15, .6, rd) * (1 - st(8, 13, h)) * (.55 + .45 * st(.22, .5, noise(x * .13 + 60, z * .13))); soil[k + 1] = 1 - st(.5, 7, Math.min(pad, rd));
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / S, v = (j + .5) / S, a = Math.min(G - 2, u | 0), b = Math.min(G - 2, v | 0), f = u - a, g = v - b, k = (b * G + a) * 2, o = (j * N + i) * 4, L = (q) => (soil[k + q] * (1 - f) + soil[k + 2 + q] * f) * (1 - g) + (soil[k + G * 2 + q] * (1 - f) + soil[k + G * 2 + 2 + q] * f) * g; d[o] = kill[j * N + i] ? 0 : L(0) * 255; d[o + 1] = ao[j * N + i]; d[o + 2] = L(1) * 255; d[o + 3] = 255; }
  return { n: N, d };
}
