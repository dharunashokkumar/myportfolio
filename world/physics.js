/* physics.js: upright bodies against boxes, cylinders, ramps and the stepped ground.
   enough for walking, jumping, driving and shoving things. not a rigid body engine. */
const C = 8, key = (i, j) => (i + 512) * 1024 + (j + 512);
export const STEP = .6;

export function createPhysics(height) {
  const grid = new Map(); let stamp = 0;
  function link(c) {
    const e = c.kind === 'cyl' ? c.r : Math.hypot(c.hw, c.hd); c.cells = [];
    for (let i = Math.floor((c.x - e) / C); i <= Math.floor((c.x + e) / C); i++) for (let j = Math.floor((c.z - e) / C); j <= Math.floor((c.z + e) / C); j++) { const k = key(i, j); let l = grid.get(k); if (!l) grid.set(k, l = new Set()); l.add(c); c.cells.push(k); }
  }
  const unlink = (c) => { for (const k of c.cells) grid.get(k).delete(c); c.cells = []; };
  /* add({kind:'box'|'cyl'|'ramp', x, z, hw, hd, yaw, r, y0, y1, tag, onTouch}) */
  function add(o) {
    const c = { kind: 'box', yaw: 0, y0: -5, y1: 100, on: true, ...o }; c.cos = Math.cos(c.yaw); c.sin = Math.sin(c.yaw);
    c.remove = () => unlink(c); c.move = (x, z, yaw = c.yaw, y0 = c.y0, y1 = c.y1) => { unlink(c); c.x = x; c.z = z; c.yaw = yaw; c.cos = Math.cos(yaw); c.sin = Math.sin(yaw); c.y0 = y0; c.y1 = y1; link(c); };
    link(c); return c;
  }
  function near(x, z, r, fn) {
    const s = ++stamp;
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const l = grid.get(key(i, j)); if (l) for (const c of l) if (c.on && c.st !== s) { c.st = s; fn(c); } }
  }
  /* top of a collider under a point; ramps slope from y0 at local +z to y1 at -z */
  function topAt(c, x, z) { if (c.kind !== 'ramp') return c.y1; const lz = (x - c.x) * c.sin + (z - c.z) * c.cos; const t = Math.min(1, Math.max(0, .5 - lz / (2 * c.hd))); return c.y0 + (c.y1 - c.y0) * t; }
  function over(c, x, z, pad) { const dx = x - c.x, dz = z - c.z; if (c.kind === 'cyl') return dx * dx + dz * dz < (c.r + pad) ** 2; return Math.abs(dx * c.cos - dz * c.sin) < c.hw + pad && Math.abs(dx * c.sin + dz * c.cos) < c.hd + pad; }
  /* highest surface at or below yMax */
  function groundAt(x, z, yMax = 1e3, pad = .15) { let g = height(x, z); near(x, z, pad + .1, (c) => { if (!c.sensor && over(c, x, z, pad)) { const t = topAt(c, x, z); if (t <= yMax && t > g) g = t; } }); return g; }
  /* push a circle out of everything solid at its height. returns the colliders hit */
  function pushOut(b, step = STEP) {
    const hits = [];
    near(b.x, b.z, b.r + .1, (c) => {
      if (c === b.self || b.y + b.h <= c.y0 || b.y + step >= c.y1) return;
      if (c.kind === 'ramp' && over(c, b.x, b.z, Math.max(.3, b.r)) && topAt(c, b.x, b.z) <= b.y + step) return;
      const dx = b.x - c.x, dz = b.z - c.z; let nx, nz, d;
      if (c.kind === 'cyl') { d = Math.hypot(dx, dz) || 1e-4; if (d >= c.r + b.r) return; nx = dx / d; nz = dz / d; d = c.r + b.r - d; }
      else {
        const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos, qx = Math.max(-c.hw, Math.min(c.hw, lx)), qz = Math.max(-c.hd, Math.min(c.hd, lz)); let ex = lx - qx, ez = lz - qz, q = Math.hypot(ex, ez);
        if (q >= b.r) return;
        if (q < 1e-5) { const ax = c.hw - Math.abs(lx), az = c.hd - Math.abs(lz); if (ax < az) { ex = Math.sign(lx) || 1; ez = 0; d = ax + b.r; } else { ez = Math.sign(lz) || 1; ex = 0; d = az + b.r; } } else { ex /= q; ez /= q; d = b.r - q; }
        nx = ex * c.cos + ez * c.sin; nz = -ex * c.sin + ez * c.cos;
      }
      if (c.sensor) { c.onTouch && c.onTouch(b, c); return; }
      b.x += nx * d; b.z += nz * d; hits.push({ c, nx, nz, d }); if (c.onTouch) c.onTouch(b, c);
    });
    return hits;
  }
  /* move a body {x,y,z,vx,vy,vz,r,h,grounded}. returns hits so callers can bounce */
  function move(b, dt, o = {}) {
    const step = o.step ?? STEP, dist = Math.hypot(b.vx, b.vz) * dt, n = Math.max(1, Math.ceil(dist / .3)), h = dt / n, all = [];
    for (let i = 0; i < n; i++) {
      const ox = b.x, oz = b.z, rr = b.r * .7; let nx = ox + b.vx * h, nz = oz + b.vz * h;
      if (height(nx + Math.sign(b.vx) * rr, oz) > b.y + step) { nx = ox; all.push({ c: null, nx: -Math.sign(b.vx), nz: 0 }); }
      if (height(nx, nz + Math.sign(b.vz) * rr) > b.y + step) { nz = oz; all.push({ c: null, nx: 0, nz: -Math.sign(b.vz) }); }
      b.x = nx; b.z = nz; for (const q of pushOut(b, step)) all.push(q);
    }
    const was = b.grounded; b.y += b.vy * dt;
    if (b.vy > 0) near(b.x, b.z, b.r, (c) => { if (b.y + b.h > c.y0 && b.y < c.y0 && over(c, b.x, b.z, 0) && !c.sensor) { b.y = c.y0 - b.h; b.vy = 0; } });
    const g = groundAt(b.x, b.z, b.y - Math.min(0, b.vy * dt) + step, b.r * .45); b.ground = g;
    if (b.vy <= 0 && (b.y <= g || (was && b.y - g < step))) { b.y = g; b.vy = 0; b.grounded = true; } else b.grounded = false;
    return all;
  }
  /* first solid thing along a ray, in metres (used by the camera) */
  function ray(ox, oy, oz, dx, dy, dz, max, st = .25) { for (let t = st; t < max; t += st) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; if (y < height(x, z)) return t; let hit = false; near(x, z, .15, (c) => { if (!hit && !c.sensor && !c.ghost && y > c.y0 && y < topAt(c, x, z) && over(c, x, z, .12)) hit = true; }); if (hit) return t; } return max; }
  /* called by scene.addStatic for parts marked solid */
  function fromMatrix(shape, m, p) {
    const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
    const hy = (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) / 2, x = m[12], y = m[13], z = m[14], yaw = Math.atan2(m[8], m[10]), extra = typeof p.solid === 'object' ? p.solid : {};
    if (shape === 'cyl' || shape === 'cone' || shape === 'sphere') add({ kind: 'cyl', x, z, r: Math.max(sx, sz) / 2, y0: y - hy, y1: y + hy, ...extra });
    else add({ kind: shape === 'wedge' ? 'ramp' : 'box', x, z, hw: sx / 2, hd: sz / 2, yaw, y0: y - hy, y1: y + hy, ...extra });
  }
  return { add, near, groundAt, pushOut, move, ray, fromMatrix, topAt, over, height };
}
