/* workshops.js: the street the projects live on, and its east side: the clearing engine,
   the market analyst and the data platform. the west side is in workshops-west.js.
   one thing per room, big enough to read from the door, and a brass button that makes it move. */
import { building, desk, sofa, plinth, display, framed, plant, rug, pave, hedge, palm, pane, block, letters, mix, mt, T } from './deco.js';
import tools, { INFO, WRITING, PI, GY } from './village.js';
import { benchModel } from './gw-kit.js';
import { clamp } from './engine.js';

const NIGHT = '#1f2a30', SOFT = '#9fb2b3', PAPER = '#fff3dc';
const face = (c, weight, px) => { c.font = weight + ' ' + px + 'px Merriweather, Georgia, serif'; };
const say = (c, s, x, y, weight, px, col, align = 'left') => { face(c, weight, px); c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };

export default function install(G) {
  const { S, openInfo, openPost } = tools(G), EAST = -PI / 2;
  const landmark = (B, id, blurb) => B.landmark({ name: INFO[id].title, blurb, href: INFO[id].links[0][1], panel: () => openInfo(id) });
  /* a waist-high post with a big round button. pressing it moves the exhibit next to it. returns press() */
  function button(B, x, z, ry, c) {
    const q = B.in.group(x, 0, z, ry); q.cyl(.24, .05, T.dark, 0, .025, 0, mt('metal')); q.cyl(.1, .9, T.trim, 0, .48, 0, mt('stucco', { solid: { r: .2, ghost: true } })); q.part('cyl', .5, .09, .5, T.brass, 0, .98, .02, mt('metal', { rx: .38 }));
    const m = B.moving(3), k = m.group(x, 0, z, ry), a = k.group(0, .98, .02); a.rx = .38; const b = a.cyl(.15, .09, c, 0, .08, 0, mt('gloss')); let t = 0;
    G.on('update', (dt) => { if (t > 0) { t = Math.max(0, t - dt * 3); b.set({ y: .08 - Math.sin(t * PI) * .05 }); } }); return () => { t = 1; G.audio.play('click', { v: .6, p: .8 }); };
  }

  street(); clearing(); analyst(); ledgers();

  /* ================================================================ the street == */
  function street() {
    const g = new G.Group(24, GY, 24, 0), warm = { c: '#e3c9ae', c2: '#b9a58c', s: 1.6 };
    for (const s of [-1, 1]) pave(g, s < 0 ? -5.1 : 2.75, s < 0 ? -2.75 : 5.1, -15.6, 15.8, { s: 2.35 }); pave(g, -2.5, 2.5, -15.6, 15.8, warm);
    pave(g, -12.4, 2.5, -19.6, -16.1);                                     // from the plaza to the corner
    for (const s of [-1, 1]) {
      for (const [z, h] of [[-5.35, 8.6], [5.35, 9.4]]) { palm(g, s * 3.55, z + s * .15, h + s * .3, .05); for (let i = 0; i < 7; i++) { const a = i * .9; g.part('tuft', .5, .45, .5, ['#6f9a4a', '#7a9d48', '#e8a08c'][i % 3], s * 3.55 + Math.sin(a) * .42, .28, z + s * .15 + Math.cos(a) * .42, { ry: a, sway: .02, leaf: i % 3 === 2 ? 'flower' : 'fern' }); } g.cyl(.72, .16, T.sill, s * 3.55, .1, z + s * .15, mt('concrete')); g.cyl(.62, .05, T.soil, s * 3.55, .17, z + s * .15, mt('soil')); hedge(g, s * 4.72, z, 2, PI / 2, { bloom: '#e58fb0' }); }
      hedge(g, s * 4.2, 15.6, 2.6, 0); const b = benchModel(g, s * 4.2, .06, 14.7, PI, 1.9); block(b, 0, 0, 1.8, .5, GY, GY + .5);
      for (const z of [-15.1, -3.4, 7.3]) post(g, s * 3.35, z);
    }
    // the name of the street, low and beside the way in
    const q = g.group(4.5, 0, -16.75, -2.5); q.soft(3, 1.3, .3, mix(T.teal, '#1f1c1a', .5), 0, 1.12, 0, mt('stucco', { round: .35, solid: { ghost: true } })); q.box(2.7, .5, .22, T.trim, 0, .28, 0, mt('stucco')); q.box(3.2, .12, .56, T.sill, 0, .06, 0, mt('concrete')); q.box(2.44, .035, .02, T.brass, 0, .92, .158, mt('metal')); q.text('the workshops', { size: .4, px: 60, color: '#fff3dc', y: 1.28, z: .16, glow: 1, e: .1 });
    S.addStatic(g);
  }
  /* a slim lamp post: one stem, one ring, one globe */
  function post(g, x, z) {
    g.cyl(.17, .3, T.dark, x, .2, z, mt('metal')); g.cyl(.05, 3.5, T.dark, x, 1.9, z, mt('metal', { solid: { r: .12, ghost: true } })); g.cyl(.13, .06, T.brass, x, 3.62, z, mt('metal')); g.sphere(.24, '#fff0cf', x, 3.86, z, mt('flat', { glow: 1, e: .12 })); g.cyl(.12, .05, T.dark, x, 4.11, z, mt('metal'));
    S.lights.push({ x: g.x + x, y: GY + 3.7, z: g.z + z, r: 12, i: 1.35, c: '#ffd9a0' });
  }

  /* ================================================================ open clearing engine ==
     every trade lands on the scale twice, once for each side, so it always comes back to zero */
  function clearing() {
    const B = building(G, { id: 'open-clearing-engine', name: 'clearing engine', x: 34.3, z: 13.3, yaw: EAST, w: 9.8, d: 10, wall: T.shell, accent: T.teal, floors: 2, fin: 'left', short: 'clearing', left: 'windows' });
    const g = B.in, back = B.room.z0 + .01, C = { x: 0, z: -3.2 }, H = .62;
    plinth(g, C.x, C.z, 1.9, 1.15, { h: H }); g.text('it settles back to zero', { size: .13, px: 44, color: '#4a3f36', x: C.x, y: .33, z: C.z + .582 });
    // the column stays, the beam and the pans move
    const br = mt('metal'); g.cyl(.36, .07, T.brass, C.x, H + .035, C.z, br); g.cyl(.25, .07, T.brass, C.x, H + .1, C.z, br); g.part('cylvase', .3, .4, .3, T.brass, C.x, H + .32, C.z, br); g.cyl(.055, 2.05, T.brass, C.x, H + 1.2, C.z, br); g.sphere(.1, T.brass, C.x, H + 1.35, C.z, br); g.sphere(.13, T.brass, C.x, H + 2.28, C.z, br); g.cyl(.03, .3, T.brass, C.x, H + 2.45, C.z, br); g.sphere(.055, T.brass, C.x, H + 2.62, C.z, br);
    const m = B.moving(5), beam = m.group(C.x, H + 2.28, C.z), ARM = 1.1; for (const s of [-1, 1]) { beam.cone(.075, ARM, T.brass, s * ARM / 2, 0, 0, { rz: s * -PI / 2, mat: 'metal' }); beam.cyl(.028, ARM, T.brass, s * ARM / 2, 0, 0, { rz: PI / 2, mat: 'metal' }); beam.sphere(.06, T.brass, s * ARM, 0, 0, br); }
    beam.cyl(.09, .3, T.brass, 0, 0, 0, { rx: PI / 2, mat: 'metal' }); beam.cone(.035, .62, '#a8553a', 0, -.42, .13, { rx: PI, mat: 'paint' });
    const TR = [['a', 'b', 100, T.teal], ['b', 'c', 70, '#d08a5c'], ['c', 'a', 40, '#7d6190']], pans = [-1, 1].map((s) => {
      const p = beam.group(s * ARM, 0, 0); for (let i = 0; i < 3; i++) { const q = p.group(0, 0, 0, i * 2.094 + .5); q.cyl(.009, 1.17, '#a58548', 0, -.56, .2, { rx: -.35, mat: 'metal' }); }
      p.part('vdome', .86, .16, .86, T.brass, 0, -1.17, 0, { rx: PI, mat: 'metal' }); p.cyl(.42, .02, '#b8934a', 0, -1.085, 0, br); p.part('vtorus', .88, .88, .05, '#d9b870', 0, -1.09, 0, { rx: PI / 2, mat: 'metal' });
      p.w3 = TR.map(([, , n, c], i) => { const r = .085 + n * .0011, h = .13 + n * .0017, q = p.group([-.17, .16, .0][i], -1.075, [.1, .13, -.19][i]); q.cyl(r, h, c, 0, h / 2, 0, mt('gloss')); q.cyl(r * .5, .05, c, 0, h + .02, 0, mt('gloss')); q.sphere(r * .42, T.brass, 0, h + .07, 0, br); q.home = -1.075; return q; }); return p;
    });
    // two screens beside it: what was owed, and what is left to pay
    let n = 3; const sums = () => { const l = TR.slice(0, n), b = { a: 0, b: 0, c: 0 }; for (const [f, t, v] of l) { b[f] -= v; b[t] += v; } return { l, b, gross: l.reduce((s, q) => s + q[2], 0), pay: Object.values(b).reduce((s, v) => s + Math.max(0, v), 0) }; };
    const screen = (x, title, big, rows, col) => display(g, x, 2.3, back, 0, 2.45, 2.25, 392, 360, (c, w, h) => { c.fillStyle = NIGHT; c.fillRect(0, 0, w, h); say(c, title, 44, 56, 700, 28, SOFT); say(c, String(big()), 40, 176, 900, 118, col); rows().forEach((r, i) => say(c, r, 44, 238 + i * 42, 700, 27, PAPER)); });
    const left = screen(-3.2, 'gross', () => sums().gross, () => sums().l.map(([f, t, v]) => f + ' owes ' + t + ' ' + v), PAPER);
    const right = screen(3.2, 'payable', () => sums().pay, () => Object.entries(sums().b).filter(([, v]) => v).map(([k, v]) => k + (v < 0 ? ' pays ' : ' gets ') + Math.abs(v)), '#ffc98a');
    letters(g, 'every trade lands twice', 0, 3.72, back, 0, .3, '#3f6a68');
    // the counter on the left, somewhere to wait on the right
    desk(g, -3.05, .7, PI / 2, 2.8); B.person({ x: -3.95, z: .7, ry: PI / 2, name: 'the clearing desk', hair: '#3a2f2a', lines: [
      ['i stand between the two sides of every trade.', 'if one of them doesn\'t pay, that\'s my problem. that is the whole job.'], ['a owes b 100. b owes c 70. c owes a 40.', 'that\'s 210 on paper. after netting, only 60 has to move.'], ['this is for research and learning. it is not a live clearing service.', 'so please don\'t hand me money.']] });
    sofa(g, 4.1, .9, EAST, 2.3, T.terracotta); rug(g, 3, .9, 2.4, 3.2, T.teal); plant(g, 4.1, 3.5, 1.1); plant(g, -4.1, 3.5, 1);
    framed(g, B.room.x1 - .01, 2.3, .9, EAST, 1.35, 1.7, 270, 340, (c, w, h) => { c.fillStyle = '#f6eedd'; c.fillRect(0, 0, w, h); ['novation', 'position keeping', 'netting', 'settlement'].forEach((t, i) => { const y = 66 + i * 70; c.fillStyle = [T.teal, '#d08a5c', '#7d6190', T.gold][i]; c.beginPath(); c.arc(40, y - 8, 9, 0, 7); c.fill(); if (i < 3) c.fillRect(39, y + 6, 2, 42); say(c, t, 64, y, 700, 23, '#3b3530'); }); }, { lamp: true });
    B.downlights([[-2.9, -3], [0, -3.3], [2.9, -3], [-2.8, .8], [0, 1.4], [2.8, .8]]); B.lamp(0, 3.3, -1.5, 9, 2.6); B.lamp(0, 3.3, 2.6, 8, 2);

    let tilt = 0, vel = 0, k = 0, busy = 0, idle = 0, L = 210, R = 210; const drop = (q, t) => { q.y = q.home + Math.max(0, 1 - t / .3) ** 2 * .75; };
    function trade() { if (busy) return; idle = 0; if (n === 3) { n = 0; L = R = 0; } k = n; n++; busy = .001; left.repaint(); right.repaint(); }
    const press = button(B, -1.7, -2.1, 0, T.teal);
    B.spot({ x: .8, z: -1.7, r: 1.6, look: [C.x, C.z], dot: 2.05, label: 'read about open clearing engine', use: () => openInfo('open-clearing-engine') });
    B.spot({ x: -1.5, z: -1.3, r: 1.4, look: [-1.7, -2.1], dot: 1.45, kind: 'use', label: 'send a trade through', use: () => { press(); trade(); } });
    landmark(B, 'open-clearing-engine', 'a clearing house, with a brass scale that settles back to zero.'); B.done();
    G.on('update', (dt) => {
      if (G.inside !== B) return; idle += dt; if (idle > 11 && !busy) trade();
      if (busy) { const was = busy; busy += dt; if (was < .3 && busy >= .3) { L += TR[k][2]; G.audio.play('place', { v: .5, p: .9 }); } if (was < 1.7 && busy >= 1.7) { R += TR[k][2]; G.audio.play('place', { v: .5, p: 1.1 }); } if (busy > 2.6) busy = 0; }
      pans[0].w3.forEach((q, i) => { q.visible = i < n; drop(q, busy && i === k ? busy : 1); }); pans[1].w3.forEach((q, i) => { q.visible = i < n && !(busy && i === k && busy < 1.4); drop(q, busy && i === k ? busy - 1.4 : 1); });
      vel += ((clamp((L - R) / 100, -1, 1) * .24 - tilt) * 26 - vel * 2.6) * dt; tilt += vel * dt; beam.rz = tilt; pans[0].rz = pans[1].rz = -tilt;
    });
    pans.forEach((p) => p.w3.forEach((q) => { q.visible = true; }));
  }

  /* ================================================================ indie market analyst ==
     a wall of candles, and a glass that goes looking along it */
  function analyst() {
    const B = building(G, { id: 'indie-market-analyst', name: 'indie market analyst', x: 34.3, z: 24, yaw: EAST, w: 9.8, d: 10, wall: T.butter, accent: T.plum, floors: 1, door: { x: 1 } });
    const g = B.in, back = B.room.z0, UP = '#8fc07e', DN = '#d9785f', N = 24, X = (i) => (i - (N - 1) / 2) * .335, CY = 2.2, W = 8.3, HH = 3.1;
    // the same made-up walk every time
    const D = []; { let y = .3, s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < N; i++) { const o = y; y = clamp(y + (r() - .44) * .3, .14, .86); D.push({ o, c: y, hi: Math.min(.97, Math.max(o, y) + .03 + r() * .08), lo: Math.max(.03, Math.min(o, y) - .03 - r() * .08) }); } } const Y = (v) => CY + (v - .5) * 2.6;
    g.box(W + .12, HH + .12, .08, T.frame, 0, CY, back + .04, mt('wood')); g.box(W, HH, .08, '#2a2733', 0, CY, back + .06, mt('paint')); for (let i = 1; i < 6; i++) g.box(W - .3, .012, .02, '#5a5468', 0, CY - HH / 2 + i * HH / 6, back + .105, mt('flat'));
    D.forEach((d, i) => { const c = d.c > d.o ? UP : DN, h = Math.max(.05, Math.abs(d.c - d.o) * 2.6); g.box(.2, h, .1, c, X(i), (Y(d.o) + Y(d.c)) / 2, back + .15, mt('flat', { e: .12 })); g.box(.03, Y(d.hi) - Y(d.lo), .03, c, X(i), (Y(d.hi) + Y(d.lo)) / 2, back + .13, mt('flat', { e: .12 })); });
    // the rail, and the glass standing on it
    const RZ = back + .95; g.box(7.6, .1, .34, T.dark, 0, .05, RZ, mt('paint')); for (const s of [-1, 1]) { g.cyl(.028, 7.5, T.brass, 0, .14, RZ + s * .1, { rz: PI / 2, mat: 'metal' }); g.box(.14, .26, .4, T.brass, s * 3.8, .13, RZ, mt('metal')); } block(g, 0, RZ, 7.7, .6, GY, GY + 1.2);
    const m = B.moving(4), RR = .98, LY = 2.28, lens = m.group(0, 0, RZ); lens.soft(.62, .2, .44, T.plum, 0, .24, 0, mt('gloss', { round: .5 })); lens.part('cylvase', .24, .32, .24, T.brass, 0, .46, 0, mt('metal')); lens.cyl(.09, .66, T.wood2, 0, .84, 0, mt('wood')); lens.cyl(.11, .1, T.brass, 0, 1.2, 0, mt('metal')); lens.part('vtorus', RR * 2 + .26, RR * 2 + .26, .2, T.brass, 0, LY, 0, mt('metal')); lens.cyl(RR + .03, .04, '#bccbc8', 0, LY, 0, { rx: PI / 2, mat: 'flat' });
    const pool = Array.from({ length: 6 }, () => ({ b: lens.box(.36, 1, .06, UP, 0, LY, .05, mt('flat')), w: lens.box(.045, 1, .03, UP, 0, LY, .04, mt('flat')) }));
    function look(lx) {       // what the glass shows: the candles behind it, bigger, cut to the circle
      lens.x = lx; const f = clamp(lx / .335 + (N - 1) / 2, 0, N - 1), i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1), mid = (d) => (d.o + d.c) / 2, cy = mid(D[i0]) + (mid(D[i1]) - mid(D[i0])) * (f - i0), K = 1.8; let j = 0;
      for (let i = 0; i < N && j < pool.length; i++) { const x = (X(i) - lx) * K; if (Math.abs(x) > RR - .1) continue; const d = D[i], p = pool[j++], c = d.c > d.o ? '#5f9a52' : '#c4573f', ch = Math.sqrt(Math.max(.01, RR * RR - (Math.abs(x) + .18) ** 2)) - .03, v = (q) => clamp((q - cy) * 2.6 * K, -ch, ch), a = v(Math.max(d.o, d.c)), b = v(Math.min(d.o, d.c)), e = v(d.hi), l = v(d.lo), w = Math.min(.36, (RR - Math.abs(x)) * 2 - .04); p.b.set({ x, y: LY + (a + b) / 2, h: Math.max(.03, a - b), w, c, visible: w > .14 && a - b > .01 }); p.w.set({ x, y: LY + (e + l) / 2, h: Math.max(.03, e - l), c, visible: w > .14 }); }
      for (; j < pool.length; j++) pool[j].b.visible = pool[j].w.visible = false;
    }
    look(-1.6);
    // the till receipt on the right: one trade, before and after the charges. the numbers are worked by hand on the project's page
    const LINES = [['brokerage', '3.00'], ['stt', '1.25'], ['exchange charges', '0.31'], ['sebi fees', '0.01'], ['stamp duty', '0.15'], ['gst', '0.60']]; let shown = 6, t = 9;
    const q = g.group(B.room.x1 - .01, 0, -.5, EAST); q.soft(2.15, .42, .4, T.plum, 0, 3.78, .2, mt('gloss', { round: .5 })); q.box(1.86, .05, .06, T.dark, 0, 3.56, .28, mt('metal')); q.box(1.84, 3.2, .02, '#d9cfbd', 0, 1.95, .02, mt('stucco'));
    const slip = q.paint(290, 500, (c, w, h) => {
      const len = [222, 250, 280, 310, 340, 370, 500][shown] ; c.clearRect(0, 0, w, h); c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, len - 8); for (let i = 0; i < 18; i++) c.lineTo(w - (i + .5) * w / 18, len - (i % 2 ? 8 : 0)); c.lineTo(0, len - 8); c.fill();
      say(c, 'one trade', 22, 44, 900, 29, '#3b3530'); say(c, 'buy 10 at ₹500.00', 22, 80, 700, 19, '#6f675e'); say(c, 'sell at ₹500.50, intraday', 22, 106, 700, 19, '#6f675e'); c.fillStyle = '#d5cab7'; c.fillRect(22, 126, w - 44, 2); say(c, 'profit', 22, 166, 700, 25, '#3b3530'); say(c, '₹5.00', w - 22, 166, 900, 27, '#4d8a45', 'right'); say(c, 'charges', 22, 206, 700, 19, '#6f675e');
      LINES.slice(0, shown).forEach(([a, b], i) => { const y = 238 + i * 30; say(c, a, 22, y, 700, 19, '#3b3530'); say(c, b, w - 22, y, 700, 19, '#3b3530', 'right'); });
      if (shown === 6) { c.fillStyle = '#d5cab7'; c.fillRect(22, 408, w - 44, 2); say(c, 'left', 22, 456, 900, 28, '#3b3530'); say(c, '−₹0.32', w - 22, 456, 900, 32, '#b5472f', 'right'); }
    }, { w: 1.8, h: 3.1, y: 1.98, z: .045, e: .12, glow: .3 });
    const costs = WRITING.find((w) => w[0] === 'costs');
    desk(g, -3.05, .5, PI / 2, 2.8); B.person({ x: -3.95, z: .5, ry: PI / 2, name: 'the analyst', hair: '#5a4030', skin: '#c08a62', lines: [
      ['not investment advice.', 'that\'s how we say hello here.'], ['it runs on your own machine. nse and bse.', 'the deterministic parts work without any llm key.'], ['the scanner has seven modes. one is for weekend planning.', 'the market is closed then. it can\'t hurt you.']] });
    plant(g, -4.05, 3.4, 1.15); plant(g, 4.1, 3.6, 1); B.downlights([[-3, -2.9], [0, -2.9], [3, -2.9], [-2.6, .6], [.8, 1], [3.2, .6]]); B.lamp(0, 3.3, -2, 9, 2.6); B.lamp(.4, 3.3, 2.4, 8, 2);
    B.spot({ x: 0, z: -2.3, r: 1.9, look: [0, RZ], dot: 1.4, label: 'read about indie market analyst', use: () => openInfo('indie-market-analyst') });
    B.spot({ x: 3, z: -.5, r: 1.6, look: [4.45, .85], dot: 1.5, kind: 'use', label: 'see what costs do', use: () => { if (t > 5 && t < 14) return openPost(costs); if (t <= 5) return; shown = 0; t = 0; slip.repaint(); G.audio.play('click', { v: .5 }); } });
    landmark(B, 'indie-market-analyst', 'a wall of candles and a very large magnifying glass.'); B.done(); let p = 0; t = 99;
    G.on('update', (dt) => {
      if (G.inside !== B) return; p += dt * .24; look(Math.sin(p) * 2.55); t += dt;
      if (shown < 6 && t > .7 + shown * .55) { shown++; slip.repaint(); G.audio.play(shown === 6 ? 'coin' : 'tick', { v: .5, p: shown === 6 ? .7 : 1 }); if (shown === 6) G.ui.toast('a backtest that ignores costs is fiction. press again to read why', { ms: 5000 }); }
    });
  }

  /* ================================================================ alternative data platform ==
     three cabinets, each a step taller than the last. a ledger goes from raw to normalised to gold */
  function ledgers() {
    const B = building(G, { id: 'alt-data-platform', name: 'alternative data', x: 34.3, z: 34.7, yaw: EAST, w: 9.8, d: 10, wall: T.sky, accent: T.rust, floors: 2, fin: 'right', short: 'ledgers', door: { x: -.9 }, right: 'windows' });
    const g = B.in, back = B.room.z0, z = back + .62, wd = mt('wood');
    const K = [{ x: -3.05, h: 1.9, rows: 3, n: 'bronze', s: 'raw', c: '#c98a5a', l: ['#b8713f', '#8d5530', '#d0935e', '#a37a58', '#7a4a30'] }, { x: 0, h: 2.4, rows: 4, n: 'silver', s: 'normalised', c: '#c3ccd0', l: ['#b4bfc5', '#a3b0b8', '#c3ccd0'] }, { x: 3.05, h: 2.9, rows: 5, n: 'gold', s: 'as of that day', c: '#e0b957', l: ['#d9ab3f', '#e2b850'] }];
    const rnd = (a) => { const v = Math.sin(a * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (const k of K) {
      const W = 2.65, q = g.group(k.x, 0, z); q.box(W, .16, .9, T.dark, 0, .08, 0, mt('paint')); q.box(W + .04, .07, .96, mix(k.c, '#ffffff', .1), 0, .18, 0, mt('metal')); block(q, 0, 0, W, .95, GY, GY + k.h); q.box(W, k.h - .2, .06, '#4d3828', 0, .2 + (k.h - .2) / 2, -.42, wd); for (const s of [-1, 1]) q.box(.08, k.h - .2, .86, T.wood2, s * (W / 2 - .04), .2 + (k.h - .2) / 2, 0, wd);
      const top = k.h - .42, rh = (top - .22) / k.rows; for (let r = 0; r < k.rows; r++) {
        const y = .22 + r * rh; if (r) q.box(W - .16, .045, .84, T.wood2, 0, y, 0, wd); let x = -W / 2 + .11, i = 0; const raw = k.n === 'bronze'; while (x < W / 2 - .2) { const s = k.x * 31 + r * 17 + i++, tw = raw ? .1 + rnd(s) * .1 : k.n === 'silver' ? .125 : .15, hh = rh * (raw ? .55 + rnd(s + .4) * .3 : .8); if (x + tw > W / 2 - .09) break; if (!(raw && rnd(s + .7) < .13)) { const c = k.l[Math.floor(rnd(s + .2) * k.l.length)]; q.box(tw - .012, hh, .5, c, x + tw / 2, y + .025 + hh / 2, .1, mt(raw ? 'fabric' : 'gloss', { rz: raw && rnd(s + .9) < .2 ? .1 : 0 })); if (!raw || rnd(s + .6) < .4) q.box(tw - .03, .07, .01, '#fbf3df', x + tw / 2, y + hh * (raw ? .3 + rnd(s + .1) * .5 : .72), .356, mt('paint')); } x += tw; }
      }
      q.box(W, .4, .92, k.c, 0, k.h - .2, 0, mt('paint')); q.text(k.n, { size: .26, px: 56, color: '#33261a', x: -W / 2 + .62, y: k.h - .2, z: .468 }); q.text(k.s, { size: .17, px: 48, weight: 700, color: '#33261a', x: W / 2 - .72, y: k.h - .21, z: .468 });
      // the glass on top, open to the sky so a ledger can get in
      q.box(W + .06, .05, .98, T.trim, 0, k.h + .02, 0, mt('terrazzo')); const v = q.group(0, k.h + .045, 0); pane(v, W - .2, .5, 0, .25, .4); pane(v, W - .2, .5, 0, .25, -.4); for (const s of [-1, 1]) { const e = v.group(s * (W / 2 - .1), 0, 0, PI / 2); pane(e, .8, .5, 0, .25, 0); for (const f of [-1, 1]) v.cyl(.014, .5, T.brass, s * (W / 2 - .1), .25, f * .4, mt('metal')); } for (const f of [-1, 1]) v.box(W - .18, .02, .02, T.brass, 0, .5, f * .4, mt('metal')); for (const s of [-1, 1]) v.box(.02, .02, .82, T.brass, s * (W / 2 - .1), .5, 0, mt('metal'));
      v.part('pyr', .62, .1, .5, T.dark, 0, .05, 0, mt('fabric')); k.y = k.h + .17;
    }
    // the one that travels
    const m = B.moving(5), bk = m.group(K[0].x, K[0].y, z), cov = [bk.box(.56, .05, .72, K[0].c, 0, 0, 0, mt('fabric')), bk.box(.56, .05, .72, K[0].c, 0, .17, 0, mt('fabric')), bk.box(.05, .2, .72, K[0].c, -.27, .085, 0, mt('fabric'))]; bk.box(.5, .13, .66, '#f6ecd6', .01, .085, 0, mt('paint')); bk.rx = .28;
    let run = 0, idle = 6, at = 0; const tint = (i) => { if (i === at) return; at = i; for (const c of cov) c.set({ c: K[i].c }); }; const go = () => { if (run) return; idle = 0; run = .001; };
    // the calendar on the left wall. the rows are the illustrative ones from the project's page
    const ROWS = [['daily power demand', 4], ['monthly auto sales', 10], ['cpi inflation', 14], ['results, company a', 18], ['results, company b', 25], ['power demand, revised', 30]], DAYS = [15, 20, 31, 3, 11]; let day = 0;
    const cal = display(g, B.room.x0 + .01, 2.2, -.6, PI / 2, 3.1, 2.3, 496, 368, (c, w, h) => { c.fillStyle = NIGHT; c.fillRect(0, 0, w, h); say(c, 'as of ' + DAYS[day] + ' july', 30, 58, 900, 40, '#ffc98a'); ROWS.forEach(([n, d], i) => { const y = 112 + i * 38, no = d > DAYS[day]; say(c, n, 30, y, 700, 24, no ? '#71807f' : PAPER); say(c, d + ' july', w - 30, y, 700, 24, no ? '#71807f' : PAPER, 'right'); if (no) { face(c, 700, 24); c.fillStyle = '#d9785f'; c.fillRect(28, y - 10, w - 56, 3); } }); say(c, 'struck out: not published yet. a made-up month.', 30, 344, 700, 17, SOFT); });
    desk(g, 3.05, .9, EAST, 2.8); B.person({ x: 3.95, z: .9, ry: EAST, name: 'the archivist', hair: '#8a8078', skin: '#8a5a3c', lines: [
      ['you can see anything that was published by that day.', 'we don\'t keep tomorrow here. people ask.'], ['bronze is raw and untouched. silver is normalised.', 'gold remembers which day it is.'], ['one slice works from end to end: power demand.', 'the rest is a skeleton with firm contracts. it stands up very straight.']] });
    plant(g, 4.05, 3.6, 1.1); plant(g, -4.1, 3.6, 1); B.downlights([[-3, -3], [0, -3], [3, -3], [-2.6, .6], [0, 1], [2.6, .6]]); B.lamp(0, 3.5, -2.3, 9, 2.6); B.lamp(-.4, 3.3, 2.3, 8, 2);
    const press = button(B, -1.52, -2.7, 0, '#8f4a34');
    B.spot({ x: 1, z: -2.2, r: 1.7, look: [0, z], dot: 1.35, label: 'read about the alternative data platform', use: () => openInfo('alt-data-platform') });
    B.spot({ x: -1.4, z: -1.8, r: 1.3, look: [-1.52, -2.7], dot: 1.45, kind: 'use', label: 'send a ledger through', use: () => { press(); go(); } });
    B.spot({ x: -3.1, z: .4, r: 1.7, look: [-4.45, 1.3], dot: 1.5, kind: 'use', label: 'move the as-of date', use: () => { day = (day + 1) % DAYS.length; cal.repaint(); G.audio.play('slide', { v: .3 }); } });
    landmark(B, 'alt-data-platform', 'three cabinets of ledgers. bronze, silver, gold.'); B.done();
    G.on('update', (dt) => {
      if (G.inside !== B) return; idle += dt; if (!run && idle > 12) go(); if (!run) return; const was = run; run += dt;
      // 0-2.4 to silver, a rest, 3.2-5.6 to gold, a rest, then the next raw one appears
      const leg = run < 3.2 ? 0 : 1, u = clamp((run - leg * 3.2) / 2.4, 0, 1), e = u * u * (3 - 2 * u), a = K[leg], b = K[leg + 1]; if (run < 8) { bk.x = a.x + (b.x - a.x) * e; bk.y = Math.max(a.y + (b.y - a.y) * clamp(u * 1.6, 0, 1) + Math.sin(u * PI) ** .8 * .62, 0); bk.rx = .28 * (1 - Math.sin(u * PI)); bk.ry = e * PI * 2; tint(u > .5 ? leg + 1 : leg); }
      for (const w of [2.4, 5.6]) if (was < w && run >= w) G.audio.play('place', { v: .45 }); if (run >= 8) { const s = clamp((run - 8) / .5, 0, 1); if (was < 8) { bk.x = K[0].x; bk.y = K[0].y; bk.ry = 0; bk.rx = .28; tint(0); } bk.scale = Math.max(.02, s); if (s === 1) { run = 0; idle = 0; } }
    });
  }
}
