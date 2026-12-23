/* people.js: one figure, used for the player and everyone else. real proportions, elbows, knees and feet that
   stay where they were put. the player is the figure from the home page: white t-shirt, cardboard box on the head.
   meshes are in shapes-people.js, drawn in metres around their own joint. */
import { Group, damp, clamp, angDiff, hex } from './engine.js';

const TAU = Math.PI * 2, { sin, cos, abs, min, max, sqrt } = Math, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => { const p = hex(a), q = hex(b); return p.map((v, i) => mix(v, q[i], k)); };
const L1 = .42, L2 = .39, HIP = .10, ANK = .07, UP = .285;             // thigh, shin, hip joint above the body's origin, ankle above the ground, upper arm

/* head 'plain' is a face; anything else is the box. all the rest is optional and picked from the colours if left out:
   fem, style 0-5 (0 bald, 1 short, 2 brushed, 3 curls, 4 tied back, 5 long), beard, long (sleeves), bottom 'shorts'|'skirt', tuck, hood, wide, tall, watch */
export function makePerson(o = {}) {
  const plain = o.head === 'plain', seed = [...String(o.shirt) + o.hair + o.legs].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), any = (n, k) => (seed >>> k) % n;
  const skin = o.skin || '#a9714d', shirt = o.shirt || '#f1efe9', legs = o.legs || (plain ? '#5d6874' : '#33425a'), shoe = o.shoe || (plain ? ['#5a4a40', '#d9d6cd', '#46505a', '#8d5a4a'][any(4, 9)] : '#e9e6de'), hair = o.hair || '#3a322d';
  const fem = o.fem ?? (plain && any(2, 3) === 1), style = o.style ?? (fem ? [5, 4, 3, 5][any(4, 5)] : [1, 2, 1, 3][any(4, 5)]), wide = o.wide ?? (plain ? .95 + any(9, 11) * .016 : 1), long = o.long ?? (plain && any(3, 13) === 0), bottom = o.bottom || 'jeans', tuck = o.tuck ?? false;
  const g = new Group(), root = g.group(), body = root.group(0, .78, 0), F = { mat: 'fabric' }, SK = { mat: 'skin' }, H = SK, m = (q, n, c, opt, w = 1, h = 1, d = w, y = 0) => q.part(n, w, h, d, c, 0, y, 0, opt); root.scale = o.tall ?? (plain ? .965 + any(8, 17) * .011 : 1);
  const limb = wide ** .6, hips = fem ? 1.04 : 1;
  m(body, tuck ? 'p_hipst' : 'p_hips', legs, F, wide * hips); if (bottom === 'skirt') m(body, 'p_skirt', legs, F, wide * hips);
  const leg = (s) => { const h = body.group(s * .088 * wide, HIP, 0), k = h.group(0, -L1, 0), f = k.group(0, -L2, 0), bare = bottom !== 'jeans'; m(h, 'p_thigh', bare ? skin : legs, bare ? SK : F, bare ? limb * .86 : limb * hips, 1); if (bottom === 'shorts') { const p = m(h, 'p_thigh', legs, F, limb * 1.08, .78); p.rx = .001; }
    m(k, bare ? 'p_calf' : 'p_shin', bare ? skin : legs, bare ? SK : F, limb, 1); f.ry = s * .13; m(f, 'p_shoe', shoe, { mat: any(2, 21) && plain ? 'paint' : 'fabric' }, 1.02); m(f, 'p_sole', o.sole || '#efece4', { mat: 'paint' }, 1.02); m(f, 'p_lace', '#f3f0e8', F, 1.02); return [h, k, f]; };
  const [hipL, kneeL, footL] = leg(-1), [hipR, kneeR, footR] = leg(1);
  const chest = body.group(0, 0, 0); m(chest, tuck ? 'p_tuck' : fem ? 'p_teef' : 'p_tee', shirt, F, wide); m(chest, 'p_collar', o.trim || blend(shirt, '#2a2622', .10), F); if (tuck) { m(body, 'p_belt', '#4a382c', { mat: 'paint' }, wide * 1.005); body.soft(.034, .034, .012, '#b9a672', 0, .218, .113 * wide, { mat: 'metal', round: .3 }); } if (o.hood) m(chest, 'p_hood', shirt, F, wide, 1, 1.05);
  const arm = (s) => { const a = chest.group(s * (fem ? .184 : .196) * wide, .595, 0), e = a.group(0, -UP, 0), h = e.group(0, -.25, 0); if (long) { m(a, 'p_sleeve2' + 'l r'[s + 1], shirt, F, limb, 1); m(e, 'p_cuff', shirt, F, limb, 1); } else { m(a, 'p_arm', skin, SK, limb, 1); m(a, 'p_sleeve' + 'l r'[s + 1], shirt, F, limb, 1); } if (!long) m(e, 'p_fore', skin, SK, limb, 1); m(h, s > 0 ? 'p_handr' : 'p_handl', skin, SK, fem ? .9 : 1);
    a.rz = s * .07; const own = a.group; a.group = (x, y, z, r) => y < -.4 ? e.group(x, y + UP, z, r) : own.call(a, x, y, z, r); return [a, e, h]; };          // whatever is hung on an arm below the elbow belongs to the forearm
  const [armL, elbL, handL] = arm(-1), [armR, elbR, handR] = arm(1);
  if (o.watch ?? (plain ? any(3, 23) === 0 : true)) { elbL.cyl(.031, .022, '#3c3a38', 0, -.215, 0, { mat: 'rubber' }); elbL.part('soft', .012, .036, .036, '#30353a', -.031, -.215, 0, { mat: 'gloss', round: .4 }); }
  const neck = chest.group(0, .66, 0), hat = neck.group(0, 0, 0), face = neck.group(0, 0, 0); m(neck, 'p_neck', skin, SK, fem ? .88 : wide ** .5);
  if (plain) {
    face.scale = o.face ?? 1.1; face.y = -.012; hat.y = .29; const dark = blend(hair, '#1d1814', .25); m(face, 'p_head', skin, SK, fem ? .95 : 1, 1, 1); m(face, 'p_ear', skin, SK, fem ? .95 : 1, 1, 1);
    const eye = m(face, 'p_eye', '#f2eee6', { mat: 'gloss' }, fem ? .95 : 1, fem ? 1.12 : 1, 1, .19), iris = m(face, 'p_iris', o.eye || ['#4a3222', '#5d432c', '#3f5a52', '#33261e'][any(4, 7)], { mat: 'gloss' }, fem ? .95 : 1, 1, 1, .19); m(face, 'p_lash', '#2a201b', { mat: 'flat' }, fem ? .95 : 1, fem ? 1.3 : 1, 1, .1905);
    m(face, 'p_brow', dark, H, fem ? .95 : 1, 1, 1); m(face, 'p_lips', blend(skin, fem ? '#a03c3a' : '#8a4238', fem ? .42 : .28), SK, fem ? .95 : 1, 1, 1); if (style) m(face, 'p_hair' + style, hair, H, fem && style !== 5 ? .96 : 1, 1, 1);
    if (style === 4) { const b = face.group(0, .25, -.105); b.part('sphere', .085, .085, .075, hair, 0, 0, 0, H); }
    if (o.beard ?? (!fem && any(3, 25) === 0)) { m(face, 'p_beard', hair, H); m(face, 'p_tache', hair, H); } g.eyes = [eye, iris]; g.lid = eye.h;
  } else {                                                   // the cardboard box. it's the right size for the hats, then the lot is shrunk to fit the shoulders
    const card = o.card || '#c99a63', C = { mat: 'card' }, tape = o.tape || '#dcc08c', T = { mat: 'gloss' }, b = neck.group(); neck.scale = .86; neck.sy = .88;
    const tp = (w, h, d, x, y, z, k = {}) => b.part('box', w, h, d, tape, x, y, z, { ...T, ...k }); g.card = [m(b, 'p_carton', card, C)]; g.tape = [tp(.11, .004, .655, 0, .8125, 0, { rx: 0 }), tp(.11, .17, .004, .004, .735, .3355, { rz: .02 }), tp(.112, .235, .004, -.003, .70, -.3355, { rz: -.015 })];
    b.part('soft', .625, .70, .565, '#1c1410', 0, .405, .015, { mat: 'flat', round: .1 });                         // it's dark in there
    b.box(.004, .002, .62, '#6d4c2e', 0, .8155, 0, { mat: 'flat' });                                              // the gap between the top flaps, under the tape
    for (const [x, z, ry, w, h, a] of [[0, .322, 0, .66, .15, .62], [0, -.322, Math.PI, .66, .17, .5], [.352, 0, Math.PI / 2, .60, .21, .75], [-.352, 0, -Math.PI / 2, .60, .2, .95]]) g.card.push(b.part('p_flap', w, h, .3, blend(card, '#a87a45', .22), x, .035, z, { ...C, ry, rx: -a }));
    const ink = 'rgba(70,46,30,.78)', arrows = (c, w, h) => { c.fillStyle = c.strokeStyle = ink; c.lineWidth = 7; c.lineJoin = 'round'; for (const x of [w * .3, w * .7]) { c.beginPath(); c.moveTo(x, h * .06); c.lineTo(x + w * .15, h * .3); c.lineTo(x + w * .06, h * .3); c.lineTo(x + w * .06, h * .66); c.lineTo(x - w * .06, h * .66); c.lineTo(x - w * .06, h * .3); c.lineTo(x - w * .15, h * .3); c.fill(); } c.fillRect(w * .1, h * .7, w * .8, 6); c.font = '900 34px Merriweather, Georgia, serif'; c.textAlign = 'center'; c.fillText('this way up', w / 2, h * .9); };
    for (const [x, y, z, ry, s] of [[.3685, .40, .03, Math.PI / 2, .30], [-.3685, .42, -.02, -Math.PI / 2, .30], [-.2, .185, -.3375, Math.PI, .19]]) b.paint(220, 200, arrows, { w: s * 1.1, h: s, x, y, z, ry, rz: .02, key: 'box|up' });
    hat.y = .82; m(b, 'p_neck', skin, SK, 1.1);
  }
  Object.assign(g, { root, body, chest, neck, hat, face, armL, armR, elbL, elbR, handL, handR, hipL, hipR, kneeL, kneeR, footL, footR, phase: Math.random(), t: Math.random() * 9, squash: 0, pose: null, slope: 0, side: 0, steps: 0, spd: 0, rate: 0, push: 0, bl: 1, from: [], last: [], mode: 'go', wide, stride: bottom === 'skirt' ? .72 : 1 });
  return g;
}

/* where one foot is, u of the way through its stride: [z, lift, pitch]. on the ground it moves back exactly as fast as the body goes forward */
function stride(u, travel, len, run) {
  const b = travel / len; if (u < b) { const t = u / b, off = ss(.55, 1, t); return [travel * (.5 - t), 0, off * (.62 + .3 * run) - (1 - ss(0, .16, t)) * (.30 - .2 * run)]; }
  const s = (u - b) / (1 - b), q = -min(1.05, len * (1 - b) * .7), z = travel / 2 * (3 * s * s - 2 * s * s * s) * 2 - travel / 2 + q * (s * (1 - s) * (1 - s)) + q * (s * s * (s - 1));
  return [z, sin(Math.PI * s ** .8) * (.075 + run * .30), mix(.62 + .55 * run, -.30 + .2 * run, ss(0, .92, s)) + run * .3 * sin(Math.PI * s)];
}
/* bend a leg so its ankle lands on a point. returns hip, knee, ankle */
function reach(hy, z, y, pitch, lean) {
  const p = max(0, pitch), Z = z + .125 * (1 - cos(p)), dy = hy - (y + ANK + .125 * sin(p) + .05 * sin(max(0, -pitch))), d = clamp(sqrt(Z * Z + dy * dy), .2, L1 + L2 - .004), a = Math.atan2(Z, dy) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [-a - lean, k, pitch + a - k];
}

/* call every frame. speed in m/s. set g.pose = 'sit' | 'wave' | 'cheer' | 'carry' | 'pet' to override the arms.
   optional: g.slope, g.side (rise per metre ahead and towards +x), g.low (sit on the ground), g.swim, g.lap (typing), g.cup, g.staff (something in that hand). g.steps counts footfalls */
export function animatePerson(g, dt, speed = 0, grounded = true, vy = 0) {
  const { body, chest, neck, root, armL, armR, elbL, elbR } = g, K = root.scale * (g.scale || 1), P = g.pose; g.t += dt; const t = g.t, D = (o, p, v, q = 14) => { o[p] = damp(o[p], v, q, dt); };
  const rate = dt > 0 ? clamp(angDiff(g.yaw0 ?? g.ry, g.ry) / dt, -6, 6) : 0; g.yaw0 = g.ry; g.rate = damp(g.rate, rate, 7, dt); const was = g.spd; g.spd = damp(g.spd, speed / K, 14, dt); g.push = damp(g.push, dt > 0 ? clamp((g.spd - was) / dt, -14, 14) : 0, 7, dt); g.squash = damp(g.squash, 0, 8, dt);
  const v = g.spd, w = ss(.08, .9, v), run = ss(2.4, 6.2, v), len = (.85 + .36 * v) * g.stride, travel = min(.62 * len, (.74 + .18 * run) * g.stride), mode = g.swim ? 'swim' : P === 'sit' ? (g.low ? 'low' : g.parent ? 'drive' : 'sit') : grounded ? 'go' : 'air';
  const f0 = Math.floor(g.phase * 2); if (mode === 'go' && w > .02) { g.phase += dt * v / len; if (Math.floor(g.phase * 2) !== f0) g.steps++; } const ph = g.phase - Math.floor(g.phase), c = cos(ph * TAU) * w, sway = sin(t * .45) * (1 - w), breath = sin(t * 1.75);

  // ---- hips and legs. J: hip, knee, ankle for each side, then the height of the body
  let J, by = .78, lean = 0, tilt = 0, bx = 0, rz = 0;
  if (mode === 'sit') { by = (g.seat ?? .56) - .01; const a = -1.46 + sin(t * .5) * .02; J = [a, 1.42, .04, a + .06, 1.5 + sin(t * .6) * .05, -.1]; }
  else if (mode === 'drive') { by = .66; J = [-1.42, .74, .3, -1.36, .82, .2]; }
  else if (mode === 'low') { by = .055; J = [...reach(by + HIP, .56, 0, 0, 0), ...reach(by + HIP, .42, 0, 0, 0)]; }
  else if (mode === 'air') { const k = ss(-5, 4, vy), l = sin(t * 7) * .12 * (1 - k); J = [mix(-.55 + l, -1.15, k), mix(.95, 1.35, k), .35, mix(.1 - l, .12, k), mix(.55, .42, k), .55]; tilt = mix(.05, .12, k); }
  else if (mode === 'swim') { const k = sin(t * 9) * .28, m = ss(.4, 2, v); J = [mix(-.35 + k, k, m), mix(.6, .25, m), .7, mix(-.35 - k, -k, m), mix(.6, .25, m), .7]; lean = m * 1.05; by = .78; }
  else {
    const crouch = g.squash * .30 + (P === 'pet' ? .40 : 0), beat = cos((ph - travel / len / 2) * 2 * TAU), hop = P === 'cheer' ? max(0, sin(t * 7)) * .045 : 0; lean = clamp(g.push * .010, -.10, .10) * (1 - .4 * run) + run * .035; tilt = clamp(-g.rate * v * .0085, -.17, .17);
    by = .78 - w * (.030 + .030 * run) + beat * mix(.014, -.034, run) * w - crouch - .006 * abs(sway) + hop + (P ? 0 : breath * .0015); bx = sway * .026 - c * 0 + sin(ph * TAU) * .018 * w * (1 - run * .6); rz = sway * .035 + sin(ph * TAU) * .035 * w * (1 - run * .4);
    const sl = clamp(g.slope, -.9, .9), side = clamp(g.side, -.9, .9), one = (off, s, idle) => { const [z, y, p] = stride((ph + off) % 1, travel, len, run), Z = mix(idle, z - .03 * run, w), up = Z * (sl + lean) + s * .09 * (side + tilt); return reach(by + HIP - s * .088 * rz, Z, up + y * w + (P === 'pet' && s > 0 ? .02 : 0), p * w + (P === 'pet' && s > 0 ? .5 : 0) - Math.atan(sl) * (p > .4 ? .4 : 1), lean); };
    J = [...one(0, -1, .035 + (P === 'pet' ? .16 : 0)), ...one(.5, 1, -.035 - (P === 'pet' ? .14 : 0))]; const wide = mix(.105, .062, w); g.hipL.rz = (-wide + .088 * g.wide - bx) / .8 - rz; g.hipR.rz = (wide - .088 * g.wide - bx) / .8 - rz;
  }
  if (mode !== 'go') { const o = mode === 'low' ? .22 : mode === 'sit' ? .1 : .05; D(g.hipL, 'rz', -o, 10); D(g.hipR, 'rz', o, 10); }
  /* legs are exact while a mode lasts, so feet don't slide. a new mode, or another module moving a leg, fades in from where it was */
  const now = [g.hipL.rx, g.kneeL.rx, g.footL.rx, g.hipR.rx, g.kneeR.rx, g.footR.rx, body.y]; J.push(by); if (mode !== g.mode || (g.bl >= 1 && now.some((a, i) => abs(a - (g.last[i] ?? a)) > 1e-4))) { g.mode = mode; g.bl = 0; g.from = now; }
  if (g.bl < 1) { g.bl = min(1, g.bl + dt / (mode === 'air' || mode === 'go' && !P ? .14 : .28)); const k = ss(0, 1, g.bl); J = J.map((a, i) => mix(g.from[i], a, k)); } [g.hipL.rx, g.kneeL.rx, g.footL.rx, g.hipR.rx, g.kneeR.rx, g.footR.rx, body.y] = g.last = J;
  if (g.mode === 'go' && g.bl >= 1) { body.x = bx; body.rz = rz; } else { D(body, 'x', bx); D(body, 'rz', rz); }
  D(body, 'ry', c * mix(.10, .16, run) * (mode === 'go' ? 1 : 0), 30); D(root, 'rx', lean, 9); D(root, 'rz', tilt * (mode === 'go' ? 1 : 0), 9); D(root, 'y', mode === 'swim' ? .28 * lean : 0, 6); D(root, 'z', mode === 'swim' ? -.95 * lean : 0, 6);

  // ---- back, arms, head
  const go = mode === 'go', bend = mode === 'air' ? tilt : mode === 'swim' ? .05 : mode === 'low' ? .12 : mode === 'sit' ? .06 : mode === 'drive' ? -.06 : .02 + .045 * w + .13 * run + g.squash * .45 + (P === 'pet' ? .55 : 0) - g.slope * -.12 * w; D(chest, 'rx', bend + breath * .006, 16); D(chest, 'ry', go ? -c * mix(.19, .30, run) : 0, 30); D(chest, 'rz', go ? -rz * 1.25 - g.rate * .012 * w : 0, 12);
  const wave = P === 'wave' || g.waving, set = (a, e, s, rx, out, el, er = 0, q = 14) => { if (((wave || g.cup) && a === armR) || (g.staff && a === armL)) return; D(a, 'rx', rx, q); D(a, 'rz', s * out, q); D(e, 'rx', el, q); D(e, 'rz', s * er, q); }, raised = (a) => ss(-1.7, -2.3, a.rx) * .5;       // arms another module holds up are spread, or they'd go through the box
  const uL = raised(armL), uR = raised(armR);
  if (P === 'cheer' || P === 'carry' || P === 'pet') { /* below */ }
  else if (mode === 'drive') { set(armL, elbL, -1, -.92, -.02 + uL, -.62 + uL); set(armR, elbR, 1, -.92, -.02 + uR, -.62 + uR); }
  else if (g.lap && P === 'sit') { const k = sin(t * 13) * .03; set(armL, elbL, -1, -.42, .02, -1.12 + k, -.14); set(armR, elbR, 1, -.42, .02, -1.12 - k, -.14); }
  else if (mode === 'sit') { set(armL, elbL, -1, -.42, .14, -.72, -.16); set(armR, elbR, 1, -.36, .14, -.80, -.16); }
  else if (mode === 'low') { set(armL, elbL, -1, -1.0, .14, -.30, -.1); set(armR, elbR, 1, -.92, .2, -.42, -.1); }
  else if (mode === 'air') { const k = ss(-5, 4, vy), l = sin(t * 11) * .22 * ss(-9, -16, vy); set(armL, elbL, -1, mix(-.55, -1.5, k) + l, mix(1.15, .30, k) + uL, mix(-.5, -.95, k), 0, 12); set(armR, elbR, 1, mix(-.55, -.2, k) - l, mix(1.15, .45, k) + uR, mix(-.5, -1.1, k), 0, 12); }
  else if (mode === 'swim') { const m = ss(.4, 2, v), k = t * mix(2.4, 5.2, m), a = (q) => mix(-.9 + sin(q) * .25, -2.0 - cos(q) * 1.0, m); set(armL, elbL, -1, a(k), mix(.9, .35 + .5 * max(0, sin(k)), m), -.4); set(armR, elbR, 1, a(k + mix(Math.PI, 0, m)), mix(.9, .35 + .5 * max(0, sin(k)), m), -.4); }
  else { const A = mix(.40, .82, run), e = -.16 - .10 * w - 1.22 * run, back = .10 * run - .02, o = mix(.075, .16, run), q = w > .1 ? 26 : 10, il = (1 - w) * sin(t * .8) * .02; set(armL, elbL, -1, c * A + back + il, o + uL + g.squash * .4, e - max(0, -c) * .34, -.05 - .25 * run, q); set(armR, elbR, 1, -c * A + back - il, o + uR + g.squash * .4, e - max(0, c) * .34, -.05 - .25 * run, q); }
  if (g.cup && mode === 'go' && !P) { D(armR, 'rx', -.22 + c * .05, 14); D(armR, 'rz', .10, 14); D(elbR, 'rx', -1.40, 14); D(elbR, 'rz', -.12, 14); }
  if (g.staff && mode === 'go' && !P) { D(armL, 'rx', -.38 + c * .06, 14); D(armL, 'rz', -.22, 14); D(elbL, 'rx', -.80, 14); D(elbL, 'rz', 0, 14); }
  if (wave) { D(armR, 'rx', -.28, 16); D(armR, 'rz', 2.22, 18); D(elbR, 'rx', -.12, 16); D(elbR, 'rz', .55 + sin(t * 9) * .38, 22); }
  else if (P === 'cheer') { const k = sin(t * 7) * .14; set(armL, elbL, -1, -.30, 2.42 + k, -.25, .30 - k); set(armR, elbR, 1, -.30, 2.42 + k, -.25, .30 - k); }
  else if (P === 'carry') { set(armL, elbL, -1, -.52 + c * .05, .0, -1.10, -.12); set(armR, elbR, 1, -.52 - c * .05, .0, -1.10, -.12); }
  else if (P === 'pet') { set(armL, elbL, -1, -.75, .1, -.9, -.3); set(armR, elbR, 1, -1.15 + sin(t * 8) * .10, .02, -.35); }
  neck.rz = sin(t * .9) * .025 * (1 - run) - (chest.rz + body.rz + root.rz) * .6; neck.rx = -(chest.rx + root.rx) * .72 + breath * .008 + (g.low ? -.05 : 0);
  if (g.eyes) { const b = (t + 1) % 3.7 < .13; if (b !== g.shut) { g.shut = b; for (const e of g.eyes) e.set({ h: b ? .12 : e === g.eyes[0] ? g.lid : 1 }); } }
}
