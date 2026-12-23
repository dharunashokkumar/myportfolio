/* harbour.js: the seafront. a paved square at the end of the road, a railing with the sea behind it, the jetty, and three
   buildings around the square: the lighthouse (termcall), the parcel depot (dropbin) and the post hut (contact). */
import tools, { WOOD2, IRON, RED, PI, GY, rr, pick, PT, WD, MT, FL, FB, M } from './village.js';
import { parcel, rope, lifebuoy, benchModel } from './gw-kit.js';
import { building, desk, sofa, display, framed, plant, rug, pave, hedge, palm, pendant, letters, block, mix, T } from './deco.js';

const ST = { mat: 'stucco' }, CO = { mat: 'concrete' }, SERIF = 'Merriweather, Georgia, serif';

export default function install(G) {
  const { S, openInfo, site, near } = tools(G), P = G.terrain.PLACES.harbour, cx = P.x, cz = P.z;
  seafront(); lighthouse(); depot(); posthut();

  /* ================================================================== outside == */
  function seafront() {
    const gy = (x, z) => G.terrain.height(cx + x, cz + z) - GY, boards = ['#b7a083', '#a99274', '#c2ab8c', '#9c866a'];
    site(cx, cz, 0, (g) => {
      // the square, the promenade, and the strip behind the lighthouse. all one level
      pave(g, -1, 15.2, -11.6, 12.3, { s: 2.4 }); pave(g, -12.2, -1.3, -3.7, 21, { s: 2.4 }); pave(g, -12.2, -10.3, -21, -4, { s: 2.4 });
      block(g, 7.1, .35, 16.7, 24.4, GY - 1, GY + .07); block(g, -6.75, 8.65, 11.4, 25.2, GY - 1, GY + .07); block(g, -11.25, -12.5, 2.4, 17.5, GY - 1, GY + .07);
      // the sea wall and its railing, open where the jetty starts
      for (const [a, b] of [[-21.2, 8.1], [11.9, 21.2]]) {
        const L = b - a, m = (a + b) / 2, n = Math.round(L / 2.4), X = -12.55; g.box(.5, 1.5, L, T.sill, X, -.6, m, CO); g.box(.6, .1, L + .1, T.trim, X, .17, m, CO); for (const [y, r] of [[1.14, .04], [.82, .02], [.5, .02]]) g.cyl(r, L - .1, T.trim, X, y, m, { rx: PI / 2, mat: 'paint' });
        for (let i = 0; i <= n; i++) { const z = a + .12 + (L - .24) * i / n; g.cyl(.045, 1, T.trim, X, .66, z, PT); g.sphere(.07, T.trim, X, 1.2, z, PT); } block(g, X, m, .3, L, GY - 1, GY + 1.15);
      }
      // palms in planters on both sides of the way in, and along the front
      for (const [x, s, p] of [[12.2, -1, 6.3], [12.2, 1, 6.7], [3.4, 1, 6]]) { hedge(g, x, s * 5.4, 3, 0, { h: .55, bloom: x > 6 ? '#e8a07c' : '#dba4cc' }); palm(g, x, s * 5.4, p, .05); }      // the fourth corner stays open: it is the view of the lighthouse door
      for (const [z, h] of [[-2.4, 6.4], [5.6, 6], [14.6, 6.7], [19.8, 6]]) palm(g, -10.6, z, h, .07); palm(g, -6.4, -17.6, 6.6); palm(g, -.6, -18.4, 5.8); palm(g, 1.6, 19.4, 6.4);
      // seats that face the water, with a light between them
      const seat = (x, z) => { benchModel(g, x, .07, z, -PI / 2, 2.2); block(g, x, z, .6, 2, GY, GY + .5); }; seat(-9.4, 1.6); seat(-9.4, 17.2); seat(-5.4, 15.6);
      const lamp = (x, z, dx) => { g.cyl(.2, .16, T.dark, x, .12, z, MT); g.cyl(.055, 4, T.dark, x, 2.05, z, { mat: 'metal', solid: { r: .14, ghost: true } }); g.cyl(.03, 1, T.dark, x + dx * .4, 4, z, { rz: PI / 2, mat: 'metal' }); g.sphere(.2, '#ffe2ab', x + dx * .85, 3.78, z, { mat: 'flat', glow: 1, e: .25 }); g.cyl(.15, .1, T.dark, x + dx * .85, 3.98, z, MT); S.lights.push({ x: cx + x + dx * .85, y: GY + 3.6, z: cz + z, r: 14, i: 1.7, c: '#ffcf8a' }); };
      lamp(-8.6, -.9, 1); lamp(-8.6, 12.6, 1); lamp(14.7, -4.3, -1); lamp(14.7, 4.3, -1);
      // the name, low and beside the road
      { const q = g.group(15.6, 0, 7.2, PI / 2 + .25); q.soft(3.7, 1, .5, T.trim, 0, .5, 0, { mat: 'stucco', round: .4, solid: { hw: 1.85, hd: .25, ghost: true } }); q.box(3.9, .16, .7, T.sill, 0, .1, 0, CO); q.box(3.2, .05, .03, T.teal, 0, .24, .255, PT); q.text('the harbour', { size: .48, px: 64, color: '#3f6480', y: .64, z: .262, glow: .5 }); }
      // boards on the sand until the jetty takes over
      for (let x = -12.6; x > -20.4; x -= .48) { const y = gy(x, 10), k = (gy(x + .3, 10) - gy(x - .3, 10)) / .6; g.box(.45, .1, 3.1, pick(boards), x, y + .03, 10, { mat: 'wood', rz: Math.atan(k) }); }
      for (const s of [-1, 1]) for (const x of [-13.3, -16.3]) { const y = gy(x, 10 + s * 1.75); g.cyl(.08, 1.2, T.trim, x, y + .5, 10 + s * 1.75, PT); rope(g, [x, y + 1, 10 + s * 1.75], [x - 3, gy(x - 3, 10 + s * 1.75) + 1, 10 + s * 1.75], .2, 6, .025); }
    });

    /* the jetty: deck at y 1, from the beach out to x -124 */
    site(cx, cz, 0, (g) => {
      g.y = 0; g.box(13.4, .3, 2.6, '#6f5c46', -26.3, .74, 10, WD); g.box(24, .02, 2.9, WOOD2, -21, .9, 10, { mat: 'wood', solid: { y0: .4, y1: 1.02 } }).set({ w: 13, x: -26.4 });
      for (let x = -124; x < -110.9; x += .48) g.box(.45, .09, 3.1 + rr(-.03, .04), pick(boards), x + .24 - cx, 1.02, 10, WD);
      for (let x = -123.6; x < -110; x += 3.3) for (const s of [-1, 1]) { const top = 2.05; g.part('cyltap', .36, top + 4, .36, '#7d664c', x - cx, (top - 4) / 2, 10 + s * 1.5, { mat: 'bark', solid: { r: .17, y0: 1, y1: 2.05 } }); g.cyl(.2, .08, T.trim, x - cx, top + .02, 10 + s * 1.5, PT); if (s < 0) g.box(.16, .16, 3.3, '#6f5c46', x - cx, .5, 10, WD); if (x + 3.3 < -110 && !(s > 0 && x < -119.5)) rope(g, [x - cx, 1.85, 10 + s * 1.5], [x + 3.3 - cx, 1.85, 10 + s * 1.5], .3, 7, .03); }
      // one lamp, one lifebuoy, a ladder, two bollards for the boats, and a few parcels waiting at the side
      g.part('cylpost', .4, 2.7, .4, IRON, -123.4 - cx, 2.35, 8.75, PT); g.part('vbrac', .7, .5, .06, IRON, -123.05 - cx, 3.4, 8.75, PT); g.part('vlamp', .34, .42, .34, '#ffd28a', -122.85 - cx, 3.2, 8.75, { glow: 1, e: .1, mat: 'paint' }); g.part('vcap', .46, .34, .46, IRON, -122.85 - cx, 3.56, 8.75, PT); S.lights.push({ x: -122.9, y: 3.2, z: 9, r: 12, i: 1.5, c: '#ffcf8a' });
      for (const x of [-121.6, -117.2]) { g.part('cylbol', .42, .5, .42, IRON, x - cx, 1.3, 11.15, { mat: 'paint', solid: { r: .18 } }); }
      parcel(g, -115.2 - cx, 1.06, 8.95, .7, .5, .55, .1, true); parcel(g, -114.4 - cx, 1.06, 8.9, .5, .4, .5, -.2, true); parcel(g, -115.1 - cx, 1.56, 8.95, .45, .34, .4, .4);
      for (const s of [-1, 1]) g.box(.07, 2.6, .07, '#7d664c', -124.06 - cx, .3, 10 + s * .32, WD); for (let i = 0; i < 6; i++) g.cyl(.03, .7, '#7d664c', -124.06 - cx, 1.2 - i * .36, 10, { rx: PI / 2, mat: 'wood' }); lifebuoy(g, -118.65 - cx, 1.75, 8.62, 0, .42); g.box(.09, 1.5, .09, T.trim, -118.65 - cx, 1.7, 8.56, PT); for (const x of [-121, -117.4, -113.6]) g.part('vtorus', .72, .72, .24, '#38352f', x - cx, .75, 11.62, { mat: 'rubber' });
    });
    /* a rowing boat, tied up and never quite still */
    const boat = new G.Group(-119.3, 0, 7, PI / 2 - .05); boat.cull = 4; S.add(boat); boat.part('vboat', 1.55, 1.15, 4, '#e9e0cc', 0, .22, 0, PT); boat.part('vgunw', 1.58, 1.17, 4.04, '#8a5d38', 0, .22, 0, WD); boat.box(1.26, .03, 2.9, '#a9825a', 0, .12, -.2, { mat: 'planks' }); for (const z of [-1.35, -.1, 1]) boat.box(z > .5 ? 1.12 : 1.36, .05, .28, '#b98a5b', 0, .3, z, WD); for (const s of [-1, 1]) { boat.cyl(.028, 2.7, '#c9a878', s * .3, .4, -.1, { rx: PI / 2 + .03, mat: 'wood' }); boat.box(.15, .02, .55, '#c9a878', s * .3, .45, 1.45, { rx: .03, mat: 'wood' }); } boat.part('vcoil', .42, .16, .42, '#c9b083', 0, .2, 1.1, FB); boat.box(.012, .07, 2.4, '#54809a', .705, .22, -.5, PT); boat.box(.012, .07, 2.4, '#54809a', -.705, .22, -.5, PT);
    G.on('update', () => { if (!near(boat, 80)) return; const w = G.time; boat.y = .02 + Math.sin(w * 1.1) * .05; boat.rz = Math.sin(w * .9) * .05; boat.rx = Math.sin(w * .7 + 1) * .025; });
  }

  /* ================================================================== termcall: the lighthouse, and who is on the line == */
  /* the figure from the home page. how: 'ascii', 'blocks' or 'braille'. f: 0 looks, 1 blinks, 2 talks */
  function face(how, f, C = 30, L = 17) {
    return (c, w, h) => {
      const RAMP = ' .:-=+*#%@', cw = w / C, ch = h / L; c.fillStyle = '#26302d'; c.fillRect(0, 0, w, h); c.font = '700 ' + (ch * 1.16) + 'px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let j = 0; j < L; j++) for (let i = 0; i < C; i++) {
        const u = (i + .5) / C * 2 - 1, v = (j + .5) / L * 2 - 1; let b = .1 + .1 * Math.sin(i * 1.7 + j * 2.3), col = '#7f948b';
        if (Math.abs(u) < .56 && v > -.8 && v < .5) { b = .66 - u * .28; col = '#e6bd8c'; if (Math.abs(u) < .1 && v < -.45) b = .95; if (v < -.66) b = .9; if (Math.abs(v + .12) < (f === 1 ? .055 : .17) && Math.abs(Math.abs(u) - .25) < .075) b = 0; if (f === 2 && Math.abs(u) < .13 && Math.abs(v - .26) < .09) b = 0; if (f !== 2 && Math.abs(u) < .15 && Math.abs(v - .27) < .05) b = C > 30 ? 0 : .2; }
        else if (v >= .5 && Math.abs(u) < .8) { b = .85 - Math.abs(u) * .3; col = '#f1eee4'; }
        b = Math.max(0, Math.min(1, b)); c.fillStyle = col; const x = i * cw, y = j * ch;
        if (how === 'blocks') { c.globalAlpha = b; c.fillRect(x, y, cw + .5, ch + .5); c.globalAlpha = 1; }
        else if (how === 'braille') { for (let k = 0; k < 8; k++) if (((k * 5 + 3) % 8 + .5) / 8 < b) { c.beginPath(); c.arc(x + cw * (k % 2 ? .72 : .28), y + ch * (.14 + (k >> 1) * .24), Math.min(cw, ch) * .105, 0, 7); c.fill(); } }
        else { if (C > 30) { c.globalAlpha = b * .42; c.fillRect(x, y, cw + .5, ch + .5); c.globalAlpha = 1; } const s = RAMP[Math.round(b * 9)]; if (s !== ' ') c.fillText(s, x + cw / 2, y + ch / 2); }
      }
    };
  }
  function lighthouse() {
    const ACC = T.terracotta, WH = '#f7efdf', RD = '#b9503f', B = building(G, { id: 'termcall', name: 'termcall', x: cx - 5.5, z: cz - 8.5, yaw: PI / 2, w: 9, d: 9, wall: T.bone, accent: ACC, floors: 0, left: [{ x: 2, w: 2.6, y0: .9, y1: 3.2 }], canopy: 1.5 });

    // ---- the tower. it stands on the back half of the roof ------------------------------------------------------
    const g = B.g, TZ = -1.1; let y = 5; g.cyl(2.95, .55, T.trim, 0, y + .2, TZ, ST); g.cyl(2.7, .3, ACC, 0, y + .6, TZ, ST); y += .7;
    for (let i = 0; i < 5; i++) { const r = 2.42 - i * .17; g.part('cyltap', r * 2, 1.97, r * 2, i % 2 ? WH : RD, 0, y + .97, TZ, { mat: 'stucco', solid: true }); y += 1.94; }
    g.cyl(1.95, .2, T.trim, 0, y, TZ, ST); g.cyl(2.35, .2, T.trim, 0, y + .2, TZ, ST); g.cyl(2.8, .24, T.trim, 0, y + .42, TZ, ST); const deck = y + .54; g.part('vring', 5.4, 1.05, 5.4, T.trim, 0, deck + .52, TZ, PT);
    for (const [a, i] of [[0, 1], [0, 3], [PI * .67, 2], [PI * 1.33, 2], [PI, 3]]) { const r = 2.42 - i * .17 - .09, q = g.group(Math.sin(a) * r, 5.7 + i * 1.94 + 1, TZ + Math.cos(a) * r, a); q.box(.62, 1.1, .1, T.frame, 0, 0, 0, MT); q.box(.46, .94, .06, '#e8c98c', 0, 0, .04, { mat: 'glass', glow: .9 }); q.box(.8, .09, .24, T.trim, 0, -.6, .05, CO); }
    // the lantern room: glass and bars, then a dome
    g.cyl(2.15, .5, WH, 0, deck + .25, TZ, ST); g.part('vlant', 4.4, 3.9, 4.4, WH, 0, deck + 2.3, TZ, PT); g.cyl(2.45, .2, T.trim, 0, deck + 4.25, TZ, ST); g.part('vdome', 4.7, 1.8, 4.7, RD, 0, deck + 5.2, TZ, PT); g.part('vbulge', .7, .6, .7, T.trim, 0, deck + 6.2, TZ, PT); g.cyl(.03, 1.5, T.dark, 0, deck + 7.1, TZ, MT); g.sphere(.12, '#ff8a6a', 0, deck + 7.9, TZ, { glow: 1, e: .3, mat: 'paint' });

    // ---- the lamp is a terminal. it turns, and at night it throws two beams -------------------------------------------------
    const p0 = B.world(0, TZ), head = S.add(new G.Group(p0.x, GY + deck + 2.35, p0.z, B.yaw)); head.cull = 9; const beams = [];
    head.soft(3.1, 2.4, .95, '#ddd0b0', 0, 0, 0, { round: .3, mat: 'paint' }); head.cyl(.3, .8, IRON, 0, -1.5, 0, MT); head.cyl(.7, .12, IRON, 0, -1.8, 0, MT);
    const cone = (c, w, h) => { for (let i = 0; i < w; i += 2) for (let j = 0; j < h; j++) { const u = i / w, v = Math.abs((j + .5) / h - .5) / (.13 + .33 * u), a = .55 * (1 - u) ** 1.4 * Math.max(0, 1 - v * v) ** 2; if (a > .004) { c.fillStyle = 'rgba(150,136,104,' + a.toFixed(3) + ')'; c.fillRect(i, j, 2, 1); } } };
    const FR = [0, 1, 2].map(() => []);
    for (const s of [0, 1]) {
      const q = head.group(0, 0, 0, s * PI), e = q.group(0, .06, .46); e.part('vbez', 2.9, 2.1, .18, '#c9bb98', 0, 0, .04, PT); e.box(2.56, 1.8, .06, '#26302d', 0, 0, .01, { mat: 'gloss' }); [0, 1, 2].forEach((f) => FR[f].push(e.paint(270, 196, face('ascii', f), { key: 'termcall-face-' + f, w: 2.5, h: 1.8, z: .06, e: .75, glow: .4 })));
      const b = q.group(0, 0, 13.8, -PI / 2); for (const rx of [0, PI / 2, PI, -PI / 2]) beams.push(b.paint(256, 96, cone, { key: 'hb-beam', w: 26, h: 7, rx, ry: 0, e: 1 })); beams.slice(-4).forEach((p, i) => { if (i > 1) p.set({ rx: p.rx - PI, ry: PI, rz: 0 }); });
    }
    const beamL = { x: p0.x + 8, y: 9, z: p0.z, r: 20, i: 1.5, c: '#ffe3b0' }; S.lights.push(beamL);
    let shown = -1; G.on('update', () => {
      if (!near(P, 110)) return; const t = G.time, a = head.ry = B.yaw + (G.reduced ? 0 : Math.sin(t * .16) * .95), on = G.env.night > .35; beamL.x = p0.x + Math.sin(a) * 9; beamL.z = p0.z + Math.cos(a) * 9; for (const b of beams) b.visible = on;
      const f = t % 4.3 < .14 ? 1 : 0; if (f !== shown) { FR.forEach((l, k) => l.forEach((q) => { q.visible = k === f; })); shown = f; }
    });

    // ---- inside: one very large terminal, and a telephone box to talk to it from ---------------------------------------------------
    const n = B.in, KZ = -3; n.soft(4, .5, 2.1, ACC, 0, .25, KZ + .1, { mat: 'stucco', round: .25 }); n.box(4.1, .06, 2.2, T.trim, 0, .5, KZ + .1, ST); block(n, 0, KZ + .1, 4, 2.1, GY - 1, GY + 3.5);
    n.soft(3.8, 2.75, 1.2, '#ddd0b0', 0, 2.05, KZ - .35, { mat: 'paint', round: .22 }); n.soft(2.6, .3, .9, '#c9bb98', 0, .62, KZ - .35, { mat: 'paint', round: .4 }); n.part('vbez', 3.5, 2.35, .2, '#c9bb98', 0, 2.15, KZ + .27, PT); n.box(3.1, 2.05, .06, '#26302d', 0, 2.15, KZ + .24, { mat: 'gloss' }); n.sphere(.05, '#8dfc7a', 1.6, .86, KZ + .25, { e: .6, mat: 'paint' }); n.text('termcall', { size: .13, px: 40, color: '#6b6047', x: -1.35, y: .87, z: KZ + .262 });
    { const k = n.group(0, .56, KZ + .82, 0); k.rx = .12; k.soft(2.5, .14, .72, '#c9bb98', 0, .05, 0, { mat: 'paint', round: .5 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 13 - (r === 3 ? 8 : 0); i++) k.soft(r === 3 && i === 2 ? .9 : .145, .07, .13, r === 0 && i === 12 ? ACC : '#efe6d2', (r === 3 ? [-.95, -.75, 0, .75, .95][i] : -1.08 + i * .18), .14, -.24 + r * .16, { mat: 'paint', round: .5 }); }
    const m = B.moving(6), HOW = ['blocks', 'ascii', 'braille']; let how = 1, talk = 0, now = -1; const big = [0, 1, 2].map((f) => { const p = m.paint(450, 306, (c, w, h) => face(HOW[how], f, 46, 25)(c, w, h), { w: 3.02, h: 2.02, y: 2.15, z: KZ + .285, e: .75 }); p.visible = !f; return p; });
    // the box
    { const b = n.group(-3.2, 0, -.9, PI / 2), C = '#a5483a'; b.box(1.4, .14, 1.4, T.sill, 0, .07, 0, CO); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(.13, 2.5, .13, C, i * .58, 1.35, k * .58, { mat: 'gloss' }); for (const [x, z, a] of [[0, -.58, PI], [.58, 0, PI / 2], [-.58, 0, -PI / 2]]) b.part('vwin', 1.04, 2.3, .07, C, x, 1.35, z, { ry: a, mat: 'gloss' }); b.box(1.36, .3, 1.36, C, 0, 2.68, 0, { mat: 'gloss' }); b.part('vdome', 1.3, .34, 1.3, C, 0, 2.98, 0, { mat: 'gloss' }); b.box(.98, .18, .03, WH, 0, 2.68, .69, { mat: 'flat', e: .25 }); b.text('telephone', { size: .14, px: 40, y: 2.685, z: .71 });
      b.box(.7, 1, .04, '#efe6d2', 0, 1.5, -.5, PT); b.soft(.42, .62, .18, '#2b2928', 0, 1.52, -.4, { round: .3, mat: 'gloss' }); b.cyl(.12, .03, '#c9c3b4', .04, 1.5, -.3, { rx: PI / 2, mat: 'metal' }); block(b, 0, -.05, 1.4, 1.3, GY - 1, GY + 3.2); }
    const hand = m.group(-3.62, 1.55, -.76, PI / 2); hand.soft(.075, .36, .08, '#2b2928', 0, 0, 0, { round: 1, mat: 'gloss' }); for (const s of [-1, 1]) hand.soft(.11, .1, .14, '#2b2928', 0, s * .15, .04, { round: .8, mat: 'gloss' });
    // a dial on a stand: the three render modes
    { const q = n.group(3.05, 0, -1.5, -.5); q.cyl(.32, .06, T.dark, 0, .03, 0, MT); q.cyl(.07, .95, T.brass, 0, .5, 0, { mat: 'metal', solid: { r: .3, ghost: true } }); q.rx = 0; const f = q.group(0, 1.06, 0); f.rx = -PI / 2 + .75; f.box(1, .66, .07, T.frame, 0, 0, 0, { mat: 'wood' }); f.text('blocks\nascii\nbraille', { size: .13, px: 44, color: '#fff3dc', align: 'left', x: .2, z: .04, e: .1 }); }
    const knob = m.group(3.05, 1.06, -1.5, -.5), kn = knob.group(0, 0, 0); kn.rx = -PI / 2 + .75; const dial = kn.group(-.26, 0, .07); dial.cyl(.14, .08, T.brass, 0, 0, 0, { rx: PI / 2, mat: 'metal' }); dial.box(.035, .13, .1, '#fff3dc', 0, .06, .01, PT); const turn = [-.6, -PI / 2, -2.5]; dial.rz = turn[how];
    // the other side of the room: somewhere to sit, and the numbers
    rug(n, 2.9, 1.7, 2.2, 3, ACC); sofa(n, 3.6, 1.7, -PI / 2, 2.4, T.teal); plant(n, 3.7, -3.3, 1.1);
    framed(n, 4.19, 2.25, 1.7, -PI / 2, 2.3, 1.45, 460, 290, (c, w, h) => { c.fillStyle = '#f7f0e0'; c.fillRect(0, 0, w, h); c.textBaseline = 'alphabetic'; [['chat room', 'up to 10 people'], ['video call', 'up to 4'], ['a frame', 'about 1.5 kb']].forEach(([a, b], i) => { const v = 78 + i * 84; c.textAlign = 'left'; c.fillStyle = '#8a7a66'; c.font = '400 24px ' + SERIF; c.fillText(a, 36, v); c.textAlign = 'right'; c.fillStyle = '#4a3f36'; c.font = '900 28px ' + SERIF; c.fillText(b, w - 36, v); if (i < 2) { c.fillStyle = '#d9cfbd'; c.fillRect(36, v + 28, w - 72, 2); } }); }, { key: 'hb-term-facts' });
    B.lamp(0, 3.4, .9, 10, 2.6); B.lamp(-2.2, 3.2, -1.2, 6, 1.3); B.downlights([[-2, 2], [2, 2], [-2, 0], [2, 0]]);

    B.spot({ x: 0, z: -.7, look: [0, KZ + .4], dot: 3.65, r: 1.7, label: 'read about termcall', use: () => openInfo('termcall') });
    B.spot({ x: -2, z: -.9, look: [-3.2, -.9], dot: 2.2, r: 1.5, kind: 'use', label: 'pick up the phone', use: () => { talk = 1; hand.visible = false; G.audio.play('beep', { v: .3 }); G.ui.dialog({ name: 'the terminal', lines: ['hello. a terminal is a grid of characters and a webcam frame is a grid of pixels, so the video is characters.', 'video goes straight between terminals. chat goes through a durable object.', 'a video call stops at four people. a fifth would make it worse for the four already there.'], choices: [{ label: 'more about termcall', fn: () => openInfo('termcall') }, { label: 'hang up' }], onEnd: () => { talk = 0; hand.visible = true; } }); } });
    B.spot({ x: 2.6, z: -.7, look: [3.05, -1.5], dot: 1.75, r: 1.3, kind: 'use', label: 'change the render mode', use: () => { how = (how + 1) % 3; big.forEach((p) => p.repaint()); dial.rz = turn[how]; G.audio.play('click', { v: .6 }); G.ui.toast('render mode: ' + HOW[how]); } });
    let clock = 0; G.on('ui', (dt) => { if (G.inside !== B) return; clock += dt || 0; const f = clock % 3.7 < .15 ? 1 : talk && Math.floor(clock * 7) % 2 ? 2 : 0; if (f !== now) { big.forEach((p, i) => { p.visible = i === f; }); now = f; } });
    B.landmark({ blurb: 'a lighthouse with a face made of characters.', href: '/projects/termcall', panel: () => openInfo('termcall') }); B.done();
  }

  /* ================================================================== dropbin: a vault with four dials == */
  function depot() {
    const ACC = T.teal, SL = '#aeb8ba', B = building(G, { id: 'dropbin', name: 'dropbin', x: cx + 7.5, z: cz - 16.5, yaw: 0, w: 12, d: 10, wall: T.butter, accent: ACC, floors: 1, fin: 'right', right: 'windows' }), n = B.in, WZ = B.room.z0;

    // the wall the vault is in: a steel plate, a deep ring, and the dark behind the door
    const VY = 2.02, VR = 1.62; n.soft(4.7, 4.02, .16, mix(ACC, '#26302d', .35), 0, 2.02, WZ + .08, { mat: 'metal', round: .15 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) n.sphere(.06, SL, s * 2.14, .32 + i * .86, WZ + .17, MT);
    for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2; n.box(.38, .26, .66, SL, Math.sin(a) * (VR + .13), VY + Math.cos(a) * (VR + .13), WZ + .42, { rz: -a, mat: 'metal' }); } n.cyl(VR + .02, .04, '#1d2224', 0, VY, WZ + .19, { rx: PI / 2, mat: 'flat' });
    for (const y of [-.42, .5]) n.box(Math.sqrt(VR * VR - y * y) * 2 - .05, .05, .42, '#59646a', 0, VY + y, WZ + .4, MT); block(n, 0, WZ + .55, 4.2, 1.2, GY - 1, GY + 4); n.box(4.4, .06, 1.5, mix(ACC, T.trim, .3), 0, .02, WZ + .85, CO);
    const m = B.moving(8), door = m.group(-VR + .02, VY, WZ + .8); { const d = door.group(VR - .02, 0, 0); d.cyl(VR - .06, .24, SL, 0, 0, 0, { rx: PI / 2, mat: 'metal' }); d.cyl(VR - .3, .34, '#c9d1d2', 0, 0, .02, { rx: PI / 2, mat: 'metal' }); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * PI * 2; d.cyl(.065, .06, T.brass, Math.sin(a) * (VR - .18), Math.cos(a) * (VR - .18), .14, { rx: PI / 2, mat: 'metal' }); } d.soft(2.42, .84, .1, '#2b3234', 0, .3, .2, { round: .3, mat: 'metal' });
      // the wheel that opens it
      door.wheel = d.group(0, -.72, .3); door.wheel.part('vtorus', .84, .84, .12, T.brass, 0, 0, .06, MT); for (let i = 0; i < 3; i++) door.wheel.cyl(.03, .74, T.brass, 0, 0, .06, { rz: i * PI / 3, mat: 'metal' }); door.wheel.cyl(.1, .22, T.brass, 0, 0, 0, { rx: PI / 2, mat: 'metal' }); door.d = d; }
    const PINS = [[4, 8, 2, 1], [7, 0, 3, 9], [5, 1, 6, 0], [9, 3, 7, 2]];
    const dials = [0, 1, 2, 3].map((i) => { const d = door.d.group(-.87 + i * .58, .3, .2); d.cyl(.37, .46, '#f7efdf', 0, 0, 0, { rz: PI / 2, mat: 'paint' }); for (const s of [-1, 1]) d.cyl(.395, .05, T.brass, s * .245, 0, 0, { rz: PI / 2, mat: 'metal' }); PINS.forEach((p, k) => { const a = -k * PI / 2; d.text(String(p[i]), { size: .46, px: 64, rx: a, y: -Math.sin(a) * .378, z: Math.cos(a) * .378, pad: .02 }); }); return d; });

    // two counters with a belt on top. in on the left, out on the right
    const CX = 4.15, L = 2.9; for (const s of [-1, 1]) {
      const q = n.group(s * CX, 0, WZ + L / 2); q.soft(1.5, .8, L, T.trim, 0, .42, 0, { mat: 'stucco', round: .25 }); q.box(1.54, .1, L + .03, ACC, 0, .84, 0, PT); q.box(1.1, .05, L - .1, '#3d4142', 0, .9, 0, { mat: 'rubber' }); for (const e of [-1, 1]) q.box(.12, .12, L, SL, e * .66, .93, 0, MT); q.cyl(.07, 1.14, '#3d4142', 0, .87, L / 2, { rz: PI / 2, mat: 'rubber' }); block(q, 0, 0, 1.5, L, GY - 1, GY + 1.15);
      const h = n.group(s * CX, 1.55, WZ); h.box(1.56, 1.36, .16, T.frame, 0, 0, .08, MT); h.box(1.3, 1.12, .02, '#1d2224', 0, -.04, .165, FL); for (let i = 0; i < 7; i++) h.box(.17, .5, .02, '#5d6466', -.54 + i * .18, .27, .19, { mat: 'rubber' }); letters(n, s < 0 ? 'upload' : 'download', s * CX, 2.72, WZ, 0, .44, '#2f5f5e');
    }
    const box = (s) => { const p = m.group(0, 0, 0); p.box(s * 1.2, s, s, T.oak, 0, 0, 0, M('card')); p.box(.1, s + .012, s + .012, '#ead7ae', 0, 0, 0, PT); p.box(.2, .16, .02, '#f4eee0', s * .32, .05, s / 2 + .005, PT); p.s = s; return p; }, inn = [box(.6), box(.48)], out = [box(.5), box(.62)], mine = box(.62); mine.visible = false;

    // one worker, one bucket
    desk(n, 4.15, 1.9, -PI / 2, 3); { const b = n.group(4.15, 1.12, .85); b.part('cyltap', .4, .34, .4, SL, 0, .17, 0, { mat: 'metal', rx: PI }); b.part('vtorus', .42, .42, .05, SL, 0, .33, 0, { rx: PI / 2, mat: 'metal' }); }
    B.person({ x: 5.05, z: 1.9, ry: -PI / 2, name: 'the worker', from: [3, 1.9], lines: [['one worker, one bucket, no database. i\'m the worker. that\'s the bucket.', 'folders are zipped on your machine first, because i get ten milliseconds a request.'], ['nothing lists what is stored, anywhere. don\'t ask me what\'s in there.', 'the only number i can tell you is how much room is left.']] });
    letters(n, 'nothing here lists\nwhat is stored', B.room.x0 + .01, 2.5, .6, PI / 2, .36, '#4a3f36'); sofa(n, -5.1, .6, PI / 2, 2.6, ACC); plant(n, -5.1, 2.6, 1.15); plant(n, 5.2, -1, 1); rug(n, -4, .6, 2, 3.2, T.gold);
    B.lamp(-2.6, 3.3, -.6, 10, 2.5); B.lamp(2.8, 3.3, -.6, 10, 2.5); B.lamp(0, 3.2, 2.6, 8, 1.5); B.downlights([[-3.4, 0], [0, 0], [3.4, 0], [-3.4, 2.8], [0, 2.8], [3.4, 2.8]]);

    // ---- what happens. a file goes in, the dials turn to a pin, the pin opens the door -----------------------------------------------------
    let pin = 0, turns = 0, a0 = 0, a1 = 0, st = 0, drop = 0, open = 0, want = 0, back = 0; const pinText = () => PINS[pin].join('');
    B.spot({ x: 0, z: -1.5, look: [0, WZ + 1], dot: 3.95, r: 1.9, label: 'read about dropbin', use: () => openInfo('dropbin') });
    B.spot({ x: -CX + .3, z: -.7, look: [-CX, WZ + 2], dot: 1.75, r: 1.6, kind: 'use', label: 'drop a file', use: () => { if (drop || back) return; drop = .001; want = 0; turns++; pin = turns % 4; a0 = a1; a1 = (turns * 5) * PI / 2; st = .001; mine.visible = true; G.audio.play('slide', { v: .5 }); } });
    B.spot({ x: CX - .4, z: -.7, look: [CX, WZ + 2], dot: 1.75, r: 1.5, kind: 'use', label: 'take it back out', use: () => { if (drop || back) return; if (!turns) { G.ui.toast('drop a file first. the pin comes from there'); return; } back = .001; want = 1; mine.visible = false; G.audio.play('clang', { v: .35 }); } });
    const ease = (f) => f * f * (3 - 2 * f), belt = (p, s, t) => { const run = 2.5, q = t % 1; p.x = s * CX; p.y = .93 + p.s / 2; p.z = WZ + (s < 0 ? run * (1 - q) + .1 : run * q + .1); const k = Math.min(1, (s < 0 ? q : 1 - q) * 9); p.scale = Math.max(.01, k); };
    G.on('update', (dt) => {
      if (G.inside !== B && !near(B, 24)) return; const t = G.time * .16; inn.forEach((p, i) => belt(p, -1, t + i * .5)); out.forEach((p, i) => { belt(p, 1, t + i * .5); });
      // the dials: each wheel stops a little after the one before
      if (st) { st += dt; dials.forEach((d, i) => { d.rx = a0 + (a1 - a0) * ease(Math.min(1, st / (1.3 + i * .35))); }); door.wheel.rz = -ease(Math.min(1, st / 2.4)) * PI * 1.5; if (st > 2.5) { st = 0; G.audio.play('perfect', { v: .4 }); G.ui.toast('your pin is ' + pinText() + '. anyone with the pin and the password can take it back out', { ms: 5200 }); } }
      if (drop) { drop += dt; inn.forEach((p) => { p.visible = false; }); mine.x = -CX; mine.y = .93 + mine.s / 2 + Math.max(0, .5 - drop) * 1.6; mine.z = WZ + 2.4 - Math.max(0, drop - .5) * 1.5; if (mine.z < WZ + .1) { mine.visible = false; if (!st) { drop = 0; inn.forEach((p) => { p.visible = true; }); } } }
      if (back) { back += dt; if (back > 1.1 && back < 3.2) { mine.visible = true; mine.x = 0; mine.y = VY - .395 + mine.s / 2; mine.z = WZ + .46; } if (back > 3.2 && want) { want = 0; mine.visible = false; G.audio.play('packet', { v: .5 }); G.ui.toast('pin ' + pinText() + ' is good. here\'s your file. in a browser or a terminal, it\'s the same file', { ms: 5200 }); } if (back > 4.4) back = 0; }
      open += (want - open) * (1 - Math.exp(-(want ? 3.2 : 4) * dt)); if (!want && open < .002) open = 0; door.ry = -open * 1.75;
    });
    B.landmark({ blurb: 'a parcel depot with a vault and four dials.', href: '/projects/dropbin', panel: () => openInfo('dropbin') }); B.done();
  }

  /* ================================================================== contact: a letterbox big enough to find == */
  function posthut() {
    const ACC = T.coral, Y = '#e2a52c', Y2 = '#c4862a', B = building(G, { id: 'contact', name: 'the post hut', x: cx + 7.5, z: cz + 16.5, yaw: PI, w: 9, d: 8.5, wall: T.sky, accent: '#d9836a', floors: 0, fin: 'left', short: 'post', left: 'windows' }), n = B.in, WZ = B.room.z0;

    // a wall of pigeonholes, most of them with something in
    { const w = 7.8, h = 2.6, y0 = .9, C = 13, R = 5; n.box(w, h, .05, '#6b4a30', 0, y0 + h / 2, WZ + .04, WD); n.box(w, y0, .5, T.wood, 0, y0 / 2, WZ + .25, { mat: 'wood', solid: { ghost: true } }); for (let i = 0; i < 6; i++) { n.box(w / 6 - .08, y0 - .2, .03, mix(T.wood, '#ffffff', .1), -w / 2 + (i + .5) * w / 6, y0 / 2 + .02, WZ + .51, WD); n.sphere(.035, T.brass, -w / 2 + (i + .5) * w / 6, y0 - .22, WZ + .54, MT); }
      for (let i = 0; i <= C; i++) n.box(i % C ? .04 : .08, h, .38, T.oak, -w / 2 + w * i / C, y0 + h / 2, WZ + .22, WD); for (let j = 0; j <= R; j++) n.box(w + .08, j % R ? .04 : .08, .4, T.oak, 0, y0 + h * j / R, WZ + .22, WD);
      for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) { const k = (i * 7 + j * 11 + i * j * 3) % 10; if (k > 6) continue; const x = -w / 2 + w * (i + .5) / C, y = y0 + h * j / R + .03; for (let q = 0; q < 1 + k % 3; q++) n.box(.42, .035, .28, ['#fbf6ea', '#dfe9ec', '#f0dfc0', '#f3cdbf'][(k + q) % 4], x + (q - 1) * .015, y + .02 + q * .04, WZ + .26 + q * .012, { mat: 'flat', ry: (q - 1) * .06 }); } }

    // the letterbox
    const LZ = -1.75; n.cyl(1.55, .16, T.trim, 0, .08, LZ, { mat: 'terrazzo', solid: { ghost: true } }); n.cyl(1.38, .1, ACC, 0, .2, LZ, ST); n.part('cylpost', 1.6, .7, 1.6, IRON, 0, .56, LZ, PT); block(n, 0, LZ, 1.8, 1.4, GY - 1, GY + 3.4);
    n.part('vmail', 1.9, 2.35, 1.5, Y, 0, 2.02, LZ, { mat: 'gloss' }); for (const s of [-1, 1]) n.part('vmail', .09, 2.45, 1.6, Y2, s * .9, 2.02, LZ, { mat: 'gloss' }); n.box(2, .1, 1.62, Y2, 0, .9, LZ, { mat: 'gloss' }); n.soft(1.32, .2, .07, '#241f1a', 0, 2.3, LZ + .75, { round: .8, mat: 'flat' }); n.part('vgut', 1.5, .13, .26, Y2, 0, 2.48, LZ + .82, { rx: PI, mat: 'gloss' }); n.box(1.56, .4, .03, '#fbf3df', 0, 1.62, LZ + .765, PT); n.text('me@dharun.dev', { size: .17, px: 52, y: 1.62, z: LZ + .785 });
    const m = B.moving(6), letter = m.group(0, 2.3, LZ + 1.05); letter.box(.98, .025, .66, '#fbf6ea', 0, 0, 0, PT); letter.cyl(.1, .012, '#b8402f', .3, .018, .16, { mat: 'gloss' }); const flag = m.group(.98, 1.7, LZ); flag.cyl(.03, 1.1, IRON, .04, .5, 0, PT); flag.box(.05, .36, .54, RED, .04, .86, .26, { mat: 'gloss' });

    // a counter with somebody behind it, and a place to write
    desk(n, 2.75, .75, -PI / 2, 2.6); n.box(.42, .03, .3, '#fbf6ea', 2.75, 1.135, .5, { mat: 'flat', ry: .2 }); n.cyl(.09, .03, T.brass, 2.7, 1.135, .05, MT); n.sphere(.08, T.brass, 2.7, 1.16, .05, MT);
    B.person({ x: 3.6, z: .75, ry: -PI / 2, name: 'the clerk', shirt: '#3f6480', hair: '#5a3d2b', skin: '#c58a62', from: [1.65, .75], r: 1.4, lines: [['email is the best way. the reply usually comes within 24 to 48 hours.', 'backend work, infrastructure, open source, a freelance project. or just hello. hello is fine.']], choices: () => [{ label: 'post a letter', fn: () => openInfo('contact') }, { label: 'not today' }] });
    framed(n, B.room.x0 + .01, 2.2, .7, PI / 2, 2.3, 1.45, 460, 290, (c, w, h) => { c.fillStyle = '#f7f0e0'; c.fillRect(0, 0, w, h); c.textAlign = 'left'; [['email', 'me@dharun.dev'], ['also', 'dharun.dak@gmail.com'], ['where', 'india, utc+5:30']].forEach(([a, b], i) => { const v = 78 + i * 84; c.fillStyle = '#8a7a66'; c.font = '400 24px ' + SERIF; c.fillText(a, 36, v); c.fillStyle = '#4a3f36'; c.font = '900 26px ' + SERIF; c.fillText(b, 126, v); if (i < 2) { c.fillStyle = '#d9cfbd'; c.fillRect(36, v + 28, w - 72, 2); } }); }, { key: 'hb-post-facts' });
    sofa(n, -3.65, .7, PI / 2, 2.2, T.navy); plant(n, -3.75, 2.3, 1.1); plant(n, 3.75, -1.6, 1);
    B.lamp(0, 3.4, .3, 10, 2.7); B.lamp(2.6, 3.2, 1.4, 7, 1.2); B.downlights([[-2, 1.8], [2, 1.8], [-2, -.4], [2, -.4]]);

    let post = 0; const write = () => { if (post) return; post = .001; G.audio.play('slide', { v: .4 }); };
    B.spot({ x: 0, z: .1, look: [0, LZ], dot: 3.55, r: 1.8, kind: 'use', label: 'post a letter', use: write });
    G.on('update', (dt) => {
      if (G.inside !== B && !near(B, 22)) { if (post) post = 0; return; } const t = G.time;
      if (post) { post += dt; const k = Math.min(1, post / .55); letter.z = LZ + .98 - k * k * .75; flag.rx = -1.5 * (1 - k); if (post > .7) { post = 0; openInfo('contact'); } }
      else { letter.z = LZ + .98 + Math.sin(t * 1.4) * .03; flag.rx = -1.5; }
    });
    B.landmark({ name: 'write to me', blurb: 'a letterbox. it works.', href: 'mailto:me@dharun.dev', panel: () => openInfo('contact') }); B.done();
  }
}
