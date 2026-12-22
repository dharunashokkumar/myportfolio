/* gw-pins.js: ten pins and one ball. each pin has a foot, a lean (a direction and an angle in one vector)
   and the speeds of both. a pin rocks back when it leans a little and falls over when it leans a lot.
   seen from above a leaning pin is a short stick, and sticks shove each other. */
const HALF_PI = Math.PI / 2;
export const PIN = { r: .17, h: .96, crit: .3, dx: .6, dz: .54 };

export function makePins() { return Array.from({ length: 10 }, () => ({ x: 0, z: 0, y: 0, hx: 0, hz: 0, vx: 0, vz: 0, vy: 0, lx: 0, lz: 0, wx: 0, wz: 0, yaw: 0, wy: 0, down: false, gone: false, on: true })); }

/* the triangle, head pin at (0,0), the rest behind it toward -z */
export function rack(pins) {
  let n = 0; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { const p = pins[n++]; Object.assign(p, { hx: (i - r / 2) * PIN.dx, hz: -r * PIN.dz, on: true, gone: false }); settle(p); }
}
export function settle(p) { p.x = p.hx; p.z = p.hz; p.y = p.vx = p.vz = p.vy = p.lx = p.lz = p.wx = p.wz = p.yaw = p.wy = 0; p.down = false; }

/* o: { half: lane half width, wall: side wall, back: z of the pit edge, stop: z of the back wall, hit(v, x, z) } */
export function stepPins(pins, ball, dt, o) {
  for (const p of pins) {
    if (!p.on) continue;
    const pit = p.z < o.back, gut = Math.abs(p.x) > o.half, floor = pit ? -.15 : gut ? -.14 : 0; let a = Math.hypot(p.lx, p.lz);
    // up and down
    if (p.y > floor + .001 || p.vy > 0) { p.vy -= 15 * dt; p.y += p.vy * dt; if (p.y <= floor) { p.y = floor; p.vy = p.vy < -2 ? -p.vy * .28 : 0; } }
    const air = p.y > floor + .02, sp = Math.hypot(p.vx, p.vz);
    if (!air && sp > 0) { const k = Math.max(0, 1 - (a > 1.2 ? 4 : 5.5) * dt / sp); p.vx *= k; p.vz *= k; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.yaw += p.wy * dt; p.wy *= Math.exp(-2 * dt);
    if (Math.abs(p.x) > o.wall) { p.x = Math.sign(p.x) * o.wall; p.vx *= -.45; } if (p.z < o.stop) { p.z = o.stop; p.vz *= -.3; }
    // the lean
    const ux = a > 1e-4 ? p.lx / a : 0, uz = a > 1e-4 ? p.lz / a : 0; let acc = 0;
    if (!air) acc = a > PIN.crit ? 13 * Math.sin(a) : -22 * a; if (gut && !pit) acc = Math.max(acc, 6);
    p.wx += ux * acc * dt; p.wz += uz * acc * dt; if (a < PIN.crit && !air) { const k = Math.exp(-2.6 * dt); p.wx *= k; p.wz *= k; }
    p.lx += p.wx * dt; p.lz += p.wz * dt; a = Math.hypot(p.lx, p.lz);
    if (a > HALF_PI) { const nx = p.lx / a, nz = p.lz / a, wr = p.wx * nx + p.wz * nz; p.lx = nx * HALF_PI; p.lz = nz * HALF_PI; p.wx -= nx * wr * 1.22; p.wz -= nz * wr * 1.22; const k = Math.exp(-4 * dt); p.wx *= k; p.wz *= k; if (!p.down && wr > 3 && o.hit) o.hit(wr * .06, p.x, p.z); }
    if (a > .75 || (pit && p.y < -.05)) p.down = true;
  }
  // pin against pin
  for (let i = 0; i < 10; i++) { const p = pins[i]; if (!p.on) continue; for (let j = i + 1; j < 10; j++) { const q = pins[j]; if (!q.on || Math.abs(p.x - q.x) > 2 || Math.abs(p.z - q.z) > 2 || Math.abs(p.y - q.y) > .8) continue; bump(p, q, o); } }
  // ball against pin
  if (ball && ball.y > -.3) for (const p of pins) {
    if (!p.on) continue; const s = stick(p), t = Math.max(0, Math.min(1, ((ball.x - p.x) * s[0] + (ball.z - p.z) * s[1]) / (s[2] || 1))), nx0 = p.x + s[0] * t - ball.x, nz0 = p.z + s[1] * t - ball.z, d = Math.hypot(nx0, nz0) || 1e-4, R = ball.r + PIN.r; if (d >= R || p.y > .85) continue;
    const nx = nx0 / d, nz = nz0 / d; p.x += nx * (R - d); p.z += nz * (R - d); const v = (ball.vx - p.vx) * nx + (ball.vz - p.vz) * nz; if (v <= 0) continue;
    const m = 5.5, J = 1.42 * v / (1 / m + 1); p.vx += nx * J; p.vz += nz * J; ball.vx -= nx * J / m; ball.vz -= nz * J / m;
    p.wx += nx * J * .95; p.wz += nz * J * .95; p.wy += (nx * ball.vz - nz * ball.vx) * .5; if (J > 4) p.vy = Math.max(p.vy, Math.min(3.4, J * .2)); if (o.hit) o.hit(Math.min(1, J * .09), p.x, p.z);
  }
}
/* a pin from above: foot to tip, and its length squared */
function stick(p) { const a = Math.hypot(p.lx, p.lz); if (a < .05) return [0, 0, 0]; const l = Math.sin(Math.min(a, HALF_PI)) * PIN.h / a, x = p.lx * l, z = p.lz * l; return [x, z, x * x + z * z]; }
function bump(p, q, o) {
  const a = stick(p), b = stick(q); // closest points of two short sticks, sampled at their ends and middles
  let best = 9, bs = 0, bt = 0; const test = (s, t) => { const d = Math.hypot(p.x + a[0] * s - q.x - b[0] * t, p.z + a[1] * s - q.z - b[1] * t); if (d < best) { best = d; bs = s; bt = t; } };
  const cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  for (const s of [0, .5, 1]) { test(s, b[2] ? cl(((p.x + a[0] * s - q.x) * b[0] + (p.z + a[1] * s - q.z) * b[1]) / b[2]) : 0); if (!a[2]) break; }
  for (const t of [0, .5, 1]) { test(a[2] ? cl(((q.x + b[0] * t - p.x) * a[0] + (q.z + b[1] * t - p.z) * a[1]) / a[2]) : 0, t); if (!b[2]) break; }
  const R = PIN.r * 2; if (best >= R) return; const dx = p.x + a[0] * bs - q.x - b[0] * bt, dz = p.z + a[1] * bs - q.z - b[1] * bt, d = best || 1e-4, nx = dx / d, nz = dz / d, push = (R - d) / 2;
  p.x += nx * push; p.z += nz * push; q.x -= nx * push; q.z -= nz * push;
  // speed of the touching points, tips move with the lean
  const v = (q.vx + q.wx * bt * .8 - p.vx - p.wx * bs * .8) * nx + (q.vz + q.wz * bt * .8 - p.vz - p.wz * bs * .8) * nz; if (v <= 0) return; const J = v * .72;
  p.vx += nx * J; p.vz += nz * J; q.vx -= nx * J; q.vz -= nz * J; const kp = p.down ? .3 : .6, kq = q.down ? .3 : .6; p.wx += nx * J * kp; p.wz += nz * J * kp; q.wx -= nx * J * kq; q.wz -= nz * J * kq; if (v > 1.2 && o.hit) o.hit(Math.min(.7, v * .1), p.x, p.z);
}

/* five frames of ordinary bowling. frames is a list of lists of rolls. gives running totals, null where a bonus is still owed */
export function score(frames, count = 5) {
  const flat = [], start = []; frames.forEach((f) => { start.push(flat.length); flat.push(...f); }); const out = []; let sum = 0;
  for (let i = 0; i < count; i++) {
    const f = frames[i]; let s = null; if (f && f.length) {
      const a = start[i]; if (i === count - 1) { const done = f.length === 3 || (f.length === 2 && f[0] + f[1] < 10); if (done) s = f.reduce((x, y) => x + y, 0); }
      else if (f[0] === 10) { if (flat.length > a + 2) s = 10 + flat[a + 1] + flat[a + 2]; } else if (f.length === 2) { if (f[0] + f[1] < 10) s = f[0] + f[1]; else if (flat.length > a + 2) s = 10 + flat[a + 2]; }
    }
    if (s === null || sum === null) sum = null; else sum += s; out.push(sum);
  }
  return out;
}
