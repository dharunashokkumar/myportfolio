/* shapes-village.js: extra meshes for the village, the harbour, the arcade and the outdoor games.
   imported by main.js before the engine starts. names start with v, or with cyl when the thing is
   round and solid (physics.js makes a round collider for those). every mesh fills the unit cube. */
import { loft, hull, shape } from './shapes.js';

const h = .5, TAU = Math.PI * 2, PI = Math.PI, S2 = [-1, 1];
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
/* a block from corner to corner. ch cuts the edges of the +z face */
function bx(T, x0, x1, y0, y1, z0, z1, ch = 0) {
  const P = (x, y, z) => [x, y, z], a = P(x0, y0, z0), b = P(x1, y0, z0), c = P(x1, y1, z0), d = P(x0, y1, z0), k = ch, m = z1 - (k ? Math.min(k, z1 - z0) : 0), e = P(x0, y0, m), f = P(x1, y0, m), g = P(x1, y1, m), i = P(x0, y1, m);
  T.push(...quad(b, a, d, c), ...quad(a, b, f, e), ...quad(b, c, g, f), ...quad(c, d, i, g), ...quad(d, a, e, i)); if (!k) { T.push(...quad(e, f, g, i)); return T; }
  const E = P(x0 + k, y0 + k, z1), F = P(x1 - k, y0 + k, z1), G = P(x1 - k, y1 - k, z1), I = P(x0 + k, y1 - k, z1); T.push(...quad(E, F, G, I), ...quad(e, f, F, E), ...quad(f, g, G, F), ...quad(g, i, I, G), ...quad(i, e, E, I)); return T;
}
/* cut any outline (counter clockwise) into triangles by clipping ears */
function ears(p) {
  const n = p.map((_, i) => i), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 4000;
  while (n.length > 3 && guard--) for (let i = 0; i < n.length; i++) { const ia = n[(i + n.length - 1) % n.length], ib = n[i], ic = n[(i + 1) % n.length], a = p[ia], b = p[ib], c = p[ic]; if (cr(a, b, c) <= 1e-9) { if (Math.abs(cr(a, b, c)) <= 1e-9) { n.splice(i, 1); break; } continue; } if (n.some((q) => q !== ia && q !== ib && q !== ic && cr(a, b, p[q]) >= -1e-9 && cr(b, c, p[q]) >= -1e-9 && cr(c, a, p[q]) >= -1e-9)) continue; out.push([ia, ib, ic]); n.splice(i, 1); break; }
  if (n.length === 3) out.push([...n]); return out;
}
/* push an outline in xy out along z */
function slab(T, p, z0 = -h, z1 = h) { for (const [a, b, c] of ears(p)) T.push([[...p[a], z1], [...p[b], z1], [...p[c], z1]], [[...p[a], z0], [...p[c], z0], [...p[b], z0]]); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; T.push(...quad([...a, z0], [...b, z0], [...b, z1], [...a, z1])); }); return T; }
/* swap axes: 'x' turns something made along z into something along x, 'y' lays the front face up */
const turn = (T, ax) => T.map((t) => t.map(([x, y, z]) => ax === 'x' ? [z, y, -x] : ax === 'y' ? [x, z, -y] : [x, y, z]));
/* a pipe along a path. rx is its width in the plane of the path, rz across it */
function tube(T, pts, r, seg = 8, closed = false, rz = r) {
  const n = pts.length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], un = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, cx = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const R = pts.map((p, i) => { const a = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)], t = un(sub(b, a)); let N = Math.abs(t[2]) > .9 ? [1, 0, 0] : [0, 0, 1]; const s = un(cx(N, t)); N = cx(t, s); return Array.from({ length: seg }, (_, k) => { const q = k / seg * TAU, c = Math.cos(q) * r, e = Math.sin(q) * rz; return [p[0] + s[0] * c + N[0] * e, p[1] + s[1] * c + N[1] * e, p[2] + s[2] * c + N[2] * e]; }); });
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < seg; k++) { const a = R[i], b = R[(i + 1) % n], j = (k + 1) % seg; T.push(...quad(a[k], a[j], b[j], b[k])); }
  if (!closed) { const A = R[0], Z = R[n - 1]; for (let k = 1; k + 1 < seg; k++) T.push([A[0], A[k + 1], A[k]], [Z[0], Z[k], Z[k + 1]]); } return T;
}
/* stacked rectangles, for cornices, plinths and hips. rings: [y, half x, half z] */
function stack4(T, R) { const at = ([y, a, b = a]) => [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]]; for (let i = 0; i + 1 < R.length; i++) { const p = at(R[i]), q = at(R[i + 1]); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; T.push(...quad(p[k], p[j], q[j], q[k])); } } const A = at(R[0]), Z = at(R[R.length - 1]); T.push(...quad(A[3], A[2], A[1], A[0]), ...quad(Z[0], Z[1], Z[2], Z[3])); return T; }
const clean = (T) => T.filter(([a, b, c]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-10; });
const make = (name, T, crease = 0) => shape(name, clean(T), crease), arc = (r, a0, a1, n, ry = r, ox = 0, oy = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r + ox, Math.sin(a) * ry + oy]; });

// ---- windows and doors. the pane is a separate part so it can be glass ---------------------------------
const rim = (T, w, t, z0, z1, k = .012) => { bx(T, -w, -w + t, -w, w, z0, z1, k); bx(T, w - t, w, -w, w, z0, z1, k); bx(T, -w + t, w - t, w - t * .8, w, z0, z1, k); bx(T, -w + t, w - t, -w, -w + t * .8, z0, z1, k); return T; };
{ const T = rim([], h, .1, -h, h); rim(T, .4, .055, -h, .12); bx(T, -.018, .018, -.36, .36, -.4, .06); bx(T, -.36, .36, -.02, .03, -.4, .16); for (const s of S2) bx(T, -.36, .36, s * .2 - .009, s * .2 + .009, -.4, .02); make('vwin', T); }
{ const T = rim([], h, .05, -h, h); rim(T, .45, .03, -h, .12); for (const x of [-.15, .15]) bx(T, x - .014, x + .014, -.44, .44, -.4, .12); bx(T, -.44, .44, .2, .235, -.4, .1); make('vwide', T); }
{ // round headed: the arch starts at y .12
  const O = [[-h, -h], [h, -h], ...arc(h, 0, PI, 16, .38, 0, .12)], I = [[-.41, -.45], [.41, -.45], ...arc(.41, 0, PI, 16, .31, 0, .12)], T = [];
  for (let i = 0; i < O.length; i++) { const j = (i + 1) % O.length, a = O[i], b = O[j], c = I[j], d = I[i]; T.push(...quad([...a, h], [...b, h], [...c, h], [...d, h]), ...quad([...a, -h], [...b, -h], [...b, h], [...a, h]), ...quad([...d, h], [...c, h], [...c, -h], [...d, -h])); }
  bx(T, -.02, .02, -.45, .43, -.4, .1); for (const y of [-.2, .1]) bx(T, -.41, .41, y - .012, y + .012, -.4, .06); for (const a of [.33, .67]) { const c = Math.cos(a * PI), s = Math.sin(a * PI); tube(T, [[0, .12, -.2], [c * .4, .12 + s * .3, -.2]], .014, 4, false, .2); } make('varch', T, .6); make('varchp', slab([], I)); }
{ const T = []; bx(T, -h, h, -h, h, -h, 0); for (const s of S2) { bx(T, s < 0 ? -h : .37, s < 0 ? -.37 : h, -h, h, 0, h); } bx(T, -.06, .06, -.46, .46, 0, h); for (const [a, b] of [[-h, -.4], [-.12, -.05], [.18, .24], [.44, h]]) bx(T, -.37, .37, a, b, 0, h); for (const s of S2) for (const [a, b] of [[-.38, -.14], [-.03, .16], [.26, .42]]) { const x0 = s < 0 ? -.345 : .085, x1 = s < 0 ? -.085 : .345; bx(T, x0, x1, a, b, 0, .42, .03); } make('vdoor', T); }
{ const T = []; for (const s of S2) { const x = s * .44; bx(T, x - .06, x + .06, -h, .4, -h, .2, .02); bx(T, x - .06, x + .06, -h, -.42, -h, .3, .02); bx(T, x - .035, x + .035, -.38, .36, .1, .3, .02); } bx(T, -h, h, .4, .46, -h, .3, .02); bx(T, -.53, .53, .455, h, -h, h, .03); make('vcase', T); }
{ const T = rim([], h, .1, -h, h); bx(T, -.4, .4, -.03, .03, -h, h); for (let i = 0; i < 12; i++) { const y = -.42 + i * .0765; T.push(...quad([-.4, y, .3], [.4, y, .3], [.4, y + .062, -.1], [-.4, y + .062, -.1]), ...quad([.4, y, .3], [-.4, y, .3], [-.4, y - .008, .3], [.4, y - .008, .3]).map(([a, b, c]) => [a, c, b])); } bx(T, -.4, .4, -.42, .42, -h, -.12); make('vshut', T); }

// ---- arches and mouldings ----------------------------------------------------------------------------
{ const T = [], n = 13; for (let i = 0; i < n; i++) { const g = .012, a0 = (i / n) * PI + g, a1 = ((i + 1) / n) * PI - g, key = i === (n >> 1) ? 1.06 : 1, p = [...arc(h * key, a0, a1, 2, 1 * key, 0, -h), ...arc(.39, a1, a0, 2, .78, 0, -h)]; slab(T, p, -h, key > 1 ? h : .38); } make('varc', T, .8); }
{ const T = [[-h, h], [-h, -h], [-.42, -h], ...arc(.42, PI, 0, 20, .84, 0, -h).slice(1, -1), [.42, -h], [h, -h], [h, h]]; make('vspan', slab([], T), .7); }
{ const T = [], n = 24, ring = (r, z) => arc(r, 0, PI, n, r * 2, 0, -h).map(([x, y]) => [x, y, z]), R = [ring(h, -h), ring(h, .2), ring(.475, h), ring(.46, .15), ring(.452, .15), ring(.452, -h)]; for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) T.push(...quad(R[k][i], R[k][i + 1], R[k + 1][i + 1], R[k + 1][i]).map(([a, b, c]) => [a, b, c])); make('varm', T, .6); }
make('vcor', stack4([], [[-h, .462], [-.3, .462], [-.26, .474], [-.1, .474], [-.02, .482], [.1, .49], [.14, h], [.36, h], [.42, .494], [h, .486]]));
make('vplin', stack4([], [[-h, h], [.12, h], [.3, .49], [h, .482]]));
make('vhip', stack4([], [[-h, h], [-.42, h], [h, .34, .02]]));
{ const T = []; for (let i = 0; i < 16; i++) { const x = -h + (i + .25) / 16; bx(T, x, x + .036, -h, h, -h, h); } make('vdent', T); }
{ const T = []; for (let i = 0; i < 10; i++) { const x = -.475 + i * .1055; tube(T, [[x, -h, 0], [x, .42, 0]], .008, 5, false, .16); } bx(T, -h, h, .4, h, -h, h, .02); bx(T, -h, h, -.4, -.35, -.2, .2); make('vrail', T, .3); }
{ const T = [], n = 16, at = (r, y) => Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }); tube(T, at(.485, .46), .015, 6, true, .04); tube(T, at(.485, .1), .009, 5, true, .025); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.sin(a) * .485, z = Math.cos(a) * .485; tube(T, [[x, -h, z], [x, .46, z]], .009, 5); } make('vring', T, .3); }
{ const T = [], n = 12, ring = (y0, y1, r0, r1) => { for (let i = 0; i < 36; i++) { const P = (k, r, y) => { const a = k / 36 * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; T.push(...quad(P(i, r1, y0), P(i + 1, r1, y0), P(i + 1, r1, y1), P(i, r1, y1)), ...quad(P(i + 1, r0, y0), P(i, r0, y0), P(i, r0, y1), P(i + 1, r0, y1)), ...quad(P(i, r1, y1), P(i + 1, r1, y1), P(i + 1, r0, y1), P(i, r0, y1)), ...quad(P(i, r0, y0), P(i + 1, r0, y0), P(i + 1, r1, y0), P(i, r1, y0))); } }; ring(-h, -.44, .45, h); ring(.44, h, .45, h); ring(.27, .29, .465, .485); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.sin(a) * .475, z = Math.cos(a) * .475; tube(T, [[x, -.45, z], [x, .45, z]], .012, 6); } make('vlant', T, .5); }
{ // one stripe of a curved awning, with a scalloped edge
  const T = [], X = 8, N = 8, P = (i, j, o) => { const x = -h + i / X; if (j <= N) { const a = j / N * PI / 2; return [x, -.2 + Math.cos(a) * (.7 - o) , -h + Math.sin(a) * (1 - o)]; } return [x, -.22 - .28 * Math.sqrt(Math.max(0, 1 - (x * 2) ** 2)) * .8 - .05, h - o]; };
  for (let i = 0; i < X; i++) for (let j = 0; j <= N; j++) { T.push(...quad(P(i, j + 1, 0), P(i + 1, j + 1, 0), P(i + 1, j, 0), P(i, j, 0)), ...quad(P(i + 1, j + 1, .02), P(i, j + 1, .02), P(i, j, .02), P(i + 1, j, .02))); } make('vawn', T, .5); }
{ const T = [], n = 10, o = arc(h, PI, TAU, n, 1, 0, h), q = arc(.42, TAU, PI, n, .86, 0, h); slab(T, [...o, ...q]); make('vgut', turn(T, 'x'), .6); }
{ const T = []; tube(T, arc(.36, PI, PI * 1.5, 8, .36, .36, .36).map(([x, y]) => [x - .4 + .04, y - .4 + .04, 0]).reverse(), .06, 6, false, h); bx(T, -h, -.42, -h, h, -h, h); bx(T, -h, h, .42, h, -h, h); slab(T, [...arc(.86, PI * 1.5, PI, 8, .86, .44, .44).map(([x, y]) => [x, y])].filter(([x]) => x < .42).concat([[.42, .42], [-.42, .42]]).reverse(), -.18, .18); make('vbrac', T.filter((t) => t.every((p) => p.every((q) => Math.abs(q) < .62))), .6); }

// ---- round things ----------------------------------------------------------------------------------------
{ // a fluted column with a base and a capital
  const T = [], F = 16, seg = F * 4, prof = [[-h, .5, 0], [-.475, .5, 0], [-.47, .47, 0], [-.455, .485, 0], [-.44, .47, 0], [-.43, .43, 0], [-.415, .40, .3], [-.40, .39, 1], [0, .375, 1], [.40, .335, 1], [.415, .335, 0], [.43, .37, 0], [.45, .43, 0], [.465, .46, 0], [.466, .5, 0], [h, .5, 0]], P = ([y, r, f], i) => { const a = i / seg * TAU, q = r * (1 - .075 * f * Math.abs(Math.sin(i / 4 * PI)) ** .8); return [Math.sin(a) * q, y, Math.cos(a) * q]; };
  for (let k = 0; k + 1 < prof.length; k++) { const f = Math.max(prof[k][2], prof[k + 1][2]) > 0, st = f ? 1 : 2; for (let i = 0; i < seg; i += st) T.push(...quad(P(prof[k], i), P(prof[k], i + st), P(prof[k + 1], i + st), P(prof[k + 1], i))); } for (let i = 0; i < seg; i += 4) { T.push([[0, h, 0], P(prof[15], i), P(prof[15], i + 4)]); } make('cylcol', T, .62); }
loft('cylbar', [[-h, .82], [-.48, .86], [-.3, .96], [0, 1], [.3, .96], [.48, .86], [h, .82], [h, .76], [.46, .74]], 20, .6);
loft('cylbol', [[-h, 1], [-.42, 1], [-.36, .7], [-.1, .6], [.15, .62], [.24, .92], [.36, 1], [.46, .84], [h, .4]], 18, .4);
loft('cylpost', [[-h, 1], [-.48, 1], [-.475, .86], [-.45, .86], [-.44, .62], [-.36, .5], [-.35, .58], [-.335, .58], [-.33, .4], [-.1, .34], [.38, .28], [.385, .44], [.4, .44], [.41, .3], [.48, .34], [h, .7]], 14, .5);
loft('cylvase', [[-h, .62], [-.46, .7], [-.2, .9], [.12, 1], [.3, .92], [.38, .8], [.4, .94], [.48, .96], [h, .9], [.46, .74], [.34, .7]], 18, .5);
loft('cylbeam', [[-h, 1], [h, 1]], 14, .5);
loft('cyltap', [[-h, 1], [h, .92]], 36, .5); loft('cylflare', [[-h, 1], [-.3, .985], [-.1, .93], [.2, .87], [h, .84]], 36, .5); loft('vcorb', [[-h, .66], [-.1, .7], [.2, .82], [.34, .97], [.36, 1], [h, 1]], 36, .6);
loft('vbal', [[-h, .9], [-.42, .9], [-.4, .5], [-.3, .55], [-.14, 1], [0, .8], [.2, .45], [.36, .5], [.4, .9], [h, .9]], 10, .5);
loft('vlamp', [[-h, .62], [h, 1]], 6, .1); loft('vcap', [[-h, 1], [-.42, 1], [-.3, .8], [-.05, .42], [.12, .26], [.16, .34], [.22, .3], [.3, .1], [h, .02]], 18, .6);
loft('vdome', [[-h, 1], ...Array.from({ length: 9 }, (_, i) => { const a = (i + .02) / 9 * PI / 2; return [-.46 + Math.sin(a) * .96, Math.cos(a) * .985]; }), [h, .02]], 32, .5);
{ const T = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, p = Array.from({ length: 9 }, (_, i) => { const b = i / 8 * PI * .48; return [Math.sin(a) * Math.cos(b) * .495, -.46 + Math.sin(b) * .955, Math.cos(a) * Math.cos(b) * .495]; }); tube(T, p, .011, 4); } make('vribs', T, .3); }
loft('vbulge', [[-h, .55], [-.44, .8], [-.3, .96], [0, 1], [.3, .96], [.44, .8], [h, .55]], 18, .3);
loft('vsack', [[-h, .8], [-.44, .98], [-.2, 1, 1, .02], [.1, .9, .9, -.02], [.3, .6, .6, .02], [.36, .42], [.42, .5], [h, .62]], 12, .3);
loft('vbean', [[-h, .86], [-.4, 1, 1, 0, .02], [-.1, .96, .98, 0, .02], [.15, .8, .7, 0, -.06], [.38, .5, .42, 0, -.16], [h, .2, .16, 0, -.18]], 16, .2);
loft('vloon', [[-h, .1], [-.47, .16], [-.44, .05], [-.4, .16], [-.28, .58], [-.08, .9], [.12, 1], [.3, .9], [.43, .6], [.49, .24], [h, .02]], 18, .2);
loft('vhop', [[-h, .26], [-.36, .26], [-.34, .3], [.3, .96], [.32, 1], [h, 1], [h, .955], [.32, .94], [-.2, .4]], 28, .55);
{ const T = [], n = 14, m = 6, P = (i, k) => { const a = i / n * TAU, y = -h + k / m, r = .45 + .035 * Math.sin(a * 3 + k * 1.7) + .02 * Math.sin(a * 5 + k); return [Math.sin(a) * r, y, Math.cos(a) * r]; }; for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) T.push(...quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1))); for (let i = 0; i < n; i++) T.push([[0, h, 0], P(i, m), P(i + 1, m)], [[0, -h, 0], P(i + 1, 0), P(i, 0)]); make('cyllog', T, .5); }
{ const ring = (R, n) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * TAU) * R, Math.cos(i / n * TAU) * R, 0]); make('vtorus', tube([], ring(.455, 36), .045, 8, true, h), .3); const S = Array.from({ length: 6 }, (_, i) => { const a = (i - 2.5) / 20 * PI; return [Math.sin(a) * .38, Math.cos(a) * .38, 0]; }); make('vseg', tube([], S, .12, 10, false, h), .4); }
{ const p = []; for (let i = 0; i <= 46; i++) { const t = i / 46, a = t * TAU * 3.4, r = .42 - t * .07; p.push([Math.sin(a) * r, -.39 + t * .78, Math.cos(a) * r]); } make('vcoil', tube([], p, .06, 7, false, .105), .2); }
{ const p = [[-.4, -h, 0], [-.4, -.1, 0], ...arc(.4, PI, 0, 14, .4, 0, .1).map(([x, y]) => [x, y, 0]), [.4, -.1, 0], [.4, -h, 0]]; make('vu', tube([], p, .1, 14, false, h), .3); }
{ const T = [], p = arc(.42, PI * 1.02, TAU - PI * .02, 14, .8, 0, .4).map(([x, y]) => [x, y, 0]); tube(T, p, .045, 8, false, .4); for (const s of S2) slab(T, s > 0 ? [[.3, .16], [.5, .3], [.44, h]] : [[-.44, h], [-.5, .3], [-.3, .16]], -h, h); make('vanch', T, .3); }

// ---- roofs and big bodies ----------------------------------------------------------------------------------
{ // a temple roof: hollow curve, corners that lift
  const T = [], N = 9, M = 8, y = (s, t) => -.42 + (1 - t) ** 1.9 * .92 + .3 * t ** 3 * Math.abs(s) ** 4, P = (k, i, j, o) => { const s = -1 + 2 * i / N, t = j / M, r = .04 + .46 * t, a = k * PI / 2, x = s * r, z = r, Y = y(s, t) - o; return [x * Math.cos(a) + z * Math.sin(a), Y, -x * Math.sin(a) + z * Math.cos(a)]; };
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { for (let j = 0; j < M; j++) { T.push(...quad(P(k, i, j + 1, 0), P(k, i + 1, j + 1, 0), P(k, i + 1, j, 0), P(k, i, j, 0)), ...quad(P(k, i + 1, j + 1, .08), P(k, i, j + 1, .08), P(k, i, j, .08), P(k, i + 1, j, .08))); } T.push(...quad(P(k, i, M, .08), P(k, i + 1, M, .08), P(k, i + 1, M, 0), P(k, i, M, 0))); } make('vpag', T, .5); }
loft('vtow', [[-h, 1, 1, 0, 0, 1.18], [h, 1, 1, 0, 0, 1.18]], 40, .75);                                  // a tower with rounded corners and flat enough sides
loft('vtowc', [[-h, .93, .93, 0, 0, 1.18], [-.2, .94, .94, 0, 0, 1.18], [.05, .985, .985, 0, 0, 1.18], [.1, 1, 1, 0, 0, 1.18], [.36, 1, 1, 0, 0, 1.18], [h, .96, .96, 0, 0, 1.18]], 40, .6);
{ // a book standing up: round spine to the front
  const T = [], p = [[-h, -h], [h, -h], ...arc(h, 0, PI, 14, .2, 0, .3)]; slab(T, p); make('vtome', turn(T, 'y').map((t) => t.map(([x, y, z]) => [x, y, -z])).map(([a, b, c]) => [a, c, b]), .6); }
{ // half of an open book seen from the end: pages rise from the gutter, then fall to the edge
  const top = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [t - h, -.34 + .84 * Math.sin(Math.min(1, t * 1.9 + .06) * PI / 2) * (1 - .55 * t ** 2.2)]; }), T = slab([], [[-h, -h], [h, -h], ...top.slice().reverse()]); make('vpage', T, .8); }
{ const T = [], cv = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [t - h, -.34 + .84 * Math.sin(Math.min(1, t * 1.9 + .06) * PI / 2) * (1 - .55 * t ** 2.2)]; }); for (let k = 0; k < 9; k++) { const z = -.4 + k * .1, e = k % 4 === 3 ? 8 : 12; for (let i = 2; i < e; i++) { const a = cv[i], b = cv[i + 1]; T.push(...quad([a[0], a[1] + .012, z + .018], [b[0], b[1] + .012, z + .018], [b[0], b[1] + .012, z - .018], [a[0], a[1] + .012, z - .018])); } } make('vlines', T); }

// ---- carpentry -------------------------------------------------------------------------------------------------
{ // a slatted crate: five boards a side, a frame, a brace
  const T = [], q = .455; const side = (k) => { const L = []; for (let i = 0; i < 5; i++) bx(L, -q, q, -.5 + i * .2 + .008, -.3 + i * .2 - .008, .4, q); for (const s of S2) { bx(L, s < 0 ? -h : .385, s < 0 ? -.385 : h, -h, h, q, h, .012); } for (const y of [-h, .385]) bx(L, -.385, .385, y, y + .115, q, h, .012); if (k % 2 === 0) slab(L, [[-.385, -.385], [-.28, -.385], [.385, .28], [.385, .385], [.28, .385], [-.385, -.28]], q, .485); return L.map((t) => t.map(([x, y, z]) => { const a = k * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [x * c + z * s, y, -x * s + z * c]; })); };
  for (let k = 0; k < 4; k++) T.push(...side(k)); for (let i = 0; i < 5; i++) { bx(T, -.46, .46, .42, .47, -.46 + i * .184 + .006, -.276 + i * .184 - .006); } bx(T, -.44, .44, -.48, .42, -.4, .4); make('vcrate', T); }
{ const p = [[-h, -h], [h, -h], [h, .3], [0, h], [-h, .3]]; make('vpick', slab([], p)); make('vpenn', slab([], [[0, -h], [h, h], [-h, h]])); }
{ const T = []; tube(T, [[-.5, -.46, 0], [-.34, -.28, 0], [-.3, -.02, 0], [-.4, .02, 0], [-.1, .0, 0], [.3, .0, 0], [.34, -.1, 0], [.4, -.3, 0], [h, -.46, 0]].map(([x, y]) => [x, y, 0]), .035, 6, false, h); tube(T, [[-.38, 0, 0], [-.42, .2, 0], [-.48, .48, 0]], .035, 6, false, h); tube(T, [[.34, -.02, 0], [.4, .16, 0], [.3, .24, 0], [-.4, .2, 0]], .03, 6, false, h); make('vbenl', turn(T, 'x').map((t) => t.map(([x, y, z]) => [x, y, -z])).map(([a, b, c]) => [a, c, b]), .3); }
{ const T = []; for (let i = 0; i < 6; i++) bx(T, -h, h, -h + i / 6 + .012, -h + (i + 1) / 6 - .012, -.2, .2, .0); for (const x of [-.38, .38]) bx(T, x - .05, x + .05, -h, h, -h, -.2); make('vslat', T); }
{ const T = []; for (let k = 0; k < 2; k++) for (let i = -5; i <= 5; i++) { const a = [], n = 6; for (let j = 0; j <= n; j++) { const y = -h + j / n, x = i / 5.5 + (k ? 1 : -1) * y * .82; if (Math.abs(x) <= .503) a.push([x, y, k * .3 - .15]); } if (a.length > 1) tube(T, a, .004, 3, false, .12); } for (const y of [-.495, .495]) tube(T, [[-h, y, 0], [h, y, 0]], .008, 4, false, .3); for (const x of [-.495, .495]) tube(T, [[x, -h, 0], [x, h, 0]], .006, 4, false, .3); make('vnet', T); }
{ const T = [], n = 22, p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + .28) / n * TAU; p.push([Math.cos(a) * h, Math.sin(a) * h], [Math.cos(b) * .425, Math.sin(b) * .425]); } make('vsaw', slab(T, p)); }
{ const T = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { if (r === 0 && i > 2 && i < 9) continue; const x = -h + (i + .5) / 13, z = .5 - (r + .5) / 4; T.push(...stack4([], [[-h, .035, .11], [h, .027, .085]]).map((t) => t.map(([a, b, c]) => [a + x, b, c + z]))); } T.push(...stack4([], [[-h, .22, .11], [h, .21, .085]]).map((t) => t.map(([a, b, c]) => [a - .04, b, c + .375]))); make('vkeys', T); }
{ const T = [], q = (r) => [...arc(r, 0, PI / 2, 5, r, h - r, h - r), ...arc(r, PI / 2, PI, 5, r, r - h, h - r), ...arc(r, PI, PI * 1.5, 5, r, r - h, r - h), ...arc(r, PI * 1.5, TAU, 5, r, h - r, r - h)], O = q(.1), I = q(.13).map(([x, y]) => [x * .86, y * .84]); for (let i = 0; i < O.length; i++) { const j = (i + 1) % O.length, a = O[i], b = O[j], c = I[j], d = I[i]; T.push(...quad([...a, .5], [...b, .5], [c[0] * 1.06, c[1] * 1.06, .5], [d[0] * 1.06, d[1] * 1.06, .5]), ...quad([d[0] * 1.06, d[1] * 1.06, .5], [c[0] * 1.06, c[1] * 1.06, .5], [...c, -.4], [...d, -.4]), ...quad([...a, -h], [...b, -h], [...b, h], [...a, h])); } make('vbez', T, .7); }
{ const rr = (w, t, b, r = .12) => { const p = []; p.push([0, b], [w - r, b]); for (let i = 0; i <= 3; i++) { const a = -PI / 2 + i / 3 * PI / 2; p.push([w - r + Math.cos(a) * r, b + r + Math.sin(a) * r]); } for (let i = 0; i <= 3; i++) { const a = i / 3 * PI / 2; p.push([w - r + Math.cos(a) * r, t - r + Math.sin(a) * r]); } p.push([0, t]); return p; }; hull('vcrt', [[-h, rr(.22, .16, -.22, .08)], [-.42, rr(.27, .2, -.26, .08)], [-.05, rr(.36, .32, -.38)], [.06, rr(.47, .47, -.47)], [.14, rr(h, h, -h)], [.47, rr(h, h, -h)], [h, rr(.47, .47, -.47)]], .5); }

{ const p = [[-h, -h], [h, -h], ...arc(h, 0, PI, 14, .42, 0, .08)]; make('vmail', turn(slab([], p), 'x'), .7); }
{ // a clinker rowing boat, bow to +z, and the rail that runs round it
  const st = [[-h, .3, .02], [-.4, .36, -.02], [-.2, .46, -.06], [0, h, -.07], [.2, .45, -.04], [.36, .28, .06], [.46, .1, .18], [h, .015, .26]], sec = ([z, w, s]) => [z, [[0, -h + Math.max(0, z - .3) * 1.6], [w * .45, -.46 + Math.max(0, z - .3) * 1.5], [w * .74, -.3 + Math.max(0, z - .3)], [w * .8, -.27 + Math.max(0, z - .3)], [w * .9, -.06], [w * .95, -.04], [w, s + .16], [w * .9, s + .16], [w * .84, s - .12], [0, s - .14]]]; hull('vboat', st.map(sec), .5);
  const L = st.map(([z, w, s]) => [w, s + .19, z]), T = []; tube(T, [...L, ...L.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])], .03, 6, false, .03); make('vgunw', T, .3); }

// ---- the bowling pin and the football ------------------------------------------------------------------------
{ const pr = [[-h, .42], [-.49, .47], [-.4, .62], [-.27, .86], [-.14, 1], [-.02, .97], [.1, .76], [.2, .5], [.27, .4], [.33, .43], [.4, .52], [.45, .48], [.49, .27], [h, .04]], at = (y) => { let i = 0; while (pr[i + 1][0] < y) i++; const [a, b] = [pr[i], pr[i + 1]], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }; loft('vpin', pr, 18, .2); loft('vpinr', [[.185, at(.185) + .015], [.2, at(.2) + .03], [.225, at(.225) + .03], [.235, at(.235) + .015]], 18, .2); }
{ // black patches and seams, a hair above a sphere
  const g = (1 + Math.sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]], un = (v, r = 1) => { const l = Math.hypot(...v); return v.map((q) => q / l * r); }, mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], T = [];
  const face = (a, b, c) => { const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]; T.push(dot(n, a) > 0 ? [a, b, c] : [a, c, b]); }, R = .498;
  for (const v of V) { const nb = V.filter((w) => w !== v && Math.hypot(w[0] - v[0], w[1] - v[1], w[2] - v[2]) < 2.01), z = un(v), x = un(mix(nb[0], v, dot(nb[0], z) / Math.hypot(...v))), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; nb.sort((a, b) => Math.atan2(dot(a, y), dot(a, x)) - Math.atan2(dot(b, y), dot(b, x))); const p = nb.map((w) => mix(v, w, .333)); for (let i = 0; i < 5; i++) { const a = p[i], b = p[(i + 1) % 5], m = un(mix(a, b, .5), R), c = un(mix(v, mix(a, b, .5), .55), R); face(un(v, R), un(mix(v, a, .5), R), c); face(un(v, R), c, un(mix(v, b, .5), R)); face(un(mix(v, a, .5), R), un(a, R), m); face(un(mix(v, a, .5), R), m, c); face(c, m, un(b, R)); face(c, un(b, R), un(mix(v, b, .5), R)); } }
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]) < 2.01) { const N = 4, d = un([V[i][1] * V[j][2] - V[i][2] * V[j][1], V[i][2] * V[j][0] - V[i][0] * V[j][2], V[i][0] * V[j][1] - V[i][1] * V[j][0]], .02); for (let k = 0; k < N; k++) { const a = mix(V[i], V[j], .333 + k / N * .334), b = mix(V[i], V[j], .333 + (k + 1) / N * .334), P = (p, s) => un(p.map((q, e) => q + d[e] * s), R); face(P(a, -1), P(b, -1), P(b, 1)); face(P(a, -1), P(b, 1), P(a, 1)); } }
  make('vpent', T, .5); }

// ---- the flock ---------------------------------------------------------------------------------------------------
{ // wool: a ball with a hundred soft lumps
  const T = [], N = 18, M = 30, sd = Array.from({ length: 90 }, (_, i) => { const y = 1 - (i + .5) / 90 * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q]; }), P = (j, i) => { const a = j / N * PI, b = (i % M) / M * TAU, d = [Math.sin(a) * Math.sin(b), -Math.cos(a), Math.sin(a) * Math.cos(b)]; let k = 0; for (const s of sd) k = Math.max(k, d[0] * s[0] + d[1] * s[1] + d[2] * s[2]); const r = .41 + .09 * Math.min(1, Math.max(0, (k - .965) / .032)) ** .6; return d.map((q) => q * r); };
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) T.push(...quad(P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i))); make('vwool', T, .1); }
hull('vface', [[-h, [[0, -.24], [.22, -.2], [.34, 0], [.34, .26], [.2, .42], [0, .46]]], [-.25, [[0, -.36], [.3, -.32], [.46, -.05], [.46, .25], [.28, .44], [0, h]]], [.05, [[0, -.42], [.26, -.38], [.4, -.12], [.38, .1], [.24, .28], [0, .34]]], [.34, [[0, -.46], [.22, -.43], [.31, -.24], [.29, -.04], [.18, .1], [0, .14]]], [h, [[0, -.38], [.12, -.36], [.2, -.24], [.18, -.1], [.1, -.02], [0, 0]]]], .1);
loft('vear', [[-h, .3, .4], [-.2, .9, .5], [.1, 1, .45], [.38, .6, .3], [h, .08, .1]], 10, .2);
loft('vhoof', [[-h, .95, 1, 0, .08], [-.4, .8, .8, 0, .05], [-.38, .62, .62], [-.1, .56, .56], [.05, .66, .66], [.3, .85, .85], [h, 1, 1]], 10, .3);
{ // a blanket over the back: half a tube, a little wider at the hem
  const T = [], n = 14, O = arc(h, 0, PI, n, .96, 0, -h + .04).concat([[-.5, -h]]), I = arc(.46, PI, 0, n, .9, 0, -h + .04); slab(T, [[.5, -h], ...O, [-.46, -h], ...I, [.46, -h]]); make('vrug', T, .6); }

{ const p = [[.05, h], [-.32, -.04], [-.02, 0], [-.18, -h], [.32, .1], [.04, .06], [.3, h]]; make('vbolt', slab([], p)); }
// ---- the arcade -----------------------------------------------------------------------------------------------------
{ // the side of a cabinet, seen from the side: foot, belly, control shelf, screen, hood. front is +z
  const p = [[-h, -h], [.4, -h], [.4, -.42], [.36, -.4], [.36, -.17], [.5, -.13], [.5, -.09], [.12, -.05], [.02, .22], [.3, .27], [.4, .34], [.4, .47], [.34, h], [-.42, h], [-h, .44]]; make('vcab', turn(slab([], p), 'x').map((t) => t.map(([x, y, z]) => [x, y, -z])).map(([a, b, c]) => [a, c, b]), .7); }
{ // a stepped fin with a round shoulder, art deco style. drawn front on
  const s = [[.5, -h], [.5, .1], [.42, .16], [.42, .27], [.3, .33], [.3, .41], [.17, .45], ...arc(.13, 0, PI / 2, 5, .05, 0, .45).slice(1)]; make('vfin', slab([], [...s, ...s.slice(0, -1).reverse().map(([x, y]) => [-x, y])]), .7); }
loft('vpyl', [[-h, .92, .92, 0, 0, 1], [h, .92, .92, 0, 0, 1]], 36, .75);
{ // a long canopy with half round ends, laid flat
  const T = [], p = [...arc(.06, -PI / 2, PI / 2, 8, h, .44, 0), ...arc(.06, PI / 2, PI * 1.5, 8, h, -.44, 0)]; make('vlozen', turn(slab(T, p), 'y'), .7); }
