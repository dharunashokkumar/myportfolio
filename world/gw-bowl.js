/* gw-bowl.js: head over heels bowling. the ball is the player's own cardboard head. */
import { clamp, damp, lerp } from './engine.js';
import { C, PASTEL, makeFx, shell } from './gw-kit.js';
import { makePins, rack, settle, stepPins, score, PIN } from './gw-pins.js';
import alley, { LX, LB, FZ, PZ, LY } from './gw-alley.js';

const FRAMES = 5, BALL = .42, HALF = 1.2, OPT = { half: HALF, wall: 1.56, back: -2.5, stop: -4.1 };
const pick = (a) => a[Math.random() * a.length | 0];

export default function bowling(G) {
  alley(G); const fx = makeFx(G), P = G.player, M = P.model;

  // ---- pins. small servers with a blinking light
  function pinModel(parent, i) {
    const out = parent.group(), g = out.group(), c = PASTEL[[0, 3, 1, 4, 2, 0, 4, 3, 2, 1][i]], w = PIN.r * 2, h = PIN.h; g.box(w, h - .14, w, c, 0, (h - .14) / 2, 0); g.box(w * .8, .14, w * .8, C.cream, 0, h - .07, 0);
    for (let k = 0; k < 3; k++) { g.box(w * .8, .13, .02, C.slate, 0, .2 + k * .2, w / 2 + .005, { ink: 0 }); g.box(.035, .035, .02, k === i % 3 ? '#f3d27a' : '#cfe3c2', w * .24, .2 + k * .2, w / 2 + .016, { ink: 0, e: .35 }); g.box(.1, .02, .02, C.cream, -w * .14, .2 + k * .2, w / 2 + .016, { ink: 0 }); }
    return { out, g };
  }
  const root = new G.Group(LX, LY, PZ); root.cull = 4; G.scene.add(root); const pins = makePins(), art = pins.map((p, i) => pinModel(root, i)); rack(pins);
  const other = new G.Group(LB, LY, PZ); { const q = makePins(); rack(q); q.forEach((p, i) => { const a = pinModel(other, i); a.out.at(p.x, 0, p.z); }); } G.scene.addStatic(other);
  const bar = root.group(0, 3, 1.2); bar.box(2.9, .5, .12, C.cream, 0, .32, 0); bar.box(2.9, .12, .16, C.red, 0, .1, 0); bar.box(.08, 1.6, .08, C.slate, -1.2, 1.3, 0); bar.box(.08, 1.6, .08, C.slate, 1.2, 1.3, 0); bar.text('one moment', { size: .22, x: 0, y: .36, z: .07 }); bar.visible = false;
  function drawPins() { for (let i = 0; i < 10; i++) { const p = pins[i], o = art[i].out; if (!(o.visible = p.on)) continue; const a = Math.min(Math.hypot(p.lx, p.lz), Math.PI / 2), t = a > .001 ? Math.atan2(p.lx, p.lz) : 0; o.at(p.x, p.y + PIN.r * Math.sin(a), p.z, t); o.rx = a; art[i].g.ry = p.yaw - t; } }

  const S = { on: false };
  // ---- the live board
  const board = new G.Group(61.15, 7.6, 57.92); board.cull = 5; let msg = 'insert head', rolls = [], frame = 0;
  const face = board.paint(512, 184, (c, w, h) => {
    c.fillStyle = '#f6f1e6'; c.fillRect(0, 0, w, h); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '900 27px Merriweather'; c.fillText(msg, w / 2, 26);
    const tot = score(rolls, FRAMES), bw = 78, x0 = 14; for (let i = 0; i < FRAMES; i++) {
      const x = x0 + i * (bw + 3), f = rolls[i] || []; c.fillStyle = S.on && i === frame ? '#F7DD72' : i % 2 ? '#e6e0d2' : '#ece7da'; c.fillRect(x, 54, bw, 118); c.strokeStyle = C.ink; c.lineWidth = 3; c.strokeRect(x, 54, bw, 118);
      c.fillStyle = C.ink; c.font = '700 26px Merriweather'; const n = i === FRAMES - 1 ? 3 : 2; f.forEach((r, k) => { const sp = k > 0 && r + f[k - 1] === 10 && f[k - 1] !== 10 && !(k === 2 && f[0] + f[1] === 10), s = r === 10 ? 'x' : sp ? '/' : r === 0 ? '-' : r; c.fillText(s, x + bw / (n + 1) * (k + 1 + (r === 10 && n === 2 && k === 0 ? 1 : 0)), 80); });
      c.fillRect(x, 101, bw, 2); c.font = '900 38px Merriweather'; if (tot[i] !== null && f.length) c.fillText(tot[i], x + bw / 2, 139);
    }
    c.fillStyle = C.ink; c.fillRect(422, 54, 78, 118); c.fillStyle = '#f6f1e6'; c.font = '700 17px Merriweather'; c.fillText('best', 461, 76); c.font = '900 36px Merriweather'; const b = G.games.best('bowling'); c.fillText(b ?? '-', 461, 126);
  }, { w: 7.9, h: 2.84, glow: .75 }); G.scene.add(board); const show = (m) => { msg = m; face.repaint(); };

  // ---- things that only exist while playing: the aim dots and the power gauge
  const aim = new G.Group(LX, LY + .02, FZ); const dots = Array.from({ length: 9 }, (_, i) => aim.box(.16, .015, .5, C.ink, 0, 0, -1.4 - i * 1.15, { ink: 0 })); const tip = [aim.box(.13, .015, .6, C.ink, -.17, 0, -11.7, { ry: -.75, ink: 0 }), aim.box(.13, .015, .6, C.ink, .17, 0, -11.7, { ry: .75, ink: 0 })]; aim.visible = false; G.scene.add(aim);
  const gauge = new G.Group(); gauge.box(.5, 2.24, .16, C.cream, 0, 1.12, 0); gauge.box(.36, 2.04, .02, '#d9d3c6', 0, 1.12, .09, { ink: 0 }); const cells = Array.from({ length: 10 }, (_, i) => gauge.box(.32, .16, .06, i < 5 ? C.blue : i < 7 ? C.yellow : i < 9 ? C.green : C.red, 0, .22 + i * .2, .11, { ink: .4 })); gauge.box(.07, .44, .07, C.green2, .3, 1.72, .08); gauge.box(.07, .44, .07, C.green2, -.3, 1.72, .08); gauge.visible = false; G.scene.add(gauge);
  const ball = new G.Group(), spin = ball.group(); ball.visible = false; G.scene.add(ball); const b = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, r: BALL };

  const sh = shell(G, 'bowling', { x: 68.5, z: 82, title: 'head over heels bowling', blurb: 'the ball is your own head. it is cardboard, it will be fine.', how: ['left and right line up the throw', 'space starts the power bar, space again lets go. the green part is good', 'left and right while it rolls bends the path a little', 'five frames. strikes and spares count the way they always do'], howTouch: ['the stick lines up the throw', 'throw starts the power bar, throw again lets go. the green part is good', 'the stick bends the path while it rolls', 'five frames, ordinary scoring'], begin, end });
  G.games.register(sh.game); G.addInteract({ x: LX + 2.1, y: LY, z: 86.2, r: 4.2, label: 'bowl with your own head', use: () => G.games.start('bowling') });
  G.addInteract({ x: 75, y: 2, z: 77.8, r: 2.2, label: 'look at the menu', use: () => G.ui.dialog({ name: 'the kiosk', lines: ['nobody is on shift. a note says back in five minutes.', 'the note is dated 1 january 1970.'] }) });

  function begin() {
    S.on = true; S.t = 0; rolls = []; frame = 0; P.control = false; P.hidden = false; rack(pins); pins.forEach(settle); aim.visible = false; G.ui.buttons([{ action: 'jump', label: 'throw' }]); G.cam.override = camera; S.cam = null; S.pos = 0; spin.add(M.neck); M.neck.y = -.42; ball.visible = true; newBall(); chips(); show('frame 1');
    G.ui.toast(G.touch ? 'stick to line up, throw to start the bar' : 'left and right to line up, space to start the bar', { ms: 3500 });
  }
  function end() {
    if (!S.on) return; S.on = false; G.cam.override = null; M.chest.add(M.neck); M.neck.y = .66; M.neck.visible = true; M.pose = null; M.armL.rz = 0; ball.visible = aim.visible = gauge.visible = bar.visible = false; rack(pins); drawPins(); G.ui.buttons(); P.control = true; P.teleport(LX + 2.2, 86.4, Math.PI); msg = 'insert head'; rolls = []; face.repaint();
  }
  const go = (p) => { S.phase = p; S.t = 0; };
  function newBall() { S.pos = clamp(S.pos, -.8, .8); S.spin = 0; S.gutter = false; b.vx = b.vz = b.vy = 0; spin.rx = spin.ry = spin.rz = 0; S.roll = 0; S.before = pins.filter((p) => p.on).length; M.pose = 'carry'; S.guard = .25; go('aim'); }
  function chips() { const t = Math.max(score(rolls, FRAMES).filter((v) => v !== null).pop() || 0, rolls.flat().reduce((x, y) => x + y, 0)); G.ui.stat('frame', 'frame', Math.min(frame + 1, FRAMES) + ' of ' + FRAMES); G.ui.stat('score', 'score', t); G.ui.stat('left', 'standing', pins.filter((p) => p.on && !p.down).length); }

  G.on('update', (dt) => {
    if (!S.on) { loose(dt); return; }
    if (sh.live && G.input.eat('back')) { G.games.stop(); return; } if (!sh.live) return;
    S.t += dt; S.guard -= dt; const ax = G.input.axis().x, press = S.guard <= 0 && (G.input.eat('jump') || G.input.eat('use'));
    // the body at the foul line
    P.x = LX + S.pos + (S.phase === 'aim' || S.phase === 'power' ? 0 : -.1); P.z = FZ + 1.35; P.vx = P.vz = 0; S.face = damp(S.face ?? Math.PI, S.phase === 'react' && S.t > .9 || S.phase === 'done' ? 0 : Math.PI, 9, dt); P.yaw = S.face; M.at(P.x, P.y, P.z, P.yaw);
    const hold = () => { ball.at(P.x, P.y + 1.28 + Math.sin(G.time * 3) * .02, P.z - .62, Math.PI); };
    if (S.phase === 'aim') {
      const was = S.pos; S.pos = clamp(S.pos + ax * 1.5 * dt, -.8, .8); M.hipL.rx = Math.sin(S.pos * 9) * .25 * (was !== S.pos); M.hipR.rx = -M.hipL.rx; hold(); aim.visible = true; aim.x = LX + S.pos; for (let i = 0; i < dots.length; i++) dots[i].set({ z: -1.4 - ((i + G.time * .9 % 1) * 1.15) });
      if (press) { go('power'); S.guard = .12; G.audio.play('click'); }
    } else if (S.phase === 'power') {
      hold(); const v = .5 - .5 * Math.cos(S.t * 3.3); S.pow = v; gauge.visible = true; gauge.at(P.x + 1.15, P.y + .15, P.z - .3, -.25); cells.forEach((c, i) => { const on = v * 10 > i + .35; c.set({ d: on ? .1 : .03, e: on ? .25 : 0, h: on ? .17 : .1 }); }); const n = v * 10 | 0; if (n !== S.tick) { S.tick = n; G.audio.play('tick', { v: .25, p: .8 + v * .6 }); }
      if (press) { M.pose = null; aim.visible = false; go('throw'); G.audio.play('whoosh'); if (v > .7 && v < .92) G.audio.play('perfect', { v: .5 }); }
    } else if (S.phase === 'throw') {
      const k = S.t / .5; M.armR.rx = k < .45 ? lerp(-1.5, 1.3, k / .45) : lerp(1.3, -2.3, Math.min(1, (k - .45) / .4)); M.armL.rx = -.4; M.chest.rx = .35 * Math.sin(Math.min(1, k) * 3.1);
      ball.at(P.x + .3, P.y + 1.35 - Math.cos(M.armR.rx) * .75, P.z - Math.sin(-M.armR.rx) * .7, Math.PI);
      if (k > .82) { const v = S.pow, wild = v > .93 ? (Math.random() - .5) * 1.5 : (Math.random() - .5) * .22 * (1.1 - v); b.x = S.pos; b.z = FZ - .5 - PZ; b.y = .35; b.vy = .5; b.vz = -(6.5 + 7 * v); b.vx = wild; gauge.visible = false; go('roll'); S.rollT = 0; G.audio.play('roll', { v: .4 + v * .6 }); if (v > .93) G.ui.toast('too much. the head has opinions now', { ms: 1400 }); }
    } else M.chest.rx = damp(M.chest.rx, 0, 6, dt);
    if (S.phase === 'roll' || S.phase === 'watch') physics(dt, ax);
    if (S.phase === 'watch' && S.t > 1.1 && (S.t > 4.2 || pins.every((p) => !p.on || (Math.hypot(p.vx, p.vz) < .25 && (p.down || Math.hypot(p.wx, p.wz) < .3))))) judge();
    if (S.phase === 'react') react(dt, press);
    if (S.phase === 'sweep') sweep(dt);
    drawPins();
  });

  // nobody is playing: the pins still fall over if you walk through them, and get up again
  const me = { r: .36, y: 0 }; let idle = 0, messy = 0; function loose(dt) {
    const near = Math.abs(P.x - LX) < 3 && Math.abs(P.z - PZ) < 4 && P.y < LY + .8 && !P.vehicle; if (!near && !messy) return;
    me.x = P.x - LX; me.z = P.z - PZ; me.vx = P.vx; me.vz = P.vz; let loud = 0; OPT.hit = (v) => { if (v > loud) loud = v; }; for (let i = 0; i < 2; i++) stepPins(pins, near ? me : null, dt / 2, OPT); if (loud > .15) G.audio.play('hit', { v: loud * .8, p: .85 + Math.random() * .4 });
    messy = pins.some((p) => p.down || p.x !== p.hx) ? 1 : 0; idle = near ? 0 : idle + dt; if (messy && idle > 4) { rack(pins); messy = 0; G.audio.play('place', { v: .4 }); } drawPins();
  }

  function physics(dt, ax) {
    // slow motion for the moment that matters
    const close = b.z < 1.6 && S.phase === 'roll' || S.phase === 'watch' && S.t < .5; S.slow = damp(S.slow ?? 1, close && !G.reduced ? .32 : 1, 12, dt); const d = dt * S.slow, n = 3; let loud = 0;
    OPT.hit = (v, x, z) => { if (v > loud) loud = v; if (v > .5) fx.burst(LX + x, LY + .5, PZ + z, { n: 3, v: 3, up: 3, size: .09 }); };
    for (let i = 0; i < n; i++) {
      const h = d / n; b.x += b.vx * h; b.z += b.vz * h;
      if (b.z > 1 && !S.gutter) { S.spin = clamp(S.spin + ax * h * 1.5, -.9, .9); b.vx += ax * 1.5 * h; }
      if (!S.gutter && Math.abs(b.x) > HALF + .02 && b.z > -2.4) { S.gutter = true; G.audio.play('fall', { v: .6 }); b.vx = 0; if (b.z > 0) G.ui.toast(pick(['gutter. packet loss', 'gutter. the route was not found', 'gutter. it was dns'])); }
      if (S.gutter && b.z > -2.4) { b.x = damp(b.x, Math.sign(b.x) * 1.45, 14, h); }
      const fl = b.z < -2.6 ? -.16 : S.gutter ? -.16 : 0; b.vy -= 16 * h; b.y += b.vy * h; if (b.y < fl) { b.y = fl; if (b.vy < -2) { G.audio.play('thud', { v: Math.min(1, -b.vy / 8) }); b.vy *= -.3; } else b.vy = 0; } if (b.z < -3.6) { b.z = -3.6; b.vz = 0; } if (b.z < -2.6) b.vz *= 1 - 2 * h;
      stepPins(pins, S.gutter ? null : b, h, OPT); S.roll += -b.vz * h / BALL;
    }
    if (loud > .15) { G.audio.play('hit', { v: Math.min(1, loud), p: .85 + Math.random() * .4 }); if (loud > .6) G.shake(.18 * loud); }
    if (S.phase === 'roll' && !S.struck && loud > .4) { S.struck = true; G.audio.play('strike', { v: Math.min(1, loud) }); G.shake(.3); }
    // a square head rolls badly: it rides up on its corners
    const a = S.roll, lift = .38 * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))); ball.at(LX + b.x, LY + b.y + lift, PZ + b.z, Math.PI); spin.rx = a; spin.rz = -b.vx * .12; ball.rz = 0; if (S.phase === 'roll' && !b.y) { S.clack = (S.clack || 0) + -b.vz * d; if (S.clack > 1.32) { S.clack = 0; G.audio.play('step', { v: .5, p: .7 }); fx.burst(LX + b.x, LY + .05, PZ + b.z, { n: 2, v: .8, up: 1, size: .06, colors: [C.card, C.tape] }); } }
    M.neck.visible = true; S.rollT += dt; if (S.phase === 'roll' && (b.z < -2.4 || S.rollT > 7)) { go('watch'); S.struck = false; }
    const st = pins.filter((p) => p.on && !p.down).length; if (st !== S.st) { S.st = st; G.ui.stat('left', 'standing', st); }
  }

  function judge() {
    const down = pins.filter((p) => p.on && p.down).length, f = rolls[frame] || (rolls[frame] = []), full = S.before === 10; f.push(down); const last = frame === FRAMES - 1, prev = f.length > 1 ? f[f.length - 2] : null;
    const strike = full && down === 10 && (f.length === 1 || last), spare = !strike && down === S.before; S.good = strike ? 2 : spare ? 1 : down >= 7 ? 0 : down === 0 ? -2 : -1;
    let row = 0; const flat = rolls.flat(); while (row < flat.length && flat[flat.length - 1 - row] === 10) row++;
    const left = pins.filter((p) => p.on && !p.down), split = !strike && !spare && f.length === 1 && left.length > 1 && left.length < 5 && !left.some((p) => p.hz === 0) && Math.max(...left.map((p) => p.hx)) - Math.min(...left.map((p) => p.hx)) > 1.1;
    const name = strike ? (row >= 3 ? 'cluster down' : row === 2 ? 'failover failed' : 'kernel panic') : spare ? pick(['hotfix', 'patched']) : split ? 'split brain' : down === 0 ? (S.gutter ? 'packet loss' : '404, no pins hit') : down === 9 ? 'one nine' : String(down);
    show(strike ? name + ', strike' : spare ? name + ', spare' : name); G.ui.big(name, { ms: 1500 }); if (strike) G.ui.toast(row >= 3 ? 'three strikes in a row. please page someone' : 'strike. all ten servers are down', { ms: 2200 }); else if (spare) G.ui.toast('spare. the rest went down on the second try', { ms: 2000 });
    if (strike) { G.audio.play('fanfare'); G.audio.play('crowd'); G.shake(.4); for (const x of [-1.4, 1.4]) fx.burst(LX + x, LY + 1.2, PZ - .5, { n: 34, v: 3.5, up: 8, flat: true, life: 2, size: .2 }); } else if (spare) { G.audio.play('win', { v: .7 }); G.audio.play('crowd', { v: .5 }); fx.burst(LX, LY + 1, PZ - 1, { n: 26, v: 3, up: 6, flat: true, life: 1.6, size: .18 }); } else if (down === 0) G.audio.play('lose', { v: .6 });
    S.more = last ? (f.length === 1 || (f.length === 2 && f[0] + f[1] >= 10)) : f.length === 1 && down < 10; S.fresh = last ? S.more && down === S.before : !S.more; chips(); go('react');
  }

  // the body has no face, so it has to act
  function react(dt, press) {
    const back = 1.5, T = S.t; if (S.good > 0) { M.pose = 'cheer'; if (P.grounded && T < 2.2) { P.vy = 4.6; P.grounded = false; } }
    else if (S.good < -.5) { M.pose = null; M.armR.rx = -2.35 + Math.sin(T * 9) * .08; M.armR.rz = .55; M.armL.rx = damp(M.armL.rx, S.good < -1.5 ? -2.35 : .1, 10, dt); M.armL.rz = S.good < -1.5 ? -.55 : 0; M.chest.rx = .22; } else M.pose = null;
    if (T > back) { // the head comes home by air
      if (!S.home) { S.home = true; S.hx = ball.x; S.hy = ball.y; S.hz = ball.z; G.audio.play('pop'); } const k = Math.min(1, (T - back) / .95), e = k * k * (3 - 2 * k), ty = P.y + 1.86; ball.at(lerp(S.hx, P.x, e), lerp(S.hy, ty, e) + Math.sin(k * Math.PI) * 4.2, lerp(S.hz, P.z, e), Math.PI + (S.face - Math.PI) * e); spin.rx = S.roll * (1 - e) + e * Math.PI * 2 * Math.ceil(S.roll / Math.PI / 2 + 1); spin.rz = 0;
      if (k === 1 && !S.landed) { S.landed = true; M.squash = .8; G.audio.play('bounce'); fx.burst(P.x, ty, P.z, { n: 8, v: 1.5, up: 2, size: .08, colors: [C.card, C.tape] }); }
    }
    if (T > back + 1.35 || (press && T > .5)) { S.home = S.landed = false; M.pose = null; M.armL.rz = 0; if (!S.more && frame === FRAMES - 1) return finish(); bar.visible = true; go('sweep'); G.audio.play('slide'); }
  }
  function sweep(dt) {
    ball.at(P.x, P.y + 1.86, P.z, S.face); spin.rx = 0; const T = S.t, k = clamp((T - .3) / .6, 0, 1); bar.y = T < .3 ? lerp(3, 0, T / .3) : T > 1 ? lerp(0, 3, clamp((T - 1) / .3, 0, 1)) : 0; bar.z = lerp(1.2, -3, k);
    for (const p of pins) if (p.on) { if ((p.down || S.fresh) && T < 1) { const z = bar.z - .2; if (p.z > z) { p.z = z; p.vz = -4; } if (k === 1) p.on = false; } else if (!p.down) { p.lx = p.lz = p.wx = p.wz = p.vx = p.vz = 0; p.y = T < 1 ? Math.min(2.4, p.y + dt * 9) : p.y; } }
    if (T > 1 && !S.set) { S.set = true; if (S.fresh) { rack(pins); pins.forEach((p) => { p.y = 2.4; }); } G.audio.play('place'); }
    if (T > 1) { let low = true; for (const p of pins) if (p.on) { p.y = Math.max(0, 2.4 - (T - 1) * 6); p.down = false; if (p.y > 0) low = false; } if (low && T > 1.45) { S.set = false; bar.visible = false; if (!S.more) frame++; if (!(S.more && !S.fresh)) show('frame ' + (frame + 1) + (frame === FRAMES - 1 ? ', the last' : '')); chips(); newBall(); } }
  }
  function finish() {
    const s = score(rolls, FRAMES).pop() || 0, x = rolls.flat().filter((r) => r === 10).length; show('final score ' + s); go('done'); M.pose = s >= 60 ? 'cheer' : 'wave'; G.audio.play(s >= 60 ? 'win' : 'pop'); ball.at(P.x, P.y + 1.86, P.z, S.face);
    sh.result(s, [x === 0 ? 'no strikes' : x === 1 ? 'one strike' : x + ' strikes', s >= 110 ? 'nothing was left running' : s >= 60 ? 'a respectable outage' : 'most of the servers are still up', 'the most you can get in five frames is 150']);
  }

  // ---- camera: behind the shoulder, along the lane, then low beside the pins
  const c = { x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 };
  function camera(cam, dt) {
    let x, y, z, tx, ty, tz, k = 5; const wz = PZ + b.z, tall = cam.aspect ? 0 : innerHeight > innerWidth;
    if (S.phase === 'aim' || S.phase === 'power' || !S.phase) { x = LX + S.pos * .6 - .5; y = 5.3; z = FZ + (tall ? 8.4 : 6.2); tx = LX + S.pos * .4; ty = 3.35; tz = FZ - 6; }
    else if (S.phase === 'throw') { x = LX - .6; y = 4.7; z = FZ + 5; tx = LX; ty = 2.8; tz = FZ - 6; }
    else if (S.phase === 'roll' && b.z > 2.2) { x = LX + b.x * .5; y = LY + 2.1; z = wz + 4.6; tx = LX + b.x * .7; ty = LY + .5; tz = wz - 3; k = 6; }
    else if (S.phase === 'roll' || S.phase === 'watch' || S.phase === 'sweep') { x = LX + 2.6; y = LY + 2.5; z = PZ + 3.2; tx = LX - .15; ty = LY + .35; tz = PZ - .9; k = S.phase === 'sweep' ? 5 : 9; if (tall) { x = LX + 1.2; y += 1; z += 2; } }
    else if (S.phase === 'react' && S.t < 1) { x = LX + 1.6; y = LY + 2.6; z = PZ + 4.4; tx = LX; ty = LY + .9; tz = PZ - 1.4; k = 3; }
    else { x = P.x + .9; y = P.y + 1.75; z = P.z + (tall ? 6.5 : 4.6); tx = P.x + .1; ty = P.y + 1.55; tz = P.z; k = 7; if (S.phase === 'react' && S.cut !== frame + '.' + rolls[frame]?.length) { S.cut = frame + '.' + rolls[frame]?.length; k = 1e3; } }
    if (!S.cam) { S.cam = true; k = 1e3; } const q = 1 - Math.exp(-k * dt); c.x += (x - c.x) * q; c.y += (y - c.y) * q; c.z += (z - c.z) * q; c.a += (tx - c.a) * q; c.b += (ty - c.b) * q; c.c += (tz - c.c) * q;
    let s = G.cam.shake; if (s > .001) G.cam.shake = damp(s, 0, 7, dt); else s = 0; if (G.reduced) s = 0; const jx = (Math.random() - .5) * s, jy = (Math.random() - .5) * s;
    cam.pos[0] = c.x + jx; cam.pos[1] = c.y + jy; cam.pos[2] = c.z; cam.target[0] = c.a + jx; cam.target[1] = c.b + jy; cam.target[2] = c.c; cam.fov = damp(cam.fov, 52, 5, dt); cam.roll = 0; M.visible = true;
  }
  drawPins();
}
