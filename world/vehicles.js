/* vehicles.js: things to drive. five on land, one on the water, three that drive themselves,
   and the ring road grand prix. handling is arcade: velocity is split into forward and sideways,
   grip eats the sideways part, the handbrake turns the grip off. */
import { clamp, damp, angDiff, rng } from './engine.js';
import { height, onRoad, RING, SPOKES } from './terrain.js';
import { makePerson, animatePerson } from './people.js';
import { SIZE, AT } from './shapes-cars.js';

const PI = Math.PI, TAU = PI * 2, H = PI / 2;
const INK = '#3b3835', CREAM = '#f6f1e6', CARD = '#cf9f68', CARD2 = '#b98750', TAPE = '#e3c594', DARK = '#6b665f', STEEL = '#aaa59b', LAMP = '#ffe9b0', WOOD = '#c79a6b';
const TYRE = '#7b7670', PLASTIC = '#8d8983', GLASS = '#7d939e', CHROME = '#d9d9d6', ALLOY = '#b9bbbd', TAIL = '#c0291d', HOT = '#ff4a2a', AMBER = '#e8912d', VOID = '#1d1b1a', HIDE = '#a8683c';
const wrap = (a) => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
/* one of the meshes from shapes-cars.js, back at its real size and place. fit() is the same, but moved and scaled */
const put = (g, n, c, o) => { const [w, h, d, x, y, z] = SIZE[n]; return g.part(n, w, h, d, c, x, y, z, o); };
const fit = (g, n, k, c, x = 0, y = 0, z = 0, o) => { const [w, h, d, a, b, e] = SIZE[n], [i, j, l] = Array.isArray(k) ? k : [k, k, k]; return g.part(n, w * i, h * j, d * l, c, x + a * i, y + b * j, z + e * l, o); };
const PAINT = { mat: 'gloss' }, RUB = { mat: 'rubber' }, PANE = { mat: 'glass' }, FLAT = { mat: 'flat' };

// ---- the models. ground at y 0, front at +z, so +x is the left side -----------------------------
/* kind: [tyre mesh, rim mesh, how much of the wheel is rim] */
const KIND = { alloy: ['tyrelow', 'rimalloy', .69], steel: ['tyretall', 'rimsteel', .6], farm: ['tyrelug', 'rimfarm', .57], wire: ['tyretall', 'rimwire', .66] };
function wheel(g, x, z, r, w, front, hub = ALLOY, kind = 'steel') {
  const k = g.group(x, r, z), [t, m, q] = KIND[kind], s = x < 0 ? -1 : 1, [a, b, c, d] = SIZE[m]; fit(k, t, [w / 2, r, r], TYRE, 0, 0, 0, RUB); k.part(m, a * w / 2, b * r * q, c * r * q, hub, d * w / 2 * s, 0, 0, { ...PAINT, ry: s < 0 ? PI : 0 });
  if (kind === 'alloy') { k.cyl(r * .5, .02, STEEL, s * w * .12, 0, 0, { rz: H, mat: 'metal' }); g.soft(.07, .16, .1, '#c23b22', s * (Math.abs(x) + w * .10), r, z - r * .38, PAINT); } else if (kind === 'steel') k.cyl(r * .55, .02, VOID, -s * w * .05, 0, 0, { rz: H, ...FLAT }); else if (kind === 'farm') k.cyl(r * .59, .04, DARK, -s * w * .1, 0, 0, { rz: H }); return { k, r, front };
}
function parcel(g, w, h, d, x, y, z, ry = 0) { const k = g.group(x, y + h / 2, z, ry); k.box(w, h, d, CARD, 0, 0, 0); k.box(.07, .008, d + .006, TAPE, 0, h / 2 + .001, 0); k.box(.07, h * .35, .008, TAPE, 0, h * .32, d / 2 + .001); k.box(.16, .1, .006, CREAM, w * .24, -h * .12, d / 2 + .001, FLAT); return k; }
const base = () => { const g = new this_.Group(); g.cull = 4; return { g, c: g.group(0, 0, 0), wheels: [], lamps: [], tails: [] }; };
const liner = (g, x, y, z, w, r) => fit(g, 'liner', [w, r, r], VOID, x, y, z, FLAT);
/* a steering wheel that turns with the front ones. tilt 0 stands up straight, facing the driver */
function helm(m, x, y, z, r, tilt, col = PLASTIC) { const a = m.c.group(x, y, z); a.rx = tilt; m.helm = a.group(0, 0, 0); fit(m.helm, 'steer', [r * 2, r * 2, r * 2], col, 0, 0, 0, RUB); a.cyl(.022, .34, PLASTIC, 0, 0, .18, { rx: H, ...RUB }); }
const lamp = (m, r, x, y, z, ring = true) => { if (ring) m.c.part('torus', r * 2.5, r * 2.5, .1, CHROME, x, y, z, PAINT); m.c.part('sphere', r * 2.1, r * 2.1, r * .5, '#e9edf0', x, y, z - .01, PAINT); m.lamps.push(m.c.part('sphere', r * 1.5, r * 1.5, r * .8, LAMP, x, y, z, { ...FLAT, glow: 1 })); };
const tail = (m, w, h, d, x, y, z) => { m.tails.push(m.c.soft(w, h, d, TAIL, x, y, z, { ...PAINT, glow: .8, round: .5 })); };
let this_ = null;

function hatch() {
  const m = base(), { g, c } = m, col = '#e0561f', A = AT.hatch;
  put(c, 'hatchbody', col, PAINT); put(c, 'hatchtop', col, PAINT); put(c, 'hatchhoop', col, PAINT); put(c, 'hatchwing', col, PAINT); put(c, 'hatchscreen', GLASS, PANE); put(c, 'hatchglass', GLASS, PANE); put(c, 'hatchwind', GLASS, PANE);
  put(c, 'hatchframe', VOID, PAINT); put(c, 'hatchtrim', PLASTIC, RUB); put(c, 'hatchseams', VOID, FLAT); put(c, 'hatchgrille', VOID, FLAT); put(c, 'hatchslats', '#6f6d6a', PAINT); put(c, 'hatchlens', GLASS, PANE); put(c, 'hatchtail', GLASS, PANE); put(c, 'hatchtub', '#5a4a40', { mat: 'fabric' });
  for (const n of ['hatchtaill', 'hatchtailr', 'hatchtailm']) m.tails.push(put(c, n, TAIL, { ...PAINT, glow: .8 }));
  for (const s of [-1, 1]) {
    for (const [i, p] of A.lamp.entries()) { const r = i ? .036 : .033, o = { ry: s * (i ? .55 : .4), rx: -.35 }; c.part('sphere', r * 3, r * 2.5, r * 1.5, '#d5dade', s * p[0], p[1], p[2] + .002, { ...PAINT, ...o }); m.lamps.push(c.part('sphere', r * 2.1, r * 1.8, r * 1.3, LAMP, s * p[0], p[1] + .004, p[2] + .012, { ...FLAT, ...o, glow: 1 })); }
    c.soft(.12, .022, .02, AMBER, s * A.blink[0], A.blink[1], A.blink[2] + .004, { ...PAINT, glow: .5, ry: s * .3 }); c.part('mirror', .2, .135, .1, col, s * .885, .925, .575, { ...PAINT, ry: s < 0 ? PI : 0 }); c.soft(.13, .09, .012, GLASS, s * .885, .925, .522, PANE);
    c.soft(.02, .03, .17, col, s * .823, .72, -.36, { ...PAINT, round: 1 }); fit(c, 'seat', .92, HIDE, s * .34, .30, -.16, { mat: 'fabric' }); c.cyl(.038, .16, CHROME, s * .46, .265, -1.77, { ...PAINT, rx: H }); c.cyl(.030, .165, VOID, s * .46, .265, -1.772, { ...FLAT, rx: H });
  }
  for (const z of [1.16, -1.12]) liner(c, 0, .335, z, 1.58, .43); c.soft(1.02, .3, 2.9, VOID, 0, .30, 0, FLAT);
  c.soft(1.30, .17, .3, '#3a3431', 0, .745, .66, { mat: 'fabric', round: .8 }); c.soft(.36, .13, .22, '#3a3431', -.34, .82, .60, { mat: 'fabric', round: .9 }); c.soft(.16, .2, .8, '#3a3431', 0, .38, .12, { mat: 'fabric' }); c.sphere(.026, CHROME, 0, .57, .22, PAINT); c.cyl(.009, .12, CHROME, 0, .51, .22, PAINT); c.soft(.2, .045, .03, VOID, 0, 1.225, .30, PAINT); helm(m, -.34, .79, .36, .165, .45);
  c.text('box 01', { size: .085, px: 32, bg: CREAM, x: 0, y: A.front[1], z: A.front[2] + .022, pad: .3, rx: -.1 }); c.text('box 01', { size: .085, px: 32, bg: CREAM, x: 0, y: A.back[1], z: A.back[2] - .016, ry: PI, pad: .3, rx: -.08 });
  parcel(c, .34, .24, .30, .34, .42, -.12, .18); const a = m.aerial = c.group(.62, .93, -1.36); a.cyl(.007, .62, INK, 0, .31, 0, RUB); a.sphere(.05, '#e9b93c', 0, .64, 0, PAINT);
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .735, 1.16, .335, .215, 1, ALLOY, 'alloy'), wheel(g, s * .735, -1.12, .335, .225, 0, ALLOY, 'alloy'));
  m.seat = [-.34, .53, -.17, .84]; m.exhaust = [-.46, .27, -1.9]; return m;
}
function van() {
  const m = base(), { g, c } = m, col = '#efe6d2', low = '#6a4f9c';
  put(c, 'vantop', col, PAINT); put(c, 'vanlow', low, PAINT); put(c, 'vanarch', low, PAINT); put(c, 'vancab', '#cfc3ab', { mat: 'paint' }); put(c, 'vanseal', PLASTIC, RUB); put(c, 'vanglass', GLASS, PANE); put(c, 'vanchrome', CHROME, PAINT); put(c, 'vanseams', VOID, FLAT); put(c, 'vanrack', PLASTIC, RUB);
  c.box(1.82, 1.4, .05, '#8f8676', 0, 1.6, .34, { mat: 'paint' }); c.box(1.82, .06, 1.6, DARK, 0, .92, 1.1, RUB); c.soft(1.7, .3, .42, '#4a4541', 0, 1.18, 1.66, { mat: 'fabric' }); for (const s of [-1, 1]) fit(c, 'seat', 1, '#5b4a7d', s * .42, .86, .72, { mat: 'fabric' }); helm(m, -.42, 1.36, 1.24, .2, .75); parcel(c, .4, .34, .36, .42, 1.0, .82, .3);
  for (const s of [-1, 1]) {
    c.text('packets', { size: .5, color: '#4d3a73', x: s * .957, y: 1.80, z: -1.05, ry: s * H }); c.text('delivered, mostly', { size: .17, px: 40, color: '#6f675a', x: s * .957, y: 1.38, z: -1.05, ry: s * H });
    lamp(m, .115, s * .62, .80, 2.135); c.soft(.13, .07, .05, AMBER, s * .66, .605, 2.12, { ...PAINT, glow: .5 }); tail(m, .1, .3, .05, s * .83, .80, -2.165); c.soft(.1, .09, .05, AMBER, s * .83, 1.0, -2.165, PAINT);
    c.cyl(.012, .32, PLASTIC, s * 1.03, 1.52, 1.56, { rz: s * 1.1, ...RUB }); c.soft(.16, .28, .07, PLASTIC, s * 1.15, 1.58, 1.56, { ...RUB, round: .7 }); c.soft(.12, .23, .012, GLASS, s * 1.15, 1.58, 1.522, PANE); c.soft(.26, .22, .02, PLASTIC, s * .80, .26, -1.86, RUB);
  }
  for (const z of [1.35, -1.35]) liner(c, 0, .39, z, 1.78, .47); c.soft(1.2, .34, 4.0, VOID, 0, .44, 0, FLAT);
  c.text('pkt 02', { size: .11, px: 32, bg: '#e9c64e', x: 0, y: .50, z: 2.305, pad: .3 }); c.text('pkt 02', { size: .11, px: 32, bg: '#e9c64e', x: 0, y: .74, z: -2.172, ry: PI, pad: .3 }); c.cyl(.035, .3, STEEL, -.6, .28, -2.12, { rx: H, mat: 'metal' });
  parcel(c, .9, .5, .7, -.3, 2.62, -1.35, -.1); parcel(c, .6, .36, .5, .45, 2.62, -1.1, .4); parcel(c, .5, .3, .44, -.25, 3.12, -1.35, .3); c.cone(.13, .1, STEEL, .3, 2.52, .1, { mat: 'metal' });
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .82, 1.35, .39, .24, 1, '#e8e1cf'), wheel(g, s * .82, -1.35, .39, .24, 0, '#e8e1cf'));
  m.seat = [-.42, 1.04, .74, .78]; m.exhaust = [-.6, .3, -2.35]; return m;
}
function rickshaw(alt) {
  const m = base(), { g, c } = m, gr = alt ? '#2f7fae' : '#2f7d4a', ye = alt ? '#efe3c8' : '#e9b52e', deep = alt ? '#9d4a37' : '#5d3b28';
  put(c, 'rickbody', gr, PAINT); put(c, 'rickhood', ye, { mat: 'fabric' }); put(c, 'ricktrim', PLASTIC, RUB); put(c, 'rickfloor', DARK, RUB); put(c, 'rickglass', GLASS, PANE); put(c, 'rickquarter', GLASS, PANE); fit(c, 'mudguard', [.27, .37, .37], gr, 0, .31, 1.24, PAINT);
  c.soft(1.2, .2, .56, deep, 0, .84, -.86, { mat: 'fabric', round: .6 }); c.soft(1.2, .56, .16, deep, 0, 1.18, -1.18, { mat: 'fabric', round: .6, rx: -.16 }); c.soft(.62, .14, .4, deep, 0, .78, .08, { mat: 'fabric', round: .7 }); c.soft(.46, .3, .3, gr, 0, .58, .08, PAINT); liner(c, 0, .31, -.82, 1.3, .384); c.soft(.9, .2, 1.5, VOID, 0, .36, -.5, FLAT);
  // handlebar, forks and the one lamp
  const b = c.group(0, 1.20, .56); m.helm = b.group(0, 0, 0); m.helm.flat = true; for (const s of [-1, 1]) { m.helm.cyl(.016, .3, CHROME, s * .14, .01, 0, { rz: H + s * .12, ...PAINT }); m.helm.cyl(.026, .13, PLASTIC, s * .32, -.01, 0, { rz: H + s * .12, ...RUB }); } c.soft(.24, .13, .16, PLASTIC, 0, 1.17, .62, RUB); c.cyl(.045, .55, PLASTIC, 0, .92, .62, RUB); c.cyl(.03, .62, STEEL, .13, .55, 1.20, { rx: -.12, mat: 'metal' });
  lamp(m, .105, 0, .985, 1.16); c.soft(.3, .05, .04, ye, 0, .84, 1.335, { ...PAINT, round: 1 });
  for (const s of [-1, 1]) {
    c.cyl(.01, .26, PLASTIC, s * .72, 1.34, .80, { rz: s * 1.0, ...RUB }); c.soft(.15, .11, .05, PLASTIC, s * .83, 1.42, .80, { ...RUB, round: .8 }); c.soft(.12, .08, .01, GLASS, s * .83, 1.42, .772, PANE); c.soft(.09, .09, .05, AMBER, s * .52, .90, .90, { ...PAINT, round: 1, glow: .6, ry: s * .7 }); tail(m, .11, .15, .05, s * .56, .74, -1.425);
    // the tassels every driver hangs up
    for (const [x, k, l] of [[.5, '#a64b8c', .16], [.3, '#e8912d', .1], [.4, '#d8432f', .12]]) c.soft(.035, l, .035, k, s * x, 1.93 - l / 2, .68, { mat: 'fabric', round: 1 });
  }
  c.text('horn ok please', { size: .13, px: 40, x: 0, y: 1.32, z: -1.428, ry: PI, color: alt ? '#7d3b2c' : '#2b5a38' }); c.text(alt ? 'auto 07' : 'auto 03', { size: .11, px: 32, bg: CREAM, x: 0, y: .66, z: -1.43, ry: PI, pad: .3 });
  c.soft(.12, .16, .1, CREAM, .46, 1.14, .66, PAINT); c.cyl(.03, .24, STEEL, -.5, .34, -1.42, { rx: H, mat: 'metal' }); for (const s of [-1, 1]) c.cyl(.014, 1.1, CHROME, s * .5, 2.17, -.5, { rx: H, ...PAINT }); if (!alt) parcel(c, .62, .34, .5, .15, 2.18, -.7, -.2); else { c.soft(.9, .24, .5, '#9d4a37', 0, 2.28, -.5, { mat: 'fabric', round: .7 }); for (const x of [-.25, .25]) c.soft(.05, .26, .53, '#d9b98a', x, 2.28, -.5, { mat: 'fabric', round: .4 }); }
  m.wheels.push(wheel(g, 0, 1.24, .31, .16, 1, '#dcd8cd'), wheel(g, .60, -.82, .31, .17, 0, '#dcd8cd'), wheel(g, -.60, -.82, .31, .17, 0, '#dcd8cd'));
  m.seat = [0, .88, .04, .74]; m.exhaust = [-.5, .34, -1.55]; return m;
}
function tractor() {
  const m = base(), { g, c } = m, col = '#b5301f', ye = '#e3b235';
  put(c, 'tracbody', col, PAINT); fit(c, 'tracfender', 1, col, 0, .76, -.62, PAINT); put(c, 'tracdark', PLASTIC, RUB);
  for (let i = 0; i < 4; i++) c.soft(.30, .016, .02, CHROME, 0, 1.03 + i * .065, 1.655 - i * .008, { ...PAINT, round: 1 }); for (const s of [-1, 1]) { lamp(m, .085, s * .41, 1.30, 1.44); c.cyl(.016, .16, PLASTIC, s * .35, 1.28, 1.38, { rz: H, ...RUB }); tail(m, .1, .1, .05, s * .80, 1.56, -1.12); c.soft(.02, .035, 1.0, ye, s * .362, 1.40, .78, { ...PAINT, round: 1, ry: s * -.045 }); }
  c.cyl(.02, .34, PLASTIC, 0, 1.06, -.62, RUB); fit(c, 'tracpan', 1, '#3f3b37', 0, 1.22, -.62, { mat: 'metal' }); helm(m, 0, 1.74, -.02, .21, .95);
  c.cyl(.04, .62, STEEL, .26, 1.80, 1.1, { mat: 'metal' }); c.cyl(.062, .30, PLASTIC, .26, 1.74, 1.1, RUB); c.cyl(.052, .012, STEEL, .26, 2.13, 1.085, { rx: -.6, mat: 'metal' }); c.cyl(.05, .16, PLASTIC, -.2, 1.60, .85, RUB); c.sphere(.075, PLASTIC, -.2, 1.69, .85, RUB);
  c.soft(.9, .06, .5, WOOD, 0, .78, -1.38, { mat: 'wood' }); for (const z of [-1.14, -1.62]) for (const y of [.88, 1.02]) c.box(.94, .10, .035, WOOD, 0, y, z, { mat: 'wood' }); for (const s of [-1, 1]) { for (const y of [.88, 1.02]) c.box(.035, .10, .46, WOOD, s * .455, y, -1.38, { mat: 'wood' }); for (const z of [-1.17, -1.59]) c.box(.05, .32, .05, WOOD, s * .43, .93, z, { mat: 'wood' }); }
  for (const [r, k, x, z] of [[.17, '#6f9a4a', -.24, -1.36], [.13, '#d9772c', .08, -1.46], [.15, '#8bab4d', .30, -1.30], [.12, '#d9772c', .02, -1.24], [.12, '#b8402c', .26, -1.52]]) c.part('sphere', r * 2, r * 1.7, r * 2, k, x, .98, z, { mat: 'skin' });
  c.text('slow. sorry.', { size: .15, px: 40, bg: '#e9c64e', x: 0, y: 1.20, z: -1.645, ry: PI, pad: .4 });
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .78, -.62, .76, .36, 0, ye, 'farm'), wheel(g, s * .64, 1.12, .42, .22, 1, ye, 'farm'));
  m.seat = [0, 1.36, -.6, .9]; m.exhaust = [.26, 2.2, 1.1]; m.puffUp = true; return m;
}
function trolley() {
  const m = base(), { g, c } = m; put(c, 'trolleywire', CHROME, PAINT); put(c, 'trolleyframe', '#c4c6c7', PAINT);
  c.cyl(.03, 1.12, '#c23b22', 0, 1.44, -1.18, { rz: H, ...PAINT }); for (const s of [-1, 1]) { c.sphere(.036, PLASTIC, s * .57, 1.44, -1.18, RUB); c.soft(.05, .055, .4, '#c23b22', s * .585, 1.18, .72, { ...PAINT, round: 1 }); tail(m, .09, .06, .04, s * .42, 1.10, -1.0); } c.soft(.4, .12, .04, CREAM, 0, 1.44, -1.21, PAINT); lamp(m, .085, 0, 1.24, 1.06); c.cyl(.014, .14, PLASTIC, 0, 1.24, .99, { rx: H, ...RUB });
  c.text('not stolen', { size: .15, px: 40, bg: CREAM, x: 0, y: .82, z: .985, pad: .4 }); c.text('not stolen', { size: .15, px: 40, bg: CREAM, x: 0, y: .86, z: -.99, ry: PI, pad: .4 });
  parcel(c, .36, .3, .34, .26, .57, .62, .3); c.soft(.1, .66, .1, '#cf9458', -.32, .88, .60, { mat: 'bark', round: .9, rz: .22, rx: .2 }); c.sphere(.14, '#6f9a4a', -.08, .70, .74, { mat: 'skin' }); c.soft(.16, .26, .11, '#e8e2d2', .02, .70, .48, { ...PAINT, round: .4, ry: .4 });
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .44, .72, .125, .06, 1, '#8b8e90'), wheel(g, s * .44, -.72, .125, .06, 0, '#8b8e90')); m.seat = [0, .72, -.35, .88]; m.arms = true; return m;
}
function boat() {
  const m = base(), { g, c } = m; put(c, 'boathull', '#f3ede0', PAINT); put(c, 'boatdeck', '#b98a5a', { mat: 'planks' }); put(c, 'boatrail', '#8f5a30', PAINT); put(c, 'boatband', '#2f6f9c', PAINT); put(c, 'boatkeel', '#c23b22', PAINT); put(c, 'boatwind', GLASS, PANE); put(c, 'outboard', PLASTIC, RUB); put(c, 'outcap', '#c23b22', PAINT);
  for (const s of [-1, 1]) { c.text('ping', { size: .24, x: s * .866, y: .27, z: -.45, ry: s * H, rx: .30, color: '#2c4654' }); for (const [z, x] of [[-1.1, .90], [.2, .935]]) { c.soft(.15, .36, .15, '#e9e4d8', s * x, .22, z, { ...PAINT, round: 1 }); c.cyl(.01, .2, WOOD, s * (x - .02), .46, z, { mat: 'fabric' }); } }
  c.soft(1.52, .06, .40, '#a8703c', 0, .44, -.62, { mat: 'wood', round: .5 }); c.soft(1.55, .06, .32, '#a8703c', 0, .44, .50, { mat: 'wood', round: .5 }); for (const z of [-.62, .5]) c.box(.06, .30, .24, '#8f5a30', 0, .28, z, { mat: 'wood' });
  m.prop = c.group(0, -.24, -2.26); fit(m.prop, 'prop', .34, STEEL, 0, 0, 0, { mat: 'metal' });
  lamp(m, .06, 0, .93, 2.13, false); c.cyl(.075, .07, CHROME, 0, .86, 2.12, PAINT); c.sphere(.062, '#c23b22', .08, .87, 2.12, { ...PAINT, glow: .6 }); tail(m, .07, .07, .07, .68, .58, -1.86); c.cyl(.014, 1.2, CHROME, .66, 1.10, -1.76, PAINT);
  m.aerial = c.group(.66, 1.52, -1.76); m.aerial.box(.012, .26, .44, '#e8912d', 0, 0, -.23, { sway: .05, mat: 'fabric' }); m.aerial.box(.014, .08, .44, CREAM, .001, 0, -.23, { sway: .05, mat: 'fabric' });
  const r = c.group(-.36, .72, 1.46); r.rx = H - .08; r.part('torusfat', .52, .52, .125, CREAM, 0, 0, 0, PAINT); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; r.soft(.16, .11, .135, '#c23b22', Math.cos(a) * .187, Math.sin(a) * .187, 0, { ...PAINT, round: .9, rz: a }); } parcel(c, .46, .32, .38, .3, .13, .02, .3); for (let i = 0; i < 3; i++) c.part('torusfat', .34 - i * .03, .34 - i * .03, .055, '#c9b58a', .34, .675 + i * .035, 1.45, { rx: H, mat: 'fabric' });
  m.seat = [0, .62, -.6, .92]; return m;
}
function washer() {
  const m = base(), { g, c } = m; put(c, 'washbody', '#efeee9', PAINT); put(c, 'washtop', '#dcdad3', PAINT); put(c, 'washseams', '#6b6965', FLAT); c.soft(1.2, .14, 1.3, PLASTIC, 0, .40, 0, RUB); for (const z of [.6, -.6]) c.cyl(.04, 1.3, STEEL, 0, .34, z, { rz: H, mat: 'metal' });
  c.soft(.44, .13, .03, VOID, .38, 1.79, .665, PAINT); c.soft(.16, .05, .01, '#8fe0c0', .32, 1.79, .682, { ...FLAT, e: .8 }); for (const [x, r, k] of [[.06, .075, CHROME], [-.12, .032, '#d9d7d0']]) c.cyl(r, .06, k, x, 1.79, .685, { ...PAINT, rx: H }); c.soft(.016, .07, .02, VOID, .06, 1.82, .715, FLAT); c.soft(.38, .12, .02, '#dedcd5', -.44, 1.79, .672, PAINT); c.soft(.16, .02, .03, '#8d8b86', -.44, 1.75, .685, PAINT);
  c.part('port', 1.08, 1.08, SIZE.port[2], CHROME, 0, 1.18, .74, PAINT); c.soft(.05, .2, .06, '#dcdad3', -.54, 1.18, .80, { ...PAINT, round: 1 }); const d = m.drum = c.group(0, 1.18, .80); fit(d, 'drum', 1, '#8d9296', 0, 0, .005, { mat: 'metal' });
  [['#d9772c', .2, .1], ['#3f7fae', -.17, .14], ['#7a5aa8', .05, -.21], ['#e0b63a', -.2, -.11], [CREAM, .02, .02]].forEach(([k, x, y], i) => d.soft(.26, .15, .09, k, x, y, -.05, { rz: i * 1.3, mat: 'fabric', round: .9 }));
  for (const s of [-1, 1]) { lamp(m, .09, s * .48, .60, .665); tail(m, .12, .12, .04, s * .5, .62, -.665); c.soft(.05, .3, .16, '#dcdad3', s * .69, 1.5, .3, { ...PAINT, round: .8 }); }
  c.cyl(.055, .7, '#9a9d9f', -.3, .95, -.76, { rx: .3, ...RUB }); c.cyl(.05, .3, '#9a9d9f', .3, 1.72, -.74, { rx: H, ...RUB }); c.text('1400 rpm', { size: .2, px: 40, x: 0, y: 1.42, z: -.672, ry: PI, color: '#6f6b64' }); c.soft(.46, .2, .36, '#5f9e86', .1, 2.16, -.2, { ...PAINT, round: .3, ry: .2 }); c.soft(.18, .06, .16, CREAM, .1, 2.28, -.2, { ...PAINT, round: .6, ry: .2 }); c.soft(.46, .1, .3, '#e7dfd0', -.36, 2.10, .22, { mat: 'fabric', round: .8, ry: -.2 }); c.soft(.44, .09, .28, '#c96f4a', -.36, 2.18, .22, { mat: 'fabric', round: .8, ry: -.1 });
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .76, .6, .34, .2, 1), wheel(g, s * .76, -.6, .34, .2, 0)); m.exhaust = [-.3, .7, -1.0]; m.foam = true; return m;
}
function boxcar() {
  const m = base(), { g, c } = m; for (const x of [-.5, 0, .5]) c.box(.2, .05, 1.86, WOOD, x, .49, 0, { mat: 'wood' }); for (const z of [-.62, .62]) { c.box(1.24, .09, .12, WOOD, 0, .42, z, { mat: 'wood' }); c.cyl(.025, 1.5, STEEL, 0, .36, z, { rz: H, mat: 'metal' }); }
  put(c, 'carton', CARD, { mat: 'card' }); c.box(.2, .006, 1.72, TAPE, 0, 1.70, 0, FLAT); for (const s of [-1, 1]) c.box(.2, .3, .006, TAPE, .005, 1.56, s * .853, FLAT);
  for (const s of [-1, 1]) {
    const f = c.group(s * .74, 1.71, 0, s < 0 ? PI : 0); f.rz = s > 0 ? .55 : .35; put(f, 'flap', CARD2, { mat: 'card' });
    c.part('sphere', .16, .24, .05, '#2a211b', s * .32, 1.26, .86, PAINT); c.sphere(.026, CREAM, s * .32 + .03, 1.31, .88, FLAT); c.part('sphere', .22, .12, .014, '#d98a72', s * .54, 1.04, .86, FLAT); lamp(m, .09, s * .52, .70, .90); c.cyl(.03, .1, STEEL, s * .52, .70, .86, { rx: H, mat: 'metal' }); tail(m, .14, .10, .04, s * .54, .72, -.875); c.text('↑ this way up', { size: .2, px: 40, x: s * .772, y: 1.2, z: 0, ry: s * H, color: '#6d4a28' });
  }
  c.soft(.26, .035, .03, '#2a211b', 0, 1.02, .865, { ...FLAT, round: 1 }); c.text('fragile\n(emotionally)', { size: .2, px: 40, x: 0, y: 1.25, z: -.874, ry: PI, color: '#6d4a28' }); const a = m.aerial = c.group(-.5, 1.7, -.5); a.cyl(.012, .9, INK, 0, .45, 0, RUB); a.box(.4, .24, .012, '#e0b63a', .2, .8, 0, { sway: .04, mat: 'fabric' });
  for (const s of [-1, 1]) m.wheels.push(wheel(g, s * .82, .62, .36, .1, 1, '#4f8fb5', 'wire'), wheel(g, s * .82, -.62, .36, .1, 0, '#d9772c', 'wire')); m.exhaust = [.3, .4, -1]; return m;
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

  // ---- particles and tyre marks: one group, three pools ---------------------------------------------
  // smoke, dust and flame are soft pictures that face the camera. drops, sparks and confetti are little solids
  const FX = new G.Group(), PN = G.low ? 40 : 90, SN = G.low ? 36 : 80, MN = G.low ? 60 : 170, FADE = 7, parts = [], clouds = [], marks = [], PUFF = {}; let pi = 0, ci = 0, mi = 0;
  { const r = rng(9), blobs = Array.from({ length: 11 }, () => { const a = r() * TAU, d = r() * 13; return [32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 9 + r() * 8, r()]; });
    for (const [k, col, a0] of [['smoke', '232,229,222', .50], ['dust', '186,162,124', .46], ['fire', '255,176,84', .7], ['fume', '150,146,140', .20]]) PUFF[k] = Array.from({ length: FADE }, (_, i) => { const p = FX.paint(64, 64, (c) => { for (const [x, y, q, v] of blobs) { const g = c.createRadialGradient(x, y, 0, x, y, q), a = a0 * ((i + 1) / FADE) * (.4 + v * .5); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.5, `rgba(${col},${a * .55})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } }, { w: 1, h: 1, key: `puff|${k}|${i}` }); p.visible = false; return p.uv; }); }
  for (let i = 0; i < SN; i++) { const p = FX.part('quad', 1, 1, 1, null, 0, 0, 0); p.uv = PUFF.smoke[0]; p.visible = false; clouds.push({ p, t: 0 }); }
  for (let i = 0; i < PN; i++) { const p = FX.part('sphere', .2, .2, .2, CREAM, 0, 0, 0, FLAT); p.visible = false; parts.push({ p, t: 0 }); }
  for (let i = 0; i < MN; i++) { const p = FX.box(.2, .01, .6, '#2a2826', 0, 0, 0, FLAT); p.visible = false; marks.push({ p, t: 0 }); } G.scene.add(FX);
  /* puff(x, y, z, colour or 'smoke' | 'dust' | 'fire' | 'fume', {n, s size, v spread, up, life, g gravity, vx, vz, grow, flat, e, paper}) */
  function puff(x, y, z, c, o = {}) {
    const soft = PUFF[c]; for (let i = o.n || 1; i--;) {
      const q = soft ? clouds[ci = (ci + 1) % SN] : parts[pi = (pi + 1) % PN], v = o.v ?? 1; q.life = q.t = (o.life || .7) * (.7 + Math.random() * .6); q.s = (o.s || .2) * (.7 + Math.random() * .6); q.vx = (o.vx || 0) + (Math.random() - .5) * 2 * v; q.vz = (o.vz || 0) + (Math.random() - .5) * 2 * v; q.vy = (o.up ?? 1) * (.6 + Math.random() * .8); q.g = o.g || 0; q.grow = o.grow || 0; q.flat = o.flat; q.paper = o.paper; q.soft = soft; q.spin = (Math.random() - .5) * 1.4; const p = q.p; p.visible = true; p.e = o.e || 0;
      if (soft) p.set({ x: x + (Math.random() - .5) * .2, y, z: z + (Math.random() - .5) * .2, rz: Math.random() * TAU, uv: soft[0] }); else { p.shape = o.paper ? 'box' : 'sphere'; p.set({ c, x: x + (Math.random() - .5) * .2, y, z: z + (Math.random() - .5) * .2, w: q.s, h: o.flat ? .02 : o.paper ? .012 : q.s, d: q.s, ry: Math.random() * 3, rx: 0 }); }
    }
  }
  function fx(dt) {
    const E = G.E.cam.pos; for (const q of clouds) if (q.t > 0) { q.t -= dt; const p = q.p; if (q.t <= 0) { p.visible = false; continue; } p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt; const k = 1 - 1.8 * dt; q.vx *= k; q.vz *= k; q.vy *= 1 - .9 * dt; const u = 1 - q.t / q.life, dx = E[0] - p.x, dy = E[1] - p.y, dz = E[2] - p.z, near = Math.min(1, (Math.hypot(dx, dy, dz) - .8) / 2); p.w = p.h = q.s * (1 + q.grow * Math.sqrt(u)); p.uv = q.soft[clamp(Math.round(Math.min(1, u * 9) * (1 - u) ** 1.2 * near * FADE) - 1, 0, FADE - 1)]; p.ry = Math.atan2(dx, dz); p.rx = -Math.atan2(dy, Math.hypot(dx, dz)); p.rz += q.spin * dt; p.dirty = true; }
    for (const q of parts) if (q.t > 0) { q.t -= dt; const p = q.p; if (q.t <= 0) { p.visible = false; continue; } q.vy -= q.g * dt; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt; q.vx *= 1 - 1.5 * dt; q.vz *= 1 - 1.5 * dt; const u = q.t / q.life, s = q.s * (1 + q.grow * (1 - u)) * Math.min(1, u * 2.4); if (q.g && p.y < phys.height(p.x, p.z) + .05) { p.y = phys.height(p.x, p.z) + .05; q.vy *= -.4; } p.w = p.d = s; p.h = q.flat ? .02 : q.paper ? .012 : s; if (q.paper) { p.ry += dt * 3; p.rx += dt * 7; } p.dirty = true; }
    for (const q of marks) if (q.t > 0) { q.t -= dt; if (q.t <= 0) q.p.visible = false; else if (q.t < 3) { q.p.w = q.w * q.t / 3; q.p.dirty = true; } }
  }
  /* rubber on the road: each piece runs from where the wheel was to where it is now, lying on the ground */
  function mark(v, w, on) {
    if (!on) { w.mk = null; return; } const s = Math.sin(v.yaw), c = Math.cos(v.yaw), k = w.k, x = v.x + k.x * c + k.z * s, z = v.z - k.x * s + k.z * c, y = phys.groundAt(x, z, v.y + .5, .05), a = w.mk; if (!a) { w.mk = [x, y, z]; return; }
    const dx = x - a[0], dz = z - a[2], l = Math.hypot(dx, dz); if (l < .32) return; w.mk = [x, y, z]; if (l > 2) return; const q = marks[mi = (mi + 1) % MN]; q.t = 11; q.w = (v.type === 'tractor' ? .3 : v.type === 'trolley' ? .05 : .17); q.p.visible = true; q.p.set({ x: (x + a[0]) / 2, z: (z + a[2]) / 2, y: (y + a[1]) / 2 + .006, w: q.w, d: l + .05, ry: Math.atan2(dx, dz), rx: -Math.atan2(y - a[1], l), c: onRoad(x, z) ? '#2a2826' : '#4b3a28' });
  }

  // ---- making one ----------------------------------------------------------------------------------------
  function make(type, x, z, yaw, bot) {
    const S = SPEC[type], m = S.make(), v = { type, spec: S, name: S.name, m, g: m.g, x, z, y: 0, yaw, home: [x, z, yaw], vx: 0, vy: 0, vz: 0, speed: 0, fwd: 0, yv: 0, steer: 0, grounded: true, boost: 0, charge: 0, float: 0, turn: 0, grip: S.grip, rate: 0, gF: 0, gB: 0, gL: 0, gR: 0, warp: 0, eye: S.eye, zoom: S.zoom, bot, r: S.hw, off: Math.max(0, S.hd - S.hw), sus: 0, susv: 0, vis: 0, climb: 0, spin: 0, acc: 0, slip: 0, smoke: 0, ctl: { th: 0, st: 0, hb: false } };
    v.y = v.vis = S.boat ? 0 : phys.groundAt(x, z); v.col = phys.add({ kind: 'box', x, z, hw: S.hw, hd: S.hd, yaw, y0: v.y, y1: v.y + S.ht, vehicle: v, onTouch(b) { if (b === P && !v.bot && v !== cur) { const k = .5 / S.mass, dx = v.x - P.x, dz = v.z - P.z, l = Math.hypot(dx, dz) || 1; if (P.y > v.y + S.ht - .3) return; v.vx += dx / l * k * Math.min(1, P.speed / 4); v.vz += dz / l * k * Math.min(1, P.speed / 4); } } });
    m.g.at(x, v.y, z, yaw); G.scene.add(m.g); (bot ? bots : list).push(v);
    if (!bot) v.act = G.addInteract({ x, y: v.y, z, r: S.boat ? 5 : S.hd + 1.8, label: type === 'trolley' ? 'get in the trolley' : 'drive ' + S.name.replace(/^the (packet )?/, 'the '), use: () => enter(v), when: () => !cur && !v.float });
    return v;
  }
  const bodyF = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, h: 1.6 }, offR = [];
  function place(v, x, z, yaw, y) { v.x = x; v.z = z; v.yaw = yaw; v.y = v.spec.boat ? 0 : y ?? phys.groundAt(x, z, 1e3, 0); v.vis = v.y; v.vx = v.vy = v.vz = v.yv = v.steer = v.speed = v.fwd = v.boost = v.charge = v.float = v.climb = v.sus = v.susv = v.lean = v.turn = v.rate = v.warp = 0; v.grip = v.spec.grip; v.gF = v.gB = v.gL = v.gR = v.y; for (const w of v.m.wheels) w.mk = null; v.g.rx = v.g.rz = v.m.c.rx = v.m.c.rz = v.m.c.y = 0; v.grounded = true; sync(v, 0); }
  function sync(v, dt) {
    v.col.move(v.x, v.z, v.yaw, v.y + (v.spec.boat ? -.5 : 0), v.y + v.spec.ht); v.g.at(v.x, v.vis, v.z, v.yaw); if (v.act) { v.act.x = v.x; v.act.z = v.z; v.act.y = v.y + (v.spec.boat ? 1 : 0); }
    for (const w of v.m.wheels) { w.k.rx = (w.k.rx + v.fwd * dt / w.r) % TAU; if (w.front) w.k.ry = -v.steer * .5; w.k.y = damp(w.k.y, w.r + (v.grounded ? v.warp * (w.front ? 1 : -1) * Math.sign(w.k.x) : -.05), 18, dt); } if (v.m.helm) { if (v.m.helm.flat) v.m.helm.ry = -v.steer * .5; else v.m.helm.rz = v.steer * 1.7; }
  }
  const crash = (v, f, x, z) => { if (f < 2.5) return; const d = Math.hypot(v.x - P.x, v.z - P.z); if (d > 45) return; au('thud', { v: clamp(f / 14, .1, 1) * (1 - d / 50), p: 1.2 - v.spec.mass * .12 }); if (v === cur) G.shake(clamp(f / 22, .05, .6)); if (f > 5) { puff(x, v.y + .5, z, 'dust', { n: 4, s: .5, v: 1.4, up: .7, grow: 1.6, life: .8 }); puff(x, v.y + .6, z, '#4a4744', { n: 4, s: .07, v: 3, up: 3, g: 12, life: .7 }); } v.susv += f * .06; };

  // ---- one step of driving -----------------------------------------------------------------------------------
  function sim(v, dt) {
    const S = v.spec, k = v.ctl; let s = Math.sin(v.yaw), c = Math.cos(v.yaw), vf = v.vx * s + v.vz * c; const wet = S.boat || v.float > 0, drive = v === cur || v.bot, was = vf;
    v.steer = damp(v.steer, k.st, Math.abs(k.st) > Math.abs(v.steer) ? 8 : 12, dt); v.boost = Math.max(0, v.boost - dt); const road = S.boat || S.grass || onRoad(v.x, v.z, .6) || Math.hypot(v.x, v.z) < 14, top = S.top * (road ? 1 : .8) * (v.boost > 0 ? 1.42 : 1) * (v.float ? .15 : 1), hb = k.hb && !wet && v.grounded;
    // turning: slow at a crawl, quick in town, calmer at speed
    const yr = -v.steer * S.turn * vf / (Math.abs(vf) + 3.2) / (1 + (vf / 32) ** 2) * (v.grounded ? 1 : .3) * (hb ? 1.5 : 1), w = v.turn = v.bot ? yr : damp(v.turn, yr, hb ? 6 : v.grounded ? 10 : 2, dt); v.yaw += (w + v.yv) * dt; v.yv *= Math.exp(-5 * dt);
    s = Math.sin(v.yaw); c = Math.cos(v.yaw); vf = v.vx * s + v.vz * c; let vl = v.vx * c - v.vz * s;
    if (v.grounded) {
      // hills push back, and pull on the way down
      const sl = clamp((v.gF - v.gB) / (S.hd * 1.24), -.9, .9); if (drive && !S.boat && (Math.abs(vf) > .6 || Math.abs(k.th) > .02)) vf -= sl / Math.hypot(1, sl) * 9 * dt;
      const th = v.boost > 0 ? Math.max(k.th, .6) : k.th;
      if (th > .02) vf += vf < -.5 ? 24 * th * dt : vf < top ? S.acc * th * (v.boost > 0 ? 2.4 : 1) * (1 - (Math.max(0, vf) / top) ** 2 * .9) * dt : 0; else if (th < -.02) vf += vf > .6 ? 24 * th * dt : vf > -S.top * .42 ? S.acc * .8 * th * dt : 0;
      else vf -= (vf * (drive ? .5 : 1.6) + Math.sign(vf) * Math.min(Math.abs(vf) / dt * .5, drive ? 1.2 : 2.5)) * dt;
      if (vf > top) vf -= (vf - top) * 1.6 * dt; if (hb) vf -= vf * .42 * dt;
      // the tyres let go at once and take their time to bite again, so a slide can be held on the throttle
      const want = S.grip * (road || S.boat ? 1 : .72) * (!v.bot && k.th > .5 && Math.abs(vl) > 2.5 ? .7 : 1); v.grip = v.bot ? want : hb ? Math.min(1.35, S.grip) : damp(v.grip, want, 2.8, dt); const gr = v.grip, nl = vl * Math.exp(-gr * dt); if (drive && Math.abs(vf) > 2) vf += Math.sign(vf) * (Math.abs(vl) - Math.abs(nl)) * .5; vl = nl;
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
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (bad(b.x + dx * v.r * .8, b.z + dz * v.r * .8)) { b.x -= dx * .08; b.z -= dz * .08; hit(v, -dx, -dz, q, null, x0, z0, true); }
        // a ramp whose near edge is low enough to roll onto is ground, not a wall
        offR.length = 0; phys.near(b.x, b.z, v.r + .1, (o) => { if (o.kind === 'ramp' && phys.topAt(o, b.x, b.z) <= by + step) offR.push(o); }); for (const o of offR) o.on = false;
        const hits = phys.pushOut(b, lift); for (const o of offR) o.on = true; for (const e of hits) hit(v, e.nx, e.nz, q, e.c, b.x, b.z);
        v.x += b.x - x0; v.z += b.z - z0;
      }
    }
    const far = Math.max(Math.abs(v.x), Math.abs(v.z)); if (far > 151) { v.x *= 151 / far; v.z *= 151 / far; v.vx *= .9; v.vz *= .9; if (v === cur && !v.told) { v.told = 1; G.ui.toast('the sea goes on. the island does not'); } }
    if (S.boat) { v.y = v.vy = 0; v.grounded = true; v.gF = v.gB = 0; return; }
    // four wheels: the car stands on their average and leans on the differences
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), a = S.hd * .62, t = S.hw * .8, at = (l, f) => phys.groundAt(v.x + s * f + c * l, v.z + c * f - s * l, v.y + step + .25, .1), fl = at(t, a), fr = at(-t, a), bl = at(t, -a), br = at(-t, -a), f = (fl + fr) / 2, r = (bl + br) / 2, m = phys.groundAt(v.x, v.z, v.y + step, .1), g = Math.max((f + r) / 2, m - .3), y0 = v.y; v.warp = clamp((fl + br - fr - bl) / 4, -.06, .06);
    if (v.float > 0) { v.y = damp(v.y, -.45 + Math.sin(G.time * 5) * .12, 5, dt); v.vy = 0; v.grounded = true; v.gF = v.gB = v.gL = v.gR = v.y; return; }
    if (g < -.55 && v.y < .3) { v.float = 1.5; au('splash'); puff(v.x, .1, v.z, '#eaf4f7', { n: 16, s: .3, v: 4, up: 5, g: 12, life: .9 }); return; }
    // over a crest the ground falls away faster than the car was climbing: a small jump. slow cars just roll over it
    v.vy -= 22 * dt; v.y += v.vy * dt; const d = g - y0, sp = Math.abs(v.speed), leap = v.grounded && (sp > 9 && v.climb > .55 && v.climb - v.rate > 1.05 || -d > (sp > 11 ? .3 : .6));
    if (v.y <= g || v.grounded && !leap) {
      if (!v.grounded) { const f2 = -v.vy; if (f2 > 2.5) { v.susv -= f2 * .3; if (v === cur) { au('land', { v: clamp(f2 / 12, .2, 1) }); G.shake(clamp(f2 / 40, 0, .3)); } puff(v.x, g + .15, v.z, 'dust', { n: 6, s: .55, v: 2.2, up: .5, grow: 1.6, life: .9 }); } v.climb = v.rate = 0; }
      const q = Math.abs(d) > .3 ? 0 : d / Math.max(dt, .001); v.climb = damp(v.climb, q, 9, dt); v.rate = damp(v.rate, q, 26, dt); if (d > .1 && v.grounded && Math.abs(q - v.climb) > 6) v.susv -= d * 4; v.y = g; v.vy = 0; v.grounded = true;
    } else if (v.grounded) { v.grounded = false; v.vy = clamp(v.climb * 1.25 + .4, 0, 8); v.y = y0 + v.vy * dt; v.climb = v.rate = 0; }
    v.gF = Math.max(f, v.y - 1); v.gB = Math.max(r, v.y - 1); v.gL = Math.max((fl + bl) / 2, v.y - 1); v.gR = Math.max((fr + br) / 2, v.y - 1);
  }
  function hit(v, nx, nz, q, col, x, z, bank) {
    const o = col && col.vehicle, vn = (v.vx - (o ? o.vx : 0)) * nx + (v.vz - (o ? o.vz : 0)) * nz; if (vn >= 0) return; const e = o ? .5 : bank ? .05 : .32, side = nx * Math.cos(v.yaw) - nz * Math.sin(v.yaw);
    if (o) { const im = -(1 + e) * vn / (1 / v.spec.mass + 1 / o.spec.mass); v.vx += nx * im / v.spec.mass; v.vz += nz * im / v.spec.mass; o.vx -= nx * im / o.spec.mass; o.vz -= nz * im / o.spec.mass; o.yv += (Math.random() - .5) * im * .08; o.bump = .6; }
    else { v.vx -= nx * vn * (1 + e); v.vz -= nz * vn * (1 + e); }
    v.yv = clamp(v.yv + side * -vn * .13 * q, -2.5, 2.5); crash(v, bank ? -vn - 5 : -vn, x - nx * v.r, z - nz * v.r);
  }
  /* the parts of the model that make it look heavy */
  function look(v, dt, w, vf) {
    const S = v.spec, c = v.m.c; v.vis = v.grounded ? damp(v.vis + v.climb * dt, v.y, 16, dt) : damp(v.vis, v.y, 50, dt); v.susv += (-v.sus * 210 - v.susv * 13) * dt; v.sus = clamp(v.sus + v.susv * dt, -.16, .2);
    const tilt = v.grounded ? -Math.atan2(v.gF - v.gB, S.hd * 1.24) : clamp(-v.vy * .035, -.3, .35); v.g.rx = damp(v.g.rx, tilt, v.grounded ? 12 : 4, dt); if (v.grounded) v.g.rz = damp(v.g.rz, Math.atan2(v.gL - v.gR, S.hw * 1.6), 12, dt);
    const lat = clamp(w * vf, -26, 26); v.lean = damp(v.lean || 0, lat, 9, dt); c.rz = v.lean * .0054 * S.roll + (v.float ? Math.sin(G.time * 3) * .12 : 0); c.rx = damp(c.rx, clamp(-v.acc * .0068, -.10, .11), 7, dt); c.y = v.sus; const sq = clamp(v.sus * .5, -.07, .07); c.sy = 1 + sq; c.sx = c.sz = 1 - sq * .5;
    if (S.boat) { const t = G.time, k = clamp(vf / S.top, 0, 1); v.vis = Math.sin(t * 1.5) * .05 + .04 + k * .1; v.g.rx = Math.sin(t * 1.2 + 1) * .025 - k * .1 + Math.sin(t * 9) * .012 * k; v.g.rz = Math.sin(t * 1.7) * .035; v.m.prop.rz += vf * dt * 4; }
    if (v.m.aerial && !S.boat) { v.m.aerial.rx = damp(v.m.aerial.rx, clamp(-vf * .02 - v.acc * .02, -.6, .5), 7, dt) + Math.sin(G.time * 17) * .004 * vf; v.m.aerial.rz = v.lean * -.012; } if (v.m.drum) v.m.drum.rz += dt * (2 + vf * .7);
    if (S.roll > 1.6 && !S.boat) c.rz += Math.sin(G.time * 11) * .006 * clamp(vf / 8, 0, 1); const br = v.ctl.th < -.1 && vf > .5 || v.ctl.hb ? 1 : 0; if (br !== v.br) { v.br = br; for (const t of v.m.tails) { t.e = br; t.set({ c: br ? HOT : TAIL }); } } sync(v, dt);
  }
  function trail(v, dt, vf, road, wet) {
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), at = (lx, ly, lz, col, o) => puff(v.x + lx * c + lz * s, v.vis + ly, v.z - lx * s + lz * c, col, o), sp = Math.abs(vf); v.smoke -= dt;
    if (v.spec.boat) { if (sp > 1.5 && v.smoke < 0) { v.smoke = .035; for (const q of [-1, 1]) at(q * .7, .03 - v.vis, -1.9, '#f2f8f8', { s: .2, v: .3, up: 0, life: 1.3, grow: 1.8, flat: true, vx: q * c * 1.3, vz: -q * s * 1.3 }); if (sp > 6) at((Math.random() - .5) * 1.4, .15, 1.6, '#eaf4f7', { s: .14, v: 1.6, up: 2.4, g: 9, life: .5 }); } return; }
    if (wet) { if (v.smoke < 0) { v.smoke = .12; at(0, .3, 0, '#eaf4f7', { s: .2, v: 2, up: 2, g: 9, flat: false }); } return; }
    const slide = v.grounded && v.slip > 2.2 && sp > 2, stop = v.grounded && sp > 6 && v.acc < -13, rear = v.m.wheels.filter((q) => !q.front); if (slide || stop || v.skid) { const was = v.skid; v.skid = slide || stop; if (v === cur && v.skid && !was && road && !v.spec.quiet && G.time - (v.cried || -9) > .7) { v.cried = G.time; au('skid', { v: clamp(sp / 16, .25, .8) }); } for (const w of v.m.wheels) if (!w.front || stop && !slide) mark(v, w, v.skid); }
    if (!v.grounded) return; const hot = v.charge > .7, w = rear[Math.random() * rear.length | 0];
    if (slide && !v.spec.quiet) { if (v.smoke < 0) { v.smoke = .05; at(w.k.x, .16, w.k.z - .1, road ? 'smoke' : 'dust', { s: .42, v: .5, up: .55, life: road ? 1.15 : .9, grow: 2.6, vx: v.vx * .18, vz: v.vz * .18 }); if (hot) at(w.k.x, .1, w.k.z, '#ffb347', { n: 2, s: .045, v: 1.6, up: 2.2, g: 9, life: .45, e: 1 }); } }
    else if (v.boost > 0 && v.smoke < 0) { v.smoke = .03; const e = v.m.exhaust; at(e ? e[0] * (v.type === 'hatch' && Math.random() < .5 ? -1 : 1) : 0, e ? e[1] : .4, -v.spec.hd, 'fire', { s: .26, v: .3, up: .25, life: .3, grow: .8, e: .9, vx: v.vx * .5, vz: v.vz * .5 }); }
    else if (!road && sp > 5 && v.smoke < 0) { v.smoke = .11 - sp * .002; at(w.k.x, .15, w.k.z - .3, 'dust', { s: .4, v: .5, up: .6, life: 1.0, grow: 2.4, vx: v.vx * .15, vz: v.vz * .15 }); if (Math.random() < .3) at(w.k.x, .15, w.k.z, Math.random() < .5 ? '#5a4630' : '#5f7a34', { s: .06, v: 1, up: 2.6, g: 11, life: .6 }); if (Math.random() < .3) v.susv += (Math.random() - .5) * .7; }
    else if (v.m.exhaust && v.smoke < -.12 + (v.ctl.th > .3 && sp < 9 ? .1 : 0)) { v.smoke = .16; const e = v.m.exhaust; if (v.m.foam) at(e[0], e[1], e[2], '#eef5f7', { s: .09, v: .3, up: .8, life: 1.2, grow: .6 }); else at(e[0], e[1], e[2], 'fume', { s: v.m.puffUp ? .3 : .2, v: .15, up: v.m.puffUp ? 1.5 : .4, life: v.m.puffUp ? 1.1 : .6, grow: 1.8 }); }
  }

  // ---- getting in and out -------------------------------------------------------------------------------------
  const beam = [0, 1].map(() => { const l = { x: 0, y: 3, z: 0, r: 13, i: 1.7, c: '#ffe6b8', on: false }; G.scene.lights.push(l); return l; });
  function enter(v) {
    if (typeof v === 'string') v = list.find((q) => q.type === v); if (!v || v.bot || cur === v) return; if (cur) out(); cur = V.current = P.vehicle = v; v.col.ghost = true; const m = P.model, [x, y, z, k] = v.m.seat; G.scene.remove(m); v.m.c.add(m); m.scale = k; m.at(x, y - .78 * k, z, 0); m.rx = m.rz = 0; m.pose = 'sit'; m.squash = 0; P.speed = 0; P.x = v.x; P.y = v.y; P.z = v.z; P.vx = P.vy = P.vz = 0; G.cam.idle = 1; v.susv -= .8; v.told = 0;
    au(v.spec.boat || v.spec.quiet ? 'close' : 'door'); G.ui.prompt(null); if (!race) { btns(); if (!hinted) { hinted = true; G.ui.toast(G.touch ? 'steer with the stick. hold drift in the corners' : v.spec.boat ? 'wasd to steer, e near land to get out' : 'wasd to drive, hold space to drift, h for the horn, e to get out', { ms: 5000 }); } } G.emit('drive', v);
  }
  const btns = () => G.ui.buttons(cur ? [{ action: 'use', label: 'get out' }, ...(cur.spec.boat ? [] : [{ action: 'jump', label: 'drift' }]), { action: 'horn', label: 'horn' }] : []);
  function out() { const v = cur, m = P.model; if (!v) return; v.m.c.remove(m); G.scene.add(m); m.scale = 1; m.pose = null; m.rx = m.rz = 0; v.col.ghost = false; v.ctl.th = v.ctl.st = 0; v.ctl.hb = false; v.br = 0; for (const t of v.m.tails) { t.e = 0; t.set({ c: TAIL }); } cur = V.current = P.vehicle = null; G.audio.engine(null); G.ui.buttons(); for (const l of beam) l.on = false; if (zone) { zone = false; G.ui.prompt(null); } G.emit('undrive', v); }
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
  function reset(v) { if (v.spec.boat) place(v, ...v.home); else if (race && race.on) { const n = race.me.n, a = A0 + n * CPA + clamp(wrap(Math.atan2(v.z, v.x) - A0 - n * CPA), 0, CPA * .9); place(v, Math.cos(a) * RING.r, Math.sin(a) * RING.r, Math.atan2(-Math.sin(a), Math.cos(a))); } else { const r = nearRoad(v); place(v, r.x, r.z, r.yaw); } au('pop'); puff(v.x, v.y + .4, v.z, 'smoke', { n: 8, s: .7, v: 1.6, up: .8, grow: 1.2 }); if (v === cur) { G.cam.yaw = v.yaw; G.cam.snap = true; } }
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
      beam.forEach((l, i) => { l.on = true; const d = v.spec.hd + 2 + i * 6.5; l.x = v.x + s * d; l.z = v.z + c * d; l.r = 11 + i * 5; l.y = phys.height(l.x, l.z) + 1.1 + i * .5; if (v.spec.boat) l.y = 1.5; });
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
    for (const s of [-1, 1]) {
      const x = s * 5.3; g.cyl(.55, .34, '#bdb8ae', x, .17, 0, { solid: true, mat: 'concrete' }); g.cyl(.05, 6, STEEL, x, 3.2, 0, { mat: 'metal', solid: { r: .28 } }); for (let i = 0; i < 6; i++) g.part('truss', .47, 1, .47, '#c9c6bf', x, .82 + i * .98, 0, PAINT); for (const [y, k] of [[1.3, '#2f6f9c'], [2.3, '#e07a2c'], [3.3, '#2f6f9c']]) g.soft(.56, .5, .56, k, x, y, 0, { ...PAINT, round: .5 });
      g.cyl(.028, 1.7, STEEL, x, 7.1, 0, { mat: 'metal' }); g.sphere(.05, '#e0b63a', x, 7.97, 0, PAINT); g.box(.8, .46, .014, s > 0 ? '#e0b63a' : '#7a5aa8', x + .42, 7.65, 0, { sway: .06, mat: 'fabric' }); for (let i = 0; i < 4; i++) g.part('tyretall', .22, .66, .66, i % 2 ? '#f0ece2' : TYRE, x - s * .08 + (i % 2) * .03, .47 + i * .215, 1.08, { rz: H, mat: i % 2 ? 'paint' : 'rubber', solid: i === 3 || i === 1 ? { r: .34 } : false });
      const f = g.group(x - s * .75, 4.35, .34); f.rx = .5; f.cyl(.17, .26, PLASTIC, 0, 0, 0, { rx: H, ...RUB }); f.cyl(.15, .03, LAMP, 0, 0, .13, { rx: H, glow: 1, ...FLAT }); g.cyl(.02, .5, PLASTIC, x - s * .75, 4.6, .2, RUB);
    }
    for (let i = 0; i < 10; i++) for (const y of [6.25, 4.75]) if (y > 5 || i % 9) g.part('truss', .34, 1.03, .34, '#c9c6bf', -4.64 + i * 1.03, y, 0, { ...PAINT, rz: H }); g.soft(10.2, 1.3, .12, CREAM, 0, 5.5, 0, { mat: 'paint', round: .3 }); for (const s of [-1, 1]) { const z = s * .066, ry = s < 0 ? PI : 0; g.text('ring road grand prix', { size: .62, x: 0, y: 5.5, z, ry }); for (const q of [-1, 1]) g.paint(96, 144, (c) => { c.fillStyle = '#2c2a28'; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) c.fillRect(i * 24, j * 24, 24, 24); }, { w: .8, h: 1.2, x: q * 4.5, y: 5.5, z, ry, key: 'gp|flag' }); }
    // the line and the grid are paint on the asphalt, worn where the tyres go
    g.paint(512, 96, (c, w, h) => { const r = rng(4); for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#e4dfd2' : '#211f1e'; c.fillRect(i * 32, j * 32, 32, 32); } c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { const x = r() * w; c.globalAlpha = .25 + r() * .6; c.beginPath(); c.arc(x, r() * h, .6 + r() * (Math.abs(Math.abs(x / w - .5) - .25) < .1 ? 3.2 : 1.7), 0, 7); c.fill(); } }, { w: 7.9, h: 1.5, x: 0, y: .012, z: 0, rx: -H, key: 'gp|line' });
    for (let i = 0; i < 4; i++) { const k = i % 2 ? 2 : -2; g.paint(96, 48, (c) => { const r = rng(8); c.fillStyle = '#ded9cc'; c.fillRect(0, 0, 96, 6); c.fillRect(0, 0, 5, 48); c.fillRect(91, 0, 5, 48); c.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 160; q++) { c.globalAlpha = .3 + r() * .5; c.beginPath(); c.arc(r() * 96, r() * 48, .5 + r() * 1.3, 0, 7); c.fill(); } }, { w: 2, h: 1, x: k, y: .012, z: 4 + i * 4.2 - 1.5, rx: -H, key: 'gp|slot' }); }
    const t = g.group(-6.9, 0, 2.6, .5); t.box(1.7, 1.0, .8, WOOD, 0, .5, 0, { solid: true, mat: 'planks' }); t.soft(1.86, .07, .96, '#a8703c', 0, 1.03, 0, { mat: 'wood', round: .6 }); for (const x of [-.95, .95]) for (const z of [-.62, .62]) t.cyl(.03, 2.6, STEEL, x, 1.3, z, { mat: 'metal' }); for (let i = 0; i < 6; i++) t.prism(.385, .5, 1.6, i % 2 ? CREAM : '#2f6f9c', -.96 + i * .384, 2.82, 0, { mat: 'fabric' }); for (let i = 0; i < 6; i++) t.soft(.36, .2, .03, i % 2 ? CREAM : '#2f6f9c', -.96 + i * .384, 2.5, .8, { mat: 'fabric', round: .8 }); t.cyl(.07, .2, '#c23b22', .5, 1.16, .1, PAINT); for (let i = 0; i < 4; i++) t.cyl(.006, .22, ['#3b3835', '#2f6f9c', '#c79a6b', '#3b3835'][i], .47 + i * .02, 1.29, .1, { rz: (i - 1.5) * .16 }); t.box(.3, .3, .3, CARD, -.4, 1.22, .1); t.text('sign up here', { size: .24, x: 0, y: .55, z: .41 }); G.scene.addStatic(g);
    const bays = new G.Group(); for (const k in BAYS) { if (k === 'boat') continue; const [x, z, yaw] = BAYS[k], vert = Math.abs(x) < Math.abs(z), b = bays.group(vert ? Math.sign(x) * 6 : Math.sign(x) * 18.5, 2, vert ? Math.sign(z) * 18.5 : Math.sign(z) * 6, vert ? 0 : H); b.box(3.9, .10, 8.6, '#d3cdc0', 0, -.02, 0, { solid: true, mat: 'concrete' }); const p = bays.group(x, 2.032, z, yaw), S = SPEC[k]; for (const s of [-1, 1]) { p.box(.09, .006, S.hd * 2 + .5, CREAM, s * (S.hw + .35), 0, 0, FLAT); } p.box(S.hw * 2 + .79, .006, .09, CREAM, 0, 0, -S.hd - .25, FLAT); p.soft(S.hw * 1.7, .11, .16, '#bdb8ae', 0, .05, -S.hd + .02, { mat: 'concrete', round: .6 }); const s = bays.group(x - Math.sin(yaw) * (S.hd + .55), 2, z - Math.cos(yaw) * (S.hd + .55), yaw); s.cyl(.032, 1.8, STEEL, -.9, .9, 0, { solid: true, mat: 'metal' }); s.soft(1.12, .58, .03, CREAM, -.9, 1.5, .035, { ...PAINT, round: .9 }); s.soft(1.12, .58, .012, STEEL, -.9, 1.5, .012, { mat: 'metal' }); s.text('borrow one.\nbring it back.', { size: .14, px: 40, x: -.9, y: 1.5, z: .054 }); s.text('borrow one.\nbring it back.', { size: .14, px: 40, x: -.9, y: 1.5, z: -.036, ry: PI }); } G.scene.addStatic(bays);
    G.scene.lights.push({ x: GX - Math.sin(A0) * -2, y: 6, z: GZ - 2 * Math.cos(A0), r: 14, i: 1.3, c: '#ffcf8a' });
    const o = { y: 2, r: 3.2, label: 'enter the ring road grand prix', use: () => G.games.start('gp') }; const w = (lx, lz) => { const q = facing(A0); return { x: GX + lx * Math.cos(q) + lz * Math.sin(q), z: GZ - lx * Math.sin(q) + lz * Math.cos(q) }; }; G.addInteract({ ...o, ...w(-6.6, 3.9) }); G.addInteract({ ...o, ...w(0, 0), r: 4 });
  }
  // everything that only exists while racing lives in one group
  const RG = new G.Group(0, 2, 0), arches = [], strips = [], props = [], ramps = [], bulbs = []; RG.visible = false; G.scene.add(RG);
  for (let i = 1; i < 6; i++) { const a = A0 + i * CPA, [x, z] = polar(a, RING.r), g = RG.group(x, 0, z, facing(a)), fl = []; for (const s of [-1, 1]) { g.cyl(.34, .22, '#bdb8ae', s * 4.9, .11, 0, { mat: 'concrete' }); for (let j = 0; j < 6; j++) g.cyl(.10, .84, j % 2 ? CREAM : '#c23b22', s * 4.9, .62 + j * .84, 0, PAINT); g.sphere(.15, '#c23b22', s * 4.9, 5.75, 0, PAINT); } fl.push(g.soft(9.7, .6, .1, '#e9c64e', 0, 5.4, 0, { mat: 'fabric', round: .8 })); g.text(i + ' of 5', { size: .38, x: 0, y: 5.4, z: .056 }); for (let j = 0; j < 9; j++) g.prism(.6, .5, .04, ['#3f7fae', '#e07a2c', '#5f9e4a', '#7a5aa8'][j % 4], -4 + j, 4.86, 0, { rz: PI, sway: .03, mat: 'fabric' }); arches.push(fl); }
  for (const [d, l] of [[34, -2], [95, 2], [152, -2.1], [205, 1.9], [262, -1.9], [330, 2.1]]) { const a = A0 + d * PI / 180, [x, z] = polar(a, RING.r + l), g = RG.group(x, .008, z, ahead(a)); g.box(2.4, .024, 3.6, '#e0a02f', 0, 0, 0, PAINT); const cv = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) cv.push(g.soft(1.1, .02, .26, '#fff3c4', s * .42, .016, -1.1 + i * 1.1, { ry: s * .6, e: .3, round: 1, ...FLAT })); strips.push({ x, z, cv }); }
  for (const [d, l] of [[124, -1.6], [292, 1.6]]) { const a = A0 + d * PI / 180, [x, z] = polar(a, RING.r + l), g = RG.group(x, 0, z, facing(a)); g.wedge(3.4, 1, 4.4, WOOD, 0, .5, 0, { mat: 'planks' }); for (const s of [-1, 1]) g.cyl(.05, 4.5, '#c23b22', s * 1.68, .54, 0, { rx: H + .224, ...PAINT }); g.cyl(.05, 3.36, '#c23b22', 0, 1.02, -2.17, { rz: H, ...PAINT }); for (let i = 0; i < 2; i++) for (const s of [-1, 1]) g.box(.9, .016, .24, '#e9c64e', s * .34, .44 + i * .25, .3 - i * 1.1, { ry: -s * .6, rx: .224, ...FLAT }); ramps.push({ x, z, yaw: facing(a) }); }
  const addProp = (kind, a, r, y = 0) => { const [x, z] = polar(a, r), g = RG.group(x, y, z, rand() * 3); let h = .35; if (kind === 'cone') { g.soft(.46, .05, .46, '#d8541f', 0, -.305, 0, { mat: 'paint', round: .8 }); g.cone(.17, .66, '#e0561f', 0, .04, 0, { mat: 'paint' }); g.part('tyresolid', .10, .225, .225, CREAM, 0, .04, 0, { rz: H, mat: 'paint' }); h = .33; } else { const s = .62 + rand() * .2; h = s / 2; g.box(s, s, s, CARD, 0, 0, 0); g.box(.12, .012, s + .01, TAPE, 0, s / 2 + .004, 0, { ink: 0 }); g.box(.12, s * .3, .012, TAPE, 0, s * .34, s / 2 + .004, { ink: 0 }); } g.y = y + h; props.push({ g, h, x, z, y: y + h, ry: g.ry, vx: 0, vy: 0, vz: 0, w: 0, on: false }); };
  for (const [d, l] of [[20, 3.2], [23, 2.4], [26, 1.6], [75, -3.2], [78, -2.4], [81, -1.6], [170, 0], [173, .8], [173, -.8], [230, 3], [233, 2.2], [236, 1.4], [315, -3], [318, -2.2]]) addProp('cone', A0 + d * PI / 180, RING.r + l);
  for (const [d, l] of [[50, 2.4], [140, 2.2], [188, -2.6], [250, 2.6], [326, -2.4]]) { const a = A0 + d * PI / 180; for (let i = 0; i < 3; i++) addProp('box', a, RING.r + l + (i - 1) * .86); addProp('box', a, RING.r + l - .4, .72); addProp('box', a, RING.r + l + .4, .72); addProp('box', a, RING.r + l, 1.44); }
  { const g = RG.group(GX, 0, GZ, facing(A0)); for (let i = 0; i < 3; i++) { g.soft(.66, .66, .24, VOID, -1 + i, 4.1, .05, { ...PAINT, round: .4 }); g.part('torus', .58, .58, .22, PLASTIC, -1 + i, 4.1, .2, RUB); g.cyl(.02, .5, PLASTIC, -1 + i, 4.62, .05, RUB); bulbs.push(g.part('sphere', .46, .46, .12, '#6b665f', -1 + i, 4.1, .18, PAINT)); } }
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
    if (me.done && !R.over) { R.over = 1.6; const p = order().indexOf(me); R.place = p; hud(); G.ui.big(p ? nth[p] : 'you won', { ms: 1500 }); au(p ? 'win' : 'fanfare'); if (!p) au('firework'); for (const c of ['#9CCDE8', '#F6BD78', '#F7DD72', '#B7DFA4', '#CDB6EC']) puff(v.x + v.vx * .4, v.y + 2.5, v.z + v.vz * .4, c, { n: 10, s: .13, v: 5, up: 5, g: 6, life: 1.9, paper: true, vx: v.vx * .8, vz: v.vz * .8 }); }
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
