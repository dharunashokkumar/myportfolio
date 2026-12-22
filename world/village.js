/* village.js: three districts. the workshops (one building per project, shaped like what the
   project does), the library (everything i've written, plus cs archive and aisoul) and the
   harbour (dropbin, termcall, the post hut and the jetty).
   the words come from the project pages. if a page changes, change them here too. */
import { hex, rng } from './engine.js';

const INK = '#3b3835', CREAM = '#f6f1e6', BLUE = '#9CCDE8', PEACH = '#F6BD78', YELLOW = '#F7DD72', GREEN = '#B7DFA4', PURPLE = '#CDB6EC', GREY = '#D1D1D1';
const WOOD = '#c79a6b', WOOD2 = '#a97f55', CARD = '#cf9f68', STONE = '#bdb8ae', STONE2 = '#d6d0c4', ROOF = '#c98f7d', PANE = '#efd9a2', LEAF = '#8fb884', LEAF2 = '#a9cb95', DARK = '#57514c', IRON = '#7b7a78';
const FLOWERS = [YELLOW, PEACH, PURPLE, '#e8a99b', CREAM];
const PI = Math.PI, GY = 2;
const shade = (c, k) => hex(c).map((v) => Math.min(1, v * k));
const R = rng(424), rr = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];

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
  function win(g, x, y, z, w, h, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), t = o.trim || CREAM;
    q.box(w + .26, h + .26, .12, t, 0, 0, .03); q.box(w, h, .1, o.pane || PANE, 0, 0, .065, { glow: o.dark ? 0 : .9, ink: .5 });
    if (w > .6) q.box(.07, h, .05, t, 0, 0, .125, { ink: 0 }); q.box(w, .07, .05, t, 0, h * .12, .127, { ink: 0 });
    q.box(w + .44, .13, .3, o.sill || shade(t, .88), 0, -h / 2 - .16, .14);
    if (o.shut) for (const s of [-1, 1]) { q.box(w * .5, h + .12, .08, o.shut, s * (w * .75 + .16), 0, .05); q.box(w * .3, .06, .04, shade(o.shut, .8), s * (w * .75 + .16), h * .2, .1, { ink: 0 }); q.box(w * .3, .06, .04, shade(o.shut, .8), s * (w * .75 + .16), -h * .2, .1, { ink: 0 }); }
    if (o.flowers) { q.box(w + .2, .26, .32, WOOD, 0, -h / 2 - .32, .3); blooms(q, w, .28, 0, -h / 2 - .14, .3, Math.round(w * 5)); }
    if (o.hood) q.wedge(w + .6, .36, .6, o.hood, 0, h / 2 + .34, .32);
  }
  function blooms(g, w, d, x, y, z, n) { for (let i = 0; i < n; i++) { const px = x + ((i + .5) / n - .5) * w, pz = z + rr(-.4, .4) * d, s = rr(.14, .22); g.box(s, s + .06, s, i % 2 ? LEAF : LEAF2, px, y + .06, pz, { ink: 0, sway: .02 }); if (i % 3 !== 1) g.box(.12, .12, .12, pick(FLOWERS), px, y + .24 + rr(0, .08), pz, { ink: 0, sway: .04 }); } }
  function door(g, x, y, z, w, h, c, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), t = o.trim || CREAM;
    q.box(w + .36, h + .2, .16, t, 0, h / 2 + .1, .05); q.box(w, h, .14, c, 0, h / 2, .09);
    const n = Math.max(2, Math.round(w / .38)); for (let i = 1; i < n; i++) q.box(.03, h - .1, .02, shade(c, .72), -w / 2 + w * i / n, h / 2, .165, { ink: 0 });
    q.box(w * .56, h * .24, .05, PANE, 0, h * .74, .165, { glow: .9 }); q.box(.1, .1, .1, YELLOW, w * .36, h * .45, .2, { ink: .4 }); q.box(w + .5, .1, .5, STONE2, 0, .05, .4);
    if (!o.bare) { q.box(.08, .08, .4, IRON, 0, h + .5, .22, { ink: 0 }); q.box(.24, .3, .24, '#f4d68f', 0, h + .36, .42, { glow: 1, ink: .7 }); q.box(.32, .07, .32, IRON, 0, h + .54, .42, { ink: 0 }); }
  }
  function sign(g, str, x, y, z, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), t = q.text(str, { size: o.size || .5, px: o.px || 40, color: o.color || INK, z: .1, glow: o.glow ?? .35, pad: .1 });
    const w = (o.w || t.w + .3), h = (o.h || t.h + .16); if (!o.flat) { q.box(w + .16, h + .16, .1, o.edge || WOOD2, 0, 0, 0); q.box(w, h, .12, o.bg || CREAM, 0, 0, .02, { ink: .3 }); } return q;
  }
  function gable(g, w, h, d, x, y, z, c, o = {}) {
    const q = g.group(x, y, z, o.ry || 0), a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + (o.eave ?? .55), n = o.n || Math.max(3, Math.round(L / .62)), co = Math.cos(a), si = Math.sin(a);
    q.prism(w, h, d, o.wall || CREAM, 0, h / 2, 0, { ink: 0 });
    for (const s of [1, -1]) for (let i = 0; i < n; i++) { const t = (i + .5) / n * L, off = .1 + (i % 2) * .012; q.box(w + (o.over ?? .7), .14, L / n + .12, shade(c, .92 + R() * .13), 0, h - t * si + off * co, s * (t * co + off * si), { rx: s * (a - .05), ink: .75 }); }
    q.box(w + (o.over ?? .7) + .12, .24, .42, shade(c, .84), 0, h + .16, 0); return q;
  }
  function chimney(g, x, y, z, h, c = '#c7a08d') { g.box(.8, h, .8, c, x, y + h / 2, z); g.box(1, .22, 1, shade(c, .85), x, y + h, z); g.box(.4, .4, .4, DARK, x, y + h + .25, z, { ink: .4 }); for (let i = 0; i < 4; i++) g.box(.3, .13, .03, shade(c, .84), x + (i % 2 ? .2 : -.18), y + .3 + i * h * .22, z + .41, { ink: 0 }); }
  function crate(g, x, y, z, s = .9, ry = 0, c = CARD, o = {}) { const q = g.group(x, y, z, ry); q.box(s, s, s, c, 0, s / 2, 0, { solid: o.solid ?? true }); const k = s * .13, e = shade(c, .86); for (const f of [-1, 1]) { q.box(s + .04, k, .03, e, 0, s - k / 2, f * (s / 2 + .012), { ink: .4 }); q.box(s + .04, k, .03, e, 0, k / 2, f * (s / 2 + .012), { ink: .4 }); q.box(.03, k, s, e, f * (s / 2 + .012), s - k / 2, 0, { ink: .4 }); q.box(k, s * .74, .03, e, 0, s / 2, f * (s / 2 + .01), { ink: .4 }); } return q; }
  function barrel(g, x, z, y = 0, c = WOOD) { g.cyl(.42, 1.05, c, x, y + .525, z, { solid: true }); g.cyl(.45, .09, IRON, x, y + .28, z, { ink: 0 }); g.cyl(.45, .09, IRON, x, y + .8, z, { ink: 0 }); g.cyl(.36, .04, shade(c, .8), x, y + 1.06, z, { ink: 0 }); }
  function planter(g, x, z, w = 1.6, ry = 0, c = WOOD) { const q = g.group(x, 0, z, ry); q.box(w, .5, .6, c, 0, .25, 0, { solid: true }); q.box(w + .08, .1, .68, shade(c, .86), 0, .5, 0); blooms(q, w - .2, .3, 0, .58, 0, Math.round(w * 5)); }
  function bench(g, x, z, ry = 0, c = WOOD) { const q = g.group(x, 0, z, ry); q.box(1.9, .12, .24, c, 0, .52, .14); q.box(1.9, .12, .24, c, 0, .52, -.14); q.box(1.9, .24, .08, c, 0, .92, -.3, { rx: -.12 }); for (const s of [-1, 1]) { q.box(.12, .5, .5, IRON, s * .75, .25, 0, { ink: .5 }); q.box(.1, .5, .08, IRON, s * .75, .8, -.27, { ink: 0 }); } q.box(1.9, .58, .56, c, 0, .29, 0, { solid: true, ink: 0 }).set({ w: 1.7, h: .3, y: .3, d: .3 }); }
  function lamp(g, x, z, lit, h = 3.4) { const q = g.group(x, 0, z); q.box(.5, .24, .5, STONE, 0, .12, 0); q.box(.16, h, .16, '#6f6c69', 0, h / 2, 0, { solid: true, ink: .5 }); q.box(.62, .1, .62, '#6f6c69', 0, h, 0); q.box(.44, .56, .44, '#f6d991', 0, h + .33, 0, { glow: 1, ink: .8 }); q.pyr(.76, .34, .76, '#6f6c69', 0, h + .78, 0); if (lit) light(g, x, h - .1, z, 13, 1.7); }
  function tree(g, x, z, s = 1, c = LEAF) { const q = g.group(x, 0, z, rr(0, 1.5)); q.box(.42 * s, 2.3 * s, .42 * s, '#a07b58', 0, 1.15 * s, 0, { solid: true, ink: .5 }); q.box(2.5 * s, 1.5 * s, 2.4 * s, c, 0, 2.7 * s, 0, { ink: 0, sway: .04 }); q.box(1.8 * s, 1.2 * s, 1.9 * s, shade(c, 1.07), .2 * s, 3.8 * s, -.1, { ink: 0, sway: .06 }); q.box(1.1 * s, .8 * s, 1.1 * s, shade(c, 1.14), -.2 * s, 4.6 * s, .1, { ink: 0, sway: .08 }); q.box(1 * s, .9 * s, 1.1 * s, shade(c, .93), 1.2 * s, 2.5 * s, .6 * s, { ink: 0, sway: .05 }); }
  function bush(g, x, z, s = 1) { g.box(s, s * .7, s * .9, LEAF, x, s * .35, z, { ink: 0, sway: .02 }); g.box(s * .7, s * .55, s * .7, LEAF2, x + s * .3, s * .6, z + s * .1, { ink: 0, sway: .03 }); if (R() < .7) g.box(.14, .14, .14, pick(FLOWERS), x - s * .2, s * .75, z + s * .3, { ink: 0, sway: .04 }); }
  function fence(g, x0, z0, x1, z1, c = CREAM) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / .62)), a = Math.atan2(-(z1 - z0), x1 - x0), q = g.group(x0, 0, z0, a); for (let i = 0; i <= n; i++) q.box(.15, .82 + (i % 2) * .1, .09, shade(c, .97 + R() * .06), L * i / n, .43, 0, { ink: .7 }); q.box(L, .09, .06, shade(c, .9), L / 2, .3, -.06, { ink: .4 }); q.box(L, .09, .06, shade(c, .9), L / 2, .64, -.06, { ink: .4 }); q.box(L, .7, .1, shade(c, .9), L / 2, .35, -.05, { ink: 0, solid: true }).set({ h: .06, y: .47 }); }
  function paving(g, x0, x1, z0, z1, s = 1.5, cs = ['#ddd6c8', '#d3ccbe', '#e4decf', '#cdc6ba'], skip) { for (let z = z0, j = 0; z < z1 - .1; z += s, j++) for (let x = x0 - (j % 2) * s * .5; x < x1 - .1; x += s) { const a = Math.max(x, x0), b = Math.min(x + s, x1); if (b - a < .3 || (skip && skip((a + b) / 2, z + s / 2))) continue; g.box(b - a - .06, .1, Math.min(s, z1 - z) - .06, pick(cs), (a + b) / 2, .03 + R() * .018, z + Math.min(s, z1 - z) / 2, { ink: .3 }); } }
  function ring(g, r, n, t, d, c, x, y, z, o = {}) { const q = g.group(x, y, z, o.ry || 0); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; q.box(2 * PI * r / n + t * .45, t, d, Array.isArray(c) && typeof c[0] !== 'number' ? c[i % c.length] : c, Math.sin(a) * r, Math.cos(a) * r, 0, { rz: -a, ink: o.ink ?? .6 }); } return q; }
  function bunting(g, a, b, n = 11) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); const q = g.group(a[0], a[1], a[2], ry); let px = 0, py = 0; for (let i = 1; i <= n; i++) { const t = i / n, x = L * t, y = (b[1] - a[1]) * t - Math.sin(t * PI) * L * .1; q.box(Math.hypot(x - px, y - py), .035, .035, INK, (x + px) / 2, (y + py) / 2, 0, { rz: Math.atan2(y - py, x - px), ink: 0 }); q.box(.3, .34, .03, [BLUE, PEACH, YELLOW, GREEN, PURPLE][i % 5], (x + px) / 2, (y + py) / 2 - .2, 0, { ink: .6, sway: .05 }); px = x; py = y; } }
  function books(g, x, y, z, w, h, o = {}) { let p = 0; const cs = o.c || [BLUE, PEACH, YELLOW, GREEN, PURPLE, GREY, ROOF, CREAM]; while (p < w - .1) { const t = Math.min(rr(.13, .3), w - p), H = h * rr(.68, .96); g.box(t - .015, H, o.d || .34, shade(pick(cs), rr(.86, 1.02)), x - w / 2 + p + t / 2, y + H / 2, z, { ink: .55 }); p += t; } }
  function shelf(g, x, y, z, w, h, rows, o) { g.box(w + .2, h + .2, .5, o && o.frame || WOOD2, x, y + h / 2, z); g.box(w, h, .42, '#6d5b4c', x, y + h / 2, z + .06, { ink: 0 }); for (let i = 0; i < rows; i++) { const H = h / rows; g.box(w, .07, .46, WOOD, x, y + i * H + .03, z + .1, { ink: .3 }); books(g, x, y + i * H + .07, z + .16, w - .06, H - .1, { ...o, d: .3 }); } }
  const legs = (g, w, d, h, t, c, x, y, z, o) => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(t, h, t, c, x + a * w / 2, y + h / 2, z + b * d / 2, o); };

  const near = (d, r = 70) => (G.player.x - d.x) ** 2 + (G.player.z - d.z) ** 2 < r * r;

  workshops(); library(); harbour();

  /* ================================================================ the workshops == */
  function workshops() {
    const P = G.terrain.PLACES.workshops, cx = P.x, cz = P.z;
    site(cx, cz, 0, (g) => {                                  // the street itself
      paving(g, -5.2, 5.4, -15.6, 15.6, 1.45);
      paving(g, -5.4, -11, 0, 0);
      for (let i = 0; i < 7; i++) g.box(rr(.5, .9), .1, rr(.5, .9), '#d3ccbe', -14.4 + i * 1.35, .03, -14.2 + Math.sin(i) * .5 + i * .25, { ry: rr(0, 1), ink: .3 });   // stepping stones from the plaza
      for (const s of [-1, 1]) { g.box(.5, 4.7, .5, WOOD, s * 5.2, 2.35, -15.3, { solid: true }); g.box(.8, .4, .8, STONE, s * 5.2, .2, -15.3); g.box(.7, .16, .7, WOOD2, s * 5.2, 4.75, -15.3); g.box(1.5, .2, .2, WOOD2, s * 4.6, 3.9, -15.3, { rz: s * -.8 }); }
      g.box(11.6, .42, .4, WOOD, 0, 4.55, -15.3); sign(g, 'the workshops', 0, 5.2, -15.3, { size: .74, ry: PI, bg: YELLOW }); sign(g, 'the workshops', 0, 5.2, -15.1, { size: .74, bg: YELLOW });
      lamp(g, -4.4, -11.2, true); lamp(g, 4.5, -4.8, false); lamp(g, -4.4, 5.9, true); lamp(g, 4.5, 14.9, true);
      bunting(g, [-5.2, 4.4, -3.2], [5.4, 4.6, -5.2]); bunting(g, [-5.2, 4.8, 6.4], [5.4, 4.2, 5.2]);
      // a table of half-finished things in the middle of the street
      g.box(3, .14, 1.3, WOOD, -.2, .95, 1, { solid: true }); legs(g, 2.6, .9, .9, .14, WOOD2, -.2, 0, 1); crate(g, -1, 1.02, 1, .42, .3, BLUE, { solid: false }); g.box(.8, .05, .5, CREAM, .1, 1.05, 1.1, { ry: .2 }); g.box(.5, .05, .4, YELLOW, .3, 1.09, .9, { ry: -.3 }); g.cyl(.12, .26, PEACH, .85, 1.15, 1.2); g.box(.07, .4, .07, WOOD2, .85, 1.35, 1.2, { rz: .3, ink: 0 });
      g.box(.5, .5, .5, PURPLE, -1.9, .3, 2, { solid: true, ry: .4 }); g.box(.5, .5, .5, GREEN, 1.6, .3, .2, { solid: true, ry: .1 });
      planter(g, -4.7, -9, 1.5, PI / 2); planter(g, 4.9, 5.3, 1.4, 0); bench(g, 4.6, -5.9, -PI / 2 - .1);
      tree(g, -13.4, -12.9, .9); bush(g, -11.5, -13.2, .9); bush(g, -15, -11.7, 1); bush(g, 15.2, -4.8, .9); bush(g, 15.2, 5.1, 1); bush(g, -14.9, -2.9, .9); bush(g, -14.9, 6.9, .8);
    });

    /* open clearing engine: a clearing house. the scale tips when a trade arrives and settles back to zero */
    const ce = site(cx + 10, cz - 10.4, -PI / 2, (g) => {
      const W = '#f1eadb'; g.box(9.6, .5, 8.8, STONE, 0, .25, 0, { solid: true }); g.box(6.4, .26, 1, STONE2, 0, .13, 4.7, { solid: true });
      g.box(8.3, 5.2, 5.9, W, 0, 3.1, -1.2, { solid: true }); g.box(8.5, .5, 6.1, shade(BLUE, .9), 0, .85, -1.2); g.box(8.5, .16, 6.1, STONE2, 0, 4.3, -1.2, { ink: .5 });
      for (const x of [-3.7, -1.55, 1.55, 3.7]) { g.box(1, .3, 1, STONE2, x, .65, 3.5); g.cyl(.4, 4.3, W, x, 2.9, 3.5, { solid: true }); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; g.box(.07, 4.1, .07, shade(W, .86), x + Math.sin(a) * .39, 2.9, 3.5 + Math.cos(a) * .39, { ink: 0, ry: a }); } g.box(.85, .16, .85, STONE2, x, 5.1, 3.5); g.box(1.05, .26, 1.05, STONE2, x, 5.3, 3.5); }
      g.box(9.2, .9, 8.4, W, 0, 5.9, 0); g.box(9.5, .2, 8.7, STONE2, 0, 6.42, 0); sign(g, 'open clearing engine', 0, 5.9, 4.24, { size: .56, flat: true, glow: .5 });
      for (let i = 0; i < 15; i++) g.box(.3, .2, .16, STONE2, -4.3 + i * .614, 6.24, 4.28, { ink: .5 });
      gable(g, 8.3, 1.9, 9.2, 0, 6.5, 0, '#a9bcc6', { ry: PI / 2, wall: '#e8dfcc', over: .3, eave: .3 }); g.cyl(.62, .14, YELLOW, 0, 7.25, 4.2, { rx: PI / 2 }); g.text('= 0', { size: .42, px: 40, x: 0, y: 7.25, z: 4.3 });
      door(g, 0, .5, 1.76, 1.7, 3, shade(BLUE, .8), { trim: STONE2 }); win(g, -2.7, 2.7, 1.76, 1, 1.7, { trim: STONE2 }); win(g, 2.7, 2.7, 1.76, 1, 1.7, { trim: STONE2 });
      for (const s of [-1, 1]) for (const z of [-3, -1.2, .6]) win(g, s * 4.16, 2.8, z, .9, 1.8, { ry: s * PI / 2, trim: STONE2 });
      for (const x of [-2.6, 0, 2.6]) win(g, x, 2.8, -4.16, .9, 1.8, { ry: PI, trim: STONE2 });
      g.box(2.6, 1.2, 2.6, STONE2, 0, 8.5, -.6); g.box(2, .4, 2, STONE, 0, 9.3, -.6); g.box(.5, 3.6, .5, shade(YELLOW, .86), 0, 11.1, -.6); g.box(.9, .3, .9, shade(YELLOW, .8), 0, 9.65, -.6); g.pyr(.7, .7, .7, YELLOW, 0, 13.4, -.6);
      ['a', 'b', 'c'].forEach((t, i) => { const x = [-4.2, 3.9, 4.6][i], z = [4.85, 4.9, 4.9][i]; crate(g, x, 0, z, .62, i * .2 - .1, [BLUE, PEACH, GREEN][i]); g.text(t, { size: .4, px: 40, x, y: .33, z: z + .36, ry: i * .2 - .1 }); });
    });
    spot('open-clearing-engine', ce, 0, 5, 0, 3); light(ce, 0, 4, 4.4, 9, 1.1);
    const sc = moving(ce, 9); sc.y = GY + 12.9; const off = at(ce, 0, -.6); sc.x = off.x; sc.z = off.z;
    const beam = sc.group(0, 0, 0); beam.box(7.4, .26, .34, YELLOW, 0, 0, 0); beam.box(1, .5, .44, shade(YELLOW, .86), 0, 0, 0); const pans = [];
    for (const s of [-1, 1]) { const p = beam.group(s * 3.5, 0, 0); beam.box(.3, .42, .5, shade(YELLOW, .8), s * 3.5, 0, 0); for (const k of [-1, 1]) p.box(.05, 2.3, .05, INK, k * .42, -1.12, 0, { rz: k * .36, ink: 0 }); p.box(2, .14, 1.7, shade(YELLOW, .9), 0, -2.3, 0); for (const k of [-1, 1]) { p.box(2, .18, .08, YELLOW, 0, -2.16, k * .82, { ink: .5 }); p.box(.08, .18, 1.7, YELLOW, k * 1, -2.16, 0, { ink: .5 }); } if (s < 0) { p.box(.6, .6, .6, BLUE, -.4, -1.92, .1, { ry: .2 }); p.box(.55, .55, .55, PEACH, .35, -1.95, -.1); p.box(.45, .45, .45, GREEN, 0, -1.42, 0, { ry: .5 }); } else p.box(1, .95, 1, PURPLE, 0, -1.75, 0, { ry: .1 }); pans.push(p); }

    /* indie market analyst: a market stall, with an observatory for looking closely */
    const im = site(cx + 9.6, cz + .1, -PI / 2, (g) => {
      const W = '#e3d6f0'; g.box(8, .24, 7.6, STONE, 0, .12, -.1, { solid: true });
      g.box(7.4, 4, 5.8, W, 0, 2.2, -.9, { solid: true }); for (const x of [-3.7, 3.7]) for (const z of [-3.75, 1.95]) g.box(.3, 4, .3, CREAM, x, 2.2, z); g.box(7.6, .4, 6, shade(PURPLE, .85), 0, .45, -.9);
      g.box(7.9, .34, 6.3, CREAM, 0, 4.36, -.9); for (const s of [-1, 1]) { g.box(.12, .5, 6, CREAM, s * 3.8, 4.8, -.9, { ink: .6 }); } g.box(7.6, .5, .12, CREAM, 0, 4.8, -3.9, { ink: .6 });
      sign(g, 'indie market analyst', 0, 4.95, 2.25, { size: .5, bg: CREAM, edge: shade(PURPLE, .7) });
      for (let i = 0; i < 9; i++) { const x = -3.4 + i * .85; g.box(.84, .12, 2, i % 2 ? CREAM : PURPLE, x, 3.45, 2.95, { rx: .36, ink: .7 }); g.box(.84, .32, .08, i % 2 ? CREAM : PURPLE, x, 2.98, 3.9, { ink: .7, sway: .02 }); } for (const s of [-1, 1]) g.box(.14, 3, .14, WOOD2, s * 3.7, 1.6, 3.7, { solid: true });
      // the counter: baskets of candles, by the kilo
      g.box(4.7, 1, 1, WOOD, -1.2, .74, 3, { solid: true }); g.box(4.9, .12, 1.2, shade(WOOD, 1.12), -1.2, 1.3, 3); for (let i = 0; i < 9; i++) g.box(.44, .9, .05, shade(WOOD, .9 + (i % 2) * .1), -3.3 + i * .52, .72, 3.52, { ink: .5 });
      for (let i = 0; i < 4; i++) { const x = -2.9 + i * 1.14; g.box(.95, .3, .8, CARD, x, 1.5, 3, { rx: .14 }); for (let k = 0; k < 5; k++) { const h = rr(.2, .5), c = pick([shade(GREEN, .9), '#dda193']); g.box(.13, h, .13, c, x - .34 + k * .17, 1.6 + h / 2, 3 + rr(-.15, .15), { ink: .6 }); g.box(.04, h + .24, .04, INK, x - .34 + k * .17, 1.6 + h / 2, 3, { ink: 0 }); } }
      door(g, 2.6, .24, 2.01, 1.4, 2.6, shade(PURPLE, .74), { bare: true }); win(g, -1.3, 2.5, 2.01, 3.4, 1.1, { trim: CREAM });
      for (const s of [-1, 1]) { win(g, s * 3.71, 2.4, -.2, 1.2, 1.3, { ry: s * PI / 2, shut: PURPLE, flowers: true }); win(g, s * 3.71, 2.4, -2.5, .8, 1.3, { ry: s * PI / 2 }); }
      win(g, -1.8, 2.5, -3.81, 1.2, 1.3, { ry: PI, shut: PURPLE }); win(g, 1.8, 2.5, -3.81, 1.2, 1.3, { ry: PI, shut: PURPLE });
      // the observatory
      g.cyl(2.75, 2.3, CREAM, 0, 5.65, -1.1); g.cyl(2.9, .26, shade(PURPLE, .8), 0, 6.8, -1.1); g.cyl(2.9, .2, STONE2, 0, 4.66, -1.1); g.sphere(2.7, '#a9c9d8', 0, 6.85, -1.1); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + .39; win(g, Math.sin(a) * 2.7, 5.7, -1.1 + Math.cos(a) * 2.7, .6, .9, { ry: a }); }
      g.box(1.3, .3, 1.3, IRON, 0, 9.5, -1.1); g.box(.3, .9, .3, IRON, 0, 9.9, -1.1);
      // a chart on an easel, because every stall has a board
      const e = g.group(4.25, 0, 4.5, -.35); e.box(.1, 1.9, .1, WOOD2, -.6, .95, 0, { rx: -.1, solid: true }); e.box(.1, 1.9, .1, WOOD2, .6, .95, 0, { rx: -.1, solid: true }); e.box(1.7, 1.2, .08, WOOD, 0, 1.35, 0, { rx: -.1 });
      e.paint(256, 176, (c, w, h) => { c.fillStyle = '#fbf7ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ddd5c4'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(0, h * i / 5); c.lineTo(w, h * i / 5); c.stroke(); } const q = rng(9); let y = 120; for (let i = 0; i < 13; i++) { const n = Math.max(24, Math.min(150, y - 5 + (q() - .5) * 52)), x = 16 + i * 18; c.strokeStyle = INK; c.beginPath(); c.moveTo(x + 5, Math.min(y, n) - 12); c.lineTo(x + 5, Math.max(y, n) + 10); c.stroke(); c.fillStyle = n < y ? '#9ccb88' : '#dc9f8e'; c.fillRect(x, Math.min(y, n), 11, Math.abs(y - n) + 3); c.strokeRect(x, Math.min(y, n), 11, Math.abs(y - n) + 3); y = n; } }, { w: 1.55, h: 1.06, y: 1.35, z: .06, rx: -.1 });
    });
    spot('indie-market-analyst', im, 2.4, 3.6, 0, 2.6); light(im, -1, 2.7, 3.4, 8, 1.1);
    const lens = moving(im, 9); { const p = at(im, 0, -1.1); lens.at(p.x, GY + 10.2, p.z, im.ry); }
    lens.box(.34, 2.3, .34, WOOD2, 0, .9, 0, { rz: 0 }); lens.box(.46, .3, .46, YELLOW, 0, 2, 0); ring(lens, 1.75, 16, .34, .4, shade(PURPLE, .72), 0, 3.95, 0); lens.cyl(1.62, .06, '#d6ebf2', 0, 3.95, 0, { rx: PI / 2, glow: .35 });
    [[-.8, -.5, .7, GREEN], [-.3, -.1, .9, GREEN], [.2, .1, .6, '#dc9f8e'], [.7, .5, .9, GREEN]].forEach(([x, y, h, c]) => { lens.box(.34, h, .14, c, x, 3.95 + y, 0, { ink: .8 }); lens.box(.07, h + .5, .1, INK, x, 3.95 + y, 0, { ink: 0 }); });

    /* alternative data: ledgers on three floors. the stairs are real, and stop at silver */
    const ad = site(cx + 10, cz + 10.7, -PI / 2, (g) => {
      const B = '#cf9f78', V = '#cfd2d3', A = '#ecd07a'; g.box(9.5, .2, 8.8, STONE, 0, .1, 0, { solid: true });
      const floor = (x, w, d, z, y, h, c, name, fx) => { g.box(w, h, d, c, x, y + h / 2, z, { solid: true }); g.box(w + .26, .3, d + .26, shade(c, .8), x, y + h - .1, z, { solid: true }); g.box(w + .1, .24, d + .1, shade(c, .8), x, y + .13, z, { ink: .6 }); for (const s of [-1, 1]) g.box(.26, h - .3, .26, shade(c, .88), x + s * (w / 2 - .06), y + h / 2, z + d / 2 - .06); sign(g, name, fx, y + h - .64, z + d / 2 + .06, { size: .34, bg: CREAM, edge: shade(c, .7) }); };
      floor(-1, 7.4, 8, 0, .1, 3.7, B, 'bronze · raw', 1); floor(-1.9, 5.6, 7.4, -.1, 3.8, 3.2, V, 'silver · normalised', -1.9); floor(-2.6, 4.2, 5.6, -.6, 7, 2.9, A, 'gold · as of today', -2.6);
      door(g, -3.4, .2, 4.02, 1.5, 2.5, '#9b7454', { trim: shade(B, 1.14) }); shelf(g, .6, .5, 3.94, 3.5, 2.05, 2, { c: ['#b88a63', '#c99b74', '#dcb591', '#a77b57'], frame: '#8d6a4d' });
      shelf(g, -1.9, 4.95, 3.5, 4.2, 1.05, 1, { c: ['#b8bdc0', '#d9dcdd', '#a5abb0', '#c8d3da'], frame: '#92979a' }); shelf(g, -2.6, 7.5, 2.1, 2.9, 1.4, 1, { c: [YELLOW, '#e0bd57', '#f3e3a3', '#d9b04c'], frame: '#a98a3e' });
      g.box(4.6, .3, 6, shade(A, .84), -2.6, 10.02, -.6); gable(g, 4.5, 1.3, 6, -2.6, 10.1, -.6, '#d8b656', { wall: A, over: .5, eave: .4 }); g.box(.24, 1.1, .24, IRON, -2.6, 12, -.6); g.box(.7, .5, .7, YELLOW, -2.6, 12.6, -.6, { ry: .78 });
      sign(g, 'alt-data platform', -1, 4.3, 4.14, { size: .5, bg: CREAM, edge: '#8d6a4d' });
      // stairs: up the side to the bronze roof, then to the silver one
      const flight = (x, z0, y0, y1, len, w, ry) => { const q = g.group(x, 0, z0, ry); q.wedge(w, y1 - y0, len, STONE2, 0, (y0 + y1) / 2, 0, { solid: true }); const n = Math.round((y1 - y0) / .29); for (let i = 0; i < n; i++) q.box(w + .04, .1, len / n + .06, i % 2 ? WOOD : shade(WOOD, 1.08), 0, y0 + (i + .6) * (y1 - y0) / n + .02, len / 2 - (i + .5) * len / n, { ink: .8 }); for (let i = 0; i <= 4; i++) q.box(.1, 1.1, .1, WOOD2, w / 2 - .04, y0 + (y1 - y0) * i / 4 + .55, len / 2 - len * i / 4, { ink: .6 }); q.box(.1, .1, Math.hypot(len, y1 - y0), WOOD2, w / 2 - .04, (y0 + y1) / 2 + 1.1, 0, { rx: Math.atan2(y1 - y0, len), ink: .6 }); };
      flight(3.55, .55, .2, 3.86, 6.4, 1.6, 0); g.box(1.6, 3.76, 1.5, STONE2, 3.55, 1.98, -3.4, { solid: true }); for (const z of [-4.1, -2.75]) g.box(.1, 1.1, .1, WOOD2, 4.3, 4.4, z, { ink: .6 }); g.box(.1, .1, 1.4, WOOD2, 4.3, 4.95, -3.4, { ink: .6 });
      flight(1.85, .3, 3.86, 7.05, 5.4, 1.5, PI); g.box(1.5, 3.2, 1.1, V, 1.85, 5.46, 3.5, { solid: true }); g.box(1.5, .1, .1, WOOD2, 1.85, 8, 4, { ink: .6 }); for (const x of [1.2, 2.55]) g.box(.1, 1, .1, WOOD2, x, 7.5, 4, { ink: .6 });
      win(g, -4.71, 2.1, -1.8, 1, 1.4, { ry: -PI / 2 }); win(g, -4.71, 2.1, 1.4, 1, 1.4, { ry: -PI / 2 }); win(g, -4.71, 5.4, 0, 1.6, 1.2, { ry: -PI / 2 }); win(g, -4.71, 8.4, -.6, 1.2, 1.1, { ry: -PI / 2 });
      for (const x of [-3, .4]) win(g, x, 2.1, -4.02, 1.2, 1.3, { ry: PI }); win(g, -1.9, 5.4, -3.82, 2, 1.2, { ry: PI }); win(g, -2.6, 8.4, -3.42, 1.2, 1.1, { ry: PI });
      g.box(.24, .24, 4, WOOD2, -4.3, 9.4, 2.9); g.box(.18, 1.9, .18, WOOD2, -4.3, 8.9, 1.6, { rx: .8 }); g.cyl(.24, .16, IRON, -4.3, 9.15, 4.7, { rz: PI / 2 });    // the hoist
      g.box(.9, .22, .7, B, -2.2, .31, 4.6, { ry: .2 }); g.box(.8, .2, .65, A, -2.15, .52, 4.6, { ry: -.1 }); g.box(.8, .2, .65, V, -2.2, .72, 4.62, { ry: .3 });
    });
    spot('alt-data-platform', ad, -3.4, 4.9, 0, 2.6, 'read about the alternative data platform');
    const hoist = moving(ad, 12), rope = hoist.box(.05, 1, .05, INK, -4.3, 8, 4.7, { ink: 0 }), load = hoist.group(-4.3, 5, 4.7); load.box(.9, .24, .7, '#c99b74', 0, .1, 0); load.box(.8, .22, .62, '#cfd2d3', 0, .34, 0, { ry: .1 }); load.box(.8, .2, .62, YELLOW, 0, .56, 0, { ry: -.1 }); load.box(.95, .05, .12, INK, 0, .7, 0, { ink: 0 });

    /* rler: a chart you could live in */
    const rl = site(cx - 9.2, cz - 7.1, PI / 2, (g) => {
      const UP = '#a8d295', DN = '#e2a898'; g.box(7.7, .3, 6.9, STONE, 0, .15, 0, { solid: true }); g.box(2.4, .16, .8, STONE2, 0, .08, 3.7);
      const candle = (x, z, y1, wick, c, w = 2.34, d = 2.9) => { g.box(w, y1 - .3, d, c, x, .3 + (y1 - .3) / 2, z, { solid: true }); g.box(w + .16, .26, d + .16, shade(c, .84), x, y1, z, { solid: true }); g.box(w + .1, .3, d + .1, shade(c, .84), x, .5, z, { ink: .6 }); if (wick) { g.box(.3, wick, .3, DARK, x, y1 + wick / 2, z); g.box(.44, .14, .44, DARK, x, y1 + .2, z, { ink: 0 }); } for (let y = 3.2; y < y1 - .8; y += 2.7) g.box(w + .06, .1, d + .06, shade(c, .9), x, y, z, { ink: .4 }); };
      candle(-2.45, 1.7, 3.7, 1.3, UP); candle(0, 1.8, 5.2, 1.4, UP, 2.4); candle(2.45, 1.7, 2.9, 0, DN);
      candle(-2.45, -1.6, 6.6, 1.8, DN); candle(0, -1.6, 9, 2, UP); candle(2.45, -1.6, 12, 2.4, UP);
      door(g, 0, .3, 3.27, 1.3, 2.5, shade(UP, .72)); sign(g, 'rler', 0, 4.25, 3.3, { size: .8, bg: CREAM });
      win(g, -2.45, 2, 3.17, .9, 1.2, { flowers: true }); win(g, 2.45, 1.75, 3.17, .9, 1, { flowers: true });
      win(g, -2.45, 5, -.12, .8, 1); win(g, 0, 7.3, -.12, .8, 1.1); win(g, 2.45, 7.2, -.12, .8, 1.1); win(g, 2.45, 10, -.12, .8, 1.1);
      for (const y of [2, 4.7, 7.4, 10]) win(g, 3.63, y, -1.6, .8, 1.1, { ry: PI / 2 }); win(g, 3.63, 1.8, 1.7, .8, .9, { ry: PI / 2 }); for (const y of [2, 4.8]) win(g, -3.63, y, -1.6, .8, 1.1, { ry: -PI / 2 }); win(g, -3.63, 2, 1.7, .8, 1.1, { ry: -PI / 2 });
      for (const [x, ys] of [[-2.45, [2, 4.8]], [0, [2, 4.8, 7.4]], [2.45, [2, 4.8, 7.4, 10]]]) for (const y of ys) win(g, x, y, -3.06, .8, 1.1, { ry: PI });
      // the robot's blackboard, up on the short candle
      g.box(1.7, 1.15, .1, WOOD2, 2.45, 4.35, -.06); g.paint(200, 128, (c, w, h) => { c.fillStyle = '#5f6e66'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1ede0'; c.strokeStyle = 'rgba(241,237,224,.7)'; c.lineWidth = 2; c.font = '900 22px Merriweather, serif'; c.textAlign = 'center'; c.fillText('q', 28, 34); c.fillText('buy', 82, 34); c.fillText('wait', 152, 34); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { c.strokeRect(50 + k * 68, 46 + i * 25, 62, 20); c.globalAlpha = [.2, .7, .5, .15, .85, .3][i * 2 + k]; c.fillRect(52 + k * 68, 48 + i * 25, 58, 16); c.globalAlpha = 1; } }, { w: 1.54, h: 1, x: 2.45, y: 4.35, z: .01, glow: .3 });
      for (const x of [1.4, 3.5]) g.box(.1, .5, .1, WOOD2, x, 3.25, 3); g.box(2.2, .1, .1, WOOD2, 2.45, 3.5, 3);
      planter(g, -3.1, 3.9, 1.3); bush(g, 3.4, 3.8, .7);
    });
    spot('rler', rl, 0, 4.2);
    const bot = new G.Group(); bot.cull = 3; S.add(bot);
    bot.box(.56, .5, .44, BLUE, 0, .52, 0); bot.box(.3, .2, .04, YELLOW, 0, .55, .23, { ink: .5 }); const botHead = bot.group(0, .8, 0); botHead.box(.5, .4, .42, CREAM, 0, .22, 0); botHead.box(.4, .2, .04, DARK, 0, .24, .215, { ink: 0 }); const eyeA = botHead.box(.08, .1, .03, '#bfe6c0', -.1, .24, .24, { ink: 0, e: .8 }), eyeB = botHead.box(.08, .1, .03, '#bfe6c0', .1, .24, .24, { ink: 0, e: .8 }); botHead.box(.04, .26, .04, INK, 0, .54, 0, { ink: 0 }); botHead.box(.12, .12, .12, PEACH, 0, .7, 0, { glow: .8 });
    const bl = bot.box(.14, .3, .2, IRON, -.15, .14, 0), brr = bot.box(.14, .3, .2, IRON, .15, .14, 0); const plus = bot.text('+1', { size: .5, px: 40, color: '#6f9a5e', y: 2.1, e: .5 }), minus = bot.text('-1', { size: .5, px: 40, color: '#b0705f', y: 2.1, e: .5 }); plus.visible = minus.visible = false;

    /* vmmanager: a box with a box in it with a box in it. the last one has the door */
    const vm = site(cx - 9.7, cz + 1.6, PI / 2, (g) => {
      g.box(8.2, .16, 8.4, STONE, 0, .08, 0, { solid: true }); g.box(8, 7.3, 5.6, WOOD, 0, 3.75, -1.2, { solid: true });
      const frame = (w, h, zf, t, c) => { const d = zf - 1.6, z = 1.6 + d / 2; g.box(w, t, d, c, 0, h - t / 2 + .1, z); for (const s of [-1, 1]) { g.box(t, h - t, d, c, s * (w - t) / 2, (h - t) / 2 + .1, z, { solid: true }); for (const y of [.35, h - t - .35]) g.box(.1, .1, .04, INK, s * (w - t) / 2, y + .1, zf + .01, { ink: 0 }); } };
      frame(8, 7.3, 4, .8, shade(WOOD, 1.08)); frame(6.4, 6.5, 3.3, .62, shade(BLUE, .96)); frame(5.16, 5.88, 2.65, .56, GREEN);
      g.box(4.04, 5.32, .2, PEACH, 0, 2.76, 1.62); door(g, 0, .16, 1.73, 1.4, 2.6, shade(PEACH, .72)); win(g, -1.35, 2.2, 1.73, .55, 1); win(g, 1.35, 2.2, 1.73, .55, 1); g.text('c', { size: 1.7, px: 72, x: 0, y: 4.35, z: 1.74, glow: .4 });
      sign(g, 'vmmanager', 0, 7.02, 4.05, { size: .62, flat: true });
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) g.box(.1, 7.2, .5, shade(WOOD, i % 2 ? .9 : 1.05), s * 4.03, 3.75, -3.6 + i * 1.72, { ink: .7 }); g.box(.12, .5, 7.8, shade(WOOD, .84), s * 4.07, .7, 0); g.box(.12, .5, 7.8, shade(WOOD, .84), s * 4.07, 6.9, 0); win(g, s * 4.05, 4, -1.8, .9, 1.1, { ry: s * PI / 2 }); win(g, s * 4.05, 4, 1.7, .9, 1.1, { ry: s * PI / 2 }); }
      for (let i = 0; i < 6; i++) g.box(.6, 7.2, .1, shade(WOOD, i % 2 ? .9 : 1.05), -3.6 + i * 1.44, 3.75, -4.03, { ink: .7 }); g.box(8, .5, .12, shade(WOOD, .84), 0, .7, -4.07); g.box(8, .5, .12, shade(WOOD, .84), 0, 6.9, -4.07); win(g, -.7, 4, -4.05, 1.1, 1.2, { ry: PI }); sign(g, 'this way up', 2, 2.4, -4.1, { size: .4, ry: PI, flat: true });
      // more boxes, on the roof
      const top = 7.42; g.box(8.2, .2, 8.2, shade(WOOD, .82), 0, top - .04, -.02);
      const o = g.group(-1.7, top, -.6, .16); for (const s of [-1, 1]) { o.box(.24, 2.6, 3.5, BLUE, s * 1.63, 1.3, 0); o.box(3.5, 2.6, .24, BLUE, 0, 1.3, s * 1.63); o.box(3.56, .3, .08, shade(BLUE, .84), 0, .3, s * 1.77, { ink: .5 }); o.box(3.56, .3, .08, shade(BLUE, .84), 0, 2.35, s * 1.77, { ink: .5 }); } o.box(3, .1, 3, shade(BLUE, .6), 0, .4, 0, { ink: 0 }); o.box(3.4, .12, 1.7, shade(BLUE, 1.05), 0, 2.95, 2.4, { rx: -.6 }); o.box(3.4, .12, 1.7, shade(BLUE, 1.05), 0, 2.95, -2.4, { rx: .6 }); o.text('vm', { size: 1.1, px: 56, y: 1.35, z: 1.82, glow: .5 });
      const p = g.group(2.4, top, 1.3, -.25); p.box(2, 2, 2, PURPLE, 0, 1, 0); p.box(2.1, .24, 2.1, shade(PURPLE, .85), 0, 1.9, 0); p.text('vm', { size: .7, px: 56, y: .95, z: 1.03, glow: .5 }); p.box(1.2, 1.2, 1.2, YELLOW, .1, 2.62, -.1, { ry: .5 }); g.box(1.5, 1.5, 1.5, GREEN, 2.5, top + .75, -1.7, { ry: .3 }); g.box(1.56, .16, 1.56, shade(GREEN, .84), 2.5, top + 1.42, -1.7, { ry: .3 });
      for (let i = 0; i < 5; i++) g.box(.13, .13, .04, i % 3 ? '#a9dc9a' : YELLOW, -3.2 + i * .28, 7.0, 4.02, { glow: 1, ink: 0 });
      crate(g, 3.2, .1, 4.9, .8, .2, BLUE); crate(g, 3.15, .9, 4.9, .5, -.2, PEACH, { solid: false }); crate(g, -3.4, .1, 4.8, .95, -.15, GREEN);
    });
    spot('vmmanager', vm, 0, 3.4, 0, 3);
    const nest = moving(vm, 8); { const p = at(vm, -1.7, -.6); nest.at(p.x, GY + 7.4, p.z, vm.ry + .16); }
    const n1 = nest.group(0, 0, 0), n2 = n1.group(0, 0, 0), n3 = n2.group(0, 0, 0); const open = (g, s, h, c) => { for (const k of [-1, 1]) { g.box(.16, h, s, c, k * (s / 2 - .08), h / 2, 0); g.box(s, h, .16, c, 0, h / 2, k * (s / 2 - .08)); } g.box(s - .3, .08, s - .3, shade(c, .6), 0, h * .55, 0, { ink: 0 }); };
    open(n1, 2.7, 2.1, GREEN); open(n2, 1.9, 1.7, PEACH); n3.box(1.15, 1.15, 1.15, YELLOW, 0, .8, 0); n3.text('vm', { size: .5, px: 56, y: .8, z: .6 });

    /* logsutra: logs in at the top, sorted planks out at the front */
    const ls = site(cx - 9.75, cz + 11, PI / 2, (g) => {
      const W = '#c9dcb6'; g.box(9, .2, 8.6, STONE, 0, .1, 0, { solid: true }); g.box(6.4, 4.4, 7, W, 1.1, 2.4, -.7, { solid: true });
      for (let i = 0; i < 11; i++) { g.box(.08, 4.3, .06, shade(W, .82), -1.9 + i * .6, 2.4, 2.82, { ink: 0 }); g.box(.08, 4.3, .06, shade(W, .82), -1.9 + i * .6, 2.4, -4.22, { ink: 0 }); } for (let i = 0; i < 12; i++) for (const s of [-1, 1]) g.box(.06, 4.3, .08, shade(W, .82), 1.1 + s * 3.22, 2.4, -3.9 + i * .58, { ink: 0 });
      for (const x of [-2.1, 4.3]) for (const z of [-4.2, 2.8]) g.box(.34, 4.4, .34, CREAM, x, 2.4, z); g.box(6.7, .4, 7.3, STONE2, 1.1, .4, -.7);
      gable(g, 7, 2.3, 6.6, 1.1, 4.6, -.7, ROOF, { ry: PI / 2, wall: W, over: .8 }); sign(g, 'logsutra', 1.1, 5.35, 3, { size: .74 });
      // the funnel
      const fz = -.9, fx = 1.1; g.box(1.3, 1.8, 1.3, IRON, fx, 7, fz); g.box(1.6, .3, 1.6, shade(IRON, .85), fx, 7.8, fz); g.pyr(5.4, 3.4, 5.4, '#b9c4c8', fx, 9.3, fz, { rx: PI }); for (let i = 1; i < 4; i++) { const s = 5.4 * (i / 4) + .16; g.box(s, .12, s, shade('#b9c4c8', .86), fx, 7.6 + 3.4 * i / 4, fz, { ink: .7 }); }
      for (const s of [-1, 1]) { g.box(5.7, .7, .24, '#c7d1d4', fx, 11.2, fz + s * 2.72); g.box(.24, .7, 5.7, '#c7d1d4', fx + s * 2.72, 11.2, fz); } g.box(5.2, .06, 5.2, '#6a7174', fx, 11.05, fz, { ink: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(.24, 5, .24, WOOD2, fx + a * 1.9, 8.2, fz + b * 1.9, { rx: b * -.1, rz: a * .1 });
      // the lift that carries logs up
      for (const z of [-1.7, -.1]) { g.box(.28, 12.4, .28, WOOD2, -3.5, 6.2, z, { solid: true }); } for (let y = 1.5; y < 12; y += 1.7) g.box(.16, .16, 1.6, WOOD, -3.5, y, -.9, { ink: .6 }); g.box(3.4, .24, .24, WOOD2, -2, 12.3, -1.7); g.box(3.4, .24, .24, WOOD2, -2, 12.3, -.1); g.cyl(.4, 1.9, IRON, -3.5, 12.3, -.9, { rx: PI / 2 }); g.box(1.4, .4, 2.2, STONE, -3.6, .4, -.9);
      for (let i = 0; i < 6; i++) g.cyl(.28, 2, i % 2 ? '#b98d62' : '#a87d55', -4 + (i % 3) * .55 + (i > 2 ? .28 : 0), .48 + (i > 2 ? .48 : 0), -3.2, { rx: PI / 2, solid: i < 3 }); 
      door(g, 3, .2, 2.82, 1.4, 2.6, shade(GREEN, .7)); win(g, 1.1, 5.0, -4.24, 1.2, 1.2, { ry: PI, hood: ROOF }); for (const x of [-.6, 2.8]) win(g, x, 2.5, -4.22, 1.1, 1.3, { ry: PI, shut: shade(GREEN, .78) }); for (const z of [-2.6, .9]) win(g, 4.33, 2.5, z, 1.1, 1.3, { ry: PI / 2, shut: shade(GREEN, .78), flowers: true });
      // the hatch, and three stacks of planks
      g.box(3.1, 1.3, .3, CREAM, -.2, 1.75, 2.86); g.box(2.8, 1, .3, '#564c44', -.2, 1.72, 2.92, { ink: 0 }); g.box(2.8, .14, 1.1, IRON, -.2, 1.16, 3.3, { rx: .2 });
      [['apache', PEACH, 5], ['hadoop', YELLOW, 4], ['openssh', BLUE, 3]].forEach(([t, c, n], i) => { const x = -2.9 + i * 1.55; g.box(1.3, .18, 1.5, WOOD2, x, .18, 4.6); for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) g.box(.38, .15, 1.6 + rr(-.08, .08), shade(c, rr(.86, 1.02)), x - .4 + j * .4, .36 + k * .16, 4.6, { ink: .7 }); g.box(1.3, .5, 1.4, c, x, .5, 4.6, { solid: true, ink: 0 }).set({ h: .2, w: 1.1, d: 1.2, y: .32 }); sign(g, t, x, .58, 5.46, { size: .24, px: 40 }); });
      chimney(g, 3.6, 5, -3, 3.2);
      g.box(1.6, .9, 1.3, WOOD, -3.5, .65, 2, { solid: true }); g.box(1.8, .1, 1.5, IRON, -3.5, 1.14, 2);
    });
    spot('logsutra', ls, 3, 3.9, 0, 2.6);
    const mill = moving(ls, 15), logs = [0, 1, 2, 3, 4].map((i) => { const l = mill.group(0, 0, -.9); l.cyl(.3, 1.7, i % 2 ? '#b98d62' : '#a87d55', 0, 0, 0, { rx: PI / 2 }); l.cyl(.2, 1.74, '#dcb98f', 0, 0, 0, { rx: PI / 2 }); return l; });
    const blade = mill.group(-3.5, 1.3, 2); blade.cyl(.72, .06, '#c9cdce', 0, 0, 0, { rz: PI / 2 }); for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; blade.box(.07, .2, .2, '#aeb3b5', 0, Math.cos(a) * .72, Math.sin(a) * .72, { rx: a + .5, ink: .4 }); } blade.cyl(.16, .12, DARK, 0, 0, 0, { rz: PI / 2 });
    const plank = mill.box(.4, .14, 1.5, PEACH, 0, 1, 3, { ink: .8 }), PC = [PEACH, YELLOW, BLUE].map(hex); let pk = -1;

    let was = 0; G.on('update', (dt) => {
      if (!near(P)) return; const t = G.time;
      const u = t % 9, tilt = .26 * Math.sin(u * 1.7) * Math.exp(-u * .42); beam.rz = tilt; pans[0].rz = pans[1].rz = -tilt;
      lens.ry = im.ry + Math.sin(t * .32) * .75;
      const lh = 5.2 + Math.sin(t * .35) * 3; load.y = lh; load.ry = Math.sin(t * .6) * .3; rope.set({ h: 9.15 - lh - .7, y: (9.15 + lh + .7) / 2 });
      const v = (t * .5) % (PI * 2), k = .5 - .5 * Math.cos(v); n1.y = .2 + k * 1.1; n2.y = .2 + Math.max(0, k - .2) * 1.5; n3.y = .1 + Math.max(0, k - .4) * 1.9;
      logs.forEach((l, i) => { const q = (t * .85 + i * 3.4) % 17; if (q < 11.4) { l.x = -4; l.y = .9 + q; l.rz = 0; } else if (q < 15.2) { l.x = -4 + (q - 11.4) * 1.34; l.y = 12.75; l.rz = -(q - 11.4) * 2; } else { const f = (q - 15.2) / 1.8; l.x = 1.1; l.y = 12.75 - f * f * 6; l.rz = -8; } l.visible = q < 16.7; });
      blade.rx = t * 5; { const q = t % 2.4, i = Math.floor(t / 2.4) % 3; if (i !== pk) { pk = i; plank.c = PC[i]; } const f = Math.min(1, q / 1.6), tx = -2.9 + i * 1.55; plank.set({ x: -.2 + (tx + .2) * Math.max(0, f - .35) / .65, y: f < .35 ? 1.4 : 1.4 - (f - .35) * .55 + Math.sin((f - .35) / .65 * PI) * .5, z: 2.7 + f * 1.9, visible: q < 2.1 }); }
      // the robot walks, thinks, tries something, and is told how it went
      const c = t % 7, side = Math.floor(t / 7) % 2 ? 1 : -1, x = c < 3 ? side * (-.75 + c / 3 * 1.5) : side * .75, w = at(rl, 2.45 + x, 2.1); const hop = c > 4.4 && c < 5 ? Math.sin((c - 4.4) / .6 * PI) * .45 : 0; bot.at(w.x, GY + 3.03 + hop, w.z, rl.ry + (c < 3 ? side * PI / 2 * .8 : c < 4.4 ? PI * .9 : 0)); const st = c < 3 ? Math.sin(t * 9) : 0; bl.set({ z: st * .12, y: .14 + Math.max(0, st) * .08 }); brr.set({ z: -st * .12, y: .14 + Math.max(0, -st) * .08 }); botHead.rz = c > 3 && c < 4.4 ? Math.sin(t * 5) * .15 : 0; const good = Math.floor(t / 7) % 5 !== 1; plus.visible = c > 4.6 && c < 6.6 && good; minus.visible = c > 4.6 && c < 6.6 && !good; if (plus.visible || minus.visible) (good ? plus : minus).set({ y: 2.2 + (c - 4.6) * .2, z: .4 }); const bk = t % 3.1 < .12 ? .02 : .1; if (bk !== was) { eyeA.set({ h: bk }); eyeB.set({ h: bk }); was = bk; }
    });
  }

  /* ================================================================== the library == */
  function library() {
    const P = G.terrain.PLACES.library, cx = P.x, cz = P.z;
    const lib = site(cx - 6.2, cz + 6.2, PI * .75, (g) => {
      // the walk from the plaza, with a lectern for each piece
      paving(g, -2.1, 2.1, 5.4, 22.4, 1.4); paving(g, -6, 6, 4.4, 5.4, 1);
      g.box(16.4, .3, 9, STONE, 0, .15, -.4, { solid: true }); g.box(6, .16, .9, STONE2, 0, .08, 4.5, { solid: true });
      const lying = (w, h, d, y, c, ry, title, size) => { const q = g.group(0, y, 0, ry); q.box(w, .34, d, c, 0, .17, 0); q.box(w, .34, d, c, 0, h - .17, 0); q.box(w - .5, h - .66, d - .5, '#f3ead2', 0, h / 2, -.1, { solid: ry === 0 }); for (let i = 1; i < Math.floor((h - .6) / .2); i++) { for (const s of [-1, 1]) q.box(.04, .05, d - .6, '#dccfae', s * (w / 2 - .235), .34 + i * .2, -.1, { ink: 0 }); q.box(w - .6, .05, .04, '#dccfae', 0, .34 + i * .2, -d / 2 + .14, { ink: 0 }); } q.box(w, h, .4, c, 0, h / 2, d / 2 - .15, { solid: ry === 0 }); for (const x of [-w * .42, w * .42]) q.box(.3, h + .02, .08, shade(c, .82), x, h / 2, d / 2 + .06, { ink: .5 }); if (title) q.text(title, { size, px: 48, x: 0, y: h / 2, z: d / 2 + .08, glow: .5 }); return q; };
      lying(9.2, 4, 7, .3, BLUE, 0); lying(8.6, 1.5, 6.6, 4.3, PEACH, .05, 'reflections', .86); lying(8, 1.25, 6.2, 5.8, GREEN, -.06, 'explainers', .7);
      door(g, 0, .3, 3.57, 1.9, 2.9, shade(BLUE, .66), { trim: CREAM }); for (const s of [-1, 1]) win(g, s * 2.55, 2.4, 3.57, 1.2, 1.7, { flowers: true }); win(g, -2.2, 2.4, -3.42, 1.4, 1.6, { ry: PI }); win(g, 2.2, 2.4, -3.42, 1.4, 1.6, { ry: PI });
      g.box(.6, 2.6, .06, ROOF, 3, 5.6, 3.62, { ink: .8 }); g.box(.3, .3, .06, ROOF, 2.85, 4.2, 3.62, { rz: .78, ink: .5 });
      // the roof is an open book, face up to the sky
      for (const s of [-1, 1]) { const q = g.group(0, 7.2, 0); q.rz = s * .27; q.box(5.5, .22, 6.6, ROOF, s * 2.75, .1, 0); q.box(5.1, .5, 6.1, '#f7f1e0', s * 2.62, .46, 0); for (let i = 0; i < 3; i++) q.box(5.12, .03, 6.12, '#ddd0b2', s * 2.62, .34 + i * .12, 0, { ink: 0 }); for (let i = 0; i < 8; i++) q.box(i % 4 === 3 ? 2.4 : 3.9, .03, .16, '#a8a094', s * 2.7 - (i % 4 === 3 ? .7 : 0), .725, -2.4 + i * .68, { ink: 0 }); } g.box(.5, .4, 6.6, shade(ROOF, .86), 0, 7.15, 0);
      // upright volumes at both ends
      const up = (x, w, h, d, c, band, lean = 0, z = -.3) => { const q = g.group(x, .3, z); q.rz = lean; q.box(w, h, d, c, 0, h / 2, 0, { solid: !lean }); q.box(w - .3, .1, d - .3, '#f3ead2', 0, h + .03, -.05, { ink: .4 }); q.box(w + .06, .3, d + .06, band, 0, h * .84, 0, { ink: .6 }); q.box(w + .06, .3, d + .06, band, 0, h * .16, 0, { ink: .6 }); q.box(w * .5, h * .34, .06, CREAM, 0, h * .52, d / 2 + .02, { ink: .5 }); for (let i = 0; i < 3; i++) q.box(w * .3, .08, .03, '#a8a094', 0, h * (.6 - i * .07), d / 2 + .06, { ink: 0 }); return q; };
      up(-5.5, 1.6, 8.4, 5.6, PURPLE, YELLOW); up(-7.1, 1.4, 6.8, 5.2, YELLOW, PEACH); up(5.4, 1.5, 7.2, 5.4, '#e2a898', CREAM); up(6.95, 1.5, 9.2, 5.7, GREEN, PURPLE);
      win(g, -5.5, 6, 2.57, .5, .7); win(g, 6.95, 6.7, 2.6, .5, .7); win(g, -7.82, 3.6, -.3, 1.1, 1.4, { ry: -PI / 2 }); win(g, 7.72, 3.6, -.3, 1.1, 1.4, { ry: PI / 2 });
      WRITING.forEach((w, i) => {
        const ex = w[0] === 'explainer', x = ex ? 4 : (i % 2 ? 3 : -3), z = ex ? 6.2 : 8.2 + Math.floor(i / 2) * 3.1, q = g.group(x, 0, z, ex ? 0 : (i % 2 ? -1 : 1) * PI / 2 * .8), c = [BLUE, PEACH, GREEN, PURPLE, YELLOW][i % 5];
        q.box(.9, .16, .8, STONE, 0, .08, 0); q.box(.36, 1.05, .32, WOOD2, 0, .6, 0, { solid: true }); q.box(1.1, .12, .8, WOOD, 0, 1.2, .04, { rx: .42 }); q.box(1.02, .08, .68, c, 0, 1.29, .06, { rx: .42 }); for (const s of [-1, 1]) { q.box(.46, .08, .6, '#fbf6e8', s * .235, 1.36, .08, { rx: .42, rz: s * .06, ink: .6 }); for (let k = 0; k < 3; k++) q.box(.3, .015, .03, '#a8a094', s * .235, 1.45 - k * .06, -.04 + k * .15, { rx: .42, ink: 0 }); }
        sign(q, w[0], 0, .82, .22, { size: .22, px: 40 }); const p = at(g, x + (ex ? 0 : -Math.sign(x) * .7), z + (ex ? .8 : .3)); G.addInteract({ x: p.x, y: GY, z: p.z, r: 1.7, label: 'read: ' + w[0], use: () => openPost(w) });
      });
      for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) bush(g, s * (4.3 + (i % 2) * .5), 8.4 + i * 2, rr(.7, 1)); bench(g, s * 5.6, 8.6, s * -PI / 2 + PI * 0); }
      lamp(g, -2.7, 6.4, true); lamp(g, 2.7, 6.4, false); lamp(g, -2.7, 20.6, false); lamp(g, 2.7, 20.6, true);
      for (const s of [-1, 1]) { g.box(1.1, 3.4, .5, [PURPLE, BLUE][s > 0 ? 1 : 0], s * 3, 1.7, 22, { solid: true }); g.box(1.16, .22, .56, CREAM, s * 3, 2.8, 22); g.box(1.16, .22, .56, CREAM, s * 3, .6, 22); } g.box(7.6, .5, .8, PEACH, 0, 3.65, 22, { rz: .02 }); g.box(7, .34, .7, CREAM, 0, 4.05, 22); g.text('the library', { size: .42, px: 48, y: 3.66, z: 22.42, glow: .4, rz: .02 });
    });
    spot('library', lib, 0, 4.7, 0, 2.6, 'look along the shelves'); G.landmarks[G.landmarks.length - 1].href = '/reflections';

    /* cs archive: a box file, and the machine it was last read on */
    const cs = site(cx + 11.2, cz + 10.9, PI, (g) => {
      g.box(8.4, .24, 8, STONE, 0, .12, 0, { solid: true }); g.box(7.6, 4.2, 6.6, CARD, 0, 2.3, -.4, { solid: true }); g.box(8, 1.1, 7, shade(CARD, 1.08), 0, 4.5, -.4, { solid: true }); g.box(8.04, .1, 7.04, shade(CARD, .82), 0, 4, -.4, { ink: 0 });
      g.box(.9, 1.12, 7.06, '#e3c594', 0, 4.52, -.4, { ink: .4 }); for (const s of [-1, 1]) { g.box(.08, .5, 1.5, '#5d4a37', s * 3.82, 2.9, -.4); g.box(.05, .7, 1.7, shade(CARD, .88), s * 3.8, 2.9, -.4); win(g, s * 3.82, 1.6, -2.3, .9, 1, { ry: s * PI / 2 }); win(g, s * 3.82, 1.6, 1.6, .9, 1, { ry: s * PI / 2 }); }
      door(g, -2, .24, 2.92, 1.5, 2.6, '#8a6a48'); g.box(3.5, 1.9, .1, IRON, 1.5, 2.3, 2.94); g.box(3.2, 1.6, .1, CREAM, 1.5, 2.3, 2.98, { ink: .4 }); g.text('cs archive', { size: .5, px: 48, x: 1.5, y: 2.55, z: 3.05, glow: .4 }); g.text('v3.0.0. archived', { size: .26, px: 40, x: 1.5, y: 1.9, z: 3.05, weight: 700 });
      win(g, -1.8, 2.2, -3.72, 1.2, 1.2, { ry: PI }); win(g, 1.8, 2.2, -3.72, 1.2, 1.2, { ry: PI });
      // the machine
      const B = '#e4dcc6', y = 5.05; g.box(5.4, .9, 4.6, B, 0, y + .45, -.6); g.box(1.5, .1, .05, DARK, 1.6, y + .55, 1.72, { ink: 0 }); g.box(.14, .14, .05, '#a9dc9a', -2.2, y + .5, 1.72, { ink: 0, glow: 1 }); for (let i = 0; i < 6; i++) g.box(.1, .5, .04, shade(B, .8), -1.6 + i * .22, y + .45, 1.72, { ink: 0 });
      g.box(2, .4, 2, shade(B, .85), 0, y + 1.1, -.6); g.box(4.8, 3.7, 1.7, B, 0, y + 3.1, .3); g.box(3.9, 2.9, 2, shade(B, .94), 0, y + 3, -1.4); g.box(4.2, 3, .1, shade(B, .7), 0, y + 3.2, 1.17); for (let i = 0; i < 5; i++) g.box(3, .08, .06, shade(B, .75), 0, y + 2.2 + i * .4, -2.42, { ink: 0 }); g.box(.2, .12, .06, PEACH, 1.9, y + 1.46, 1.18, { ink: 0 });
      g.paint(320, 224, (c, w, h) => { c.fillStyle = '#d9d9cf'; c.fillRect(0, 0, w, h); c.fillStyle = '#7d8fb5'; c.fillRect(0, 0, w, 30); c.fillStyle = '#fff'; c.font = '700 17px "IBM Plex Mono", "Courier New", monospace'; c.textAlign = 'left'; c.fillText('cs archive', 10, 21); c.fillStyle = '#c9c9bd'; c.fillRect(0, 30, 92, h); c.font = '700 13px "Courier New", monospace'; c.fillStyle = '#4b5f96'; ['skills', 'courses', 'papers', 'tools', 'security', 'nostalgia'].forEach((t, i) => { c.fillText(t, 8, 54 + i * 27); c.fillRect(8, 57 + i * 27, t.length * 7.8, 1.5); }); c.fillStyle = INK; c.font = '700 20px Georgia, serif'; c.fillText('20+ categories', 106, 62); c.fillStyle = '#8c897f'; for (let i = 0; i < 6; i++) c.fillRect(106, 80 + i * 14, [190, 176, 196, 150, 186, 90][i], 5); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#5b5650' : '#ecd07a'; c.beginPath(); c.moveTo(106 + i * 17, 190); c.lineTo(123 + i * 17, 190); c.lineTo(115 + i * 17, 208); c.lineTo(98 + i * 17, 208); c.fill(); } }, { w: 3.9, h: 2.73, y: y + 3.2, z: 1.24, glow: .6, e: .3 });
      const floppy = (x, z, ry, c, rx = -.18) => { const q = g.group(x, 0, z, ry); q.rx = rx; q.box(1.5, 1.5, .1, c, 0, .78, 0); q.box(.8, .46, .12, '#c9cdce', .1, 1.28, .01, { ink: .6 }); q.box(.2, .3, .13, DARK, .28, 1.28, .01, { ink: 0 }); q.box(1.1, .6, .12, CREAM, 0, .42, .01, { ink: .5 }); }; floppy(3.6, 3.5, -.2, '#7f93b8'); floppy(2.4, 3.75, .15, '#5f5b58', -.3); G.phys.add({ kind: 'box', ...at(g, 3, 3.6), hw: 1.4, hd: .3, yaw: g.ry, y0: GY, y1: GY + 1.4 });
      planter(g, -3.7, 3.7, 1.2);
    });
    spot('cs-archive', cs, -2, 3.9);

    /* aisoul: no server, no account. just a phone in a quiet house */
    const ai = site(cx - 10.6, cz - 10.6, PI / 4, (g) => {
      const RD = '#d59a86'; g.box(6.6, .3, 6.6, STONE, 0, .15, 0, { solid: true }); g.box(5.9, .3, 5.9, WOOD, 0, .45, 0, { solid: true }); g.box(2.2, .3, .8, STONE2, 0, .15, 3.5, { solid: true }); for (let i = 0; i < 7; i++) g.box(.03, .02, 5.8, WOOD2, -2.5 + i * .84, .61, 0, { ink: 0 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) { g.box(.36, 3.3, .36, RD, a * 2.5, 2.25, b * 2.5, { solid: true }); g.box(.6, .24, .6, STONE2, a * 2.5, .72, b * 2.5); g.box(1.1, .2, .2, RD, a * 2.1, 3.5, b * 2.5, { rz: a * .7, ink: .6 }); }
      for (const s of [-1, 1]) { g.box(5.9, .32, .3, RD, 0, 3.85, s * 2.5); g.box(.3, .32, 5.9, RD, s * 2.5, 3.85, 0); g.box(.1, .7, 4.6, CREAM, s * 2.5, 1.05, 0, { solid: true }); g.box(.16, .12, 4.7, RD, s * 2.5, 1.45, 0); } g.box(4.7, 2.9, .12, '#f3ead6', 0, 2.1, -2.5, { solid: true }); for (let i = 0; i < 5; i++) g.box(.08, 2.9, .06, RD, -1.9 + i * .95, 2.1, -2.42, { ink: 0 }); for (let i = 0; i < 3; i++) g.box(4.7, .08, .05, RD, 0, 1.2 + i * .9, -2.41, { ink: 0 });
      const roof = '#8fa9b3'; [[8.2, .26, 4.1], [7.4, .3, 4.38], [6.2, .34, 4.7], [4.8, .36, 5.05]].forEach(([w, h, y], i) => g.box(w, h, w, shade(roof, .92 + i * .05), 0, y, 0)); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(.5, .4, .5, shade(roof, .86), a * 4, 4.36, b * 4); g.box(2.6, .9, 2.6, CREAM, 0, 5.6, 0); for (const s of [-1, 1]) { g.box(1.4, .4, .06, PANE, 0, 5.65, s * 1.31, { glow: 1, ink: .5 }); g.box(.06, .4, 1.4, PANE, s * 1.31, 5.65, 0, { glow: 1, ink: .5 }); } [[4, .24, 6.15], [3, .28, 6.4], [1.8, .3, 6.68]].forEach(([w, h, y], i) => g.box(w, h, w, shade(roof, .94 + i * .05), 0, y, 0)); g.box(.4, .8, .4, YELLOW, 0, 7.2, 0);
      // the phone
      g.box(2.4, .3, 1.4, STONE2, 0, .75, -.7, { solid: true }); g.box(1.5, 2.7, .26, '#5a5f66', 0, 2.25, -.7, { solid: true, rx: 0 }); g.box(.5, .08, .04, DARK, 0, 3.45, -.55, { ink: 0 }); g.paint(176, 312, (c, w, h) => { c.fillStyle = '#f3ecdc'; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.font = '900 26px Merriweather, serif'; c.textAlign = 'center'; c.fillText('aisoul', w / 2, 46); const b = (y, s, W, l, col) => { c.fillStyle = col; c.fillRect(s ? w - W - 12 : 12, y, W, 16 + l * 13); c.fillStyle = '#8a857b'; for (let i = 0; i < l; i++) c.fillRect((s ? w - W - 12 : 12) + 10, y + 12 + i * 13, (W - 20) * (i === l - 1 ? .6 : 1), 5); }; b(72, 0, 116, 2, '#cfe4ef'); b(126, 1, 100, 1, '#f3d7ae'); b(168, 0, 124, 3, '#cfe4ef'); b(236, 1, 90, 1, '#f3d7ae'); c.strokeStyle = '#8a857b'; c.lineWidth = 3; c.strokeRect(12, h - 38, w - 24, 26); }, { w: 1.34, h: 2.37, y: 2.22, z: -.555, glow: .7, e: .3 });
      for (const s of [-1, 1]) { g.cyl(.3, .12, WOOD2, s * 1.4, .7, .9); g.box(.5, .1, .5, [BLUE, PEACH][s > 0 ? 1 : 0], s * 1.4, .8, .9); const q = g.group(s * 2.2, 0, 4.7); q.box(.8, .24, .8, STONE, 0, .12, 0); q.box(.34, .9, .34, STONE2, 0, .65, 0, { solid: true }); q.box(.7, .14, .7, STONE, 0, 1.15, 0); q.box(.46, .44, .46, '#f6d991', 0, 1.44, 0, { glow: 1 }); q.pyr(1, .46, 1, STONE, 0, 1.88, 0); }
      for (let i = 0; i < 5; i++) g.box(rr(.8, 1.1), .1, rr(.6, .8), STONE2, Math.sin(i * 1.2) * .3, .03, 4.7 + i * 1.05, { ry: rr(-.3, .3), ink: .5 });
      bush(g, -3.8, 2.6, .9); bush(g, 3.9, 2.4, 1); bush(g, 3.9, -1.8, .8); fence(g, -4.2, 5, -3, 5); fence(g, 3, 5, 4.2, 5);
    });
    spot('aisoul', ai, 0, 1.2, .6, 2.6); light(ai, 0, 3, .6, 9, 1.3, '#ffe0a8');
    const soul = moving(ai, 6), sb = soul.group(-1.4, 1.8, .9);   // it has its own cushion
     sb.box(.34, .34, .34, YELLOW, 0, 0, 0, { e: .5, glow: .5 }); const orb = [BLUE, PEACH, GREEN].map((c) => sb.box(.13, .13, .13, c, 0, 0, 0, { e: .2, ink: .4 }));
    soul.y = GY - .1;
    site(cx, cz, 0, (g) => {                                   // the garden between them
      tree(g, -1.5, -9.6, 1.15); tree(g, -14, 1.6, 1); tree(g, 13.8, -2, 1.05, LEAF2); tree(g, 5.4, 13.2, .9, LEAF2); tree(g, -5, -14, .85);
      g.box(4.2, .3, 3, STONE, 10.4, .15, .8, { solid: true }); g.box(3.6, .1, 2.4, '#a9d3df', 10.4, .28, .8, { ink: .3 }); for (const [x, z] of [[9.6, .4], [11.3, 1.3]]) { g.box(.5, .04, .5, LEAF, x, .35, z, { ink: 0 }); g.box(.16, .14, .16, PURPLE, x, .42, z, { ink: 0 }); }
      fence(g, -15.6, 15.6, -4, 15.6); fence(g, -15.6, -4.5, -15.6, 15.6); fence(g, 15.6, 5, 15.6, 15.6); bush(g, 13, 2.8, 1); bush(g, 8, -3, .8); bush(g, 14.6, -5.6, .9); bush(g, -8, -5, .8);
      bench(g, 11, -3.2, -.5);
    });
    G.on('update', () => { if (!near(P, 60)) return; const t = G.time; sb.y = 1.8 + Math.sin(t * 1.1) * .1; sb.ry = t * .5; orb.forEach((o, i) => { const a = t * .9 + i * 2.1; o.set({ x: Math.sin(a) * .55, y: Math.sin(a * 1.7) * .15, z: Math.cos(a) * .55 }); }); });
  }

  /* ================================================================== the harbour == */
  function harbour() {
    const P = G.terrain.PLACES.harbour, cx = P.x, cz = P.z;
    site(cx, cz, 0, (g) => {
      const boards = ['#cdaa7f', '#c4a075', '#d6b58c', '#bd976c'];
      paving(g, -6, 14.6, -3.4, 3.4, 1.7); paving(g, -4, 9, -8, -3.4, 1.6); paving(g, -4, 9, 3.4, 9, 1.6);
      const bollard = (x, z) => { g.cyl(.28, .8, '#6f6c69', x, .4, z, { solid: true }); g.cyl(.38, .16, '#7d7a77', x, .82, z); g.cyl(.34, .1, WOOD, x, .3, z, { ink: 0 }); };
      for (const z of [-19, -14, -8, 16, 20]) bollard(-12.4, z);
      lamp(g, -6.5, 7.6, true); lamp(g, 13.6, -4.6, true); lamp(g, 13.6, 4.8, false);
      const coil = (x, z, y = 0) => { for (let i = 0; i < 3; i++) g.cyl(.5 - i * .06, .12, i % 2 ? '#d9c096' : '#cbb084', x, y + .1 + i * .12, z); g.cyl(.18, .06, '#8f7a58', x, y + .42, z, { ink: 0 }); }; coil(-10.6, 7.6); coil(-11.2, 15); coil(8.8, 7);
      // nets on a drying rack
      const net = g.group(-7.4, 0, 18.6, .12); for (const x of [-2, 0, 2]) net.box(.14, 2.4, .14, WOOD2, x, 1.2, 0, { solid: true }); net.box(4.6, .12, .12, WOOD2, 0, 2.35, 0); for (let i = 0; i < 12; i++) { net.box(.03, 2.3, .03, '#8d9a93', -2 + i * .36, 1.3, .1, { rz: .5, ink: 0, sway: .03 }); net.box(.03, 2.3, .03, '#8d9a93', -2 + i * .36, 1.3, .12, { rz: -.5, ink: 0, sway: .03 }); } for (let i = 0; i < 7; i++) net.box(.2, .2, .2, i % 2 ? PEACH : CREAM, -2 + i * .66, .35, .14, { ry: .5, sway: .03 });
      crate(g, -1.6, 0, 19, 1.1, .1, BLUE); crate(g, -.4, 0, 19.2, 1, -.1, CARD); crate(g, -1, 1.1, 19, .9, .3, PEACH); barrel(g, .9, 19.6); barrel(g, 1.5, 18.8, 0, '#b8cdb0'); crate(g, 13.4, 0, 19.4, 1.1, .2, GREEN); crate(g, 12.2, 0, 19.7, .9, -.1, CARD); barrel(g, 14.4, 8.4); barrel(g, 14.6, 7.4, 0, PEACH);
      const pot = (x, z, ry) => { const q = g.group(x, 0, z, ry); q.box(1.1, .1, .7, WOOD2, 0, .06, 0); for (let i = 0; i < 4; i++) q.box(.06, .6, .7, WOOD, -.5 + i * .33, .36, 0, { ink: .6 }); q.box(1.1, .07, .72, WOOD, 0, .66, 0, { ink: .6 }); q.box(1.04, .03, .74, '#8d9a93', 0, .38, 0, { ink: 0 }); }; pot(-11, -10.6, .2); pot(-11.1, -11.6, -.1); pot(4.8, 20, .2);
      bench(g, -11.4, -6.4, -PI / 2); bench(g, 10.6, 4.4, PI); planter(g, 6.6, -3.9, 1.8); planter(g, 11.5, -5.2, 1.6); bush(g, 15.4, -8, 1); bush(g, 15.6, 14, 1.1); bush(g, 15.4, 17, .8); tree(g, 14.6, 11.2, .95);
      // an anchor, retired
      const a = g.group(9.6, 0, -4.9, .3); a.box(1.9, .4, 1, STONE, 0, .2, 0, { solid: true }); a.rx = 0; a.box(.24, 2.3, .24, IRON, 0, 1.5, 0); a.box(1.4, .2, .2, IRON, 0, 2.3, 0); a.box(1, .22, .24, IRON, -.45, .62, 0, { rz: -.5 }); a.box(1, .22, .24, IRON, .45, .62, 0, { rz: .5 }); ring(a, .28, 8, .1, .12, IRON, 0, 2.9, 0);
      // the arch at the end of the road
      for (const s of [-1, 1]) { g.box(.5, 4.4, .5, WOOD, 16, 2.2, s * 4.4, { solid: true }); g.box(.52, .5, .52, CREAM, 16, 1.5, s * 4.4); g.box(.52, .5, .52, CREAM, 16, 2.9, s * 4.4); ring(g, .5, 10, .24, .22, [CREAM, CREAM, '#dc9f8e', '#dc9f8e', '#dc9f8e'], 16.36, 2.2, s * 4.4, { ry: PI / 2 }); } g.box(.4, .4, 9.8, WOOD, 16, 4.5, 0); sign(g, 'the harbour', 16.1, 5.2, 0, { size: .74, ry: PI / 2, bg: BLUE }); sign(g, 'the harbour', 15.9, 5.2, 0, { size: .74, ry: -PI / 2, bg: BLUE });
      // boardwalk down to the jetty, half a metre at a time
      const walk = (x0, x1, top, w = 3) => { for (let x = x0; x < x1 - .05; x += .5) g.box(.46, .12, w + rr(-.08, .1), pick(boards), x + .25, top - .06, 10, { ink: .8 }); };
      walk(-15, -9, .06, 3); walk(-19, -15, -.44, 3); g.box(.7, .26, 3, '#b18e64', -15.3, -.32, 10, { solid: true }); g.box(.7, .26, 3, '#b18e64', -19.3, -.82, 10, { solid: true });
    });

    /* the jetty: deck at y 1, from the beach out to x -124 */
    site(cx, cz, 0, (g) => {
      g.y = 0; const boards = ['#cdaa7f', '#c4a075', '#d6b58c', '#bd976c'];
      g.box(24, .5, 3, WOOD2, -21, .77, 10, { solid: true, ink: .5 }).set({ d: 2.9 });
      for (let x = -124; x < -109.6; x += .5) g.box(.46, .1, 3.1 + rr(-.06, .1), pick(boards), x + .25 - cx, 1.01, 10, { ink: .85 });
      for (let x = -123.6; x < -110; x += 3.3) for (const s of [-1, 1]) { const top = 2.05; g.cyl(.17, top + 4, '#9b7650', x - cx, (top - 4) / 2, 10 + s * 1.46, { solid: { y0: 1, y1: 2.05 } }); g.cyl(.2, .1, CREAM, x - cx, top + .02, 10 + s * 1.46); if (x + 3.3 < -110) for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, y0 = 1.85 - Math.sin(t0 * PI) * .35, y1 = 1.85 - Math.sin(t1 * PI) * .35; if (s > 0 && x < -119.5) continue; g.box(3.3 / 6 + .03, .06, .06, '#d9c096', x + 3.3 * (t0 + t1) / 2 - cx, (y0 + y1) / 2, 10 + s * 1.46, { rz: Math.atan2(y1 - y0, .55), ink: 0 }); } }
      g.box(.2, 2.6, .2, '#6f6c69', -123.4 - cx, 2.3, 8.75, { ink: .5 }); g.box(.7, .12, .12, '#6f6c69', -123.2 - cx, 3.5, 8.75, { ink: .4 }); g.box(.36, .44, .36, '#f6d991', -122.95 - cx, 3.2, 8.75, { glow: 1 }); S.lights.push({ x: -122.9, y: 3.2, z: 9, r: 12, i: 1.5, c: '#ffcf8a' });
      crate(g, -117.6 - cx, 1.06, 9, .7, .2, CARD); barrel(g, -114.5 - cx, 8.95, 1.05); g.box(.12, 2.4, .12, WOOD2, -123.7 - cx, .2, 10.4); for (let i = 0; i < 4; i++) g.box(.1, .08, .7, WOOD, -124.06 - cx, .8 - i * .4, 10, { ink: .5 }); ring(g, .42, 10, .2, .18, [CREAM, CREAM, '#dc9f8e', '#dc9f8e', '#dc9f8e'], -120.2 - cx, 1.75, 8.72);
    });

    /* dropbin: the depot is a padlock. parcels go in on the right and come out on the left */
    const db = site(cx + 3.4, cz - 14, 0, (g) => {
      const W = '#f3cf9c'; g.box(9.6, .24, 8, STONE, 0, .12, 0, { solid: true }); g.box(8.8, 5.6, 6.4, W, 0, 3.04, -.5, { solid: true }); g.box(9.1, .5, 6.7, shade(W, .8), 0, .5, -.5); g.box(9.2, .5, 6.8, shade(W, .84), 0, 5.8, -.5); for (const x of [-4.3, 4.3]) for (const z of [-3.6, 2.6]) g.box(.4, 5.3, .4, shade(W, .88), x, 3.1, z);
      // the shackle
      for (const s of [-1, 1]) { g.box(1.1, 2.6, 1.1, '#aeb6b9', s * 2.7, 7.3, -.5); g.box(1.4, .4, 1.4, '#8f979a', s * 2.7, 6.2, -.5); g.box(1.1, 1.8, 1.1, '#b8c0c3', s * 2.25, 9.05, -.5, { rz: s * .62 }); } g.box(3.5, 1.1, 1.1, '#c2cacd', 0, 9.75, -.5); 
      sign(g, 'dropbin', 0, 5.0, 2.78, { size: .74 });
      g.box(6, 1.7, .3, '#8f979a', 0, 3.72, 2.75); g.box(5.6, 1.3, .3, '#565f63', 0, 3.72, 2.8, { ink: 0 }); for (let i = 0; i < 5; i++) g.box(.16, 1.5, .5, '#aeb6b9', -2.7 + i * 1.35, 3.72, 2.95, { ink: .6 });
      door(g, 0, .24, 2.72, 1.6, 2.3, shade(PEACH, .7), { bare: true }); win(g, -2.8, 1.75, 2.72, 1.3, 1.1, { flowers: true }); win(g, 2.8, 1.75, 2.72, 1.3, 1.1, { flowers: true }); for (const x of [-2.6, 0, 2.6]) win(g, x, 3.4, -3.72, 1.2, 1.4, { ry: PI });
      // one belt, straight through the building
      for (const [a, b] of [[4.5, 11], [-11, -4.5]]) { const m = (a + b) / 2, l = b - a; g.box(l, .16, 1.5, '#66615c', m, .92, -.5, { solid: { y0: GY, y1: GY + 1 } }); for (const s of [-1, 1]) g.box(l, .3, .14, YELLOW, m, .94, -.5 + s * .8); for (let x = a + .5; x < b; x += 1.5) { g.box(.16, .8, 1.6, IRON, x, .4, -.5, { ink: .6 }); } }
      for (const s of [-1, 1]) { g.box(.3, 2.1, 2.3, shade(W, .74), s * 4.45, 1.85, -.5); g.box(.34, 1.7, 1.8, '#564c44', s * 4.46, 1.75, -.5, { ink: 0 }); for (let i = 0; i < 6; i++) g.box(.05, .8, .28, '#847a70', s * 4.66, 2.2, -1.25 + i * .3, { ink: .4, sway: .02 }); win(g, s * 4.42, 4.2, -.5, 2, .9, { ry: s * PI / 2 }); sign(g, s > 0 ? '1 upload' : '2 download', s * 7.4, 2.6, -1.7, { size: .5, bg: s > 0 ? GREEN : BLUE }); g.box(.14, 2.6, .14, WOOD2, s * 7.4, 1.3, -1.8, { solid: true }); }
      g.box(1.6, .7, 1.8, CARD, -11.7, .35, -.5, { solid: true, ink: 1 }).set({ h: .1, y: .05 }); for (const s of [-1, 1]) { g.box(1.7, .75, .1, CARD, -11.8, .4, -.5 + s * .95, { solid: true }); } g.box(.1, .75, 1.9, CARD, -12.6, .4, -.5, { solid: true });
      crate(g, 9.6, 0, 1.6, 1, .1, CARD); crate(g, 10.7, 0, 1.4, .8, -.2, PEACH); crate(g, 9.9, 1, 1.5, .7, .4, BLUE); crate(g, 9, 0, -3.2, 1.1, 0, GREEN); crate(g, 10.2, 0, -3.3, 1, .15, CARD); crate(g, 9.5, 1.1, -3.2, .8, .2, PURPLE); crate(g, -7.2, 0, 2.4, .9, .2, YELLOW); crate(g, -7, 0, -4, 1.1, .1, CARD);
      sign(g, 'nothing here lists\nwhat is stored', -5.5, 1.5, 3.6, { size: .28 }); g.box(.12, 1.6, .12, WOOD2, -5.5, .6, 3.5, { solid: true });
    });
    spot('dropbin', db, 0, 3.6); light(db, 0, 3.4, 4.4, 9, 1.2);
    const dials = moving(db, 9), PINS = [[4, 8, 2, 1], [7, 0, 3, 9], [5, 1, 6, 0], [9, 3, 7, 2]];
    const dial = [0, 1, 2, 3].map((i) => { const d = dials.group(-2.02 + i * 1.35, 3.72, 2.86); d.box(1, .86, .86, CREAM, 0, 0, 0); PINS.forEach((p, k) => { const a = -k * PI / 2; d.text(String(p[i]), { size: .72, px: 56, rx: a, y: -Math.sin(a) * .44, z: Math.cos(a) * .44, glow: .8, pad: .04 }); }); return d; });
    const belt = moving(db, 14), parcels = [0, 1, 2, 3, 4, 5].map((i) => { const s = [.7, .55, .8, .6, .75, .5][i], p = belt.group(0, 1.0 + s / 2, -.5), c = [CARD, BLUE, CARD, PEACH, GREEN, CARD][i]; p.box(s * 1.2, s, s, c, 0, 0, 0); p.box(.12, s + .02, s + .02, '#f0e2c4', 0, 0, 0, { ink: .3 }); p.box(.24, .2, .02, CREAM, .2, .05, s / 2 + .02, { ink: .4 }); p.s = s; return p; });

    /* termcall: the lamp is a terminal, and somebody is on the line */
    const tc = site(cx - 9.2, cz - 1.2, PI / 2, (g) => {
      const RD = '#dd9f8c'; g.cyl(3.5, .5, STONE, 0, .25, 0, { solid: true }); g.cyl(3.1, .5, STONE2, 0, .7, 0, { solid: true }); let y = .95; for (let i = 0; i < 6; i++) { const r = 2.5 - i * .17; g.cyl(r, 1.9, i % 2 ? RD : CREAM, 0, y + .95, 0, { solid: true }); g.cyl(r + .06, .12, i % 2 ? shade(RD, .86) : STONE2, 0, y + 1.9, 0, { ink: 0 }); y += 1.9; }
      for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; g.box(.4, .7, .3, STONE2, Math.sin(a) * 1.8, y + .1, Math.cos(a) * 1.8, { ry: a }); } g.cyl(2.7, .34, STONE2, 0, y + .5, 0); g.cyl(2.75, .1, shade(RD, .86), 0, y + .5, 0, { ink: 0 });
      for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2; g.box(.1, 1, .1, IRON, Math.sin(a) * 2.5, y + 1.15, Math.cos(a) * 2.5, { ink: 0 }); g.box(1.16, .09, .09, IRON, Math.sin(a) * 2.5, y + 1.65, Math.cos(a) * 2.5, { ry: a, ink: 0 }); } g.cyl(.5, .7, IRON, 0, y + .9, 0);
      door(g, 0, .95, 2.46, 1.3, 2.4, shade(RD, .74)); g.box(1.8, .24, .9, STONE2, 0, .12, 3.7, { solid: true }); g.box(1.8, .5, .8, STONE2, 0, .25, 3.2, { solid: true }); sign(g, 'termcall', 0, 4.5, 2.5, { size: .7 });
      for (const [a, i] of [[0, 3], [0, 5], [2.1, 1], [2.1, 3], [2.1, 5], [4.2, 0], [4.2, 2], [4.2, 4]]) { const r = 2.5 - i * .17; win(g, Math.sin(a) * r, 1.9 * (i + 1), Math.cos(a) * r, .62, .95, { ry: a, trim: i % 2 ? CREAM : STONE2 }); }
      // an old telephone box to wait in
      const b = g.group(-3.6, 0, 2.6, .5); b.box(1.4, .2, 1.4, STONE, 0, .1, 0); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(.16, 2.5, .16, BLUE, i * .56, 1.4, k * .56); b.box(1.1, 2.4, .08, '#dcecf2', 0, 1.4, -.56, { glow: .5 }); b.box(.08, 2.4, 1.1, '#dcecf2', .56, 1.4, 0, { glow: .5 }); b.box(.08, 2.4, 1.1, '#dcecf2', -.56, 1.4, 0, { glow: .5 }); b.box(1.5, .3, 1.5, BLUE, 0, 2.75, 0); b.box(1.1, .2, 1.1, shade(BLUE, .85), 0, 3, 0); b.box(.6, .8, .3, DARK, 0, 1.6, -.36); b.box(.5, .14, .16, CREAM, 0, 1.75, -.16); G.phys.add({ kind: 'box', ...at(g, -3.6, 2.6), hw: .72, hd: .72, yaw: g.ry + .5, y0: GY, y1: GY + 3 });
    });
    spot('termcall', tc, 0, 4, 0, 2.8);
    const head = moving(tc, 9); head.y = GY + 15.1;
    head.box(4.6, 3.5, 1.2, '#e4dcc6', 0, 0, 0); head.box(4.7, .4, 1.3, '#cfc6ad', 0, -1.7, 0); head.box(1.2, .8, 1, IRON, 0, -2.1, 0); for (const s of [-1, 1]) { head.box(4, 2.9, .06, '#4b524f', 0, .1, s * .61, { ink: .6 }); head.box(.16, .16, .06, '#a9dc9a', 1.95, -1.68, s * .67, { ink: 0, glow: 1, e: .4 }); }
    head.prism(5, 1.2, 1.7, '#dd9f8c', 0, 2.35, 0); head.box(5.2, .2, 1.9, shade('#dd9f8c', .84), 0, 1.8, 0); head.box(.1, 1.8, .1, IRON, 0, 3.6, 0, { ink: 0 }); head.box(.9, .08, .08, IRON, 0, 4, 0, { ink: 0 }); head.box(.6, .08, .08, IRON, 0, 4.3, 0, { ink: 0 }); head.box(.2, .2, .2, '#e6a08e', 0, 4.55, 0, { glow: 1 });
    const face = (f) => (c, w, h) => {                       // the figure from the home page, in characters
      const RAMP = ' .:-=+*#%@', C = 30, L = 17, cw = w / C, ch = h / L; c.fillStyle = '#3d4744'; c.fillRect(0, 0, w, h); c.font = '700 ' + (ch * 1.16) + 'px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let j = 0; j < L; j++) for (let i = 0; i < C; i++) { const u = (i + .5) / C * 2 - 1, v = (j + .5) / L * 2 - 1; let b = .1 + .1 * Math.sin(i * 1.7 + j * 2.3), col = '#7f948b';
        if (Math.abs(u) < .56 && v > -.8 && v < .5) { b = .66 - u * .28; col = '#e6bd8c'; if (Math.abs(u) < .1 && v < -.45) { b = .95; } if (v < -.66) b = .9; const ey = Math.abs(v + .12) < (f === 1 ? .055 : .17) && Math.abs(Math.abs(u) - .25) < .075; if (ey) { b = 0; } if (f === 2 && Math.abs(u) < .13 && Math.abs(v - .26) < .09) b = 0; if (f !== 2 && Math.abs(u) < .13 && Math.abs(v - .27) < .05) b = .2; }
        else if (v >= .5 && Math.abs(u) < .8) { b = .85 - Math.abs(u) * .3; col = '#f1eee4'; }
        const s = RAMP[Math.max(0, Math.min(9, Math.round(b * 9)))]; if (s !== ' ') { c.fillStyle = col; c.fillText(s, (i + .5) * cw, (j + .5) * ch); } }
    };
    const FR = [0, 1, 2].map((f) => [0, 1].map((s) => head.paint(270, 196, face(f), { key: 'termcall-face-' + f, w: 3.8, h: 2.72, y: .1, z: s ? -.66 : .66, ry: s ? PI : 0, e: .6, glow: .4 })));
    const beamL = { x: tc.x + 8, y: 9, z: tc.z, r: 20, i: 1.5, c: '#ffe3b0' }; S.lights.push(beamL);

    /* contact: a letterbox big enough to find */
    const po = site(cx + 5.6, cz + 13.6, PI, (g) => {
      const W = '#cfe3ee'; g.box(7.6, .24, 6.6, STONE, 0, .12, 0, { solid: true }); g.box(6.8, 3.4, 4.8, W, 0, 1.94, -.6, { solid: true }); for (let i = 0; i < 6; i++) { g.box(6.86, .05, .04, shade(W, .82), 0, .7 + i * .55, 1.82, { ink: 0 }); for (const s of [-1, 1]) g.box(.04, .05, 4.86, shade(W, .82), s * 3.42, .7 + i * .55, -.6, { ink: 0 }); g.box(6.86, .05, .04, shade(W, .82), 0, .7 + i * .55, -3.02, { ink: 0 }); } for (const x of [-3.4, 3.4]) for (const z of [-3, 1.8]) g.box(.3, 3.4, .3, CREAM, x, 1.94, z);
      gable(g, 7.2, 1.9, 5.2, 0, 3.64, -.6, ROOF, { wall: W, over: .7 }); chimney(g, 2.2, 4.2, -1.6, 2); for (const s of [-1, 1]) g.box(.16, 2.8, .16, CREAM, s * 3.4, 1.6, 3, { solid: true }); for (let i = 0; i < 8; i++) g.box(.86, .1, 1.7, i % 2 ? CREAM : '#dd9f8c', -3 + i * .86, 3.1, 2.55, { rx: .22, ink: .7 });
      door(g, 1.9, .24, 1.82, 1.4, 2.4, shade(ROOF, .84), { bare: true }); win(g, -1.3, 1.95, 1.82, 2.4, 1.1); g.box(2.9, .9, .7, WOOD, -1.3, .7, 2.3, { solid: true }); g.box(3.1, .1, .9, shade(WOOD, 1.12), -1.3, 1.2, 2.3); for (let i = 0; i < 5; i++) g.box(.5, .05, .34, [CREAM, '#fff8e8', BLUE, CREAM, PEACH][i], -2.2 + i * .42, 1.28 + i * .012, 2.3 + (i % 2) * .12, { ry: i * .5, ink: .7 });
      // a dormer sign: an envelope
      g.box(3.4, 2.1, .3, CREAM, 0, 6.3, .2); g.box(2, .1, .06, '#a8a094', -.76, 6.52, .39, { rz: -.55, ink: 0 }); g.box(2, .1, .06, '#a8a094', .76, 6.52, .39, { rz: .55, ink: 0 }); g.box(.42, .42, .08, '#dc9f8e', 0, 6.05, .4, { rz: .78 }); for (const s of [-1, 1]) g.box(.2, 1.4, .2, WOOD2, s * 1, 4.9, .2);
      sign(g, 'post', 0, 3.85, 3.2, { size: .5 }); for (const s of [-1, 1]) win(g, s * 3.42, 2, -.7, 1.1, 1.1, { ry: s * PI / 2, shut: '#dd9f8c', flowers: true }); win(g, 0, 2, -3.02, 1.3, 1.1, { ry: PI, shut: '#dd9f8c' });
      // the letterbox
      const b = g.group(5.8, 0, 2.6, .25), Y = '#e8b04f'; b.box(2.5, .3, 2.1, STONE, 0, .15, 0, { solid: true }); b.box(.7, 1, .7, WOOD2, 0, .8, 0); b.box(2.2, 1.7, 1.8, YELLOW, 0, 2.1, 0, { solid: { y0: GY } }); b.cyl(.9, 2.2, YELLOW, 0, 2.95, 0, { rz: PI / 2 }); b.cyl(.94, .16, shade(YELLOW, .82), -1.02, 2.95, 0, { rz: PI / 2 }); b.cyl(.94, .16, shade(YELLOW, .82), 1.02, 2.95, 0, { rz: PI / 2 }); b.box(2.26, .16, 1.86, shade(YELLOW, .82), 0, 1.34, 0); b.box(1.5, .22, .08, DARK, 0, 2.75, .9); b.box(1.7, .1, .2, shade(YELLOW, .8), 0, 2.92, .96); b.text('me@dharun.dev', { size: .24, px: 48, y: 2.05, z: .92, glow: .6 });
    });
    spot('contact', po, 1.9, 3.1, 0, 2.6, 'write to me'); { const p = at(po, 5.5, 4.4); G.addInteract({ x: p.x, y: GY, z: p.z, r: 2.1, label: 'post a letter', use: () => openInfo('contact') }); } light(po, 3.6, 3, 4, 10, 1.3);
    const post = moving(po, 10), box = post.group(5.8, 0, 2.6, .25), letter = box.group(0, 2.75, 1.1); letter.box(1.2, .06, .8, CREAM, 0, 0, 0); letter.box(.24, .02, .24, '#dc9f8e', .4, .045, .2, { ink: 0 }); const flag = box.group(1.16, 2.3, 0); flag.box(.08, 1.3, .16, WOOD2, .04, .6, 0); flag.box(.08, .5, .7, '#dc9f8e', .04, 1.1, .3);

    let shown = -1; G.on('update', (dt) => {
      if (!near(P, 80)) return; const t = G.time;
      // the pin lock: each wheel turns a beat after the one before
      dial.forEach((d, i) => { const q = t * .22 - i * .07, n = Math.floor(q), f = Math.min(1, (q - n) * 5), e = f * f * (3 - 2 * f); d.rx = (n - 1 + e) * PI / 2; });
      parcels.forEach((p, i) => { const L = 23.2, q = (t * 1.25 + i * L / 6) % L; p.x = 10.9 - q; const f = Math.max(0, q - 22); p.y = 1 + p.s / 2 - f * f * .5; p.rz = f * .5; p.visible = (p.x > 4.3 || p.x < -4.3) && q < 23; });
      const y = G.player, bx = y.x - db.x, bz = y.z - db.z; if (y.grounded && y.y > GY + .8 && y.y < GY + 1.2 && Math.abs(bz + .5) < .9 && Math.abs(bx) > 4.5 && Math.abs(bx) < 11.2 && !y.vehicle) y.x -= dt * 1.25 * (bx < 5.2 && bx > 0 ? 0 : 1);     // the belt carries you too
      head.ry = tc.ry + (G.reduced ? 0 : Math.sin(t * .16) * .95); const a = head.ry; beamL.x = tc.x + Math.sin(a) * 9; beamL.z = tc.z + Math.cos(a) * 9;
      const f = t % 4.3 < .14 ? 1 : (t % 11 > 6 && Math.floor(t * 6) % 2) ? 2 : 0; if (f !== shown) { FR.forEach((l, k) => l.forEach((q) => { q.visible = k === f; })); shown = f; }
      letter.z = 1.1 + Math.max(0, Math.sin(t * .8)) * -.7; flag.rx = Math.sin(t * .8) > .2 ? 0 : -1.5 * Math.min(1, (.2 - Math.sin(t * .8)) * 3);
    });
  }
}
