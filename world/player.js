/* player.js: walking, jumping, and the camera that follows. */
import { damp, clamp, angDiff } from './engine.js';
import { makePerson, animatePerson } from './people.js';

export default function install(G) {
  const { input, phys, E } = G;
  const model = makePerson(); G.scene.add(model);
  const P = G.player = {
    x: 0, y: 2, z: 8.5, vx: 0, vy: 0, vz: 0, r: .36, h: 1.9, grounded: true, yaw: Math.PI, speed: 0, model,
    control: true,        // false: the player stands still and ignores the keys
    vehicle: null,        // set by vehicles.js while driving; the player is then moved by the vehicle
    walk: 5, run: 9.2, jump: 8.6, swimming: false, safe: { x: 0, y: 2, z: 8.5 },
    teleport(x, z, yaw, y) { P.x = x; P.z = z; P.y = y ?? phys.groundAt(x, z); P.vx = P.vy = P.vz = 0; if (yaw !== undefined) { P.yaw = yaw; C.yaw = yaw; } C.snap = true; }
  };
  // yaw is the direction the camera looks. forward = (sin yaw, cos yaw), so PI looks north
  const C = G.cam = { yaw: Math.PI, pitch: .3, dist: 7.5, want: 7.5, x: 0, y: 4, z: 8, idle: 0, snap: true, shake: 0, override: null, eye: 1.75, min: 2.5, max: 16 };
  G.shake = (v) => { C.shake = Math.max(C.shake, v); };
  let coyote = 0, buffer = 0, stepT = 0, fell = 0;

  G.on('update', (dt) => {
    const can = P.control && !P.vehicle && !G.paused; const a = can ? input.axis() : { x: 0, y: 0 };
    if (!P.vehicle) {
      const m = Math.min(1, Math.hypot(a.x, a.y)); const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw);
      let dx = fx * a.y - fz * a.x, dz = fz * a.y + fx * a.x; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      P.swimming = P.y < -.35 && phys.height(P.x, P.z) < -.4;
      const top = (P.swimming ? 3 : can && input.down('run') ? P.run : P.walk) * m, ac = P.grounded ? 12 : 4.5;
      P.vx = damp(P.vx, dx * top, ac, dt); P.vz = damp(P.vz, dz * top, ac, dt);
      if (m > .05) P.yaw += angDiff(P.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-13 * dt));
      coyote = P.grounded ? .12 : coyote - dt; buffer = can && input.pressed('jump') ? .14 : buffer - dt;
      if (buffer > 0 && (coyote > 0 || P.swimming)) { P.vy = P.swimming ? 5.5 : P.jump; P.grounded = false; coyote = buffer = 0; G.audio.play('jump'); }
      if (P.swimming) { P.vy = damp(P.vy, (-.75 + Math.sin(G.time * 2) * .08 - P.y) * 4, 6, dt); }
      else { P.vy -= (P.vy > 0 && input.down('jump') ? 19 : 27) * dt; if (P.vy < -30) P.vy = -30; }
      const air = !P.grounded, vy = P.vy; phys.move(P, dt);
      if (air && P.grounded) { P.model.squash = clamp(-vy / 14, .15, 1); G.audio.play('land', { v: clamp(-vy / 18, .15, 1) }); }
      const far = Math.max(Math.abs(P.x), Math.abs(P.z)); if (far > 150) { P.x *= 150 / far; P.z *= 150 / far; }
      if (P.y < -14) { fell++; P.teleport(P.safe.x, P.safe.z, undefined, P.safe.y); } else if (P.grounded && P.ground > .4) { P.safe.x = P.x; P.safe.y = P.y; P.safe.z = P.z; }
      P.speed = Math.hypot(P.vx, P.vz); model.at(P.x, P.y, P.z, P.yaw); animatePerson(model, dt, P.speed, P.grounded || P.swimming, P.vy);
      if (P.grounded && P.speed > 1) { stepT += dt * P.speed; if (stepT > 2.3) { stepT = 0; G.audio.play('step', { v: P.speed / 12, y: P.y }); } }
    }
  });

  /* camera: drag or right stick to look, wheel to zoom, slides in front of walls.
     another module may take it over by setting G.cam.override = (cam, dt) => {...} */
  G.on('late', (dt) => {
    const cam = E.cam, look = input.look(); if (C.override) { C.override(cam, dt); return; }
    if (!G.paused) { C.yaw -= look.x; C.pitch = clamp(C.pitch + look.y, -.35, 1.35); C.want = clamp(C.want + look.zoom * (C.want * .12 + .2), C.min, C.max); }
    C.idle = look.x || look.y ? 0 : C.idle + dt; const v = P.vehicle;
    if (!v && P.speed > 2 && C.idle > 1.2) { const a = input.axis(); if (a.y > -.3) C.yaw += clamp(angDiff(C.yaw, P.yaw), -1, 1) * dt * .9 * Math.abs(Math.sin(angDiff(C.yaw, P.yaw))); }
    if (v && C.idle > .7) C.yaw += angDiff(C.yaw, v.yaw + (v.speed < -1 ? Math.PI : 0)) * (1 - Math.exp(-2.6 * dt));
    const tx = P.x, ty = P.y + (v ? v.eye || 2.2 : C.eye), tz = P.z, k = C.snap ? 1 : 1 - Math.exp(-16 * dt);
    C.x += (tx - C.x) * k; C.y += (ty - C.y) * (C.snap ? 1 : 1 - Math.exp(-9 * dt)); C.z += (tz - C.z) * k; if (v) { C.x = tx; C.z = tz; }
    const cp = Math.cos(C.pitch), dx = -Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = -Math.cos(C.yaw) * cp, want = C.want * (v ? v.zoom || 1.35 : 1);
    const hit = Math.max(1.1, phys.ray(C.x, C.y, C.z, dx, dy, dz, want + .4) - .4); C.dist = C.snap ? hit : hit < C.dist ? damp(C.dist, hit, 25, dt) : damp(C.dist, hit, 4, dt); C.snap = false;
    let sx = 0, sy = 0; if (C.shake > .001) { sx = (Math.random() - .5) * C.shake; sy = (Math.random() - .5) * C.shake; C.shake = damp(C.shake, 0, 7, dt); }
    cam.pos[0] = C.x + dx * C.dist + sx; cam.pos[1] = Math.max(.35, C.y + dy * C.dist + sy); cam.pos[2] = C.z + dz * C.dist;
    cam.target[0] = C.x + sx; cam.target[1] = C.y + sy; cam.target[2] = C.z; cam.fov = damp(cam.fov, 55 + (v ? Math.min(14, Math.abs(v.speed) * .5) : P.speed > 7 ? 4 : 0), 5, dt); cam.roll = 0;
    model.visible = !(P.hidden) && C.dist > 1.3;
  });
}
