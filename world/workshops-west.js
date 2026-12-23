/* workshops-west.js: the west side of the street: rler, vmmanager and logsutra. all three face east, backs to the
   avenue. one exhibit each: a robot that really learns (a little), three boxes that nest, and a belt that sorts logs. */
import tools, { INFO, WRITING } from './village.js';
import { building, desk, sofa, plant, rug, plinth, framed, display, letters, pendant, hedge, block, mix, mt, T } from './deco.js';
import { hex, damp, clamp, rng } from './engine.js';

const { PI } = Math, FONT = 'Merriweather, Georgia, serif', up = (v) => clamp(v, 0, 1), ease = (v) => { v = up(v); return v * v * (3 - 2 * v); };

export default function install(G) {
  const { openInfo, openPost } = tools(G), W = 9.8, D = 10, X = 13.7;
  const say = (n, v = .5, p = 1) => G.audio.play(n, { v, p });
  /* one tick per building, only when the player is in it or can see in through the glass */
  const tick = (B, m, f) => G.on('update', (dt) => { const d = Math.hypot(G.player.x - B.front.x, G.player.z - B.front.z); m.visible = d < 48; if (G.inside === B || (!G.inside && d < 13)) f(dt); });
  const dim = (p) => { p.glow = .08; p.e = .42; return p; };          // a screen that stays dark at night, so the words on it don't wash out
  /* the side that faces the avenue: windows upstairs, the name, and a line that says where the door is */
  function rear(B, name, floors) {
    const q = B.g.group(0, 0, -D / 2, PI), n = 4, u = (W - .8) / n, wh = 1.58;
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * u, y = B.h + (f + .52) * 3.3; q.box(u - .5, wh, .06, '#e8c98c', x, y, .02, mt('glass', { glow: .9 })); q.box(u - .4, .07, .16, T.trim, x, y - wh / 2, .05, mt('paint')); q.box(u - .4, .06, .1, T.frame, x, y + wh / 2, .03, mt('metal')); for (const s of [-1, 0, 1]) q.box(.05, wh, .1, T.frame, x + s * (u / 2 - .25), y, .03, mt('metal')); }
    q.box(W - .1, .3, .08, mix(B.wall, '#6f6456', .42), 0, .15, .02, mt('concrete')); q.text(name, { size: .95, px: 64, color: B.accent, y: 2.75, z: .03 }); q.text('the door is on the street side', { size: .27, px: 36, color: '#5b5046', y: 1.85, z: .03 });
    hedge(q, 0, .55, W - 1.6, 0, { bloom: '#d9b46a' });
  }

  /* ================================================================ rler: a robot, a desk, and a chart that keeps going == */
  {
    const B = building(G, { id: 'rler', name: 'rler', x: X, z: 13.3, yaw: PI / 2, w: W, d: D, wall: T.mint, accent: T.forest, floors: 2, fin: 'right', door: { x: .9, w: 3 }, right: [{ x: -2.9, w: 1.9, y0: 1, y1: 3.2 }] });
    const g = B.in, bw = B.room.z0 + .01, UP = '#7fbf95', DN = '#e0866a', cx = .9; hedge(B.g, -3.2, D / 2 + .5, 2.6, 0, { bloom: '#e9c9d8' }); rear(B, 'rler', 2);

    // the chart: a dark board, and candles that stand off it
    const N = 24, CW = .222, BW = 6, BH = 2.62, BY = 2.12, x0 = cx - BW / 2 + .36, lo = 1.12, hi = 2.72;
    dim(display(g, cx, BY, bw, 0, BW, BH, 480, 210, (c, w, h) => { c.fillStyle = '#1b2b2a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(240,230,210,.10)'; for (let i = 0; i < 5; i++) c.fillRect(24, 62 + i * 31, w - 48, 1.5); c.fillStyle = 'rgba(240,230,210,.16)'; c.fillRect(24, 44, w - 48, 1.5); }));
    letters(g, 'made-up prices. it doesn\'t mind.', cx, 3.72, bw, 0, .27, '#4a5a4e');
    // its table of what it has learned, on the right wall
    const qx = B.room.x1 - .01, qz = -1.1, qg = g.group(qx, 0, qz, -PI / 2); qg.box(2.5, 2.3, .07, T.frame, 0, 1.95, .03, mt('wood')); qg.box(2.36, 2.16, .03, '#f6efdf', 0, 1.95, .07, mt('stucco'));
    qg.text('what it has learned', { size: .2, px: 48, color: '#3b3228', y: 2.8, z: .095 }); ['buy', 'hold', 'sell'].forEach((t, i) => qg.text(t, { size: .15, px: 44, color: '#6a5d4d', x: -.26 + i * .55, y: 2.54, z: .095 })); ['▼ ▼', '▼ ▲', '▲ ▼', '▲ ▲'].forEach((t, i) => qg.text(t, { size: .2, px: 48, color: '#4d4236', x: -.86, y: 2.27 - i * .37, z: .095 }));

    // a low stage with its desk on it
    const sx = -.35, sz = -1.7, sr = PI - .62;                 // off to one side and half turned, so the newest candle is never behind its head
    g.cyl(1.5, .16, T.trim, sx, .08, sz, mt('terrazzo', { solid: { ghost: true } })); g.cyl(1.52, .05, T.brass, sx, .06, sz, mt('metal'));
    { const q = g.group(sx, .16, sz, sr).group(0, 0, .55); q.soft(2.3, .8, .62, T.wood, 0, .42, 0, mt('wood', { round: .7, solid: { hw: 1.15, hd: .3, ghost: true } })); q.soft(2.46, .08, .82, '#efe8da', 0, .85, 0, mt('terrazzo', { round: .8 })); }
    desk(g, -3.15, .9, PI / 2, 3, T.wood); B.person({ x: -4.05, z: .9, ry: PI / 2, name: 'the minder', hair: '#5a4632', lines: [
      ['i sit with the robot.', 'it\'s paper only. it places no broker orders and promises no profit. neither do i.'],
      ['it started with tabular q-learning. deep rl waits until the tabular case is honest.', 'so it waits.'],
      ['the real one reads 15-minute candles, backtests, replays on paper, and keeps its run history in sqlite.', 'this one keeps its history in its head, and i can wipe that.']] });
    for (const z of [.2, 1.6]) pendant(g, -3.15, 2.75, z, B.room.h, T.brass, .26);
    plant(g, -4, -3.9, 1.15); sofa(g, 4.05, 2.25, -PI / 2, 1.9, T.forest); rug(g, cx, 1.9, 2.9, 1.9, T.forest);
    B.downlights([[-2.6, 2.6], [cx, 2.6], [3.6, 2.6], [-2.6, -.8], [3.4, -.8]]); B.lamp(cx, 3.3, 2.2); B.lamp(cx, 3.3, -2.4, 9, 2.6); B.lamp(-3, 2.9, .6, 8, 1.8);

    // ---- everything that moves
    const m = B.moving(12), F = { mat: 'paint', e: .5 };
    const bars = Array.from({ length: N }, () => ({ body: m.soft(.15, .2, .13, UP, 0, 0, bw + .16, { ...F, round: .25 }), wick: m.box(.028, .3, .03, UP, 0, 0, bw + .13, F), mark: m.cone(.06, .11, UP, 0, 0, bw + .16, { mat: 'paint', e: .7 }) }));
    const words = ['buy', 'hold', 'sell'].map((t, i) => [['#51665f', .25], [['#9fe0b4', '#f0dba0', '#f3a48b'][i], .9]].map(([c, e]) => m.text(t, { size: .36, px: 56, color: c, x: cx - 1.8 + i * 1.8, y: 3.13, z: bw + .1, e })));
    const cells = Array.from({ length: 12 }, (_, k) => { const x = -.26 + (k % 3) * .55, y = 2.27 - Math.floor(k / 3) * .37; return m.soft(.05, .29, .47, '#d9cfbd', qx - .11, y, qz + x, { mat: 'paint', round: .3, e: .12 }); });
    const st = m.group(sx, .16, sz, sr), pads = [T.forest, T.gold, T.terracotta].map((c, i) => { const x = .62 - i * .62; st.cyl(.17, .05, T.dark, x, .91, .5, { mat: 'metal' }); return st.sphere(.13, c, x, .93, .5, { mat: 'gloss' }); });
    // the robot. it faces the chart, and its head can turn all the way round to see what you think
    const bot = st.group(0, 0, -.3); bot.scale = 1.12; const S = '#e7dfcc', G1 = T.forest;
    bot.cyl(.3, .06, T.dark, 0, .03, 0, { mat: 'rubber' }); bot.cyl(.24, .05, T.steel, 0, .085, 0, { mat: 'metal' }); bot.cyl(.06, .36, T.steel, 0, .27, 0, { mat: 'metal' });
    bot.part('vbulge', .62, .58, .5, S, 0, .7, 0, { mat: 'gloss' }); bot.part('vbulge', .635, .16, .515, G1, 0, .56, 0, { mat: 'gloss' }); bot.cyl(.09, .03, T.brass, 0, .78, .245, { rx: PI / 2, mat: 'metal' }); bot.soft(.34, .36, .12, G1, 0, .76, -.24, { mat: 'gloss', round: .4 }); for (let i = 0; i < 3; i++) bot.box(.2, .025, .02, T.dark, 0, .68 + i * .08, -.305, { mat: 'metal' });
    bot.cyl(.09, .1, T.steel, 0, 1.01, 0, { mat: 'metal' }); const head = bot.group(0, 1.06, 0); head.soft(.58, .44, .46, S, 0, .22, 0, { round: .6, mat: 'gloss' }); head.soft(.47, .26, .06, '#22302d', 0, .23, .21, { round: .7, mat: 'gloss' });
    const eyes = [-1, 1].map((s) => head.soft(.09, .11, .03, '#b8f0c4', s * .11, .24, .24, { round: .9, e: .95, mat: 'flat' })); for (const s of [-1, 1]) head.cyl(.08, .06, G1, s * .3, .22, 0, { rz: PI / 2, mat: 'gloss' }); head.cyl(.014, .22, T.steel, 0, .54, 0, { mat: 'metal' }); const bulb = head.sphere(.06, '#ffd18a', 0, .68, 0, { mat: 'flat', e: .8 });
    const arms = [-1, 1].map((s) => { const a = bot.group(s * .34, .88, 0); a.sphere(.085, G1, 0, 0, 0, { mat: 'gloss' }); a.cyl(.045, .3, T.steel, 0, -.16, 0, { mat: 'metal' }); const f = a.group(0, -.31, 0, 0); f.rx = -.9; f.sphere(.06, G1, 0, 0, 0, { mat: 'gloss' }); f.cyl(.04, .28, T.steel, 0, -.15, 0, { mat: 'metal' }); f.sphere(.075, S, 0, -.31, 0, { mat: 'gloss' }); a.f = f; return a; });
    const plus = m.text('+1', { size: .5, px: 48, color: '#a6ecbd', e: .55 }), minus = m.text('−1', { size: .5, px: 48, color: '#f7a88f', e: .55 }), none = m.text('0', { size: .5, px: 48, color: '#f0dba0', e: .55 }); for (const p of [plus, minus, none]) p.set({ x: sx + .1, z: sz + .5, visible: false });

    // ---- the lesson. four things it can have just seen, three things it can do, and a score for each. tabular, like the real one
    const R = rng(20), px = [], Q = Array.from({ length: 4 }, () => [0, 0, 0]); let last = 100, dir = 1, t = 0, act = 1, pressed = false, judged = false, seen = 0, right = 0, fast = 0, mn = 98, mx = 102, nod = 0, look = 0;
    const next = () => { if (R() > .72) dir = -dir; const o = last, c = o + dir * (.25 + R() * 1.15), a = Math.max(o, c) + R() * .5, b = Math.min(o, c) - R() * .5; last = c; px.push({ o, c, a, b, up: c > o, act: null }); if (px.length > N) px.shift(); };
    for (let i = 0; i < N - 1; i++) next(); const state = () => (px[px.length - 2].up ? 2 : 0) + (px[px.length - 1].up ? 1 : 0), best = (q) => q.indexOf(Math.max(...q));
    const choose = () => { const q = Q[state()]; act = R() < (seen < 14 ? .5 : .12) ? Math.floor(R() * 3) : best(q); };
    const learn = () => { const s = state(), from = px[px.length - 1]; from.act = act; next(); const r = act === 1 ? 0 : (act === 0) === px[px.length - 1].up ? 1 : -1; Q[s][act] += .16 * (r - Q[s][act]); if (act !== 1) { seen++; if (r > 0) right++; } return r; };
    const paintQ = () => { Q.forEach((q, s) => q.forEach((v, a) => { const k = up(Math.abs(v) * 1.5), on = v !== 0 && best(q) === a; cells[s * 3 + a].set({ c: mix('#d9cfbd', v > 0 ? '#4f9b6c' : '#cf6a4b', k), e: on ? .4 : .12, w: on ? .1 : .05 }); })); };
    const drawBars = (grow, dt) => { let a = -1e9, b = 1e9; for (const p of px) { a = Math.max(a, p.a); b = Math.min(b, p.b); } mn = dt ? damp(mn, b, 4, dt) : b; mx = dt ? damp(mx, a, 4, dt) : a; const Y = (v) => clamp(lo + (v - mn) / Math.max(1, mx - mn) * (hi - lo), lo - .04, hi + .06);
      bars.forEach((q, i) => { const p = px[i]; if (!p) { q.body.visible = q.wick.visible = q.mark.visible = false; return; } const k = i === px.length - 1 ? grow : 1, x = x0 + i * CW + (i === N - 1 ? 0 : (1 - grow) * (px.length === N ? CW : 0)), c0 = Y(p.o), c1 = Y(p.o + (p.c - p.o) * k), hh = Math.max(.03, Math.abs(c1 - c0)), col = hex(p.up ? UP : DN), w0 = Y(p.o + (p.b - p.o) * k), w1 = Y(p.o + (p.a - p.o) * k); q.body.visible = q.wick.visible = true; q.body.set({ x, y: (c0 + c1) / 2, h: hh, c: col }); q.wick.set({ x, y: (w0 + w1) / 2, h: Math.max(.03, w1 - w0), c: col });
        const t = p.act === 0 || p.act === 2; q.mark.visible = t; if (t) q.mark.set({ x, y: p.act ? w1 + .11 : w0 - .11, rx: p.act ? PI : 0, c: p.act ? hex('#f3a48b') : hex('#9fe0b4') }); }); };
    const tell = (i) => words.forEach((w, k) => { w[0].visible = k !== i; w[1].visible = k === i; });
    for (let i = 0; i < 26; i++) { choose(); learn(); } for (const p of px) p.act = null; seen = right = 0; tell(-1); paintQ(); drawBars(1); let score = null;
    tick(B, m, (dt) => {
      const L = fast > 0 ? .16 : 3.4, was = t; t += dt / L; const u = t;
      if (was === 0) { choose(); pressed = judged = false; }
      if (!pressed && u > .34) { pressed = true; tell(act); if (!fast) say('tick', .25, [1.25, 1, .8][act]); }
      if (!judged && u > .5) { judged = true; const r = learn(); score = r > 0 ? plus : r < 0 ? minus : none; look = 1; nod = r; paintQ(); if (fast) { fast--; if (!fast) { say('win', .35); } } }
      const grow = judged ? ease((u - .5) / .16) : 1; drawBars(grow, dt); for (const p of [plus, minus, none]) p.visible = false; if (judged && !fast && score) { score.visible = u > .62 && u < .95; score.set({ y: 2.2 + (u - .62) * .5 }); }
      if (u >= 1) { t = 0; tell(-1); }
      // body language
      const q = fast ? 0 : 1, turn = q * look * (u > .6 && u < .95 ? 1 : 0), press = u > .28 && u < .46 ? 1 : 0, side = act === 0 ? 1 : 0; head.ry = damp(head.ry, turn * (.3 - sr) + (1 - turn) * Math.sin(G.time * .9) * .22, 7, dt); head.rz = damp(head.rz, turn ? (nod < 0 ? .16 : 0) : u < .3 ? Math.sin(G.time * 3) * .07 : 0, 8, dt); head.rx = damp(head.rx, turn && nod < 0 ? .22 : u < .3 ? .06 : 0, 8, dt);
      arms.forEach((a, i) => { const on = press && (act === 1 || i === side); a.rx = damp(a.rx, on ? -1.05 : -.42, 14, dt); a.f.rx = damp(a.f.rx, on ? -.35 : -.95, 14, dt); const cheer = turn && nod > 0; if (cheer && !G.reduced) a.rx = damp(a.rx, -2.5, 10, dt); a.rz = damp(a.rz, act === 1 && on ? (i ? -.35 : .35) : (i ? .1 : -.1), 10, dt); });
      bot.y = (turn && nod > 0 && !G.reduced ? Math.abs(Math.sin((u - .6) * 22)) * .07 : 0); pads.forEach((p, i) => { const on = pressed && u < .75 && i === (act === 0 ? 0 : act === 1 ? 1 : 2); p.set({ y: on ? .9 : .93, e: on ? .8 : .05 }); });
      const lid = G.time % 3.3 < .11 ? .015 : nod < 0 && turn ? .05 : .11; for (const e of eyes) if (e.h !== lid) e.set({ h: lid }); const be = u < .34 ? .3 + .6 * Math.abs(Math.sin(G.time * 6)) : .8; bulb.set({ e: be });
    });
    const talk = () => { say('pop'); G.ui.dialog({ name: 'the robot', lines: ['three things to do, four things it can have just seen. a score for each. that\'s the whole brain.', seen ? 'since you got here it has made ' + seen + ' paper trades and called ' + right + ' of them right.' : 'it hasn\'t traded yet. it\'s still looking.', 'green means it expects a reward. red means it expects a telling-off.'],
      choices: [{ label: 'show it eighty candles, quickly', fn: () => { fast = 80; t = 0; say('whoosh', .5); } }, { label: 'wipe its memory', fn: () => { for (const q of Q) q.fill(0); seen = right = 0; fast = 0; t = 0; paintQ(); say('lose', .4); G.ui.toast('it knows nothing again. it took it well.'); } }, { label: 'leave it alone', fn() {} }] }); };
    B.spot({ x: .45, z: .6, label: 'read about rler', use: () => openInfo('rler'), look: [sx, sz], dot: 2.4, r: 1.7 });
    B.spot({ x: 2.6, z: -.95, label: 'train the robot', use: talk, look: [4.4, qz], dot: 3.35, r: 1.5, kind: 'use' });
    B.landmark({ blurb: 'a robot at a desk, learning to trade. on paper.', href: INFO.rler.links[0][1], panel: () => openInfo('rler') });
    B.done();
  }

  /* ================================================================ vmmanager: a box with a box in it with a box in it == */
  {
    const B = building(G, { id: 'vmmanager', name: 'vmmanager', x: X, z: 24, yaw: PI / 2, w: W, d: D, wall: T.sand, accent: T.navy, floors: 1, sides: false });
    const g = B.in, bw = B.room.z0 + .01, bz = -2.35, by = .28; for (const s of [-1, 1]) hedge(B.g, s * 3.75, D / 2 + .5, 1.7, 0, { bloom: '#e6b85c' }); for (const s of [-1, 1]) hedge(B.g, s * 5.35, D / 2 - .7, .72); rear(B, 'vmmanager', 1);
    g.box(3.5, by, 3.3, T.trim, 0, by / 2, bz, mt('terrazzo', { solid: { ghost: true } })); g.box(3.54, .06, 3.34, T.brass, 0, .09, bz, mt('metal')); block(g, 0, bz + .05, 2.9, 3, 0, 5.4); g.text('boxes inside boxes inside a box', { size: .15, px: 48, color: '#4a4036', y: .19, z: bz + 1.652 });

    /* a crate with no front: five walls, posts, and a rim. s is its side */
    const shell = (q, s, c, trim, mat, k) => { const h = s / 2, w = .07 * s / 2.6 + .03, M1 = mt(mat); q.box(s, w, s, c, 0, w / 2, 0, M1); q.box(s, w, s, c, 0, s - w / 2, 0, M1); q.box(s, s, w, c, 0, h, -h + w / 2, M1); for (const e of [-1, 1]) q.box(w, s, s, c, e * (h - w / 2), h, 0, M1); const p = .14 * s / 2.6 + .02;
      for (const e of [-1, 1]) { for (const f of [-1, 1]) q.box(p, s + .03, p, trim, e * (h - p / 2 + .012), h, f * (h - p / 2 + .012), mt(k)); q.box(s, p, p, trim, 0, e < 0 ? p / 2 - .012 : s - p / 2 + .012, h - p / 2 + .012, mt(k)); q.box(p, p, s - p, trim, e * (h - p / 2 + .012), s - p / 2 + .012, 0, mt(k)); q.box(p, p, s - p, trim, e * (h - p / 2 + .012), p / 2 - .012, 0, mt(k)); } };
    /* its two doors, hinged at the outside edges */
    const doors = (q, s, c, trim, mat, label) => [-1, 1].map((e) => { const p = .14 * s / 2.6 + .02, lw = s / 2 - p - .008, h = s - 2 * p - .01, d = q.group(e * (s / 2 - p), p + .005, s / 2 - .04); d.box(lw, h, .05, c, -e * lw / 2, h / 2, 0, mt(mat)); for (const f of [.07, h - .07]) d.box(lw - .02, .1 * s / 2.6 + .02, .03, trim, -e * lw / 2, f, .035, mt(mat)); d.box(lw * .92, .07 * s / 2.6 + .02, .028, trim, -e * lw / 2, h * .28, .034, mt(mat)); d.cyl(.018, .22 * s / 2, T.brass, -e * (lw - .08), h * .5, .065, mt('metal'));
      if (e < 0) d.text(label, { size: .17 * s + .02, px: 64, color: '#fff3dc', x: lw * .5, y: h * .64, z: .032 }); else d.text('↑ ↑', { size: .15 * s, px: 56, color: '#fff3dc', x: -lw * .5, y: h * .64, z: .032 }); return d; });
    const m = B.moving(12), b1 = m.group(0, by, bz), b2 = m.group(0, by + .12, bz), b3 = m.group(0, by + .2, bz), core = m.group(0, by + .3, bz);
    shell(b1, 2.6, T.oak, '#8a6240', 'planks', 'wood'); shell(b2, 2.02, '#4f7896', '#dfe6e4', 'paint', 'paint'); shell(b3, 1.5, '#e2b65a', '#f6ecd2', 'paint', 'paint');
    const D1 = doors(b1, 2.6, '#b98a58', '#8a6240', 'wood', 'host'), D2 = doors(b2, 2.02, '#3f6480', '#5d86a2', 'paint', 'vm'), D3 = doors(b3, 1.5, '#c4943a', '#dcb056', 'paint', 'box');
    core.soft(.62, .62, .62, '#c0694c', 0, .56, 0, { mat: 'gloss', round: .22 }); for (let k = 0; k < 4; k++) { const a = k * PI / 2; core.text('c', { size: .52, px: 72, color: '#fff3dc', x: Math.sin(a) * .315, y: .59, z: Math.cos(a) * .315, ry: a, e: .35 }); }
    const glow = B.lamp(0, 2.2, .2, 6, 2.2, '#ffdca8');

    // the switchboard: a small screen on a post
    const kx = 3.15, kz = -.75; let st = 'running'; const COL = { running: '#8fdc9f', paused: '#f0cf7a', 'shut off': '#e8957c' };
    { const q = plinth(g, kx, kz, .9, .5, { h: .95, ry: -.45 }); q.text('libvirt', { size: .17, px: 52, color: '#3f5468', y: .6, z: .256 }); q.box(.86, .56, .06, T.dark, 0, 1.3, -.04, mt('metal', { rx: -.22 })); }
    const scr = m.group(kx, 0, kz, -.45).paint(240, 150, (c, w, h) => { c.fillStyle = '#1d2a33'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = '#9db4c0'; c.font = '700 22px ' + FONT; c.fillText('the vm is', w / 2, 48); c.fillStyle = COL[st]; c.font = '900 42px ' + FONT; c.fillText(st, w / 2, 102); }, { w: .8, h: .5, y: 1.3, z: -.004, rx: -.22, e: .45, glow: .1 });
    let u = .32, k = 1, was = -1; const pose = () => { // k: how open it all is, 0 closed and dark. u: where in the slow loop
      const a = u < .5 ? u * 2 : 2 - u * 2, o = Math.min(k, 1) * (.5 - .5 * Math.cos(up((a - .06) / .72) * PI)), s1 = ease(o * 2.6), s2 = ease(o * 2.6 - .8), s3 = ease(o * 2.6 - 1.55), HX = 1.95;
      [[D1, s1], [D2, s2], [D3, s3]].forEach(([d, s]) => { d[0].ry = -s * HX; d[1].ry = s * HX; }); const z2 = ease(o * 2.6 - .55) * .62, z3 = z2 + ease(o * 2.6 - 1.3) * .5, z4 = z3 + s3 * .34; b2.z = bz + z2; b3.z = bz + z3; core.z = bz + z4; core.y = by + .3 + s3 * .1; };
    pose(); const spin = () => { core.ry = Math.sin(u * PI * 4) * .5; };
    tick(B, m, (dt) => { const live = st === 'running'; if (live) u = (u + dt / 17) % 1; k = st === 'paused' ? k : damp(k, live ? 1 : 0, 2.2, dt); pose(); spin(); glow.i = glow.i * (.25 + .75 * k); const n = Math.floor(u * 2); if (live && n !== was && was >= 0 && G.inside === B) say('door', .18, 1.3); was = n; });
    const LAW = { virDomainCreate: ['shut off', 'running', 'start'], virDomainSuspend: ['running', 'paused', 'pause'], virDomainResume: ['paused', 'running', 'resume'], virDomainShutdown: ['running', 'shut off', 'shut down'] };
    const call = (f) => { const [from, to] = LAW[f]; if (st !== from) { say('thud', .4); G.ui.toast(f + ': libvirt says no. the vm is ' + st + '.'); return; } st = to; if (to === 'running' && from === 'shut off') u = 0; scr.repaint(); say(to === 'shut off' ? 'close' : 'power', .5); G.ui.toast(f + ': the vm is ' + st + (f === 'virDomainShutdown' ? '. the guest was asked politely.' : '.')); };
    B.spot({ x: 0, z: 1.05, label: 'read about vmmanager', use: () => openInfo('vmmanager'), look: [0, -.4], dot: 3.2, r: 1.8 });
    B.spot({ x: 2.72, z: .3, label: 'switch the vm on or off', kind: 'use', look: [kx, kz], dot: 1.85, r: 1.6, use: () => { say('pop'); G.ui.dialog({ name: 'the switchboard', lines: ['the vm is ' + st + '. each button is the libvirt call vmmanager makes. no machine is touched.'], choices: Object.keys(LAW).map((f) => ({ label: LAW[f][2] + ' · ' + f, fn: () => call(f) })) }); } });

    // the desk, and why it's in c
    desk(g, -3.15, 1.1, PI / 2, 3, T.wood); B.person({ x: -4.05, z: 1.1, ry: PI / 2, name: 'the box keeper', hair: '#2b2624', skin: '#8d5a3c', lines: [
      ['the host is a box. the vm is a box in the box.', 'you can put a container in that. i keep the lids.'],
      ['it does the full lifecycle, snapshots, monitoring and console access.', 'mostly it\'s a thin, honest layer over tools that do the heavy lifting.'],
      ['think proxmox, but as a compiled c binary on your desktop.', 'electron would have taken an afternoon. it\'s on the wall over there.']] });
    for (const z of [.4, 1.8]) pendant(g, -3.15, 2.75, z, B.room.h, T.brass, .26);
    const cp = WRITING.find((w) => w[3] === '/reflections/vmmanager-in-c'), wx = B.room.x1 - .01; framed(g, wx, 1.95, 2.35, -PI / 2, 1.5, 1.9, 240, 304, (c, w, h) => { c.fillStyle = '#f6efdf'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f6480'; c.fillRect(0, 0, w, 196); c.textAlign = 'center'; c.fillStyle = '#fff3dc'; c.font = '900 190px ' + FONT; c.fillText('c', w / 2, 148); c.fillStyle = '#3b3228'; c.font = '900 34px ' + FONT; c.fillText('on purpose', w / 2, 246); c.font = '400 19px ' + FONT; c.fillStyle = '#7a6b58'; c.fillText('a reflection', w / 2, 278); }, { lamp: true });
    B.spot({ x: 3.1, z: 2.35, label: 'read why it\'s in c', use: () => openPost(cp), look: [4.45, 2.35], dot: 3.25, r: 1.3 });
    plant(g, -3.95, -3.9, 1.15); rug(g, 0, 2.2, 3, 2, T.navy);
    B.downlights([[-2.8, 2.6], [0, 2.6], [2.8, 2.6], [-3, -1.2], [3, -1.2]]); B.lamp(0, 3.3, 2.2); B.lamp(2.6, 3.2, -.6, 8, 1.8); B.lamp(-2.8, 3, .2, 8, 1.8);
    B.landmark({ blurb: INFO.vmmanager.blurb, href: INFO.vmmanager.links[0][1], panel: () => openInfo('vmmanager') });
    B.done();
  }

  /* ================================================================ logsutra: rough logs in, three neat stacks out == */
  {
    const B = building(G, { id: 'logsutra', name: 'logsutra', x: X, z: 34.7, yaw: PI / 2, w: W, d: D, wall: T.lilac, accent: T.terracotta, floors: 2, fin: 'left', door: { x: -.9, w: 3 }, left: [{ x: 2.9, w: 1.9, y0: 1, y1: 3.2 }] });
    const HUE = mix(T.terracotta, '#93705f', .4), g = B.in, bw = B.room.z0 + .01, bz = -3.1, BY = .92, KIND = ['apache', 'hadoop', 'openssh'], COL = ['#cf8248', '#d8b04e', '#6d9bb5'], LX = [-.05, 1.45, 2.95], hx = -3.35, gx = -1.6, EX = 3.75; hedge(B.g, 3.2, D / 2 + .5, 2.6, 0, { bloom: '#c9a0d8' }); hedge(B.g, 5.35, D / 2 - .7, .72); rear(B, 'logsutra', 2);

    // the hopper, on four legs, with the next few logs showing
    const log = (q, x, y, z, i, o = {}) => { q.part('cyllog', .36, .95, .36, i % 2 ? '#8f6c48' : '#a5805a', x, y, z, { rx: PI / 2, mat: 'bark', ...o }); };
    g.part('vhop', 1.95, 1.7, 1.95, HUE, hx, 2.35, bz, mt('gloss')); g.part('vtorus', 2.12, 2.12, .16, T.brass, hx, 3.16, bz, mt('metal', { rx: PI / 2 })); g.cyl(.3, .16, T.dark, hx, 1.5, bz, mt('metal')); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(.045, 2.3, T.dark, hx + a * .78, 1.15, bz + b * .78, mt('metal')); for (const s of [-1, 1]) { g.box(1.6, .07, .07, T.dark, hx, 1.9, bz + s * .78, mt('metal')); g.box(.07, .07, 1.6, T.dark, hx + s * .78, 1.9, bz, mt('metal')); }
    [[-.42, 3.18, -.1, .3], [.02, 3.24, .12, -.2], [.44, 3.17, -.05, .5], [-.2, 3.46, .05, 1.1], [.24, 3.48, -.02, .1]].forEach(([x, y, z, r], i) => { log(g, hx + x, y, bz + z, i, { ry: r }); g.cyl(.145, .965, '#dcb888', hx + x, y, bz + z, mt('wood', { rx: PI / 2, ry: r })); }); block(g, hx, bz, 1.8, 1.7, 0, 5);

    // the belt, and the gate it runs through
    const L0 = hx - .75, bl = EX - L0, bc = (EX + L0) / 2; g.box(bl, .1, .96, '#4a4d4c', bc, BY - .05, bz, mt('rubber')); for (const s of [-1, 1]) { g.soft(bl + .3, .2, .1, T.trim, bc, BY - .04, bz + s * .54, mt('paint', { round: .5 })); g.box(bl + .2, .03, .02, T.terracotta, bc, BY - .04, bz + s * .6, mt('paint')); } for (const x of [L0, EX]) g.cyl(.12, 1, T.steel, x, BY - .08, bz, mt('metal', { rx: PI / 2 }));
    for (let x = L0 + .4; x < EX; x += 1.5) { for (const s of [-1, 1]) g.box(.09, BY - .12, .09, T.dark, x, (BY - .12) / 2, bz + s * .44, mt('metal')); g.box(.06, .06, .9, T.dark, x, .25, bz, mt('metal')); } block(g, bc, bz, bl + .3, 1.15, 0, 3);
    { const q = g.group(gx, 0, bz); for (const s of [-1, 1]) q.soft(1.05, 2.05, .3, HUE, 0, 1.02, s * .72, mt('stucco', { round: .35 })); q.soft(1.05, .62, 1.74, HUE, 0, 1.92, 0, mt('stucco', { round: .35 })); q.soft(1.15, .1, 1.84, T.trim, 0, 2.25, 0, mt('stucco', { round: .4 })); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) q.box(.02, .7, .19, '#2f2b29', s * .46, 1.33, -.42 + i * .21, mt('rubber')); q.box(.72, .82, .02, T.trim, 0, 1.12, .875, mt('paint')); q.text('parse\nmask\ndrain', { size: .2, px: 48, color: '#6b3322', y: 1.12, z: .89 }); }
    // three stacks: a lift each, a name on the front, and the name again above the belt
    KIND.forEach((t, i) => { const x = LX[i], z = -1.55; g.box(1.3, .3, 1.24, T.trim, x, .15, z, mt('stucco', { solid: { ghost: true, y1: 3.1 } })); g.box(1.34, .05, 1.28, COL[i], x, .28, z, mt('paint')); g.box(1.12, .02, 1.06, '#38332f', x, .307, z, mt('flat')); g.text(t, { size: .2, px: 52, color: '#4a3a30', x, y: .14, z: z + .626 }); const s = g.group(x, 0, -2.42); s.box(.98, .05, .5, T.steel, 0, .8, 0, mt('metal', { rx: .42 })); for (const e of [-1, 1]) s.box(.04, .12, .52, COL[i], e * .49, .84, 0, mt('paint', { rx: .42 })); });
    { const x = 4.12; g.box(.6, .5, .8, '#a8a196', x, .25, bz, mt('paint', { solid: { ghost: true } })); g.box(.52, .02, .72, '#38332f', x, .5, bz, mt('flat')); g.text('the rest', { size: .13, px: 48, color: '#3b3228', x, y: .26, z: bz + .405 }); }

    // what is happening to the line, in words
    const LINES = [
      ['apache', '[error] [client 10.0.0.7] file does not exist: /favicon.ico', '[error] [client <*>] file does not exist: <*>'], ['hadoop', 'progress of taskattempt_0014 is : 0.43', 'progress of <*> is : <*>'], ['openssh', 'failed password for root from 10.0.0.9 port 4181 ssh2', 'failed password for <*> from <*> port <*> ssh2'],
      ['no format it knows', 'hello, is this thing on', 'hello, is this thing on']]; let cur = 2;
    const scr = dim(display(g, 1.75, 3, bw, 0, 5.4, 1.62, 512, 154, (c, w, h) => { const [k, a, b] = LINES[cur]; c.fillStyle = '#2b2530'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.fillStyle = cur < 3 ? COL[cur] : '#b8b0a4'; c.font = '900 23px ' + FONT; c.fillText(k, 24, 30); c.fillRect(24, 50, w - 48, 2); c.font = '400 16px ' + FONT; c.fillStyle = '#a99db0'; c.fillText('in', 24, 80); c.fillText('out', 24, 120); c.font = '700 16px ' + FONT; c.fillStyle = '#e9e0ea'; c.fillText(a, 66, 80, w - 86); let x = 66; for (const s of b.split(/(<\*>)/)) { c.fillStyle = s === '<*>' ? '#f2b27c' : '#fff6e2'; c.fillText(s, x, 120); x += c.measureText(s).width; } }));

    // ---- what moves: logs that go in, planks that come out, and three stacks that ship when they are full
    const m = B.moving(12), R = rng(7), items = Array.from({ length: 4 }, (_, i) => { const q = m.group(hx, 0, bz); log(q, 0, 0, 0, i); q.cyl(.145, .965, '#dcb888', 0, 0, 0, { rx: PI / 2, mat: 'wood' }); const p = m.group(0, 0, 0); p.box(.33, .1, .96, COL[0], 0, 0, 0, { mat: 'wood' }); q.visible = p.visible = false; return { q, p, on: false, t: 0, k: 0 }; });
    const PER = 3, FULL = 12, lifts = KIND.map((_, i) => { const q = m.group(LX[i], .32, -1.55); q.box(1.1, .05, 1.04, T.wood2, 0, .025, 0, { mat: 'wood' }); const l = Array.from({ length: FULL }, (_, n) => { const p = q.box(.335, .1, .96 - (n * 7 % 3) * .02, mix(COL[i], '#ffffff', (n * 5 % 4) * .05), -.36 + (n % PER) * .36, .105 + Math.floor(n / PER) * .108, 0, { mat: 'wood', ry: Math.sin(n * 3.1 + i) * .018 }); p.visible = false; return p; }); return { q, l, n: [7, 5, 9][i], sink: 0 }; }); const show = (s) => s.l.forEach((p, n) => { p.visible = n < s.n; }); lifts.forEach(show);
    let wait = .4, turn = 0; const queue = []; const slot = (s) => [-.36 + (s.n % PER) * .36, .32 + .105 + Math.floor(s.n / PER) * .108], lerp = (a, b, k) => a + (b - a) * k, V = 1.25;
    const feed = (k) => { const it = items.find((i) => !i.on); if (!it) return false; it.on = true; it.t = 0; it.k = k; it.said = false; it.p.parts[0].c = hex(k < 3 ? COL[k] : '#b0a89a'); return true; };
    tick(B, m, (dt) => {
      wait -= dt; if (wait <= 0 && feed(queue.length ? queue[0] : [2, 0, 1, 0, 2, 1][turn % 6])) { if (queue.length) { queue.shift(); wait = 6; } else { turn++; wait = 2.9; } if (G.inside === B) say('thud', .12, 1.4); }
      const tg = .35 + (gx - hx) / V;
      for (const it of items) {
        if (!it.on) continue; it.t += dt; const t = it.t, q = it.q, p = it.p, belt = BY + .19; q.visible = t < tg; p.visible = t >= tg;
        if (t < .35) { q.y = lerp(1.5, belt, (t / .35) ** 2); q.x = hx; q.rz = 0; } else if (t < tg) { q.x = hx + (t - .35) * V; q.y = belt; q.rz = -(t - .35) * V / .18 * .35; }
        else {
          if (!it.said) { it.said = true; cur = it.k; scr.repaint(); if (G.inside === B) say('place', .25, 1.1); } const s = lifts[it.k], end = it.k < 3 ? LX[it.k] : EX - .05, tl = (end - gx) / V, a = t - tg; p.rx = p.rz = 0; p.z = bz;
          if (a < tl) { p.x = gx + a * V; p.y = BY + .055; } else if (it.k < 3) { const [sx, sy] = slot(s), f = up((a - tl) / .8), e = ease(f); p.x = lerp(end, LX[it.k] + sx, ease(f * 1.4)); p.z = lerp(bz, -1.55, e); p.y = lerp(BY + .055, sy, f * f) + Math.sin(f * PI) * .16; p.rx = Math.sin(f * PI) * .38; if (f >= 1) { it.on = false; p.visible = false; s.n++; show(s); if (G.inside === B) say('land', .14, 1.5); } } else { const f = up((a - tl) / .55); p.x = lerp(end, 4.12, f); p.y = lerp(BY + .055, .42, f * f); p.rz = -f * 1.1; if (f >= 1) { it.on = false; p.visible = false; } }
        }
      }
      for (const [i, s] of lifts.entries()) { if (s.n >= FULL || s.sink) { if (!s.sink && items.some((it) => it.on && it.k === i && it.said)) continue; s.sink += dt / 2.2; const f = s.sink; if (f < .5) s.q.y = .32 - ease(f * 2) * .62; else { if (s.n) { s.n = 0; show(s); } s.q.y = -.3 + ease(f * 2 - 1) * .62; } if (f >= 1) { s.sink = 0; s.q.y = .32; } } }
    });
    const send = (k) => { queue.push(k); wait = Math.min(wait, .5); say('slide', .4); G.ui.toast(k < 3 ? 'one ' + KIND[k] + ' line, on its way.' : 'it fits nothing, so it takes the generic path. nothing is dropped.'); };
    B.spot({ x: .3, z: .45, label: 'read about logsutra', use: () => openInfo('logsutra'), look: [.75, -1], dot: 1.35, r: 1.8 });
    B.spot({ x: -2.7, z: -1.15, label: 'send a line in', kind: 'use', look: [hx + .4, bz + .9], dot: 1.75, r: 1.5, use: () => { say('pop'); G.ui.dialog({ name: 'the hopper', lines: ['raw lines go in here. what would you like to log?'], choices: [...KIND.map((t, i) => ({ label: 'an ' + t + ' line', fn: () => send(i) })), { label: 'something it has never seen', fn: () => send(3) }].map((c, i) => i === 1 ? { ...c, label: 'a hadoop line' } : c) }); } });
    desk(g, 3.15, 1.9, -PI / 2, 2.8, T.wood); B.person({ x: 4.05, z: 1.9, ry: -PI / 2, name: 'the foreman', hair: '#1f1b1a', skin: '#94603f', lines: [
      ['raw log lines go in at the top. templates and fields come out at the front.', 'it sits between the shippers and loki.'],
      ['a 24-hour hackathon, three people.', 'dharun wrote the core and the infrastructure. sai sri vathsa and vijay did the ai features and the web app.'],
      ['the live model client isn\'t connected yet. those answers are canned for now.', 'better to say so than to paint a door on it.']] });
    for (const z of [1.3, 2.5]) pendant(g, 3.15, 2.75, z, B.room.h, T.brass, .26); plant(g, -4.15, 1.1, 1); rug(g, -.9, 1.9, 2.9, 1.9, T.terracotta);
    B.downlights([[-3, 2.4], [-.6, 2.4], [2.2, 2.6], [-3, -.6], [0, -.4], [3, -.6]]); B.lamp(-.9, 3.3, 2.2); B.lamp(1.2, 3.3, -1.5, 9, 2.6); B.lamp(-2.8, 3.3, -1.2, 8, 2);
    B.landmark({ blurb: INFO.logsutra.blurb, href: INFO.logsutra.links[0][1], panel: () => openInfo('logsutra') });
    B.done();
  }
}
