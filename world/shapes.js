/* shapes.js: every mesh in the game, made here from numbers. a vertex is 8 floats:
   position, normal, uv. shapes are unit sized and centred, an instance stretches them.
   box and soft are special: the shader rounds their corners by a radius in metres, so a
   plank and a house can share one mesh and both have a believable edge. */
export const SHAPES = {};
/* LOW holds a lighter twin of the busy ones, for shadows and for anything far away */
export const LOW = {};
const h = .5, TAU = Math.PI * 2, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
const unit = (n) => { const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }, rand = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];

/* tris: [[p, p, p], ...]. normals are flat, or averaged wherever faces meet at less than `crease` */
export function shape(name, tris, crease = 0, into = SHAPES) {
  const v = [], fn = tris.map(([a, b, c]) => cross(sub(b, a), sub(c, a))), key = (p) => p.map((q) => Math.round(q * 4096)).join(), at = new Map();
  if (crease) tris.forEach((t, i) => t.forEach((p) => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
  tris.forEach((t, i) => { const f = unit(fn[i]); for (const p of t) { let n = f; if (crease) { n = [0, 0, 0]; for (const j of at.get(key(p))) { const g = unit(fn[j]); if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > crease) for (let q = 0; q < 3; q++) n[q] += fn[j][q]; } n = unit(n); } v.push(...p, ...n, 0, 0); } });
  return into[name] = new Float32Array(v);
}

// ---- the box, with a rounded edge. pos is the corner, nrm says which face it belongs to ----------
{
  const v = [], C = (sx, sy, sz, a) => { const s = [sx, sy, sz], n = [0, 0, 0]; n[a] = s[a]; return [sx * h, sy * h, sz * h, ...n, 0, 0]; }, tri = (a, b, c) => { const g = (q) => [q[0] * .8 + q[3] * .2, q[1] * .8 + q[4] * .2, q[2] * .8 + q[5] * .2], n = cross(sub(g(b), g(a)), sub(g(c), g(a))), m = [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]]; const o = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0 ? [a, b, c] : [a, c, b]; for (const q of o) v.push(...q); };
  const S = [-1, 1]; for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, at = (s, t, u, ax) => { const q = [0, 0, 0]; q[a] = s; q[b] = t; q[c] = u; return C(...q, ax); };
    for (const s of S) { tri(at(s, -1, -1, a), at(s, 1, -1, a), at(s, 1, 1, a)); tri(at(s, -1, -1, a), at(s, 1, 1, a), at(s, -1, 1, a)); }
    for (const t of S) for (const u of S) { tri(at(-1, t, u, b), at(1, t, u, b), at(1, t, u, c)); tri(at(-1, t, u, b), at(1, t, u, c), at(-1, t, u, c)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(C(x, y, z, 0), C(x, y, z, 1), C(x, y, z, 2));
  SHAPES.box = new Float32Array(v);
  { const q = []; for (let a = 0; a < 3; a++) { const from = a * (2 * 2 + 4 * 2) * 24; q.push(...v.slice(from, from + 4 * 24)); } LOW.box = new Float32Array(q); }
  // soft: the same idea with a whole eighth of a sphere on every corner. goes from a rounded box to a pill
  const mkSoft = (N) => { const w = []; for (const x of S) for (const y of S) for (const z of S) { const p = (i, j) => { const k = N - i - j, d = unit([i || 0, j || 0, k || 0]); return [x * h, y * h, z * h, d[0] * x, d[1] * y, d[2] * z, 0, 0]; }; const T = (a, b, c) => { const o = x * y * z > 0 ? [a, b, c] : [a, c, b]; for (const q of o) w.push(...q); }; for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { T(p(i, j), p(i + 1, j), p(i, j + 1)); if (i + j < N - 1) T(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); } }
  const K = (s, d) => [s[0] * h, s[1] * h, s[2] * h, ...d, 0, 0], T = (a, b, c) => { const m = [a, b, c].reduce((q, r) => [q[0] + r[0] * .7 + r[3] * .3, q[1] + r[1] * .7 + r[4] * .3, q[2] + r[2] * .7 + r[5] * .3], [0, 0, 0]), g = (q) => [q[0] * .7 + q[3] * .3, q[1] * .7 + q[4] * .3, q[2] * .7 + q[5] * .3], n = cross(sub(g(b), g(a)), sub(g(c), g(a))); for (const q of n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0 ? [a, b, c] : [a, c, b]) w.push(...q); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, mk = (s, t, u) => { const q = [0, 0, 0]; q[a] = s; q[b] = t; q[c] = u; return q; };
    for (const s of S) { const d = mk(s, 0, 0); T(K(mk(s, -1, -1), d), K(mk(s, 1, -1), d), K(mk(s, 1, 1), d)); T(K(mk(s, -1, -1), d), K(mk(s, 1, 1), d), K(mk(s, -1, 1), d)); }
    for (const t of S) for (const u of S) for (let i = 0; i < N; i++) { const d0 = unit(mk(0, t * (N - i), u * i)), d1 = unit(mk(0, t * (N - i - 1), u * (i + 1))); T(K(mk(-1, t, u), d0), K(mk(1, t, u), d0), K(mk(1, t, u), d1)); T(K(mk(-1, t, u), d0), K(mk(1, t, u), d1), K(mk(-1, t, u), d1)); } }
  return new Float32Array(w); }; SHAPES.soft = mkSoft(5); LOW.soft = mkSoft(2);
}
// ---- the plain solids ---------------------------------------------------------------------------
{
  const P = [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h], [-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h]], bot = quad(P[4], P[5], P[1], P[0]), r0 = [-h, h, 0], r1 = [h, h, 0], top = [0, h, 0];
  shape('wedge', [...quad(P[0], P[1], P[6], P[7]), ...quad(P[5], P[4], P[7], P[6]), [P[1], P[5], P[6]], [P[4], P[0], P[7]], ...bot]);       // a ramp: ground level at +z, full height at -z
  shape('prism', [...quad(P[0], P[1], r1, r0), ...quad(P[5], P[4], r0, r1), [P[1], P[5], r1], [P[4], P[0], r0], ...bot]);                      // a gable roof, ridge along x
  shape('pyr', [[P[0], P[1], top], [P[1], P[5], top], [P[5], P[4], top], [P[4], P[0], top], ...bot]);
  loft('cyl', [[-h, .97], [-.485, 1], [.485, 1], [h, .97]], 26, .5); loft('cone', [[-h, 1], [.46, .06], [h, .004]], 24, .3);
  const g = (1 + Math.sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]], F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const nm = (p) => unit(p).map((q) => q * h), split = (T) => T.flatMap(([p, q, r]) => { const x = nm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), y = nm([q[0] + r[0], q[1] + r[1], q[2] + r[2]]), z = nm([r[0] + p[0], r[1] + p[1], r[2] + p[2]]); return [[p, x, z], [x, q, y], [z, y, r], [x, y, z]]; });
  const ico1 = split(F.map((f) => f.map((i) => nm(V[i])))), ico = split(ico1); shape('sphere', ico, .2); shape('sphere', ico1, .2, LOW);
  /* boulders: a ball with flat bites taken out of it, then roughened. three of them */
  for (let k = 0; k < 3; k++) { const r = rand(91 + k * 17), cuts = Array.from({ length: 13 }, () => [unit([r() * 2 - 1, r() * 1.7 - .7, r() * 2 - 1]), .3 + r() * .14]), n3 = (p) => Math.sin(p[0] * 9 + k) * Math.sin(p[1] * 8 + 2 * k) * Math.sin(p[2] * 9.5 + 1) * .035 + Math.sin(p[0] * 21 + p[1] * 17 + k * 3) * Math.sin(p[2] * 23) * .012; for (const [src, into] of [[split(ico), SHAPES], [ico, LOW]]) shape('rock' + k, src.map((t) => t.map((p) => { let q = [...p]; for (const [n, d] of cuts) { const e = q[0] * n[0] + q[1] * n[1] + q[2] * n[2] - d; if (e > 0) q = [q[0] - n[0] * e, q[1] - n[1] * e, q[2] - n[2] * e]; } const s = 1.18 + n3(p) * 2; return [q[0] * s, q[1] * s, q[2] * s]; })), .72, into); }
  const ring = [], R = .39, r = .11, A = 28, B = 10, tp = (i, j) => { const a = i / A * TAU, b = j / B * TAU, q = Math.cos(b), w = Math.sign(q) * Math.abs(q) ** .6 * r + R; return [Math.sin(b) * h, Math.sin(a) * w, Math.cos(a) * w]; }; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) ring.push(...quad(tp(i, j), tp(i, j + 1), tp(i + 1, j + 1), tp(i + 1, j)).map((t) => t)); shape('tyre', outward(ring, (p) => { const l = Math.hypot(p[1], p[2]) || 1; return [0, p[1] / l * R, p[2] / l * R]; }), .4);    // axle along x
  SHAPES.quad = new Float32Array([[-h, -h], [h, -h], [h, h], [-h, -h], [h, h], [-h, h]].flatMap(([x, y]) => [x, y, 0, 0, 0, 1, x + h, h - y]));
}
/* make every face point away from its own nearest centre */
function outward(tris, mid) { return tris.map(([a, b, c]) => { const n = cross(sub(b, a), sub(c, a)), m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], o = mid(m), d = sub(m, o); return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? [a, b, c] : [a, c, b]; }); }
/* rings from bottom to top: [y, rx, rz = rx, ox = 0, oz = 0, square 0..1]. rx of 1 touches the unit box */
export function loft(name, rings, seg = 18, crease = .3, into = SHAPES) {
  if (into === SHAPES && seg > 7) { const last = rings.length - 1; loft(name, rings.filter((q, i) => i === 0 || i === last || (last > 3 && i % 2 === (last > 6 ? 0 : 1))), Math.max(6, Math.round(seg * .42)), crease, LOW); }
  const at = (q, i) => { const [y, a, b = a, ox = 0, oz = 0, sq = 0] = q, t = i / seg * TAU, s = Math.sin(t), c = Math.cos(t), e = 1 - sq * .62, p = (v) => Math.sign(v) * Math.abs(v) ** e; return [p(s) * a * h + ox, y, p(c) * b * h + oz]; }, T = [];
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < seg; i++) { const a = at(rings[k], i), b = at(rings[k], i + 1), c = at(rings[k + 1], i + 1), d = at(rings[k + 1], i); T.push(...quad(a, b, c, d)); }
  const A = rings[0], Z = rings[rings.length - 1], ca = [A[3] || 0, A[0], A[4] || 0], cz = [Z[3] || 0, Z[0], Z[4] || 0]; for (let i = 0; i < seg; i++) { T.push([ca, at(A, i + 1), at(A, i)], [cz, at(Z, i), at(Z, i + 1)]); }
  return shape(name, T.filter(([a, b, c]) => { const n = cross(sub(b, a), sub(c, a)); return Math.hypot(...n) > 1e-9; }), crease, into);
}
/* a hull along z from half outlines. sections: [z, [[x, y], ...]] with the same number of points, bottom centre to top centre */
export function hull(name, sections, crease = .55) {
  const T = [], S = sections.map(([z, p]) => { const L = p.map(([x, y]) => [x, y, z]), R = [...p].reverse().filter(([x]) => x > 1e-4).map(([x, y]) => [-x, y, z]); return [...L, ...R]; });
  for (let k = 0; k + 1 < S.length; k++) { const a = S[k], b = S[k + 1], n = a.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push(...quad(a[i], a[j], b[j], b[i])); } }
  for (const [s, f] of [[S[0], 0], [S[S.length - 1], 1]]) for (let i = 1; i + 1 < s.length; i++) T.push(f ? [s[0], s[i], s[i + 1]] : [s[0], s[i + 1], s[i]]);
  const ys = sections.flatMap((s) => s[1].map((p) => p[1])), my = (Math.min(...ys) + Math.max(...ys)) / 2, zs = sections.map((s) => s[0]), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return shape(name, outward(T.filter(([a, b, c]) => Math.hypot(...cross(sub(b, a), sub(c, a))) > 1e-9), (m) => [m[0] * .2, my, Math.min(Math.max(m[2], z0 + (z1 - z0) * .2), z1 - (z1 - z0) * .2)]), crease);
}

// ---- people, in pieces. y runs along the limb ---------------------------------------------------
loft('torso', [[-.5, .74, .82, 0, 0, .3], [-.42, .8, .86, 0, .005, .3], [-.2, .78, .8, 0, .01, .28], [.05, .86, .88, 0, .02, .26], [.24, .95, .94, 0, .02, .24], [.36, .97, .86, 0, 0, .2], [.44, .84, .7, 0, -.02, .15], [.48, .52, .55, 0, -.03, 0], [.5, .36, .44, 0, -.03, 0]], 22);
loft('hips', [[-.5, .5, .7, 0, 0, .2], [-.36, .9, .9, 0, -.01, .3], [-.05, 1, 1, 0, -.02, .3], [.3, .94, .92, 0, 0, .3], [.5, .9, .88, 0, 0, .3]], 20);
loft('sleeve', [[-.5, .92, .96, 0, 0], [-.46, .98, 1], [-.1, .94, .96], [.2, .98, 1], [.38, .86, .92], [.47, .56, .66], [.5, .2, .3]], 16);
loft('forearm', [[-.5, .5, .52], [-.44, .6, .56], [-.2, .72, .7], [.12, .95, .92], [.34, .92, .92], [.5, .84, .84]], 14);
loft('hand', [[-.5, .3, .34, 0, .05], [-.44, .48, .6, 0, .05], [-.25, .56, .84, 0, .03], [.02, .6, .98, 0, 0], [.25, .56, .84], [.5, .42, .5]], 12);
loft('thigh', [[-.5, .68, .74], [-.42, .72, .78], [-.1, .84, .88], [.25, .97, 1], [.42, .9, .96], [.5, .7, .78]], 16);
loft('shin', [[-.5, .74, .82, 0, .02], [-.45, .8, .88, 0, .01], [-.2, .74, .78], [.15, .86, .94, 0, -.03], [.38, .84, .88, 0, -.01], [.5, .76, .8]], 16);
loft('head', [[-.5, .3, .34, 0, .08], [-.45, .46, .52, 0, .09], [-.34, .64, .72, 0, .06], [-.16, .8, .86, 0, .02], [.04, .88, .95, 0, 0], [.22, .88, .98, 0, -.02], [.36, .76, .86, 0, -.03], [.45, .5, .58, 0, -.03], [.5, .14, .18, 0, -.03]], 20);
loft('hair', [[-.5, .9, .7, 0, -.16], [-.3, .97, .86, 0, -.09], [0, 1, .96, 0, -.03], [.25, .92, .9, 0, -.02], [.41, .66, .66, 0, -.02], [.5, .16, .2, 0, -.02]], 18);
{ const S = (z, w, t, b = -.5) => [z, [[0, b], [w * .86, b], [w, b + .12], [w * .97, b + .3], [w * .8, t * .55 + b * .45 + .1], [w * .5, t], [0, t + .02]]]; hull('shoe', [S(-.5, .3, .28), S(-.44, .4, .44), S(-.25, .42, .5), S(-.05, .42, .42), S(.12, .46, .16), S(.3, .5, -.02), S(.43, .42, -.1), S(.5, .24, -.24)], .4); }

// ---- things that grow. cards carry a leaf picture, their normals point out of the crown -----------
const card = (v, c, n, s, a, flip, u0 = 0, u1 = 1, w = 1, N = n) => { const up = Math.abs(n[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = unit(cross(up, n)), y = cross(n, x), ca = Math.cos(a) * s, sa = Math.sin(a) * s, X = [0, 1, 2].map((i) => (x[i] * ca + y[i] * sa) * w), Y = [0, 1, 2].map((i) => y[i] * ca - x[i] * sa), p = (e, f) => [c[0] + X[0] * e + Y[0] * f, c[1] + X[1] * e + Y[1] * f, c[2] + X[2] * e + Y[2] * f], V = [[-h, -h, u0, 1], [h, -h, u1, 1], [h, h, u1, 0], [-h, -h, u0, 1], [h, h, u1, 0], [-h, h, u0, 0]]; for (const [e, f, u, t] of V) { const q = p(e, f), m = unit([N[0] * .5 + (q[0] - 0) * 1.3, N[1] * .5 + (q[1] + .12) * 1.3, N[2] * .5 + q[2] * 1.3]); v.push(...q, ...m, flip ? 1 - u : u, t); } };
function clump(name, n, size, seed) { const r = rand(seed), v = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.86, a = i * 2.39996 + r() * .5, q = Math.sqrt(Math.max(0, 1 - y * y)), d = unit([Math.cos(a) * q, y, Math.sin(a) * q]), k = i % 4 === 0 ? .2 : .3 + r() * .07, n2 = unit([d[0] + (r() - .5) * 1.1, d[1] + (r() - .5) * 1.1 + .25, d[2] + (r() - .5) * 1.1]); card(v, d.map((e) => e * k), n2, size * (.85 + r() * .4), r() * TAU, r() < .5, 0, 1, 1, d); } SHAPES[name] = new Float32Array(v); }
clump('leaf', 46, .56, 5); clump('leaflow', 13, .72, 9);
/* a fir bough: a ring of drooping cards. the picture points outwards */
{ const v = [], r = rand(33), N = 11; for (let i = 0; i < N; i++) { const a = i / N * TAU + r() * .3, s = Math.sin(a), c = Math.cos(a), l = .86 + r() * .2, dr = .62 + r() * .3, w = .2 + r() * .05, P = (t, e) => { const o = t * h * l; return [s * o + c * e * w, h - .12 - dr * t ** 1.25 + (Math.abs(e) ? -.05 : 0), c * o - s * e * w]; }; for (let k = 0; k < 2; k++) for (const e of [-1, 0]) { const t0 = k / 2, t1 = (k + 1) / 2, A = P(t0, e), B = P(t0, e + 1), C = P(t1, e + 1), D = P(t1, e), n = unit([s * .55, .8, c * .55]), uv = (t, q) => [(q + 1) / 2, 1 - t]; for (const [p, q] of [[A, uv(t0, e)], [D, uv(t1, e)], [C, uv(t1, e + 1)], [A, uv(t0, e)], [C, uv(t1, e + 1)], [B, uv(t0, e + 1)]]) v.push(...p, ...n, ...q); } } SHAPES.bough = new Float32Array(v); }
/* one palm frond: starts at z = 0, arches out to z = 1, folded along the middle */
{ const v = [], K = 6, P = (t, e) => { const y = .5 * Math.sin(t * 2.1) - .62 * t * t; return [e * h * (.35 + .65 * Math.sin(Math.min(1, t * 1.25 + .12) * Math.PI) ** .6), y - Math.abs(e) * .16 * (t + .2), Math.sin(t * 1.45) / Math.sin(1.45)]; }; for (let k = 0; k < K; k++) for (const e of [-1, 0]) { const t0 = k / K, t1 = (k + 1) / K, L = [[t0, e], [t1, e], [t1, e + 1], [t0, e], [t1, e + 1], [t0, e + 1]]; for (const [t, q] of L) v.push(...P(t, q), ...unit([q * .5, .85, .2]), (q + 1) / 2, 1 - t); } SHAPES.frond = new Float32Array(v); }
/* crossed cards for ferns, flowers and reeds. stands on y = -.5 */
{ const v = []; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, s = Math.sin(a), c = Math.cos(a); for (const [e, f, u, t] of [[-h, -h, 0, 1], [h, -h, 1, 1], [h, h, 1, 0], [-h, -h, 0, 1], [h, h, 1, 0], [-h, h, 0, 0]]) v.push(c * e, f, s * e, 0, 1, 0, u, t); } SHAPES.tuft = new Float32Array(v); }
/* bark: a trunk that flares at the root. bends are made by stacking a few */
loft('trunk', [[-.5, 1.5, 1.42], [-.46, 1.2, 1.24], [-.36, 1.02, 1.04], [0, .9, .88], [.5, .76, .78]], 12); loft('limb', [[-.5, 1], [.5, .55]], 8);
LOW.leaf = SHAPES.leaflow;
export const LEAFY = { leaf: 1, leaflow: 1, bough: 1, frond: 1, tuft: 1 };
