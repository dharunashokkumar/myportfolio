/* nav.js: how to get there. a route along the roads and paths to whatever you are after, drawn on the radar, as
   arrows on the ground in front of you, and as a ring of light where it ends.
   G.nav.go('library') or go({ x, z, name }) sets a place to go. the current task is the target when nothing is set. */
import { damp } from './engine.js';
import { height, roadDist } from './terrain.js';
import { paved } from './land.js';

const O = 128, N = O * 2 + 1, BLOCK = 255, AMBER = '#ff9a2e';      // one cell a metre, from -128 to 128

export default function install(G) {
  const { phys } = G, P = G.player;
  // ---- what it costs to walk over each metre --------------------------------------------------------------------
  let cost = null, lev = null; const at = (x, z) => { const i = Math.round(x) + O, j = Math.round(z) + O; return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i; };
  function survey() {
    cost = new Uint8Array(N * N).fill(BLOCK); lev = new Float32Array(N * N);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const x = i - O, z = j - O, k = j * N + i, h = height(x, z); let g = h, block = false, tight = false; if (h < -6) continue;
      phys.near(x, z, 1, (c) => { if (!c.sensor && c.y1 > g && c.y1 < h + 2.6 && c.y1 < Math.max(h, 0) + 1.3 && !c.vehicle && phys.over(c, x, z, .1)) { const t = phys.topAt(c, x, z); if (t > g && t < h + (h < .5 ? 4 : .75)) g = t; } });      // floors, kerbs, the jetty
      phys.near(x, z, 1, (c) => { if (block || c.sensor || c.vehicle || c.tag === 'door' || c.y0 > g + 1.8 || phys.topAt(c, x, z) < g + .65) return; if (phys.over(c, x, z, .36)) block = true; else if (phys.over(c, x, z, .8)) tight = true; });
      lev[k] = g; if (block || g < .25) continue; const road = roadDist(x, z) < .1; cost[k] = (road ? 10 : g > h + .05 || paved(x, z) || Math.hypot(x, z) < 13 ? 11 : h < 1.7 ? 24 : 20) + (tight ? 9 : 0);
    }
  }
  /* the nearest cell you can stand on */
  function open(x, z) { const c = at(x, z); if (c >= 0 && cost[c] < BLOCK) return c; for (let r = 1; r < 14; r++) { let b = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const e = at(x + i, z + j), d = i * i + j * j; if (e >= 0 && cost[e] < BLOCK && d < bd) { bd = d; b = e; } } if (b >= 0) return b; } return -1; }

  // ---- a*, with a heap ----------------------------------------------------------------------------------------------
  const D = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]; let gs = null, from = null, stamp = null, tick = 0;
  function route(ax, az, bx, bz) {
    if (!cost) survey(); if (!gs) { gs = new Float32Array(N * N); from = new Int32Array(N * N); stamp = new Int32Array(N * N); }
    const s = open(ax, az), e = open(bx, bz); if (s < 0 || e < 0) return null; if (s === e) return [[bx, bz]]; tick += 2;
    const ex = e % N, ez = (e / N) | 0, H = (c) => { const dx = Math.abs(c % N - ex), dz = Math.abs(((c / N) | 0) - ez); return (Math.max(dx, dz) + .414 * Math.min(dx, dz)) * 10; };
    const hk = [], hv = []; const push = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    const pop = () => { const v = hv[0], k = hk.pop(), w = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; } return v; };
    gs[s] = 0; from[s] = -1; stamp[s] = tick; push(H(s), s); let ok = false;
    while (hk.length) {
      const c = pop(); if (stamp[c] === tick + 1) continue; stamp[c] = tick + 1; if (c === e) { ok = true; break; }
      for (let q = 0; q < 8; q++) { const n = c + D[q], w = cost[n]; if (w === BLOCK || stamp[n] === tick + 1 || Math.abs(lev[n] - lev[c]) > .8) continue; if (q > 3) { const a = c + (q === 4 || q === 6 ? 1 : -1), b = c + (q < 6 ? N : -N); if (cost[a] === BLOCK || cost[b] === BLOCK) continue; }
        const g = gs[c] + (w + cost[c]) * .5 * (q > 3 ? 1.414 : 1); if (stamp[n] !== tick || g < gs[n]) { gs[n] = g; from[n] = c; stamp[n] = tick; push(g + H(n), n); } }
    }
    if (!ok) return null; const cells = []; for (let c = e; c >= 0; c = from[c]) cells.push(c); cells.reverse();
    // pull the string tight, but only over ground that is as good as the ground it was on
    const xy = (c) => [c % N - O, ((c / N) | 0) - O], clear = (a, b) => { const [x0, z0] = xy(cells[a]), [x1, z1] = xy(cells[b]), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 1.6); let was = lev[cells[a]], sum = 0; for (let i = 1; i <= n; i++) { const k = at(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (cost[k] === BLOCK || Math.abs(lev[k] - was) > .7) return false; was = lev[k]; sum += cost[k]; } let old = 0; for (let i = a + 1; i <= b; i++) old += cost[cells[i]]; return sum / n <= old / (b - a) + .6; };
    const out = [xy(cells[0])]; let i = 0; while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 34); while (j > i + 1 && !clear(i, j)) j = j - i > 8 ? j - 3 : j - 1; j = Math.max(j, i + 1); out.push(xy(cells[j])); i = j; } out[out.length - 1] = [bx, bz]; return out;
  }

  // ---- where to ------------------------------------------------------------------------------------------------------
  let way = null, path = null, pts = [], left = 0, wait = 0, tried = '';
  const find = (id) => (G.landmarks || []).find((l) => l.id === id) || (G.games.list || []).find((g) => g.id === id) || G.terrain.PLACES[id];
  function go(o, quiet) { const t = typeof o === 'string' ? find(o) : o; if (!t || !Number.isFinite(t.x)) return false; way = { x: t.x, z: t.z, name: t.name || t.title || 'the spot you picked', id: t.id || (typeof o === 'string' ? o : null), yaw: t.yaw, door: !!t.door }; path = null; wait = 0; if (!quiet) { G.audio.play('tick', { v: .5, p: 1.3 }); } G.emit('way', way); return true; }
  function clear() { if (!way) return; way = null; path = null; wait = 0; G.emit('way', null); }
  const target = () => way || (G.quest && Number.isFinite(G.quest.x) && !G.quest.done ? G.quest : null);
  /* the route again as evenly spaced points, about a metre apart, starting from the player */
  function sample(line) { const out = []; let L = 0; for (let i = 0; i + 1 < line.length; i++) { const [x0, z0] = line[i], [x1, z1] = line[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l)); for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); L += l; } out.push(line[line.length - 1]); return out; }

  // ---- what you see of it -----------------------------------------------------------------------------------------------
  const AR = 9, arrows = G.scene.add(new G.Group()); arrows.visible = false; const chev = Array.from({ length: AR }, () => { const g = arrows.group(); for (const s of [-1, 1]) { g.box(.36, .02, 1.12, '#2a1a08', s * .33, 0, -.03, { ry: -s * .72, mat: 'flat' }); g.box(.25, .035, .98, AMBER, s * .33, .012, -.03, { ry: -s * .72, mat: 'flat', e: 1 }); } return g; });
  const goal = G.scene.add(new G.Group()); goal.visible = false; goal.cull = 4; const RN = 14, veil = (c, w, h) => { const q = c.createLinearGradient(0, h, 0, 0); q.addColorStop(0, 'rgba(255,179,71,.85)'); q.addColorStop(.12, 'rgba(255,179,71,.42)'); q.addColorStop(1, 'rgba(255,179,71,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); };
  for (let i = 0; i < RN; i++) { const a = i / RN * Math.PI * 2, w = 2 * Math.tan(Math.PI / RN) + .01; for (const s of [0, Math.PI]) goal.paint(16, 128, veil, { w, h: 1.5, x: Math.sin(a), y: .75, z: Math.cos(a), ry: a + s, key: 'nav|veil', e: 1 }); }
  let gx = 0, gy = 0, gz = 0;

  G.on('update', (dt) => {
    const t = G.playing && !G.games.active ? target() : null, V = P.vehicle; if (!t) { path = null; pts = []; left = 0; arrows.visible = goal.visible = false; return; }
    const d = Math.hypot(t.x - P.x, t.z - P.z); wait -= dt;
    // take off what is behind, and look again after leaving the route
    if (path && pts.length) { let b = 0, bd = 1e9; const n = Math.min(pts.length, 26); for (let i = 0; i < n; i++) { const q = Math.hypot(pts[i][0] - P.x, pts[i][1] - P.z); if (q <= bd) { bd = q; b = i; } } if (b) pts.splice(0, b); if (bd > (V ? 9 : 4.5) && wait < 0) path = null; }
    const key = t.x.toFixed(1) + t.z.toFixed(1); if ((key !== tried || !path) && wait < 0 && (P.grounded || V)) { wait = 1.2; tried = key; path = route(P.x, P.z, t.x, t.z); pts = path ? sample(path) : []; }
    left = pts.length > 1 ? Math.max(d, pts.length) : d;
    // arrows run along the ground, brightest near you
    const near = d < 3.5 || G.inside; arrows.visible = !near && pts.length > 3 && !(V && V.spec && V.spec.boat); if (arrows.visible) { const gap = V ? 4.2 : 2.3, off = G.reduced ? 0 : G.time * (V ? 5 : 1.9) % gap, s0 = V ? 5 : 2.4;
      chev.forEach((g, i) => { const s = s0 + i * gap + off, k = s | 0, a = pts[k], b = pts[Math.min(k + 1, pts.length - 1)], c = pts[Math.min(k + 2, pts.length - 1)]; if (!a || k + 1 >= pts.length || s > pts.length - 2) { g.visible = false; return; } g.visible = true; const f = s - k, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = Math.max(phys.groundAt(x, z, P.y + 3, .02), .1), edge = Math.min(1, (s - s0) / 1.6, (s0 + AR * gap - s) / 6); g.x = x; g.y = y + .07; g.z = z; g.ry = Math.atan2(c[0] - a[0], c[1] - a[1]); const slope = phys.groundAt(x + Math.sin(g.ry) * .5, z + Math.cos(g.ry) * .5, P.y + 3, .02) - phys.groundAt(x - Math.sin(g.ry) * .5, z - Math.cos(g.ry) * .5, P.y + 3, .02); g.rx = Math.abs(slope) < .8 ? -Math.atan(slope) : 0; g.scale = Math.max(.01, (V ? 1.7 : .8) * (.3 + .7 * edge)); }); }
    goal.visible = d < 110 && !(G.inside && t.door); if (goal.visible) { if (gx !== t.x || gz !== t.z) { gx = t.x; gz = t.z; const r = G.town && G.town.at(gx, gz); gy = r ? r.floorY : Math.max(phys.groundAt(gx, gz, height(gx, gz) + 2.4, .02), 0); } goal.at(gx, gy + .02, gz, G.reduced ? 0 : G.time * .5); goal.sx = goal.sz = (V ? 2.2 : 1.05); goal.sy = (d < 4 ? .35 + d * .16 : 1) + (G.reduced ? 0 : Math.sin(G.time * 2.2) * .07); }
    if (way && (d < (V ? 6 : 2.2) || (G.inside && G.inside.id === way.id))) { const w = way; clear(); G.audio.play('perfect', { v: .4 }); if (!w.door) G.ui.toast(w.name + '. you are here'); }
  });

  G.nav = { go, clear, route, survey: () => { cost = null; }, find, get way() { return way; }, get target() { return target(); }, get points() { return pts; }, get left() { return left; } };
  G.on('ready', () => { cost = null; });
}
