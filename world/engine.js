/* engine.js: a small webgl2 renderer for a world made of boxes. no library.
   everything is an instance of a handful of shapes, so ten thousand boxes are a few
   draw calls. groups hold parts and other groups; a static group is baked once into
   chunks, a dynamic one is walked every frame. see CONTRACT.md for how to use it. */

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

// ---- shapes: unit sized, centred ------------------------------------------------
const SHAPES = {};
function shape(name, tris, smooth) {
  const v = [];
  for (const t of tris) {
    const [a, b, c] = t; let n;
    if (!smooth) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); }
    for (const p of t) v.push(p[0], p[1], p[2], ...(smooth ? smooth(p, t) : n));
  }
  SHAPES[name] = new Float32Array(v);
}
{
  const h = .5, quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
  const P = [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h], [-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h]];
  shape('box', [...quad(P[0], P[1], P[2], P[3]), ...quad(P[5], P[4], P[7], P[6]), ...quad(P[1], P[5], P[6], P[2]), ...quad(P[4], P[0], P[3], P[7]), ...quad(P[3], P[2], P[6], P[7]), ...quad(P[4], P[5], P[1], P[0])]);
  // wedge: a ramp. ground level at +z, full height at -z
  shape('wedge', [...quad(P[0], P[1], P[6], P[7]), ...quad(P[5], P[4], P[7], P[6]), [P[1], P[5], P[6]], [P[4], P[0], P[7]], ...quad(P[4], P[5], P[1], P[0])]);
  // prism: a gable roof, ridge along x
  const r0 = [-h, h, 0], r1 = [h, h, 0];
  shape('prism', [...quad(P[0], P[1], r1, r0), ...quad(P[5], P[4], r0, r1), [P[1], P[5], r1], [P[4], P[0], r0], ...quad(P[4], P[5], P[1], P[0])]);
  const top = [0, h, 0];
  shape('pyr', [[P[0], P[1], top], [P[1], P[5], top], [P[5], P[4], top], [P[4], P[0], top], ...quad(P[4], P[5], P[1], P[0])]);
  const ring = (n, y, r = h) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * 6.283185) * r, y, Math.cos(i / n * 6.283185) * r]);
  const cyl = [], cone = [], N = 14, b = ring(N, -h), t = ring(N, h);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; cyl.push(...quad(b[i], b[j], t[j], t[i]), [[0, h, 0], t[i], t[j]], [[0, -h, 0], b[j], b[i]]); cone.push([b[i], b[j], top], [[0, -h, 0], b[j], b[i]]); }
  shape('cyl', cyl, (p, tr) => { const y0 = tr[0][1]; if (tr.every((q) => q[1] === y0)) return [0, Math.sign(y0), 0]; return [p[0] * 2, 0, p[2] * 2]; });
  shape('cone', cone);
  // sphere: icosahedron split once, flat shaded
  const g = (1 + Math.sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const nm = (p) => { const l = Math.hypot(...p) * 2; return p.map((q) => q / l); }, mid = (p, q) => nm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), S = [];
  for (const f of F) { const [p, q, r] = f.map((i) => nm(V[i])), x = mid(p, q), y = mid(q, r), z = mid(r, p); S.push([p, x, z], [x, q, y], [z, y, r], [x, y, z]); }
  shape('sphere', S);
  shape('quad', quad([-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]));
}

// ---- scene graph ------------------------------------------------------------------
export class Part {
  constructor(shape, w, h, d, c, x, y, z, o = {}) {
    this.shape = shape; this.w = w; this.h = h; this.d = d; this.x = x; this.y = y; this.z = z;
    this.rx = o.rx || 0; this.ry = o.ry || 0; this.rz = o.rz || 0;
    this.c = c && hex(c); this.e = o.e || 0; this.glow = o.glow || 0; this.ink = o.ink ?? 1; this.sway = o.sway || 0;
    this.solid = o.solid || false; this.visible = true; this.m = M(); this.dirty = true; this.uv = null;
  }
  set(o) { for (const k in o) this[k] = k === 'c' ? hex(o[k]) : o[k]; this.dirty = true; return this; }
}
export class Group {
  constructor(x = 0, y = 0, z = 0, ry = 0) {
    this.x = x; this.y = y; this.z = z; this.rx = 0; this.ry = ry; this.rz = 0; this.sx = this.sy = this.sz = 1;
    this.parts = []; this.kids = []; this.visible = true; this.cull = 0; this.w = M(); this.l = M(); this.parent = null;
  }
  set scale(s) { this.sx = this.sy = this.sz = s; }
  get scale() { return this.sx; }
  at(x, y, z, ry) { this.x = x; this.y = y; this.z = z; if (ry !== undefined) this.ry = ry; return this; }
  add(g) { if (g.parent) g.parent.remove(g); g.parent = this; this.kids.push(g); return g; }
  group(x, y, z, ry) { return this.add(new Group(x, y, z, ry)); }
  remove(g) { const l = g instanceof Part ? this.parts : this.kids, i = l.indexOf(g); if (i >= 0) l.splice(i, 1); g.parent = null; }
  clear() { this.parts.length = 0; this.kids.length = 0; }
  part(shape, w, h, d, c, x = 0, y = 0, z = 0, o) { const p = new Part(shape, w, h, d, c, x, y, z, o); this.parts.push(p); return p; }
  box(w, h, d, c, x, y, z, o) { return this.part('box', w, h, d, c, x, y, z, o); }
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
    p.ink = 0; const a = Atlas.get(pw, ph, draw, o.key); p.uv = a.uv; p.repaint = () => Atlas.draw(a); return p;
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

const STRIDE = 20, CHUNK = 32;
class Buf { constructor() { this.a = new Float32Array(STRIDE * 64); this.n = 0; }
  push(m, p) {
    let i = this.n * STRIDE; if (i + STRIDE > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a; a[i] = m[0]; a[i + 1] = m[4]; a[i + 2] = m[8]; a[i + 3] = m[12]; a[i + 4] = m[1]; a[i + 5] = m[5]; a[i + 6] = m[9]; a[i + 7] = m[13]; a[i + 8] = m[2]; a[i + 9] = m[6]; a[i + 10] = m[10]; a[i + 11] = m[14];
    if (p.uv) { a[i + 12] = p.uv[0]; a[i + 13] = p.uv[1]; a[i + 14] = p.uv[2]; a[i + 15] = p.uv[3]; } else { a[i + 12] = p.c[0]; a[i + 13] = p.c[1]; a[i + 14] = p.c[2]; a[i + 15] = 1; }
    a[i + 16] = p.ink; a[i + 17] = p.sway; a[i + 18] = p.glow; a[i + 19] = p.e; this.n++;
  } }
const TMP = M();
function walk(g, parentW, fn) {
  if (!g.visible) return;
  compose(g.l, g.x, g.y, g.z, g.rx, g.ry, g.rz, g.sx, g.sy, g.sz);
  if (parentW) mul(g.w, parentW, g.l); else g.w.set(g.l);
  for (const p of g.parts) { if (!p.visible) continue; if (p.dirty) { compose(p.m, p.x, p.y, p.z, p.rx, p.ry, p.rz, p.w, p.h, p.d); p.dirty = false; } fn(p, mul(TMP, g.w, p.m)); }
  for (const k of g.kids) walk(k, g.w, fn);
}
export class Scene {
  constructor(phys) { this.phys = phys || null; this.chunks = new Map(); this.dyn = new Set(); this.lights = []; this.water = false; this.env = null; this.sky = true; }
  /* bake a group forever. parts with solid:true become colliders. */
  addStatic(g) {
    walk(g, null, (p, m) => {
      const key = Math.floor(m[12] / CHUNK) + ',' + Math.floor(m[14] / CHUNK);
      let c = this.chunks.get(key); if (!c) this.chunks.set(key, c = { bufs: {}, vao: {}, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], dirty: true });
      (c.bufs[p.shape] || (c.bufs[p.shape] = new Buf())).push(m, p); c.dirty = true;
      for (let a = 0; a < 3; a++) { const e = (Math.abs(m[a]) + Math.abs(m[4 + a]) + Math.abs(m[8 + a])) / 2; c.min[a] = Math.min(c.min[a], m[12 + a] - e); c.max[a] = Math.max(c.max[a], m[12 + a] + e); }
      if (p.solid && this.phys) this.phys.fromMatrix(p.shape, m, p);
    });
    return g;
  }
  add(g) { this.dyn.add(g); return g; }
  remove(g) { this.dyn.delete(g); }
}

// ---- shaders ------------------------------------------------------------------------
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DShadow; precision highp sampler2DArray;
`;
const INST = `layout(location=0) in vec3 a_pos; layout(location=1) in vec3 a_nrm;
layout(location=2) in vec4 a_r0; layout(location=3) in vec4 a_r1; layout(location=4) in vec4 a_r2; layout(location=5) in vec4 a_col; layout(location=6) in vec4 a_misc;
uniform float u_t;
vec3 world(){ vec4 p=vec4(a_pos,1.); vec3 w=vec3(dot(a_r0,p),dot(a_r1,p),dot(a_r2,p));
 if(a_misc.y>0.){ float s=sin(u_t*1.6+w.x*.31+w.z*.27)+.5*sin(u_t*3.1+w.x*.7); w.x+=a_misc.y*s*.6; w.z+=a_misc.y*s*.35; } return w; }
`;
const LIGHT = `uniform vec3 u_eye,u_sun,u_sunc,u_amb,u_gnd,u_fog,u_fogs; uniform float u_fogd,u_night,u_texel; uniform sampler2DShadow u_sh; uniform mat4 u_lvp;
uniform vec4 u_lp[NL]; uniform vec3 u_lc[NL]; uniform int u_ln;
float shadow(vec3 w,vec3 n){ vec4 q=u_lvp*vec4(w+n*.07,1.); vec3 p=q.xyz*.5+.5; vec2 e=abs(q.xy); float ed=max(e.x,e.y); if(ed>.99||p.z>1.) return 1.;
 float s=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s+=texture(u_sh,vec3(p.xy+vec2(x,y)*u_texel,p.z-.0008)); return mix(s/9.,1.,smoothstep(.85,.99,ed)); }
vec3 lit(vec3 c,vec3 w,vec3 n){ float nl=max(dot(n,u_sun),0.); float s=nl>0.?shadow(w,n):0.;
 vec3 l=mix(u_gnd,u_amb,n.y*.5+.5)+u_sunc*nl*s;
 for(int i=0;i<NL;i++){ if(i>=u_ln) break; vec3 d=u_lp[i].xyz-w; float r=u_lp[i].w; float q=length(d); if(q<r){ float a=1.-q/r; l+=u_lc[i]*a*a*(.35+.65*max(dot(n,d/q),0.)); } }
 return c*l; }
vec3 haze(vec3 c,vec3 w){ vec3 d=w-u_eye; float q=length(d); float f=1.-exp(-pow(q*u_fogd,1.6)); float g=pow(max(dot(d/q,u_sun),0.),6.); return mix(c,mix(u_fog,u_fogs,g*.6),f); }
vec3 tone(vec3 c){ c=mix(c,.68+.32*(1.-exp(-(c-.68)/.32)),step(.68,c)); return pow(max(c,0.),vec3(1./2.2)); }
`;
const VS = HEAD + INST + `uniform mat4 u_vp; out vec3 v_w,v_n,v_l; flat out vec3 v_s,v_c,v_o; flat out vec4 v_m; out vec2 v_uv; flat out vec4 v_rect;
void main(){ vec3 w=world(); v_w=w; vec3 c0=vec3(a_r0.x,a_r1.x,a_r2.x),c1=vec3(a_r0.y,a_r1.y,a_r2.y),c2=vec3(a_r0.z,a_r1.z,a_r2.z);
 vec3 s2=max(vec3(dot(c0,c0),dot(c1,c1),dot(c2,c2)),1e-8); v_n=normalize(c0*a_nrm.x/s2.x+c1*a_nrm.y/s2.y+c2*a_nrm.z/s2.z); v_l=a_pos; v_s=sqrt(s2); v_o=a_nrm;
 v_c=pow(a_col.rgb,vec3(2.2)); v_m=a_misc; v_uv=vec2(fract(a_col.x),a_col.y)+vec2(a_pos.x+.5,.5-a_pos.y)*a_col.zw; v_rect=a_col; gl_Position=u_vp*vec4(w,1.); }`;
const FS = HEAD + LIGHT + `in vec3 v_w,v_n,v_l; flat in vec3 v_s,v_c,v_o; flat in vec4 v_m; in vec2 v_uv; uniform float u_isbox; uniform float u_ink; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5); }
void main(){ vec3 n=normalize(v_n); vec3 c=v_c; vec3 col;
 // the marker line: every box edge is drawn, a little uneven, and fades before it turns to noise
 if(u_isbox>.5&&v_m.x>0.){ vec3 e=(.5-abs(v_l))*v_s+abs(v_o)*1e3; float wob=sin(v_w.x*5.+v_w.y*7.)*.5+sin(v_w.z*6.3+v_w.y*4.1)*.5; float d=min(e.x,min(e.y,e.z)); float fw=max(length(fwidth(v_w)),1e-4);
  float sz=min(v_s.x,min(v_s.y,v_s.z)); float wd=min(.028+.008*wob,sz*.09+.004); float a=1.-smoothstep(wd-fw*.5,wd+fw,d); a*=clamp(wd*2.2/fw,0.,1.); c=mix(c,c*vec3(.30,.27,.28),a*v_m.x*u_ink); }
 col=lit(c,v_w,n); float em=v_m.w+v_m.z*u_night; col=mix(col,c*1.9,clamp(em,0.,1.)); o=vec4(tone(haze(col,v_w)),1.); }`;
const FSQ = HEAD + LIGHT + `in vec3 v_w,v_n,v_l; flat in vec3 v_s,v_c,v_o; flat in vec4 v_m; in vec2 v_uv; uniform sampler2DArray u_at; flat in vec4 v_rect; out vec4 o;
void main(){ vec4 t=texture(u_at,vec3(v_uv,floor(v_rect.x))); if(t.a<.02) discard; vec3 n=normalize(v_n); if(!gl_FrontFacing) discard; vec3 c=pow(t.rgb/max(t.a,.001),vec3(2.2)); vec3 col=lit(c,v_w,n); col=mix(col,c*1.7,clamp(v_m.w+v_m.z*u_night,0.,1.)); o=vec4(tone(haze(col,v_w)),t.a); }`;
const VSS = HEAD + INST + `uniform mat4 u_lvp; void main(){ gl_Position=u_lvp*vec4(world(),1.); }`;
const FSS = HEAD + `void main(){}`;
const VSK = HEAD + `out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(v,1.,1.); }`;
const FSK = HEAD + `in vec2 v; uniform mat4 u_ivp; uniform vec3 u_eye,u_sun,u_sunc,u_top,u_fog,u_fogs,u_orb; uniform float u_night,u_t; out vec4 o;
float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
void main(){ vec4 q=u_ivp*vec4(v,1.,1.); vec3 d=normalize(q.xyz/q.w-u_eye); float y=max(d.y,0.); vec3 c=mix(u_fog,u_top,1.-exp(-y*4.6)); float g=max(dot(d,u_sun),0.); c=mix(c,u_fogs,pow(g,6.)*.45*(1.-y*.6));
 // a square sun, because everything here is square
 vec3 r=normalize(cross(vec3(0,1,0),u_sun)),u=cross(u_sun,r); vec2 p=vec2(dot(d,r),dot(d,u)); float sq=max(abs(p.x),abs(p.y)); if(dot(d,u_sun)>0.){ c=mix(c,u_orb,1.-smoothstep(.052,.055,sq)); c+=u_orb*.12*exp(-sq*11.)*(1.-u_night*.6); }
 if(u_night>.01&&d.y>0.){ vec3 a=d*90.; vec3 f=floor(a); float s=h(f); if(s>.9925){ vec3 k=abs(fract(a)-.5); float m=max(k.x,max(k.y,k.z)); c+=vec3(.9,.92,.85)*u_night*step(m,.32)*(.55+.45*sin(u_t*1.5+s*9e3))*smoothstep(0.,.25,d.y); } }
 c=mix(c,.68+.32*(1.-exp(-(c-.68)/.32)),step(.68,c)); o=vec4(pow(c,vec3(1./2.2)),1.); }`;
const VSW = HEAD + `layout(location=0) in vec2 a_p; uniform mat4 u_vp; uniform float u_y; uniform vec3 u_eye; out vec3 v_w; void main(){ v_w=vec3(a_p.x,u_y,a_p.y); gl_Position=u_vp*vec4(v_w,1.); }`;
const FSW = HEAD + LIGHT + `in vec3 v_w; uniform float u_t,u_half; uniform sampler2D u_hm; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 uv=v_w.xz/(2.*u_half)+.5; float t=1.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) t=texture(u_hm,uv).r; // 0 at the shore, 1 deep
 vec2 p=floor(v_w.xz*2.)/2.; float w=vn(p*.22+u_t*.16)+.5*vn(p*.5-u_t*.22);
 vec3 deep=pow(vec3(.40,.66,.76),vec3(2.2)),shal=pow(vec3(.66,.86,.86),vec3(2.2)); vec3 c=mix(shal,deep,smoothstep(.05,.8,t)); c*=.93+.12*step(.86,w)+.06*step(.62,w);
 float band=t*7.-u_t*.35+vn(p*.35)*1.1; float foam=step(.80,fract(band))*(1.-smoothstep(.12,.52,t)); foam=max(foam,1.-smoothstep(.02,.05,t+.02*sin(u_t+p.x*.4))); c=mix(c,vec3(.95),foam*.75);
 vec3 n=vec3(0.,1.,0.); vec3 col=lit(c,v_w,n); vec3 e=normalize(u_eye-v_w); vec3 r=reflect(-u_sun,normalize(vec3((w-.75)*.35,1.,(vn(p*.4+9.)-.5)*.35))); col+=u_sunc*step(.985,dot(r,e))*.35; float fr=pow(1.-max(e.y,0.),4.); col=mix(col,u_fog,fr*.45);
 float dist=length(v_w-u_eye); o=vec4(tone(haze(col,v_w)),mix(.78,1.,smoothstep(0.,.35,t))); }`;

// ---- time of day: hour -> colours -------------------------------------------------------
const KEYS = [ // hour, top, horizon, haze toward the sun, sun colour, sun power, ambient, ground, ambient power, night
  [0, '#141f2b', '#33454f', '#4b5f68', '#a9c1d9', .62, '#7d97ad', '#3f4a52', .5, 1],
  [5, '#22303f', '#5a6470', '#8b7f80', '#b7c4da', .5, '#8595a8', '#4a4f55', .5, 1],
  [6.3, '#7f9ab5', '#f3cfae', '#ffd9a8', '#ffc58f', 1.05, '#b7bccb', '#8a7f78', .66, .35],
  [8, '#7db6dc', '#f3ebdc', '#fff1d4', '#fff0d6', .86, '#c4d6e2', '#a89f8e', .68, 0],
  [13, '#72b0dc', '#eef0e8', '#fbf4e2', '#fff6e4', .84, '#c9dce8', '#aba493', .7, 0],
  [16.5, '#86b4d6', '#f6e6cc', '#ffe6b8', '#ffe3b4', .95, '#c6cfda', '#a8998a', .68, 0],
  [18.3, '#6f7ba3', '#f6b98a', '#ffc88b', '#ffb074', 1.25, '#b5aec4', '#8d7670', .64, .45],
  [19.6, '#3a3f61', '#a9767d', '#d08f7c', '#d9a5a0', .8, '#8f8ba8', '#5d5058', .55, .9],
  [21, '#17222f', '#384a55', '#4b5f68', '#a9c1d9', .62, '#7d97ad', '#3f4a52', .5, 1],
  [24, '#141f2b', '#33454f', '#4b5f68', '#a9c1d9', .62, '#7d97ad', '#3f4a52', .5, 1]
];
const lin = (h) => hex(h).map((v) => Math.pow(v, 2.2));
export function daylight(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
  const mc = (k) => { const x = lin(a[k]), y = lin(b[k]); return [0, 1, 2].map((j) => lerp(x[j], y[j], t)); }, mv = (k) => lerp(a[k], b[k], t), sc = (v, s) => v.map((q) => q * s);
  const day = h > 5.6 && h < 19.4, an = day ? (h - 5.6) / 13.8 * Math.PI : ((h + 24 - 19.4) % 24) / 10.2 * Math.PI, el = Math.max(Math.sin(an), .26);
  let s = [Math.cos(an) * .85, el, .48]; const l = Math.hypot(...s); s = s.map((v) => v / l); const amp = mv(8);
  return { sun: s, top: mc(1), fog: mc(2), fogs: mc(3), sunc: sc(mc(4), mv(5)), orb: day ? mc(4).map((v) => v * 1.5 + .25) : [.8, .86, .9], amb: sc(mc(6), amp * 1.15), gnd: sc(mc(7), amp), night: mv(9), fogd: .0034 };
}

// ---- the engine ----------------------------------------------------------------------------
export function createEngine(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: opt.aa !== false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  if (!gl) return null;
  const NL = opt.low ? 4 : 8;
  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s.replace(/\bNL\b/g, NL)); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error('[shader]', gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('[link]', gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  const P = { main: prog(VS, FS), quad: prog(VS, FSQ), shadow: prog(VSS, FSS), sky: prog(VSK, FSK), water: prog(VSW, FSW) };
  const mesh = {}; for (const k in SHAPES) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, SHAPES[k], gl.STATIC_DRAW); mesh[k] = { b, n: SHAPES[k].length / 6 }; }
  function vao(shape, ib) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, mesh[shape].b);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
    gl.bindVertexArray(null); return v;
  }
  const dyn = {}; for (const k in SHAPES) { const ib = gl.createBuffer(); dyn[k] = { buf: new Buf(), ib, vao: vao(k, ib), cap: 0 }; }
  const empty = gl.createVertexArray();

  let SH = opt.low ? 1024 : 2048; const shT = gl.createTexture(), shF = gl.createFramebuffer();
  function shadowSize(s) { SH = s; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, s, s, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  shadowSize(SH);
  let atT = null, atN = 0; const AT = gl.TEXTURE_2D_ARRAY;
  function atlasUpload() {
    const pg = Atlas.pages; if (!pg.length || (pg.length <= atN && !pg.some((p) => p.dirty))) return; gl.activeTexture(gl.TEXTURE1);
    if (pg.length > atN) { if (atT) gl.deleteTexture(atT); atT = gl.createTexture(); atN = pg.length; gl.bindTexture(AT, atT); gl.texStorage3D(AT, 6, gl.RGBA8, Atlas.S, Atlas.S, atN); gl.texParameteri(AT, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(AT, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(AT, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); pg.forEach((p) => { p.dirty = true; }); }
    gl.bindTexture(AT, atT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    pg.forEach((p, i) => { if (p.dirty) { gl.texSubImage3D(AT, 0, 0, 0, i, Atlas.S, Atlas.S, 1, gl.RGBA, gl.UNSIGNED_BYTE, p.cv); p.dirty = false; } });
    gl.generateMipmap(AT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  const wV = gl.createVertexArray(), wB = gl.createBuffer(), hmT = gl.createTexture(); let wHalf = 160, wY = 0;
  { gl.bindVertexArray(wV); gl.bindBuffer(gl.ARRAY_BUFFER, wB); const s = 900; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-s, -s, -s, s, s, -s, s, -s, -s, s, s, s]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
  function setWater(height, half, y = 0) {
    wHalf = half; wY = y; const n = 256, d = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = clamp((y - height((i + .5) / n * 2 * half - half, (j + .5) / n * 2 * half - half)) / 4, 0, 1) * 255;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hmT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  const cam = { pos: [0, 10, 20], target: [0, 0, 0], fov: 55, near: .1, far: 700, roll: 0 };
  const vp = M(), view = M(), proj = M(), ivp = M(), lv = M(), lp = M(), lvp = M(), planes = new Float32Array(24);
  function frustum(m) { for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, r = i >> 1; for (let c = 0; c < 4; c++) planes[i * 4 + c] = m[c * 4 + 3] + s * m[c * 4 + r]; } }
  function inside(mn, mx) { for (let i = 0; i < 24; i += 4) { const a = planes[i], b = planes[i + 1], c = planes[i + 2]; if (a * (a > 0 ? mx[0] : mn[0]) + b * (b > 0 ? mx[1] : mn[1]) + c * (c > 0 ? mx[2] : mn[2]) + planes[i + 3] < 0) return false; } return true; }
  function sphereIn(x, y, z, r) { for (let i = 0; i < 24; i += 4) { const a = planes[i], b = planes[i + 1], c = planes[i + 2]; if (a * x + b * y + c * z + planes[i + 3] < -r * Math.hypot(a, b, c)) return false; } return true; }
  const stats = { draws: 0, inst: 0 };
  function build(c) { for (const k in c.bufs) { const b = c.bufs[k]; if (!c.vao[k]) { const ib = gl.createBuffer(); c.vao[k] = { ib, v: vao(k, ib), n: 0 }; } gl.bindBuffer(gl.ARRAY_BUFFER, c.vao[k].ib); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n * STRIDE), gl.STATIC_DRAW); c.vao[k].n = b.n; } c.dirty = false; }
  function drawShape(k, v, n) { gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh[k].n, n); stats.draws++; stats.inst += n; }
  function solids(scene, pr) {
    for (const k in SHAPES) { if (k === 'quad') continue; if (pr) gl.uniform1f(pr.u.u_isbox, k === 'box' ? 1 : 0); for (const c of scene.chunks.values()) if (c.vis && c.vao[k]) drawShape(k, c.vao[k].v, c.vao[k].n); if (dyn[k].buf.n) drawShape(k, dyn[k].vao, dyn[k].buf.n); }
  }
  function lightU(p, e, scene, near) {
    const u = p.u; gl.uniform3fv(u.u_eye, cam.pos); gl.uniform3fv(u.u_sun, e.sun); gl.uniform3fv(u.u_sunc, e.sunc); gl.uniform3fv(u.u_amb, e.amb); gl.uniform3fv(u.u_gnd, e.gnd); gl.uniform3fv(u.u_fog, e.fog); gl.uniform3fv(u.u_fogs, e.fogs); gl.uniform1f(u.u_fogd, e.fogd); gl.uniform1f(u.u_night, e.night); gl.uniform1f(u.u_texel, 1 / SH); gl.uniform1i(u.u_sh, 0); gl.uniformMatrix4fv(u.u_lvp, false, lvp); gl.uniform1i(u.u_ln, near.length);
    if (near.length && u.u_lp) { const a = new Float32Array(near.length * 4), c = new Float32Array(near.length * 3); near.forEach((l, i) => { a.set([l.x, l.y, l.z, l.r || 10], i * 4); const k = (l.i ?? 1) * (l.night === false ? 1 : e.night), q = l.c ? lin(l.c) : [1, .8, .5]; c.set([q[0] * k, q[1] * k, q[2] * k], i * 3); }); gl.uniform4fv(u.u_lp, a); gl.uniform3fv(u.u_lc, c); }
  }
  let shR = opt.low ? 40 : 58, time = 0;

  /* render(scene, env, focus): focus is where the shadow map is centred, usually the player */
  function render(scene, env, focus, dt = 0) {
    time += dt; stats.draws = stats.inst = 0; const W = canvas.width, H = canvas.height; const e = { ...env, ...scene.env }; e.fogd /= 1 + Math.max(0, cam.pos[1] - 18) / 32;   // the air is clearer from high up
     focus = focus || cam.target;
    lookAt(view, cam.pos, cam.target, cam.roll); persp(proj, cam.fov * Math.PI / 180, W / H, cam.near, cam.far); mul(vp, proj, view); invert(ivp, vp); frustum(vp);
    for (const k in dyn) dyn[k].buf.n = 0;
    for (const g of scene.dyn) { if (!g.visible) continue; if (g.cull && !sphereIn(g.x, g.y, g.z, g.cull + 6)) continue; walk(g, null, (p, m) => dyn[p.shape].buf.push(m, p)); }
    for (const k in dyn) { const d = dyn[k]; if (!d.buf.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, d.ib); if (d.cap < d.buf.a.length) { gl.bufferData(gl.ARRAY_BUFFER, d.buf.a.length * 4, gl.DYNAMIC_DRAW); d.cap = d.buf.a.length; } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.buf.a, 0, d.buf.n * STRIDE); }
    for (const c of scene.chunks.values()) if (c.dirty) build(c);
    atlasUpload();
    // shadow pass. the box follows the focus and snaps to texels so edges don't crawl
    const R = scene.shadowR || shR; lookAt(lv, [e.sun[0] * 120, e.sun[1] * 120, e.sun[2] * 120], [0, 0, 0]); let fx = lv[0] * focus[0] + lv[4] * focus[1] + lv[8] * focus[2], fy = lv[1] * focus[0] + lv[5] * focus[1] + lv[9] * focus[2], fz = lv[2] * focus[0] + lv[6] * focus[1] + lv[10] * focus[2]; const tx = 2 * R / SH; lv[12] = -Math.round(fx / tx) * tx; lv[13] = -Math.round(fy / tx) * tx; lv[14] = -fz - 140; ortho(lp, R, 1, 300); mul(lvp, lp, lv);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(P.shadow.u.u_lvp, false, lvp); gl.uniform1f(P.shadow.u.u_t, time);
    for (const c of scene.chunks.values()) { const x = (c.min[0] + c.max[0]) / 2 - focus[0], z = (c.min[2] + c.max[2]) / 2 - focus[2]; c.vis = Math.hypot(x, z) < R * 1.45 + 34; } solids(scene);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(e.fog[0], e.fog[1], e.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shT);
    const near = scene.lights.filter((l) => l.on !== false).sort((a, b) => ((a.x - focus[0]) ** 2 + (a.z - focus[2]) ** 2) - ((b.x - focus[0]) ** 2 + (b.z - focus[2]) ** 2)).slice(0, e.night > .01 || scene.lights.some((l) => l.night === false) ? NL : 0);
    for (const c of scene.chunks.values()) c.vis = inside(c.min, c.max);
    gl.useProgram(P.main.p); gl.uniformMatrix4fv(P.main.u.u_vp, false, vp); gl.uniform1f(P.main.u.u_t, time); gl.uniform1f(P.main.u.u_ink, scene.ink ?? 1); lightU(P.main, e, scene, near); solids(scene, P.main);
    if (scene.sky) { gl.depthFunc(gl.LEQUAL); gl.useProgram(P.sky.p); const u = P.sky.u; gl.uniformMatrix4fv(u.u_ivp, false, ivp); gl.uniform3fv(u.u_eye, cam.pos); gl.uniform3fv(u.u_sun, e.sun); gl.uniform3fv(u.u_top, e.top); gl.uniform3fv(u.u_fog, e.fog); gl.uniform3fv(u.u_fogs, e.fogs); gl.uniform3fv(u.u_orb, e.orb); gl.uniform1f(u.u_night, e.night); gl.uniform1f(u.u_t, time); gl.bindVertexArray(empty); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LESS); }
    if (scene.water) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.useProgram(P.water.p); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hmT); gl.uniform1i(P.water.u.u_hm, 2); gl.uniformMatrix4fv(P.water.u.u_vp, false, vp); gl.uniform1f(P.water.u.u_y, wY); gl.uniform1f(P.water.u.u_t, time); gl.uniform1f(P.water.u.u_half, wHalf); lightU(P.water, e, scene, near); gl.bindVertexArray(wV); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); }
    if (atN) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.useProgram(P.quad.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(AT, atT); gl.uniform1i(P.quad.u.u_at, 1); gl.uniformMatrix4fv(P.quad.u.u_vp, false, vp); gl.uniform1f(P.quad.u.u_t, time); lightU(P.quad, e, scene, near); for (const c of scene.chunks.values()) if (c.vis && c.vao.quad) drawShape('quad', c.vao.quad.v, c.vao.quad.n); if (dyn.quad.buf.n) drawShape('quad', dyn.quad.vao, dyn.quad.buf.n); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  }
  let ratio = opt.ratio || 1;
  function resize() { const r = Math.min(devicePixelRatio || 1, 2) * ratio, w = Math.max(1, Math.round(canvas.clientWidth * r)), h = Math.max(1, Math.round(canvas.clientHeight * r)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
  /* world point -> css pixels, or null behind the camera */
  function project(x, y, z) { const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if (w <= .01) return null; return { x: ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w * .5 + .5) * canvas.clientWidth, y: (.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w * .5) * canvas.clientHeight, w }; }
  return { gl, canvas, cam, render, resize, project, setWater, stats, shadowSize, get sheets() { return Atlas.pages.length; }, get ratio() { return ratio; }, set ratio(v) { ratio = v; resize(); }, set shadowR(v) { shR = v; }, get time() { return time; } };
}
