/* library.js: a small square with three doors on it. one path from the plaza splits in three, and each branch ends
   at a door: aisoul on one side, the library straight ahead, the cs archive on the other. */
import tools, { INFO, WRITING } from './village.js';
import { building, block, desk, sofa, chair, table, plinth, framed, shelves, plant, rug, pendant, letters, pave, palm, hedge, bollard, mix, mt, T } from './deco.js';
import { lampModel, benchModel } from './gw-kit.js';

const { PI, sin, cos } = Math, PAPER = '#f6eedb', PEN = '#3b3129';
const type = (c, s, x, y, px, o = {}) => { c.font = `${o.w || 900} ${px}px Merriweather, Georgia, serif`; c.textAlign = o.a || 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = o.c || PEN; c.fillText(s, x, y); };
const wrap = (c, s, x, y, W, px, lh, o = {}) => { c.font = `${o.w || 900} ${px}px Merriweather, Georgia, serif`; let l = ''; for (const t of s.split(' ')) { if (l && c.measureText(l + ' ' + t).width > W) { type(c, l, x, y, px, o); y += lh; l = t; } else l = l ? l + ' ' + t : t; } type(c, l, x, y, px, o); return y + lh; };

export default function install(G) {
  const { openInfo, openPost, tree, light } = tools(G), S = G.scene, C = 28.6;      // the library sits on the diagonal, this far out on both axes
  library(); aisoul(); csarchive(); square();

  /* ================================================================== the library == */
  function library() {
    const B = building(G, { id: 'library', name: 'the library', x: -C, z: C, yaw: PI * .75, w: 17, d: 12, h: 5, floors: 1, wall: T.bone, accent: T.navy, right: 'windows', fin: 'right', short: 'library', door: { w: 3.2 } }), g = B.in, { x0, x1, z0, h } = B.room;
    for (const s of [-1, 1]) hedge(B.g, s * 5.5, 6.75, 3.6, 0, { bloom: s < 0 ? '#e58fb0' : null });

    // the back wall: one dark panel for the book to stand against, tall shelves on both sides
    g.box(5.2, h - .1, .1, mix(T.navy, '#22303c', .45), 0, h / 2, z0 + .05, mt('stucco')); for (const s of [-1, 1]) g.box(.07, h - .1, .16, T.brass, s * 2.62, h / 2, z0 + .08, mt('metal'));
    letters(g, "everything i've written", 0, 3.72, z0 + .11, 0, .4, '#fff0d2', { glow: .5, e: .2 });
    for (const s of [-1, 1]) shelves(g, s * 5.45, z0 + .22, 0, 5.3, 3.9, 6, (q, x, y, w, H, i) => row(q, y, w, H, i + (s > 0 ? 9 : 0)));
    ladder(g, -4.1, z0 + .5, 3.75);

    // the book. it is the only thing in the middle of the room
    const BZ = -2.5, BY = 1.4, TILT = .74; slab0(g, 0, BZ, 2.35, .14); g.wedge(2, 1.96, 2.15, T.navy, 0, 1.08, BZ + .09, mt('stucco')); g.box(2.12, .1, 2.3, T.brass, 0, .17, BZ + .07, mt('metal')); block(g, 0, BZ + .1, 3.3, 1.5, B.floorY, B.floorY + 2.1);
    const bk = g.group(0, BY, BZ); bk.rx = TILT; bk.soft(3.76, .1, 2.44, T.wood2, 0, -.17, .02, mt('wood', { round: .3 })); bk.box(3.4, .09, .1, T.brass, 0, -.09, 1.2, mt('metal')); bk.soft(3.56, .07, 2.3, '#8f3f33', 0, -.09, 0, mt('skin', { round: .4 }));
    for (const s of [-1, 1]) {
      const p = bk.group(s * .02, 0, 0); p.rz = s * .045; p.soft(1.68, .17, 2.14, '#efe4c9', s * .84, .03, 0, mt('paint', { round: .2 })); for (let i = 0; i < 4; i++) { p.box(.012, .008, 2.12, '#bfae8c', s * 1.682, -.02 + i * .032, 0, mt('flat')); p.box(1.62, .008, .012, '#bfae8c', s * .84, -.02 + i * .032, 1.071, mt('flat')); }
      p.paint(384, 488, s < 0 ? left : right, { w: 1.62, h: 2.06, x: s * .845, y: .122, rx: -PI / 2, e: .1 });
    }
    bk.box(.09, .012, 2.6, '#a63d33', .16, .126, .1, mt('fabric')); bk.box(.09, .012, .34, '#a63d33', .16, -.02, 1.37, mt('fabric', { rx: 1.2 }));

    // the new shelf: nine pieces with their covers facing out
    const wall = g.group(x0 + .01, 0, -.35, PI / 2); wall.box(7.3, 3.72, .06, mix(T.navy, T.trim, .8), 0, 2.12, .03, mt('stucco')); for (const s of [-1, 1]) wall.box(.08, 3.8, .14, T.wood, s * 3.66, 2.12, .07, mt('wood')); wall.box(7.4, .08, .14, T.wood, 0, 4, .07, mt('wood'));
    letters(wall, 'the new shelf', 0, 3.7, .07, 0, .34);
    WRITING.forEach((w, i) => {
      const top = i < 5, n = top ? 5 : 4, x = ((top ? i : i - 5) - (n - 1) / 2) * 1.36, y = top ? 2.72 : 1.18, q = wall.group(x, y, .2); q.rx = -.1;
      q.box(1.0, 1.26, .07, ['#33566d', '#3c6b58', '#b06a3c', '#4b5f7c', '#96403a', '#a8702c', '#6b527c', '#46505a', '#2f6f70'][i], 0, 0, 0, mt('paint')); q.box(.96, 1.22, .02, '#efe4c9', .03, 0, -.045, mt('paint')); q.paint(256, 324, (c, W, H) => cover(c, W, H, w, i), { w: .98, h: 1.24, z: .037, e: .08 });
    });
    for (const [y, L] of [[2.05, 7.1], [.51, 5.8]]) { wall.box(L, .06, .32, T.wood, 0, y, .2, mt('wood')); wall.box(L, .1, .03, T.brass, 0, y + .06, .36, mt('metal')); }
    block(wall, 0, .22, 7.2, .4, B.floorY, B.floorY + 3.6);

    // the long table, with green lamps
    const TX = -3.75, TZ = .9; rug(g, TX, TZ, 3.3, 5.4, T.navy); g.soft(1.24, .09, 4.5, T.oak, TX, .78, TZ, mt('wood', { round: .5, solid: { y0: B.floorY, ghost: true } })); g.box(.9, .1, 4, T.wood2, TX, .69, TZ, mt('wood')); for (const s of [-1, 1]) { g.box(.86, .66, .12, T.wood2, TX, .35, TZ + s * 1.7, mt('wood')); g.box(1.04, .07, .3, T.wood2, TX, .05, TZ + s * 1.7, mt('wood')); }
    for (const s of [-1, 1]) { reading(g, TX, .825, TZ + s * 1.05); for (const e of [-1, 1]) chair(g, TX + e * 1.05, TZ + s * 1.05, e * -PI / 2, T.gold); }
    open(g, TX - .28, .83, TZ - .72, PI / 2 + .2, '#3c6b58'); open(g, TX + .3, .83, TZ + .5, -PI / 2 - .15, '#96403a'); for (let i = 0; i < 3; i++) g.box(.3, .05, .22, ['#33566d', '#b06a3c', '#e9dcbd'][i], TX - .05, .85 + i * .052, TZ + 1.85, mt('fabric', { ry: i * .3 - .2 }));

    // the desk, and somebody who has read all of it
    desk(g, 4.9, -2.3, -.42, 3.2, T.wood); for (let i = 0; i < 4; i++) g.box(.34, .055, .25, ['#96403a', '#33566d', '#a8702c', '#3c6b58'][i], 3.98, 1.15 + i * .057, -2.72, mt('fabric', { ry: .1 + i * .16 }));
    B.person({ x: 5.35, z: -3.35, ry: -.42, name: 'the librarian', shirt: T.navy, hair: '#6b4a35', from: [4.15, -.75], label: 'ask for something to read',
      lines: [['there are nine pieces. some of them are unpolished, and that\'s intentional.', 'tell me what you\'re after.'], ['back again. good.', 'what kind this time?'], ['i\'ve read all nine. it didn\'t take long.', 'pick a kind.']],
      choices: () => [['the newest one', 0], ['something with a server in it', 1], ['something about money', 4], ['something about rust', 5], ['a question, answered', 8]].map(([label, i]) => ({ label, fn: () => openPost(WRITING[i]) })) });

    // a corner to sit in, by the window
    rug(g, 5.7, 2.9, 3.4, 3.2, T.olive); sofa(g, 7.35, 2.9, -PI / 2, 2.6, T.navy); table(g, 5.75, 2.9, .5, .42); open(g, 5.72, .46, 2.92, -1.2, '#a8702c'); plant(g, 7.4, 5, 1.15); plant(g, -7.5, 4.8, 1.2);
    for (const s of [-1, 1]) pendant(g, TX, 3.1, TZ + s * 1.2, h - .1, T.brass, .34);
    B.downlights([[0, 3.6], [0, .6], [-1.5, -3.4], [1.5, -3.4], [3.6, 2], [6.4, 2], [3.6, -3.4], [6.4, -3.4], [-6.6, 2.4], [-6.6, -.4], [-6.6, -3.2]]);
    B.lamp(0, 3.5, -.6, 11, 2.6); B.lamp(-5.6, 3, -.2, 10, 2.4); B.lamp(5.2, 3, -1.4, 10, 2.4); B.lamp(1.5, 3.4, 3.6, 9, 1.8);

    // the page that turns: four stiff strips on one hinge, so it bends
    const m = B.moving(4), hinge = m.group(0, BY, BZ), leaf = [], N = 4, L = 1.6 / N; hinge.rx = TILT; hinge.visible = true; let q = hinge.group(0, .125, 0); for (let i = 0; i < N; i++) { q.box(L + .01, .008, 2.02, '#e4d7b9', L / 2, 0, 0, mt('paint')); if (i) for (let k = 0; k < 7; k++) for (const s of [-1, 1]) q.box(L * (i === N - 1 ? .5 : .96), .003, .018, '#a89a80', i === N - 1 ? L * .28 : L / 2, s * .006, -.72 + k * .24, mt('flat')); leaf.push(q); if (i < N - 1) q = q.group(L, 0, 0); }
    let turn = 1, wait = 5; const flip = () => { if (turn >= 1) { turn = 0; G.audio.play('slide', { v: .22, p: 1.7 }); } }; m.visible = false;
    G.on('update', (dt) => {
      if (G.inside !== B) { m.visible = false; return; } if (turn >= 1) { m.visible = false; if (!G.reduced && (wait -= dt) < 0) { wait = 9; turn = 0; } return; }
      turn = Math.min(1, turn + dt / 1.5); m.visible = turn < 1; const e = turn * turn * (3 - 2 * turn), a = -.045 + (PI + .09) * e, b = sin(e * PI) * .34; leaf.forEach((o, i) => { o.rz = i ? -b : a + b * 1.3; });
    });
    const panel = () => G.ui.panel({ kicker: INFO.library.kicker, title: INFO.library.title, sketch: '/img/sketch/' + INFO.library.sketch + '.svg', body: [...INFO.library.body.slice(0, 2), 'nine pieces so far. the covers are on the wall to the left.'], facts: INFO.library.facts, links: INFO.library.links.map(([label, href]) => ({ label, href, primary: true })) });
    B.spot({ x: 0, z: -.1, look: [0, BZ], dot: 2.5, r: 2.1, label: 'open the big book', use: () => { flip(); panel(); } });
    B.spot({ x: -6.4, z: -.4, look: [x0, -.4], dot: 2.05, r: 1.9, label: 'browse the new shelf', use: () => G.ui.panel({ kicker: 'the new shelf', title: 'nine pieces, newest first', body: ['eight reflections and one explainer. pick a title to read it.'], links: [...WRITING.map((w) => ({ label: w[1], href: w[3] })), { label: 'all reflections', href: '/reflections', primary: true }] }) });
    B.landmark({ blurb: "everything i've written, in one room.", href: '/reflections', panel }); B.done();

    function left(c, W, H) { c.fillStyle = PAPER; c.fillRect(0, 0, W, H); type(c, 'reflections', 34, 74, 46); c.fillStyle = '#a63d33'; c.fillRect(34, 92, 64, 5); WRITING.slice(0, 8).forEach((w, i) => { const y = 146 + i * 43; type(c, w[0], 34, y, 27, { w: 700 }); c.fillStyle = '#d9caa9'; c.fillRect(34, y + 12, W - 74, 2); }); }
    function right(c, W, H) { c.fillStyle = PAPER; c.fillRect(0, 0, W, H); type(c, 'explainers', 44, 74, 46); c.fillStyle = '#a63d33'; c.fillRect(44, 92, 64, 5); let y = wrap(c, 'how to run a public service from a home server', 44, 148, W - 80, 28, 40, { w: 700 }); c.fillStyle = '#d9caa9'; c.fillRect(44, y - 18, W - 74, 2); wrap(c, 'one question each, with a worked example from something i built.', 44, y + 28, W - 80, 22, 34, { w: 300, c: '#5e5145' }); type(c, 'the library', W - 36, H - 34, 20, { a: 'right', w: 300, c: '#8a7a66' }); }
  }

  /* a row of books, thicker than real ones so a shelf stays cheap */
  function row(q, y, w, h, seed) { const f = (n) => { const v = sin(n * 91.7 + seed * 17.3) * 43758.5; return v - Math.floor(v); }, P = ['#7d3b32', '#35566b', '#4c6847', '#b08a3e', '#5f4d78', '#8a6a4a', '#d8cbb0', '#3f6f74', '#a8553a']; let p = -w / 2 + .04, i = 0; while (p < w / 2 - .14) { ++i; if (f(i + .3) < .06) { p += .22; continue; } const set = f(i + .1) < .3 ? 3 : 1, t = .1 + f(i + .7) * .09, H = h * (.66 + f(i + .5) * .3), c = P[Math.floor(f(i + .8) * P.length)]; for (let k = 0; k < set && p < w / 2 - t; k++) { q.box(t - .008, H, .26, c, p + t / 2, y + H / 2, 0, mt('fabric')); if (H > h * .84) q.box(t - .006, .03, .262, T.brass, p + t / 2, y + H * .78, 0, mt('paint')); p += t; } } }
  function ladder(g, x, z, h) { const q = g.group(x, 0, z + .5); q.rx = -.15; for (const s of [-1, 1]) q.box(.06, h, .08, T.oak, s * .26, h / 2, 0, mt('wood')); for (let i = 0; i < 9; i++) q.box(.5, .035, .09, T.wood2, 0, .35 + i * .38, 0, mt('wood')); g.cyl(.022, 5.2, T.brass, -5.45, h - .3, z - .02, mt('metal', { rz: PI / 2 })); block(g, x, z + .3, .6, .5, 2, 5); }
  function slab0(g, x, z, r, h) { g.cyl(r, h, '#efe8da', x, h / 2, z, mt('terrazzo', { solid: true })); g.cyl(r + .03, .035, T.brass, x, h - .035, z, mt('metal')); }
  function open(g, x, y, z, ry, c) { const q = g.group(x, y, z, ry); q.box(.5, .015, .34, c, 0, .008, 0, mt('fabric')); for (const s of [-1, 1]) q.box(.235, .03, .31, '#f3e9cf', s * .121, .03, 0, mt('paint', { rz: s * .05 })); }
  function reading(g, x, y, z) { g.soft(.3, .03, .18, T.brass, x, y + .015, z, mt('metal', { round: .8 })); g.cyl(.016, .36, T.brass, x, y + .2, z, mt('metal')); g.soft(.24, .13, .62, '#3d7a57', x, y + .42, z, mt('gloss', { round: 1 })); g.soft(.17, .05, .5, '#fff0c8', x, y + .355, z, mt('flat', { round: 1, glow: .4, e: .9 })); }

  /* one cover each: a flat colour, one shape, the short name */
  function cover(c, W, H, w, i) {
    const bg = ['#33566d', '#3c6b58', '#b06a3c', '#4b5f7c', '#96403a', '#a8702c', '#6b527c', '#46505a', '#2f6f70'][i], I = '#f7ead0', x = W / 2, y = 118; c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = I; c.lineWidth = 3; c.strokeRect(12, 12, W - 24, H - 24); c.fillStyle = I; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round';
    const L = (...p) => { c.beginPath(); p.forEach(([a, b], k) => (k ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b))); c.stroke(); }, A = (a, b, r, s = 0, e = PI * 2, fill) => { c.beginPath(); c.arc(x + a, y + b, r, s, e); fill ? c.fill() : c.stroke(); };
    [() => { L([0, 62], [0, -8]); A(0, -14, 10, 0, 7, 1); for (const r of [32, 58]) { A(0, -14, r, -.8, .8); A(0, -14, r, PI - .8, PI + .8); } },
      () => { for (const k of [-46, 0, 46]) { c.strokeRect(x - 62, y + k - 17, 124, 34); A(-40, k, 5, 0, 7, 1); L([-10, k], [42, k]); } },
      () => { c.strokeRect(x - 62, y - 26, 124, 84); L([-24, -26], [-24, -52], [24, -52], [24, -26]); L([-34, -26], [-34, 58]); L([34, -26], [34, 58]); },
      () => { L([0, -56], [0, 58]); L([-34, 58], [34, 58]); L([-60, -38], [60, -38]); for (const s of [-60, 60]) { A(s, 8, 24, 0, PI); L([s, -38], [s - 24, 8], [s + 24, 8], [s, -38]); } },
      () => { L([-42, -56], [42, -56], [42, 58], [21, 44], [0, 58], [-21, 44], [-42, 58], [-42, -56]); for (const k of [-28, -4, 20]) L([-20, k], [20, k]); },
      () => { A(0, 8, 50); L([0, 8], [0, -22]); L([0, 8], [20, 20]); L([-14, -58], [14, -58]); L([42, -40], [50, -48]); },
      () => { c.strokeRect(x - 52, y - 56, 104, 112); L([0, -56], [0, 56]); L([-52, 0], [52, 0]); L([-68, 60], [68, 60]); },
      () => { for (const r of [58, 37, 16]) c.strokeRect(x - r, y - r, r * 2, r * 2); },
      () => { A(0, 40, 58, PI, PI * 2); A(0, 40, 30, PI, PI * 2); L([-74, 42], [74, 42]); }][i]();
    type(c, w[0], x, 246, w[0].length > 11 ? 27 : 31, { c: I, a: 'center' }); type(c, w[2].slice(0, 7), x, 286, 18, { c: I, a: 'center', w: 300 });
  }

  /* ================================================================== aisoul == */
  function aisoul() {
    const B = building(G, { id: 'aisoul', name: 'aisoul', x: -34.2, z: 12.85, yaw: PI / 2, w: 9, d: 8.5, wall: T.mint, accent: T.plum, right: 'windows', inner: '#e9e2e6' }), g = B.in, { x0, z0, h } = B.room, PZ = -1.75;
    for (const s of [-1, 1]) hedge(B.g, s * 3.85, 4.95, 1.2, 0, { bloom: s < 0 ? '#c884b8' : null });
    g.box(8.4, h, .06, mix(T.plum, '#2c2436', .5), 0, h / 2, z0 + .04, mt('stucco'));
    // a phone taller than you, in a ring of soft light
    g.cyl(1.9, .14, '#efe8da', 0, .07, PZ, mt('terrazzo', { solid: true })); g.cyl(1.93, .04, '#ffd9a0', 0, .035, PZ, mt('flat', { glow: .2, e: .7 }));
    g.part('bHoop', 3.6, 1.6, 3.6, '#ffe2b4', 0, 1.95, PZ - .55, mt('flat', { rx: PI / 2, glow: .15, e: .8 }));
    g.soft(1.5, 2.95, .19, '#2b2d31', 0, 1.66, PZ, mt('gloss', { round: .34, solid: { ghost: true } })); g.soft(1.54, 2.9, .12, '#8b9094', 0, 1.66, PZ, mt('metal', { round: .5 })); for (const [y, l] of [[2.3, .34], [1.9, .22]]) g.box(.03, l, .06, '#8b9094', .775, y, PZ, mt('metal'));
    g.soft(1.0, .12, .5, T.dark, 0, .19, PZ, mt('metal', { round: .5 }));
    g.paint(256, 512, chat, { w: 1.36, h: 2.72, x: 0, y: 1.66, z: PZ + .1, glow: 0, e: .42 });
    // the two files it writes before it starts
    for (const [i, t, l] of [[0, 'who it is', [.9, .7, .8, .5]], [1, 'who you are', [.8, .9, .6, .7]]]) framed(g, x0 + .01, 2, 1.15 - i * 1.75, PI / 2, 1.3, 1.62, 256, 320, (c, W, H) => { c.fillStyle = PAPER; c.fillRect(0, 0, W, H); type(c, t, 28, 66, 33); c.fillStyle = [T.plum, T.teal][i]; c.fillRect(28, 82, 46, 5); l.forEach((k, n) => { c.fillStyle = '#c9bca3'; c.fillRect(28, 122 + n * 34, (W - 56) * k, 9); }); type(c, 'plain text', 28, H - 28, 19, { w: 300, c: '#7a6c5c' }); }, { lamp: true });
    rug(g, 0, 1.12, 3.6, 1.85, T.plum); for (const s of [-1, 1]) { g.soft(.78, .24, .78, s < 0 ? T.gold : T.teal, s * 1.1, .15, 1.2, mt('fabric', { round: 1 })); g.sphere(.03, T.brass, s * 1.1, .27, 1.2, mt('metal')); }
    plant(g, 3.5, -2.9, 1.25); plant(g, 3.5, 3.1, 1); plant(g, -3.55, -3, 1.1);
    B.downlights([[-2.6, 1.8], [2.6, 1.8], [0, 2.6]]); B.lamp(0, 2.4, -.3, 9, 2.2, '#ffd9b0'); B.lamp(-2, 3.2, 2, 8, 1.6);
    const m = B.moving(4), orb = ['#8cc3dc', '#eeb27a', '#a6cf92'].map((c) => m.sphere(.17, c, 0, 0, 0, { mat: 'paint', e: .5, glow: .1 })); let a = 0, fast = 0;
    const put = () => orb.forEach((o, i) => { const k = a + i * 2.094; o.set({ x: sin(k) * 1.66, y: 1.95 + cos(k) * 1.66, z: PZ - .5 }); }); put();
    G.on('update', (dt) => { if (G.inside !== B || G.reduced) return; fast = Math.max(0, fast - dt); a += dt * (.55 + fast * 1.6); put(); });
    const panel = () => openInfo('aisoul');
    B.spot({ x: 0, z: .55, look: [0, PZ], dot: 3.45, r: 1.9, label: 'read about aisoul', use: () => { fast = 2; panel(); } });
    B.spot({ x: -2.75, z: 1.2, look: [x0, .3], dot: 3.2, r: 1.3, label: 'read the two files', use: () => { G.audio.play('pop', { v: .5 }); G.ui.dialog({ name: 'aisoul', lines: ['on first launch i interview you. then i write down who i am, and who i think you are.', 'two plain text files. you edit both before anything starts.', 'after a conversation i keep what mattered as small files. you can read every one of them, and delete them.'], choices: [{ label: 'read about aisoul', fn: panel }, { label: 'that\'s all' }] }); } });
    B.landmark({ blurb: INFO.aisoul.blurb, href: INFO.aisoul.links[0][1], panel }); B.done();
    function chat(c, W, H) {
      c.fillStyle = '#f4ecdd'; c.fillRect(0, 0, W, H); c.fillStyle = '#6d5480'; c.fillRect(0, 0, W, 66); type(c, 'aisoul', W / 2, 45, 27, { a: 'center', c: '#fff3dc' });
      const say = (y, me, t, w) => { c.font = '700 20px Merriweather, Georgia, serif'; const n = t.length * 27 + 20, x = me ? W - w - 14 : 14; c.fillStyle = me ? '#f0c795' : '#cfe0e8'; c.beginPath(); c.roundRect(x, y, w, n, 15); c.fill(); t.forEach((s, i) => type(c, s, x + 14, y + 31 + i * 27, 20, { w: 700 })); return y + n + 13; };
      let y = say(82, 0, ['first, a few', 'questions.'], 164); y = say(y, 1, ['ok.'], 66); y = say(y, 0, ['i wrote down who', 'i am, and who', 'you are.'], 206); y = say(y, 1, ['i fixed both.'], 156); say(y, 0, ['then we can start.'], 214); c.strokeStyle = '#b9ab94'; c.lineWidth = 2; c.beginPath(); c.roundRect(14, H - 48, W - 28, 32, 16); c.stroke();
    }
  }

  /* ================================================================== cs archive == */
  function csarchive() {
    const B = building(G, { id: 'cs-archive', name: 'cs archive', x: -12.85, z: 34.2, yaw: PI, w: 9, d: 8.5, wall: T.coral, accent: T.olive, left: 'windows', right: 'windows' }), g = B.in, { z0, h } = B.room, CZ = -1.55;
    for (const s of [-1, 1]) hedge(B.g, s * 3.85, 4.95, 1.2, 0, { bloom: s > 0 ? '#f0ead8' : null });
    // one disk for each category. they hang around the machine
    const CAT = ['skills and roadmaps', 'courses', 'free services', 'self-hosted tools', 'top repos', 'learning paths', 'ai models', 'tutorials', 'research papers', 'project ideas', 'careers', 'dev tools', 'certifications', 'communities', 'cheatsheets', 'public apis', 'security and ctf labs', 'design', 'newsletters', 'nostalgia', 'awesome-lists'], INKS = ['#3f5a70', '#8c4a3a', '#5d6b41', '#4a4644', '#6b527c', '#9a7430'];
    g.box(8.4, h, .06, mix(T.olive, T.trim, .62), 0, h / 2, z0 + .04, mt('stucco')); let n = 0;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { if (r && i > 2 && i < 6) continue; const t = CAT[n], q = floppy(g, (i - 4) * .92, 3.2 - r * 1.02, z0 + .11, .8, INKS[(i * 2 + r) % 6]); const k = t.length > 11 ? t.lastIndexOf(' ', t.length / 2 + 3) : -1; q.text(k > 0 ? t.slice(0, k) + '\n' + t.slice(k + 1) : t, { size: Math.min(.12, 1.12 / Math.max(7, k > 0 ? Math.max(k, t.length - k - 1) : t.length)), px: 30, weight: 700, y: -.16, z: .04 }); n++; }
    // the machine it was last read on
    const BE = '#ded2b6', D = .56, q = g.group(0, D, CZ); g.soft(3.5, .12, 1.95, T.oak, 0, D - .06, CZ + .2, mt('wood', { round: .4, solid: { y0: B.floorY, y1: B.floorY + 1.2, ghost: true } })); for (const s of [-1, 1]) { g.box(.12, D - .1, 1.6, T.wood2, s * 1.5, D / 2 - .05, CZ + .2, mt('wood')); } g.box(3, .3, .06, T.wood2, 0, .3, CZ - .5, mt('wood'));
    block(g, 0, CZ - .1, 2, 1.4, B.floorY, B.floorY + 2.5);
    q.soft(2.05, .38, 1.5, BE, 0, .2, -.1, mt('paint', { round: .25 })); q.box(.86, .075, .02, '#2f2c2a', .42, .24, .652, mt('flat')); q.box(.96, .2, .03, mix(BE, '#6b604c', .22), .42, .24, .645, mt('paint')); q.sphere(.028, '#8dfc7a', -.82, .16, .66, mt('flat', { e: .9, glow: 1 })); for (let i = 0; i < 6; i++) q.box(.045, .2, .012, mix(BE, '#5b5140', .5), -.62 + i * .085, .24, .652, mt('paint'));
    q.cyl(.42, .12, mix(BE, '#6b604c', .25), 0, .43, -.1, mt('paint')); q.part('vcrt', 1.95, 1.52, 1.5, BE, 0, 1.22, -.12, mt('paint')); q.part('vbez', 1.8, 1.36, .16, mix(BE, '#8d806a', .16), 0, 1.24, .62, mt('paint')); q.box(1.56, 1.14, .05, '#26251f', 0, 1.24, .632, mt('gloss')); for (const x of [.62, .76]) q.cyl(.028, .04, '#8c8570', x, .535, .66, mt('paint', { rx: PI / 2 }));
    q.soft(1.8, .1, .6, BE, -.1, .055, 1.0, mt('paint', { rx: .06, round: .4 })); q.part('vkeys', 1.7, .07, .5, '#c9bb98', -.1, .125, 1.0, mt('paint', { rx: .06 })); q.soft(.2, .09, .32, BE, 1.12, .05, 1.0, mt('paint', { round: .9 }));
    let page = -1; const scr = q.paint(384, 280, screen, { w: 1.5, h: 1.09, y: 1.24, z: .664, glow: 0, e: .45 });
    chair(g, 1.55, 1.0, PI + .5, T.olive);
    // the loose disk
    plinth(g, -2.8, -.5, .8, .8, { h: .82, c: T.trim, ry: .35 }); plant(g, 3.55, 3.1, 1.05); plant(g, -3.55, 3.1, 1); sofa(g, 3.75, .3, -PI / 2, 1.9, T.rust);
    B.downlights([[-2.6, 1.6], [0, 1.6], [2.6, 1.6], [-2.8, -2.6], [2.8, -2.6]]); B.lamp(0, 3.3, .9, 10, 2.6); B.lamp(-2.6, 2.8, -1.8, 7, 1.7); B.lamp(2.6, 2.8, -1.8, 7, 1.7);
    const m = B.moving(4), dk = m.group(0, 0, 0), home = [-2.8, 1.2, -.5], slot = [.42, D + .24, CZ + .66]; floppy(dk, 0, 0, 0, .72, '#8c4a3a').text('put me in', { size: .1, px: 30, weight: 700, y: -.16, z: .04 }); let t = -1, seek = false;
    const pose = (k, inn) => { const e = k * k * (3 - 2 * k); dk.at(home[0] + (slot[0] - home[0]) * e, home[1] + (slot[1] - home[1]) * e + sin(e * PI) * .5, home[2] + (slot[2] + .45 - home[2]) * e - inn * .95, .35 * (1 - e)); dk.rx = -.12 * (1 - e) - PI / 2 * e; }; pose(0, 0);
    G.on('update', (dt) => { if (G.inside !== B || t < 0) return; t += dt; const k = (v) => Math.max(0, Math.min(1, v)); if (t < 1.9) pose(k(t / 1.1), k((t - 1.1) / .6)); else if (!seek) { seek = true; page = (page + 1) % CAT.length; scr.repaint(); G.audio.play('beep', { v: .3, p: .8 }); } else if (t > 3.4) { pose(1 - k((t - 4) / 1.1), 1 - k((t - 3.4) / .6)); if (t > 5.2) { t = -1; pose(0, 0); } } });
    const panel = () => openInfo('cs-archive');
    B.spot({ x: 0, z: 1.15, look: [0, CZ], dot: 2.75, r: 1.9, label: 'read about cs archive', use: panel });
    B.spot({ x: -2.35, z: .85, look: [-2.8, -.5], dot: 1.85, r: 1.3, kind: 'use', label: 'put the disk in', when: () => t < 0, use: () => { t = 0; seek = false; G.audio.play('slide', { v: .3 }); } });
    B.landmark({ blurb: 'an old beige computer, and a wall of disks.', href: INFO['cs-archive'].links[0][1], panel }); B.done();
    function screen(c, W, H) {
      const mono = (s, x, y, px, o = {}) => { c.font = `${o.w || 700} ${px}px "IBM Plex Mono", "Courier New", monospace`; c.textAlign = o.a || 'left'; c.fillStyle = o.c || '#2b2b2b'; c.fillText(s, x, y); }; c.textBaseline = 'alphabetic'; c.fillStyle = '#e6e4d8'; c.fillRect(0, 0, W, H); c.fillStyle = '#4f689c'; c.fillRect(0, 0, W, 44); mono('cs archive', 18, 30, 24, { c: '#fff' });
      if (page < 0) { mono('v3.0.0', 18, 124, 62, { c: '#2b2b2b' }); mono('archived', 18, 172, 38, { c: '#a8442e' }); mono('20+ categories', 18, 222, 22); mono('still up, as a snapshot', 18, 254, 20, { c: '#4b5f96' }); return; }
      mono('disk ' + (page + 1), 18, 88, 22, { c: '#4b5f96' }); const w = CAT[page].split(' '), l = []; for (const s of w) { if (l.length && (l[l.length - 1] + ' ' + s).length < 13) l[l.length - 1] += ' ' + s; else l.push(s); } l.forEach((s, i) => mono(s, 18, 142 + i * 50, 44)); c.fillStyle = '#4b5f96'; c.fillRect(18, H - 28, W - 36, 3);
    }
  }
  /* a 3.5 inch disk, much bigger. faces +z */
  function floppy(g, x, y, z, s, c) { const q = g.group(x, y, z); q.box(s, s, .05, c, 0, 0, 0, mt('paint')); q.box(s * .5, s * .3, .062, '#c3c7c8', s * .06, s * .345, 0, mt('metal')); q.box(s * .12, s * .2, .068, '#3a3836', s * .17, s * .345, 0, mt('flat')); q.box(s * .8, s * .44, .06, PAPER, 0, -s * .2, 0, mt('paint')); return q; }

  /* ================================================================== the square == */
  function square() {
    // straight ahead from the plaza, then one branch to each side. the branches lie a little lower, so they slide under
    const d = new G.Group(-C, 2, C, PI * .75), g = new G.Group(0, 2, 0, 0); pave(d, -2.4, 2.4, 8.1, 26.5); pave(g, -27.9, -13, 10.75, 14.95, { y: -.03 }); pave(g, -14.95, -10.75, 13, 27.9, { y: -.03 });
    for (const s of [-1, 1]) {
      bollard(d, s * 3, 25.7); bollard(d, s * 3, 9.3); palm(d, s * 5.9, 9.9, 6.8 + s * .5); const b = d.group(s * 5, 0, 12.3, 0); benchModel(b, 0, 0, 0, 0, 2.1); block(b, 0, 0, 2, .5, 2, 2.5);
      lampModel(d, s * 3.1, 0, 14.2, 3.3); light(d, s * 3.1, 3.5, 14.2, 13, 1.6);
    }
    for (const [x, z] of [[-21.5, 9.7], [-9.7, 21.5]]) { lampModel(g, x, 0, z, 3.3); light(g, x, 3.5, z, 13, 1.6); }
    for (const [x, z] of [[-26.5, 9.6], [-9.6, 26.5]]) { bollard(g, x, z); }
    tree(g, -37.7, 20.8, 1); tree(g, -20.8, 37.7, 1, 'blossom'); S.addStatic(d); S.addStatic(g);
  }
}
