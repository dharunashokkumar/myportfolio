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
    teleport(x, z, yaw, y) { P.x = x; P.z = z; const room = G.town && G.town.at(x, z); P.y = y ?? (room ? room.floorY : phys.groundAt(x, z)); P.vx = P.vy = P.vz = 0; if (yaw !== undefined) { P.yaw = yaw; C.yaw = yaw; } C.snap = true; }
  };
  // yaw is the direction the camera looks. forward = (sin yaw, cos yaw), so PI looks north
  const C = G.cam = { yaw: Math.PI, pitch: .2, dist: 5.6, want: 5.6, x: 0, y: 4, z: 8, idle: 0, snap: true, shake: 0, override: null, eye: 1.62, min: 2.2, max: 16 };
  G.shake = (v) => { C.shake = Math.max(C.shake, v); };
  let coyote = 0, buffer = 0, fell = 0, step0 = 0, lift = 0, was = 2, px = 0, pz = 0, side = 0, ahead = 0;
  /* how the ground tilts under the feet, along and across the way you face. a ledge or a wall is not a slope */
  const probe = (dx, dz) => { const g = phys.groundAt(P.x + dx, P.z + dz, P.y + .5, .05) - P.y; return Math.abs(g) < .3 ? g : 0; };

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
      P.speed = Math.hypot(P.vx, P.vz); const moved = Math.hypot(P.x - px, P.z - pz), rise = P.y - was, q = 1 - Math.exp(-12 * dt); px = P.x; pz = P.z; was = P.y;
      // a slope is followed exactly, a step is not: the jump in height is hidden and let go of over a few frames
      if (P.grounded && !air && moved < 1 && Math.abs(rise) > moved * 1.1 + .03) lift = clamp(lift - rise, -.6, .6); lift = P.grounded ? damp(lift, 0, 13, dt) : damp(lift, 0, 20, dt);
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), on = P.grounded && !P.swimming; ahead += ((on ? (probe(s * .3, c * .3) - probe(-s * .3, -c * .3)) / .6 : 0) - ahead) * q; side += ((on ? (probe(c * .15, -s * .15) - probe(-c * .15, s * .15)) / .3 : 0) - side) * q;
      model.slope = ahead; model.side = side; model.swim = P.swimming; model.at(P.x, P.y + lift, P.z, P.yaw); animatePerson(model, dt, P.speed, P.grounded || P.swimming, P.vy);
      if (model.steps !== step0) { step0 = model.steps; if (P.grounded && P.speed > 1 && !P.swimming) G.audio.play('step', { v: P.speed / 12, y: P.y }); }
    }
  });

  /* camera: over the shoulder, a little behind the player in time as well. mouse or right stick to look, wheel to
     zoom, slides in front of walls. it only drifts back behind you when you haven't looked around for a while.
     another module may take it over by setting G.cam.override = (cam, dt) => {...} */
  let hx = 0, hz = 0, sh = .42, aimv = 0, sw = 0;
  G.on('late', (dt) => {
    const cam = E.cam, look = input.look(); if (C.override) { C.override(cam, dt); model.visible = !P.hidden; return; }
    if (!G.paused) { C.yaw -= look.x; C.pitch = clamp(C.pitch + look.y, -.35, 1.35); C.want = clamp(C.want + look.zoom * (C.want * .12 + .2), C.min, C.max); }
    C.idle = look.x || look.y ? 0 : C.idle + dt; const v = P.vehicle, snap = C.snap;
    let turn = 0; if (!v && P.speed > 2 && C.idle > 2.5) { const a = input.axis(), d = angDiff(C.yaw, P.yaw); if (a.y > -.3) turn = clamp(d, -1, 1) * .7 * Math.abs(Math.sin(d)); } aimv = damp(aimv, C.idle > 0 ? turn : 0, 3, dt); C.yaw += aimv * dt;
    if (v && C.idle > .7) C.yaw += angDiff(C.yaw, v.yaw + (v.speed < -1 ? Math.PI : 0)) * (1 - Math.exp(-2.6 * dt));
    const tx = P.x, ty = P.y + (v ? v.eye || 2.2 : P.swimming ? 1.1 : C.eye), tz = P.z, k = snap ? 1 : 1 - Math.exp(-11 * dt);
    C.x += (tx - C.x) * k; C.y += (ty - C.y) * (snap ? 1 : 1 - Math.exp(-(P.grounded || v ? 9 : 6) * dt)); C.z += (tz - C.z) * k; if (v) { C.x = tx; C.z = tz; }
    const cp = Math.cos(C.pitch), dx = -Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = -Math.cos(C.yaw) * cp, want = (G.inside && !v ? Math.min(C.want, 4.2) : C.want) * (v ? v.zoom || 1.35 : 1);          // closer in a room, so the walls stay out of the picture
    // the shoulder: to the right of the player, less when far out, none in a car or on foot next to a wall
    const wide = v ? 0 : .46 * clamp((12 - C.want) / 6, 0, 1), rx = -Math.cos(C.yaw), rz = Math.sin(C.yaw), room = wide ? phys.ray(C.x, C.y, C.z, rx, 0, rz, wide + .35, .1) - .35 : 0; sh = snap ? Math.max(0, Math.min(wide, room)) : damp(sh, Math.max(0, Math.min(wide, room)), room < sh ? 20 : 4, dt); const ox = C.x + rx * sh, oz = C.z + rz * sh;
    let reach = phys.ray(ox, C.y, oz, dx, dy, dz, want + .4); if (!G.inside && G.town) for (let t = .5; t < reach; t += .25) if (G.town.at(ox + dx * t, oz + dz * t)) { reach = t - .3; break; }      // an open door is not a way in for the camera
    const hit = Math.max(1.1, reach - .4); C.dist = snap ? hit : hit < C.dist ? damp(C.dist, hit, 25, dt) : damp(C.dist, hit, 4, dt); C.snap = false;
    let sx = 0, sy = 0; if (C.shake > .001) { sx = (Math.random() - .5) * C.shake; sy = (Math.random() - .5) * C.shake; C.shake = damp(C.shake, 0, 7, dt); }
    // somebody is holding this camera, but only just
    const t = G.time; sw = damp(sw, G.reduced || v ? 0 : 1, 3, dt); const m = sw * (.6 + Math.min(1, P.speed / 9) * .7); hx = (Math.sin(t * .83) + Math.sin(t * 1.71 + 1)) * .011 * m; hz = (Math.sin(t * 1.07 + 2) + Math.sin(t * 2.13)) * .008 * m;
    cam.pos[0] = ox + dx * C.dist + sx; cam.pos[1] = Math.max(.35, C.y + dy * C.dist + sy); cam.pos[2] = oz + dz * C.dist;
    cam.target[0] = ox + sx + rx * hx; cam.target[1] = C.y + sy + hz; cam.target[2] = oz + rz * hx; cam.fov = damp(cam.fov, 55 + (v ? Math.min(14, Math.abs(v.speed) * .5) : clamp((P.speed - 5) / 4, 0, 1) * 6), 4, dt); cam.roll = 0;
    model.visible = !(P.hidden) && C.dist > 1.3;
  });
}
