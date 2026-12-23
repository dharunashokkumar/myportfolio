/* village.js: three districts. the workshops (one building per project, shaped like what the
   project does), the library (everything i've written, plus cs archive and aisoul) and the
   harbour (dropbin, termcall, the post hut and the jetty).
   the words come from the project pages. if a page changes, change them here too. */
import { hex, rng } from './engine.js';
import { crate, barrel, parcel, pot, flowers, rope, lifebuoy, lampModel, benchModel, fence as rail, bunting as flags } from './gw-kit.js';

const INK = '#3b3835', CREAM = '#efe6d2', BLUE = '#6f9fb8', PEACH = '#d9985c', YELLOW = '#d9b04c', GREEN = '#86a873', PURPLE = '#927fae', GREY = '#bdb8ac';
const WOOD = '#b98a5b', WOOD2 = '#94683f', CARD = '#cf9f68', STONE = '#c3b8a3', STONE2 = '#eaddc2', ROOF = '#c4724f', PANE = '#e8c98c', DARK = '#4a4541', IRON = '#4d4b49', BRASS = '#cfa650', LIME = '#fbeccb', BRICK = '#c4805f', RED = '#b8543c', VERD = '#8fb5a0';
const LEAF = ['#6f9a4a', '#86ad58', '#5f8c45', '#7a9d48', '#668f52'];
const PI = Math.PI, GY = 2;
const shade = (c, k) => hex(c).map((v) => Math.min(1, v * k));
const R = rng(424), rr = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];
/* materials, spelled once */
const M = (mat, o) => ({ mat, ...o }), PT = { mat: 'paint' }, WD = { mat: 'wood' }, PL = { mat: 'planks' }, MT = { mat: 'metal' }, ST = { mat: 'stone' }, CO = { mat: 'concrete' }, BR = { mat: 'brick' }, PS = { mat: 'plaster' }, TI = { mat: 'tiles' }, FL = { mat: 'flat' }, FB = { mat: 'fabric' };

/* ---- what the panels say -------------------------------------------------------- */
const gh = (r) => 'https://github.com/dharunashokkumar/' + r;
const INFO = {
  'open-clearing-engine': {
    kicker: 'rust · event sourcing · apache-2.0', title: 'open clearing engine', sketch: 'clearing-scale', blurb: 'a clearing house with a scale on the roof.',
    body: ['a clearing house sits between two sides of a trade and guarantees it settles. i kept reading "the clearing house novates the trade" and realised i didn\'t understand it, so i built one.',
      'trades go in. novation, position keeping and multilateral netting happen, with span margin on top, and settlement obligations come out.',
      'every state change is an event, so a whole run can be replayed from the log and give a byte-identical result.',
      'it\'s for research and learning. it is not a live clearing service.'],
    facts: [['tests', '~40, replay included'], ['surface', 'rest + websocket'], ['netting example', '210 gross → 60 payable']],
    links: [['read the write-up', '/projects/open-clearing-engine'], ['source on github', gh('open-clearing-engine')], ['what building it taught me', '/reflections/clearing-engine']]
  },
  'indie-market-analyst': {
    kicker: 'python · react · fastapi', title: 'indie market analyst', sketch: 'market-lens', blurb: 'a market stall with a very large magnifying glass.',
    body: ['a local-first workspace for looking at the indian market, nse and bse, on your own machine.',
      'there\'s an intraday scanner, dashboards, a strategy workbench and an optional ai chat. the deterministic parts work without any llm key.',
      'the backtester charges the real indian costs: stt, stamp duty, exchange charges, sebi fees, gst and brokerage. a backtest that ignores costs is fiction.',
      'not investment advice, and never a profit promise.'],
    facts: [['scanner modes', '7'], ['surfaces', '4'], ['license', 'mit']],
    links: [['read the write-up', '/projects/indie-market-analyst'], ['live docs', 'https://indiemarket.dharun.dev'], ['source on github', gh('indie-market-analyst')]]
  },
  'alt-data-platform': {
    kicker: 'python · timescaledb · prefect', title: 'alternative data platform', sketch: 'altdata-ledgers', blurb: 'a warehouse of ledgers. bronze, silver, gold.',
    body: ['most market signals show up in a company\'s numbers after the fact. alternative data is the bet that you can see it earlier, in things like power demand or shipping.',
      'the floors are the pipeline. bronze is raw and untouched, silver is normalised, gold is a point-in-time feature store.',
      'every read goes through one function that only returns what was knowable on that day. there\'s no api to see the future.',
      'it\'s a skeleton with firm layer contracts and one working slice: posoco power demand.'],
    facts: [['working slice', 'power demand'], ['storage', 'minio + postgres'], ['rule', 'no lookahead']],
    links: [['read the write-up', '/projects/alt-data-platform-india'], ['source on github', gh('alt-data-platform-india')], ['a backtest that ignores costs is fiction', '/reflections/backtest-costs']]
  },
  rler: {
    kicker: 'rust · yew · sqlite', title: 'rler', sketch: 'rler-candles', blurb: 'a tower of candles, and a robot learning on one of them.',
    body: ['a workbench for teaching an agent to paper trade nse equities on 15-minute candles. more honestly, for teaching me how reinforcement learning behaves on noisy data.',
      'it does tabular q-learning, backtests, paper replay and walk-forward validation, and keeps its run history in sqlite. deep rl waits until the tabular case is honest.',
      'it\'s paper only. it places no broker orders and promises no profit. neither does the robot.'],
    facts: [['candles', '15 minutes'], ['works offline', 'yes, with sample data'], ['license', 'mit']],
    links: [['read the write-up', '/projects/rler'], ['source on github', gh('rler')]]
  },
  vmmanager: {
    kicker: 'c · gtk4 · libvirt', title: 'vmmanager', sketch: 'vm-boxes', blurb: 'boxes inside boxes inside a box.',
    body: ['a native desktop app for qemu/kvm virtual machines and incus/lxd containers, in one window. think proxmox, but as a compiled c binary on your desktop.',
      'i could have used electron. i wrote it in c on purpose, against libvirt and the incus rest api, to see where the complexity actually lives.',
      'it does the full lifecycle, snapshots, monitoring and console access. mostly it\'s a thin, honest layer over tools that do the heavy lifting.'],
    facts: [['language', 'c'], ['version', '2.0.0'], ['license', 'gpl-3.0']],
    links: [['read the write-up', '/projects/vmmanager'], ['source on github', gh('VnCmgr')], ['why i wrote it in c', '/reflections/vmmanager-in-c']]
  },
  logsutra: {
    kicker: 'rust · loki · postgres', title: 'logsutra', sketch: 'logsutra-funnel', blurb: 'a mill for logs. the other kind of logs.',
    body: ['raw log lines go in at the top. templates and fields come out at the front. it sits between the shippers and loki.',
      'it parses the header, masks the parts that change and mines templates with drain, one tree per format. a line that fits nothing takes a generic path. nothing is dropped for not parsing.',
      'we built it in a 24-hour hackathon, three of us. i wrote the core and the infrastructure. sai sri vathsa and vijay did the ai features and the web app.',
      'the live model client isn\'t connected yet, so those answers are canned for now.'],
    facts: [['grouping, apache', '1.000'], ['grouping, hadoop', '0.963'], ['grouping, openssh', '0.788']],
    links: [['read the write-up', '/projects/logsutra'], ['source on github', gh('logsutra')]]
  },
  library: {
    kicker: 'reflections and explainers', title: 'the library', sketch: 'reflections-notebook', blurb: 'everything i\'ve written, on lecterns.',
    body: ['notes from building things. some of them are unpolished, and that\'s intentional.', 'reflections are about what a project taught me. explainers answer one question each, with a worked example from something i built.', 'each lectern on the path holds one piece. walk up to one to open it.'],
    facts: [], links: []
  },
  'cs-archive': {
    kicker: 'html · json · web 1.0', title: 'cs archive', sketch: 'csarchive-box', blurb: 'an archive box with an old web page on top.',
    body: ['a free knowledge hub for computer science students and self-taught developers: 20+ curated categories, from roadmaps and courses to papers and security labs.',
      'it looks like the old web on purpose. the whole thing is a static site driven by json, with no backend.',
      'it reached version 3.0.0 and then i archived it. it stays up as a snapshot. i learned a lot by trying to fit all of cs into one place.'],
    facts: [['categories', '20+'], ['final version', '3.0.0'], ['typeface', 'ibm plex mono']],
    links: [['read the write-up', '/projects/cs-archive'], ['source on github', gh('cs-archive')]]
  },
  aisoul: {
    kicker: 'kotlin · jetpack compose · android', title: 'aisoul', sketch: 'aisoul-chat', blurb: 'a small quiet house with a phone in it.',
    body: ['a personal ai that lives on your phone. your ai, your keys, your files, your drive. no account and no backend.',
      'on first launch it interviews you, then writes down who it is and who you are as two plain text files. you edit both before anything starts.',
      'after a conversation it keeps what mattered as small files you can read and delete. anything beyond its basics needs your approval.'],
    facts: [['servers i run for it', '0'], ['keys', 'your own'], ['backup', 'encrypted, optional']],
    links: [['read the write-up', '/projects/aisoul'], ['about the app', '/projects/AiSoul/']]
  },
  dropbin: {
    kicker: 'cloudflare workers · r2 · node', title: 'dropbin', sketch: 'dropbin-terminal', blurb: 'a parcel depot shaped like its own lock.',
    body: ['upload a file, get a four-digit pin. anyone with the pin and the password can take it back out, in a browser or a terminal.',
      'that\'s the whole tool: upload and download. nothing lists what is stored, anywhere. the only number it tells you is how much room is left.',
      'one worker, one bucket, no database. folders are zipped on your machine first, because a free worker gets ten milliseconds a request.'],
    facts: [['four-digit pins', '9000'], ['runtime dependencies', '0'], ['license', 'mit']],
    links: [['read the write-up', '/projects/dropbin'], ['dropbin.dharun.dev', 'https://dropbin.dharun.dev'], ['source on github', gh('dropbin')]]
  },
  termcall: {
    kicker: 'go · webrtc · cloudflare workers', title: 'termcall', sketch: 'termcall-phone', blurb: 'a lighthouse with a face made of characters.',
    body: ['chat rooms and video calls that live in the terminal. a terminal is a grid of characters and a webcam frame is a grid of pixels, so the video is characters.',
      'chat goes through a durable object. video goes straight between terminals, at about 1.5 kb a frame.',
      'a video call stops at four people. everyone connects to everyone, and a fifth would make it worse for the four already there.',
      'it\'s one go binary, and ffmpeg rides along inside.'],
    facts: [['chat room', 'up to 10 people'], ['video call', 'up to 4'], ['render modes', 'blocks, ascii, braille']],
    links: [['read the write-up', '/projects/termcall'], ['call.dharun.dev', 'https://call.dharun.dev'], ['source on github', gh('termcall')]]
  },
  contact: {
    kicker: 'the post hut', title: 'write to me', sketch: 'contact-envelope', blurb: 'a letterbox. it works.',
    body: ['write to me about backend or infrastructure work, open-source collaboration, a freelance project, or just to say hello.', 'email is the best way. i usually reply within 24 to 48 hours.'],
    facts: [['email', 'me@dharun.dev'], ['also', 'dharun.dak@gmail.com'], ['where', 'india, utc+5:30']],
    links: [['write an email', 'mailto:me@dharun.dev'], ['github', 'https://github.com/dharunashokkumar'], ['linkedin', 'https://linkedin.com/in/dharunashokkumar'], ['the contact page', '/contact']]
  }
};
const WRITING = [
  ['ham radio', 'zero to vu36da: how i got a ham radio licence in india in ten days', '2026.11 · amateur radio', '/reflections/ham-radio-licence-india', 'ham-radio', 'i got the admit card four days before the exam, and passed the asoc restricted exam at wms jalandhar. the crash plan, every score, and the traps that nearly got me.'],
  ['home server', 'a home server that runs without me', '2026.10 · homelab, proxmox', '/reflections/home-server', 'home-server', 'seventeen days before leaving for college, i built a proxmox box that survives power cuts with no ups and watches itself. the build, the mistakes, and a seven-minute video.'],
  ['mumbai', 'lfx and a trip to mumbai i didn\'t pay for', '2026.06 · lfx, open source', '/reflections/lfx-mumbai-2026', 'lfx-suitcase', 'lfx funded my travel to the linux foundation open source summit 2026 in mumbai. three days in a room of people who build infrastructure, and what it taught me about open source.'],
  ['clearing', 'why i built a clearing engine i\'ll probably never run in production', '2026.05 · rust, settlement', '/reflections/clearing-engine', 'clearing-scale', 'i kept reading "the clearing house novates the trade" and realising i didn\'t actually understand it. so i built one. the correctness requirements shaped the code more than the finance did.'],
  ['costs', 'a backtest that ignores costs is fiction', '2026.05 · backtesting', '/reflections/backtest-costs', 'backtest-receipt', 'the first version of every backtest i wrote was a lie. adding the indian cost model quietly killed a lot of "strategies". good. they were never alive.'],
  ['rust', 'rust keeps making me slower, and that\'s the point', '2026.05 · rust, design', '/reflections/rust-slower', 'rust-stopwatch', 'rust does not let me lie to it. it\'s the closest thing i have to a senior engineer reading over my shoulder, and it changed how i scope work.'],
  ['in public', 'building in public, even the unfinished and the archived', '2026.04 · open source', '/reflections/building-in-public', 'public-window', 'a fair bit of what\'s on my site isn\'t finished. i\'d rather show the workshop than the showroom.'],
  ['c, on purpose', 'i wrote a vm manager in c on purpose', '2026.03 · c, gtk4', '/reflections/vmmanager-in-c', 'vm-boxes', 'i could have built vmmanager in an afternoon with electron. instead i wrote it in c, because the hard path is where you learn where the complexity actually lives.'],
  ['explainer', 'how to run a public service from a home server', '2026.11 · explainer', '/explainers/home-server-public-service', 'tunnel-path', 'don\'t open ports. run an outbound tunnel, then design for the house: a changing address, power cuts, a forgetful router, and nobody there to press a button.']
];
INFO.library.links = [['all reflections', '/reflections'], ['all explainers', '/explainers']]; INFO.library.facts = WRITING.map((w) => [w[2].slice(0, 7), w[1]]);

export default function install(G) {
  const S = G.scene; G.landmarks = G.landmarks || [];
  const openInfo = (id) => { const o = INFO[id]; G.ui.panel({ kicker: o.kicker, title: o.title, body: o.body, facts: o.facts, sketch: '/img/sketch/' + o.sketch + '.svg', links: o.links.map(([label, href], i) => ({ label, href, primary: i === 0 })) }); };
  const openPost = (w) => G.ui.panel({ kicker: w[2], title: w[1], body: [w[5]], sketch: '/img/sketch/' + w[4] + '.svg', links: [{ label: 'read it', href: w[3], primary: true }, { label: w[0] === 'explainer' ? 'all explainers' : 'all reflections', href: w[0] === 'explainer' ? '/explainers' : '/reflections' }] });

  /* local point of a placed group, in the world */
  const at = (g, x, z) => { const c = Math.cos(g.ry), s = Math.sin(g.ry); return { x: g.x + x * c + z * s, z: g.z - x * s + z * c }; };
  const site = (x, z, yaw, build) => { const g = new G.Group(x, GY, z, yaw); build(g); S.addStatic(g); return g; };
  const moving = (g, cull = 14) => { const d = new G.Group(g.x, g.y, g.z, g.ry); d.cull = cull; S.add(d); return d; };
  const light = (g, x, y, z, r, i, c = '#ffcf8a') => { const p = at(g, x, z), l = { x: p.x, y: g.y + y, z: p.z, r, i, c }; S.lights.push(l); return l; };
  function spot(id, g, x, z, y = 0, r = 2.8, label) {
    const o = INFO[id], p = at(g, x, z), panel = () => openInfo(id);
    G.addInteract({ x: p.x, y: GY + y, z: p.z, r, label: label || 'read about ' + o.title, use: panel });
    G.landmarks.push({ id, name: o.title, x: p.x, z: p.z, y: GY + y, blurb: o.blurb, href: o.links[0][1], panel });
  }

  /* ---- small parts everything is made of ---------------------------------------- */
  /* a collider with nothing to look at. centre x,z and full size, heights above the pad */
  const hit = (g, x, z, w, d, y0, y1, ry = 0) => g.box(.01, .01, .01, WOOD, x, y1 - .1, z, { ry, solid: { hw: w / 2, hd: d / 2, y0: GY + y0, y1: GY + y1 } });
  /* a wall that stands on a stone plinth and ends in a moulding */
  function body(g, w, h, d, x, y, z, c, mat, o = {}) {
    g.box(w, h, d, c, x, y + h / 2, z, { mat, solid: o.solid ?? true }); if (o.plinth) g.part('vplin', w + .24, o.ph || .6, d + .24, o.plinth, x, y + (o.ph || .6) / 2, z, ST);
    if (o.cap) g.part('vcor', w + (o.out || .7), o.ch || .46, d + (o.out || .7), o.cap, x, y + h - .06, z, CO); if (o.band) for (const k of [].concat(o.band)) g.part('vcor', w + .3, .22, d + .3, o.trim || o.cap || STONE2, x, y + k, z, CO);
    if (o.quoin) for (const s of [-1, 1]) for (let i = 0, k = y + .75; k < y + h - .5; k += .46, i++) { const l = i % 2 ? .62 : .4; g.box(l, .42, .1, o.quoin, x + s * (w / 2 - l / 2 + .04), k, z + d / 2 + .01, CO); }
  }
  /* a sash window: glass, a frame with bars, a sill, and a lintel or an arch of cut stone */
  function win(g, x, y, z, w, h, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), t = o.trim || CREAM, W = w + .22, H = h + .22, s = o.stone || STONE2, gl = o.dark ? 0 : .9;
    if (o.arch) { const a = .487 * H; q.part('varchp', W, H, .05, PANE, 0, 0, .02, { mat: 'glass', glow: gl }); q.part('varch', W, H, .17, t, 0, 0, .075, PT); q.part('varc', W * 1.28, a, .16, s, 0, .12 * H + a / 2, .05, CO); }
    else { q.box(W - .06, H - .06, .05, PANE, 0, 0, .02, { mat: 'glass', glow: gl }); q.part(w > h * 1.3 ? 'vwide' : 'vwin', W, H, .17, t, 0, 0, .075, PT); if (!o.hood && !o.plain) q.box(W + .3, .2, .12, s, 0, H / 2 + .1, .05, CO); }
    q.box(W + .28, .09, .27, s, 0, -H / 2 - .045, .11, CO);
    if (o.shut) for (const k of [-1, 1]) q.part('vshut', w * .5 + .06, H, .07, o.shut, k * (W / 2 + w * .25 + .06), 0, .055, PT);
    if (o.flowers) { q.box(W - .05, .24, .26, WOOD2, 0, -H / 2 - .24, .24, WD); flowers(q, 0, -H / 2 - .15, .26, W - .2, .1, Math.max(2, Math.round(w * 2.6)), .42); }
    if (o.hood) { q.part('vcor', W + .5, .2, .5, s, 0, H / 2 + .16, .08, CO); for (const k of [-1, 1]) q.box(.1, .24, .16, s, k * (W / 2 + .06), H / 2, .1, CO); }
  }
  /* panelled doors in a case, a light over the door and a lantern beside it */
  function door(g, x, y, z, w, h, c, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), t = o.trim || CREAM, n = w > 1.5 ? 2 : 1, H = h * .8; q.part('vcase', w / .76, h / .9, .3, t, 0, h / .9 / 2, .09, PT); q.box(w + .04, h + .02, .06, DARK, 0, h / 2, .02, PT);
    for (let i = 0; i < n; i++) { q.part('vdoor', w / n - .02, H, .13, c, (i - (n - 1) / 2) * w / n, H / 2 + .02, .09, PT); q.sphere(.055, BRASS, n === 2 ? (i ? .1 : -.1) : w * .37, h * .4, .2, MT); }
    q.box(w, .07, .12, t, 0, H + .05, .1, PT); q.box(w - .04, h - H - .1, .05, PANE, 0, (h + H) / 2 + .04, .06, { mat: 'glass', glow: .9 }); for (let i = 1; i < 4; i++) q.box(.03, h - H - .1, .05, t, -w / 2 + w * i / 4, (h + H) / 2 + .04, .09, PT); q.box(w + .44, .1, .5, STONE2, 0, .03, .36, CO);
    if (!o.bare) wall(q, w / 2 + .5, h * .82, .05);
  }
  /* a lantern on a wall bracket */
  function wall(g, x, y, z, ry = 0) { const q = g.group(x, y, z, ry); q.part('vbrac', .3, .3, .045, IRON, .0, .1, .17, { ry: -PI / 2, mat: 'paint' }); q.part('vlamp', .19, .25, .19, '#ffd28a', 0, -.05, .28, { mat: 'paint', glow: 1, e: .1 }); q.part('vcap', .27, .2, .27, IRON, 0, .16, .28, PT); }
  function sign(g, str, x, y, z, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), t = q.text(str, { size: o.size || .5, px: o.px || 40, color: o.color || INK, z: .085, glow: o.glow ?? .35, pad: .1 });
    const w = (o.w || t.w + .3), h = (o.h || t.h + .16); if (!o.flat) { q.box(w + .16, h + .16, .1, o.edge || WOOD2, 0, 0, 0, WD); q.box(w, h, .12, o.bg || CREAM, 0, 0, .015, PT); q.box(w + .26, .07, .2, o.edge || WOOD2, 0, h / 2 + .11, .02, WD); } return q;
  }
  /* a tiled roof: courses that lap, a ridge, boards at the ends, gutters and pipes */
  function gable(g, w, h, d, x, y, z, c, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + (o.eave ?? .55), n = o.n || Math.max(3, Math.round(L / .62)), co = Math.cos(a), si = Math.sin(a), W = w + (o.over ?? .7), wood = o.trim || CREAM;
    q.prism(w, h, d, o.wall || CREAM, 0, h / 2, 0, M(o.wm || 'plaster'));
    for (const s of [1, -1]) {
      if (o.metal) { q.box(W, .09, L, c, 0, h - L / 2 * si + .07 * co, s * (L / 2 * co + .07 * si), { rx: s * a, mat: 'metal' }); for (let i = 0, m = Math.round(W / .8); i <= m; i++) q.box(.05, .1, L, shade(c, .94), -W / 2 + .04 + i * (W - .08) / m, h - L / 2 * si + .14 * co, s * (L / 2 * co + .14 * si), { rx: s * a, mat: 'metal' }); }
      else for (let i = 0; i < n; i++) { const t = (i + .5) / n * L, off = .1 + (i % 2) * .008; q.box(W, .12, L / n + .12, shade(c, .9 + R() * .16), 0, h - t * si + off * co, s * (t * co + off * si), { rx: s * (a - .07), mat: 'tiles' }); }
      for (const e of [-1, 1]) q.box(.07, .26, L + .08, wood, e * (W / 2 + .01), h - L / 2 * si - .03, s * (L / 2 * co), { rx: s * a, mat: 'paint' });
      const gy = h - L * si - .02, gz = s * (L * co + .09); if (o.gutter !== false) { q.part('vgut', W, .13, .19, o.pipe || '#8c8a80', 0, gy, gz, PT); q.cyl(.05, y + gy - .1 - (o.down || 0), o.pipe || '#8c8a80', (o.px ?? 1) * (w / 2 - .12) * s, gy - (y + gy - .1 - (o.down || 0)) / 2, s * (d / 2 + .08), PT); q.box(.07, .07, L * co - d / 2 + .1, o.pipe || '#8c8a80', (o.px ?? 1) * (w / 2 - .12) * s, gy - .05, s * (d / 2 + .06 + (L * co - d / 2) / 2), PT); }
    }
    q.cyl(.13, W + .1, shade(c, .84), 0, h + .13, 0, { rz: PI / 2, mat: o.metal ? 'metal' : 'concrete' }); return q;
  }
  function chimney(g, x, y, z, h, c = BRICK) { g.box(.8, h, .7, c, x, y + h / 2, z, BR); g.part('vcor', 1.08, .3, .98, c, x, y + h, z, BR); for (const s of [-1, 1]) g.part('cylvase', .26, .42, .26, ROOF, x + s * .18, y + h + .34, z, CO); }
  function planter(g, x, z, w = 1.6, ry = 0, c = WOOD) { const q = g.group(x, 0, z, ry); q.part('vslat', w, .46, .1, c, 0, .27, .27, WD); q.part('vslat', w, .46, .1, c, 0, .27, -.27, { mat: 'wood', ry: PI }); q.box(w - .06, .42, .5, shade(c, .8), 0, .24, 0, { mat: 'wood', solid: true }); q.box(w - .1, .03, .46, '#5f4a38', 0, .46, 0, M('soil')); for (const s of [-1, 1]) q.box(.08, .52, .62, WOOD2, s * w / 2, .27, 0, WD); flowers(q, 0, .46, 0, w - .2, .3, Math.round(w * 3.4), .52); }
  function bench(g, x, z, ry = 0) { const q = benchModel(g, x, 0, z, ry, 1.9); hit(q, 0, 0, 1.7, .4, 0, .5); }
  function lamp(g, x, z, lit, h = 3.4) { g.cyl(.3, .14, STONE, x, .07, z, ST); lampModel(g, x, .06, z, h); if (lit) light(g, x, h, z, 13, 1.7); }
  /* trunk, limbs, and leaves where the limbs end */
  function limb(q, x0, y0, z0, x1, y1, z1, r, c, shape = 'limb') { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz); q.part(shape, r * 2, L * 1.05, r * 2, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { ry: Math.atan2(dx, dz), rx: Math.acos(Math.max(-1, Math.min(1, dy / L))), mat: 'bark' }); }
  function tree(g, x, z, s = 1, pic = 'broad') {
    const q = g.group(x, -.05, z, rr(0, 6)), pal = pic === 'blossom' ? pick([['#e8a07c', '#f0bd96'], ['#c884b8', '#dba4cc']]) : [pick(LEAF), pick(LEAF)], lf = (w, h, a, b, e) => q.part('leaf', w, h, w, pick(pal), a, b, e, { sway: .03, ry: rr(0, 6), rx: rr(-.3, .3), leaf: pic }), top = 2.3 * s; q.scale = 1; g.cyl(.02, 2.3 * s, '#94775c', x, 1.1 * s, z, { mat: 'bark', solid: { r: .24 * s } });
    limb(q, 0, 0, 0, .1, top * .6, .05, .19 * s, '#94775c', 'trunk'); limb(q, .1, top * .55, .05, .05, top * 1.1, 0, .15 * s, '#94775c');
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + rr(-.3, .3), l = 1.3 * s * rr(.8, 1.1), ex = Math.sin(a) * l, ez = Math.cos(a) * l, ey = top + s * rr(.4, 1.2); limb(q, .05, top * .98, 0, ex, ey, ez, .07 * s, '#94775c'); lf(1.6 * s, 1.15 * s, ex, ey + .1, ez); lf(.95 * s, .75 * s, ex * 1.3, ey - .3 * s, ez * 1.3); } lf(1.9 * s, 1.4 * s, 0, top + 1.55 * s, 0); lf(1.6 * s, 1.1 * s, .1, top + .8 * s, -.1);
  }
  function bush(g, x, z, s = 1) { const c = pick(LEAF); for (let i = 0; i < 3; i++) g.part('leaf', rr(1, 1.35) * s, rr(.85, 1.1) * s, rr(1, 1.35) * s, i ? c : pick(LEAF), x + Math.sin(i * 2.1) * .36 * s, .34 * s, z + Math.cos(i * 2.1) * .36 * s, { sway: .02, ry: rr(0, 6) }); if (R() < .6) g.part('leaf', .9 * s, .7 * s, .9 * s, pick(['#e8a07c', '#c884b8', '#f0ead8']), x + .1, .5 * s, z + .15, { sway: .02, leaf: 'blossom' }); }
  /* a picket fence */
  function fence(g, x0, z0, x1, z1, c = '#e9e0cd') { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / .3)), a = Math.atan2(-(z1 - z0), x1 - x0), q = g.group(x0, 0, z0, a); for (let i = 0; i <= n; i++) q.part('vpick', .1, .86 + Math.sin(i * 9) * .02, .035, c, L * i / n, .46, .02, { mat: 'paint', rz: Math.sin(i * 5) * .015 }); for (const y of [.26, .62]) q.box(L, .07, .05, shade(c, .92), L / 2, y, -.03, PT); hit(q, L / 2, 0, L, .12, 0, .85); }
  /* stone flags of different lengths on a bed of sand */
  function paving(g, x0, x1, z0, z1, s = 1.5, cs = ['#d6cab2', '#ccbfa6', '#dfd4bd', '#c4b8a1']) { g.box(x1 - x0 + .1, .1, z1 - z0 + .1, '#a89c86', (x0 + x1) / 2, -.025, (z0 + z1) / 2, M('sand')); for (let z = z0; z < z1 - .1; z += s) { let x = x0; while (x < x1 - .05) { let l = s * rr(.8, 1.75); if (x1 - x - l < s * .6) l = x1 - x; const d = Math.min(s, z1 - z); g.box(l - .035, .12, d - .035, pick(cs), x + l / 2, .015 + R() * .014, z + d / 2, CO); x += l; } } }
  function bunting(g, a, b, n = 11) { flags(g, ...a, ...b, Math.hypot(b[0] - a[0], b[2] - a[2]) * .1, { step: Math.hypot(b[0] - a[0], b[2] - a[2]) / n, colors: [BLUE, PEACH, YELLOW, GREEN, RED] }); }
  function books(g, x, y, z, w, h, o = {}) { let p = 0; const cs = o.c || ['#7d3b32', '#35566b', '#4c6847', '#b08a3e', '#5f4d78', '#8a6a4a', '#d8cbb0']; while (p < w - .1) { const t = Math.min(rr(.13, .3), w - p), H = h * rr(.68, .96); g.box(t - .015, H, o.d || .34, shade(pick(cs), rr(.86, 1.05)), x - w / 2 + p + t / 2, y + H / 2, z, { mat: 'fabric', rz: R() < .08 ? .08 : 0 }); p += t; } }
  function shelf(g, x, y, z, w, h, rows, o) { const f = o && o.frame || WOOD2; g.box(w, h, .3, '#3f342b', x, y + h / 2, z, WD); for (const s of [-1, 1]) g.box(.1, h + .1, .56, f, x + s * (w / 2 + .04), y + h / 2, z + .13, WD); for (let i = 0; i <= rows; i++) { const H = h / rows; g.box(w + .18, .07, .56, f, x, y + i * H, z + .13, WD); if (i < rows) books(g, x, y + i * H + .035, z + .27, w - .1, H - .1, { ...o, d: .26 }); } }
  const legs = (g, w, d, h, t, c, x, y, z, o = WD) => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(t, h, t, c, x + a * w / 2, y + h / 2, z + b * d / 2, o); };
  /* an iron balcony: slab, brackets, rail. sits on a wall that faces +z */
  function balcony(g, x, y, z, w, d = .7) { g.box(w, .1, d, STONE2, x, y, z + d / 2, CO); g.part('vrail', w, .8, .05, IRON, x, y + .45, z + d - .03, PT); for (const s of [-1, 1]) { g.part('vrail', d, .8, .05, IRON, x + s * (w / 2 - .02), y + .45, z + d / 2, { ry: PI / 2, mat: 'paint' }); g.part('vbrac', d * .8, .5, .1, IRON, x + s * (w / 2 - .2), y - .3, z + d * .42, { ry: -PI / 2, mat: 'paint' }); } }

  const near = (d, r = 70) => (G.player.x - d.x) ** 2 + (G.player.z - d.z) ** 2 < r * r;

  workshops(); library(); harbour();

  /* ================================================================ the workshops == */
  function workshops() {
    const P = G.terrain.PLACES.workshops, cx = P.x, cz = P.z;
    site(cx, cz, 0, (g) => {                                  // the street itself: brick down the middle, flags at the sides
      paving(g, -5.4, -2.3, -15.6, 15.6, 1.1); paving(g, 2.3, 5.5, -15.6, 15.6, 1.1); g.box(4.2, .1, 31.2, '#b98a72', 0, .01, 0, BR); for (const s of [-1, 1]) g.box(.26, .1, 31.2, '#b7ab96', s * 2.2, .025, 0, CO);
      for (let i = 0; i < 5; i++) g.cyl(.3, .03, '#6b655d', 0, .055, -12 + i * 6, MT);
      for (let i = 0; i < 7; i++) g.part('rock' + i % 3, rr(.8, 1.1), .2, rr(.7, 1), '#cbbfa9', -14.4 + i * 1.35, .02, -14.2 + Math.sin(i) * .5 + i * .25, { ry: rr(0, 6), mat: 'stone' });   // stepping stones from the plaza
      for (const s of [-1, 1]) { g.cyl(.2, 4.5, WOOD2, s * 5.2, 2.4, -15.3, { mat: 'bark', solid: true }); g.part('vplin', .8, .5, .8, STONE, s * 5.2, .25, -15.3, ST); g.part('vbrac', 1.1, 1, .16, WOOD2, s * 4.65, 3.85, -15.3, { ry: s > 0 ? PI : 0, mat: 'wood' }); lampModel(g, s * 5.2, 4.66, -15.3, .5, { arm: false }); }
      g.cyl(.17, 11.4, WOOD2, 0, 4.5, -15.3, { rz: PI / 2, mat: 'bark' }); sign(g, 'the workshops', 0, 5.2, -15.34, { size: .74, ry: PI, bg: '#e3c376' }); sign(g, 'the workshops', 0, 5.2, -15.26, { size: .74, bg: '#e3c376' });
      lamp(g, -4.4, -11.2, true); lamp(g, 4.5, -4.8, false); lamp(g, -4.4, 5.9, true); lamp(g, 4.5, 14.9, true);
      bunting(g, [-5.2, 4.4, -3.2], [5.4, 4.6, -5.2]); bunting(g, [-5.2, 4.8, 6.4], [5.4, 4.2, 5.2]);
      // a table of half-finished things in the middle of the street
      g.box(3, .1, 1.3, WOOD, -.2, .95, 1, { mat: 'planks', solid: true }); legs(g, 2.6, .9, .9, .11, WOOD2, -.2, 0, 1); g.box(2.6, .08, .08, WOOD2, -.2, .3, 1, WD); crate(g, -1.1, 1, 1, .42, .3, BLUE, false); g.box(.8, .012, .5, '#f2ead6', .1, 1.01, 1.1, { ry: .2, mat: 'flat' }); g.box(.5, .012, .4, '#e6cf8d', .3, 1.02, .9, { ry: -.3, mat: 'flat' }); g.part('cylvase', .22, .26, .22, PEACH, .85, 1.13, 1.2, CO); for (let i = 0; i < 3; i++) g.cyl(.012, .34, [RED, BLUE, YELLOW][i], .85 + (i - 1) * .04, 1.36, 1.2, { rz: (i - 1) * -.2, rx: i * .1, mat: 'paint' });
      crate(g, -1.9, .05, 2, .55, .4, PURPLE); crate(g, 1.6, .05, .2, .5, .1, GREEN); parcel(g, .4, .06, 1.3, .5, .34, .4, .3); for (const [x, z] of [[-.9, 2.1], [.7, -.2]]) { g.cyl(.2, .06, WOOD, x, .56, z, WD); for (let i = 0; i < 3; i++) g.cyl(.022, .56, IRON, x + Math.sin(i * 2.1) * .14, .29, z + Math.cos(i * 2.1) * .14, { rx: Math.cos(i * 2.1) * -.16, rz: Math.sin(i * 2.1) * .16, mat: 'metal' }); }
      planter(g, -4.7, -9, 1.5, PI / 2); planter(g, 4.9, 5.3, 1.4, 0); bench(g, 4.6, -5.9, -PI / 2 - .1); pot(g, -4.9, .05, -1.4, .9, 'bush'); pot(g, 5, .05, 10.2, .8, 'flower');
      tree(g, -13.4, -12.9, .9); bush(g, -11.5, -13.2, .9); bush(g, -15, -11.7, 1); bush(g, 15.2, -4.8, .9); bush(g, 15.2, 5.1, 1); bush(g, -14.9, -2.9, .9); bush(g, -14.9, 6.9, .8);
    });

    /* open clearing engine: a clearing house. the scale tips when a trade arrives and settles back to zero */
    const ce = site(cx + 10, cz - 10.4, -PI / 2, (g) => {
      const W = LIME, T = '#e2cfa8'; g.box(9.6, .5, 8.8, STONE, 0, .25, 0, { mat: 'concrete', solid: true }); g.box(6.4, .26, 1, STONE2, 0, .13, 4.7, { mat: 'concrete', solid: true }); g.box(9.8, .1, 9, STONE2, 0, .46, 0, CO);
      body(g, 8.3, 5, 5.9, 0, .5, -1.2, W, 'concrete', { plinth: STONE, ph: .8, band: 3.75, trim: T }); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.box(.05, .03, 5.92, '#b9a684', s * 4.14, 1.7 + k * .62, -1.2, CO);
      for (const x of [-3.7, -1.55, 1.55, 3.7]) { g.box(1.1, .2, 1.1, STONE2, x, .6, 3.5, CO); g.part('cylcol', 1.02, 4.75, 1.02, W, x, 3.07, 3.5, { mat: 'concrete', solid: { r: .42 } }); }
      g.box(9.1, .92, 8.3, W, 0, 5.9, 0, CO); g.part('vcor', 9.9, .42, 9.1, T, 0, 6.5, 0, CO); g.part('vdent', 9.1, .16, .2, T, 0, 6.24, 4.2, CO); sign(g, 'open clearing engine', 0, 5.86, 4.1, { size: .56, flat: true, glow: .5 });
      gable(g, 8.3, 1.9, 9.2, 0, 6.66, 0, VERD, { ry: PI / 2, wall: '#e6d3ad', over: .5, eave: .5, metal: true, trim: T, gutter: false }); g.cyl(.66, .12, BRASS, 0, 7.42, 4.62, { rx: PI / 2, mat: 'metal' }); g.part('vtorus', 1.5, 1.5, .14, T, 0, 7.42, 4.66, CO); g.text('= 0', { size: .42, px: 40, x: 0, y: 7.42, z: 4.7 });
      door(g, 0, .5, 1.76, 1.8, 3, '#3f6173', { trim: '#e9dcc0' }); win(g, -2.7, 2.7, 1.76, 1.05, 2, { arch: true }); win(g, 2.7, 2.7, 1.76, 1.05, 2, { arch: true });
      for (const s of [-1, 1]) for (const z of [-3, -1.2, .6]) win(g, s * 4.16, 2.75, z, .95, 2, { ry: s * PI / 2, arch: true }); for (const x of [-2.6, 0, 2.6]) win(g, x, 2.75, -4.16, .95, 2, { ry: PI, arch: true });
      g.part('vcor', 3, 1.3, 3, STONE2, 0, 8.5, -.6, CO); g.box(2, .7, 2, STONE, 0, 9.2, -.6, CO); g.part('cylpost', 1.1, 3.9, 1.1, BRASS, 0, 11.4, -.6, MT); g.part('vcap', .5, .7, .5, BRASS, 0, 13.6, -.6, MT);
      ['a', 'b', 'c'].forEach((t, i) => { const x = [-4.2, 3.9, 4.6][i], z = [4.85, 4.9, 4.9][i]; crate(g, x, 0, z, .62, i * .2 - .1, [BLUE, PEACH, GREEN][i]); g.box(.34, .34, .02, CREAM, x + Math.sin(i * .2 - .1) * .32, .33, z + Math.cos(i * .2 - .1) * .32, { ry: i * .2 - .1, mat: 'paint' }); g.text(t, { size: .3, px: 40, x: x + Math.sin(i * .2 - .1) * .335, y: .34, z: z + Math.cos(i * .2 - .1) * .335, ry: i * .2 - .1 }); });
      for (const s of [-1, 1]) pot(g, s * 2.6, .5, 3.7, .8, 'bush', '#d8c8a8');
    });
    spot('open-clearing-engine', ce, 0, 5, 0, 3); light(ce, 0, 4, 4.4, 9, 1.1);
    const sc = moving(ce, 9); sc.y = GY + 12.9; const off = at(ce, 0, -.6); sc.x = off.x; sc.z = off.z;
    const beam = sc.group(0, 0, 0); for (const s of [-1, 1]) beam.cone(.2, 3.6, BRASS, s * 1.8, 0, 0, { rz: s * -PI / 2, mat: 'metal' }); beam.sphere(.34, BRASS, 0, 0, 0, MT); beam.cyl(.12, .8, BRASS, 0, 0, 0, { rx: PI / 2, mat: 'metal' }); const pans = [];
    for (const s of [-1, 1]) { const p = beam.group(s * 3.5, 0, 0); beam.sphere(.14, BRASS, s * 3.5, 0, 0, MT); for (let i = 0; i < 3; i++) { const a = i * 2.094, e = p.group(0, 0, 0, a); e.cyl(.02, 2.35, '#8c7a50', 0, -1.12, .5, { rx: -.43, mat: 'metal' }); } p.part('vdome', 2.1, .42, 2.1, BRASS, 0, -2.36, 0, { rx: PI, mat: 'metal' }); p.part('vtorus', 2.14, 2.14, .1, shade(BRASS, .9), 0, -2.16, 0, { rx: PI / 2, mat: 'metal' });
      if (s < 0) { for (const [x, y, z, k, c, a] of [[-.4, -1.9, .1, .56, BLUE, .2], [.35, -1.92, -.1, .52, PEACH, 0], [0, -1.4, 0, .44, GREEN, .5]]) p.part('vcrate', k, k, k, c, x, y, z, { ry: a, mat: 'wood' }); } else { p.cyl(.46, .8, BRASS, 0, -1.8, 0, MT); p.cyl(.2, .16, BRASS, 0, -1.34, 0, MT); p.sphere(.17, BRASS, 0, -1.18, 0, MT); } pans.push(p); }

    /* indie market analyst: a market stall, with an observatory for looking closely */
    const im = site(cx + 9.6, cz + .1, -PI / 2, (g) => {
      const W = '#e2b489', T = '#ecdfc4', V = '#85719c'; g.box(8, .24, 7.6, STONE, 0, .12, -.1, { mat: 'concrete', solid: true });
      body(g, 7.4, 4.3, 5.8, 0, .2, -.9, W, 'plaster', { plinth: STONE, cap: T, quoin: T }); for (const s of [-1, 1]) g.part('vrail', 5.8, .7, .08, '#4f6a5c', s * 3.75, 5, -.9, { ry: PI / 2, mat: 'paint' }); for (const z of [-3.75, 1.95]) g.part('vrail', 7.5, .7, .08, '#4f6a5c', 0, 5, z, PT);
      sign(g, 'indie market analyst', 0, 5.05, 2.2, { size: .5, edge: V });
      for (let i = 0; i < 9; i++) g.part('vawn', .85, 1.1, 2.1, i % 2 ? '#efe4cd' : V, -3.4 + i * .85, 3.35, 3.0, FB); for (const s of [-1, 1]) { g.cyl(.045, 3, IRON, s * 3.7, 1.6, 3.95, { mat: 'paint', solid: true }); g.sphere(.08, BRASS, s * 3.7, 3.12, 3.95, MT); } g.box(7.6, .05, .05, IRON, 0, 3.05, 3.95, PT);
      // the counter: trays of candles, by the kilo
      g.box(4.7, 1, .9, WOOD, -1.2, .74, 3, { mat: 'planks', solid: true }); g.box(4.95, .09, 1.2, '#8a5d38', -1.2, 1.29, 3, WD); g.box(4.8, .12, 1, WOOD2, -1.2, .3, 3, WD);
      for (let i = 0; i < 4; i++) { const x = -2.9 + i * 1.14; g.box(.95, .16, .8, WOOD, x, 1.44, 3, { rx: .14, mat: 'wood' }); g.box(.85, .05, .7, '#5b4a38', x, 1.52, 3.0, { rx: .14, mat: 'fabric' }); for (let k = 0; k < 6; k++) { const h = rr(.22, .5), c = pick(['#7fae72', '#c9654f']), z = 3 + rr(-.2, .2), X = x - .34 + k * .136; g.cyl(.052, h, c, X, 1.54 + h / 2, z, PT); g.cyl(.01, h + .18, '#4a4038', X, 1.54 + h / 2, z, FB); } }
      door(g, 2.6, .24, 2.01, 1.3, 2.6, V, { bare: true }); win(g, -1.3, 2.5, 2.01, 3.4, 1.1, { trim: T, plain: true });
      for (const s of [-1, 1]) { win(g, s * 3.71, 2.4, -.2, 1.1, 1.5, { ry: s * PI / 2, shut: V, flowers: true }); win(g, s * 3.71, 2.4, -2.6, .8, 1.5, { ry: s * PI / 2 }); }
      win(g, -1.8, 2.5, -3.81, 1.1, 1.5, { ry: PI, shut: V }); win(g, 1.8, 2.5, -3.81, 1.1, 1.5, { ry: PI, shut: V });
      // the observatory
      g.cyl(2.75, 2.1, T, 0, 5.6, -1.1, PS); g.cyl(2.92, .2, STONE2, 0, 4.66, -1.1, CO); g.cyl(2.95, .22, STONE2, 0, 6.7, -1.1, CO); g.cyl(2.82, .12, STONE2, 0, 6.5, -1.1, CO); g.part('vdome', 5.5, 2.7, 5.5, VERD, 0, 8.12, -1.1, MT); g.part('vribs', 5.52, 2.72, 5.52, '#7ea592', 0, 8.12, -1.1, MT); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + .39; win(g, Math.sin(a) * 2.7, 5.62, -1.1 + Math.cos(a) * 2.7, .62, 1.2, { ry: a, arch: true }); }
      g.cyl(.7, .2, IRON, 0, 9.42, -1.1, MT); g.part('cylpost', .5, .95, .5, BRASS, 0, 9.85, -1.1, MT);
      // a chart on an easel, because every stall has a board
      const e = g.group(4.25, 0, 4.5, -.35); for (const s of [-1, 1]) e.cyl(.04, 1.95, WOOD2, s * .6, .95, 0, { rx: -.1, mat: 'wood' }); e.cyl(.04, 1.9, WOOD2, 0, .9, -.45, { rx: .3, mat: 'wood' }); hit(e, 0, 0, 1.4, .2, 0, 1.9); e.box(1.74, 1.24, .07, WOOD2, 0, 1.35, 0, { rx: -.1, mat: 'wood' });
      e.paint(256, 176, (c, w, h) => { c.fillStyle = '#fbf7ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ddd5c4'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(0, h * i / 5); c.lineTo(w, h * i / 5); c.stroke(); } const q = rng(9); let y = 120; for (let i = 0; i < 13; i++) { const n = Math.max(24, Math.min(150, y - 5 + (q() - .5) * 52)), x = 16 + i * 18; c.strokeStyle = INK; c.beginPath(); c.moveTo(x + 5, Math.min(y, n) - 12); c.lineTo(x + 5, Math.max(y, n) + 10); c.stroke(); c.fillStyle = n < y ? '#9ccb88' : '#dc9f8e'; c.fillRect(x, Math.min(y, n), 11, Math.abs(y - n) + 3); c.strokeRect(x, Math.min(y, n), 11, Math.abs(y - n) + 3); y = n; } }, { w: 1.55, h: 1.06, y: 1.35, z: .06, rx: -.1 });
    });
    spot('indie-market-analyst', im, 2.4, 3.6, 0, 2.6); light(im, -1, 2.7, 3.4, 8, 1.1);
    const lens = moving(im, 9); { const p = at(im, 0, -1.1); lens.at(p.x, GY + 10.2, p.z, im.ry); }
    lens.part('cylpost', .5, 2.2, .5, WOOD2, 0, 1, 0, WD); lens.cyl(.2, .5, BRASS, 0, 2, 0, MT); lens.part('vtorus', 4, 4, .42, BRASS, 0, 3.95, 0, MT); lens.cyl(1.7, .06, '#bcd9e0', 0, 3.95, 0, { rx: PI / 2, mat: 'gloss', glow: .35 });
    [[-.8, -.5, .7, '#6fae5f'], [-.3, -.1, .9, '#6fae5f'], [.2, .1, .6, '#cf5f49'], [.7, .5, .9, '#6fae5f']].forEach(([x, y, h, c]) => { lens.box(.3, h, .14, c, x, 3.95 + y, 0, PT); lens.box(.05, h + .5, .1, INK, x, 3.95 + y, 0, PT); });

    /* alternative data: ledgers on three floors. the stairs are real, and stop at silver */
    const ad = site(cx + 10, cz + 10.7, -PI / 2, (g) => {
      const B = '#bd7550', V = '#c3ccd0', A = '#dcae55'; g.box(9.5, .2, 8.8, STONE, 0, .1, 0, { mat: 'concrete', solid: true });
      const floor = (x, w, d, z, y, h, c, mat, name, fx) => { g.box(w, h, d, c, x, y + h / 2, z, { mat, solid: true }); g.box(w + .26, .3, d + .26, STONE2, x, y + h - .1, z, { mat: 'concrete', solid: true }); g.part('vcor', w + .5, .3, d + .5, STONE2, x, y + h - .12, z, CO); g.part('vplin', w + .16, .34, d + .16, y > 1 ? STONE2 : STONE, x, y + .17, z, y > 1 ? CO : ST); for (const s of [-1, 1]) for (const e of [-1, 1]) g.box(.42, h - .5, .1, shade(c, .92), x + s * (w / 2 - .24), y + h / 2, z + e * (d / 2 + .02), M(mat)); sign(g, name, fx, y + h - .66, z + d / 2 + .07, { size: .34, edge: WOOD2 }); };
      floor(-1, 7.4, 8, 0, .1, 3.7, B, 'brick', 'bronze · raw', 1); floor(-1.9, 5.6, 7.4, -.1, 3.8, 3.2, V, 'siding', 'silver · normalised', -1.9); floor(-2.6, 4.2, 5.6, -.6, 7, 2.9, A, 'plaster', 'gold · as of today', -2.6);
      door(g, -3.4, .2, 4.02, 1.5, 2.6, '#6d4a34', {}); shelf(g, .6, .5, 3.94, 3.5, 2.05, 2, { c: ['#8a5636', '#a86c45', '#c48a5e', '#6f452d'], frame: '#6d4a34' });
      shelf(g, -1.9, 4.95, 3.5, 4.2, 1.05, 1, { c: ['#9aa3a8', '#c2c8ca', '#7f8a91', '#aebac2'], frame: '#6c757a' }); shelf(g, -2.6, 7.5, 2.1, 2.9, 1.4, 1, { c: ['#c99a35', '#b2832a', '#dcb65c', '#97701f'], frame: '#7a5a26' });
      gable(g, 4.5, 1.5, 6, -2.6, 9.98, -.6, ROOF, { wall: A, over: .7, eave: .5, down: 7.1, trim: '#8a5d38' }); g.cyl(.05, 1.3, IRON, -2.6, 12.1, -.6, MT); g.sphere(.22, BRASS, -2.6, 12.1, -.6, MT); g.box(1.1, .3, .03, BRASS, -2.5, 12.6, -.6, { ry: .78, mat: 'metal' }); g.part('vpenn', .4, .5, .03, BRASS, -2.05, 12.6, -1.05, { ry: .78, rz: PI / 2, mat: 'metal' });
      sign(g, 'alt-data platform', -1, 4.3, 4.18, { size: .5, edge: '#6d4a34' });
      // stairs: up the side to the bronze roof, then to the silver one
      const flight = (x, z0, y0, y1, len, w, ry) => { const q = g.group(x, 0, z0, ry), H = y1 - y0, n = Math.round(H / .29), sl = Math.atan2(H, len); q.wedge(w, H, len, B, 0, (y0 + y1) / 2 - .05, 0, { mat: 'brick', solid: { y0: GY + y0, y1: GY + y1 } }); for (let i = 0; i < n; i++) q.box(w + .1, .3, len / n + .05, STONE2, 0, y0 + (i + 1) * H / n - .15, len / 2 - (i + .5) * len / n, CO); for (const [k, r] of [[1.05, .04], [.55, .022]]) q.cyl(r, Math.hypot(len, H), IRON, w / 2 - .04, (y0 + y1) / 2 + k + .1, 0, { rx: sl - PI / 2, mat: 'paint' }); for (let i = 0; i <= 6; i++) q.cyl(.022, 1.1, IRON, w / 2 - .04, y0 + H * i / 6 + .6, len / 2 - len * i / 6, PT); };
      flight(3.55, .55, .2, 3.86, 6.4, 1.6, 0); g.box(1.6, 3.76, 1.5, B, 3.55, 1.98, -3.4, { mat: 'brick', solid: true }); g.box(1.7, .12, 1.6, STONE2, 3.55, 3.84, -3.4, CO); g.part('vrail', 1.5, 1.05, .06, IRON, 4.3, 4.42, -3.4, { ry: PI / 2, mat: 'paint' }); g.part('vrail', 1.6, 1.05, .06, IRON, 3.55, 4.42, -4.1, PT);
      flight(1.85, .3, 3.86, 7.05, 5.4, 1.5, PI); g.box(1.5, 3.2, 1.1, V, 1.85, 5.46, 3.5, { mat: 'siding', solid: true }); g.box(1.6, .12, 1.2, STONE2, 1.85, 7.03, 3.5, CO); g.part('vrail', 1.5, 1.05, .06, IRON, 1.85, 7.6, 4, PT); g.part('vrail', 1.1, 1.05, .06, IRON, 2.56, 7.6, 3.5, { ry: PI / 2, mat: 'paint' });
      win(g, -4.71, 2.1, -1.8, 1, 1.6, { ry: -PI / 2, arch: true }); win(g, -4.71, 2.1, 1.4, 1, 1.6, { ry: -PI / 2, arch: true }); win(g, -4.71, 5.4, 0, 1.6, 1.2, { ry: -PI / 2 }); win(g, -4.71, 8.4, -.6, 1.1, 1.3, { ry: -PI / 2, shut: '#6b8a58' });
      for (const x of [-3, .4]) win(g, x, 2.1, -4.02, 1.1, 1.6, { ry: PI, arch: true }); win(g, -1.9, 5.4, -3.82, 2, 1.2, { ry: PI }); win(g, -2.6, 8.4, -3.42, 1.1, 1.3, { ry: PI, shut: '#6b8a58' });
      g.box(.2, .22, 4, WOOD2, -4.3, 9.4, 2.9, WD); g.part('vbrac', 1.5, 1.4, .16, WOOD2, -4.3, 8.6, 2.75, { ry: -PI / 2, mat: 'wood' }); g.cyl(.24, .1, IRON, -4.3, 9.15, 4.7, { rz: PI / 2, mat: 'metal' }); g.box(.06, .4, .06, IRON, -4.3, 9.26, 4.7, MT);    // the hoist
      for (const [y, w, c, a] of [[.31, .9, '#8a5636', .2], [.52, .8, '#c99a35', -.1], [.72, .8, '#aebac2', .3]]) { g.box(w, .19, w * .78, c, -2.2, y, 4.6, { ry: a, mat: 'fabric' }); g.box(w - .04, .14, w * .74, '#eee2c8', -2.17, y, 4.62, { ry: a, mat: 'paint' }); } barrel(g, 1.9, .2, 4.75, '#a9784a', .85);
    });
    spot('alt-data-platform', ad, -3.4, 4.9, 0, 2.6, 'read about the alternative data platform');
    const hoist = moving(ad, 12), rope1 = hoist.box(.045, 1, .045, '#a8946c', -4.3, 8, 4.7, FB), load = hoist.group(-4.3, 5, 4.7); load.part('vslat', .9, .7, .1, WOOD, 0, 0, 0, { rx: -PI / 2, mat: 'wood' }); load.box(.8, .24, .62, '#8a5636', 0, .18, 0, FB); load.box(.76, .22, .6, '#aebac2', 0, .41, 0, { ry: .1, mat: 'fabric' }); load.box(.74, .2, .58, '#c99a35', 0, .62, 0, { ry: -.1, mat: 'fabric' }); for (const s of [-1, 1]) load.box(.03, .95, .03, '#a8946c', s * .22, .62, 0, { rz: s * .55, mat: 'fabric' });

    /* rler: a chart you could live in */
    const rl = site(cx - 9.2, cz - 7.1, PI / 2, (g) => {
      const UP = '#b9cd9c', DN = '#dc9474', T = '#ebdfc6'; g.box(7.7, .3, 6.9, STONE, 0, .15, 0, { mat: 'concrete', solid: true }); g.box(2.4, .16, .8, STONE2, 0, .08, 3.7, CO);
      const candle = (x, z, y1, wick, c, w = 2.38, d = 2.95) => { g.part('vtow', w, y1 - .3, d, c, x, .3 + (y1 - .3) / 2, z, { mat: 'concrete', solid: true }); g.part('vtowc', w + .3, .42, d + .3, T, x, y1 - .06, z, CO); hit(g, x, z, w + .16, d + .16, y1 - .1, y1 + .13); g.part('vtowc', w + .16, .5, d + .16, STONE, x, .5, z, { rx: PI, mat: 'stone' }); if (wick) { g.cyl(.16, wick, '#3f3a36', x, y1 + wick / 2, z, FB); g.part('vcap', .9, .5, .9, ROOF, x, y1 + .36, z, TI); g.cyl(.2, .1, IRON, x, y1 + wick * .55, z, MT); g.sphere(.16, '#ffb45e', x, y1 + wick + .08, z, { mat: 'paint', glow: 1, e: .1 }).h = .5; } for (let y = 3.2; y < y1 - .8; y += 2.7) g.part('vtowc', w + .12, .16, d + .12, T, x, y, z, CO); };
      candle(-2.45, 1.7, 3.7, 1.3, UP); candle(0, 1.8, 5.2, 1.4, UP, 2.44); candle(2.45, 1.7, 2.9, 0, DN);
      candle(-2.45, -1.6, 6.6, 1.8, DN); candle(0, -1.6, 9, 2, UP); candle(2.45, -1.6, 12, 2.4, UP);
      door(g, 0, .3, 3.27, 1.3, 2.5, '#4f6a45'); sign(g, 'rler', 0, 4.15, 3.33, { size: .8 }); const G2 = '#4f6a45';
      win(g, -2.45, 2, 3.17, .9, 1.2, { flowers: true, shut: G2 }); win(g, 2.45, 1.75, 3.17, .9, 1, { flowers: true });
      win(g, -2.45, 5.05, -.13, .8, 1.1, { arch: true }); win(g, 0, 7.35, -.13, .8, 1.3, { arch: true }); win(g, 2.45, 7.2, -.13, .8, 1.2); win(g, 2.45, 10.1, -.13, .8, 1.4, { arch: true }); balcony(g, 2.45, 6.45, -.16, 1.7);
      for (const y of [2, 4.7, 7.4, 10]) win(g, 3.64, y, -1.6, .8, 1.2, { ry: PI / 2, shut: y < 9 ? G2 : 0 }); win(g, 3.64, 1.8, 1.7, .8, 1, { ry: PI / 2 }); for (const y of [2, 4.8]) win(g, -3.64, y, -1.6, .8, 1.2, { ry: -PI / 2, shut: G2 }); win(g, -3.64, 2, 1.7, .8, 1.2, { ry: -PI / 2 });
      for (const [x, ys] of [[-2.45, [2, 4.8]], [0, [2, 4.8, 7.4]], [2.45, [2, 4.8, 7.4, 10]]]) for (const y of ys) win(g, x, y, -3.08, .8, 1.2, { ry: PI });
      // the robot's blackboard, up on the short candle
      g.box(1.7, 1.15, .1, WOOD2, 2.45, 4.35, -.02, WD); for (const s of [-1, 1]) g.cyl(.035, 1.5, WOOD2, 2.45 + s * .7, 3.7, -.02, WD); g.paint(200, 128, (c, w, h) => { c.fillStyle = '#4c5a52'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1ede0'; c.strokeStyle = 'rgba(241,237,224,.7)'; c.lineWidth = 2; c.font = '900 22px Merriweather, serif'; c.textAlign = 'center'; c.fillText('q', 28, 34); c.fillText('buy', 82, 34); c.fillText('wait', 152, 34); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { c.strokeRect(50 + k * 68, 46 + i * 25, 62, 20); c.globalAlpha = [.2, .7, .5, .15, .85, .3][i * 2 + k]; c.fillRect(52 + k * 68, 48 + i * 25, 58, 16); c.globalAlpha = 1; } }, { w: 1.54, h: 1, x: 2.45, y: 4.35, z: .05, glow: .3 });
      g.part('vrail', 2.3, .6, .05, IRON, 2.45, 3.3, 3.05, PT);
      planter(g, -3.1, 3.9, 1.3); bush(g, 3.4, 3.8, .7);
    });
    spot('rler', rl, 0, 4.2);
    const bot = new G.Group(); bot.cull = 3; S.add(bot);
    bot.part('vbulge', .58, .56, .48, BLUE, 0, .52, 0, { mat: 'gloss' }); bot.cyl(.1, .04, YELLOW, 0, .55, .235, { rx: PI / 2, mat: 'paint' }); const botHead = bot.group(0, .8, 0); botHead.soft(.5, .4, .42, '#e9dfca', 0, .22, 0, { round: .55, mat: 'gloss' }); botHead.soft(.4, .22, .06, '#2f3331', 0, .24, .2, { round: .6, mat: 'gloss' }); const eyeA = botHead.soft(.08, .1, .03, '#a9f0b0', -.1, .24, .235, { round: .9, e: .9, mat: 'paint' }), eyeB = botHead.soft(.08, .1, .03, '#a9f0b0', .1, .24, .235, { round: .9, e: .9, mat: 'paint' }); botHead.cyl(.015, .26, IRON, 0, .54, 0, MT); botHead.sphere(.06, PEACH, 0, .7, 0, { glow: .8, mat: 'paint' }); for (const s of [-1, 1]) { bot.part('vear', .13, .34, .13, IRON, s * .33, .5, 0, { rz: s * .25, mat: 'metal' }); botHead.cyl(.07, .05, IRON, s * .26, .24, 0, { rz: PI / 2, mat: 'metal' }); }
    const bl = bot.soft(.15, .3, .22, IRON, -.15, .14, 0, { round: .5, mat: 'metal' }), brr = bot.soft(.15, .3, .22, IRON, .15, .14, 0, { round: .5, mat: 'metal' }); const plus = bot.text('+1', { size: .5, px: 40, color: '#5f8a4e', y: 2.1, e: .5 }), minus = bot.text('-1', { size: .5, px: 40, color: '#b0604f', y: 2.1, e: .5 }); plus.visible = minus.visible = false;

    /* vmmanager: a box with a box in it with a box in it. the last one has the door */
    const vm = site(cx - 9.7, cz + 1.6, PI / 2, (g) => {
      const K = '#c2925f', B2 = '#5f8ba3', G2 = '#7d9c69', P2 = '#e0b07a'; g.box(8.2, .16, 8.4, STONE, 0, .08, 0, { mat: 'concrete', solid: true }); g.box(8, 7.3, 5.6, K, 0, 3.75, -1.2, { mat: 'planks', solid: true });
      // three arches, one inside the other
      const frame = (w, h, zf, c, mat, rim) => { const d = zf - 1.6; g.part('vspan', w, h, d, c, 0, h / 2 + .1, 1.6 + d / 2, M(mat)); g.part('varm', w * .93, h * .9, .2, rim, 0, .1 + h * .45, zf + .04, CO); for (const s of [-1, 1]) { hit(g, s * w * .46, 1.6 + d / 2, w * .08, d, .1, h); g.part('vcor', w * .1, .24, .3, rim, s * w * .46, .22, zf, CO); } };
      frame(8, 7.3, 4, K, 'planks', '#8a5d38'); frame(6.76, 6.2, 3.3, B2, 'paint', '#d9cdb2'); frame(5.7, 5.25, 2.65, G2, 'tiles', '#e6d8b8');
      g.box(4.9, 4.7, .16, P2, 0, 2.45, 1.64, PS); door(g, 0, .16, 1.73, 1.5, 2.6, '#8f5236'); win(g, -1.55, 2, 1.73, .55, 1.2); win(g, 1.55, 2, 1.73, .55, 1.2); g.text('c', { size: 1, px: 72, x: 0, y: 3.62, z: 1.76, glow: .4 });
      sign(g, 'vmmanager', 0, 6.9, 4.13, { size: .58 });
      for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) g.box(.14, 7.2, .3, '#8a5d38', s * 4.03, 3.75, [-3.9, -.1, 3.85][i], WD); for (const y of [.55, 6.9]) g.box(.12, .32, 7.9, '#8a5d38', s * 4.05, y, 0, WD); win(g, s * 4.03, 4, -1.9, 1, 1.4, { ry: s * PI / 2, shut: B2 }); win(g, s * 4.03, 4, 1.8, 1, 1.4, { ry: s * PI / 2, shut: B2 }); g.box(.12, 7.6, .2, '#8a5d38', s * 4.04, 3.75, -2.95, { rx: .22, mat: 'wood' }); }
      for (const x of [-3.88, 0, 3.88]) g.box(.3, 7.2, .14, '#8a5d38', x, 3.75, -4.03, WD); for (const y of [.55, 6.9]) g.box(8, .32, .12, '#8a5d38', 0, y, -4.06, WD); win(g, -1.9, 4, -4.03, 1.1, 1.4, { ry: PI, shut: B2 }); sign(g, 'this way up', 1.9, 2.6, -4.08, { size: .4, ry: PI, flat: true });
      // more boxes, on the roof
      const top = 7.42; g.part('vcor', 8.7, .5, 8.7, '#d3b78e', 0, top - .12, -.02, WD); const box = (q, s, h, c) => { for (let k = 0; k < 4; k++) { const a = k * PI / 2; q.part('vslat', s, h, .16, c, Math.sin(a) * (s / 2 - .06), h / 2, Math.cos(a) * (s / 2 - .06), { ry: a, mat: 'wood' }); } for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(.18, h + .04, .18, shade(c, .8), a * (s / 2 - .06), h / 2, b * (s / 2 - .06), WD); };
      const o = g.group(-1.7, top + .1, -.6, .16); box(o, 3.4, 2.5, B2); o.box(3, .1, 3, shade(B2, .6), 0, .4, 0, WD); o.part('vslat', 3.3, 1.7, .14, B2, 0, 2.9, 2.4, { rx: -2.1, mat: 'wood' }); o.part('vslat', 3.3, 1.7, .14, B2, 0, 2.9, -2.4, { rx: 2.1 - PI, mat: 'wood' }); o.box(1.7, 1.15, .05, CREAM, 0, 1.35, 1.76, PT); o.text('vm', { size: 1, px: 56, y: 1.35, z: 1.8, glow: .5 });
      const p = g.group(2.4, top + .1, 1.3, -.25); p.part('vcrate', 2, 2, 2, PURPLE, 0, 1, 0, WD); p.box(1.15, .8, .05, CREAM, 0, .95, 1.01, PT); p.text('vm', { size: .7, px: 56, y: .95, z: 1.05, glow: .5 }); p.part('vcrate', 1.2, 1.2, 1.2, YELLOW, .1, 2.6, -.1, { ry: .5, mat: 'wood' }); g.part('vcrate', 1.5, 1.5, 1.5, G2, 2.5, top + .85, -1.7, { ry: .3, mat: 'wood' });
      for (let i = 0; i < 5; i++) g.sphere(.06, i % 3 ? '#9be88a' : '#ffc860', -3.4 + i * .24, 6.35, 4.03, { glow: 1, e: .3, mat: 'paint' }); chimney(g, 3.3, top, -3.3, 1.5);
      crate(g, 3.4, .1, 4.8, .8, .2, B2); crate(g, 3.35, .9, 4.8, .5, -.2, PEACH, false); crate(g, -3.5, .1, 4.8, .95, -.15, G2); barrel(g, -4.5, 0, 4.9);
    });
    spot('vmmanager', vm, 0, 3.4, 0, 3);
    const nest = moving(vm, 8); { const p = at(vm, -1.7, -.6); nest.at(p.x, GY + 7.5, p.z, vm.ry + .16); }
    const n1 = nest.group(0, 0, 0), n2 = n1.group(0, 0, 0), n3 = n2.group(0, 0, 0); const open = (g, s, h, c) => { for (let k = 0; k < 4; k++) { const a = k * PI / 2; g.part('vslat', s, h, .14, c, Math.sin(a) * (s / 2 - .06), h / 2, Math.cos(a) * (s / 2 - .06), { ry: a, mat: 'wood' }); } g.box(s - .3, .08, s - .3, shade(c, .6), 0, h * .55, 0, WD); };
    open(n1, 2.7, 2.1, GREEN); open(n2, 1.9, 1.7, PEACH); n3.part('vcrate', 1.15, 1.15, 1.15, YELLOW, 0, .8, 0, WD); n3.box(.7, .5, .04, CREAM, 0, .8, .58, PT); n3.text('vm', { size: .45, px: 56, y: .8, z: .61 });

    /* logsutra: logs in at the top, sorted planks out at the front */
    const ls = site(cx - 9.75, cz + 11, PI / 2, (g) => {
      const W = '#a7b58f', T = '#e6dcc3', L1 = '#8f6c48', L2 = '#a5805a'; g.box(9, .2, 8.6, STONE, 0, .1, 0, { mat: 'concrete', solid: true });
      g.box(6.4, 1.3, 7, BRICK, 1.1, .85, -.7, { mat: 'brick', solid: { y0: GY, y1: GY + 4.6 } }); g.box(6.3, 3.3, 6.9, W, 1.1, 3.05, -.7, M('siding')); g.box(6.6, .14, 7.2, STONE2, 1.1, 1.5, -.7, CO); for (const x of [-2.1, 4.3]) for (const z of [-4.2, 2.8]) g.box(.24, 3.2, .24, T, x, 3.05, z, PT);
      gable(g, 7, 2.3, 6.6, 1.1, 4.6, -.7, ROOF, { ry: PI / 2, wall: W, wm: 'siding', over: .8, trim: T, px: -1 }); sign(g, 'logsutra', 1.1, 5.3, 2.84, { size: .74 });
      // the funnel
      const fz = -.9, fx = 1.1; g.box(1.5, 1, 1.5, BRICK, fx, 7, fz, BR); g.part('vcor', 1.9, .3, 1.9, STONE2, fx, 7.45, fz, CO); g.part('vhop', 5.9, 4.4, 5.9, '#c2c9c8', fx, 9.6, fz, MT); for (const [y, d] of [[8.6, 2.75], [9.9, 4.15], [11.3, 6]]) g.part('vtorus', d, d, .14, '#8f9794', fx, y, fz, { rx: PI / 2, mat: 'metal' });
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(.2, 5.2, .2, WOOD2, fx + a * 1.9, 8.2, fz + b * 1.9, { rx: b * -.1, rz: a * .1, mat: 'wood' }); for (const s of [-1, 1]) { g.box(4.4, .14, .14, WOOD2, fx, 9.4, fz + s * 1.98, WD); g.box(.14, .14, 4.4, WOOD2, fx + s * 1.98, 9.4, fz, WD); }
      // the lift that carries logs up
      for (const z of [-1.8, 0]) { g.box(.24, 12.4, .24, WOOD2, -3.5, 6.2, z, { mat: 'wood', solid: true }); } for (let y = 1.5; y < 12; y += 1.7) { g.box(.1, .12, 1.7, WOOD, -3.5, y, -.9, WD); g.box(.08, 2.3, .08, WOOD, -3.5, y + .85, -.9, { rx: y * 7 % 2 < 1 ? .85 : -.85, mat: 'wood' }); } g.box(3.6, .2, .2, WOOD2, -1.9, 12.15, -1.8, WD); g.box(3.6, .2, .2, WOOD2, -1.9, 12.15, 0, WD);
      for (const y of [1, 12.3]) { g.cyl(.12, 2.1, IRON, -3.5, y, -.9, { rx: PI / 2, mat: 'metal' }); for (const s of [-1, 1]) g.part('vtorus', .95, .95, .12, IRON, -3.5, y, -.9 + s * .72, MT); } for (const s of [-1, 1]) for (const e of [-1, 1]) g.box(.04, 11.3, .06, '#6d6a64', -3.5 + e * .44, 6.65, -.9 + s * .72, MT); g.box(1.4, .4, 2.4, STONE, -3.6, .4, -.9, ST);
      for (let i = 0; i < 6; i++) { const x = -4 + (i % 3) * .58 + (i > 2 ? .29 : 0), y = .5 + (i > 2 ? .5 : 0); g.part('cyllog', .6, 2, .6, i % 2 ? L1 : L2, x, y, -3.2, { rx: PI / 2, ry: 0, mat: 'bark' }); g.cyl(.24, 2.03, '#dcb888', x, y, -3.2, { rx: PI / 2, mat: 'wood' }); } hit(g, -3.4, -3.2, 1.8, 2, 0, .8);
      door(g, 3, .2, 2.82, 1.3, 2.6, '#5d7350'); win(g, 1.1, 5.1, -4.02, 1.1, 1.3, { ry: PI, arch: true }); for (const x of [-.6, 2.8]) win(g, x, 2.9, -4.16, 1.1, 1.4, { ry: PI, shut: '#5d7350' }); for (const z of [-2.6, .9]) win(g, 4.27, 2.9, z, 1.1, 1.4, { ry: PI / 2, shut: '#5d7350', flowers: true });
      // the hatch, and three stacks of planks
      g.box(3.1, 1.3, .16, T, -.2, 1.95, 2.83, PT); g.box(2.8, 1, .2, '#3d3631', -.2, 1.92, 2.84, FL); g.box(2.8, .08, 1.2, '#a4a7a2', -.2, 1.16, 3.35, { rx: .2, mat: 'metal' }); for (const s of [-1, 1]) g.box(.08, .2, 1.2, IRON, -.2 + s * 1.42, 1.22, 3.35, { rx: .2, mat: 'metal' });
      [['apache', '#d89a5c', 5], ['hadoop', '#d9bd62', 4], ['openssh', '#7ea3b5', 3]].forEach(([t, c, n], i) => { const x = -2.9 + i * 1.55; for (const s of [-1, 1]) g.box(1.3, .14, .14, WOOD2, x, .2, 4.6 + s * .5, WD); for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) g.box(.38, .13, 1.6 + rr(-.08, .08), shade(c, rr(.86, 1.05)), x - .4 + j * .4 + rr(-.01, .01), .36 + k * .155, 4.6, { mat: 'wood', ry: rr(-.02, .02) }); hit(g, x, 4.6, 1.1, 1.2, .2, .44); sign(g, t, x, .58, 5.46, { size: .24, px: 40 }); });
      chimney(g, 3.6, 5, -3, 3.2);
      g.box(1.6, .1, 1.3, '#a4a7a2', -3.5, 1.12, 2, { mat: 'metal', solid: { y0: GY, y1: GY + 1.17 } }); legs(g, 1.4, 1.1, 1.05, .1, IRON, -3.5, .1, 2, MT); g.box(.6, .5, .6, IRON, -3.5, .6, 1.9, MT);
    });
    spot('logsutra', ls, 3, 3.9, 0, 2.6);
    const mill = moving(ls, 15), logs = [0, 1, 2, 3, 4].map((i) => { const l = mill.group(0, 0, -.9); l.part('cyllog', .64, 1.7, .64, i % 2 ? '#8f6c48' : '#a5805a', 0, 0, 0, { rx: PI / 2, mat: 'bark' }); l.cyl(.25, 1.73, '#dcb888', 0, 0, 0, { rx: PI / 2, mat: 'wood' }); return l; });
    const blade = mill.group(-3.5, 1.3, 2); blade.part('vsaw', 1.6, 1.6, .035, '#cfd2d0', 0, 0, 0, { ry: PI / 2, mat: 'metal' }); blade.cyl(.16, .12, IRON, 0, 0, 0, { rz: PI / 2, mat: 'metal' });
    const plank = mill.box(.4, .14, 1.5, PEACH, 0, 1, 3, WD), PC = ['#d89a5c', '#d9bd62', '#7ea3b5'].map(hex); let pk = -1;

    let was = 0; G.on('update', (dt) => {
      if (!near(P)) return; const t = G.time;
      const u = t % 9, tilt = .26 * Math.sin(u * 1.7) * Math.exp(-u * .42); beam.rz = tilt; pans[0].rz = pans[1].rz = -tilt;
      lens.ry = im.ry + Math.sin(t * .32) * .75;
      const lh = 5.2 + Math.sin(t * .35) * 3; load.y = lh; load.ry = Math.sin(t * .6) * .3; rope1.set({ h: 9.15 - lh - .7, y: (9.15 + lh + .7) / 2 });
      const v = (t * .5) % (PI * 2), k = .5 - .5 * Math.cos(v); n1.y = .2 + k * 1.1; n2.y = .2 + Math.max(0, k - .2) * 1.5; n3.y = .1 + Math.max(0, k - .4) * 1.9;
      logs.forEach((l, i) => { const q = (t * .85 + i * 3.4) % 17; if (q < 11.4) { l.x = -4; l.y = .9 + q; l.rz = 0; } else if (q < 15.2) { l.x = -4 + (q - 11.4) * 1.34; l.y = 12.75; l.rz = -(q - 11.4) * 2; } else { const f = (q - 15.2) / 1.8; l.x = 1.1; l.y = 12.75 - f * f * 6; l.rz = -8; } l.visible = q < 16.7; });
      blade.rx = t * 5; { const q = t % 2.4, i = Math.floor(t / 2.4) % 3; if (i !== pk) { pk = i; plank.c = PC[i]; } const f = Math.min(1, q / 1.6), tx = -2.9 + i * 1.55; plank.set({ x: -.2 + (tx + .2) * Math.max(0, f - .35) / .65, y: f < .35 ? 1.4 : 1.4 - (f - .35) * .55 + Math.sin((f - .35) / .65 * PI) * .5, z: 2.7 + f * 1.9, visible: q < 2.1 }); }
      // the robot walks, thinks, tries something, and is told how it went
      const c = t % 7, side = Math.floor(t / 7) % 2 ? 1 : -1, x = c < 3 ? side * (-.75 + c / 3 * 1.5) : side * .75, w = at(rl, 2.45 + x, 2.1); const hop = c > 4.4 && c < 5 ? Math.sin((c - 4.4) / .6 * PI) * .45 : 0; bot.at(w.x, GY + 3.03 + hop, w.z, rl.ry + (c < 3 ? side * PI / 2 * .8 : c < 4.4 ? PI * .9 : 0)); const st = c < 3 ? Math.sin(t * 9) : 0; bl.set({ z: st * .12, y: .14 + Math.max(0, st) * .08 }); brr.set({ z: -st * .12, y: .14 + Math.max(0, -st) * .08 }); botHead.rz = c > 3 && c < 4.4 ? Math.sin(t * 5) * .15 : 0; const good = Math.floor(t / 7) % 5 !== 1; plus.visible = c > 4.6 && c < 6.6 && good; minus.visible = c > 4.6 && c < 6.6 && !good; if (plus.visible || minus.visible) (good ? plus : minus).set({ y: 2.2 + (c - 4.6) * .2, z: .4 }); const bk = t % 3.1 < .12 ? .02 : .1; if (bk !== was) { eyeA.set({ h: bk }); eyeB.set({ h: bk }); was = bk; }
    });
  }

  /* ================================================================== the library == */
  function library() {
    const P = G.terrain.PLACES.library, cx = P.x, cz = P.z, GO = '#c9a24f';
    const lib = site(cx - 6.2, cz + 6.2, PI * .75, (g) => {
      const W = LIME, T = '#f3e4c4';
      // the walk from the plaza, with a lectern for each piece
      paving(g, -2.1, 2.1, 5.4, 22.4, 1.2); paving(g, -6, 6, 4.4, 5.4, 1);
      g.box(16.4, .3, 9, STONE, 0, .15, -.4, { mat: 'concrete', solid: true }); g.box(6, .16, .9, STONE2, 0, .08, 4.5, { mat: 'concrete', solid: true });
      // the reading room: engaged columns, tall windows, words cut into the frieze
      body(g, 9, 5.7, 6.9, 0, .3, 0, W, 'concrete', { plinth: STONE, ph: .9 }); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) g.box(.03, .025, 6.92, '#b39f7a', s * 4.5, 1.8 + k * .62, 0, CO);
      for (const x of [-3.75, -1.5, 1.5, 3.75]) { g.box(1, .5, 1, STONE2, x, .55, 3.62, CO); g.part('cylcol', .92, 4.95, .92, W, x, 3.27, 3.62, { mat: 'concrete', solid: { r: .4 } }); }
      g.box(9.5, 1, 8, W, 0, 6.24, .15, { mat: 'concrete', solid: { y0: GY + 5.7, y1: GY + 6.8 } }); g.part('vcor', 10.3, .5, 8.8, T, 0, 6.92, .15, CO); for (const z of [4.22, -3.9]) g.part('vdent', 9.4, .14, .22, T, 0, 6.66, z, CO); g.box(9.5, .06, .08, '#b39f7a', 0, 5.9, 4.16, CO);
      g.text('reflections', { size: .54, px: 48, x: -2.35, y: 6.14, z: 4.17, glow: .5, color: '#4a3f33' }); g.text('explainers', { size: .54, px: 48, x: 2.35, y: 6.14, z: 4.17, glow: .5, color: '#4a3f33' }); g.cyl(.09, .04, GO, 0, 6.14, 4.17, { rx: PI / 2, mat: 'metal' });
      door(g, 0, .3, 3.47, 1.8, 3.4, '#4d6a55', { trim: T }); for (const s of [-1, 1]) { win(g, s * 2.62, 2.95, 3.46, 1.15, 2.7, { arch: true, trim: '#e9dcc0' }); } for (const x of [-2.6, 0, 2.6]) win(g, x, 3, -3.46, 1.2, 2.7, { ry: PI, arch: true, trim: '#e9dcc0' });
      for (const s of [-1, 1]) { pot(g, s * 1.62, .3, 4.5 - .25, .8, 'bush', '#d8c8a8'); lampModel(g, s * 4.9, .3, 3.9, 1.7, { arm: false }); }
      // the roof is an open book, face up to the sky
      g.box(8.6, .5, 6.6, W, 0, 7.3, 0, CO); for (const s of [-1, 1]) { const q = g.group(0, 7.55, 0, s > 0 ? 0 : PI); q.box(5.4, .14, 6.7, '#8f3f33', 2.7, .06, 0, { rz: .06, mat: 'skin' }); q.part('vpage', 5.15, 1.5, 6.2, '#f3e9cf', 2.62, .98, 0, CO); q.part('vlines', 5.15, 1.5, 6.2, '#8d8169', 2.62, .99, 0, FL); for (let i = 0; i < 4; i++) q.box(.02, .02, 6.21, '#cdbf9c', 5.2, .42 + i * .16, 0, CO); } g.cyl(.3, 6.72, '#7c352b', 0, 7.52, 0, { rx: PI / 2, mat: 'skin' });
      g.box(.55, 2.3, .035, '#a63d33', 0, 7.1, 4.62, { mat: 'fabric' }); g.part('vpenn', .55, .5, .035, '#a63d33', -.0, 5.75, 4.62, { mat: 'fabric' });
      // two shelves of giants hold the ends up
      const up = (x, w, h, d, c, band, name, lean = 0, z = -.3) => { const q = g.group(x, .3, z); q.rz = lean; q.part('vtome', w, h, d, c, 0, h / 2, 0, { mat: 'skin', solid: !lean }); q.box(w - .22, .12, d - .7, '#f0e5c9', 0, h - .02, -.2, CO); for (const k of [.1, .3, .72, .9]) q.part('vtome', w + .07, .13, d + .07, band, 0, h * k, 0, MT); q.part('vtome', w + .02, h * .13, d + .02, shade(c, .62), 0, h * .8, 0, M('skin')); const t = q.text(name, { size: w * .2, px: 40, color: '#ecd59a', y: h * .8, z: d / 2 + .03, glow: .5 }); void t; q.cyl(w * .2, .05, band, 0, h * .5, d / 2, { rx: PI / 2, mat: 'metal' }); return q; };
      up(-5.45, 1.6, 8.4, 5.6, '#6f5a86', GO, 'notes'); up(-7.1, 1.55, 6.8, 5.2, '#b98a3c', '#e2c98a', 'maps'); up(5.4, 1.6, 7.2, 5.4, '#a4503e', GO, 'code'); up(6.98, 1.5, 9.2, 5.7, '#4d6f56', GO, 'logs');
      win(g, -7.89, 3.6, -.5, 1.1, 1.6, { ry: -PI / 2, arch: true }); win(g, 7.74, 3.6, -.5, 1.1, 1.6, { ry: PI / 2, arch: true });
      WRITING.forEach((w, i) => {
        const ex = w[0] === 'explainer', x = ex ? 4 : (i % 2 ? 3 : -3), z = ex ? 6.2 : 8.2 + Math.floor(i / 2) * 3.1, q = g.group(x, 0, z, ex ? 0 : (i % 2 ? -1 : 1) * PI / 2 * .8), c = ['#54809a', '#b56a3c', '#5f8055', '#7a6798', '#b3893a'][i % 5];
        q.cyl(.46, .12, STONE, 0, .06, 0, ST); q.part('vbal', .44, 1.02, .44, WOOD2, 0, .62, 0, WD); hit(q, 0, 0, .36, .32, 0, 1.1); q.box(1.16, .07, .84, WOOD, 0, 1.17, .04, { rx: .42, mat: 'wood' }); q.box(1.16, .1, .05, WOOD2, 0, 1.04, .43, { rx: .42, mat: 'wood' });
        const b = q.group(0, 1.22, .05); b.rx = .42; b.box(1.06, .035, .72, c, 0, 0, 0, M('skin')); for (const s of [-1, 1]) { b.part('vpage', .5, .16, .66, '#f6edd6', s * .25, .09, 0, { ry: s > 0 ? 0 : PI, mat: 'paint' }); b.part('vlines', .5, .16, .66, '#8d8169', s * .25, .092, 0, { ry: s > 0 ? 0 : PI, mat: 'flat' }); }
        sign(q, w[0], 0, .8, .24, { size: .22, px: 40 }); const p = at(g, x + (ex ? 0 : -Math.sign(x) * .7), z + (ex ? .8 : .3)); G.addInteract({ x: p.x, y: GY, z: p.z, r: 1.7, label: 'read: ' + w[0], use: () => openPost(w) });
      });
      for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) bush(g, s * (4.5 + (i % 2) * .5), 8.4 + i * 2, rr(.7, 1)); bench(g, s * 5.6, 8.6, s * -PI / 2); }
      lamp(g, -2.7, 6.4, true); lamp(g, 2.7, 6.4, false); lamp(g, -2.7, 20.6, false); lamp(g, 2.7, 20.6, true);
      // the gate: two piers and a lintel that remembers it was a shelf
      for (const s of [-1, 1]) { g.box(1, 3.2, .8, W, s * 3, 1.7, 22, { mat: 'concrete', solid: true }); g.part('vplin', 1.3, .5, 1.1, STONE, s * 3, .25, 22, ST); g.part('vcor', 1.4, .28, 1.2, T, s * 3, 3.22, 22, CO); g.part('vbrac', .9, .8, .3, T, s * 2.1, 2.95, 22, { ry: s > 0 ? PI : 0, mat: 'concrete' }); }
      g.box(7.4, .62, .7, W, 0, 3.68, 22, CO); g.part('vcor', 8, .26, 1.1, T, 0, 4.1, 22, CO); g.text('the library', { size: .42, px: 48, y: 3.68, z: 22.37, glow: .4 }); g.text('the library', { size: .42, px: 48, y: 3.68, z: 21.63, ry: PI, glow: .4 });
      [['#7d3b32', .24, .7], ['#35566b', .3, .62], ['#4c6847', .22, .74], ['#b08a3e', .28, .6]].forEach(([c, w, h], i) => g.part('vtome', w, h, .56, c, -1.1 + i * .3, 4.23 + h / 2, 22, { rz: i === 3 ? .2 : 0, mat: 'skin' })); g.part('cylvase', .5, .6, .5, ROOF, 1.3, 4.52, 22, CO); g.part('leaf', .8, .7, .8, LEAF[1], 1.3, 5, 22, { sway: .02 });
    });
    spot('library', lib, 0, 4.7, 0, 2.6, 'look along the shelves'); G.landmarks[G.landmarks.length - 1].href = '/reflections'; light(lib, 0, 3, 5, 11, 1.2);

    /* cs archive: a box file, and the machine it was last read on */
    const cs = site(cx + 11.2, cz + 10.9, PI, (g) => {
      const CB = M('card'), D = '#b98750'; g.box(8.4, .24, 8, STONE, 0, .12, 0, { mat: 'concrete', solid: true }); g.box(7.6, 4.2, 6.6, CARD, 0, 2.3, -.4, { mat: 'card', solid: true }); g.box(8, 1.1, 7, '#d8ab76', 0, 4.5, -.4, { mat: 'card', solid: true }); g.box(7.9, .1, 6.9, '#8f6a40', 0, 3.94, -.4, CB);
      g.box(.9, 1.12, 7.03, '#d9bd8a', 0, 4.52, -.4, PT); for (const s of [-1, 1]) { g.part('vlozen', .7, .06, 1.7, '#3a2d20', s * 3.8, 3.1, -.4, { rz: PI / 2, mat: 'flat' }).set({ w: .7, h: .04 }); win(g, s * 3.82, 1.7, -2.3, .9, 1.3, { ry: s * PI / 2, plain: true }); win(g, s * 3.82, 1.7, 1.6, .9, 1.3, { ry: s * PI / 2, plain: true }); g.box(.04, 4.1, .16, D, s * 3.8, 2.3, 2.7, CB); }
      for (const z of [-3.1, 2.3]) for (let i = 0; i < 3; i++) g.box(.02, .1, .3, '#8d8a84', -3.81, 1.2 + i * 1.2, z, MT);
      door(g, -2, .24, 2.92, 1.4, 2.6, '#7a5a3b'); g.box(3.6, 2, .06, '#8d8a84', 1.5, 2.3, 2.93, MT); g.box(3.2, 1.6, .1, '#efe5cd', 1.5, 2.3, 2.94, PT); for (const y of [-.93, .93]) g.cyl(.07, 3.6, '#a09d96', 1.5, 2.3 + y, 2.97, { rz: PI / 2, mat: 'metal' }); for (const x of [-.1, 3.1]) g.sphere(.07, '#a09d96', x, 2.3, 2.98, MT); g.text('cs archive', { size: .5, px: 48, x: 1.5, y: 2.55, z: 3.0, glow: .4 }); g.text('v3.0.0. archived', { size: .26, px: 40, x: 1.5, y: 1.9, z: 3.0, weight: 700 });
      win(g, -1.8, 2.2, -3.72, 1.1, 1.3, { ry: PI, plain: true }); win(g, 1.8, 2.2, -3.72, 1.1, 1.3, { ry: PI, plain: true });
      // the machine
      const B = '#e0d3b4', y = 5.05; g.soft(5.4, .95, 4.4, B, 0, y + .47, -.8, { round: .22, mat: 'paint' }); g.box(1.7, .3, .05, shade(B, .8), 1.5, y + .55, 1.4, PT); g.box(1.5, .05, .06, '#2f2c2a', 1.5, y + .55, 1.41, FL); g.sphere(.07, '#8dfc7a', -2.2, y + .5, 1.41, { glow: 1, e: .5, mat: 'paint' }); g.part('vslat', 1.5, .5, .06, shade(B, .9), -1.1, y + .47, 1.4, PT);
      g.cyl(1, .5, shade(B, .85), 0, y + 1.1, -.5, PT); g.part('vcrt', 4.9, 3.8, 4.2, B, 0, y + 3.15, -.75, PT); g.part('vbez', 4.6, 3.5, .5, shade(B, .92), 0, y + 3.2, 1.3, PT); g.box(3.95, 2.85, .1, '#2f2f2b', 0, y + 3.2, 1.2, M('gloss')); g.cyl(.09, .1, '#8c8570', 1.9, y + 1.42, 1.38, { rx: PI / 2, mat: 'paint' }); g.cyl(.09, .1, '#8c8570', 1.6, y + 1.42, 1.38, { rx: PI / 2, mat: 'paint' }); g.part('vslat', 1.5, .8, .1, shade(B, .7), 0, y + 3.1, -2.87, { ry: PI, mat: 'paint' });
      g.soft(4.6, .26, 1.6, B, -.1, y + .15, 2.2, { rx: .09, round: .4, mat: 'paint' }); g.part('vkeys', 4.3, .16, 1.35, '#cfc09c', -.1, y + .31, 2.2, { rx: .09, mat: 'paint' }); g.soft(.6, .22, .9, B, 3.1, y + .12, 2.2, { round: .8, mat: 'paint' }); rope(g, [3.1, y + .15, 1.7], [2.6, y + .3, 1.3], .05, 3, .02, '#8c8570');
      g.paint(320, 224, (c, w, h) => { c.fillStyle = '#d9d9cf'; c.fillRect(0, 0, w, h); c.fillStyle = '#7d8fb5'; c.fillRect(0, 0, w, 30); c.fillStyle = '#fff'; c.font = '700 17px "IBM Plex Mono", "Courier New", monospace'; c.textAlign = 'left'; c.fillText('cs archive', 10, 21); c.fillStyle = '#c9c9bd'; c.fillRect(0, 30, 92, h); c.font = '700 13px "Courier New", monospace'; c.fillStyle = '#4b5f96'; ['skills', 'courses', 'papers', 'tools', 'security', 'nostalgia'].forEach((t, i) => { c.fillText(t, 8, 54 + i * 27); c.fillRect(8, 57 + i * 27, t.length * 7.8, 1.5); }); c.fillStyle = INK; c.font = '700 20px Georgia, serif'; c.fillText('20+ categories', 106, 62); c.fillStyle = '#8c897f'; for (let i = 0; i < 6; i++) c.fillRect(106, 80 + i * 14, [190, 176, 196, 150, 186, 90][i], 5); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#5b5650' : '#ecd07a'; c.beginPath(); c.moveTo(106 + i * 17, 190); c.lineTo(123 + i * 17, 190); c.lineTo(115 + i * 17, 208); c.lineTo(98 + i * 17, 208); c.fill(); } }, { w: 3.8, h: 2.7, y: y + 3.2, z: 1.27, glow: .6, e: .3 });
      const floppy = (x, z, ry, c, rx = -.18) => { const q = g.group(x, 0, z, ry); q.rx = rx; q.box(1.5, 1.5, .07, c, 0, .78, 0, PT); q.box(.8, .46, .085, '#c9cdce', .1, 1.28, .0, MT); q.box(.18, .3, .09, '#2f2c2a', .28, 1.28, .0, FL); q.box(1.1, .62, .08, '#efe5cd', 0, .42, .0, PT); for (let i = 0; i < 3; i++) q.box(.9, .02, .085, '#9a8f7c', 0, .58 - i * .15, .0, FL); }; floppy(3.6, 3.5, -.2, '#4a5f86'); floppy(2.4, 3.75, .15, '#4a4644', -.3); hit(g, 3, 3.6, 2.8, .6, 0, 1.4);
      planter(g, -3.7, 3.7, 1.2);
    });
    spot('cs-archive', cs, -2, 3.9);

    /* aisoul: no server, no account. just a phone in a quiet house */
    const ai = site(cx - 10.6, cz - 10.6, PI / 4, (g) => {
      const RD = '#a8503c', RF = '#7d979b'; g.box(6.6, .3, 6.6, STONE, 0, .15, 0, { mat: 'stone', solid: true }); g.box(5.9, .3, 5.9, '#a9784a', 0, .45, 0, { mat: 'planks', solid: true }); g.box(2.2, .3, .8, STONE2, 0, .15, 3.5, { mat: 'stone', solid: true });
      for (const a of [-1, 1]) for (const b of [-1, 1]) { g.cyl(.17, 3.3, RD, a * 2.5, 2.25, b * 2.5, { mat: 'gloss', solid: true }); g.part('cylvase', .62, .3, .62, STONE2, a * 2.5, .73, b * 2.5, ST); g.part('vbrac', .9, .8, .14, RD, a * 2.02, 3.35, b * 2.5, { ry: a > 0 ? PI : 0, mat: 'paint' }); g.part('vbrac', .9, .8, .14, RD, a * 2.5, 3.35, b * 2.02, { ry: b * PI / 2, mat: 'paint' }); }
      for (const s of [-1, 1]) { g.box(5.9, .26, .22, RD, 0, 3.85, s * 2.5, PT); g.box(.22, .26, 5.9, RD, s * 2.5, 3.85, 0, PT); g.part('vrail', 4.7, .8, .1, RD, s * 2.5, 1.0, 0, { ry: PI / 2, mat: 'paint' }); hit(g, s * 2.5, 0, .12, 4.6, .6, 1.45); g.box(4.6, .3, .06, '#f3dfae', 0, 3.56, s * 2.5, { mat: 'paint', glow: .5 }); }
      g.box(4.7, 2.9, .1, '#f6ecd2', 0, 2.1, -2.5, { mat: 'paint', glow: .45, solid: true }); for (let i = 0; i < 6; i++) g.box(.06, 2.9, .05, '#7a4a33', -2.3 + i * .92, 2.1, -2.43, WD); for (let i = 0; i < 4; i++) g.box(4.7, .05, .05, '#7a4a33', 0, .75 + i * .9, -2.43, WD);
      g.part('vpag', 9, 1.9, 9, RF, 0, 4.7, 0, TI); for (let k = 0; k < 4; k++) g.cyl(.07, 1.3, shade(RF, .8), Math.sin(k * PI / 2 + PI / 4) * 1.9, 5.05, Math.cos(k * PI / 2 + PI / 4) * 1.9, { ry: k * PI / 2 + PI / 4, rx: 1.16, mat: 'tiles' }).h = 2.6;
      g.box(2.3, .8, 2.3, '#f6ecd2', 0, 5.75, 0, { mat: 'paint', glow: .5 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(.08, .9, RD, a * 1.15, 5.75, b * 1.15, PT); g.part('vpag', 4.7, 1.5, 4.7, RF, 0, 6.75, 0, TI); g.part('vbulge', .5, .5, .5, BRASS, 0, 7.5, 0, MT); g.part('vcap', .4, .7, .4, BRASS, 0, 8, 0, MT); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.part('vbulge', .26, .34, .26, '#e9a05a', a * 3.9, 3.9, b * 3.9, { mat: 'paint', glow: 1 }); g.box(.015, .4, .015, IRON, a * 3.9, 4.2, b * 3.9, FB); }
      // the phone
      g.box(2.4, .3, 1.4, STONE2, 0, .75, -.7, { mat: 'stone', solid: true }); g.soft(1.55, 2.8, .2, '#33373b', 0, 2.27, -.7, { round: .32, mat: 'gloss' }); hit(g, 0, -.7, 1.5, .26, .9, 3.6); g.soft(.4, .07, .02, '#111', 0, 3.54, -.595, { round: 1, mat: 'flat' }); g.paint(176, 312, (c, w, h) => { c.fillStyle = '#f3ecdc'; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.font = '900 26px Merriweather, serif'; c.textAlign = 'center'; c.fillText('aisoul', w / 2, 46); const b = (y, s, W, l, col) => { c.fillStyle = col; c.fillRect(s ? w - W - 12 : 12, y, W, 16 + l * 13); c.fillStyle = '#8a857b'; for (let i = 0; i < l; i++) c.fillRect((s ? w - W - 12 : 12) + 10, y + 12 + i * 13, (W - 20) * (i === l - 1 ? .6 : 1), 5); }; b(72, 0, 116, 2, '#cfe4ef'); b(126, 1, 100, 1, '#f3d7ae'); b(168, 0, 124, 3, '#cfe4ef'); b(236, 1, 90, 1, '#f3d7ae'); c.strokeStyle = '#8a857b'; c.lineWidth = 3; c.strokeRect(12, h - 38, w - 24, 26); }, { w: 1.34, h: 2.37, y: 2.24, z: -.59, glow: .7, e: .3 });
      for (const s of [-1, 1]) { g.soft(.62, .16, .62, [BLUE, PEACH][s > 0 ? 1 : 0], s * 1.4, .7, .9, { round: .8, mat: 'fabric' }); const q = g.group(s * 2.2, 0, 4.7); q.part('cylvase', .8, .26, .8, STONE, 0, .12, 0, ST); q.part('cylpost', .5, .95, .5, STONE2, 0, .65, 0, { mat: 'stone', solid: { r: .17 } }); q.part('vlamp', .42, .4, .42, '#ffd28a', 0, 1.32, 0, { glow: 1, e: .08, mat: 'paint' }); q.part('vpag', 1.1, .5, 1.1, STONE, 0, 1.75, 0, ST); q.part('vcap', .2, .26, .2, STONE, 0, 2.06, 0, ST); }
      for (let i = 0; i < 5; i++) g.part('rock' + i % 3, rr(1, 1.3), .2, rr(.8, 1), STONE2, Math.sin(i * 1.2) * .3, .02, 4.7 + i * 1.05, { ry: rr(-.3, .3), mat: 'stone' });
      bush(g, -3.8, 2.6, .9); bush(g, 3.9, 2.4, 1); bush(g, 3.9, -1.8, .8); for (const [x, z] of [[-3.9, -2.6], [4.2, -3.4], [-4.3, .4]]) for (let i = 0; i < 4; i++) { const h = rr(3, 4.4); g.cyl(.035, h, '#8a9a52', x + rr(-.3, .3), h / 2, z + rr(-.3, .3), { mat: 'paint', rz: rr(-.06, .06), rx: rr(-.06, .06) }); g.part('leaf', .9, 1.4, .9, LEAF[i], x + rr(-.35, .35), h * .8, z + rr(-.35, .35), { sway: .05 }); }
      fence(g, -4.2, 5, -3, 5); fence(g, 3, 5, 4.2, 5);
    });
    spot('aisoul', ai, 0, 1.2, .6, 2.6); light(ai, 0, 3, .6, 9, 1.3, '#ffe0a8');
    const soul = moving(ai, 6), sb = soul.group(-1.4, 1.8, .9);   // it has its own cushion
    sb.sphere(.18, '#ffd98a', 0, 0, 0, { e: .6, glow: .5, mat: 'paint' }); const orb = [BLUE, PEACH, GREEN].map((c) => sb.sphere(.06, c, 0, 0, 0, { e: .3, mat: 'paint' }));
    soul.y = GY - .1;
    site(cx, cz, 0, (g) => {                                   // the garden between them
      tree(g, -1.5, -9.6, 1.15); tree(g, -14, 1.6, 1); tree(g, 13.8, -2, 1.05, 'blossom'); tree(g, 5.4, 13.2, .9, 'blossom'); tree(g, -5, -14, .85);
      g.box(4.3, .26, 3.1, STONE, 10.4, .1, .8, { mat: 'stone', solid: true }).set({ w: 3.9, d: 2.7 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.part('rock' + i % 3, rr(.6, .85), rr(.3, .42), rr(.5, .7), pick(['#c3b8a3', '#b3a994', '#d0c6b2']), 10.4 + Math.sin(a) * 2.05, .16, .8 + Math.cos(a) * 1.45, { ry: rr(0, 6), mat: 'rock' }); } g.cyl(1.9, .03, '#4f8a96', 10.4, .27, .8, { mat: 'gloss' }).set({ w: 3.9, d: 2.7 }); for (const [x, z] of [[9.6, .4], [11.3, 1.3], [10.9, .1]]) { g.cyl(.24, .015, '#6f9a4a', x, .295, z, PT); g.part('tuft', .34, .3, .34, '#e8b4c8', x, .4, z, { leaf: 'flower' }); } for (const [x, z] of [[8.7, 1.7], [12, -.3], [12.2, .1]]) g.part('tuft', .8, 1.1, .8, '#7a9d48', x, .7, z, { leaf: 'reed', sway: .05 });
      fence(g, -15.6, 15.6, -4, 15.6); fence(g, -15.6, -4.5, -15.6, 15.6); fence(g, 15.6, 5, 15.6, 15.6); bush(g, 13, 2.8, 1); bush(g, 8, -3, .8); bush(g, 14.6, -5.6, .9); bush(g, -8, -5, .8);
      bench(g, 11, -3.2, -.5);
    });
    G.on('update', () => { if (!near(P, 60)) return; const t = G.time; sb.y = 1.8 + Math.sin(t * 1.1) * .1; sb.ry = t * .5; orb.forEach((o, i) => { const a = t * .9 + i * 2.1; o.set({ x: Math.sin(a) * .55, y: Math.sin(a * 1.7) * .15, z: Math.cos(a) * .55 }); }); });
  }

  /* ================================================================== the harbour == */
  function harbour() {
    const P = G.terrain.PLACES.harbour, cx = P.x, cz = P.z, gy = (x, z) => G.terrain.height(cx + x, cz + z) - GY, boards = ['#b7a083', '#a99274', '#c2ab8c', '#9c866a'];
    site(cx, cz, 0, (g) => {
      paving(g, -6, 14.6, -3.4, 3.4, 1.35); paving(g, -4, 9, -8, -3.4, 1.3); paving(g, -4, 9, 3.4, 9, 1.3);
      const bollard = (x, z) => { const y = gy(x, z); g.part('cylbol', .72, .95, .72, IRON, x, y + .42, z, { mat: 'paint', solid: { r: .3 } }); g.cyl(.4, .1, STONE, x, y + .02, z, ST); };
      for (const z of [-19, -14, -8, 16, 20]) bollard(-12.4, z); for (const [a, b] of [[-19, -14], [-14, -8], [16, 20]]) rope(g, [-12.4, gy(-12.4, a) + .62, a], [-12.4, gy(-12.4, b) + .62, b], .4, 8, .035);
      lamp(g, -6.5, 7.6, true); lamp(g, 13.6, -4.6, true); lamp(g, 13.6, 4.8, false);
      const coil = (x, z) => g.part('vcoil', 1.1, .5, 1.1, '#b59a68', x, gy(x, z) + .22, z, FB); coil(-10.6, 7.6); coil(-11.2, 15); coil(8.8, 7);
      // nets on a drying rack
      const net = g.group(-7.4, 0, 18.6, .12), ny = gy(-7.4, 18.6); net.y = ny; for (const x of [-2.2, 0, 2.2]) { net.cyl(.07, 2.5, WOOD2, x, 1.2, 0, { mat: 'bark', solid: true }); net.cyl(.05, 1.6, WOOD2, x, .7, -.4, { mat: 'bark', rx: .55 }); } net.cyl(.06, 4.9, WOOD2, 0, 2.4, 0, { rz: PI / 2, mat: 'bark' }); for (const s of [-1, 1]) { net.part('vnet', 2.3, 2.1, .3, s > 0 ? '#8fa79a' : '#c4b48e', s * 1.12, 1.4, .1, { rx: -.06, mat: 'fabric' }); net.part('vnet', 2, 1.7, .4, '#7f9488', s * 1.1 + .1, 1.55, .16, { rx: -.1, rz: .04, mat: 'fabric' }); } for (let i = 0; i < 8; i++) net.part('vbulge', .16, .24, .16, i % 2 ? '#d9743f' : '#efe6d2', -2.05 + i * .59, .32 + Math.sin(i * 3) * .08, .2, { rz: PI / 2, mat: 'paint' });
      const ya = gy(-1, 19); crate(g, -1.6, ya, 19, 1.1, .1, '#7f9fae'); crate(g, -.4, ya, 19.2, 1, -.1); crate(g, -1, ya + 1.1, 19, .9, .3, '#c9955c'); barrel(g, .9, gy(.9, 19.6), 19.6); barrel(g, 1.5, gy(1.5, 18.8), 18.8, '#7f9378'); crate(g, 13.4, gy(13.4, 19.4), 19.4, 1.1, .2, '#8aa076'); crate(g, 12.2, gy(12.2, 19.7), 19.7, .9, -.1); barrel(g, 14.4, 0, 8.4); barrel(g, 14.6, 0, 7.4, '#b5713f');
      // lobster pots: hoops, laths and a net
      const lob = (x, z, ry) => { const q = g.group(x, gy(x, z), z, ry); q.part('vslat', 1.1, .72, .06, WOOD2, 0, .06, 0, { rx: -PI / 2, mat: 'wood' }); for (let i = 0; i < 3; i++) q.part('vrug', .72, .6, .05, WOOD2, -.5 + i * .5, .38, 0, { ry: PI / 2, mat: 'wood' }); for (const [y, z2, a] of [[.36, .35, .1], [.36, -.35, -.1], [.62, .16, 1.1], [.62, -.16, -1.1]]) q.part('vnet', 1.05, .5, .1, '#8d9a7a', 0, y, z2, { rx: -a, mat: 'fabric' }); }; lob(-11, -10.6, .2); lob(-11.1, -11.6, -.1); lob(4.8, 20, .2);
      bench(g, -11.4, -6.4, -PI / 2); bench(g, 10.6, 4.4, PI); planter(g, 6.6, -3.9, 1.8); planter(g, 11.5, -5.2, 1.6); bush(g, 15.4, -8, 1); bush(g, 15.6, 14, 1.1); bush(g, 15.4, 17, .8); tree(g, 14.6, 11.2, .95);
      // an anchor, retired
      const a = g.group(9.6, 0, -4.9, .3); a.part('vplin', 2, .5, 1.1, STONE, 0, .25, 0, { mat: 'stone', solid: true }); a.rx = 0; a.cyl(.12, 2.3, IRON, 0, 1.6, 0, PT); a.cyl(.075, 1.6, WOOD2, 0, 2.45, 0, { rz: PI / 2, mat: 'wood' }); for (const s of [-1, 1]) a.sphere(.11, IRON, s * .8, 2.45, 0, PT); a.part('vanch', 1.9, .95, .28, IRON, 0, .92, 0, PT); a.part('vtorus', .56, .56, .1, IRON, 0, 2.98, 0, PT); for (let i = 0; i < 7; i++) a.part('vtorus', .2, .3, .06, '#6b5a4c', .2 + i * .14, 2.62 - i * .3, .16, { ry: i % 2 * 1.4, rz: .4, mat: 'metal' });
      // the arch at the end of the road
      for (const s of [-1, 1]) { g.cyl(.22, 4.6, WOOD2, 16, 2.3, s * 4.4, { mat: 'bark', solid: true }); g.cyl(.4, .3, STONE, 16, .12, s * 4.4, ST); for (const y of [1.2, 3.3]) for (let i = 0; i < 3; i++) g.part('vtorus', .54, .54, .08, '#c9b083', 16, y + i * .075, s * 4.4, { rx: PI / 2, mat: 'fabric' }); lifebuoy(g, 16.32, 2.3, s * 4.4, PI / 2, .5); g.part('vbrac', 1, .9, .16, WOOD2, 16, 3.95, s * 3.8, { ry: s * PI / 2, mat: 'wood' }); g.sphere(.26, '#8d6a48', 16, 4.68, s * 4.4, WD); } g.cyl(.18, 9.8, WOOD2, 16, 4.5, 0, { rx: PI / 2, mat: 'bark' }); sign(g, 'the harbour', 16.06, 5.2, 0, { size: .74, ry: PI / 2, bg: '#a9c6d2' }); sign(g, 'the harbour', 15.94, 5.2, 0, { size: .74, ry: -PI / 2, bg: '#a9c6d2' });
      // boardwalk, lying on the ground until the jetty takes over
      for (let x = -9.2; x > -20.4; x -= .48) { const y = gy(x, 10), k = (gy(x + .3, 10) - gy(x - .3, 10)) / .6; g.box(.45, .1, 3 + rr(-.1, .12), pick(boards), x, y + .03, 10, { mat: 'wood', rz: Math.atan(k), ry: rr(-.01, .01) }); } for (const s of [-1, 1]) for (const x of [-10, -13, -16]) { const y = gy(x, 10 + s * 1.7); g.cyl(.1, 1.3, '#8f7a60', x, y + .55, 10 + s * 1.7, { mat: 'bark' }); if (x > -16) rope(g, [x, y + 1.1, 10 + s * 1.7], [x - 3, gy(x - 3, 10 + s * 1.7) + 1.1, 10 + s * 1.7], .22, 6, .028); }
    });

    /* the jetty: deck at y 1, from the beach out to x -124 */
    site(cx, cz, 0, (g) => {
      g.y = 0; g.box(13.4, .3, 2.6, '#6f5c46', -26.3, .74, 10, WD); g.box(24, .02, 2.9, WOOD2, -21, .9, 10, { mat: 'wood', solid: { y0: .4, y1: 1.02 } }).set({ w: 13, x: -26.4 });
      for (let x = -124; x < -110.9; x += .48) g.box(.45, .09, 3.1 + rr(-.08, .1), pick(boards), x + .24 - cx, 1.02, 10, { mat: 'wood', ry: rr(-.008, .008) });
      for (let x = -123.6; x < -110; x += 3.3) for (const s of [-1, 1]) { const top = 2.05; g.part('cyltap', .4, top + 4, .4, '#7d664c', x - cx, (top - 4) / 2, 10 + s * 1.5, { mat: 'bark', solid: { r: .17, y0: 1, y1: 2.05 } }); g.cyl(.21, .07, '#e4dac4', x - cx, top + .02, 10 + s * 1.5, PT); g.cyl(.215, .5, '#4d5a44', x - cx, .1, 10 + s * 1.5, M('bark')); if (s < 0 && x < -110) g.box(.16, .16, 3.3, '#6f5c46', x - cx, .5, 10, WD); if (x + 3.3 < -110 && !(s > 0 && x < -119.5)) rope(g, [x - cx, 1.85, 10 + s * 1.5], [x + 3.3 - cx, 1.85, 10 + s * 1.5], .35, 7, .03); }
      g.part('cylpost', .4, 2.7, .4, IRON, -123.4 - cx, 2.35, 8.75, PT); g.part('vbrac', .7, .5, .06, IRON, -123.05 - cx, 3.4, 8.75, PT); g.part('vlamp', .34, .42, .34, '#ffd28a', -122.85 - cx, 3.2, 8.75, { glow: 1, e: .1, mat: 'paint' }); g.part('vcap', .46, .34, .46, IRON, -122.85 - cx, 3.56, 8.75, PT); S.lights.push({ x: -122.9, y: 3.2, z: 9, r: 12, i: 1.5, c: '#ffcf8a' });
      crate(g, -117.6 - cx, 1.06, 9, .7, .2); barrel(g, -114.5 - cx, 1.06, 8.95, '#a9784a', .9); g.part('vcoil', .8, .4, .8, '#c9b083', -116.2 - cx, 1.25, 8.95, FB); for (const s of [-1, 1]) g.box(.07, 2.6, .07, '#7d664c', -124.06 - cx, .3, 10 + s * .32, WD); for (let i = 0; i < 6; i++) g.cyl(.03, .7, '#7d664c', -124.06 - cx, 1.2 - i * .36, 10, { rx: PI / 2, mat: 'wood' }); lifebuoy(g, -120.2 - cx, 1.75, 8.62, 0, .42); g.box(.09, 1.5, .09, '#e4dac4', -120.2 - cx, 1.7, 8.56, PT); for (const x of [-121, -117.4, -113.6]) g.part('vtorus', .72, .72, .24, '#38352f', x - cx, .75, 11.62, { mat: 'rubber' });
    });
    /* a rowing boat, tied up and never quite still */
    const boat = new G.Group(-119.3, 0, 7, PI / 2 - .05); boat.cull = 4; S.add(boat); boat.part('vboat', 1.55, 1.15, 4, '#e9e0cc', 0, .22, 0, PT); boat.part('vgunw', 1.58, 1.17, 4.04, '#8a5d38', 0, .22, 0, WD); boat.box(1.26, .03, 2.9, '#a9825a', 0, .12, -.2, PL); for (const z of [-1.35, -.1, 1]) boat.box(z > .5 ? 1.12 : 1.36, .05, .28, '#b98a5b', 0, .3, z, WD); for (const s of [-1, 1]) { boat.cyl(.028, 2.7, '#c9a878', s * .3, .4, -.1, { rx: PI / 2 + .03, mat: 'wood' }); boat.box(.15, .02, .55, '#c9a878', s * .3, .45, 1.45, { rx: .03, mat: 'wood' }); } boat.part('vcoil', .42, .16, .42, '#c9b083', 0, .2, 1.1, FB); boat.box(.012, .07, 2.4, '#54809a', .705, .22, -.5, PT); boat.box(.012, .07, 2.4, '#54809a', -.705, .22, -.5, PT);

    /* dropbin: the depot is a padlock. parcels go in on the right and come out on the left */
    const db = site(cx + 3.4, cz - 14, 0, (g) => {
      const W = '#f0bd6c', T = '#a87a35', ST2 = '#c9cfcf'; g.box(9.6, .24, 8, STONE, 0, .12, 0, { mat: 'concrete', solid: true }); g.soft(8.8, 5.7, 6.4, W, 0, 3.02, -.5, { round: .16, mat: 'concrete', solid: true }); g.part('vplin', 9, .7, 6.6, STONE, 0, .55, -.5, ST);
      for (const y of [1.15, 5.45]) { g.soft(8.94, .34, 6.54, T, 0, y, -.5, { round: .14, mat: 'metal' }); for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1 || y < 2 && i === 0) g.sphere(.07, '#e0b56c', -3.9 + i * .975, y, 2.79, MT); } g.part('vcor', 8.4, .4, 6, STONE2, 0, 5.9, -.5, CO); 
      // the shackle
      g.part('vu', 6.7, 5, 1.05, ST2, 0, 8.3, -.5, MT); for (const s of [-1, 1]) { g.cyl(.95, .34, '#8f979a', s * 2.68, 6.05, -.5, MT); g.cyl(.8, .2, '#aab2b4', s * 2.68, 6.3, -.5, MT); }
      sign(g, 'dropbin', 0, 5.0, 2.78, { size: .74 });
      g.soft(6.1, 1.75, .3, '#7b8487', 0, 3.72, 2.75, { round: .3, mat: 'metal' }); g.box(5.6, 1.1, .3, '#2f3333', 0, 3.72, 2.77, FL); for (let i = 0; i < 5; i++) g.box(.14, 1.5, .5, '#a5adb0', -2.7 + i * 1.35, 3.72, 2.95, MT); for (const s of [-1, 1]) for (const e of [-1, 1]) g.sphere(.07, '#d6dada', s * 2.9, 3.72 + e * .72, 2.92, MT);
      door(g, 0, .24, 2.72, 1.6, 2.4, '#7a4a33', { bare: true }); win(g, -2.8, 1.95, 2.72, 1.3, 1.2, { flowers: true }); win(g, 2.8, 1.95, 2.72, 1.3, 1.2, { flowers: true }); for (const x of [-2.6, 0, 2.6]) win(g, x, 3.1, -3.72, 1.15, 1.9, { ry: PI, arch: true }); wall(g, -1.4, 2.3, 2.72); wall(g, 1.4, 2.3, 2.72);
      // one belt, straight through the building
      for (const [a, b] of [[4.5, 11], [-11, -4.5]]) { const m = (a + b) / 2, l = b - a; g.box(l, .1, 1.4, '#4a4744', m, .95, -.5, { mat: 'rubber', solid: { y0: GY, y1: GY + 1 } }); for (const s of [-1, 1]) { g.box(l, .22, .1, '#d9a93e', m, .92, -.5 + s * .8, PT); g.box(l, .05, .16, IRON, m, 1.05, -.5 + s * .8, MT); } for (let x = a + .35; x < b; x += .62) g.cyl(.07, 1.5, '#a5a8a4', x, .82, -.5, { rx: PI / 2, mat: 'metal' }); for (let x = a + .5; x < b; x += 1.8) for (const s of [-1, 1]) g.box(.1, .82, .1, IRON, x, .41, -.5 + s * .74, MT); const e = a > 0 ? b : a; g.cyl(.12, 1.5, '#4a4744', e, .9, -.5, { rx: PI / 2, mat: 'rubber' }); }
      for (const s of [-1, 1]) { g.box(.26, 2.1, 2.3, T, s * 4.45, 1.85, -.5, MT); g.box(.34, 1.7, 1.8, '#2d2926', s * 4.46, 1.75, -.5, FL); for (let i = 0; i < 7; i++) g.box(.03, .86, .25, '#6f6a60', s * 4.68, 2.2, -1.28 + i * .26, { mat: 'rubber', sway: .02 }); g.part('vgut', 2.4, .3, .5, T, s * 4.6, 3.02, -.5, { ry: PI / 2, rx: PI, mat: 'metal' }); win(g, s * 4.42, 4.2, -.5, 2, .8, { ry: s * PI / 2, plain: true }); sign(g, s > 0 ? '1 upload' : '2 download', s * 7.4, 2.6, -1.72, { size: .5, bg: s > 0 ? '#b7c99c' : '#a9c6d2' }); for (const e of [-1, 1]) g.cyl(.05, 2.9, IRON, s * 7.4 + e * .9, 1.45, -1.82, { mat: 'paint', solid: true }); }
      for (const s of [-1, 1]) { g.part('vslat', 1.8, .75, .1, WOOD, -11.8, .4, -.5 + s * .95, { ry: s > 0 ? 0 : PI, mat: 'wood', solid: true }); } g.part('vslat', 1.9, .75, .1, WOOD, -12.65, .4, -.5, { ry: -PI / 2, mat: 'wood', solid: true }); g.box(1.6, .06, 1.8, WOOD2, -11.7, .05, -.5, WD);
      for (const [x, y, z, w, h, r] of [[-11.9, .1, -.9, .6, .45, .3], [-11.4, .1, -.2, .55, .4, -.5], [-11.8, .5, -.4, .5, .34, .9]]) parcel(g, x, y, z, w, h, w * .8, r);
      crate(g, 9.6, 0, 1.6, 1, .1); crate(g, 10.7, 0, 1.4, .8, -.2, '#c9955c'); parcel(g, 9.9, 1, 1.5, .7, .5, .55, .4); crate(g, 9, 0, -3.2, 1.1, 0, '#8aa076'); crate(g, 10.2, 0, -3.3, 1, .15); parcel(g, 9.5, 1.1, -3.2, .8, .6, .7, .2); crate(g, -7.2, 0, 2.4, .9, .2, '#d0b15c'); crate(g, -7, 0, -4, 1.1, .1); barrel(g, 5.3, 0, 2.7); for (const s of [-1, 1]) pot(g, s * 1.4, .24, 3.3, .7, 'flower');
      sign(g, 'nothing here lists\nwhat is stored', -5.5, 1.5, 3.6, { size: .28 }); for (const s of [-1, 1]) g.cyl(.05, 1.7, WOOD2, -5.5 + s * 1.1, .8, 3.5, { mat: 'wood', solid: true });
    });
    spot('dropbin', db, 0, 3.6); light(db, 0, 3.4, 4.4, 9, 1.2);
    const dials = moving(db, 9), PINS = [[4, 8, 2, 1], [7, 0, 3, 9], [5, 1, 6, 0], [9, 3, 7, 2]];
    const dial = [0, 1, 2, 3].map((i) => { const d = dials.group(-2.02 + i * 1.35, 3.72, 2.86); d.cyl(.47, 1.02, '#f2e8d2', 0, 0, 0, { rz: PI / 2, mat: 'paint' }); for (const s of [-1, 1]) d.cyl(.5, .1, BRASS, s * .53, 0, 0, { rz: PI / 2, mat: 'metal' }); PINS.forEach((p, k) => { const a = -k * PI / 2; d.text(String(p[i]), { size: .62, px: 56, rx: a, y: -Math.sin(a) * .478, z: Math.cos(a) * .478, glow: .8, pad: .02 }); }); return d; });
    const belt = moving(db, 14), parcels = [0, 1, 2, 3, 4, 5].map((i) => { const s = [.7, .55, .8, .6, .75, .5][i], p = belt.group(0, 1.0 + s / 2, -.5), c = ['#cf9f68', '#d9b07c', '#c4935c', '#cf9f68', '#d9b07c', '#c4935c'][i]; p.box(s * 1.2, s, s, c, 0, 0, 0, M('card')); p.box(.12, s + .012, s + .012, '#e3c594', 0, 0, 0, PT); p.box(.24, .2, .02, '#f4eee0', .2, .05, s / 2 + .005, PT); p.s = s; return p; });

    /* termcall: the lamp is a terminal, and somebody is on the line */
    const tc = site(cx - 9.2, cz - 1.2, PI / 2, (g) => {
      const RD = '#b9584a', WH = '#f4ecdc'; g.cyl(3.6, .5, STONE, 0, .22, 0, { mat: 'stone', solid: true }); g.cyl(3.15, .5, STONE2, 0, .68, 0, { mat: 'concrete', solid: true }); g.part('cylflare', 5.9, 1.3, 5.9, STONE, 0, 1.55, 0, ST); let y = .95; for (let i = 0; i < 6; i++) { const r = 2.52 - i * .17; g.part('cyltap', r * 2, 1.92, r * 2, i % 2 ? RD : WH, 0, y + .95, 0, { mat: 'plaster', solid: true }); y += 1.9; } g.part('vtorus', 5.05, 5.05, .2, STONE2, 0, 2.24, 0, { rx: PI / 2, mat: 'concrete' });
      // the gallery: corbels, a deck, a rail to lean on
      g.part('vcorb', 5.5, .9, 5.5, STONE2, 0, y + .22, 0, CO); g.cyl(2.9, .12, '#5d5a55', 0, y + .7, 0, MT); g.part('vring', 5.6, 1.05, 5.6, IRON, 0, y + 1.28, 0, PT);
      // the lantern room: twelve panes below, bars above, a red dome with a vent
      for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * PI * 2; g.box(1.16, .8, .04, PANE, Math.sin(a) * 2.13, y + 1.2, Math.cos(a) * 2.13, { ry: a, mat: 'glass', glow: .9 }); } g.part('vlant', 4.7, 4.2, 4.7, '#f0e8d8', 0, y + 2.75, 0, PT); g.part('vtorus', 4.7, 4.7, .1, '#f0e8d8', 0, y + 1.64, 0, { rx: PI / 2, mat: 'paint' }); g.cyl(.55, .5, IRON, 0, y + 1, 0, MT);
      g.part('vdome', 5.3, 1.9, 5.3, RD, 0, y + 5.7, 0, PT); g.part('vribs', 5.32, 1.92, 5.32, '#8f3728', 0, y + 5.7, 0, PT); g.cyl(2.72, .14, '#8f3728', 0, y + 4.8, 0, PT); g.part('vbulge', .8, .7, .8, IRON, 0, y + 6.8, 0, MT); g.part('vcap', .5, .5, .5, IRON, 0, y + 7.3, 0, MT); g.cyl(.025, 1.7, IRON, 0, y + 8.2, 0, MT); g.sphere(.1, '#ff8a6a', 0, y + 9.05, 0, { glow: 1, e: .3, mat: 'paint' });
      door(g, 0, .95, 2.62, 1.2, 2.4, RD, { trim: STONE2 }); gable(g, 1.9, .5, 1, 0, 3.72, 2.6, '#8f3728', { ry: PI / 2, wall: WH, over: .2, eave: .16, n: 2, gutter: false }); g.box(1.8, .24, .9, STONE2, 0, .12, 3.9, { mat: 'concrete', solid: true }); g.box(1.8, .5, .8, STONE2, 0, .25, 3.3, { mat: 'concrete', solid: true }); sign(g, 'termcall', 0, 5.35, 2.4, { size: .7 });
      for (const [a, i] of [[0, 3], [0, 5], [2.1, 1], [2.1, 3], [2.1, 5], [4.2, 0], [4.2, 2], [4.2, 4]]) { const r = 2.5 - i * .17 - .1; win(g, Math.sin(a) * r, 1.9 * (i + 1), Math.cos(a) * r, .56, 1, { ry: a, arch: true }); }
      // an old telephone box to wait in
      const b = g.group(-3.6, 0, 2.6, .5), BB = '#3f7088'; b.box(1.36, .2, 1.36, STONE, 0, .1, 0, ST); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(.14, 2.5, .14, BB, i * .56, 1.4, k * .56, { mat: 'gloss' }); for (const [x, z, a] of [[0, -.56, PI], [.56, 0, PI / 2], [-.56, 0, -PI / 2]]) { b.part('vwin', 1.04, 2.3, .07, BB, x, 1.38, z, { ry: a, mat: 'gloss' }); b.box(.9, 2.1, .02, '#cfe3e6', x * .97, 1.38, z * .97, { ry: a, mat: 'glass', glow: .6 }); } b.box(1.3, .28, 1.3, BB, 0, 2.72, 0, { mat: 'gloss' }); b.part('vtowc', 1.42, .16, 1.42, BB, 0, 2.9, 0, { mat: 'gloss' }); b.part('vdome', 1.24, .34, 1.24, BB, 0, 3.1, 0, { mat: 'gloss' }); b.box(.86, .16, .03, '#f4ecdc', 0, 2.73, .655, { mat: 'paint', glow: .8 }); b.text('telephone', { size: .13, px: 36, y: 2.73, z: .675 }); b.soft(.5, .7, .2, '#2b2928', 0, 1.6, -.42, { round: .3, mat: 'gloss' }); b.part('vbrac', .3, .1, .3, IRON, 0, 1.2, -.4, MT); b.cyl(.14, .03, '#c9c3b4', 0, 1.62, -.31, { rx: PI / 2, mat: 'metal' }); b.soft(.08, .34, .1, '#2b2928', -.2, 1.66, -.3, { round: 1, mat: 'gloss' }); hit(b, 0, 0, 1.44, 1.44, 0, 3);
    });
    spot('termcall', tc, 0, 4, 0, 2.8);
    const head = moving(tc, 9); head.y = GY + 15.2;
    head.soft(3.6, 2.8, 1.05, '#ddd0b0', 0, 0, 0, { round: .3, mat: 'paint' }); head.cyl(.34, .7, IRON, 0, -1.65, 0, MT); head.cyl(.8, .12, IRON, 0, -1.95, 0, MT); for (const s of [-1, 1]) { const q = head.group(0, .08, s * .5, s > 0 ? 0 : PI); q.part('vbez', 3.4, 2.4, .2, '#c9bb98', 0, 0, .04, PT); q.box(3, 2.1, .06, '#2f3633', 0, 0, .01, { mat: 'gloss' }); q.sphere(.06, '#8dfc7a', 1.45, -1.28, .06, { glow: 1, e: .5, mat: 'paint' }); for (let i = 0; i < 3; i++) q.cyl(.05, .06, '#8c8570', -1.4 + i * .18, -1.28, .04, { rx: PI / 2, mat: 'paint' }); }
    const face = (f) => (c, w, h) => {                       // the figure from the home page, in characters
      const RAMP = ' .:-=+*#%@', C = 30, L = 17, cw = w / C, ch = h / L; c.fillStyle = '#3d4744'; c.fillRect(0, 0, w, h); c.font = '700 ' + (ch * 1.16) + 'px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let j = 0; j < L; j++) for (let i = 0; i < C; i++) { const u = (i + .5) / C * 2 - 1, v = (j + .5) / L * 2 - 1; let b = .1 + .1 * Math.sin(i * 1.7 + j * 2.3), col = '#7f948b';
        if (Math.abs(u) < .56 && v > -.8 && v < .5) { b = .66 - u * .28; col = '#e6bd8c'; if (Math.abs(u) < .1 && v < -.45) { b = .95; } if (v < -.66) b = .9; const ey = Math.abs(v + .12) < (f === 1 ? .055 : .17) && Math.abs(Math.abs(u) - .25) < .075; if (ey) { b = 0; } if (f === 2 && Math.abs(u) < .13 && Math.abs(v - .26) < .09) b = 0; if (f !== 2 && Math.abs(u) < .13 && Math.abs(v - .27) < .05) b = .2; }
        else if (v >= .5 && Math.abs(u) < .8) { b = .85 - Math.abs(u) * .3; col = '#f1eee4'; }
        const s = RAMP[Math.max(0, Math.min(9, Math.round(b * 9)))]; if (s !== ' ') { c.fillStyle = col; c.fillText(s, (i + .5) * cw, (j + .5) * ch); } }
    };
    const FR = [0, 1, 2].map((f) => [0, 1].map((s) => head.paint(270, 196, face(f), { key: 'termcall-face-' + f, w: 2.92, h: 2.1, y: .08, z: s ? -.56 : .56, ry: s ? PI : 0, e: .7, glow: .4 })));
    const beamL = { x: tc.x + 8, y: 9, z: tc.z, r: 20, i: 1.5, c: '#ffe3b0' }; S.lights.push(beamL);

    /* contact: a letterbox big enough to find */
    const po = site(cx + 5.6, cz + 13.6, PI, (g) => {
      const W = '#a9c3cf', T = '#f2e9d6'; g.box(7.6, .24, 6.6, STONE, 0, .12, 0, { mat: 'concrete', solid: true }); g.box(6.8, 3.4, 4.8, W, 0, 1.94, -.6, { mat: 'siding', solid: true }); g.part('vplin', 6.96, .5, 4.96, STONE, 0, .48, -.6, ST); for (const x of [-3.4, 3.4]) for (const z of [-3, 1.8]) g.box(.2, 3.3, .2, T, x, 1.94, z, PT);
      gable(g, 7.2, 1.9, 5.2, 0, 3.64, -.6, ROOF, { wall: W, wm: 'siding', over: .7, trim: T }); chimney(g, 2.2, 4.2, -1.6, 2); for (const s of [-1, 1]) g.cyl(.045, 3, IRON, s * 3.4, 1.7, 3.35, { mat: 'paint', solid: true }); g.box(6.9, .05, .05, IRON, 0, 3, 3.35, PT); for (let i = 0; i < 8; i++) g.part('vawn', .86, .9, 1.7, i % 2 ? '#efe4cd' : RED, -3 + i * .86, 3.15, 2.65, FB);
      door(g, 1.9, .24, 1.82, 1.3, 2.5, '#a8503c', { bare: true, trim: T }); win(g, -1.3, 2.0, 1.82, 2.4, 1.1, { trim: T, plain: true }); g.box(2.9, .9, .7, WOOD, -1.3, .7, 2.3, { mat: 'planks', solid: true }); g.box(3.1, .07, .95, '#8a5d38', -1.3, 1.18, 2.3, WD); for (let i = 0; i < 6; i++) g.box(.46, .015, .3, ['#f4eee0', '#fff8e8', '#c3d7de', '#f4eee0', '#e8cfa4', '#f4eee0'][i], -2.2 + i * .36, 1.225 + i * .003, 2.3 + (i % 2) * .12, { ry: i * .5, mat: 'flat' }); g.cyl(.09, .1, BRASS, -.1, 1.27, 2.3, MT); g.sphere(.085, BRASS, -.1, 1.32, 2.3, MT);
      // a sign on the ridge: an envelope
      g.soft(3.3, 2, .16, T, 0, 6.5, -.55, { round: .25, mat: 'paint' }); for (const e of [-1, 1]) { const z = -.55 + e * .09; g.box(1.86, .06, .04, '#a59478', -.74, 6.74, z, { rz: -.55, mat: 'paint' }); g.box(1.86, .06, .04, '#a59478', .74, 6.74, z, { rz: .55, mat: 'paint' }); g.cyl(.24, .06, RED, 0, 6.25, z, { rx: PI / 2, mat: 'gloss' }); } for (const s of [-1, 1]) g.cyl(.04, 1.6, IRON, s * 1.1, 5.4, -.55, PT);
      sign(g, 'post', 0, 3.98, 2.35, { size: .5 }); for (const s of [-1, 1]) win(g, s * 3.42, 2, -.7, 1, 1.3, { ry: s * PI / 2, trim: T, shut: '#a8503c', flowers: true, plain: true }); win(g, 0, 2, -3.02, 1.2, 1.3, { ry: PI, trim: T, shut: '#a8503c', plain: true }); pot(g, 3.1, .24, 2.5, .8, 'flower');
      // the letterbox
      const b = g.group(5.8, 0, 2.6, .25), Y = '#c98a2c'; b.part('vplin', 2.3, .36, 1.9, STONE, 0, .18, 0, { mat: 'stone', solid: true }); b.part('cylpost', 1.3, 1.1, 1.3, IRON, 0, .84, 0, PT); b.part('vmail', 2.2, 2.6, 1.8, '#e2aa3c', 0, 2.6, 0, { mat: 'gloss', solid: { y0: GY } }); for (const s of [-1, 1]) b.part('vmail', .1, 2.7, 1.92, Y, s * 1.02, 2.6, 0, { mat: 'gloss' }); b.box(2.3, .12, 1.92, Y, 0, 1.36, 0, { mat: 'gloss' }); b.soft(1.5, .22, .08, '#241f1a', 0, 2.75, .9, { round: .8, mat: 'flat' }); b.part('vgut', 1.75, .14, .3, Y, 0, 2.95, .98, { rx: PI, mat: 'gloss' }); b.box(1.9, .42, .03, '#f6ecd2', 0, 2.05, .91, PT); b.text('me@dharun.dev', { size: .22, px: 48, y: 2.05, z: .935, glow: .6 });
    });
    spot('contact', po, 1.9, 3.1, 0, 2.6, 'write to me'); { const p = at(po, 5.5, 4.4); G.addInteract({ x: p.x, y: GY, z: p.z, r: 2.1, label: 'post a letter', use: () => openInfo('contact') }); } light(po, 3.6, 3, 4, 10, 1.3);
    const post = moving(po, 10), box = post.group(5.8, 0, 2.6, .25), letter = box.group(0, 2.75, 1.1); letter.box(1.2, .03, .8, '#f4eee0', 0, 0, 0, PT); letter.cyl(.13, .012, '#b8402f', .4, .02, .2, { mat: 'gloss' }); const flag = box.group(1.16, 2.3, 0); flag.cyl(.035, 1.3, IRON, .04, .6, 0, PT); flag.box(.05, .45, .66, RED, .04, 1.05, .3, { mat: 'gloss' });

    let shown = -1; G.on('update', (dt) => {
      if (!near(P, 80)) return; const t = G.time;
      // the pin lock: each wheel turns a beat after the one before
      dial.forEach((d, i) => { const q = t * .22 - i * .07, n = Math.floor(q), f = Math.min(1, (q - n) * 5), e = f * f * (3 - 2 * f); d.rx = (n - 1 + e) * PI / 2; });
      parcels.forEach((p, i) => { const L = 23.2, q = (t * 1.25 + i * L / 6) % L; p.x = 10.9 - q; const f = Math.max(0, q - 22); p.y = 1 + p.s / 2 - f * f * .5; p.rz = f * .5; p.visible = (p.x > 4.3 || p.x < -4.3) && q < 23; });
      const y = G.player, bx = y.x - db.x, bz = y.z - db.z; if (y.grounded && y.y > GY + .8 && y.y < GY + 1.2 && Math.abs(bz + .5) < .9 && Math.abs(bx) > 4.5 && Math.abs(bx) < 11.2 && !y.vehicle) y.x -= dt * 1.25 * (bx < 5.2 && bx > 0 ? 0 : 1);     // the belt carries you too
      { const w = G.time; boat.y = .02 + Math.sin(w * 1.1) * .05; boat.rz = Math.sin(w * .9) * .05; boat.rx = Math.sin(w * .7 + 1) * .025; }
      head.ry = tc.ry + (G.reduced ? 0 : Math.sin(t * .16) * .95); const a = head.ry; beamL.x = tc.x + Math.sin(a) * 9; beamL.z = tc.z + Math.cos(a) * 9;
      const f = t % 4.3 < .14 ? 1 : (t % 11 > 6 && Math.floor(t * 6) % 2) ? 2 : 0; if (f !== shown) { FR.forEach((l, k) => l.forEach((q) => { q.visible = k === f; })); shown = f; }
      letter.z = 1.1 + Math.max(0, Math.sin(t * .8)) * -.7; flag.rx = Math.sin(t * .8) > .2 ? 0 : -1.5 * Math.min(1, (.2 - Math.sin(t * .8)) * 3);
    });
  }
}
