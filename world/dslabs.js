/* dslabs.js: d's labs, the main project. a tall lobby with a wall of labs behind glass at the end of it.
   press the red button, pick one, and the same six steps as the real thing run on the big screen before a door opens.
   lectern, forecourt and wall texts are shared with indiaapi.js, so the two buildings north of the plaza stay a pair. */
import { building, desk, sofa, table, display, rug, plant, pave, hedge, palm, bollard, letters, pane, block, chair, T, mix, mt } from './deco.js';
import { damp } from './engine.js';

const { PI, sin, max, min, floor } = Math, FONT = 'Merriweather, Georgia, serif';

/* a slanted panel on a post, next to the way in: what this building is, and the button that opens the write-up */
export function lectern(g, x, z, ry, accent, title, lines) {
  const q = g.group(x, 0, z, ry), a = -.95; q.cyl(.34, .05, T.dark, 0, .025, 0, mt('metal')); q.cyl(.06, .98, T.brass, 0, .52, -.04, mt('metal', { solid: { kind: 'cyl', r: .3, y1: 3.3, ghost: true } }));
  const t = q.group(0, 1.1, 0); t.rx = a; t.soft(1.3, .9, .07, accent, 0, 0, -.045, mt('stucco', { round: .4 })); t.soft(1.36, .96, .05, T.brass, 0, 0, -.06, mt('metal', { round: .4 }));
  t.paint(360, 240, (c, W, H) => { c.fillStyle = '#fbf4e4'; c.fillRect(0, 0, W, H); c.fillStyle = accent; c.fillRect(0, 0, W, 10); c.textBaseline = 'alphabetic'; c.fillStyle = '#33291f'; c.font = '900 46px ' + FONT; c.fillText(title, 26, 72); c.font = '700 21px ' + FONT; c.fillStyle = '#5d5145'; lines.forEach((l, i) => c.fillText(l, 26, 116 + i * 31)); }, { w: 1.2, h: .8, z: -.005 });
}
/* the paved square in front of a flagship, and the straight path from there to the plaza. d: half the depth of the building */
export function forecourt(B, d, bloom) {
  const g = B.g, end = 25.25; pave(g, -8.4, 8.4, d, d + 5.4); pave(g, -2.8, 2.8, d + 5.6, end - .5); g.box(6.1, .19, .95, T.sill, 0, .075, end - .28, mt('concrete'));
  for (const s of [-1, 1]) { hedge(g, s * 6.1, d + .75, 3.9, 0, { bloom }); hedge(g, s * 6.4, d + 5.0, 3.4, 0, { bloom }); palm(g, s * 9.4, d + 3.4, 7.2 + s * .4); palm(g, s * 5.2, d + 9.3, 6.4 - s * .3); for (let z = d + 7.2; z < end - 1.5; z += 3.4) bollard(g, s * 3.35, z); }
}
/* a line of darker floor from the door to the main thing, with a round end */
export function runner(g, z0, z1, c, r = 1.75) {
  const k = mix(c, T.floor, .52), e = mix(c, '#2a2826', .25); g.box(2.3, .02, z0 - z1, k, 0, .006, (z0 + z1) / 2, mt('terrazzo')); for (const s of [-1, 1]) g.box(.05, .024, z0 - z1, T.brass, s * 1.15, .007, (z0 + z1) / 2, mt('metal'));
  g.cyl(r + .06, .026, T.brass, 0, .008, z1, mt('metal')); g.cyl(r, .03, k, 0, .01, z1, mt('terrazzo')); g.cyl(r * .72, .034, e, 0, .011, z1, mt('terrazzo')); g.cyl(r * .67, .038, k, 0, .012, z1, mt('terrazzo'));
}

/* sixteen of the forty, and kali in the middle. every name is one you can really start */
const LABS = [
  ['jupyter', 'ubuntu', 'jenkins', 'gitlab', 'kafka', 'airflow', 'juice shop', 'dvwa'],         // downstairs, left to right
  ['minio', 'keycloak', 'n8n', 'grafana', 'prometheus', 'nifi', 'gitea', 'webgoat']];
const DOORS = ['#c0694c', '#3f8a88', '#c4943a', '#3f6480', '#7c8f55', '#7d6190'], WALLS = ['#f2d9c4', '#cfe3d6', '#f3e4b8', '#cddfe8', '#e2e4c4', '#e0d5ea'];
const SCREEN = [['$ whoami', 'student', '$ _'], ['build #1', 'test  ok', 'pack  ok'], ['offset 41', 'offset 42', 'offset 43'], ['cpu  ####', 'mem  ######', 'net  ##']];
const STEPS = ['request accepted', 'job queued', 'lab host woken', 'network created', 'container started', 'login gate ready'];
const CW = 1.8, ROW = 2.32, X0 = 2.32;                       // one lab: how wide, how high, and where the first one starts, from the middle

export default function install(G) {
  const B = building(G, { id: 'dslabs', name: "d's labs", x: 27, z: -27, yaw: -PI / 4, w: 21, d: 14, h: 5.4, floors: 2, wall: T.bone, accent: T.teal, fin: 'left', short: 'labs', right: 'windows', door: { x: 0, w: 3.6, h: 3.3 }, glass: { y0: .45, y1: 4.5 }, canopy: 2.1, signSize: 1.15, apron: 2.4 });
  const g = B.in, { x0, z0, z1 } = B.room, F = z0 + 1.55, HF = z0 + 2.5, HOT = '#fff0d2', NAVY = '#1c3a44';       // F: the glass front of the labs. HF: the front of the kali room
  forecourt(B, 7, '#e79ab0');
  const BZ = -.75; runner(g, z1 - 1.95, BZ, T.teal);

  // ---- the wall of labs: a white frame, and a small room in every square ---------------------------------------
  const live = B.moving(16), cells = [];
  for (const s of [-1, 1]) {
    const w = CW * 4, cx = s * (X0 + w / 2), D = F - z0;
    for (let r = 0; r < 3; r++) g.box(w + .1, .16, D + .06, T.trim, cx, .08 + r * ROW, z0 + D / 2, mt('stucco')); g.box(w + .1, .3, D + .16, T.teal, cx, .16 + 2 * ROW + .12, z0 + D / 2, mt('stucco'));
    for (let i = 0; i <= 4; i++) g.box(.1, ROW * 2, D, T.trim, s * (X0 + i * CW), ROW + .1, z0 + D / 2, mt('stucco')); block(g, cx, z0 + D / 2, w + .1, D, 1, 8);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const k = r * 8 + (s < 0 ? i : i + 4), n = LABS[r][k % 8], x = (s < 0 ? -X0 - w : X0) + (i + .5) * CW, y = .16 + r * ROW, h = ROW - .16, desk1 = /jupyter|ubuntu|n8n|juice|dvwa|webgoat|gitea|gitlab/.test(n), tone = WALLS[(k * 5 + r) % 6];
      const c = { n, k, r, x, y, tone, on: 1, want: 1, t: 1, open: 0, door: 0 }; cells.push(c);
      c.back = live.box(CW - .1, h, .04, tone, x, y + h / 2, z0 + .05, mt('stucco', { e: .6 })); c.lamp = live.box(CW * .6, .04, .16, HOT, x, y + h - .03, z0 + .6, mt('flat', { e: .95 }));
      if (desk1) { g.box(1.02, .05, .46, T.oak, x + .2, y + .72, z0 + .42, mt('wood')); for (const e of [-.42, .42]) g.box(.05, .7, .4, T.wood2, x + .2 + e, y + .35, z0 + .42, mt('wood')); g.soft(.74, .46, .04, T.dark, x + .2, y + 1.06, z0 + .34, mt('paint', { round: .2 })); g.cyl(.17, .06, DOORS[(k + 2) % 6], x + .2, y + .44, z0 + .92, mt('fabric')); g.cyl(.03, .42, T.dark, x + .2, y + .22, z0 + .92, mt('metal')); }
      else { g.box(.66, 1.3, .5, '#4b555a', x + .26, y + .65, z0 + .42, mt('metal')); for (let j = 0; j < 4; j++) { g.box(.56, .1, .02, '#707b80', x + .26, y + .2 + j * .16, z0 + .68, mt('metal')); g.box(.05, .04, .02, j % 3 ? '#8fd07a' : '#e8b04a', x + .46, y + .2 + j * .16, z0 + .695, mt('flat', { e: .8 })); } }
      const sc = SCREEN[desk1 ? (/juice|dvwa|webgoat|ubuntu/.test(n) ? 0 : 1) : /kafka|nifi|airflow/.test(n) ? 2 : 3];
      c.scr = live.paint(128, 80, (q, W, H) => { q.fillStyle = '#22343b'; q.fillRect(0, 0, W, H); q.font = '700 17px Consolas, Menlo, monospace'; q.textBaseline = 'middle'; sc.forEach((l, j) => { q.fillStyle = l[0] === '$' ? '#a8d08a' : '#eef2f0'; q.fillText(l, 10, 18 + j * 22); }); }, { w: .66, h: desk1 ? .39 : .4, x: x + (desk1 ? .2 : .26), y: y + (desk1 ? 1.06 : 1.02), z: z0 + (desk1 ? .365 : .685), e: .7, glow: .5, key: 'dl|scr|' + sc[0] });
      // the front: a coloured door, glass beside it, the name over both
      const f = F + .02, dc = DOORS[k % 6]; g.box(CW - .1, .3, .06, dc, x, y + h - .15, f, mt('paint')); g.text(n, { size: .215, px: 40, color: '#fff6e4', x, y: y + h - .155, z: f + .035, glow: .6, e: .15, pad: .05 }); pane(g, CW - .84, h - .3, x + .32, y + (h - .3) / 2, f - .03); g.box(.045, h - .3, .07, T.frame, x - .13, y + (h - .3) / 2, f - .02, mt('metal'));
      c.ok = live.group(x, y, f + .04); for (const e of [-1, 1]) { c.ok.box(.07, h - .02, .04, '#a5e582', e * (CW / 2 - .07), h / 2, 0, mt('flat', { e: .9 })); c.ok.box(CW - .1, .07, .04, '#a5e582', 0, h / 2 + e * (h / 2 - .035), 0, mt('flat', { e: .9 })); } c.ok.visible = false; c.hinge = live.group(x - .84, y, f); c.leaf = c.hinge.group(.34, 0, 0); c.leaf.box(.68, h - .34, .06, dc, 0, (h - .34) / 2, 0, mt('paint')); c.leaf.cyl(.15, .05, T.brass, 0, 1.36, .02, mt('metal', { rx: PI / 2 })); c.leaf.cyl(.115, .062, '#cfe0df', 0, 1.36, .02, mt('gloss', { rx: PI / 2, glow: .5 })); c.leaf.cyl(.02, .26, T.brass, .24, .86, .05, mt('metal'));
    }
  }

  // ---- kali, in the middle: the one you can walk into. the big screen is on its roof ------------------------------------
  const hw = X0 - .06, hd = HF - z0, HH = 2.46, KZ = z0 + hd / 2, wall = '#dfe7da'; for (const s of [-1, 1]) g.box(.12, HH, hd, T.trim, s * (hw - .06), HH / 2, KZ, mt('stucco', { solid: { y0: 1, ghost: true } }));
  g.box(hw * 2 - .1, .04, hd, T.oak, 0, .025, KZ, mt('planks')); g.box(hw * 2 - .2, HH, .05, wall, 0, HH / 2, z0 + .04, mt('stucco')); for (const s of [-1, 1]) g.box(.03, HH, hd - .1, wall, s * (hw - .13), HH / 2, KZ, mt('stucco')); g.box(hw * 2 + .1, .12, hd + .12, T.trim, 0, HH + .06, KZ, mt('stucco'));
  g.soft(hw * 2 + .06, B.room.h - HH - .16, hd, T.teal, 0, (HH + .12 + B.room.h) / 2 - .02, KZ - .02, mt('stucco', { round: .12 }));
  const kl = live.box(1.9, .04, .16, HOT, 0, HH - .03, KZ, mt('flat', { e: .95 }));
  const DX = 1.12, DW = 1.3; pane(g, hw + DX - DW / 2 - .16, HH - .3, (DX - DW / 2 - hw + .08) / 2, (HH - .3) / 2, HF - .06); block(g, (DX - DW / 2 - hw) / 2, HF - .06, hw + DX - DW / 2, .16, 1, 4.7); block(g, (DX + DW / 2 + hw) / 2, HF - .06, hw - DX - DW / 2, .16, 1, 4.7);
  g.box(hw * 2, .3, .1, DOORS[1], 0, HH - .15, HF - .03, mt('paint')); g.text('kali', { size: .24, px: 40, color: '#fff6e4', x: DX, y: HH - .155, z: HF + .025, glow: .6, e: .15, pad: .05 }); for (const x of [-hw + .05, -.55, DX - DW / 2 - .04, DX + DW / 2 + .04]) g.box(.07, HH - .28, .1, T.frame, x, (HH - .28) / 2, HF - .05, mt('metal')); g.box(hw + DX - DW / 2, .09, .1, T.frame, (DX - DW / 2 - hw) / 2, .06, HF - .05, mt('metal'));
  g.box(2.1, .06, .62, T.oak, -.7, .74, z0 + .5, mt('wood', { solid: { y0: 1, ghost: true } })); for (const s of [-1, 1]) g.box(.06, .72, .56, T.wood2, -.7 + s * .95, .37, z0 + .5, mt('wood')); g.soft(1.5, .92, .05, T.dark, -.7, 1.36, z0 + .32, mt('paint', { round: .15 })); chair(g, -.7, z0 + 1.35, PI, T.terracotta);
  g.paint(256, 156, (c, W, H) => { c.fillStyle = '#1f3038'; c.fillRect(0, 0, W, H); c.font = '700 20px Consolas, Menlo, monospace'; c.textBaseline = 'middle'; ['$ whoami', 'student', '$ nmap -sn lab', '1 host up', '$ _'].forEach((l, i) => { c.fillStyle = l[0] === '$' ? '#a8d08a' : '#eef2f0'; c.fillText(l, 16, 24 + i * 27); }); }, { w: 1.42, h: .85, x: -.7, y: 1.36, z: z0 + .35, e: .75, glow: .5 });
  g.box(.78, .62, .02, '#f3dc86', 1.12, 1.55, z0 + .08, mt('flat')); g.text('be kind,\nit resets', { size: .13, px: 34, x: 1.12, y: 1.55, z: z0 + .095, pad: 0 });
  const kd = live.group(DX, .05, HF - .12); for (const s of [-1, 1]) kd.box(.1, HH - .4, .06, DOORS[1], s * (DW / 2 - .05), (HH - .4) / 2, 0, mt('paint')); for (const y of [.14, HH - .45]) kd.box(DW, y < 1 ? .28 : .1, .06, DOORS[1], 0, y, 0, mt('paint')); pane(kd, DW - .2, HH - .6, 0, (HH - .3) / 2, 0); kd.cyl(.02, .5, T.brass, -DW / 2 + .06, 1.05, .06, mt('metal')); const kp = B.world(DX, HF - .06), kc = G.phys.add({ x: kp.x, z: kp.z, hw: DW / 2, hd: .1, yaw: B.yaw, y0: 1, y1: 4.7, ghost: true });

  // ---- the big screen, and the red button in front of it --------------------------------------------------------------
  let step = -1, clock = 0, idle = 0, pick = 'kali';
  const face = display(g, 0, HH + 1.24, HF - .02, 0, 4.24, 1.98, 512, 239, (c, W, H) => {
    c.fillStyle = NAVY; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; const up = step >= 5;
    if (step < 0) { c.fillStyle = '#ffe3b3'; c.font = '900 62px ' + FONT; c.fillText('start a lab', 34, 104); c.fillStyle = '#b9d3d3'; c.font = '700 26px ' + FONT; c.fillText('press the red button.', 36, 156); c.fillText('there are six steps behind it.', 36, 192); return; }
    c.fillStyle = '#ffe3b3'; c.font = '900 ' + (pick.length > 7 ? 34 : 46) + 'px ' + FONT; c.fillText(pick, 28, 66); c.fillStyle = up ? '#a9d98c' : '#b9d3d3'; c.font = '700 21px ' + FONT; c.fillText(up ? 'it is up' : 'starting', 28, 100); c.fillText(max(0, step + 1) + ' of 6', 28, 208);
    c.fillStyle = '#31555f'; c.fillRect(214, 24, 2, H - 48); c.font = '700 21px ' + FONT; STEPS.forEach((l, i) => { const on = i <= step, y = 40 + i * 32; c.fillStyle = on ? '#a9d98c' : '#3f646d'; c.fillRect(240, y - 13, 17, 17); c.fillStyle = on ? '#fff8ea' : '#7fa0a5'; c.fillText(l, 272, y + 3); });
  });
  g.cyl(.62, .1, T.dark, 0, .06, BZ, mt('paint')); g.cyl(.5, .82, T.trim, 0, .5, BZ, mt('stucco', { solid: { ghost: true, y0: 1, y1: 3.2 } })); for (let i = 0; i < 20; i++) g.cyl(.045, .74, T.teal, sin(i / 20 * PI * 2) * .5, .5, BZ + Math.cos(i / 20 * PI * 2) * .5, mt('stucco')); g.cyl(.62, .07, '#efe8da', 0, .94, BZ, mt('terrazzo')); g.cyl(.34, .05, T.brass, 0, 1, BZ, mt('metal'));
  const btn = live.group(0, 1.02, BZ); btn.part('bPebble', .54, .3, .54, '#c23a2e', 0, .07, 0, mt('gloss', { e: .12, glow: .4 }));

  // ---- the desk, on the left, and the name on the wall behind it ----------------------------------------------------
  const L = x0 + .02; desk(g, -7.1, .3, PI / 2 - .35, 3.8, T.wood); B.person({ x: -8.15, z: .72, ry: PI / 2 - .35, name: 'the front desk', label: 'ask at the desk', from: [-5.5, -.25], r: 1.9, lines: [["this is d's labs. a linux desktop, a security target or a data stack, in a browser tab.", 'it is one machine in a family home. the lab host is asleep until somebody needs it, so be the somebody.']], choices: () => [{ label: 'start a lab', fn: choose }, { label: "read about d's labs", fn: () => G.ui.panel(main) }, { label: 'open the real ones', fn: () => window.open('https://labs.dharun.dev', '_blank', 'noopener') }, { label: 'just looking' }] });
  letters(g, "d's labs", L, 3.5, .7, PI / 2, .95, T.teal, { px: 64 }); letters(g, 'one machine, at home.\ntwo thousand kilometres from where i study.', L, 2.62, .7, PI / 2, .2, '#5d5145', { px: 40, weight: 700 });
  plant(g, -9.4, 4.6, 1.35, T.terracotta); plant(g, -9.55, -3.6, 1.15); plant(g, 9.6, -4.6, 1.15);

  // ---- the range, on the right: three machines, and a cable that goes nowhere ----------------------------------------
  const RX = 7, RZ = -1.7, rg = g.group(RX, 0, RZ, -.35); rg.soft(3.5, .82, 1.5, '#efe8da', 0, .42, 0, mt('stucco', { round: .25, solid: { hw: 1.75, hd: .75, y0: 1, y1: 3.1, ghost: true } })); rg.soft(3.64, .08, 1.64, T.dark, 0, .86, 0, mt('paint', { round: .4 })); rg.box(3.4, .02, 1.4, '#294a52', 0, .905, 0, mt('gloss'));
  const M = [['dmz', '#d98f4a', -1.15, .18], ['app', '#5f9ab5', 0, -.2], ['domain', '#8d74ad', 1.15, .18]]; M.forEach(([n, c, x, z]) => { rg.soft(.62, .84, .5, T.dark, x, 1.34, z, mt('paint', { round: .18 })); rg.soft(.66, .06, .54, c, x, 1.79, z, mt('paint', { round: .4 })); rg.box(.52, .2, .02, c, x, 1.6, z + .255, mt('paint')); rg.text(n, { size: .15, px: 40, color: '#fff8ea', x, y: 1.6, z: z + .27, pad: 0, glow: .6, e: .2 }); for (let i = 0; i < 3; i++) rg.box(.48, .07, .02, '#5a656a', x, 1.4 - i * .12, z + .255, mt('metal')); });
  const link = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); rg.box(.05, .03, l, '#7fb7b4', (a[0] + b[0]) / 2, .93, (a[1] + b[1]) / 2, mt('flat', { ry: Math.atan2(dx, dz), e: .3 })); }; const P1 = [-1.15, .5], P2 = [0, .22], P3 = [1.15, .5]; link(P1, P2); link(P2, P3); link([-1.7, .5], [-1.5, .5]);
  rg.text('the range. no internet.', { size: .17, px: 40, color: '#4a3f36', y: .5, z: .765, pad: 0 });
  const rp = B.moving(6), rl = rp.group(RX, 0, RZ, -.35), dot = rl.sphere(.065, '#ffb45c', 0, .97, 0, mt('flat', { e: .9 })); let run = 0;

  // ---- somewhere to sit, by the window -----------------------------------------------------------------------------------
  rug(g, 7.5, 3.75, 3.6, 3.3, T.terracotta); sofa(g, 9.35, 3.7, -PI / 2, 2.6, T.teal); table(g, 7.9, 3.7, .5); chair(g, 6.4, 3.0, PI / 2 + .3, T.gold); chair(g, 6.4, 4.45, PI / 2 - .3, T.gold); plant(g, 9.45, 5.75, 1.2, T.terracotta); g.soft(.42, .03, .3, T.dark, 7.9, .49, 3.7, mt('metal', { round: .3, ry: .4 }));
  lectern(g, 2.95, 2.1, -.5, T.teal, "d's labs", ['a linux desktop, a security', 'target or a data stack, in a', 'browser tab. isolated from', "everyone else's."]);

  // light: two long rows in the ceiling, and a ring over the way in
  g.part('bHoop', 3.6, .9, 3.6, HOT, 0, 4.62, 1.6, mt('flat', { e: .85 })); g.part('bHoop', 3.86, 1.3, 3.86, T.brass, 0, 4.7, 1.6, mt('metal')); for (let i = 0; i < 3; i++) g.cyl(.012, .6, T.dark, sin(i * 2.1) * 1.7, 4.95, 1.6 + Math.cos(i * 2.1) * 1.7, mt('rubber'));
  B.downlights([[-6.5, 4.4], [-6.5, 1.2], [-6.5, -2.4], [6.5, 4.4], [6.5, 1.2], [6.5, -2.4], [-3.4, -3], [3.4, -3]]);
  B.lamp(0, 3.7, 1.4, 12, 3); B.lamp(-6, 3.4, -1.2, 11, 3.2); B.lamp(6, 3.4, -1.2, 11, 3.2); const klamp = B.lamp(0, 2.1, KZ + .5, 4.5, 1.8); let kt = 1;

  // ---- starting one. it pretends, at the same six steps --------------------------------------------------------------
  const FLOOR1 = ['ubuntu', 'jupyter', 'jenkins', 'juice shop'], where = (n) => { const c = cells.find((q) => q.n === n); return c ? (c.x < 0 ? 'on the left' : 'on the right') : 'in the middle. walk in'; };
  function start(n) { pick = n; step = 0; clock = .85; idle = 0; run = max(run, 0); since = 0; for (const c of cells) { c.open = 0; c.want = 0; } face.repaint(); G.audio.play('power'); }
  function choose() {
    if (step >= 0 && step < 5) { G.ui.toast(pick + ' is still starting. watch the big screen.'); return; }
    G.ui.dialog({ name: 'the red button', lines: ['forty of them on the real one. five on this button. which one?'], choices: ['kali', ...FLOOR1].map((n) => ({ label: n, fn: () => start(n) })) });
  }
  let push = 0, flick = 3, since = 9;       // since: seconds the last one has been up
  G.on('update', (dt) => {
    if (G.inside !== B && step < 0) { kc.on = true; return; } const up = step >= 5, kali = up && pick === 'kali';
    if (step >= 0 && !up) { clock -= dt; if (clock <= 0) { step++; clock = .8; face.repaint(); G.audio.play(step === 5 ? 'win' : 'pop', { p: 1 + step * .08 }); if (step === 5) { idle = 0; const c = cells.find((q) => q.n === pick); if (c) { c.want = 1; c.open = 1; } G.ui.toast(pick + ' is up. the door is open, ' + where(pick) + '.'); } } }
    if (up) { const l = B.local(G.player.x, G.player.z), in1 = Math.abs(l.x) < hw && l.z < HF + .8; idle = in1 ? 0 : idle + dt; if (idle > 40) { step = -1; for (const c of cells) c.open = 0; face.repaint(); if (G.inside === B) G.audio.play('close', { v: .4 }); } }
    kd.x = damp(kd.x, DX - (kali ? DW - .1 : 0), 4, dt); kc.on = !kali;
    { const on = step < 0 || up && (kali || since > 2.6) ? 1 : 0; if (Math.abs(kt - on) > .004) { kt = damp(kt, on, 5, dt); klamp.base = .15 + 1.65 * kt; kl.set({ c: mix('#7a7c78', HOT, kt), e: .95 * kt }); } }
    push = damp(push, 0, 5, dt); btn.y = 1.02 - push * .07;
    // the host is asleep until somebody needs it: the wall goes dark, yours lights first, then the others. after that people come and go
    if (up) since += dt; flick -= dt; if (step >= 0 && since < 1.8) flick = .1; if (flick < 0) { const c = cells[floor(Math.abs(sin(G.time * 91.7)) * 15.99)], lit = cells.reduce((a, q) => a + q.want, 0); flick = lit < 12 ? .16 : 2.2 + (sin(G.time * 7.3) + 1); if (c.n !== pick || step < 0) c.want = c.want && lit > 11 ? 0 : 1; }
    for (const c of cells) {
      if (Math.abs(c.t - c.want) > .004) { c.t = damp(c.t, c.want, 5, dt); if (Math.abs(c.t - c.want) < .01) c.t = c.want; c.back.set({ c: mix('#46565c', c.tone, c.t), e: .6 * c.t }); c.lamp.set({ c: mix('#7a7c78', HOT, c.t), e: .95 * c.t }); c.scr.visible = c.t > .5; }
      c.door = damp(c.door, c.open, 4, dt); c.ok.visible = c.open > 0; c.hinge.ry = -c.door * 1.75;
    }
    // one packet, going the only way in: through the dmz
    run += dt; const t = (run * .22) % 1, k = min(1, t * 1.5), a = k < .5 ? P1 : P2, b = k < .5 ? P2 : P3, u = (k % .5) * 2 || (k >= 1 ? 1 : 0); dot.set({ x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, y: .97 + sin(u * PI) * .05 });
  });

  // ---- what you can do here --------------------------------------------------------------------------------------------
  const REAL = { label: 'open labs.dharun.dev', href: 'https://labs.dharun.dev' };
  const main = { kicker: 'my main project', title: "d's labs", sketch: '/img/sketch/dslabs-stack.svg', body: ["d's labs gives you a linux desktop, a security target or a data-engineering stack in a browser tab, isolated from everyone else's. i build it and i run it. anyone can sign up.", 'there is no cloud account behind it. it runs on one machine in my family\'s home, two thousand kilometres from where i study. the lab host only wakes when someone needs it.', 'press the red button in the lobby to see the six steps between a click and a running lab.'], facts: [['labs', '40 one-click environments, or build your own stack'], ['each one gets', '2 cpu, 4 gb, a private network, a volume'], ['built with', 'fastapi, react, typescript, mongodb, redis, docker'], ['status', 'live']], links: [{ label: 'the write-up', href: '/projects/ds-labs', primary: true }, REAL, { label: 'the machine it runs on', href: '/homelab' }], actions: [{ label: 'start a lab', fn: choose }] };
  const range = { kicker: "d's labs", title: 'the parts that fight back', sketch: '/img/sketch/laptop-lab.svg', body: ['ranges are attack scenarios with several machines, on networks with no internet: a host at the edge, an internal app and database, and an active directory domain controller. the inside is only reachable through the edge, so the pivot is real.', 'skills are guided, timed courses. a checker verifies the work inside the container, not a quiz about it. and there are timed ctf events, with first-blood bonuses and a scoreboard.'], facts: [['skills', '9 tracks, 6 timed challenges'], ['ssh', 'no lab runs sshd. one gateway, never as root'], ['admin', 'a separate server. the public api has no admin endpoints']], links: [{ label: 'how it is built', href: '/projects/ds-labs#built', primary: true }, REAL] };
  B.spot({ x: 0, z: .65, look: [0, BZ], dot: 1.75, r: 1.7, kind: 'use', label: 'start a lab', use: () => { push = 1; choose(); } });
  B.spot({ x: 2.45, z: 2.95, look: [2.95, 2.1], dot: 1.75, r: 1.5, kind: 'read', label: "read about d's labs", use: () => G.ui.panel(main) });
  B.spot({ x: RX - .4, z: RZ + 1.5, look: [RX, RZ], dot: 2.25, r: 1.9, kind: 'read', label: 'read about the range', use: () => G.ui.panel(range) });
  B.spot({ x: .1, z: z0 + 1.35, look: [-.7, z0 + .4], dot: 2.05, r: 1.5, kind: 'use', label: 'use the kali box', when: () => step >= 5 && pick === 'kali', use: () => G.ui.dialog({ name: 'kali', lines: ['$ whoami', 'student. capped at 2 cpu and 4 gb, on a private network, with nobody else in it.', 'the real ones have a real shell. this one is a painting of a shell.'], choices: [{ label: 'open the real ones', fn: () => window.open('https://labs.dharun.dev', '_blank', 'noopener') }, { label: 'leave quietly' }] }) });
  B.landmark({ blurb: 'a wall of labs, one click each. press the red button.', href: '/projects/ds-labs', panel: () => G.ui.panel(main) });
  B.done();
}
