/* vehicles.js: things to drive. five on land, one on the water, three that drive themselves,
   and the ring road grand prix. handling is arcade: velocity is split into forward and sideways,
   grip eats the sideways part, the handbrake turns the grip off. */
import { clamp, damp, angDiff, rng } from './engine.js';
import { height, onRoad, RING, SPOKES } from './terrain.js';
import { makePerson, animatePerson } from './people.js';

const PI = Math.PI, TAU = PI * 2, H = PI / 2;
const INK = '#3b3835', CREAM = '#f6f1e6', CARD = '#cf9f68', CARD2 = '#b98750', TAPE = '#e3c594', TYRE = '#4d4946', DARK = '#6b665f', GLASS = '#7d939e', STEEL = '#aaa59b', LAMP = '#ffe9b0', TAIL = '#d98b7c', WOOD = '#c79a6b';
const wrap = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };

// ---- the models. ground at y 0, front at +z, so +x is the left side -----------------------------
function wheel(g, x, z, r, w, front, hub = CREAM) {
  const k = g.group(x, r, z); k.cyl(r, w, TYRE, 0, 0, 0, { rz: H }); k.cyl(r * .56, w + .03, hub, 0, 0, 0, { rz: H });
  k.box(w + .06, r * .86, r * .16, STEEL, 0, 0, 0, { ink: 0 }); k.box(w + .06, r * .16, r * .86, STEEL, 0, 0, 0, { ink: 0 }); return { k, r, front };
}
function parcel(g, w, h, d, x, y, z, ry = 0) { const k = g.group(x, y + h / 2, z, ry); k.box(w, h, d, CARD, 0, 0, 0); k.box(.12, .012, d + .01, TAPE, 0, h / 2 + .003, 0, { ink: 0 }); k.box(.12, h * .35, .012, TAPE, 0, h * .32, d / 2 + .003, { ink: 0 }); k.box(.2, .13, .012, CREAM, w * .25, -h * .12, d / 2 + .004, { ink: .3 }); return k; }
const base = () => { const g = new this_.Group(); g.cull = 4; return { g, c: g.group(0, 0, 0), wheels: [], lamps: [], tails: [] }; };
let this_ = null;

function hatch() {
  const m = base(), { g, c } = m, col = '#f0b47c', deep = '#d99a63';
  c.box(1.7, .46, 3.4, col, 0, .62, 0); c.box(1.72, .09, 3.0, deep, 0, .43, 0, { ink: .4 }); c.box(1.54, .1, 1.0, col, 0, .89, 1.12); c.box(.5, .05, .5, deep, 0, .95, 1.12, { ink: .4 });
  c.box(1.44, .6, 1.98, GLASS, 0, 1.16, -.4, { ink: .4 });
  for (const s of [-1, 1]) { for (const z of [.56, -.3, -1.36]) c.box(.12, .62, .12, col, s * .69, 1.15, z, { ink: .5 }); c.box(.05, .06, 1.95, col, s * .73, .88, -.4, { ink: .3 }); c.box(.02, .4, .02, deep, s * .86, .66, -.3, { ink: 0 }); c.box(.02, .4, .02, deep, s * .86, .66, .62, { ink: 0 }); c.box(.05, .05, .2, STEEL, s * .87, .78, -.14, { ink: .3 }); c.box(.22, .05, .05, DARK, s * .84, .98, .56, { ink: 0 }); c.box(.1, .18, .2, col, s * .97, 1.02, .56); for (const z of [1.05, -1.05]) c.box(.06, .16, .92, deep, s * .85, .76, z, { ink: .5 }); }
  c.box(1.54, .1, 2.08, CREAM, 0, 1.5, -.4); c.box(.92, .06, .86, DARK, 0, 1.56, -.18, { ink: .5 }); c.box(.76, .02, .7, '#55514c', 0, 1.59, -.18, { ink: 0 });
  c.box(1.78, .2, .2, CREAM, 0, .46, 1.74); c.box(1.78, .2, .2, CREAM, 0, .46, -1.74); c.box(.8, .16, .04, DARK, 0, .7, 1.71, { ink: .5 }); for (let i = 0; i < 4; i++) c.box(.03, .14, .05, STEEL, -.27 + i * .18, .7, 1.72, { ink: 0 });
  for (const s of [-1, 1]) { m.lamps.push(c.box(.32, .22, .08, LAMP, s * .62, .72, 1.71, { glow: 1 })); c.box(.12, .1, .05, '#F6BD78', s * .8, .56, 1.72, { ink: 0, glow: .5 }); m.tails.push(c.box(.2, .34, .06, TAIL, s * .7, .72, -1.71, { glow: .8 })); c.box(.5, .03, .03, INK, s * .3, .92, .62, { ink: 0, rz: s * .25 }); }
  c.text('box 01', { size: .15, px: 32, bg: CREAM, x: 0, y: .46, z: 1.85, pad: .3 }); c.text('box 01', { size: .15, px: 32, bg: CREAM, x: 0, y: .64, z: -1.715, ry: PI, pad: .3 }); c.cyl(.06, .3, STEEL, -.5, .34, -1.8, { rx: H });
  for (const z of [-1.18, -.86]) { c.box(1.5, .04, .05, DARK, 0, 1.62, z, { ink: 0 }); for (const s of [-1, 1]) c.box(.05, .1, .05, DARK, s * .68, 1.58, z, { ink: 0 }); }
  parcel(c, .56, .34, .46, .4, 1.64, -1.04, .14); const a = m.aerial = c.group(.6, 1.55, .5); a.box(.025, .7, .025, INK, 0, .35, 0, { ink: 0 }); a.box(.13, .13, .13, '#F7DD72', 0, .74, 0);
  for (const s of [-1, 1]) { m.wheels.push(wheel(g, s * .76, 1.05, .35, .27, 1), wheel(g, s * .76, -1.05, .35, .27, 0)); }
  m.seat = [0, .92, -.2, .9]; m.exhaust = [-.5, .34, -1.95]; return m;
}
function van() {
  const m = base(), { g, c } = m, col = CREAM, st = '#CDB6EC', deep = '#a893c9';
  c.box(1.9, .5, 4.3, col, 0, .7, 0); c.box(1.92, .16, 4.32, st, 0, .82, 0, { ink: .5 }); c.box(1.9, 1.48, 2.5, col, 0, 1.68, -.9); c.box(1.8, .1, 2.4, '#e4ddcd', 0, 2.46, -.9, { ink: .5 });
  c.box(1.9, .12, 1.72, col, 0, 2.34, 1.2); c.box(1.9, .34, .14, col, 0, 1.1, 2.07); c.box(1.6, .1, .3, DARK, 0, 1.22, 1.9, { ink: .4 }); c.box(1.88, .16, .1, DARK, 0, 2.2, 2.0, { ink: .3 });
  c.box(1.7, 1.2, .06, '#d8d0c0', 0, 1.66, .4, { ink: .3 }); c.box(.62, .16, .6, DARK, -.42, .98, .78); c.box(.62, .8, .14, DARK, -.42, 1.4, .5); c.box(.62, .16, .6, DARK, .42, .98, .78); c.cyl(.2, .05, INK, -.42, 1.4, 1.55, { rx: 1.0 }); parcel(c, .44, .4, .4, .42, 1.06, .85, .3);
  for (const s of [-1, 1]) {
    c.box(.1, 1.12, .12, col, s * .9, 1.72, 2.03, { ink: .6 }); c.box(.1, 1.12, .12, col, s * .9, 1.72, .44, { ink: .6 }); c.box(.1, .3, 1.5, col, s * .9, 1.1, 1.24); c.box(.05, .05, .22, STEEL, s * .97, 1.14, .7, { ink: .3 }); c.box(.2, .04, .04, DARK, s * 1.02, 1.6, 2.05, { ink: 0 }); c.box(.1, .42, .22, DARK, s * 1.13, 1.6, 2.05);
    c.text('packets', { size: .5, color: '#5b5262', x: s * .966, y: 1.78, z: -.9, ry: s * H }); c.text('delivered, mostly', { size: .17, px: 40, color: '#7a7468', x: s * .966, y: 1.38, z: -.9, ry: s * H });
    m.lamps.push(c.cyl(.16, .1, LAMP, s * .66, 1.02, 2.14, { rx: H, glow: 1 })); c.box(.14, .1, .06, '#F6BD78', s * .84, .72, 2.16, { ink: 0, glow: .5 }); m.tails.push(c.box(.14, .4, .06, TAIL, s * .84, 1.2, -2.17, { glow: .8 })); c.box(.86, 1.3, .04, col, s * .44, 1.62, -2.16); c.box(.04, .3, .05, DARK, s * .1, 1.5, -2.2, { ink: 0 }); c.box(.3, .24, .04, '#6b665f', s * .82, .3, -1.78, { ink: 0 });
    for (const z of [1.35, -1.35]) c.box(.06, .2, 1.02, deep, s * .95, .82, z, { ink: .5 }); c.box(.05, .05, 2.2, DARK, s * .8, 2.6, -.9, { ink: 0 });
  }
  c.text('pkt 02', { size: .16, px: 32, bg: '#F7DD72', x: 0, y: .62, z: 2.27, pad: .3 }); c.text('pkt 02', { size: .16, px: 32, bg: '#F7DD72', x: 0, y: .68, z: -2.165, ry: PI, pad: .3 }); c.box(1.98, .22, .2, DARK, 0, .5, 2.16); c.box(1.98, .22, .16, DARK, 0, .46, -2.18); c.box(1, .2, .05, st, 0, .98, 2.16, { ink: .5 }); c.cyl(.06, .3, STEEL, -.6, .34, -2.2, { rx: H });
  for (const z of [-1.7, -.1]) c.box(1.7, .05, .06, DARK, 0, 2.6, z, { ink: 0 }); parcel(c, .9, .5, .7, -.3, 2.62, -1.35, -.1); parcel(c, .6, .36, .5, .5, 2.62, -1.1, .4); parcel(c, .5, .3, .44, -.25, 3.12, -1.35, .3); c.cyl(.18, .14, STEEL, .3, 2.56, -.25);
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .84, 1.35, .39, .28, 1), wheel(g, s * .84, -1.35, .39, .28, 0));
  m.seat = [-.42, 1.02, .72, .8]; m.exhaust = [-.6, .34, -2.35]; return m;
}
function rickshaw(alt) {
  const m = base(), { g, c } = m, gr = alt ? '#9CCDE8' : '#a3cf90', deep = alt ? '#7fb0cb' : '#86b373', ye = alt ? '#f3ead6' : '#F7DD72', yd = alt ? '#d8ccb0' : '#dfc45b';
  c.box(1.4, .14, 2.5, DARK, 0, .42, -.12, { ink: .5 }); c.box(1.5, .62, 1.0, gr, 0, .76, -.86); c.box(1.52, .1, 1.02, ye, 0, .92, -.86, { ink: .3 }); c.box(1.3, .56, .16, gr, 0, .76, .72); c.box(.86, .7, .34, gr, 0, .8, .94); c.box(.6, .16, .7, deep, 0, .68, 1.28); c.box(.5, .1, .3, deep, 0, 1.18, .9, { ink: .4 });
  c.box(1.3, .16, .5, '#a9805c', 0, 1.0, -.62); c.box(1.3, .5, .12, '#a9805c', 0, 1.3, -1.0); c.box(.6, .14, .42, DARK, 0, .84, .1); c.box(.4, .32, .3, deep, 0, .62, .1, { ink: .4 });
  for (const s of [-1, 1]) {
    c.box(.07, 1.12, .07, yd, s * .66, 1.5, .76, { ink: .5 }); c.box(.06, 1.0, .06, yd, s * .7, 1.52, -.36, { ink: .5 }); c.box(.07, .86, .92, ye, s * .72, 1.6, -.9); c.box(.02, .34, .4, GLASS, s * .765, 1.68, -.9, { ink: .4 });
    c.box(.28, .05, .05, INK, s * .26, 1.2, .62, { ink: 0 }); c.box(.05, .3, .05, DARK, s * .68, 1.2, .86, { ink: 0 }); c.box(.16, .14, .05, DARK, s * .8, 1.4, .84); c.box(.16, .16, .06, '#F6BD78', s * .55, .82, .83, { glow: .6 }); m.tails.push(c.box(.16, .2, .05, TAIL, s * .62, .8, -1.38, { glow: .8 })); c.box(.06, .2, .7, deep, s * .77, .56, -.82, { ink: .5 });
    c.box(.05, .16, .05, '#CDB6EC', s * .5, 1.88, .82, { ink: 0 }); c.box(.05, .1, .05, '#F6BD78', s * .3, 1.92, .82, { ink: 0 });
  }
  m.lamps.push(c.cyl(.15, .12, LAMP, 0, .92, 1.14, { rx: H, glow: 1 })); c.cyl(.18, .06, STEEL, 0, .92, 1.1, { rx: H }); c.box(1.3, .07, .06, yd, 0, 1.12, .8, { ink: .4 });
  c.box(1.56, .1, 2.34, ye, 0, 2.06, -.24); c.box(1.36, .1, 2.0, ye, 0, 2.15, -.3, { ink: .6 }); c.box(1.58, .06, .1, yd, 0, 2.0, .92, { ink: .3 }); c.box(1.5, .94, .07, ye, 0, 1.56, -1.36); c.box(.7, .26, .03, GLASS, 0, 1.78, -1.4, { ink: .4 }); c.text('horn ok please', { size: .16, px: 40, x: 0, y: 1.42, z: -1.4, ry: PI, color: '#5d6b4e' }); c.box(1.5, .12, .12, STEEL, 0, .44, -1.4, { ink: .5 }); c.text(alt ? 'auto 07' : 'auto 03', { size: .14, px: 32, bg: CREAM, x: 0, y: .66, z: -1.375, ry: PI, pad: .3 });
  c.box(.16, .2, .14, CREAM, .48, 1.24, .66); c.cyl(.05, .2, STEEL, -.5, .36, -1.42, { rx: H }); if (!alt) parcel(c, .62, .34, .5, .15, 2.2, -.7, -.2); else { c.box(.9, .22, .5, '#c98f7d', 0, 2.3, -.5); c.box(.94, .05, .1, DARK, 0, 2.42, -.5, { ink: 0 }); }
  m.wheels.push(wheel(g, 0, 1.24, .31, .2, 1), wheel(g, .62, -.82, .31, .2, 0), wheel(g, -.62, -.82, .31, .2, 0));
  m.seat = [0, .92, .08, .74]; m.exhaust = [-.5, .36, -1.55]; return m;
}
function tractor() {
  const m = base(), { g, c } = m, col = '#c98f7d', deep = '#ab7363';
  c.box(.6, .34, 2.5, DARK, 0, .72, .1); c.box(.84, .62, 1.5, col, 0, 1.16, .82); c.box(.7, .08, 1.4, deep, 0, 1.51, .82, { ink: .4 }); c.box(.7, .5, .06, INK, 0, 1.14, 1.58, { ink: .3 }); for (let i = 0; i < 4; i++) c.box(.62, .04, .03, STEEL, 0, .98 + i * .11, 1.62, { ink: 0 });
  for (const s of [-1, 1]) { m.lamps.push(c.cyl(.12, .1, LAMP, s * .54, 1.3, 1.5, { rx: H, glow: 1 })); c.box(.2, .05, .05, DARK, s * .46, 1.3, 1.45, { ink: 0 }); for (let i = 0; i < 4; i++) c.box(.02, .26, .06, deep, s * .43, 1.14, .5 + i * .2, { ink: 0 }); c.box(.4, .1, 1.2, col, s * .78, 1.6, -.62); c.box(.4, .46, .1, col, s * .78, 1.36, -1.22); m.tails.push(c.box(.16, .12, .06, TAIL, s * .8, 1.5, -1.29, { glow: .8 })); c.box(.34, .06, .5, DARK, s * .5, .62, .02, { ink: .4 }); }
  c.box(.9, .1, .9, DARK, 0, .92, -.5, { ink: .5 }); c.box(.56, .12, .5, '#8d6a4a', 0, 1.22, -.62); c.box(.56, .46, .1, '#8d6a4a', 0, 1.5, -.88); c.box(.12, .3, .12, DARK, 0, 1.05, -.62, { ink: 0 }); c.cyl(.05, .6, DARK, 0, 1.52, -.06, { rx: -.5 }); c.cyl(.22, .05, INK, 0, 1.76, -.2, { rx: -.5 + .0 });
  c.cyl(.055, .9, STEEL, .26, 1.92, 1.1); c.box(.16, .04, .16, STEEL, .26, 2.42, 1.12, { rx: -.4, ink: .4 }); c.cyl(.12, .3, DARK, .26, 1.66, 1.1); c.cyl(.1, .22, DARK, -.22, 1.62, .9);
  c.box(.9, .1, .5, WOOD, 0, .8, -1.36); for (const z of [-1.14, -1.6]) c.box(.94, .26, .06, WOOD, 0, .96, z); for (const s of [-1, 1]) c.box(.06, .26, .5, WOOD, s * .46, .96, -1.37); c.sphere(.17, '#B7DFA4', -.2, 1.04, -1.36, { ink: 0 }); c.sphere(.15, '#F6BD78', .12, 1.02, -1.42, { ink: 0 }); c.sphere(.14, '#B7DFA4', .3, 1.02, -1.28, { ink: 0 });
  c.text('slow. sorry.', { size: .17, px: 40, bg: '#F7DD72', x: 0, y: 1.2, z: -1.64, ry: PI, pad: .4 });
  for (const s of [-1, 1]) { const w = wheel(g, s * .78, -.62, .76, .36, 0, '#F7DD72'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; w.k.box(.38, .16, .1, '#3f3c39', 0, Math.cos(a) * .76, Math.sin(a) * .76, { rx: a, ink: 0 }); } m.wheels.push(w, wheel(g, s * .62, 1.12, .42, .24, 1, '#F7DD72')); }
  m.seat = [0, 1.36, -.6, .9]; m.exhaust = [.26, 2.45, 1.1]; m.puffUp = true; return m;
}
function trolley() {
  const m = base(), { g, c } = m, wire = '#a9a59d', o = { ink: 0 }, W = .56, L = .92;
  c.box(1.0, .06, 1.7, wire, 0, .52, 0, { ink: .3 }); for (const y of [.68, .84, 1.0, 1.16]) { const f = 1 + (y - .5) * .12; for (const s of [-1, 1]) { c.box(.035, .035, L * 2 * f, wire, s * W * f, y, 0, o); c.box(W * 2 * f, .035, .035, wire, 0, y, s * L * f, o); } }
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) c.box(.028, .66, .028, wire, s * (W + .04), .85, -L + i * L / 4, { ink: 0, rz: -s * .06 }); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) c.box(.028, .66, .028, wire, -W + i * W / 3, .85, s * (L + .05), { ink: 0, rx: s * .08 });
  for (const s of [-1, 1]) { c.box(.06, .06, 1.7, DARK, s * .44, .3, 0, { ink: .3 }); c.box(.06, .5, .06, DARK, s * .44, .42, -.72, { ink: 0, rx: .3 }); c.box(.06, .3, .06, DARK, s * .44, .42, .7, { ink: 0 }); c.box(.06, .5, .06, DARK, s * .52, 1.24, -1.06, { ink: 0, rx: -.4 }); c.box(.07, .09, 1.9, '#c98f7d', s * .63, 1.2, 0, { ink: .4 }); m.tails.push(c.box(.12, .1, .05, TAIL, s * .5, 1.1, -1.06, { glow: .8 })); }
  c.box(1.32, .1, .1, '#c98f7d', 0, 1.46, -1.16); c.box(.4, .16, .06, CREAM, 0, 1.46, -1.22); m.lamps.push(c.cyl(.12, .16, LAMP, 0, 1.24, 1.08, { rx: H, glow: 1 })); c.box(.3, .1, .06, DARK, 0, 1.12, 1.06, o);
  c.text('not stolen', { size: .16, px: 40, bg: CREAM, x: 0, y: .82, z: 1.02, pad: .4 }); c.text('not stolen', { size: .16, px: 40, bg: CREAM, x: 0, y: .9, z: -1.03, ry: PI, pad: .4 }); parcel(c, .4, .34, .36, .28, .56, .62, .3); c.box(.12, .7, .12, '#d9ab6c', -.4, .95, .66, { rz: .25, rx: .2 }); c.sphere(.17, '#B7DFA4', -.12, .72, .72, o);
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .44, .72, .15, .1, 1, STEEL), wheel(g, s * .44, -.72, .15, .1, 0, STEEL));
  m.seat = [0, .72, -.35, .92]; m.arms = true; return m;
}
function boat() {
  const m = base(), { g, c } = m, hull = CREAM, bl = '#9CCDE8', deep = '#7fb0cb';
  c.box(1.6, .3, 2.9, deep, 0, -.12, -.3); c.box(1.52, .08, 2.8, WOOD, 0, .12, -.3, { ink: .3 }); for (const z of [-1.2, -.6, 0, .6]) c.box(1.5, .015, .03, '#a67d52', 0, .165, z, { ink: 0 });
  for (const s of [-1, 1]) { c.box(.14, .5, 3.0, hull, s * .8, .26, -.3); c.box(.2, .08, 3.04, WOOD, s * .8, .54, -.3, { ink: .5 }); c.box(.02, .14, 2.9, bl, s * .885, .3, -.3, { ink: 0 }); for (const z of [-1.1, .3]) { c.cyl(.2, .12, TYRE, s * .95, .16, z, { rz: H }); c.box(.02, .3, .03, CREAM, s * .9, .42, z, { ink: 0 }); } c.text('ping', { size: .26, x: s * .9, y: .34, z: .82, ry: s * H, color: '#5b7280' }); }
  c.box(1.74, .56, .14, hull, 0, .26, -1.8); c.box(1.36, .56, .62, hull, 0, .26, 1.44); c.box(.98, .54, .42, hull, 0, .29, 1.92); c.box(.56, .5, .32, hull, 0, .33, 2.24); c.box(1.42, .08, .66, WOOD, 0, .56, 1.44, { ink: .5 }); c.box(1.04, .08, .44, WOOD, 0, .58, 1.92, { ink: .5 }); c.box(.62, .08, .34, WOOD, 0, .6, 2.24, { ink: .5 }); c.box(1.2, .3, .5, deep, 0, -.1, 1.38); c.box(.8, .26, .4, deep, 0, -.06, 1.84);
  c.box(1.5, .1, .44, WOOD, 0, .46, -.62); c.box(1.3, .3, .3, WOOD, 0, .28, -.62, { ink: .4 }); c.box(1.5, .1, .34, WOOD, 0, .46, .52); c.box(1.3, .34, .06, GLASS, 0, .78, 1.1, { rx: -.3 }); for (const s of [-1, 1]) c.box(.05, .4, .06, WOOD, s * .67, .76, 1.1, { rx: -.3, ink: .3 });
  c.box(.36, .5, .4, '#c98f7d', 0, .76, -2.0); c.box(.38, .1, .42, CREAM, 0, .72, -2.0, { ink: .4 }); c.box(.14, .9, .18, DARK, 0, .14, -2.02, { ink: .3 }); c.box(.05, .05, .5, INK, -.12, .92, -1.62, { ink: 0 }); m.prop = c.group(0, -.26, -2.16); m.prop.box(.4, .08, .04, STEEL, 0, 0, 0); m.prop.box(.08, .4, .04, STEEL, 0, 0, 0);
  m.lamps.push(c.box(.16, .2, .16, LAMP, 0, .76, 2.2, { glow: 1 })); c.box(.2, .04, .2, DARK, 0, .88, 2.2, { ink: 0 }); m.tails.push(c.box(.1, .1, .06, TAIL, .7, .64, -1.86, { glow: .8 })); c.box(.04, 1.3, .04, WOOD, .68, 1.1, -1.72, { ink: 0 }); m.aerial = c.group(.68, 1.55, -1.74); m.aerial.box(.02, .3, .5, '#F6BD78', 0, 0, -.26, { sway: .05 }); m.aerial.box(.02, .1, .5, CREAM, .005, 0, -.26, { sway: .05, ink: 0 });
  const r = c.group(-.42, .66, 1.42); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; r.box(.15, .1, .15, i % 2 ? CREAM : '#e5a08e', Math.cos(a) * .22, 0, Math.sin(a) * .22, { ry: -a, ink: .3 }); } parcel(c, .5, .36, .42, .3, .16, .06, .3); c.cyl(.16, .1, '#d9c79c', .4, .66, 1.5);
  m.seat = [0, .62, -.6, .92]; return m;
}
function washer() {
  const m = base(), { g, c } = m; c.box(1.44, .16, 1.6, DARK, 0, .42, 0); c.box(1.36, 1.5, 1.34, '#f1eee6', 0, 1.26, 0); c.box(1.42, .08, 1.4, '#dcd6ca', 0, 2.04, 0, { ink: .6 }); c.box(1.3, .26, .05, '#dcd6ca', 0, 1.82, .69, { ink: .5 }); c.box(.42, .14, .05, CREAM, .36, 1.82, .73, { ink: .5 }); c.cyl(.08, .06, '#9CCDE8', -.2, 1.82, .74, { rx: H }); c.cyl(.06, .06, '#F6BD78', -.42, 1.82, .74, { rx: H });
  c.cyl(.5, .08, STEEL, 0, 1.18, .7, { rx: H }); c.cyl(.4, .1, '#8fa9b5', 0, 1.18, .71, { rx: H }); const d = m.drum = c.group(0, 1.18, .775); [['#F6BD78', .2, .1], ['#9CCDE8', -.17, .14], ['#CDB6EC', .03, -.2], ['#F7DD72', -.18, -.12]].forEach(([k, x, y], i) => d.box(.2, .14, .02, k, x, y, 0, { rz: i, ink: .3 })); c.box(.06, .22, .08, DARK, -.5, 1.18, .76, { ink: .3 });
  for (const s of [-1, 1]) { m.lamps.push(c.cyl(.13, .1, LAMP, s * .5, .6, .74, { rx: H, glow: 1 })); m.tails.push(c.box(.16, .16, .05, TAIL, s * .5, .7, -.7, { glow: .8 })); c.box(.1, .3, .2, '#dcd6ca', s * .74, 1.5, .3); }
  c.cyl(.09, .7, STEEL, -.3, 1.0, -.76, { rx: .5 }); c.text('1400 rpm', { size: .2, px: 40, x: 0, y: 1.5, z: -.68, ry: PI, color: '#7a7468' }); c.box(.5, .22, .4, '#B7DFA4', .1, 2.18, -.2); c.box(.2, .1, .2, CREAM, .1, 2.34, -.2, { ink: .4 });
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .7, .6, .34, .24, 1), wheel(g, s * .7, -.6, .34, .24, 0)); m.exhaust = [-.3, .7, -1.0]; m.foam = true; return m;
}
function boxcar() {
  const m = base(), { g, c } = m; c.box(1.3, .14, 1.9, WOOD, 0, .42, 0); c.box(1.5, 1.2, 1.7, CARD, 0, 1.12, 0); c.box(.3, .014, 1.72, TAPE, 0, 1.727, 0, { ink: .3 }); c.box(.3, .3, .014, TAPE, 0, 1.57, .857, { ink: .3 }); c.box(1.52, .02, 1.72, CARD2, 0, .8, 0, { ink: 0 });
  for (const s of [-1, 1]) { c.box(.06, .5, 1.6, CARD2, s * .9, 1.85, 0, { rz: -s * .9 }); c.box(.16, .24, .03, '#3b2f26', s * .32, 1.26, .86, { ink: 0 }); c.box(.05, .07, .035, CREAM, s * .32 + .03, 1.32, .865, { ink: 0 }); c.box(.2, .1, .02, '#e5a08e', s * .54, 1.04, .86, { ink: 0 }); m.lamps.push(c.box(.24, .16, .08, LAMP, s * .5, .62, .9, { glow: 1 })); m.tails.push(c.box(.2, .14, .05, TAIL, s * .54, .72, -.88, { glow: .8 })); c.text('↑ this way up', { size: .2, px: 40, x: s * .757, y: 1.2, z: 0, ry: s * H, color: '#7d5a35' }); }
  c.box(.3, .06, .03, '#3b2f26', 0, 1.0, .86, { ink: 0 }); c.text('fragile\n(emotionally)', { size: .2, px: 40, x: 0, y: 1.25, z: -.857, ry: PI, color: '#7d5a35' }); const a = m.aerial = c.group(-.5, 1.7, -.5); a.box(.03, .9, .03, INK, 0, .45, 0, { ink: 0 }); a.box(.4, .26, .02, '#F7DD72', .2, .8, 0);
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .74, .62, .36, .2, 1, '#9CCDE8'), wheel(g, s * .74, -.62, .36, .2, 0, '#F6BD78')); m.exhaust = [.3, .4, -1]; return m;
}

// ---- how each one drives --------------------------------------------------------------------------
const SPEC = {
  hatch: { name: 'the hatchback', make: hatch, acc: 12, top: 19, turn: 2.35, grip: 7.5, mass: 1, hw: .87, hd: 1.8, ht: 1.6, eye: 2.0, zoom: 1.12, roll: 1, horn: 1 },
  van: { name: 'the packet van', make: van, acc: 9, top: 16.5, turn: 1.95, grip: 6.5, mass: 2, hw: .97, hd: 2.25, ht: 2.5, eye: 2.7, zoom: 1.35, roll: 1.7, horn: .75 },
  rick: { name: 'the auto-rickshaw', make: rickshaw, acc: 10, top: 14.5, turn: 2.9, grip: 6, mass: .8, hw: .78, hd: 1.5, ht: 2.2, eye: 2.4, zoom: 1.12, roll: 2.3, horn: 1.45 },
  tractor: { name: 'the tractor', make: tractor, acc: 7, top: 9.5, turn: 2.3, grip: 9, mass: 3, hw: .98, hd: 1.65, ht: 1.6, eye: 2.6, zoom: 1.2, roll: .7, horn: .55, grass: 1 },
  trolley: { name: 'the shopping trolley', make: trolley, acc: 9, top: 13.5, turn: 3.1, grip: 2.2, mass: .35, hw: .62, hd: 1.08, ht: 1.2, eye: 1.9, zoom: 1.0, roll: .8, horn: 1.9, quiet: true },
  boat: { name: 'the boat', make: boat, acc: 7.5, top: 14.5, turn: 1.5, grip: 1.5, mass: 1.6, hw: .9, hd: 2.2, ht: .6, eye: 2.2, zoom: 1.3, roll: -1.6, horn: .45, boat: true },
  washer: { name: 'the washing machine', make: washer, acc: 11, top: 27, turn: 2.6, grip: 8, mass: 1.1, hw: .8, hd: .9, ht: 2, roll: 2, horn: .9 },
  boxcar: { name: 'the box', make: boxcar, acc: 11, top: 27, turn: 2.6, grip: 7, mass: .8, hw: .8, hd: .95, ht: 1.8, roll: 2.4, horn: 1.3 },
  rick2: { name: 'the other rickshaw', make: () => rickshaw(true), acc: 11, top: 27, turn: 2.6, grip: 8, mass: .9, hw: .78, hd: 1.5, ht: 2.2, roll: 2, horn: 1.6 }
};
/* parked beside the plaza ends of the spokes, nose turned a little towards the road */
const BAYS = { hatch: [6, -17.5, PI + .5], van: [-6, -18, PI - .45], rick: [18, 6, H + .5], trolley: [-6, 17.5, .5], tractor: [-18, -6, -H + .5], boat: [-121, 14.5, -H] };

export default function install(G) {
  const { phys, input } = G, P = G.player, au = (n, o) => G.audio.play(n, o); this_ = G; const rand = rng(77);
  const list = [], bots = []; let cur = null, race = null, hinted = false;

  // ---- particles and tyre marks: one group, two pools -------------------------------------------------
  const FX = new G.Group(), PN = G.low ? 60 : 120, MN = G.low ? 40 : 90, parts = [], marks = []; let pi = 0, mi = 0;
  for (let i = 0; i < PN; i++) { const p = FX.box(.2, .2, .2, CREAM, 0, 0, 0, { ink: 0 }); p.visible = false; parts.push({ p, t: 0 }); }
  for (let i = 0; i < MN; i++) { const p = FX.box(.22, .02, .6, '#8f887d', 0, 0, 0, { ink: 0 }); p.visible = false; marks.push({ p, t: 0 }); } G.scene.add(FX);
  /* puff(x, y, z, colour, {n, s size, v spread, up, life, g gravity, vx, vz, grow, flat, e}) */
  function puff(x, y, z, c, o = {}) {
    for (let i = o.n || 1; i--;) { const q = parts[pi = (pi + 1) % PN], v = o.v ?? 1; q.life = q.t = (o.life || .7) * (.7 + Math.random() * .6); q.s = (o.s || .2) * (.7 + Math.random() * .6); q.vx = (o.vx || 0) + (Math.random() - .5) * 2 * v; q.vz = (o.vz || 0) + (Math.random() - .5) * 2 * v; q.vy = (o.up ?? 1) * (.6 + Math.random() * .8); q.g = o.g || 0; q.grow = o.grow || 0; q.flat = o.flat; q.p.visible = true; q.p.e = o.e || 0; q.p.set({ c, x: x + (Math.random() - .5) * .2, y, z: z + (Math.random() - .5) * .2, w: q.s, h: o.flat ? .03 : q.s, d: q.s, ry: Math.random() * 3, rx: 0 }); }
  }
  function fx(dt) {
    for (const q of parts) if (q.t > 0) { q.t -= dt; const p = q.p; if (q.t <= 0) { p.visible = false; continue; } q.vy -= q.g * dt; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt; q.vx *= 1 - 1.5 * dt; q.vz *= 1 - 1.5 * dt; const u = q.t / q.life, s = q.s * (1 + q.grow * (1 - u)) * Math.min(1, u * 2.4); if (q.g && p.y < phys.height(p.x, p.z) + .05) { p.y = phys.height(p.x, p.z) + .05; q.vy *= -.4; } p.w = p.d = s; p.h = q.flat ? .03 : s; if (!q.flat) { p.ry += dt * 3; if (q.g) p.rx += dt * 5; } p.dirty = true; }
    for (const q of marks) if (q.t > 0) { q.t -= dt; if (q.t <= 0) q.p.visible = false; else if (q.t < 2) { q.p.w = .22 * q.t / 2; q.p.dirty = true; } }
  }
  function mark(v, w, len) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), k = w.k, q = marks[mi = (mi + 1) % MN]; q.t = 7; q.p.visible = true; q.p.set({ x: v.x + k.x * c + k.z * s, z: v.z - k.x * s + k.z * c, y: v.y + .035, w: .22, d: len, ry: Math.atan2(v.vx, v.vz), c: onRoad(v.x, v.z) ? '#958e83' : '#9fb489' }); }

  // ---- making one ----------------------------------------------------------------------------------------
  function make(type, x, z, yaw, bot) {
    const S = SPEC[type], m = S.make(), v = { type, spec: S, name: S.name, m, g: m.g, x, z, y: 0, yaw, home: [x, z, yaw], vx: 0, vy: 0, vz: 0, speed: 0, fwd: 0, yv: 0, steer: 0, grounded: true, boost: 0, charge: 0, float: 0, eye: S.eye, zoom: S.zoom, bot, r: S.hw, off: Math.max(0, S.hd - S.hw), sus: 0, susv: 0, vis: 0, climb: 0, spin: 0, acc: 0, slip: 0, smoke: 0, ctl: { th: 0, st: 0, hb: false } };
    v.y = v.vis = S.boat ? 0 : phys.groundAt(x, z); v.col = phys.add({ kind: 'box', x, z, hw: S.hw, hd: S.hd, yaw, y0: v.y, y1: v.y + S.ht, vehicle: v, onTouch(b) { if (b === P && !v.bot && v !== cur) { const k = .5 / S.mass, dx = v.x - P.x, dz = v.z - P.z, l = Math.hypot(dx, dz) || 1; if (P.y > v.y + S.ht - .3) return; v.vx += dx / l * k * Math.min(1, P.speed / 4); v.vz += dz / l * k * Math.min(1, P.speed / 4); } } });
    m.g.at(x, v.y, z, yaw); G.scene.add(m.g); (bot ? bots : list).push(v);
    if (!bot) v.act = G.addInteract({ x, y: v.y, z, r: S.boat ? 5 : S.hd + 1.8, label: type === 'trolley' ? 'get in the trolley' : 'drive ' + S.name.replace(/^the (packet )?/, 'the '), use: () => enter(v), when: () => !cur && !v.float });
    return v;
  }
  const bodyF = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, h: 1.6 }, offR = [];
  function place(v, x, z, yaw, y) { v.x = x; v.z = z; v.yaw = yaw; v.y = v.spec.boat ? 0 : y ?? phys.groundAt(x, z, 1e3, 0); v.vis = v.y; v.vx = v.vy = v.vz = v.yv = v.steer = v.speed = v.fwd = v.boost = v.charge = v.float = v.climb = v.sus = v.susv = v.lean = 0; v.g.rx = v.g.rz = v.m.c.rx = v.m.c.rz = v.m.c.y = 0; v.grounded = true; sync(v, 0); }
  function sync(v, dt) {
    v.col.move(v.x, v.z, v.yaw, v.y + (v.spec.boat ? -.5 : 0), v.y + v.spec.ht); v.g.at(v.x, v.vis, v.z, v.yaw); if (v.act) { v.act.x = v.x; v.act.z = v.z; v.act.y = v.y + (v.spec.boat ? 1 : 0); }
    for (const w of v.m.wheels) { w.k.rx = (w.k.rx + v.fwd * dt / w.r) % TAU; if (w.front) w.k.ry = -v.steer * .5; }
  }
  const crash = (v, f, x, z) => { if (f < 2.5) return; const d = Math.hypot(v.x - P.x, v.z - P.z); if (d > 45) return; au('thud', { v: clamp(f / 14, .1, 1) * (1 - d / 50), p: 1.2 - v.spec.mass * .12 }); if (v === cur) G.shake(clamp(f / 22, .05, .6)); if (f > 5) puff(x, v.y + .6, z, CREAM, { n: 5, s: .16, v: 3, up: 3, g: 12, life: .6 }); v.susv += f * .06; };

  // ---- one step of driving -----------------------------------------------------------------------------------
  function sim(v, dt) {
    const S = v.spec, k = v.ctl; let s = Math.sin(v.yaw), c = Math.cos(v.yaw), vf = v.vx * s + v.vz * c; const wet = S.boat || v.float > 0, drive = v === cur || v.bot, was = vf;
    v.steer = damp(v.steer, k.st, Math.abs(k.st) > Math.abs(v.steer) ? 8 : 12, dt); v.boost = Math.max(0, v.boost - dt); const road = S.boat || S.grass || onRoad(v.x, v.z, .6) || Math.hypot(v.x, v.z) < 14, top = S.top * (road ? 1 : .8) * (v.boost > 0 ? 1.42 : 1) * (v.float ? .15 : 1), hb = k.hb && !wet && v.grounded;
    // turning: slow at a crawl, quick in town, calmer at speed
    let w = -v.steer * S.turn * vf / (Math.abs(vf) + 3.2) / (1 + (vf / 32) ** 2) * (v.grounded ? 1 : .3); if (hb) w *= 1.5; v.yaw += (w + v.yv) * dt; v.yv *= Math.exp(-5 * dt);
    s = Math.sin(v.yaw); c = Math.cos(v.yaw); vf = v.vx * s + v.vz * c; let vl = v.vx * c - v.vz * s;
    if (v.grounded) {
      const th = v.boost > 0 ? Math.max(k.th, .6) : k.th;
      if (th > .02) vf += vf < -.5 ? 24 * th * dt : vf < top ? S.acc * th * (v.boost > 0 ? 2.4 : 1) * (1 - (Math.max(0, vf) / top) ** 2 * .9) * dt : 0; else if (th < -.02) vf += vf > .6 ? 24 * th * dt : vf > -S.top * .42 ? S.acc * .8 * th * dt : 0;
      else vf -= (vf * (drive ? .5 : 1.6) + Math.sign(vf) * Math.min(Math.abs(vf) / dt * .5, drive ? 1.2 : 2.5)) * dt;
      if (vf > top) vf -= (vf - top) * 1.6 * dt; if (hb) vf -= vf * .42 * dt;
      const gr = hb ? Math.min(1.5, S.grip) : S.grip, nl = vl * Math.exp(-gr * dt); if (drive && Math.abs(vf) > 2) vf += Math.sign(vf) * (Math.abs(vl) - Math.abs(nl)) * .5; vl = nl;
    }
    v.vx = vf * s + vl * c; v.vz = vf * c - vl * s; v.fwd = vf; v.slip = Math.abs(vl); v.speed = vf; v.acc = damp(v.acc, (vf - was) / dt, 8, dt);
    // drift long enough and letting go gives a push
    if (hb && v.slip > 2 && Math.abs(vf) > 5) v.charge = Math.min(1.6, v.charge + dt); else if (v.charge) { if (v.charge > .7 && !k.hb) { v.boost = Math.max(v.boost, v.charge * .6); if (v === cur) { au('whoosh', { v: .5 }); G.shake(.12); } } if (!k.hb || Math.abs(vf) < 4) v.charge = 0; }
    move(v, dt); look(v, dt, w, vf); if (!v.bot || Math.abs(v.x - P.x) + Math.abs(v.z - P.z) < 70) trail(v, dt, vf, road, wet);
  }
  function move(v, dt) {
    const S = v.spec, dist = Math.hypot(v.vx, v.vz) * dt, n = Math.max(1, Math.ceil(dist / .35)), h = dt / n, step = .62, lift = S.boat ? 0 : step;
    for (let i = 0; i < n; i++) {
      v.x += v.vx * h; v.z += v.vz * h; const s = Math.sin(v.yaw), c = Math.cos(v.yaw);
      for (let q = v.off ? -1 : 0; q <= 1; q += v.off ? 2 : 1) {
        const b = bodyF, ox = s * v.off * q, oz = c * v.off * q; b.x = v.x + ox; b.z = v.z + oz; b.y = v.y; if (!S.boat && v.grounded) b.y = clamp(phys.groundAt(b.x, b.z, v.y + step, .1), v.y, v.y + .8); const by = b.y; b.vx = v.vx; b.vz = v.vz; b.vy = v.vy; b.r = v.r; b.h = S.ht; b.self = v.col; b.vehicle = v; const x0 = b.x, z0 = b.z;
        // ground that is too high (or for the boat, not deep enough) is a wall
        const bad = S.boat ? (x, z) => phys.height(x, z) > -.45 : (x, z) => phys.height(x, z) > by + step;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (bad(b.x + dx * v.r * .8, b.z + dz * v.r * .8)) { b.x -= dx * .08; b.z -= dz * .08; hit(v, -dx, -dz, q, null, x0, z0); }
        // a ramp whose near edge is low enough to roll onto is ground, not a wall
        offR.length = 0; phys.near(b.x, b.z, v.r + .1, (o) => { if (o.kind === 'ramp' && phys.topAt(o, b.x, b.z) <= by + step) offR.push(o); }); for (const o of offR) o.on = false;
        const hits = phys.pushOut(b, lift); for (const o of offR) o.on = true; for (const e of hits) hit(v, e.nx, e.nz, q, e.c, b.x, b.z);
        v.x += b.x - x0; v.z += b.z - z0;
      }
    }
    const far = Math.max(Math.abs(v.x), Math.abs(v.z)); if (far > 151) { v.x *= 151 / far; v.z *= 151 / far; v.vx *= .9; v.vz *= .9; if (v === cur && !v.told) { v.told = 1; G.ui.toast('the sea goes on. the island does not'); } }
    if (S.boat) { v.y = v.vy = 0; v.grounded = true; v.gF = v.gB = 0; return; }
    // two axles: the car stands on the average, and leans on the difference
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), a = S.hd * .62; let f = phys.groundAt(v.x + s * a, v.z + c * a, v.y + step + .25, .1), r = phys.groundAt(v.x - s * a, v.z - c * a, v.y + step + .25, .1); const m = phys.groundAt(v.x, v.z, v.y + step, .1), g = Math.max((f + r) / 2, m - .3), y0 = v.y;
    if (v.float > 0) { v.y = damp(v.y, -.45 + Math.sin(G.time * 5) * .12, 5, dt); v.vy = 0; v.grounded = true; v.gF = v.gB = v.y; return; }
    if (g < -.55 && v.y < .3) { v.float = 1.5; au('splash'); puff(v.x, .1, v.z, '#eaf4f7', { n: 16, s: .3, v: 4, up: 5, g: 12, life: .9 }); return; }
    v.vy -= 25 * dt; v.y += v.vy * dt; const gap = v.grounded ? (v.climb > 2 ? .06 : v.speed > 11 ? .22 : .6) : 0;
    if (v.y <= g || (v.grounded && y0 - g < gap)) {
      if (!v.grounded) { const f2 = -v.vy; if (f2 > 3) { v.susv -= f2 * .3; if (v === cur) { au('land', { v: clamp(f2 / 12, .2, 1) }); G.shake(clamp(f2 / 40, 0, .3)); } puff(v.x, g + .1, v.z, '#d9cfb8', { n: 6, s: .25, v: 2.5, up: .8, grow: 1 }); } }
      const d = g - y0; v.climb = d > .3 || d < -.3 ? v.climb * .5 : damp(v.climb, d / dt, 14, dt); if (d > .1 && v.grounded) v.susv -= d * 4; v.y = g; v.vy = 0; v.grounded = true;
    } else if (v.grounded) { v.grounded = false; v.vy = clamp(v.climb, 0, 9); v.y = y0 + v.vy * dt; v.climb = 0; }
    v.gF = Math.max(f, v.y - 1); v.gB = Math.max(r, v.y - 1);
  }
  function hit(v, nx, nz, q, col, x, z) {
    const o = col && col.vehicle, vn = (v.vx - (o ? o.vx : 0)) * nx + (v.vz - (o ? o.vz : 0)) * nz; if (vn >= 0) return; const e = o ? .5 : .32, side = nx * Math.cos(v.yaw) - nz * Math.sin(v.yaw);
    if (o) { const im = -(1 + e) * vn / (1 / v.spec.mass + 1 / o.spec.mass); v.vx += nx * im / v.spec.mass; v.vz += nz * im / v.spec.mass; o.vx -= nx * im / o.spec.mass; o.vz -= nz * im / o.spec.mass; o.yv += (Math.random() - .5) * im * .08; o.bump = .6; }
    else { v.vx -= nx * vn * (1 + e); v.vz -= nz * vn * (1 + e); }
    v.yv = clamp(v.yv + side * -vn * .13 * q, -2.5, 2.5); crash(v, -vn, x - nx * v.r, z - nz * v.r);
  }
  /* the parts of the model that make it look heavy */
  function look(v, dt, w, vf) {
    const S = v.spec, c = v.m.c; v.vis = v.grounded ? damp(v.vis, v.y, 20, dt) : damp(v.vis, v.y, 50, dt); v.susv += (-v.sus * 210 - v.susv * 13) * dt; v.sus = clamp(v.sus + v.susv * dt, -.16, .2);
    const tilt = v.grounded ? -Math.atan2(v.gF - v.gB, S.hd * 1.24) : clamp(-v.vy * .035, -.3, .35); v.g.rx = damp(v.g.rx, tilt, v.grounded ? 14 : 4, dt);
    const lat = clamp(w * vf, -26, 26); v.lean = damp(v.lean || 0, lat, 9, dt); c.rz = v.lean * .0062 * S.roll + (v.float ? Math.sin(G.time * 3) * .12 : 0); c.rx = damp(c.rx, clamp(-v.acc * .0055, -.12, .13), 9, dt); c.y = v.sus; const sq = clamp(v.sus * .5, -.07, .07); c.sy = 1 + sq; c.sx = c.sz = 1 - sq * .5;
    if (S.boat) { const t = G.time, k = clamp(vf / S.top, 0, 1); v.vis = Math.sin(t * 1.5) * .05 + .04 + k * .1; v.g.rx = Math.sin(t * 1.2 + 1) * .025 - k * .1 + Math.sin(t * 9) * .012 * k; v.g.rz = Math.sin(t * 1.7) * .035; v.m.prop.rz += vf * dt * 4; }
    if (v.m.aerial && !S.boat) { v.m.aerial.rx = damp(v.m.aerial.rx, clamp(-vf * .02 - v.acc * .02, -.6, .5), 7, dt) + Math.sin(G.time * 17) * .004 * vf; v.m.aerial.rz = v.lean * -.012; } if (v.m.drum) v.m.drum.rz += dt * (2 + vf * .7);
    if (S.roll > 1.6 && !S.boat) c.rz += Math.sin(G.time * 11) * .006 * clamp(vf / 8, 0, 1); const br = v.ctl.th < -.1 && vf > .5 || v.ctl.hb ? .9 : 0; for (const t of v.m.tails) t.e = br; sync(v, dt);
  }
  function trail(v, dt, vf, road, wet) {
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), at = (lx, ly, lz, col, o) => puff(v.x + lx * c + lz * s, v.vis + ly, v.z - lx * s + lz * c, col, o), sp = Math.abs(vf); v.smoke -= dt; v.skid = (v.skid || 0) + Math.hypot(v.vx, v.vz) * dt;
    if (v.spec.boat) { if (sp > 1.5 && v.smoke < 0) { v.smoke = .035; for (const q of [-1, 1]) at(q * .7, .03 - v.vis, -1.9, '#f2f8f8', { s: .2, v: .3, up: 0, life: 1.3, grow: 1.8, flat: true, vx: q * c * 1.3, vz: -q * s * 1.3 }); if (sp > 6) at((Math.random() - .5) * 1.4, .15, 1.6, '#eaf4f7', { s: .14, v: 1.6, up: 2.4, g: 9, life: .5 }); } return; }
    if (wet) { if (v.smoke < 0) { v.smoke = .12; at(0, .3, 0, '#eaf4f7', { s: .2, v: 2, up: 2, g: 9, flat: false }); } return; } if (!v.grounded) return;
    if (v.slip > 2.4 && sp > 2) { if (v.skid > .5) { for (const w of v.m.wheels) if (!w.front) mark(v, w, .62); v.skid = 0; } if (v.smoke < 0) { v.smoke = .035; const w = v.m.wheels.filter((q) => !q.front)[Math.random() * 2 | 0], hot = v.charge > .7; at(w.k.x, .15, w.k.z, hot && Math.random() < .6 ? '#F6BD78' : '#e9e3d6', { s: hot ? .13 : .15, v: .8, up: hot ? 2 : .8, life: .5, grow: .9, e: hot ? .6 : 0 }); } }
    else if (v.boost > 0 && v.smoke < 0) { v.smoke = .025; at((Math.random() - .5) * .8, .4, -v.spec.hd, Math.random() < .5 ? '#F7DD72' : '#F6BD78', { s: .24, v: .6, up: .7, life: .4, e: .7 }); }
    else if (!road && sp > 6 && v.smoke < 0) { v.smoke = .09; at((Math.random() < .5 ? 1 : -1) * .7, .12, -v.spec.hd * .7, Math.random() < .5 ? '#cbbf9d' : '#b4cf9f', { s: .2, v: .8, up: 1.4, g: 4, life: .5 }); if (Math.random() < .3) v.susv += (Math.random() - .5) * .8; }
    else if (v.m.exhaust && v.smoke < -.12 + (v.ctl.th > .3 && sp < 9 ? .1 : 0)) { v.smoke = .16; const e = v.m.exhaust; at(e[0], e[1], e[2], v.m.foam ? '#eef5f7' : '#d8d2c6', { s: v.m.foam ? .2 : .13, v: .25, up: v.m.puffUp ? 1.6 : .5, life: .7, grow: 1.2 }); }
  }

  // ---- getting in and out -------------------------------------------------------------------------------------
  const beam = [0, 1].map(() => { const l = { x: 0, y: 3, z: 0, r: 13, i: 1.5, c: '#ffe2a8', on: false }; G.scene.lights.push(l); return l; });
  function enter(v) {
    if (typeof v === 'string') v = list.find((q) => q.type === v); if (!v || v.bot || cur === v) return; if (cur) out(); cur = V.current = P.vehicle = v; v.col.ghost = true; const m = P.model, [x, y, z, k] = v.m.seat; G.scene.remove(m); v.m.c.add(m); m.scale = k; m.at(x, y - .78 * k, z, 0); m.rx = m.rz = 0; m.pose = 'sit'; m.squash = 0; P.speed = 0; P.x = v.x; P.y = v.y; P.z = v.z; P.vx = P.vy = P.vz = 0; G.cam.idle = 1; v.susv -= .8; v.told = 0;
    au('close'); G.ui.prompt(null); if (!race) { btns(); if (!hinted) { hinted = true; G.ui.toast(G.touch ? 'steer with the stick. hold drift in the corners' : v.spec.boat ? 'wasd to steer, e near land to get out' : 'wasd to drive, hold space to drift, h for the horn, e to get out', { ms: 5000 }); } } G.emit('drive', v);
  }
  const btns = () => G.ui.buttons(cur ? [{ action: 'use', label: 'get out' }, ...(cur.spec.boat ? [] : [{ action: 'jump', label: 'drift' }]), { action: 'horn', label: 'horn' }] : []);
  function out() { const v = cur, m = P.model; if (!v) return; v.m.c.remove(m); G.scene.add(m); m.scale = 1; m.pose = null; m.rx = m.rz = 0; v.col.ghost = false; v.ctl.th = v.ctl.st = 0; v.ctl.hb = false; for (const t of v.m.tails) t.e = 0; cur = V.current = P.vehicle = null; G.audio.engine(null); G.ui.buttons(); for (const l of beam) l.on = false; if (zone) { zone = false; G.ui.prompt(null); } G.emit('undrive', v); }
  const probe = { r: .36, h: 1.9, vx: 0, vy: 0, vz: 0 };
  /* somewhere to stand next to it: the driver's side, the other side, behind, in front. never through a wall */
  function spot(v) {
    const S = v.spec, tries = []; if (S.boat) for (let d = 1.4; d < 4.8; d += .4) for (let i = 0; i < 16; i++) tries.push([i / 16 * TAU, d]); else for (const e of [.6, 1.1, 1.8]) for (const [a, d] of [[-H, S.hw], [H, S.hw], [PI, S.hd], [-H - .8, S.hd], [H + .8, S.hd], [0, S.hd]]) tries.push([a, d + e]);
    for (const [a, d] of tries) {
      const sx = Math.sin(v.yaw + a), sz = Math.cos(v.yaw + a), x = v.x + sx * d, z = v.z + sz * d; if (phys.over(v.col, x, z, .42)) continue; const g = phys.groundAt(x, z, v.y + (S.boat ? 2 : 1.1), .3); if (g < (S.boat ? -.1 : -.4) || (!S.boat && g < v.y - 2.5)) continue;
      probe.x = x; probe.z = z; probe.y = g + .01; if (phys.pushOut(probe).length || Math.abs(probe.x - x) > .01) continue; v.col.on = false; const r = phys.ray(v.x, Math.max(v.y, g) + 1.1, v.z, sx, 0, sz, d); v.col.on = true; if (r < d - .3) continue; return { x, z, y: g };
    }
    return S.boat ? null : { x: v.x, z: v.z, y: v.y + S.ht + .05 };
  }
  function exit() {
    const v = cur; if (!v) return true; const s = spot(v); if (!s) { G.ui.toast('no land here. bring it to the jetty or a beach'); au('beep', { v: .4 }); return false; } out(); P.x = s.x; P.y = s.y; P.z = s.z; P.vx = P.vy = P.vz = 0; P.yaw = v.yaw; P.grounded = true; P.speed = 0; P.model.at(P.x, P.y, P.z, P.yaw); au('open'); return true;
  }
  /* closest bit of tarmac, facing roughly the way you were */
  function nearRoad(v) {
    const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z); let b = { d: Math.abs(r - RING.r), x: Math.cos(a) * RING.r, z: Math.sin(a) * RING.r, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
    for (const q of SPOKES) { const dx = q.x1 - q.x0, dz = q.z1 - q.z0, l = Math.hypot(dx, dz), t = clamp(((v.x - q.x0) * dx + (v.z - q.z0) * dz) / (l * l), .1, .9), x = q.x0 + dx * t, z = q.z0 + dz * t, d = Math.hypot(v.x - x, v.z - z); if (d < b.d) b = { d, x, z, yaw: Math.atan2(dx, dz) }; } if (Math.abs(angDiff(b.yaw, v.yaw)) > H) b.yaw += PI; return b;
  }
  function reset(v) { if (v.spec.boat) place(v, ...v.home); else if (race && race.on) { const n = race.me.n, a = A0 + n * CPA + clamp(wrap(Math.atan2(v.z, v.x) - A0 - n * CPA), 0, CPA * .9); place(v, Math.cos(a) * RING.r, Math.sin(a) * RING.r, Math.atan2(-Math.sin(a), Math.cos(a))); } else { const r = nearRoad(v); place(v, r.x, r.z, r.yaw); } au('pop'); puff(v.x, v.y + .3, v.z, CREAM, { n: 8, s: .25, v: 2, up: 1.5 }); if (v === cur) { G.cam.yaw = v.yaw; G.cam.snap = true; } }
  const V = G.vehicles = { list, bots, current: null, enter, exit, puff, reset, home: (v) => place(v, ...v.home) };

  for (const t in BAYS) make(t, ...BAYS[t]);
  make('washer', 62, 0, 0, { a: .9, dir: 1, lane: 2, cruise: 6.5, pace: 20.6 }); make('boxcar', 62, 0, 0, { a: 2.7, dir: -1, lane: -2, cruise: 5, pace: 19 }); make('rick2', 62, 0, 0, { a: 4.6, dir: 1, lane: 2, cruise: 7.5, pace: 19.8 });
  { const d = makePerson({ head: 'plain', shirt: '#cdb48a', hair: '#4b3f38', legs: '#8a7d6b' }), k = .74, m = bots[2].m; d.pose = 'sit'; m.c.add(d); d.scale = k; d.at(0, .92 - .78 * k, .08, 0); for (let i = 0; i < 40; i++) animatePerson(d, .05); bots[2].driver = d; }
  for (const b of bots) onRing(b);
  function onRing(b, a = b.bot.a) { const q = b.bot, r = RING.r + q.lane; q.a = a; place(b, Math.cos(a) * r, Math.sin(a) * r, Math.atan2(-Math.sin(a) * q.dir, Math.cos(a) * q.dir)); }

  // ---- the ones that drive themselves -------------------------------------------------------------------------------
  function bot(b, dt) {
    const q = b.bot, k = b.ctl, d = Math.hypot(b.x - P.x, b.z - P.z); let want = q.cruise, lane = q.lane;
    if (!race && d > 72) { const r = RING.r + q.lane; q.a += q.dir * q.cruise * dt / r; b.x = Math.cos(q.a) * r; b.z = Math.sin(q.a) * r; b.yaw = Math.atan2(-Math.sin(q.a) * q.dir, Math.cos(q.a) * q.dir); b.vx = Math.sin(b.yaw) * q.cruise; b.vz = Math.cos(b.yaw) * q.cruise; b.fwd = b.speed = q.cruise; b.y = b.vis = 2; b.steer = 0; sync(b, dt); return; }
    const a = q.a = Math.atan2(b.z, b.x), s = Math.sin(b.yaw), c = Math.cos(b.yaw); let stop = false; const creep = !race && q.creep > 0;
    if (race) {
      const R = race, gap = R.me.prog - q.prog; want = R.on ? q.pace * clamp(1 + gap * .0045, .8, 1.16) : 0; lane = q.lane + Math.sin(G.time * q.weave + q.lane) * 1.1; if (q.done) want = 9;
      for (const o of [cur, ...bots]) if (o && o !== b) { const dx = o.x - b.x, dz = o.z - b.z, f = dx * s + dz * c, l = dx * c - dz * s; if (f > 0 && f < 8 && Math.abs(l) < 1.9 && o.speed < b.speed) lane = clamp(lane + (Math.hypot(o.x, o.z) > RING.r ? -2.6 : 2.6), -3, 3); }
    } else {
      const look = 3 + b.speed * .9; for (const o of creep ? [P, ...list] : [P, ...bots, ...list]) { if (o === b || o === cur) continue; const dx = o.x - b.x, dz = o.z - b.z, f = dx * s + dz * c; if (f > 0 && f < (creep ? 2.6 : look + (o === P && cur ? 2 : 0)) && Math.abs(dx * c - dz * s) < (creep ? 1.05 : 1.5)) { stop = true; } }
      if (stop) { want = 0; q.wait = (q.wait || 0) + dt; if (q.wait > 1.3 && d < 35 && G.playing) { q.wait = -2.5 - Math.random() * 2; au('honk', { p: b.spec.horn, v: .5 * (1 - d / 40) }); b.susv += .7; } q.jam = (q.jam || 0) + dt; if (q.jam > 3.5) { q.jam = 0; q.creep = 5; } } else { q.wait = 0; q.jam = Math.max(0, (q.jam || 0) - dt); } if (creep) { q.creep -= dt; lane = q.lane - 4.2 * Math.sign(q.lane); if (!stop) want = 2.6; }
    }
    const la = a + q.dir * (5 + b.speed * .45) / RING.r, r = RING.r + lane, yaw = Math.atan2(Math.cos(la) * r - b.x, Math.sin(la) * r - b.z); k.st = clamp(-angDiff(b.yaw, yaw) * 2.4, -1, 1); k.th = clamp((want - b.speed) * .6, -1, 1); if (stop && b.speed < .4) k.th = 0;
    // stuck for a while: lift it back onto its lane
    if (want > 2 && Math.abs(b.speed) < .8) { q.stuck = (q.stuck || 0) + dt; if (q.stuck > 2.5) k.th = -1; if (q.stuck > 4 || Math.abs(Math.hypot(b.x, b.z) - RING.r) > 14) { q.stuck = 0; onRing(b, a); } } else if (q.stuck) q.stuck = Math.max(0, q.stuck - dt); if (b.float > 0) { onRing(b, a); b.float = 0; }
    // squeezing past a jam: the other two are ignored for a moment, so nobody can lock the road
    if (creep) for (const o of bots) if (o !== b) o.col.on = false; sim(b, dt); if (creep) for (const o of bots) o.col.on = true; if (b.driver && d < 40) animatePerson(b.driver, dt);
  }

  // ---- every frame ----------------------------------------------------------------------------------------------------
  let zone = false, bored = 0;
  G.on('update', (dt) => {
    if (cur && Math.abs(cur.x - P.x) + Math.abs(cur.z - P.z) > 4) { const { x, y, z } = P; out(); P.model.at(x, y, z, P.yaw); }        // someone teleported the player: leave the car behind
    if (cur) {
      const v = cur, k = v.ctl, a = P.control && !(race && !race.on) ? input.axis() : { x: 0, y: 0 }; k.th = a.y; k.st = clamp(a.x * 1.15, -1, 1); if (G.touch && Math.abs(a.x) > .55 && Math.abs(a.y) < .5 && !race) k.th = a.y > -.3 ? Math.max(a.y, .45) : a.y; k.hb = input.down('jump') && !(race && !race.on);
      if (input.pressed('horn')) { au(v.type === 'trolley' ? 'beep' : 'honk', { p: v.spec.horn }); v.susv += .6; G.emit('honk', v); }
      if (input.pressed('reset') && !(race && !race.on)) reset(v);
      if (!race) {
        const near = !v.spec.boat && !G.games.active && Math.hypot(v.x - GX, v.z - GZ) < 5 && Math.abs(v.speed) < 7; if (near !== zone) { zone = near; G.ui.prompt(near ? 'race the ring road grand prix' : null); }
        if (input.pressed('use') && v.float <= 0) { input.eat('use'); if (near) { zone = false; G.ui.prompt(null); G.games.start('gp'); } else exit(); }
      }
    }
    if (race) raceStep(dt);
    for (const v of list) if (v === cur || v.spec.boat && Math.abs(v.x - P.x) + Math.abs(v.z - P.z) < 90 || !v.grounded || v.float > 0 || Math.abs(v.vx) + Math.abs(v.vz) + Math.abs(v.yv) > .04 || Math.abs(v.sus) > .004) {
      sim(v, dt); if (v.float > 0) { v.float -= dt; if (v.float <= 0) { v.float = 0; if (race && v === cur) reset(v); else { place(v, ...v.home); if (v === cur) { G.cam.yaw = v.yaw; G.cam.snap = true; } if (v === cur || Math.hypot(v.x - P.x, v.z - P.z) < 80) G.ui.toast("it can't swim. " + v.name + ' is back in its bay'); au('pop'); } } }
    } else if (v.vx || v.vz) v.vx = v.vz = 0;
    for (const b of bots) bot(b, dt); fx(dt);
    if (cur) {
      const v = cur, m = P.model, s = Math.sin(v.yaw), c = Math.cos(v.yaw); P.x = v.x; P.y = v.vis; P.z = v.z; P.yaw = v.yaw; P.speed = Math.abs(v.speed); P.vx = v.vx; P.vy = v.vy; P.vz = v.vz; P.grounded = v.grounded; if (v.grounded && v.y > .4) { P.safe.x = v.x; P.safe.y = v.y; P.safe.z = v.z; }
      animatePerson(m, dt, 0, true); m.at(v.m.seat[0], v.m.seat[1] - .78 * v.m.seat[3], v.m.seat[2], 0); m.neck.ry = damp(m.neck.ry, -v.steer * .45, 8, dt); if (!v.grounded || v.m.arms && v.speed > 9) { m.armL.rx = m.armR.rx = -2.7 + Math.sin(G.time * 14) * .2; }
      G.audio.engine(clamp(.1 + Math.abs(v.speed) / v.spec.top * .75 + (v.ctl.th > 0 ? .1 : 0) + (v.grounded ? 0 : .15), 0, 1) * (v.spec.quiet ? .35 : 1));
      beam.forEach((l, i) => { l.on = true; const d = v.spec.hd + 1.5 + i * 5.5; l.x = v.x + s * d; l.z = v.z + c * d; l.y = v.y + 1.7; });
    } else if (P.model.neck.ry) P.model.neck.ry = damp(P.model.neck.ry, 0, 8, dt);
  });
  G.on('ui', () => { if (cur && (G.paused || G.takeover)) G.audio.engine(null); });

  // ---- the ring road grand prix ------------------------------------------------------------------------------------------
  const A0 = 12 * PI / 180, CPA = PI / 3, LAPS = 3, rx = Math.cos(A0), rz = Math.sin(A0), GX = rx * RING.r, GZ = rz * RING.r;
  const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r], ahead = (a) => Math.atan2(-Math.sin(a), Math.cos(a)), facing = (a) => PI - a;     // facing(): towards a car coming round
  const fmt = (t) => `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`, nth = ['1st', '2nd', '3rd', '4th'];
  {
    // the gantry, the line and the parking bays never change, so they are baked
    const g = new G.Group(GX, 2, GZ, facing(A0));
    for (const s of [-1, 1]) { const x = s * 5.3; g.box(.9, .4, .9, '#bdb8ae', x, .2, 0, { solid: true }); g.box(.5, 5.4, .5, CREAM, x, 3.1, 0, { solid: true }); for (let i = 0; i < 4; i++) g.box(.53, .5, .53, i % 2 ? '#F6BD78' : '#9CCDE8', x, .9 + i * 1.0, 0, { ink: .3 }); g.box(.16, 1.7, .16, WOOD, x - s * .7, 4.7, 0, { rz: -s * .8, ink: .4 }); g.box(.08, 1.4, .08, INK, x, 6.7, 0, { ink: 0 }); g.box(.7, .42, .04, s > 0 ? '#F7DD72' : '#CDB6EC', x + .38, 7.1, 0, { sway: .06 }); for (let i = 0; i < 3; i++) g.cyl(.34, .24, i % 2 ? CREAM : TYRE, x - s * .1, .52 + i * .24, 1.05, { ink: .4, solid: i === 2 }); g.box(.3, .3, .5, DARK, x - s * .3, 5.2, .3, { ink: .5 }); g.box(.24, .24, .04, LAMP, x - s * .3, 5.2, .56, { glow: 1, ink: 0 }); }
    g.box(11.2, 1.5, .34, CREAM, 0, 5.4, 0); g.box(11.3, .14, .44, WOOD, 0, 6.2, 0); g.box(11.3, .14, .44, WOOD, 0, 4.62, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) for (const s of [-1, 1]) for (const f of [-1, 1]) g.box(.2, .2, .02, INK, s * (4.2 + i * .2), 4.9 + j * .2, f * .18, { ink: 0 });
    g.text('ring road grand prix', { size: .62, x: 0, y: 5.42, z: .19 }); g.text('ring road grand prix', { size: .62, x: 0, y: 5.42, z: -.19, ry: PI });
    for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) g.box(.5, .02, .5, (i + j) % 2 ? CREAM : '#5c5751', -3.75 + i * .5, .035, -.5 + j * .5, { ink: 0 }); for (let i = 0; i < 4; i++) { const k = i % 2 ? 2 : -2; g.box(1.9, .015, .1, CREAM, k, .035, 4 + i * 4.2 - 1.9, { ink: 0 }); for (const s of [-1, 1]) g.box(.1, .015, .9, CREAM, k + s * .95, .035, 4 + i * 4.2 - 1.45, { ink: 0 }); }
    const t = g.group(-6.9, 0, 2.6, .5); t.box(1.7, 1.0, .8, WOOD, 0, .5, 0, { solid: true }); t.box(1.8, .08, .9, CREAM, 0, 1.03, 0); t.cyl(.05, 1.7, STEEL, -.7, 1.8, -.2); t.prism(2.3, .5, 1.6, '#9CCDE8', 0, 2.8, 0); t.cyl(.05, 1.7, STEEL, .7, 1.8, -.2); t.cyl(.13, .3, '#F7DD72', .5, 1.22, .1); t.box(.3, .3, .3, CARD, -.4, 1.22, .1); t.text('sign up here', { size: .24, x: 0, y: .55, z: .41 }); G.scene.addStatic(g);
    const bays = new G.Group(); for (const k in BAYS) { if (k === 'boat') continue; const [x, z, yaw] = BAYS[k], vert = Math.abs(x) < Math.abs(z), b = bays.group(vert ? Math.sign(x) * 6 : Math.sign(x) * 18.5, 2, vert ? Math.sign(z) * 18.5 : Math.sign(z) * 6, vert ? 0 : H); b.box(3.9, .04, 8.6, '#d3cdc0', 0, .015, 0, { ink: 0 }); const p = bays.group(x, 2.045, z, yaw), S = SPEC[k]; for (const s of [-1, 1]) { p.box(.1, .015, S.hd * 2 + .5, CREAM, s * (S.hw + .35), 0, 0, { ink: 0 }); } p.box(S.hw * 2 + .8, .015, .1, CREAM, 0, 0, -S.hd - .25, { ink: 0 }); const s = bays.group(x - Math.sin(yaw) * (S.hd + .55), 2, z - Math.cos(yaw) * (S.hd + .55), yaw); s.box(.1, 1.24, .1, WOOD, -.9, .62, 0, { solid: true, ink: .5 }); s.box(1.1, .56, .08, CREAM, -.9, 1.5, 0); s.text('borrow one.\nbring it back.', { size: .14, px: 40, x: -.9, y: 1.5, z: .06 }); s.text('borrow one.\nbring it back.', { size: .14, px: 40, x: -.9, y: 1.5, z: -.06, ry: PI }); } G.scene.addStatic(bays);
    G.scene.lights.push({ x: GX - Math.sin(A0) * -2, y: 6, z: GZ - 2 * Math.cos(A0), r: 14, i: 1.3, c: '#ffcf8a' });
    const o = { y: 2, r: 3.2, label: 'enter the ring road grand prix', use: () => G.games.start('gp') }; const w = (lx, lz) => { const q = facing(A0); return { x: GX + lx * Math.cos(q) + lz * Math.sin(q), z: GZ - lx * Math.sin(q) + lz * Math.cos(q) }; }; G.addInteract({ ...o, ...w(-6.6, 3.9) }); G.addInteract({ ...o, ...w(0, 0), r: 4 });
  }
  // everything that only exists while racing lives in one group
  const RG = new G.Group(0, 2, 0), arches = [], strips = [], props = [], ramps = [], bulbs = []; RG.visible = false; G.scene.add(RG);
  for (let i = 1; i < 6; i++) { const a = A0 + i * CPA, [x, z] = polar(a, RING.r), g = RG.group(x, 0, z, facing(a)), fl = []; for (const s of [-1, 1]) { g.box(.5, .3, .5, '#bdb8ae', s * 4.9, .15, 0); for (let j = 0; j < 6; j++) g.box(.24, .8, .24, j % 2 ? CREAM : '#9CCDE8', s * 4.9, .7 + j * .8, 0, { ink: .4 }); } fl.push(g.box(10.2, .5, .2, '#F7DD72', 0, 5.4, 0)); g.text(i + ' of 5', { size: .34, x: 0, y: 5.4, z: .12 }); for (let j = 0; j < 9; j++) g.prism(.6, .5, .04, ['#9CCDE8', '#F6BD78', '#B7DFA4', '#CDB6EC'][j % 4], -4 + j, 4.9, 0, { rz: PI, ink: .3, sway: .03 }); arches.push(fl); }
  for (const [d, l] of [[34, -2], [95, 2], [152, -2.1], [205, 1.9], [262, -1.9], [330, 2.1]]) { const a = A0 + d * PI / 180, [x, z] = polar(a, RING.r + l), g = RG.group(x, .03, z, ahead(a)); g.box(2.4, .03, 3.6, '#e0b04f', 0, 0, 0, { ink: .3 }); const cv = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) cv.push(g.box(1.1, .03, .3, '#fff3c4', s * .42, .03, -1.1 + i * 1.1, { ry: s * .6, ink: 0, e: .3 })); strips.push({ x, z, cv }); }
  for (const [d, l] of [[124, -1.6], [292, 1.6]]) { const a = A0 + d * PI / 180, [x, z] = polar(a, RING.r + l), g = RG.group(x, 0, z, facing(a)); g.wedge(3.4, 1, 4.4, WOOD, 0, .5, 0); g.box(.12, .1, 4.5, CREAM, 1.7, .56, 0, { rx: .224, ink: .3 }); g.box(.12, .1, 4.5, CREAM, -1.7, .56, 0, { rx: .224, ink: .3 }); for (let i = 0; i < 2; i++) for (const s of [-1, 1]) g.box(.9, .02, .26, '#F7DD72', s * .34, .44 + i * .25, .3 - i * 1.1, { ry: -s * .6, rx: .224, ink: 0 }); ramps.push({ x, z, yaw: facing(a) }); }
  const addProp = (kind, a, r, y = 0) => { const [x, z] = polar(a, r), g = RG.group(x, y, z, rand() * 3); let h = .35; if (kind === 'cone') { g.box(.5, .06, .5, '#d98f5a', 0, -.3, 0, { ink: .4 }); g.cone(.2, .66, '#F6BD78', 0, .04, 0); g.cyl(.115, .12, CREAM, 0, .02, 0, { ink: 0 }); h = .33; } else { const s = .62 + rand() * .2; h = s / 2; g.box(s, s, s, CARD, 0, 0, 0); g.box(.12, .012, s + .01, TAPE, 0, s / 2 + .004, 0, { ink: 0 }); g.box(.12, s * .3, .012, TAPE, 0, s * .34, s / 2 + .004, { ink: 0 }); } g.y = y + h; props.push({ g, h, x, z, y: y + h, ry: g.ry, vx: 0, vy: 0, vz: 0, w: 0, on: false }); };
  for (const [d, l] of [[20, 3.2], [23, 2.4], [26, 1.6], [75, -3.2], [78, -2.4], [81, -1.6], [170, 0], [173, .8], [173, -.8], [230, 3], [233, 2.2], [236, 1.4], [315, -3], [318, -2.2]]) addProp('cone', A0 + d * PI / 180, RING.r + l);
  for (const [d, l] of [[50, 2.4], [140, 2.2], [188, -2.6], [250, 2.6], [326, -2.4]]) { const a = A0 + d * PI / 180; for (let i = 0; i < 3; i++) addProp('box', a, RING.r + l + (i - 1) * .86); addProp('box', a, RING.r + l - .4, .72); addProp('box', a, RING.r + l + .4, .72); addProp('box', a, RING.r + l, 1.44); }
  { const g = RG.group(GX, 0, GZ, facing(A0)); for (let i = 0; i < 3; i++) { g.box(.7, .7, .3, DARK, -1 + i, 4.1, .05); bulbs.push(g.cyl(.24, .1, '#8d877d', -1 + i, 4.1, .23, { rx: H })); } }
  function resetProps() { for (const p of props) { p.g.at(p.x, p.y, p.z, p.ry); p.g.rx = p.g.rz = 0; p.vx = p.vy = p.vz = 0; p.on = false; p.still = 0; } }
  function propStep(dt, cars) {
    for (const p of props) {
      const g = p.g; for (const v of cars) { const dx = g.x - v.x, dz = g.z - v.z, s = Math.sin(v.yaw), c = Math.cos(v.yaw), f = dx * s + dz * c, l = dx * c - dz * s; if (Math.abs(f) < v.spec.hd + .35 && Math.abs(l) < v.spec.hw + .3 && g.y < v.y - 2 + v.spec.ht + .2 && g.y > v.y - 2.2) { const sp = Math.hypot(v.vx, v.vz); if (sp < 1) continue; if (!p.on && v === cur) { au(p.h < .34 ? 'pop' : 'bounce', { v: .5, p: .8 + Math.random() * .5 }); G.shake(.08); v.vx *= .975; v.vz *= .975; } p.on = true; p.still = 0; p.vx = v.vx * 1.15 + c * l * 3; p.vz = v.vz * 1.15 - s * l * 3; p.vy = Math.max(p.vy, 2 + sp * .22 * (.6 + Math.random() * .7)); p.w = 6 + Math.random() * 8; } }
      if (!p.on) { if (p.y > .8 && !p.free) { let held = false; for (const q of props) if (!q.on && q !== p && q.y < p.y - .3 && Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 1.2) { held = true; break; } if (!held) p.on = true; } continue; }
      p.vy -= 20 * dt; g.x += p.vx * dt; g.y += p.vy * dt; g.z += p.vz * dt; g.rx += p.w * dt; g.ry += p.w * .4 * dt; const fl = phys.height(g.x, g.z) - 2 + p.h; if (g.y < fl) { g.y = fl; p.vy = p.vy < -2.5 ? -p.vy * .4 : 0; p.vx *= .72; p.vz *= .72; p.w *= .6; if (!p.vy) { const t = Math.round(g.rx / H) * H; g.rx = damp(g.rx, t, 14, dt); if (Math.abs(p.vx) + Math.abs(p.vz) < .15 && Math.abs(g.rx - t) < .02) p.vx = p.vz = p.w = 0; } }
    }
  }
  const order = () => [race.me, ...bots.map((b) => b.bot)].sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || b.prog - a.prog);
  function racer(q, v, dt) {        // count checkpoints, in order, on the road
    const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z), rel = wrap(a - A0 - q.n * CPA); q.off = Math.abs(r - RING.r); if (rel >= CPA && rel < CPA + .6 && q.off < 8) { q.n++; q.fresh = true; } q.prog = (q.n * CPA + clamp(wrap(a - A0 - q.n * CPA), -.7, CPA)) * RING.r; if (q.n >= LAPS * 6 && !q.done) q.done = race.t; q.rel = rel;
  }
  function grid() {
    const v = race.v, slot = (i) => A0 - (3.9 + i * 4.2) / RING.r; resetProps(); race.t = 0; race.on = false; race.count = 3.6; race.shown = 4; race.wrong = race.lost = 0; race.laps = []; race.lapT = 0; race.over = 0; bots.forEach((b, i) => { const q = b.bot; Object.assign(q, { n: 0, prog: 0, done: 0, stuck: 0, weave: .5 + i * .23, dir: 1, lane: [2, -2, 2][i] }); onRing(b, slot(i)); }); Object.assign(race.me, { n: 0, prog: 0, done: 0 });
    const [x, z] = polar(slot(3), RING.r - 2); place(v, x, z, ahead(slot(3))); P.x = x; P.z = z; P.y = v.y; P.control = true; if (cur !== v) enter(v); G.cam.yaw = v.yaw; G.cam.pitch = .24; G.cam.snap = true; G.cam.idle = 1; G.audio.music('race'); hud(); for (const b of bulbs) { b.e = 0; b.set({ c: '#8d877d' }); } nextArch();
    G.ui.buttons([{ action: 'jump', label: 'drift' }, { action: 'reset', label: 'reset' }, { action: 'horn', label: 'horn' }]);
  }
  const nextArch = () => arches.forEach((l, i) => { const on = race && race.me.n % 6 === i; for (const p of l) { p.e = on ? .7 : 0; p.set({ c: on ? '#F7DD72' : '#ded7c6' }); } });
  function hud() { const R = race; G.ui.stat('lap', 'lap', `${Math.min(LAPS, (R.me.n / 6 | 0) + 1)}/${LAPS}`); G.ui.stat('place', 'place', nth[order().indexOf(R.me)]); G.ui.stat('time', 'time', fmt(R.t)); }
  function begin() {
    const v = list.find((q) => q.type === 'hatch'); race = { v, me: { me: true, name: 'you' }, saved: list.map((q) => [q, q.x, q.z, q.yaw, q.y]), bs: bots.map((b) => [b.bot.a, b.bot.dir, b.bot.lane]), from: { x: P.x, y: P.y, z: P.z, yaw: P.yaw, v: cur }, pitch: G.cam.pitch };
    for (const q of list) if (q !== v && !q.spec.boat) place(q, ...q.home); if (cur && cur !== v) out(); race.cols = ramps.map((r) => phys.add({ kind: 'ramp', x: r.x, z: r.z, hw: 1.7, hd: 2.2, yaw: r.yaw, y0: 2, y1: 3 })); RG.visible = true; grid();
  }
  function raceStep(dt) {
    const R = race, v = R.v, me = R.me; if (!R.v || R.paused) return; if (input.eat('back')) { G.ui.big(null); G.ui.toast('left the race. the washing machine says hi'); G.games.stop(); return; }
    if (!R.on) { R.count -= dt; const n = Math.ceil(R.count); if (n !== R.shown && n < 4) { R.shown = n; if (n > 0) { G.ui.big(String(n), { ms: 800 }); au('beep', { p: 1 }); bulbs[3 - n].e = 1; bulbs[3 - n].set({ c: '#e8a07f' }); } else { R.on = true; G.ui.big('go', { ms: 800 }); au('go'); for (const b of bulbs) { b.e = 1; b.set({ c: '#a9d694' }); } if (input.down('up')) { v.boost = .5; } } } propStep(dt, []); return; }
    R.t += dt; racer(me, v, dt); for (const b of bots) racer(b.bot, b, dt); propStep(dt, [v, ...bots]);
    for (const s of strips) { for (const o of [v, ...bots]) if (o.grounded && Math.hypot(o.x - s.x, o.z - s.z) < 1.9 && o.boost < .6) { const was = o.boost; o.boost = o === v ? 1.15 : .5; if (o === v && was < .3) { au('power', { v: .7 }); G.shake(.3); v.susv += 1; } } const f = G.time * 6 | 0; s.cv.forEach((p, i) => { p.e = (i >> 1) === f % 3 ? 1 : .15; }); }
    const dir = v.vx * -Math.sin(Math.atan2(v.z, v.x)) + v.vz * Math.cos(Math.atan2(v.z, v.x)); R.wrong = dir < -3 ? R.wrong + dt : 0; if (R.wrong > .9) { R.wrong = -.6; G.ui.big('wrong way', { ms: 900 }); au('beep', { p: .5 }); }
    R.lost = me.off > 13 || me.rel > CPA + .6 && me.rel < 3 ? R.lost + dt : 0; if (R.lost > 2) { R.lost = -3; G.ui.toast(G.touch ? 'back to the road. reset helps' : 'back to the road. r puts you there'); }
    if (me.fresh) { me.fresh = false; nextArch(); if (me.n % 6 === 0) { R.laps.push(R.t - R.lapT); R.lapT = R.t; if (me.n < LAPS * 6) { G.ui.big(me.n / 6 === LAPS - 1 ? 'last lap' : 'lap ' + (me.n / 6 + 1), { ms: 1000 }); au('perfect'); } } else au('tick', { p: 1.4 }); }
    if ((R.hud = (R.hud || 0) - dt) < 0) { R.hud = .1; hud(); }
    if (me.done && !R.over) { R.over = 1.6; const p = order().indexOf(me); R.place = p; hud(); G.ui.big(p ? nth[p] : 'you won', { ms: 1500 }); au(p ? 'win' : 'fanfare'); for (const c of ['#9CCDE8', '#F6BD78', '#F7DD72', '#B7DFA4', '#CDB6EC']) puff(v.x + v.vx * .4, v.y + 2.5, v.z + v.vz * .4, c, { n: 10, s: .18, v: 5, up: 5, g: 8, life: 1.6, vx: v.vx * .8, vz: v.vz * .8 }); }
    if (R.over) { R.over -= dt; if (R.over <= 0) { R.over = 0; R.paused = true; finish(); } }
  }
  function finish() {
    const R = race, t = Math.round(R.me.done * 10) / 10, b = G.games.best('gp', t, false), o = order(), p = R.place, names = o.map((q, i) => `${i + 1}. ${q.me ? 'you' : bots.find((x) => x.bot === q).name}`); G.audio.engine(null);
    G.ui.result({ title: ['first. the washing machine is taking it badly', 'second. so close', 'third. still a podium', 'fourth. you met every box'][p], score: fmt(t), best: fmt(b.best), fresh: b.fresh, lines: [names.join('  '), 'best lap ' + fmt(Math.min(...R.laps))], again: () => { R.paused = false; grid(); }, done: () => G.games.stop() });
  }
  G.games.register({
    id: 'gp', title: 'ring road grand prix', blurb: 'three laps of the island against a washing machine, a box and a rickshaw', x: GX, z: GZ,
    start() { const b = G.games.best('gp'); G.ui.intro({ title: 'ring road grand prix', blurb: 'three laps round the island against a washing machine, a box and a rickshaw.', how: G.touch ? ['steer with the stick, push it up to go', 'hold drift in a corner, let go for a push', 'yellow strips are fast. boxes are only cardboard'] : ['wasd or arrows to drive', 'hold space in a corner to drift, let go for a push', 'yellow strips are fast. boxes are only cardboard', 'r puts you back on the road, esc leaves'], best: b === null ? null : fmt(b), start: begin, cancel: () => G.games.stop() }); },
    stop() {
      const R = race; if (!R) return; race = null; RG.visible = false; for (const c of R.cols) c.remove(); resetProps(); for (const [q, x, z, yaw, y] of R.saved) place(q, x, z, yaw, y); bots.forEach((b, i) => { [b.bot.a, b.bot.dir, b.bot.lane] = R.bs[i]; b.ctl.hb = false; onRing(b); });
      const f = R.from; if (f.v) { if (cur !== f.v) { if (cur) out(); P.x = f.v.x; P.z = f.v.z; enter(f.v); } P.x = f.v.x; P.z = f.v.z; btns(); G.cam.yaw = f.v.yaw; } else { out(); P.teleport(f.x, f.z, f.yaw, f.y); P.model.at(P.x, P.y, P.z, P.yaw); } G.cam.pitch = R.pitch; G.cam.snap = true; G.audio.engine(null); G.audio.music('island');
    }
  });
}
