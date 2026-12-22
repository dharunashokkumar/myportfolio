/* gw-ball.js: a small football pitch next to the alley. the ball is a box. walk or drive into it. */
import { clamp, damp } from './engine.js';
import { C, makeFx, bench, fence } from './gw-kit.js';
import { makePerson, animatePerson } from './people.js';

const X = 84.5, Z = 63.6, HW = 10.5, HD = 6.2, GW = 2.1, GH = 2.1, R = .44;
export default function football(G) {
  const g = new G.Group(), Y = 2, fx = makeFx(G);
  for (let i = 0; i < 10; i++) g.box(HW / 5, .06, HD * 2, i % 2 ? '#a9cf95' : '#b7dba4', X - HW + HW / 10 + i * HW / 5, Y + .01, Z, { ink: 0 });
  const line = (w, d, x, z) => g.box(w, .012, d, C.cream, x, Y + .05, z, { ink: 0 }); for (const s of [-1, 1]) { line(HW * 2, .1, X, Z + s * HD); line(.1, HD * 2, X + s * HW, Z); line(.1, 6, X + s * (HW - 2.6), Z); for (const t of [-1, 1]) line(2.6, .1, X + s * (HW - 1.3), Z + t * 3); } line(.1, HD * 2, X, Z); g.cyl(.16, .013, C.cream, X, Y + .051, Z, { ink: 0 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; g.box(.58, .012, .1, C.cream, X + Math.sin(a) * 1.8, Y + .05, Z + Math.cos(a) * 1.8, { ry: a, ink: 0 }); }
  for (const s of [-1, 1]) { // goals
    const o = g.group(X + s * (HW + .1), Y, Z, -s * Math.PI / 2), D = 1.1; for (const t of [-1, 1]) { o.box(.14, GH, .14, C.cream, t * GW, GH / 2, 0, { solid: { ghost: true } }); o.box(.09, 1.5, .09, C.grey, t * GW, .72, -D); o.box(.07, .07, D, C.grey, t * GW, .06, -D / 2); o.box(.07, .07, 1.28, C.grey, t * GW, 1.78, -D / 2, { rx: -.55 }); G.phys.add({ kind: 'box', x: X + s * (HW + .1 + D / 2), z: Z + t * GW, hw: D / 2, hd: .05, y0: Y, y1: Y + 1.6, ghost: true }); }
    o.box(GW * 2 + .14, .14, .14, C.cream, 0, GH, 0); o.box(GW * 2, .09, .09, C.grey, 0, 1.46, -D); G.phys.add({ kind: 'box', x: X + s * (HW + .1 + D), z: Z, hw: .06, hd: GW, y0: Y, y1: Y + 1.6, ghost: true });
    for (let i = 0; i <= 10; i++) o.box(.025, 1.46, .025, '#fffaf0', -GW + i * GW / 5, .73, -D, { ink: 0 }); for (let i = 1; i < 6; i++) o.box(GW * 2, .025, .025, '#fffaf0', 0, i * .25, -D, { ink: 0 }); for (const t of [-1, 1]) for (let i = 1; i < 5; i++) o.box(.025, .025, D, '#fffaf0', t * GW, i * .3, -D / 2, { ink: 0 });
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { g.box(.06, 1.3, .06, C.wood, X + s * HW, Y + .65, Z + t * HD); g.box(.4, .26, .03, s > 0 ? C.peach : C.blue, X + s * HW + .2, Y + 1.15, Z + t * HD, { sway: .03 }); }
  fence(g, X - HW, Z + HD + 1, X - 3, Z + HD + 1, Y, { h: .75 }); fence(g, X + 3, Z + HD + 1, X + HW, Z + HD + 1, Y, { h: .75 }); bench(g, X - 6.2, Y, Z + HD + 2.1, Math.PI, 2.6); bench(g, X + 6.2, Y, Z + HD + 2.1, Math.PI, 2.6);
  G.scene.addStatic(g);

  // the score, on a wooden board behind the far line
  const sc = [0, 0], bd = new G.Group(X, Y, Z - HD - 1.5); bd.cull = 4; bd.box(3.6, 1.3, .12, C.cream, 0, 1.75, 0); bd.box(3.8, .12, .2, C.wood, 0, 2.45, 0); for (const s of [-1, 1]) bd.box(.14, 2.4, .14, C.wood2, s * 1.5, 1.2, -.1); const face = bd.paint(320, 110, (c, w, h) => { c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 56px Merriweather'; c.fillText(sc[0] + ' : ' + sc[1], w / 2, 62); c.font = '700 19px Merriweather'; c.fillText('you', 62, 62); c.fillText('firewall', w - 58, 62); }, { w: 3.5, h: 1.2, y: 1.75, z: .07 }); G.scene.add(bd);

  // a keeper who takes it seriously
  const K = makePerson({ head: 'plain', shirt: C.yellow, legs: C.slate, hair: '#6b4a35' }); K.cull = 3; K.at(X + HW - .7, Y, Z, -Math.PI / 2); G.scene.add(K); const kc = G.phys.add({ kind: 'cyl', x: K.x, z: K.z, r: .42, y0: Y, y1: Y + 1.9, ghost: true }); let kv = 0;

  const ball = new G.Group(X, Y + R, Z), in1 = ball.group(); ball.cull = 2; in1.box(R * 2, R * 2, R * 2, C.cream, 0, 0, 0); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) in1.box(x ? .02 : R * .9, y ? .02 : R * .9, z ? .02 : R * .9, C.slate, x * R, y * R, z * R, { ink: 0 }); G.scene.add(ball);
  const b = { x: X, y: Y, z: Z, vx: 0, vy: 0, vz: 0, r: R, h: R * 2, grounded: true }; let cd = 0, wait = 0, lost = 0, near = false;
  G.gwBall = b;        // for tests
  const centre = () => { b.x = X; b.z = Z; b.y = Y + 5; b.vx = b.vy = b.vz = 0; lost = 0; in1.rx = in1.rz = 0; };
  function kick(px, pz, r, vx, vz, power) {
    const dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1e-3; if (d > r + R + .06) return false; const nx = dx / d, nz = dz / d; b.x += nx * (r + R + .06 - d); b.z += nz * (r + R + .06 - d); const into = vx * nx + vz * nz; if (into < .3 || cd > 0) return into > 0; const sp = Math.hypot(vx, vz) || 1, v = 1.5 + into * power;
    b.vx = (nx * .3 + vx / sp * .7) * v; b.vz = (nz * .3 + vz / sp * .7) * v; b.vy = Math.min(8, 1 + v * .28); cd = .18; G.audio.play('bounce', { v: clamp(v / 14, .3, 1), p: .9 }); if (v > 9) { G.shake(.12); fx.burst(b.x, b.y + .2, b.z, { n: 6, v: 2, up: 2, size: .08, colors: ['#a9cf95', C.cream] }); } return true;
  }
  G.on('update', (dt) => {
    const P = G.player; near = Math.abs(P.x - X) < 55 && Math.abs(P.z - Z) < 55; if (!near) return; cd -= dt;
    if (wait > 0) { wait -= dt; if (wait <= 0) centre(); }
    const v = P.vehicle; if (P.y < b.y + 1 && P.y + 1.9 > b.y) { if (v) { const vv = v.speed || 0, y = v.yaw ?? P.yaw, vx = v.vx ?? Math.sin(y) * vv, vz = v.vz ?? Math.cos(y) * vv; kick(P.x + Math.sin(y) * .9, P.z + Math.cos(y) * .9, 1.15, vx, vz, 1.15) || kick(P.x - Math.sin(y) * .9, P.z - Math.cos(y) * .9, 1.15, vx, vz, 1.15); } else kick(P.x, P.z, P.r, P.vx, P.vz, 1.1); }
    const vy = b.vy, wasG = b.grounded; b.vy -= 17 * dt; const hits = G.phys.move(b, dt, { step: .25 }); if (b.grounded && !wasG && vy < -2) { b.vy = -vy * .55; b.grounded = false; b.y += .01; G.audio.play('bounce', { v: clamp(-vy / 12, .1, .7) }); }
    for (const h of hits) { const n = b.vx * h.nx + b.vz * h.nz; if (n < 0) { b.vx -= 1.6 * n * h.nx; b.vz -= 1.6 * n * h.nz; if (h.c === kc && n < -3) { G.audio.play('hit', { v: .6 }); K.squash = .5; } } }
    const f = Math.exp(-(b.grounded ? 1.15 : .15) * dt); b.vx *= f; b.vz *= f; const sp = Math.hypot(b.vx, b.vz); if (b.grounded && sp < .35) { b.vx = b.vz = 0; }
    // roll like a box: turn with the travel, come to rest flat
    in1.ry = 0; if (sp > .4) { ball.ry = Math.atan2(b.vx, b.vz); in1.rx = (in1.rx + sp * dt / R * .8) % (Math.PI * 2); } else { const q = Math.PI / 2; in1.rx = damp(in1.rx, Math.round(in1.rx / q) * q, 12, dt); } const lift = R * (Math.abs(Math.cos(in1.rx)) + Math.abs(Math.sin(in1.rx))); ball.at(b.x, b.y + lift, b.z);
    // goals
    if (wait <= 0 && Math.abs(b.z - Z) < GW && b.y - Y < GH && Math.abs(b.x - X) > HW + .35 && Math.abs(b.x - X) < HW + 1.6) { const e = b.x > X; sc[e ? 0 : 1]++; face.repaint(); wait = 2.4; fx.burst(b.x, Y + 1.2, b.z, { n: 40, v: 4, up: 8, flat: true, life: 2, size: .2 }); G.audio.play('crowd'); G.audio.play('win', { v: .6 }); G.shake(.2); if (!G.games.active) { G.ui.big('goal', { ms: 1300 }); G.ui.toast(e ? sc[0] + ' : ' + sc[1] + '. the firewall blames a config change' : sc[0] + ' : ' + sc[1] + '. that was your own goal'); } K.pose = e ? null : 'cheer'; }
    if (wait <= 0) K.pose = null; const off = Math.abs(b.x - X) > HW + 2 || Math.abs(b.z - Z) > HD + 1.4 || b.y < Y - .6; lost = off && sp < 4 ? lost + dt : 0; if (lost > 2.5 || b.y < 0) centre();
    // the keeper
    const danger = b.x > X - 1 && b.x < X + HW, tz = danger ? clamp(b.z + b.vz * .12, Z - GW + .4, Z + GW - .4) : Z + Math.sin(G.time * .7) * .8, was = K.z; kv = damp(kv, clamp((tz - K.z) * 5, -2.5, 2.5), 8, dt); K.z += kv * dt; kc.move(K.x, K.z); K.ry = -Math.PI / 2; animatePerson(K, dt, Math.abs(K.z - was) / dt, true);
  });
  G.addInteract({ x: X + HW - .7, y: Y, z: Z, r: 2.2, label: 'talk to the firewall', use: () => G.ui.dialog({ name: 'the firewall', lines: ['i keep things out. mostly footballs. sometimes traffic on port 23.', 'run at the ball to kick it. faster is harder. cars also work, but it feels unfair.'] }) });
}
