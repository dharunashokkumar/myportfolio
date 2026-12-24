/* indiaapi.js: free apis for indian data. a post office lobby whose back wall is a cabinet of small drawers under six cusped arches,
   one arch for every kind of question. some drawers mind their own business. asking for a pincode is a real request. */
import { building, desk, sofa, plant, rug, table, letters, pendant, T, mix, mt } from './deco.js';
import { lectern, forecourt, runner } from './dslabs.js';
import { damp, angDiff } from './engine.js';

const { PI, sin } = Math;
/* what is in each arch, in the words of the write-up */
const BAYS = [
  ['places', '#93bccd', ['19,299 pincodes and 157,125 post offices.', 'villages, constituencies, railway stations, airports, hospitals. the hospital list is from may 2016, and the answer says so.']],
  ['money', '#e6b078', ['183,214 bank branches, by ifsc, micr or swift.', 'fund navs, rbi rates, gold and silver, hsn codes, upi qr codes, and a gst invoice as a pdf.']],
  ['days', '#e8cd6c', ['bank, government and market holidays, and which days are working days.', 'festivals from 1950 to 2100, and the panchang for any pincode.']],
  ['language', '#a8c890', ['ocr, speech to text and back, and translation between english and 22 indian languages.', 'also numbers in words, in lakh and crore.']],
  ['logos', '#b9a6cf', ['companies on nse and bse, indian brands, global stocks, crypto.', 'an unknown name gets an initials tile, never a broken image.']],
  ['network', '#d9c7b0', ['dns, tls, whois, ipv6, and a traceroute that starts in india.']]];
const WOOD = ['#c4925e', '#b9854f', '#ad7a48', '#cb9b64', '#a3713f'];

export default function install(G) {
  const B = building(G, { id: 'indiaapi', name: 'india api', x: -27, z: -27, yaw: PI / 4, w: 19, d: 13, h: 5.2, floors: 1, uh: 3.6, wall: '#ffdcc6', accent: '#d6a24a', fin: 'right', short: 'api', right: [4.2, -4.3].map((x) => ({ x, w: 1.5, y0: 1, y1: 4.3 })), door: { x: 0, w: 3.6, h: 3.3 }, glass: { y0: .45, y1: 4.3 }, canopy: 2.1, signSize: 1.15, apron: 2.4 });
  const g = B.in, { x0, x1, z0, z1 } = B.room, W = 2.72, F = z0 + .62, STONE = '#ecc9a0', DARK = '#5b3f2a';     // W: one arch. F: where the drawers face the room
  forecourt(B, 6.5, '#f0c25a');
  runner(g, z1 - 1.95, -.35, T.rust, 1.6);

  // ---- the cabinet: six arches, and eighteen drawers or so in each ------------------------------------------------
  const live = B.moving(14), DW = .74, DH = .5, movers = [], full = W * 6;
  g.box(full + .3, B.room.h, F - z0 - .06, DARK, 0, B.room.h / 2, z0 + (F - z0) / 2 - .03, mt('wood', { solid: { y0: 1, ghost: true, hd: .5 } })); g.box(full + .5, .3, 1.02, STONE, 0, .15, z0 + .51, mt('stucco'));
  const front = (q, w, h, tag, z, out) => { q.part('bDrawer', w - .05, h - .05, .12, out, 0, 0, z, mt('wood')); q.box(w * .46, .15, .02, tag, 0, .07, z + .066, mt('flat')); q.part('bCup', w * .24, .1, .1, T.brass, 0, -.09, z + .1, mt('metal')); };
  BAYS.forEach(([name, tint], b) => {
    const x = (b - 2.5) * W, a = g.group(x, 0, F + .16); a.part('bCusp', W, 4.1, .34, STONE, 0, 2.35, 0, mt('stucco')); a.box(W, .74, .3, STONE, 0, 4.76, -.02, mt('stucco')); a.box(W - .5, .56, .06, tint, 0, 4.74, .14, mt('paint')); a.text(name, { size: .38, px: 48, color: '#3b2f26', y: 4.75, z: .18, pad: 0 });
    a.box(W, .07, .44, T.trim, 0, 4.4, .02, mt('stucco')); for (const e of b === 5 ? [-1, 1] : [-1]) for (const y of [.42, 2.22]) { const end = b === 5 && e > 0 || !b; a.box(end ? .46 : .64, .12, .46, T.trim, e * (W / 2 - (end ? .07 : 0)), y, .02, mt('stucco')); }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) {
      if (r === 7 && c !== 1) continue; const dx = (c - 1) * DW, y = .56 + r * DH, col = WOOD[(b * 3 + r * 5 + c * 2) % 5], own = r === 3 && c === 1, idle = (b * 7 + r * 3 + c * 5) % 23 === 4 && r > 3 && r < 7;
      if (!own && !idle) { const q = a.group(dx, y, -.16); front(q, DW, DH, r % 3 === b % 3 ? tint : '#f3ead6', .02, col); continue; }
      const q = live.group(x + dx, y, F); front(q, DW, DH, tint, .02, own ? mix(col, tint, .35) : col); q.box(DW - .14, DH - .16, .8, WOOD[3], 0, -.03, -.4, mt('wood')); for (let k = 0; k < 4; k++) q.box(DW - .2, DH * .6, .02, k % 2 ? '#fbf5e6' : tint, 0, .09, -.14 - k * .16, mt('flat', { rx: -.08 })); movers.push({ q, b, own, t: 0, hold: 0, k: movers.length });
    }
  });
  for (const s of [-1, 1]) g.box(.12, B.room.h, 1, STONE, s * (full / 2 + .1), B.room.h / 2, z0 + .5, mt('stucco'));

  // ---- the counter ------------------------------------------------------------------------------------------------------
  const CZ = -2.25; desk(g, 0, CZ, 0, 6, T.wood); for (const [x, n, c] of [[-1.5, 'data', '#93bccd'], [1.35, 'meta', '#e6b078']]) { g.soft(.74, .12, .46, c, x, 1.18, CZ, mt('paint', { round: .3 })); g.box(.62, .05, .36, '#fbf5e6', x, 1.24, CZ, mt('flat')); g.box(.5, .16, .02, c, x, 1.19, CZ + .235, mt('paint')); g.text(n, { size: .15, px: 40, color: '#3b2f26', x, y: 1.195, z: CZ + .25, pad: 0 }); }
  g.cyl(.12, .03, T.dark, 0, 1.135, CZ + .1, mt('metal')); g.part('bPebble', .2, .15, .2, T.brass, 0, 1.2, CZ + .1, mt('metal')); for (const x of [-2, 0, 2]) pendant(g, x, 3.15, CZ, B.room.h, T.brass, .3);
  const mail = live.group(0, 1.28, CZ); mail.box(.34, .02, .23, '#fbf5e6', 0, 0, 0, mt('flat')); mail.box(.07, .024, .06, '#c0694c', .11, 0, -.06, mt('flat')); mail.visible = false;

  // ---- every answer has the same shape: the left wall ---------------------------------------------------------------------
  const L = x0 + .1, wl = g.group(L, 2.75, .9, PI / 2); for (const s of [-1, 1]) wl.part('bBrace', .95, 2.7, .16, s < 0 ? '#3f7f92' : T.rust, s * 2.45, 0, 0, mt('stucco', { ry: s < 0 ? 0 : PI })); letters(wl, 'data, meta', 0, .12, -.06, 0, .72, T.frame, { px: 56 }); letters(wl, 'every answer comes in these.', 0, -.62, -.06, 0, .21, '#6b5a4a', { px: 40, weight: 700 });
  plant(g, x0 + .75, -3.7, 1.15, T.terracotta); plant(g, x0 + .75, 5.1, 1.3);

  // ---- a stone screen by the seats, on the right, with the light behind it --------------------------------------------------
  const j = g.group(x1 - .16, 2.15, -.6, -PI / 2), JW = 4.2, JH = 2.7, P = .6; j.box(JW, JH, .04, '#ffd694', 0, 0, -.1, mt('flat', { e: .55, glow: .3 })); for (const s of [-1, 1]) { j.box(JW + .28, .16, .22, STONE, 0, s * (JH / 2 + .03), 0, mt('stucco')); j.box(.16, JH + .2, .22, STONE, s * (JW / 2 + .03), 0, 0, mt('stucco')); }
  for (let i = 0; i < 7; i++) for (let k = 0; k < 9; k++) { const x = -JW / 2 + (i + .5) * P, y = -JH / 2 + (k + .5) * P / 2; if (k % 2 ? i < 6 : true) j.part('bHoop', P * 1.09, .8, P * 1.09, STONE, x + (k % 2 ? P / 2 : 0), y, .02, mt('stucco', { rx: PI / 2 })); }
  rug(g, 6.9, 2.9, 3.4, 2.6, T.rust); sofa(g, 6.9, 4.1, PI, 2.6, '#5b8a86'); table(g, 6.9, 2.75, .5); plant(g, x1 - .75, 5.1, 1.2, T.terracotta);
  lectern(g, 2.75, 1.7, -.5, T.rust, 'india api', ['pincodes, bank branches,', 'holidays, languages, logos.', 'free, and most of it needs', 'no key.']);

  B.downlights([[-6, 4], [-6, .6], [-6, -2.6], [6, 4], [6, .6], [6, -2.6], [-2.4, 4.2], [2.4, 4.2], [-2.4, 1], [2.4, 1]]);
  B.lamp(0, 3.6, 1.6, 11, 2.9); B.lamp(-5.2, 3.3, -2.6, 9, 2.9); B.lamp(5.2, 3.3, -2.6, 9, 2.9); B.lamp(0, 2.7, -3.4, 7, 1.8);

  // ---- drawers, and the letter that goes to one of them ----------------------------------------------------------------------
  const pull = (b, s = 6) => { const d = movers.find((q) => q.own && q.b === b); d.hold = s; G.audio.play('slide', { v: .4, p: .8 }); return d; }; let fly = null, wait = null;
  G.on('update', (dt) => {
    if (G.inside !== B) return;
    if (wait) { const p = B.world(wait.d.q.x, F), to = Math.atan2(p.x - G.player.x, p.z - G.player.z), k = 1 - Math.exp(-5 * dt); G.cam.yaw += angDiff(G.cam.yaw, to) * k; G.player.yaw += angDiff(G.player.yaw, to) * k; G.cam.idle = 0; if ((wait.t -= dt) < 0) { const f = wait.then; wait = null; f(); } }
    for (const d of movers) { d.hold -= dt; const u = (G.time * .07 + d.k * .37) % 1, want = d.hold > 0 ? .68 : d.own ? 0 : u < .3 ? .16 + (d.k % 3) * .14 : 0; d.t = damp(d.t, want, 4, dt); d.q.z = F + d.t; }
    if (fly) { fly.t = Math.min(1, fly.t + dt * (fly.back ? 1.7 : 1.3)); const e = fly.back ? 1 - fly.t : fly.t, d = fly.d.q; mail.x = d.x * e; mail.y = 1.28 + (d.y + .3 - 1.28) * e + sin(e * PI) * 1.1; mail.z = CZ + (F + .5 - CZ) * e; mail.ry = e * 5; mail.rx = sin(e * PI) * .5; if (fly.t >= 1) { if (fly.back) { fly = null; mail.visible = false; } else if (fly.home) { fly.back = true; fly.t = 0; } } }
  });

  // ---- asking ----------------------------------------------------------------------------------------------------------------
  let busy = false; async function post() {                       // the only thing on the island that leaves the browser: a public, keyless get
    if (busy) return; busy = true; const box = pull(0, 12), f = fly = { d: box, t: 0, back: false, home: false }; mail.visible = true; G.ui.toast('posting /v1/pincode/637001'); G.audio.play('whoosh'); const t = performance.now();
    try { const r = await fetch('https://api.dharun.dev/v1/pincode/637001', { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw r.status; const d = (await r.json()).data, ms = Math.round(performance.now() - t); G.audio.play('coin'); G.ui.panel({ kicker: 'a real answer, just now', title: 'pincode ' + d.pincode, body: ['that went out of your browser, through a cloudflare tunnel, to the server at my family\'s home, and back.'], facts: [['district', String(d.district).toLowerCase()], ['state', String(d.state).toLowerCase()], ['post offices', String(d.offices.length)], ['round trip', ms + ' ms']], links: [{ label: 'the write-up', href: '/projects/india-api', primary: true }, { label: 'see the raw json', href: 'https://api.dharun.dev/v1/pincode/637001' }] }); }
    catch (e) { G.audio.play('lose', { v: .5 }); G.ui.toast('no answer. the house may have lost power, or you are offline.', { ms: 4000 }); } busy = false; f.home = true; box.hold = 3;
  }
  const main = { kicker: 'live, and free', title: 'india api', sketch: '/img/sketch/india-api-cabinet.svg', body: ['free, open source apis for indian data, all in one shape: { data, meta }. pincodes, bank branches, holidays, gst, languages, logos. most of them need no key.', "it's one go service. it refreshes its own datasets, deploys itself from github releases, and rolls back on a failed health check.", 'i build it and i run it, on the same server at home as d\'s labs, so the next person doesn\'t have to scrape the same pdfs.'], facts: [['size', '81 apis, 225 endpoints on 1 december 2026'], ['mcp', '129 tools'], ['built with', 'go, sqlite, agpl-3.0'], ['privacy', 'ip addresses are never logged']], links: [{ label: 'the write-up', href: '/projects/india-api', primary: true }, { label: 'open api.dharun.dev', href: 'https://api.dharun.dev' }, { label: 'the source', href: 'https://github.com/dharunashokkumar/api.dharun.dev' }], actions: [{ label: 'post a real request', fn: post }] };
  const read = () => G.ui.panel(main), sections = () => G.ui.dialog({ name: 'the cabinet', lines: ['six arches, six kinds of question. which drawer?'], choices: BAYS.map(([n, , lines], b) => ({ label: n, fn: () => { wait = { d: pull(b, 3), t: 1.1, then: () => G.ui.dialog({ name: n, lines, choices: [{ label: 'another drawer', fn: sections }, { label: 'read about india api', fn: read }, { label: 'shut it' }] }) }; } })) });
  B.spot({ x: 0, z: -.75, look: [0, CZ + .1], dot: 1.75, r: 1.6, kind: 'use', label: 'ask for a pincode', use: post });
  B.spot({ x: 2.3, z: 2.5, look: [2.75, 1.7], dot: 1.75, r: 1.5, kind: 'read', label: 'read about india api', use: read });
  B.spot({ x: 4.9, z: -3.7, look: [W * 1.5, F], dot: 2.2, r: 1.9, kind: 'use', label: 'open a drawer', use: sections });
  B.person({ x: -2.35, z: -3.15, ry: .1, name: 'the counter', label: 'talk to the counter', from: [-2.6, -.95], r: 1.3, shirt: '#a8553a', hair: '#d9d4ca', look: { style: 1, beard: true, trim: '#e6b078' }, lines: [['pincode? bank branch? is tuesday a holiday?', 'every answer comes in the same two trays: data, and meta. meta says where it came from and when.'], ['most of these need no key.', 'the robots have their own entrance. it is called mcp, and it opens 129 drawers.'], ['there is a chair on the roof, i am told.', 'nothing up there is an endpoint.']], choices: () => [{ label: 'ask for a pincode', fn: post }, { label: 'read about india api', fn: read }, { label: 'that is all' }] });
  B.landmark({ blurb: 'a wall of small drawers, one for every kind of question.', href: '/projects/india-api', panel: read });
  B.done();
}
