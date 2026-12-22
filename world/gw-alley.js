/* gw-alley.js: the alley itself. two outdoor lanes, a snack kiosk, a rack of spare heads, lamps and flags. */
import { C, PASTEL, sign, lamp, bunting, bench } from './gw-kit.js';
export const LX = 59, LB = 63.3, FZ = 82, PZ = 62.8, LY = 2.2;       // lane centres, foul line, head pin, lane top

export default function alley(G) {
  const g = new G.Group(), Y = 2, W = ['#dcb684', '#d3aa76', '#e2c092', '#cfa56f'];
  for (const [i, x] of [LX, LB].entries()) {
    const len = FZ - 60.2, mz = (FZ + 60.2) / 2;
    g.box(3.5, .06, len, '#8b8178', x, Y + .02, mz, { ink: 0, solid: true });                                                  // gutter bed
    for (let s = 0; s < 8; s++) for (let k = 0; k < 6; k++) g.box(.4, .16, len / 6, W[(s * 5 + k * 3 + (s * k) % 3) % 4], x - 1.4 + .4 * s, Y + .12, 60.2 + len / 12 + len / 6 * k, { ink: .3 });
    g.box(2.41, .1, len, '#c79a6b', x, Y + .05, mz, { ink: 0, solid: { y0: Y - 1, y1: LY, hw: 1.2 } });
    for (const s of [-1, 1]) g.box(.2, .34, len + .4, C.stone, x + s * 1.75, Y + .17, mz, { solid: true });
    for (let a = -2; a <= 2; a++) g.box(.13, .012, .34, C.ink, x + a * .4, LY + .006, 76.6 - (2 - Math.abs(a)) * .55, { ink: 0 });    // the arrows
    for (let a = -3; a <= 3; a++) g.cyl(.045, .012, C.ink, x + a * .28, LY + .006, 80, { ink: 0 });
    g.box(2.4, .012, .1, C.red, x, LY + .006, FZ - .05, { ink: 0 });
    g.box(3.5, .06, 1.9, '#5f574f', x, Y + .02, 59.25, { ink: 0, solid: true }); g.box(3.3, .7, .16, '#8a7f76', x, Y + .3, 58.45, { ink: .5 });
    g.text(i ? 'b' : 'a', { size: .55, color: '#8c6a45', x, y: LY + .012, z: 83.1, rx: -Math.PI / 2 });
  }
  g.box(1, .1, 21.9, '#cbc6bb', 61.15, Y + .02, 71.1, { ink: 0 }); for (let i = 0; i < 6; i++) { g.box(.6, .22, 1.3, C.wood, 61.15, Y + .16, 64.6 + i * 3.1, { ink: .6 }); for (let k = 0; k < 4; k++) g.box(.2, .3, .2, [C.green2, C.purple, C.green2, C.yellow][(k + i) % 4], 61.05 + (k % 2) * .2, Y + .38 + (k % 2) * .05, 64.15 + i * 3.1 + k * .3, { ink: 0, sway: .02 }); }
  // approach, one wide wooden stage
  for (let s = 0; s < 11; s++) g.box(.82, .2, 5.6, W[(s * 3 + 1) % 4], 57.05 + s * .82, Y + .1, 84.8, { ink: .4 }); g.box(9.06, .2, 5.6, C.wood, 61.15, Y + .09, 84.8, { ink: 0, solid: true });
  g.box(9.3, .1, .5, C.stone, 61.15, Y + .05, 87.85, { solid: true });
  // back wall and gantry
  g.box(9.2, 3.1, .3, C.cream, 61.15, Y + 1.55, 58.1, { solid: true }); g.box(9.5, .22, .5, C.wood, 61.15, Y + 3.2, 58.1); g.box(9.2, .4, .34, C.peach2, 61.15, Y + .2, 58.1);
  for (let i = 0; i < 15; i++) g.box(.6, .5, .05, i % 2 ? C.blue : C.cream, 57 + i * .592, Y + 2.8, 58.29, { ink: .5 });
  for (const s of [-1, 1]) { g.box(.3, 1.3, 5.2, C.cream, 61.15 + s * 4.6, Y + .65, 60.6, { solid: true }); g.box(.42, .12, 5.3, C.wood, 61.15 + s * 4.6, Y + 1.36, 60.6); g.box(.34, 7.6, .34, C.slate, 61.15 + s * 4.4, Y + 3.8, 57.7, { solid: true }); g.box(.6, .3, .6, C.stone2, 61.15 + s * 4.4, Y + .15, 57.7); g.box(.16, 3.2, .16, C.slate, 61.15 + s * 3.7, Y + 4.7, 57.7, { rz: s * .45 }); }
  g.box(8.4, 3.1, .3, C.slate, 61.15, Y + 5.6, 57.75); g.box(9.4, .24, .7, C.wood, 61.15, Y + 7.3, 57.8); g.prism(9.6, .8, 1.5, C.red, 61.15, Y + 7.8, 57.8); for (let i = 0; i < 7; i++) g.box(.16, .2, .16, '#ffe2a6', 57.85 + i * 1.1, Y + 7.08, 58.02, { glow: 1, ink: 0 });
  g.text('head over heels', { size: .62, color: C.ink, x: 61.15, y: Y + 1.95, z: 57.94, ry: Math.PI }); g.text('bowling, with your own head', { size: .28, weight: 700, px: 40, color: '#6d665f', x: 61.15, y: Y + 1.2, z: 57.94, ry: Math.PI });
  const back = g.group(61.15, Y + 5.6, 57.59, Math.PI); back.text('the alley', { size: 1.35, color: C.cream, x: 0, y: .15, z: .02 }); G.scene.lights.push({ x: 61.15, y: 6.2, z: 62, r: 13, i: 1.9, c: '#ffd9a0' });
  for (const [i, x] of [58.2, 64.1].entries()) { g.box(.34, .5, .34, PASTEL[i], x, Y + 3.55, 58.1); g.box(.07, .1, .01, C.ink, x - .07, Y + 3.62, 58.28, { ink: 0 }); g.box(.07, .1, .01, C.ink, x + .07, Y + 3.62, 58.28, { ink: 0 }); }
  // head return, between the lanes
  g.box(.95, .7, 1.7, C.slate, 61.15, LY + .35, 83.9, { solid: true }); g.box(1.05, .1, 1.8, C.blue2, 61.15, LY + .75, 83.9); g.box(.7, .5, .06, '#4a525b', 61.15, LY + .35, 83.02);
  for (const [i, c] of [C.card, '#d9b07c'].entries()) head(g, 61.15 + i * .06, LY + 1.12, 83.5 + i * .78, .3 - i * .9, c, i);
  g.text('head return', { size: .15, x: 61.15, y: LY + .3, z: 84.77 });
  // the kiosk
  const k = g.group(75, Y, 75.4, 0); k.box(4.2, .2, 3, C.stone, 0, .1, 0, { solid: true }); k.box(4, 1.05, .22, C.blue, 0, .72, 1.25, { solid: true }); k.box(4.2, .1, .55, C.wood, 0, 1.28, 1.35);
  k.box(4, 2.7, .2, C.cream, 0, 1.55, -1.3, { solid: true }); for (const s of [-1, 1]) { k.box(.2, 2.7, 2.7, C.cream, s * 1.95, 1.55, -.05, { solid: true }); k.box(.24, 2.7, .24, C.wood, s * 1.93, 1.55, 1.24); }
  for (let i = 0; i < 9; i++) k.box(.5, .08, 1.35, i % 2 ? C.cream : C.peach, -2 + i * .5, 2.62, 1.75, { rx: .36, ink: .5 }); for (let i = 0; i < 9; i++) k.box(.5, .24, .05, i % 2 ? C.cream : C.peach, -2 + i * .5, 2.26, 2.38, { ink: .5 });
  k.box(4.6, .22, 3.3, C.wood, 0, 3, -.05); k.box(3.2, .8, .16, C.cream, 0, 3.55, 1.2); k.text('cold boot snacks', { size: .34, x: 0, y: 3.55, z: 1.29 }); for (const s of [-1, 1]) k.box(.1, .5, .1, C.wood2, s * 1.3, 3.2, 1.1);
  k.paint(300, 200, (c, w, h) => { c.fillStyle = '#4d5650'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3efe3'; c.font = '700 25px Merriweather'; c.textBaseline = 'middle'; ['packet soup', 'cached chips', 'tea, null sugar', 'one cookie (required)'].forEach((t, i) => c.fillText(t, 20, 34 + i * 44)); }, { w: 2.1, h: 1.4, x: -.7, y: 1.95, z: -1.18, glow: .5 });
  k.box(.7, .9, .5, C.slate, 1.3, .65, -.8); k.box(.5, .5, .4, C.grey, 1.3, 1.35, -.8); k.box(.12, .12, .1, C.red, 1.3, 1.4, -.57, { ink: 0 });
  for (let i = 0; i < 4; i++) { k.box(.2, .3, .2, [C.red, C.cream, C.yellow, C.green][i], .5 + i * .32, 1.48, 1.35); } k.box(.5, .3, .35, C.cream, -1.3, 1.48, 1.35); for (let i = 0; i < 5; i++) k.box(.06, .26, .06, C.yellow, -1.45 + i * .08, 1.7, 1.35 + (i % 2) * .08, { ink: 0 });
  G.scene.lights.push({ x: 75, y: 4.2, z: 76.6, r: 9, i: 1.5, c: '#ffcf8a' }); k.box(.3, .3, .3, '#ffe2a6', 0, 2.75, .4, { glow: 1 });
  // the rack of spare heads
  const r = g.group(70.3, Y, 75, 0); for (const s of [-1, 1]) r.box(.12, 2.4, .8, C.wood2, s * 1.35, 1.2, 0, { solid: true }); for (const y of [.35, 1.25, 2.15]) r.box(2.7, .1, .85, C.wood, 0, y, 0, y < .5 ? { solid: { y1: Y + 2 } } : {}); r.box(2.6, 2.1, .06, '#a98660', 0, 1.25, -.38);
  for (let i = 0; i < 6; i++) head(r, -.86 + (i % 3) * .86, .78 + (i > 2 ? .9 : 0), 0, (i * 37 % 7 - 3) * .07, ['#cf9f68', '#d9b07c', '#c4935c'][i % 3], i, .52 + (i % 3) * .05); r.box(1.9, .5, .1, C.cream, 0, 2.55, .2); r.text('spare heads', { size: .28, x: 0, y: 2.55, z: .26 });
  // tables, benches, a bin
  for (const [x, z] of [[72.2, 80.3], [77, 81]]) { g.cyl(.12, .8, C.dark, x, Y + .4, z, { solid: true }); g.cyl(.75, .1, C.cream, x, Y + .82, z, { solid: { y0: Y + .5 } }); g.box(.05, 1.7, .05, C.dark, x, Y + 1.7, z); g.pyr(2.5, .55, 2.5, x > 75 ? C.yellow : C.blue, x, Y + 2.7, z); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; g.cyl(.26, .46, C.red, x + Math.sin(a) * 1.25, Y + .23, z + Math.cos(a) * 1.25, { solid: true }); } g.box(.14, .18, .14, C.red, x + .2, Y + .96, z); }
  bench(g, 68, Y, 83.6, -Math.PI / 2); bench(g, 68, Y, 86.4, -Math.PI / 2); g.box(.55, .85, .55, C.green2, 68.1, Y + .43, 81.7, { solid: true }); g.box(.62, .1, .62, C.slate, 68.1, Y + .88, 81.7); g.text('/dev/null', { size: .11, x: 67.82, y: Y + .55, z: 81.7, ry: -Math.PI / 2 });
  // path from the road, in worn slabs, and an arch over it
  let n = 0; for (let z = 55.3; z < 86; z += 1.5) for (let i = 0; i < 2; i++) { n++; g.box(1.5 + (n * 7 % 5) * .08, .08, 1.24, n % 3 ? C.stone : '#cbc6bb', 67.9 + i * 1.85 + (n * 13 % 7 - 3) * .04, Y + .01, z + (i ? .3 : 0), { ink: .35, ry: (n * 11 % 5 - 2) * .02 }); }
  for (let x = 72.5; x < 79; x += 1.6) for (let z = 78.2; z < 83; z += 1.6) g.box(1.45, .08, 1.45, (x * 3 + z | 0) % 3 ? C.stone : '#cbc6bb', x, Y + .01, z, { ink: .35 });
  for (const s of [-1, 1]) { g.box(.36, 4.1, .36, C.wood2, 68.8 + s * 2.4, Y + 2.05, 55, { solid: true }); g.box(.6, .4, .6, C.stone2, 68.8 + s * 2.4, Y + .2, 55); g.box(.7, .8, .66, C.card, 68.8 + s * 2.4, Y + 4.5, 55); for (const e of [-1, 1]) g.box(.09, .12, .02, C.ink, 68.8 + s * 2.4 + e * .14, Y + 4.55, 54.66, { ink: 0 }); }
  g.box(4.5, .95, .2, C.cream, 68.8, Y + 3.5, 55); g.box(4.7, .12, .32, C.wood, 68.8, Y + 4.02, 55); g.text('bowling', { size: .55, x: 68.8, y: Y + 3.62, z: 54.89, ry: Math.PI }); g.text('mind your head. then throw it', { size: .17, weight: 700, px: 40, color: '#6d665f', x: 68.8, y: Y + 3.19, z: 54.89, ry: Math.PI }); g.text('the exit', { size: .5, x: 68.8, y: Y + 3.5, z: 55.11 });
  const po = [[66.5, 60], [66.5, 69], [66.5, 78], [66.5, 87.5]], pw = [[71.4, 60], [71.4, 72.6], [71.4, 77.4], [71.4, 87]]; for (const [x, z] of [...po, ...pw]) { g.box(.14, 3.7, .14, C.dark, x, Y + 1.85, z, { solid: true }); g.box(.26, .12, .26, C.wood, x, Y + 3.7, z); }
  for (let i = 0; i < 4; i++) bunting(g, po[i][0], Y + 3.6, po[i][1], pw[i][0], Y + 3.6, pw[i][1], .55, { bulbs: i % 2 }); for (let i = 0; i < 3; i++) bunting(g, po[i][0], Y + 3.6, po[i][1], po[i + 1][0], Y + 3.6, po[i + 1][1], .8, { bulbs: i % 2 === 0 });
  lamp(G, g, 56, Y, 86.8); lamp(G, g, 71.8, Y, 84.4); lamp(G, g, 56, Y, 72, 3.4);
  for (const [x, z, c] of [[56, 88.4, C.purple], [66.9, 88.4, C.yellow], [73, 73.4, C.green], [78, 73.8, C.purple]]) { g.box(.9, .5, .9, C.wood, x, Y + .25, z, { solid: true }); for (let i = 0; i < 5; i++) { g.box(.05, .4, .05, C.green2, x - .25 + (i * 3 % 5) * .13, Y + .65, z - .2 + i * .1, { ink: 0, sway: .03 }); g.box(.17, .17, .17, i % 2 ? c : C.cream, x - .25 + (i * 3 % 5) * .13, Y + .9, z - .2 + i * .1, { ink: .3, sway: .03 }); } }
  sign(g, 65.9, Y + .0, 88.6, 0, 'lane a is yours', 'lane b is resting', { w: 2.4, h: 1, size: .26, base: .9 });
  G.scene.addStatic(g);
}
function head(g, x, y, z, ry, c, i, s = .56) { const h = g.group(x, y, z, ry); h.box(s, s, s * .92, c, 0, 0, 0); h.box(s * .22, .012, s * .94, C.tape, 0, s / 2, 0, { ink: 0 }); for (const e of [-1, 1]) h.box(s * .12, s * (i === 2 ? .03 : .16), .02, C.ink, e * s * .2, s * .06, s * .465, { ink: 0 }); if (i % 3 === 1) h.box(s * .24, .025, .02, C.ink, 0, -s * .18, s * .465, { ink: 0 }); }
