/* engine.js: the renderer. webgl2, no library. everything is an instance of a shape from
   shapes.js, wearing a material from textures.js, lit by shaders.js. groups hold parts and
   other groups; a static group is baked once into chunks, a dynamic one is walked every
   frame. see CONTRACT.md for how to use it. */
import { SHAPES, LOW, LEAFY } from './shapes.js';
import { MAT, LAYERS, TEX, FS_MAT, FS_NOISE3, LEAFT, LEAFN, leafSheets, guess } from './textures.js';
import * as SH from './shaders.js';

export const hex = (h) => {
  if (Array.isArray(h)) return h;
  h = h.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, '$&$&');
  const n = parseInt(h, 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- matrices (column major, 16 floats) ---------------------------------------
const M = () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
function compose(o, x, y, z, rx, ry, rz, sx, sy, sz) { // T * Ry * Rx * Rz * S
  const cx = Math.cos(rx), sX = Math.sin(rx), cy = Math.cos(ry), sY = Math.sin(ry), cz = Math.cos(rz), sZ = Math.sin(rz);
  o[0] = (cy * cz + sY * sX * sZ) * sx; o[1] = cx * sZ * sx; o[2] = (-sY * cz + cy * sX * sZ) * sx; o[3] = 0;
  o[4] = (-cy * sZ + sY * sX * cz) * sy; o[5] = cx * cz * sy; o[6] = (sY * sZ + cy * sX * cz) * sy; o[7] = 0;
  o[8] = sY * cx * sz; o[9] = -sX * sz; o[10] = cy * cx * sz; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}
function mul(o, a, b) {
  for (let c = 0; c < 16; c += 4) {
    const x = b[c], y = b[c + 1], z = b[c + 2], w = b[c + 3];
    o[c] = a[0] * x + a[4] * y + a[8] * z + a[12] * w;
    o[c + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w;
    o[c + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w;
    o[c + 3] = a[3] * x + a[7] * y + a[11] * z + a[15] * w;
  }
  return o;
}
function invert(o, m) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
  const G = i * p - j * n, H = i * q - k * n, I = i * r - l * n, J = j * q - k * p, K = j * r - l * p, L = k * r - l * q;
  const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  o[0] = (f * L - g * K + h * J) * t; o[1] = (c * K - b * L - d * J) * t; o[2] = (p * F - q * E + r * D) * t; o[3] = (k * E - j * F - l * D) * t;
  o[4] = (g * I - e * L - h * H) * t; o[5] = (a * L - c * I + d * H) * t; o[6] = (q * C - n * F - r * B) * t; o[7] = (i * F - k * C + l * B) * t;
  o[8] = (e * K - f * I + h * G) * t; o[9] = (b * I - a * K - d * G) * t; o[10] = (n * E - p * C + r * A) * t; o[11] = (j * C - i * E - l * A) * t;
  o[12] = (f * H - e * J - g * G) * t; o[13] = (a * J - b * H + c * G) * t; o[14] = (p * B - n * D - q * A) * t; o[15] = (i * D - j * B + k * A) * t;
  return o;
}
function lookAt(o, e, t, roll = 0) {
  let fx = t[0] - e[0], fy = t[1] - e[1], fz = t[2] - e[2], l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
  let sx = -fz, sz = fx; l = Math.hypot(sx, sz); if (l < 1e-5) { sx = 1; sz = 0; } else { sx /= l; sz /= l; }
  let sy = 0, ux = -sz * fy, uy = sz * fx - sx * fz, uz = sx * fy;
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const ax = sx * c + ux * s, ay = sy * c + uy * s, az = sz * c + uz * s; ux = ux * c - sx * s; uy = uy * c - sy * s; uz = uz * c - sz * s; sx = ax; sy = ay; sz = az; }
  o[0] = sx; o[4] = sy; o[8] = sz; o[12] = -(sx * e[0] + sy * e[1] + sz * e[2]);
  o[1] = ux; o[5] = uy; o[9] = uz; o[13] = -(ux * e[0] + uy * e[1] + uz * e[2]);
  o[2] = -fx; o[6] = -fy; o[10] = -fz; o[14] = fx * e[0] + fy * e[1] + fz * e[2];
  o[3] = o[7] = o[11] = 0; o[15] = 1; return o;
}
function persp(o, fov, asp, n, f) { o.fill(0); const t = 1 / Math.tan(fov / 2); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function ortho(o, r, n, f) { o.fill(0); o[0] = o[5] = 1 / r; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }

// ---- scene graph ------------------------------------------------------------------
const LEAFD = { leaf: 'broad', leaflow: 'broad', bough: 'fir', frond: 'palm', tuft: 'fern' };
export class Part {
  constructor(shape, w, h, d, c, x, y, z, o = {}) {
    this.shape = shape; this.w = w; this.h = h; this.d = d; this.x = x; this.y = y; this.z = z;
    this.rx = o.rx || 0; this.ry = o.ry || 0; this.rz = o.rz || 0;
    this.c = c && hex(c); this.e = o.e || 0; this.glow = o.glow || 0; this.sway = o.sway || 0; this.rnd = o.round ?? .5;
    this.solid = o.solid || false; this.visible = true; this.m = M(); this.dirty = true; this.uv = null;
    if (this.sway && shape === 'box' && c) this.grow();                    // a swaying box was always meant to be a plant
    this.mat = LEAFY[this.shape] ? LEAFT[o.leaf || this.leaf || LEAFD[this.shape]] ?? 0 : o.mat ? MAT[o.mat] : c ? MAT[this.sway && !this.glow && Math.min(w, h, d) < .2 && Math.max(w, h, d) > .2 ? 'fabric' : typeof c === 'string' ? guess(c.toLowerCase(), ...this.c, w, h, d, shape) : 'paint'] : 0;
  }
  /* leafy greens become clumps of real leaves, big pastel ones blossom, small ones turn into petals */
  grow() {
    const [r, g, b] = this.c, { w, h, d } = this, lo = Math.min(w, h, d), hi = Math.max(w, h, d); if (lo < .04 || hi / lo > 3.4) return; const green = g > r * 1.0 && g > b * 1.02, flower = !green && Math.max(r, g, b) - Math.min(r, g, b) > .12;
    if (hi < .24) { if (flower || !green) { this.shape = 'soft'; this.rnd = .95; } else { this.shape = 'leaf'; this.leaf = 'broad'; } return; } if (!green && !flower) return;
    this.shape = 'leaf'; this.leaf = green ? 'broad' : 'blossom'; this.w = w * 1.32; this.h = h * 1.42; this.d = d * 1.32; this.sway = Math.min(.06, this.sway);
  }
  set(o) { for (const k in o) this[k] = k === 'c' ? hex(o[k]) : o[k]; this.dirty = true; return this; }
}
export class Group {
  constructor(x = 0, y = 0, z = 0, ry = 0) {
    this.x = x; this.y = y; this.z = z; this.rx = 0; this.ry = ry; this.rz = 0; this.sx = this.sy = this.sz = 1;
    this.parts = []; this.kids = []; this.visible = true; this.cull = 0; this.w = M(); this.l = M(); this.parent = null; this.round = 0;      // round > 0: boxes made here are soft all over, 1 is a pill
  }
  set scale(s) { this.sx = this.sy = this.sz = s; }
  get scale() { return this.sx; }
  at(x, y, z, ry) { this.x = x; this.y = y; this.z = z; if (ry !== undefined) this.ry = ry; return this; }
  add(g) { if (g.parent) g.parent.remove(g); g.parent = this; this.kids.push(g); return g; }
  group(x, y, z, ry) { const g = new Group(x, y, z, ry); g.round = this.round; return this.add(g); }
  remove(g) { const l = g instanceof Part ? this.parts : this.kids, i = l.indexOf(g); if (i >= 0) l.splice(i, 1); g.parent = null; }
  clear() { this.parts.length = 0; this.kids.length = 0; }
  part(shape, w, h, d, c, x = 0, y = 0, z = 0, o) { const p = new Part(shape, w, h, d, c, x, y, z, o); this.parts.push(p); return p; }
  box(w, h, d, c, x, y, z, o) { if (this.round && !(o && (o.sway || o.hard))) return this.part('soft', w, h, d, c, x, y, z, { round: this.round, ...o }); return this.part('box', w, h, d, c, x, y, z, o); }
  soft(w, h, d, c, x, y, z, o) { return this.part('soft', w, h, d, c, x, y, z, o); }
  cyl(r, h, c, x, y, z, o) { return this.part('cyl', r * 2, h, r * 2, c, x, y, z, o); }
  cone(r, h, c, x, y, z, o) { return this.part('cone', r * 2, h, r * 2, c, x, y, z, o); }
  sphere(r, c, x, y, z, o) { return this.part('sphere', r * 2, r * 2, r * 2, c, x, y, z, o); }
  wedge(w, h, d, c, x, y, z, o) { return this.part('wedge', w, h, d, c, x, y, z, o); }
  prism(w, h, d, c, x, y, z, o) { return this.part('prism', w, h, d, c, x, y, z, o); }
  pyr(w, h, d, c, x, y, z, o) { return this.part('pyr', w, h, d, c, x, y, z, o); }
  /* text on a flat quad facing +z. size is the letter height in metres. */
  text(str, o = {}) {
    const size = o.size || .5, px = o.px || 56, pad = o.pad ?? (o.bg ? .35 : .08), lines = String(str).split('\n'), lh = 1.3;
    const font = `${o.weight || 900} ${px}px Merriweather, Georgia, serif`;
    const mc = Group._mc || (Group._mc = document.createElement('canvas').getContext('2d')); mc.font = font;
    const tw = Math.max(...lines.map((l) => mc.measureText(l).width));
    const W = Math.ceil(tw + pad * 2 * px), H = Math.ceil(lines.length * lh * px + pad * px);
    return this.paint(W, H, (c) => {
      if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); }
      c.font = font; c.fillStyle = o.color || '#3b3835'; c.textBaseline = 'middle'; c.textAlign = o.align || 'center';
      const tx = o.align === 'left' ? pad * px : o.align === 'right' ? W - pad * px : W / 2;
      lines.forEach((l, i) => c.fillText(l, tx, pad * px / 2 + (i + .52) * lh * px));
    }, { ...o, w: W / px * size, h: H / px * size, key: o.live ? null : `t|${str}|${font}|${o.color}|${o.bg}|${pad}|${o.align}` });
  }
  /* paint(pxW, pxH, draw(ctx, w, h), {w, h in metres, x, y, z, ry...}). call part.repaint() to redraw. */
  paint(pw, ph, draw, o = {}) {
    const p = this.part('quad', o.w || pw / 100, o.h || ph / 100, 1, null, o.x || 0, o.y || 0, o.z || 0, o);
    const a = Atlas.get(pw, ph, draw, o.key); p.uv = a.uv; p.repaint = () => Atlas.draw(a); return p;
  }
}
/* all text and painted panels share a stack of 2048 px sheets. shelves are kept open and a
   new rectangle goes on the one that wastes least. the sheet number is the whole part of uv.x */
const Atlas = {
  S: 2048, MAX: 6, map: new Map(), pages: [], items: [],
  page() { const cv = document.createElement('canvas'); cv.width = cv.height = this.S; const p = { cv, c: cv.getContext('2d'), y: 2, shelves: [], dirty: true }; this.pages.push(p); return p; },
  find(W, H) {
    let best = null; for (const p of this.pages) for (const s of p.shelves) if (s.h >= H && s.h <= H * 1.3 + 6 && s.x + W + 4 <= this.S && (!best || s.h < best.s.h)) best = { p, s };
    if (!best) { let p = this.pages.find((q) => q.y + H + 4 <= this.S); if (!p) { if (this.pages.length >= this.MAX) return null; p = this.page(); } const s = { x: 2, y: p.y, h: H }; p.shelves.push(s); p.y += H + 4; best = { p, s }; }
    const r = { p: best.p, x: best.s.x, y: best.s.y }; best.s.x += W + 4; return r;
  },
  get(w, h, draw, key) {
    if (key && this.map.has(key)) return this.map.get(key);
    let s = 1; if (w > this.S - 8) s = (this.S - 8) / w; const W = Math.ceil(w * s), H = Math.ceil(h * s), r = this.find(W, H);
    if (!r) { console.warn('[atlas] full, text dropped:', key); return { uv: [0, 0, 0, 0] }; }
    const a = { p: r.p, x: r.x, y: r.y, w, h, W, H, s, fn: draw, uv: [this.pages.indexOf(r.p) + r.x / this.S, r.y / this.S, W / this.S, H / this.S] };
    if (key) this.map.set(key, a); this.items.push(a); this.draw(a); return a;
  },
  draw(a) { if (!a.fn) return; const c = a.p.c; c.save(); c.clearRect(a.x, a.y, a.W, a.H); c.beginPath(); c.rect(a.x, a.y, a.W, a.H); c.clip(); c.translate(a.x, a.y); c.scale(a.s, a.s); a.fn(c, a.w, a.h); c.restore(); a.p.dirty = true; },
  redraw() { this.items.forEach((a) => this.draw(a)); }
};
export const redrawText = () => Atlas.redraw();

const STRIDE = 20, CHUNK = 48;
class Buf { constructor() { this.a = new Float32Array(STRIDE * 64); this.n = 0; }
  push(m, p) {
    let i = this.n * STRIDE; if (i + STRIDE > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a; a[i] = m[0]; a[i + 1] = m[4]; a[i + 2] = m[8]; a[i + 3] = m[12]; a[i + 4] = m[1]; a[i + 5] = m[5]; a[i + 6] = m[9]; a[i + 7] = m[13]; a[i + 8] = m[2]; a[i + 9] = m[6]; a[i + 10] = m[10]; a[i + 11] = m[14];
    if (p.uv) { a[i + 12] = p.uv[0]; a[i + 13] = p.uv[1]; a[i + 14] = p.uv[2]; a[i + 15] = p.uv[3]; } else { a[i + 12] = p.c[0]; a[i + 13] = p.c[1]; a[i + 14] = p.c[2]; a[i + 15] = 1; }
    a[i + 16] = p.mat + Math.min(.98, p.rnd); a[i + 17] = p.sway; a[i + 18] = p.glow; a[i + 19] = p.e; this.n++;
  } }
/* a rough twin for a mesh that has none: corners that share a cell become one corner */
function rough(v) {
  const n = v.length / 8, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = v[i * 8 + k]; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; }
  const big = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, N = [0, 1, 2].map((k) => Math.max(2, Math.round((hi[k] - lo[k]) / big * 9))), id = new Int32Array(n), cells = new Map();
  for (let i = 0; i < n; i++) { let c = 0; for (let k = 0; k < 3; k++) c = c * 16 + Math.min(N[k] - 1, Math.floor((v[i * 8 + k] - lo[k]) / ((hi[k] - lo[k]) || 1) * N[k])); id[i] = c; let q = cells.get(c); if (!q) cells.set(c, q = [0, 0, 0, 0]); q[0] += v[i * 8]; q[1] += v[i * 8 + 1]; q[2] += v[i * 8 + 2]; q[3]++; }
  const out = [], seen = new Set(); for (let i = 0; i < n; i += 3) { const a = id[i], b = id[i + 1], c = id[i + 2]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), key = m === a ? a + '.' + b + '.' + c : m === b ? b + '.' + c + '.' + a : c + '.' + a + '.' + b; if (seen.has(key)) continue; seen.add(key); for (let k = i; k < i + 3; k++) { const q = cells.get(id[k]); out.push(q[0] / q[3], q[1] / q[3], q[2] / q[3], ...v.subarray(k * 8 + 3, k * 8 + 8)); } }
  return out.length && out.length < v.length * .7 ? new Float32Array(out) : v;
}
const TMP = M();
function walk(g, parentW, fn) {
  if (!g.visible) return;
  compose(g.l, g.x, g.y, g.z, g.rx, g.ry, g.rz, g.sx, g.sy, g.sz);
  if (parentW) mul(g.w, parentW, g.l); else g.w.set(g.l);
  for (const p of g.parts) { if (!p.visible) continue; if (p.dirty) { compose(p.m, p.x, p.y, p.z, p.rx, p.ry, p.rz, p.w, p.h, p.d); p.dirty = false; } fn(p, mul(TMP, g.w, p.m)); }
  for (const k of g.kids) walk(k, g.w, fn);
}
export class Scene {
  constructor(phys) { this.phys = phys || null; this.chunks = new Map(); this.dyn = new Set(); this.lights = []; this.water = false; this.env = null; this.sky = true; this.foot = null; }
  /* bake a group forever. parts with solid:true become colliders. */
  addStatic(g) {
    walk(g, null, (p, m) => {
      const key = Math.floor(m[12] / CHUNK) + ',' + Math.floor(m[14] / CHUNK);
      let c = this.chunks.get(key); if (!c) this.chunks.set(key, c = { bufs: {}, vao: {}, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], dirty: true });
      (c.bufs[p.shape] || (c.bufs[p.shape] = new Buf())).push(m, p); c.dirty = true;
      for (let a = 0; a < 3; a++) { const e = (Math.abs(m[a]) + Math.abs(m[4 + a]) + Math.abs(m[8 + a])) / 2; c.min[a] = Math.min(c.min[a], m[12 + a] - e); c.max[a] = Math.max(c.max[a], m[12 + a] + e); }
      if (p.solid && this.phys) this.phys.fromMatrix(p.shape, m, p); if (this.foot && !p.uv && !p.sway && !LEAFY[p.shape]) this.foot(m);
    });
    return g;
  }
  add(g) { this.dyn.add(g); return g; }
  remove(g) { this.dyn.delete(g); }
}

// ---- time of day: hour -> light -------------------------------------------------------------
const KEYS = [ // hour, sun colour, power, sky light, power, bounce light, power, night, exposure
  [0, '#a9c2f2', .52, '#5f7fc0', .25, '#2c3856', .16, 1, 2.2],
  [4.9, '#a9c2f2', .40, '#6a82be', .25, '#343c58', .16, 1, 2.1],
  [5.5, '#d8a0a0', .05, '#8c8fc0', .28, '#4f4860', .17, .75, 1.75],
  [6.4, '#ff9a55', 2, '#9aa8d4', .42, '#6b5a52', .25, .12, 1.25],
  [8, '#ffdcae', 3.5, '#a4c2ea', .60, '#8a7c62', .34, 0, .92],
  [13, '#fff1dc', 4.1, '#a6c6ef', .68, '#93876a', .40, 0, .82],
  [16.4, '#ffd9a0', 3.8, '#a6bde6', .60, '#8c7858', .36, 0, .90],
  [18.2, '#ff9a50', 3.0, '#a498ca', .46, '#7a5c4c', .28, .22, 1.10],
  [19.1, '#ff6236', 1.5, '#a07cba', .40, '#6a4852', .24, .72, 1.40],
  [19.5, '#e0657a', .05, '#8a74b4', .34, '#51405a', .19, .9, 1.65],
  [20.7, '#a9c2f2', .48, '#5f78bc', .27, '#2f3a58', .17, 1, 2.15],
  [24, '#a9c2f2', .52, '#5f7fc0', .25, '#2c3856', .16, 1, 2.2]
];
const lin = (h) => hex(h).map((v) => Math.pow(v, 2.2));
export function daylight(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), mv = (k) => lerp(a[k], b[k], t), mc = (k, p) => { const x = lin(a[k]), y = lin(b[k]), s = mv(p); return [0, 1, 2].map((j) => lerp(x[j], y[j], t) * s); };
  const day = h > 5.5 && h < 19.5, ang = (h - 5.6) / 13.8 * Math.PI, dir = (an, lo) => { const v = [Math.cos(an) * .9, Math.max(Math.sin(an) * .92, lo), .40], l = Math.hypot(...v); return v.map((q) => q / l); };
  const ssun = dir(h > 22 || h < 3 ? -1.4 : ang, -1), sun = day ? dir(ang, .085) : dir(.5 + ((h + 24 - 19.5) % 24) / 10 * 2.1, .4);
  return { sun, ssun, atmo: 1, sunc: mc(1, 2), amb: mc(3, 4), gnd: mc(5, 6), night: mv(7), expo: mv(8), fogd: .0017, cov: .47 + .09 * Math.sin(h * .8), top: [.12, .30, .62], fog: [.62, .70, .78], fogs: [.9, .78, .6], orb: [2, 1.8, 1.5] };
}

// ---- the engine ----------------------------------------------------------------------------
const TIERS = { high: { sh: 2048, ao: 1, cl: .5, steps: 44, grass: 1, ssr: 1 }, medium: { sh: 2048, ao: 1, cl: .34, steps: 22, grass: .5, ssr: 0 }, low: { sh: 1024, ao: 0, cl: 0, steps: 0, grass: .16, ssr: 0 } };
export function createEngine(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  if (!gl) return null;
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), par = gl.getExtension('KHR_parallel_shader_compile'), ani = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('OES_texture_float_linear');
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  let tier = opt.tier || (opt.low || /swiftshader|llvmpipe|basic render/i.test(gpu) ? 'low' : opt.touch || /intel|uhd|iris|mali|adreno|powervr/i.test(gpu) ? 'medium' : 'high'), Q = TIERS[tier];
  const NL = tier === 'low' ? 4 : tier === 'medium' ? 7 : 10, HF = hdr ? gl.RGBA16F : gl.RGBA8, HT = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  // programs are all sent off at once and only looked at when they are ready
  const progs = []; function prog(vs, fs) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s.replace(/\bNL\b/g, NL).replace(/\bSHN\b/g, tier === 'low' ? 4 : tier === 'medium' ? 8 : 12)); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p);
    const o = { p, sh, u: null, need() { if (o.u) return o; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const h of sh) if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error('[shader]', gl.getShaderInfoLog(h)); console.error('[link]', gl.getProgramInfoLog(p)); } o.u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); o.u[n] = gl.getUniformLocation(p, n); } return o; } };
    progs.push(o); return o;
  }
  const P = { main: prog(SH.VS, SH.FS), leaf: prog(SH.VS, SH.FSLEAF.replace(/\bSHN\b/g, tier === 'high' ? 6 : 4)), quad: prog(SH.VS, SH.FSQUAD), shadow: prog(SH.VSS, SH.FSS), shleaf: prog(SH.VSS, SH.FSSL), land: prog(SH.VSG, SH.FSG), grass: prog(SH.VSGR, SH.FSGR), sky: prog(SH.VSQ, SH.FSSKY), pano: prog(SH.VSQ, SH.FSPANO), cloud: prog(SH.VSQ, SH.FSCLOUD), water: prog(SH.VSW, SH.FSW), ao: prog(SH.VSQ, SH.FSAO), aob: prog(SH.VSQ, SH.FSAOB), down: prog(SH.VSQ, SH.FSDOWN), up: prog(SH.VSQ, SH.FSUP), ray: prog(SH.VSQ, SH.FSRAY), post: prog(SH.VSQ, SH.FSPOST) };
  const mats = Array.from({ length: LAYERS }, (_, i) => prog(SH.VSQ, FS_MAT.replace('uniform int u_l;', `const int u_l=${i};`))), n3 = prog(SH.VSQ, FS_NOISE3);
  async function ready(tell) { const all = progs.length; if (par) for (let i = 0; i < 900; i++) { const n = progs.filter((o) => gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)).length; if (tell) tell(n / all); if (n === all) break; await new Promise((r) => setTimeout(r, 16)); } for (const o of progs) o.need(); bake(); }

  // ---- textures -------------------------------------------------------------------------------
  const empty = gl.createVertexArray(), fb0 = gl.createFramebuffer(), A2 = gl.TEXTURE_2D_ARRAY, T3 = gl.TEXTURE_3D, T2 = gl.TEXTURE_2D;
  const U = { sh: 0, at: 1, mat: 2, leaf: 3, pano: 4, hm: 5, mask: 6, col: 7, dep: 8, n3: 9, pano0: 10, cld: 11, a: 12, ao: 13, bl: 14, ray: 15 };
  const bind = (unit, target, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); };
  const wrap = (t, min, mag, w) => { gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, mag); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) if (k !== gl.TEXTURE_WRAP_R || t === T3) gl.texParameteri(t, k, w); };
  const matT = gl.createTexture(), n3T = gl.createTexture(), leafT = gl.createTexture(); const tri = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function bake() {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0);
    bind(U.mat, A2, matT); gl.texStorage3D(A2, 10, gl.RGBA8, TEX, TEX, LAYERS); wrap(A2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT); if (ani) gl.texParameterf(A2, ani.TEXTURE_MAX_ANISOTROPY_EXT, tier === 'low' ? 2 : 8);
    gl.viewport(0, 0, TEX, TEX); mats.forEach((m, i) => { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, matT, 0, i); gl.useProgram(m.p); gl.uniform1f(m.u.u_px, TEX); tri(); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(A2);
    const Z = 64; bind(U.n3, T3, n3T); gl.texStorage3D(T3, 1, gl.RGBA8, Z, Z, Z); wrap(T3, gl.LINEAR, gl.LINEAR, gl.REPEAT); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0); gl.viewport(0, 0, Z, Z); gl.useProgram(n3.p); for (let i = 0; i < Z; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, n3T, 0, i); gl.uniform1f(n3.u.u_z, (i + .5) / Z); tri(); } gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    bind(U.leaf, A2, leafT); gl.texStorage3D(A2, 9, gl.RGBA8, 512, 512, LEAFN); wrap(A2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); leafSheets(512).forEach((cv, i) => gl.texSubImage3D(A2, 0, 0, 0, i, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(A2);
  }

  // ---- meshes and instances ------------------------------------------------------------------------
  const kind = (k) => k === 'box' ? 1 : k === 'soft' ? 2 : LEAFY[k] ? 3 : k === 'quad' ? 4 : 0;
  const mesh = {}; for (const k in SHAPES) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, SHAPES[k], gl.STATIC_DRAW); mesh[k] = { b, n: SHAPES[k].length / 8, kind: kind(k) }; } const lite = {}; for (const k in LOW) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, LOW[k], gl.STATIC_DRAW); lite[k] = { b, n: LOW[k].length / 8 }; } for (const k in mesh) if (!lite[k]) { const t = mesh[k].kind < 3 && mesh[k].n > 180 ? rough(SHAPES[k]) : SHAPES[k]; if (t === SHAPES[k]) lite[k] = mesh[k]; else { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, t, gl.STATIC_DRAW); lite[k] = { b, n: t.length / 8 }; } }
  for (const k in mesh) { const v = SHAPES[k], q = mesh[k].dim = [0, 0, 0]; for (let i = 0; i < v.length; i++) if (i % 8 < 3) q[i % 8] = Math.max(q[i % 8], Math.abs(v[i]) * 2); }
  function vao(shape, ib, set = mesh) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, set[shape].b);
    for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [7, 2, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
    gl.bindVertexArray(null); return v;
  }
  const dyn = {}, dynF = {}; for (const k in SHAPES) { const ib = gl.createBuffer(); dyn[k] = { buf: new Buf(), ib, vao: vao(k, ib), low: vao(k, ib, lite), cap: 0 }; const fb = gl.createBuffer(); dynF[k] = { buf: new Buf(), ib: fb, low: vao(k, fb, lite), cap: 0 }; }      // dynF: moving things far from the camera, in the lighter mesh

  // ---- shadows: two maps, one close and sharp, one wide -------------------------------------------------
  const shT = gl.createTexture(), shF = [gl.createFramebuffer(), gl.createFramebuffer()]; let SZ = Q.sh;
  bind(U.sh, A2, shT); gl.texStorage3D(A2, 1, gl.DEPTH_COMPONENT24, SZ, SZ, 2); wrap(A2, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texParameteri(A2, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(A2, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  shF.forEach((f, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, shT, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let atT = null, atN = 0;
  function atlasUpload() {
    const pg = Atlas.pages; if (!pg.length || (pg.length <= atN && !pg.some((p) => p.dirty))) return; gl.activeTexture(gl.TEXTURE0 + U.at);
    if (pg.length > atN) { if (atT) gl.deleteTexture(atT); atT = gl.createTexture(); atN = pg.length; gl.bindTexture(A2, atT); gl.texStorage3D(A2, 6, gl.RGBA8, Atlas.S, Atlas.S, atN); wrap(A2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); if (ani) gl.texParameterf(A2, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); pg.forEach((p) => { p.dirty = true; }); }
    gl.bindTexture(A2, atT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    pg.forEach((p, i) => { if (p.dirty) { gl.texSubImage3D(A2, 0, 0, 0, i, Atlas.S, Atlas.S, 1, gl.RGBA, gl.UNSIGNED_BYTE, p.cv); p.dirty = false; } });
    gl.generateMipmap(A2); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  // ---- the panorama: the sky as a picture, for mirrors, haze and soft light. pano0 has no clouds -----------
  const PW = 512, PH = 256, mk = (w, h, f = HF, ty = HT, mips = 0, w2 = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); bind(U.a, T2, t); if (mips) gl.texStorage2D(T2, mips, f, w, h); else gl.texImage2D(T2, 0, f, w, h, 0, gl.RGBA, ty, null); wrap(T2, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, w2); return t; };
  const pano = mk(PW, PH, HF, HT, 8, gl.REPEAT), pano0 = mk(PW, PH, HF, HT, 8, gl.REPEAT); for (const t of [pano, pano0]) { bind(U.a, T2, t); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } const fbo = gl.createFramebuffer(), onto = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); };
  function skyU(u, e) { gl.uniform3fv(u.u_ssun, e.ssun || e.sun); gl.uniform3fv(u.u_sun, e.sun); gl.uniform3fv(u.u_sunc, e.sunc); gl.uniform3fv(u.u_top, e.top); gl.uniform3fv(u.u_fog, e.fog); gl.uniform3fv(u.u_fogs, e.fogs); gl.uniform3fv(u.u_gnd, e.gnd); gl.uniform3fv(u.u_amb, e.amb); gl.uniform1f(u.u_night, e.night); gl.uniform1f(u.u_t, time); gl.uniform1f(u.u_atmo, e.atmo || 0); gl.uniform1f(u.u_cov, e.cov ?? .5); gl.uniform1i(u.u_n3, U.n3); }
  let pk = '', pt = 0; function paintSky(e) {
    const k = [e.atmo || 0, ...(e.ssun || e.sun), ...e.fog, ...e.top].map((v) => v.toFixed(3)).join(), dirty = k !== pk; if (!dirty && time - pt < 2.5) return; gl.useProgram(P.pano.p); const u = P.pano.u; skyU(u, e); gl.viewport(0, 0, PW, PH);
    for (const [t, c] of dirty ? [[pano0, 0], [pano, 1]] : [[pano, 1]]) { bind(U.pano, T2, null); bind(U.pano0, T2, null); onto(t); gl.uniform1f(u.u_cl, c); tri(); bind(U.a, T2, t); gl.generateMipmap(T2); } pk = k; pt = time;
  }

  // ---- the land: one mesh, a height picture, and a picture of where grass may grow ---------------------------
  let land = null; const WS = 1600, wV = gl.createVertexArray(), wB = gl.createBuffer(); gl.bindVertexArray(wV); gl.bindBuffer(gl.ARRAY_BUFFER, wB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-WS, -WS, -WS, WS, WS, -WS, WS, -WS, -WS, WS, WS, WS]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  /* setLand({H, n, half, grows(x, z) -> [grass, lawn], foot, tall, fn}) */
  function setLand(o) {
    const { H, n, half } = o, v = new Float32Array(n * n * 6), at = (i, j) => H[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 6, dx = at(i - 1, j) - at(i + 1, j), dz = at(i, j - 1) - at(i, j + 1), l = Math.hypot(dx, 2, dz); v[k] = i - half; v[k + 1] = H[j * n + i]; v[k + 2] = j - half; v[k + 3] = dx / l; v[k + 4] = 2 / l; v[k + 5] = dz / l; }
    const C = 32, idx = [], tiles = []; for (let b = 0; b < n - 1; b += C) for (let a = 0; a < n - 1; a += C) { let lo = 1e9, hi = -1e9; const s = idx.length; for (let j = b; j < Math.min(n - 1, b + C); j++) for (let i = a; i < Math.min(n - 1, a + C); i++) { const k = j * n + i; lo = Math.min(lo, H[k]); hi = Math.max(hi, H[k]); idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); } if (hi < -6.9) { idx.length = s; continue; } tiles.push({ s, n: idx.length - s, min: [a - half, lo - 1, b - half], max: [Math.min(a + C, n - 1) - half, hi + 2, Math.min(b + C, n - 1) - half] }); }
    const V = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(V); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    const hm = gl.createTexture(), px = new Float32Array(n * n * 4); for (let k = 0; k < n * n; k++) px[k * 4] = H[k]; bind(U.hm, T2, hm); if (hdr) gl.texImage2D(T2, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, px); else gl.texImage2D(T2, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, px); wrap(T2, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    const m = o.mask, mt = gl.createTexture(); bind(U.mask, T2, mt); gl.texImage2D(T2, 0, gl.RGBA, m.n, m.n, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.d); gl.generateMipmap(T2); wrap(T2, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
    // which 8 m squares have any grass at all
    const T = 8, nt = Math.floor(2 * half / T), grow = new Uint8Array(nt * nt), s = m.n / nt; for (let j = 0; j < nt; j++) for (let i = 0; i < nt; i++) { let any = 0; for (let b = Math.floor(j * s); b < (j + 1) * s && !any; b += 2) for (let a = Math.floor(i * s); a < (i + 1) * s; a += 2) if (m.d[(b * m.n + a) * 4] > 40) { any = 1; break; } grow[j * nt + i] = any; }
    const NB = 9000, bd = new Float32Array(NB * 4), R = rng(5); for (let i = 0; i < NB * 4; i++) bd[i] = R(); const bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, bd, gl.STATIC_DRAW);
    const blade = (ys) => { const q = []; for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i], b = ys[i + 1]; q.push(-1, a, 1, a, 1, b); if (b < 1) q.push(-1, a, 1, b, -1, b); } const va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null); return { va, n: q.length / 2 }; };
    land = { V, tiles, hm, mt, half, H, n, T, nt, grow, NB, near: blade([0, .4, .75, 1]), mid: blade([0, .55, 1]), far: blade([0, 1]) };
  }
  function drawLand(e, scene) {
    const p = P.land; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.u_vp, false, vp); lightU(p, e); gl.uniform1i(p.u.u_mat, U.mat); gl.uniform1i(p.u.u_mask, U.mask); gl.uniform1f(p.u.u_half, land.half); gl.uniform1f(p.u.u_t, time); bind(U.mask, T2, land.mt); bind(U.hm, T2, land.hm); gl.bindVertexArray(land.V); for (const t of land.tiles) if (inside(t.min, t.max)) { gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_INT, t.s * 4); stats.draws++; }
  }
  const lodG = [[13, 1, 'near', 1], [26, .5, 'mid', 1.35], [46, .2, 'mid', 2.1], [74, .075, 'far', 3.6]];
  function drawGrass(e, pl) {
    const g = P.grass, L = land, reach = Q.grass > .4 ? 74 : 40, [ex, ey, ez] = cam.pos; if (ey > 60) return; gl.useProgram(g.p); gl.uniformMatrix4fv(g.u.u_vp, false, vp); lightU(g, e); gl.uniform1i(g.u.u_hm, U.hm); gl.uniform1i(g.u.u_mask, U.mask); gl.uniform1f(g.u.u_half, L.half); gl.uniform1f(g.u.u_t, time); gl.uniform4fv(g.u.u_pl, pl); gl.disable(gl.CULL_FACE);
    const i0 = Math.max(0, Math.floor((ex - reach + L.half) / L.T)), i1 = Math.min(L.nt - 1, Math.floor((ex + reach + L.half) / L.T)), j0 = Math.max(0, Math.floor((ez - reach + L.half) / L.T)), j1 = Math.min(L.nt - 1, Math.floor((ez + reach + L.half) / L.T));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (!L.grow[j * L.nt + i]) continue; const x = i * L.T - L.half, z = j * L.T - L.half, h = L.H[clamp(Math.round(z + 4 + L.half), 0, L.n - 1) * L.n + clamp(Math.round(x + 4 + L.half), 0, L.n - 1)]; if (!inside([x - 1, h - 5, z - 1], [x + L.T + 1, h + 5, z + L.T + 1])) continue; const d = Math.hypot(Math.max(0, Math.abs(x + 4 - ex) - 4), Math.max(0, Math.abs(z + 4 - ez) - 4), Math.max(0, Math.abs(ey - h) - 3)); let q = null; for (const l of lodG) if (d < l[0]) { q = l; break; } if (!q || d > reach) continue; const b = L[q[2]], n = Math.floor(L.NB * q[1] * Q.grass); gl.uniform3f(g.u.u_tile, x, z, L.T); gl.uniform4f(g.u.u_reach, reach, q[3] * (Q.grass < 1 ? 1 + (1 - Q.grass) * .9 : 1), 0, 0); gl.bindVertexArray(b.va); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.n, n); stats.draws++; stats.blades += n; }
    gl.enable(gl.CULL_FACE);
  }

  const cam = { pos: [0, 10, 20], target: [0, 0, 0], fov: 55, near: .1, far: 1500, roll: 0 };
  const vp = M(), view = M(), proj = M(), ivp = M(), lv = M(), lp = M(), lvp = [M(), M()], both = new Float32Array(32), planes = new Float32Array(24);
  function frustum(m) { for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, r = i >> 1; for (let c = 0; c < 4; c++) planes[i * 4 + c] = m[c * 4 + 3] + s * m[c * 4 + r]; } }
  function inside(mn, mx) { for (let i = 0; i < 24; i += 4) { const a = planes[i], b = planes[i + 1], c = planes[i + 2]; if (a * (a > 0 ? mx[0] : mn[0]) + b * (b > 0 ? mx[1] : mn[1]) + c * (c > 0 ? mx[2] : mn[2]) + planes[i + 3] < 0) return false; } return true; }
  const stats = { draws: 0, inst: 0, blades: 0 };
  /* biggest first, so a far chunk or a shadow can stop before the crumbs */
  function build(c) {
    for (const k in c.bufs) {
      const b = c.bufs[k], d = mesh[k].dim, a = b.a, n = b.n, s = new Float32Array(n), ix = Array.from({ length: n }, (_, i) => i), out = new Float32Array(n * STRIDE), sz = new Float32Array(n); if (!c.vao[k]) { const ib = gl.createBuffer(); c.vao[k] = { ib, v: vao(k, ib), low: vao(k, ib, lite), n: 0 }; }
      for (let i = 0; i < n; i++) { const o = i * STRIDE, x = Math.hypot(a[o], a[o + 4], a[o + 8]) * d[0], y = Math.hypot(a[o + 1], a[o + 5], a[o + 9]) * d[1], z = Math.hypot(a[o + 2], a[o + 6], a[o + 10]) * d[2], m = Math.max(x, y, z); s[i] = Math.sqrt(m * Math.max(Math.min(x, y), Math.min(Math.max(x, y), z))); }
      ix.sort((p, q) => s[q] - s[p]); ix.forEach((f, i) => { out.set(a.subarray(f * STRIDE, (f + 1) * STRIDE), i * STRIDE); sz[i] = s[f]; });
      gl.bindBuffer(gl.ARRAY_BUFFER, c.vao[k].ib); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); c.vao[k].n = n; c.vao[k].sz = sz;
    } c.dirty = false;
  }
  function upto(o, min) { const s = o.sz; let a = 0, b = o.n; if (min <= 0 || !b || s[b - 1] >= min) return b; while (a < b) { const m = (a + b) >> 1; if (s[m] >= min) a = m + 1; else b = m; } return a; }
  function drawShape(k, v, n, far) { const t = (far ? lite : mesh)[k].n; gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, t, n); stats.draws++; stats.inst += n; stats.tris += t * n / 3; }
  /* draw every visible instance whose shape passes the test */
  function solids(scene, pr, want, low = false, min = -1) {      // min: the smallest thing worth drawing, in metres. left out, it is worked out from the distance
    for (const k in mesh) { const kd = mesh[k].kind; if (!want(kd)) continue; let set = false; const go = (o, n, far) => { if (!set) { set = true; gl.uniform1i(pr.u.u_kind, kd); } drawShape(k, far ? o.low : o.v || o.vao, n, far); }; for (const c of order) if (c.vis && c.vao[k]) { const m = upto(c.vao[k], min < 0 ? c.d * px : min); if (m) go(c.vao[k], m, low || c.far); } if (dyn[k].buf.n || dynF[k].buf.n) { if (pr.u.u_dyn) gl.uniform1f(pr.u.u_dyn, 1); if (dyn[k].buf.n) go(dyn[k], dyn[k].buf.n, low); if (dynF[k].buf.n) go(dynF[k], dynF[k].buf.n, true); if (pr.u.u_dyn) gl.uniform1f(pr.u.u_dyn, 0); } }
  }
  /* near chunks first, so what is behind them costs nothing. far ones wear the lighter meshes */
  let order = [], px = 0; function sortChunks(scene) { px = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(canvas.height, 1) * (tier === 'high' ? 1.6 : tier === 'medium' ? 2.4 : 6); order = [...scene.chunks.values()]; const [x, y, z] = cam.pos, L = tier === 'high' ? 34 : tier === 'medium' ? 20 : 8; for (const c of order) { c.d = Math.hypot(Math.max(c.min[0] - x, 0, x - c.max[0]), Math.max(c.min[1] - y, 0, y - c.max[1]), Math.max(c.min[2] - z, 0, z - c.max[2])); c.far = c.d > L * 55 / cam.fov; } order.sort((a, b) => a.d - b.d); }
  let near = [], lpA = new Float32Array(NL * 4), lcA = new Float32Array(NL * 3); const shp = [0, 0, 1 / SZ, 0];
  function lightU(p, e) {
    const u = p.u; gl.uniform3fv(u.u_eye, cam.pos); gl.uniform3fv(u.u_sun, e.sun); gl.uniform3fv(u.u_sunc, e.sunc); gl.uniform3fv(u.u_amb, e.amb); gl.uniform3fv(u.u_gnd, e.gnd); gl.uniform1f(u.u_fogd, e.fogd); gl.uniform1f(u.u_night, e.night); gl.uniform4fv(u.u_shp, shp); gl.uniform1i(u.u_sh, U.sh); gl.uniform1i(u.u_pano, U.pano); gl.uniformMatrix4fv(u.u_lvp, false, both); gl.uniform1i(u.u_ln, near.length); if (near.length && u.u_lp) { gl.uniform4fv(u.u_lp, lpA); gl.uniform3fv(u.u_lc, lcA); }
  }
  function pickLights(scene, e, f) {
    const any = e.night > .01 || scene.lights.some((l) => l.night === false); near = any ? scene.lights.filter((l) => l.on !== false).map((l) => [l, (l.x - f[0]) ** 2 + (l.z - f[2]) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, NL).map((q) => q[0]) : [];
    near.forEach((l, i) => { lpA.set([l.x, l.y, l.z, l.r || 10], i * 4); const edge = i > NL - 3 ? .6 : 1, k = (l.i ?? 1) * (l.night === false ? 1 : e.night) * edge, q = l.cl || (l.cl = l.c ? lin(l.c) : [1, .8, .5]); lcA.set([q[0] * k, q[1] * k, q[2] * k], i * 3); });
  }

  // ---- what the frame is painted on ---------------------------------------------------------------------------
  let RT = null; function targets(W, H) {
    if (RT && RT.W === W && RT.H === H && RT.q === tier) return; if (RT) { for (const t of RT.tex) gl.deleteTexture(t); gl.deleteRenderbuffer(RT.rc); gl.deleteRenderbuffer(RT.rd); gl.deleteFramebuffer(RT.ms); gl.deleteFramebuffer(RT.rs); }
    const S = Math.min(tier === 'low' ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES)), rb = (f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, f, W, H); return r; }, rc = rb(HF), rd = rb(gl.DEPTH_COMPONENT24), ms = gl.createFramebuffer(), rs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    const col = mk(W, H), copy = mk(W, H), dep = gl.createTexture(); bind(U.a, T2, dep); gl.texImage2D(T2, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); wrap(T2, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, rs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, col, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T2, dep, 0);
    const hw = W >> 1, hh = H >> 1, ao = Q.ao ? mk(hw, hh) : null, ao2 = Q.ao ? mk(hw, hh) : null, bl = []; for (let i = 0, w = hw, h = hh; i < 6 && w > 8 && h > 8; i++, w >>= 1, h >>= 1) bl.push({ t: mk(w, h), w, h }); const cw = Math.max(2, Math.round(W * Q.cl)), ch = Math.max(2, Math.round(H * Q.cl)), cld = Q.cl ? mk(cw, ch) : null, rw = W >> 2 || 1, rh = H >> 2 || 1, ray = mk(rw, rh);
    RT = { W, H, q: tier, S, rc, rd, ms, rs, col, copy, dep, ao, ao2, hw, hh, bl, cld, cw, ch, ray, rw, rh, tex: [col, copy, dep, ao, ao2, cld, ray, ...bl.map((b) => b.t)].filter(Boolean) }; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const pass = (p, t, w, h) => { onto(t); gl.viewport(0, 0, w, h); gl.useProgram(p.p); }, black = mk(1, 1); onto(black); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let shR = 0, time = 0, frames = 0, lastF = [1e9, 0, 0], lastR = 0; const fx = { flash: 0, gain: [1, 1, 1], lens: 1, bloom: 1 };

  function castShadows(scene, e, focus) {
    const D = Math.hypot(cam.pos[0] - focus[0], cam.pos[1] - focus[1], cam.pos[2] - focus[2]), own = scene.shadowR || shR, R = own ? [own * .45, own * 1.35] : [clamp(D * 1.05 + 9, 15, 70), clamp(D * 2 + 62, 78, 210)]; let fx_ = cam.target[0] - cam.pos[0], fz_ = cam.target[2] - cam.pos[2]; const l = Math.hypot(fx_, fz_) || 1; fx_ /= l; fz_ /= l;
    frames++; const jump = Math.hypot(focus[0] - lastF[0], focus[2] - lastF[2]) > 4 || Math.abs(R[1] - lastR) > 8 || scene !== lastF.s;
    for (let c = 0; c < 2; c++) {
      if (c === 1 && !jump && frames % (tier === 'low' ? 5 : 3)) continue; if (c === 1) { lastF = [focus[0], focus[1], focus[2]]; lastF.s = scene; lastR = R[1]; }
      const r = R[c], k = own ? 0 : r * (c ? .45 : .5), f = [focus[0] + fx_ * k, focus[1], focus[2] + fz_ * k]; lookAt(lv, [e.sun[0] * 120, e.sun[1] * 120, e.sun[2] * 120], [0, 0, 0]); const a = lv[0] * f[0] + lv[4] * f[1] + lv[8] * f[2], b = lv[1] * f[0] + lv[5] * f[1] + lv[9] * f[2], z = lv[2] * f[0] + lv[6] * f[1] + lv[10] * f[2], tx = 2 * r / SZ; lv[12] = -Math.round(a / tx) * tx; lv[13] = -Math.round(b / tx) * tx; lv[14] = -z - 260; ortho(lp, r, 1, 620); mul(lvp[c], lp, lv); both.set(lvp[c], c * 16); shp[c] = tx;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shF[c]); gl.viewport(0, 0, SZ, SZ); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.enable(gl.CULL_FACE);
      for (const q of scene.chunks.values()) { const x = (q.min[0] + q.max[0]) / 2 - f[0], z = (q.min[2] + q.max[2]) / 2 - f[2], up = Math.min(90, (q.max[1] - 2) / Math.max(e.sun[1], .1)); q.vis = Math.hypot(x, z) < r * 1.45 + 24 + up; }
      const tiny = shp[c] * (c ? 4 : tier === 'high' ? 1.5 : 2.2); gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(P.shadow.u.u_lp1, false, lvp[c]); gl.uniform1f(P.shadow.u.u_t, time); solids(scene, P.shadow, (d) => d < 3, true, tiny);
      if (land && scene.water) { gl.uniform1i(P.shadow.u.u_kind, 0); }
      gl.disable(gl.CULL_FACE); gl.useProgram(P.shleaf.p); gl.uniformMatrix4fv(P.shleaf.u.u_lp1, false, lvp[c]); gl.uniform1f(P.shleaf.u.u_t, time); gl.uniform1i(P.shleaf.u.u_leaf, U.leaf); solids(scene, P.shleaf, (d) => d === 3, true, tiny); gl.enable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
  }

  let prof = null; const mark = (n) => { if (prof) prof(n); };          // E.prof = fn(name) is told when each pass starts
  /* render(scene, env, focus): focus is where the sharp shadows are, usually the player */
  function render(scene, env, focus, dt = 0) {
    time += dt; stats.draws = stats.inst = stats.blades = stats.tris = 0; const W = canvas.width, H = canvas.height, e = { ...env, ...scene.env }; if (scene.env) { e.atmo = scene.env.atmo || 0; e.expo = scene.env.expo || .95; e.ssun = e.sun; } e.fogd /= 1 + Math.max(0, cam.pos[1] - 18) / 60;      // the air is clearer from high up
    focus = focus || cam.target; targets(W, H);
    lookAt(view, cam.pos, cam.target, cam.roll); persp(proj, cam.fov * Math.PI / 180, W / H, cam.near, cam.far); mul(vp, proj, view); invert(ivp, vp); frustum(vp);
    for (const k in dyn) dyn[k].buf.n = dynF[k].buf.n = 0;
    const far2 = tier === 'low' ? 100 * 100 : 170 * 170, near2 = (tier === 'high' ? 28 : tier === 'medium' ? 18 : 10) ** 2; for (const g of scene.dyn) { if (!g.visible) continue; const dx = g.x - cam.pos[0], dy = g.y - cam.pos[1], dz = g.z - cam.pos[2], q = dx * dx + dz * dz; if (g.cull && q > far2 && !scene.env) continue; const to = g.cull && q + dy * dy > near2 && !scene.env ? dynF : dyn; walk(g, null, (p, m) => to[p.shape].buf.push(m, p)); }
    for (const set of [dyn, dynF]) for (const k in set) { const d = set[k]; if (!d.buf.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, d.ib); if (d.cap < d.buf.a.length) { gl.bufferData(gl.ARRAY_BUFFER, d.buf.a.length * 4, gl.DYNAMIC_DRAW); d.cap = d.buf.a.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.buf.a, 0, d.buf.n * STRIDE); }
    for (const c of scene.chunks.values()) if (c.dirty) build(c); atlasUpload(); sortChunks(scene);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(U.col, T2, null); bind(U.dep, T2, null); bind(U.cld, T2, null); bind(U.ao, T2, null); bind(U.bl, T2, null); bind(U.ray, T2, null); bind(U.mat, A2, matT); bind(U.leaf, A2, leafT); bind(U.n3, T3, n3T);
    mark('sky'); paintSky(e); const out = scene.sky && e.atmo > .5, march = out && Q.cl > 0; bind(U.pano0, T2, march || !out ? pano0 : pano);
    mark('clouds'); if (march) { const p = P.cloud; pass(p, RT.cld, RT.cw, RT.ch); skyU(p.u, e); gl.uniformMatrix4fv(p.u.u_ivp, false, ivp); gl.uniform3fv(p.u.u_eye, cam.pos); gl.uniform1i(p.u.u_pano0, U.pano0); gl.uniform1i(p.u.u_steps, Q.steps); tri(); }
    mark('shadows'); bind(U.sh, A2, null); castShadows(scene, e, focus); bind(U.sh, A2, shT); bind(U.pano, T2, pano); pickLights(scene, e, focus);

    // everything solid, four samples a pixel
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const c of scene.chunks.values()) c.vis = inside(c.min, c.max); const pl = [focus[0], focus[1] + 1.1, focus[2], scene.env || fx.look ? 0 : 1];
    mark('solids'); gl.useProgram(P.main.p); gl.uniformMatrix4fv(P.main.u.u_vp, false, vp); gl.uniform1f(P.main.u.u_t, time); gl.uniform1i(P.main.u.u_mat, U.mat); gl.uniform4fv(P.main.u.u_pl, pl); lightU(P.main, e); solids(scene, P.main, (d) => d < 3);
    if (land && scene.water) { mark('land'); drawLand(e, scene); mark('grass'); drawGrass(e, [focus[0], focus[1], focus[2], 1]); }
    mark('leaves'); { const p = P.leaf; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.u_vp, false, vp); gl.uniform1f(p.u.u_t, time); gl.uniform1i(p.u.u_leaf, U.leaf); gl.uniform4fv(p.u.u_pl, pl); lightU(p, e); gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); solids(scene, p, (d) => d === 3); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE); }
    mark('skydraw'); if (scene.sky) { gl.depthFunc(gl.LEQUAL); gl.depthRange(1, 1); gl.disable(gl.CULL_FACE); const p = P.sky, u = p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.u_ivp, false, ivp); gl.uniform3fv(u.u_eye, cam.pos); gl.uniform3fv(u.u_ssun, e.ssun || e.sun); gl.uniform3fv(u.u_sun, e.sun); gl.uniform3fv(u.u_sunc, e.sunc); gl.uniform3fv(u.u_orb, e.orb); gl.uniform1f(u.u_night, e.night); gl.uniform1f(u.u_t, time); gl.uniform1f(u.u_atmo, e.atmo || 0); gl.uniform1f(u.u_hascl, march ? 1 : 0); gl.uniform1i(u.u_pano0, U.pano0); gl.uniform1i(u.u_pano, U.pano); gl.uniform1i(u.u_cld, U.cld); bind(U.cld, T2, march ? RT.cld : black); tri(); gl.depthRange(0, 1); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LESS); }
    mark('text'); if (atN) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); const p = P.quad; gl.useProgram(p.p); bind(U.at, A2, atT); gl.uniform1i(p.u.u_at, U.at); gl.uniformMatrix4fv(p.u.u_vp, false, vp); gl.uniform1f(p.u.u_t, time); lightU(p, e); solids(scene, p, (d) => d === 4); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND); }
    mark('resolve'); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.rs); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(U.dep, T2, RT.dep);
    mark('water'); let final = RT.col; if (scene.water) {      // the sea reads a copy of the frame and paints over it
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.rs); onto2(RT.copy); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); onto(RT.copy); gl.viewport(0, 0, W, H); const p = P.water; gl.useProgram(p.p); bind(U.col, T2, RT.col); if (land) bind(U.hm, T2, land.hm); const u = p.u; gl.uniform1i(u.u_col, U.col); gl.uniform1i(u.u_dep, U.dep); gl.uniform1i(u.u_hm, U.hm); gl.uniform1i(u.u_mat, U.mat); gl.uniformMatrix4fv(u.u_vp, false, vp); gl.uniformMatrix4fv(u.u_ivp, false, ivp); gl.uniform1f(u.u_y, 0); gl.uniform1f(u.u_t, time); gl.uniform1f(u.u_half, land ? land.half : 160); gl.uniform1f(u.u_ssr, Q.ssr); lightU(p, e); gl.bindVertexArray(wV); gl.drawArrays(gl.TRIANGLES, 0, 6); final = RT.copy;
    }
    // the lens: contact shade, glare, sun shafts, film
    const th = Math.tan(cam.fov * Math.PI / 360), n = cam.near, f = cam.far; bind(U.col, T2, final);
    mark('ao'); if (Q.ao) { let p = P.ao; pass(p, RT.ao, RT.hw, RT.hh); gl.uniform1i(p.u.u_dep, U.dep); gl.uniform4f(p.u.u_pj, th * W / H, th, -(f + n) / (f - n), -2 * f * n / (f - n)); gl.uniform2f(p.u.u_px, 1 / RT.hw, 1 / RT.hh); tri(); p = P.aob; pass(p, RT.ao2, RT.hw, RT.hh); bind(U.a, T2, RT.ao); gl.uniform1i(p.u.u_a, U.a); gl.uniform2f(p.u.u_px, 1 / RT.hw, 1 / RT.hh); tri(); }
    mark('bloom'); { let p = P.down, src = final, sw = W, sh = H; for (let i = 0; i < RT.bl.length; i++) { const b = RT.bl[i]; pass(p, b.t, b.w, b.h); bind(U.a, T2, src); gl.uniform1i(p.u.u_a, U.a); gl.uniform2f(p.u.u_px, 1 / sw, 1 / sh); gl.uniform1f(p.u.u_first, i ? 0 : 1); tri(); src = b.t; sw = b.w; sh = b.h; } p = P.up; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = RT.bl.length - 1; i > 0; i--) { const s = RT.bl[i], d = RT.bl[i - 1]; pass(p, d.t, d.w, d.h); bind(U.a, T2, s.t); gl.uniform1i(p.u.u_a, U.a); gl.uniform2f(p.u.u_px, 1 / s.w, 1 / s.h); gl.uniform1f(p.u.u_k, .85); tri(); } gl.disable(gl.BLEND); }
    mark('rays'); let ray = 0; if (out && (e.ssun[1] > -.03 || e.night > .9)) { const s = e.night > .9 ? e.sun : e.ssun, q = [cam.pos[0] + s[0] * 900, cam.pos[1] + s[1] * 900, cam.pos[2] + s[2] * 900], w = vp[3] * q[0] + vp[7] * q[1] + vp[11] * q[2] + vp[15]; if (w > 0) { const sx = (vp[0] * q[0] + vp[4] * q[1] + vp[8] * q[2] + vp[12]) / w * .5 + .5, sy = (vp[1] * q[0] + vp[5] * q[1] + vp[9] * q[2] + vp[13]) / w * .5 + .5, off = Math.max(Math.abs(sx - .5), Math.abs(sy - .5)); ray = clamp((1.15 - off) / .6, 0, 1) * (e.night > .9 ? .10 : lerp(.55, .22, clamp(s[1] * 2, 0, 1))); if (ray > .01) { const p = P.ray; pass(p, RT.ray, RT.rw, RT.rh); bind(U.a, T2, final); gl.uniform1i(p.u.u_a, U.a); gl.uniform1i(p.u.u_dep, U.dep); gl.uniform2f(p.u.u_s, sx, sy); tri(); } } }
    mark('post'); { const p = P.post, u = p.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(p.p); bind(U.ao, T2, Q.ao ? RT.ao2 : black); bind(U.bl, T2, RT.bl[0] ? RT.bl[0].t : black); bind(U.ray, T2, ray > .01 ? RT.ray : black); gl.uniform1i(u.u_col, U.col); gl.uniform1i(u.u_ao, U.ao); gl.uniform1i(u.u_bl, U.bl); gl.uniform1i(u.u_ray, U.ray); gl.uniform4f(u.u_k, Q.ao, .11 * fx.bloom * (scene.env ? .5 : 1), ray, fx.lens); gl.uniform3fv(u.u_g, fx.gain); gl.uniform2f(u.u_px, 1 / W, 1 / H); gl.uniform1f(u.u_t, time); gl.uniform1f(u.u_expo, e.expo ?? 1); gl.uniform1f(u.u_flash, fx.flash); tri(); }
    mark(null); gl.bindVertexArray(null);
  }
  const fb2 = gl.createFramebuffer(), onto2 = (t) => { gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb2); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); };
  let ratio = opt.ratio || 1;
  function resize() { const r = Math.min(devicePixelRatio || 1, tier === 'high' ? 1.5 : 1.25) * ratio, w = Math.max(2, Math.round(canvas.clientWidth * r)), h = Math.max(2, Math.round(canvas.clientHeight * r)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
  /* world point -> css pixels, or null behind the camera */
  function project(x, y, z) { const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if (w <= .01) return null; return { x: ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w * .5 + .5) * canvas.clientWidth, y: (.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w * .5) * canvas.clientHeight, w }; }
  return { gl, canvas, cam, fx, gpu, ready, render, resize, project, setLand, stats, get tier() { return tier; }, set tier(v) { if (TIERS[v]) { tier = v; Q = TIERS[v]; resize(); } }, get sheets() { return Atlas.pages.length; }, get ratio() { return ratio; }, set ratio(v) { ratio = v; resize(); }, set shadowR(v) { shR = v; }, set prof(f) { prof = f; }, get time() { return time; } };
}
