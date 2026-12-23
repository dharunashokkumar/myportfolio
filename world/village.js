/* village.js: the words, and a few small parts for the streets. INFO is what every project's panel says:
   the words come from the project pages, so if a page changes, change them here too.
   the buildings are in the district files. */
import { rng } from './engine.js';

const WOOD2 = '#94683f', IRON = '#4d4b49', RED = '#b8543c';
const LEAF = ['#6f9a4a', '#86ad58', '#5f8c45', '#7a9d48', '#668f52'];
const PI = Math.PI, GY = 2;
const R = rng(424), rr = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];
/* materials, spelled once */
const M = (mat, o) => ({ mat, ...o }), PT = { mat: 'paint' }, WD = { mat: 'wood' }, MT = { mat: 'metal' }, FL = { mat: 'flat' }, FB = { mat: 'fabric' };

/* ---- what the panels say -------------------------------------------------------- */
const gh = (r) => 'https://github.com/dharunashokkumar/' + r;
const INFO = {
  'open-clearing-engine': {
    kicker: 'rust · event sourcing · apache-2.0', title: 'open clearing engine', sketch: 'clearing-scale', blurb: 'a clearing house with a brass scale in the middle.',
    body: ['a clearing house sits between two sides of a trade and guarantees it settles. i kept reading "the clearing house novates the trade" and realised i didn\'t understand it, so i built one.',
      'trades go in. novation, position keeping and multilateral netting happen, with span margin on top, and settlement obligations come out.',
      'every state change is an event, so a whole run can be replayed from the log and give a byte-identical result.',
      'it\'s for research and learning. it is not a live clearing service.'],
    facts: [['tests', '~40, replay included'], ['surface', 'rest + websocket'], ['netting example', '210 gross → 60 payable']],
    links: [['read the write-up', '/projects/open-clearing-engine'], ['source on github', gh('open-clearing-engine')], ['what building it taught me', '/reflections/clearing-engine']]
  },
  'indie-market-analyst': {
    kicker: 'python · react · fastapi', title: 'indie market analyst', sketch: 'market-lens', blurb: 'a trading room with a very large magnifying glass.',
    body: ['a local-first workspace for looking at the indian market, nse and bse, on your own machine.',
      'there\'s an intraday scanner, dashboards, a strategy workbench and an optional ai chat. the deterministic parts work without any llm key.',
      'the backtester charges the real indian costs: stt, stamp duty, exchange charges, sebi fees, gst and brokerage. a backtest that ignores costs is fiction.',
      'not investment advice, and never a profit promise.'],
    facts: [['scanner modes', '7'], ['surfaces', '4'], ['license', 'mit']],
    links: [['read the write-up', '/projects/indie-market-analyst'], ['live docs', 'https://indiemarket.dharun.dev'], ['source on github', gh('indie-market-analyst')]]
  },
  'alt-data-platform': {
    kicker: 'python · timescaledb · prefect', title: 'alternative data platform', sketch: 'altdata-ledgers', blurb: 'three cabinets of ledgers. bronze, silver, gold.',
    body: ['most market signals show up in a company\'s numbers after the fact. alternative data is the bet that you can see it earlier, in things like power demand or shipping.',
      'the cabinets are the pipeline. bronze is raw and untouched, silver is normalised, gold is a point-in-time feature store.',
      'every read goes through one function that only returns what was knowable on that day. there\'s no api to see the future.',
      'it\'s a skeleton with firm layer contracts and one working slice: posoco power demand.'],
    facts: [['working slice', 'power demand'], ['storage', 'minio + postgres'], ['rule', 'no lookahead']],
    links: [['read the write-up', '/projects/alt-data-platform-india'], ['source on github', gh('alt-data-platform-india')], ['a backtest that ignores costs is fiction', '/reflections/backtest-costs']]
  },
  rler: {
    kicker: 'rust · yew · sqlite', title: 'rler', sketch: 'rler-candles', blurb: 'a robot at a desk, learning to trade. on paper.',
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
    kicker: 'reflections and explainers', title: 'the library', sketch: 'reflections-notebook', blurb: 'everything i\'ve written, in one room.',
    body: ['notes from building things. some of them are unpolished, and that\'s intentional.', 'reflections are about what a project taught me. explainers answer one question each, with a worked example from something i built.', 'the newest ones have their covers on the wall.'],
    facts: [], links: []
  },
  'cs-archive': {
    kicker: 'html · json · web 1.0', title: 'cs archive', sketch: 'csarchive-box', blurb: 'an old beige computer, and a wall of disks.',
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
    kicker: 'cloudflare workers · r2 · node', title: 'dropbin', sketch: 'dropbin-terminal', blurb: 'a parcel depot with a vault and four dials.',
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

/* the shared tools. workshops.js, library.js and harbour.js each ask for them once */
export default function tools(G) {
  if (G.villageTools) return G.villageTools;
  const S = G.scene; G.landmarks = G.landmarks || [];
  const openInfo = (id) => { const o = INFO[id]; G.ui.panel({ kicker: o.kicker, title: o.title, body: o.body, facts: o.facts, sketch: '/img/sketch/' + o.sketch + '.svg', links: o.links.map(([label, href], i) => ({ label, href, primary: i === 0 })) }); };
  const openPost = (w) => G.ui.panel({ kicker: w[2], title: w[1], body: [w[5]], sketch: '/img/sketch/' + w[4] + '.svg', links: [{ label: 'read it', href: w[3], primary: true }, { label: w[0] === 'explainer' ? 'all explainers' : 'all reflections', href: w[0] === 'explainer' ? '/explainers' : '/reflections' }] });

  /* local point of a placed group, in the world */
  const at = (g, x, z) => { const c = Math.cos(g.ry), s = Math.sin(g.ry); return { x: g.x + x * c + z * s, z: g.z - x * s + z * c }; };
  const site = (x, z, yaw, build) => { const g = new G.Group(x, GY, z, yaw); build(g); S.addStatic(g); return g; };
  const light = (g, x, y, z, r, i, c = '#ffcf8a') => { const p = at(g, x, z), l = { x: p.x, y: g.y + y, z: p.z, r, i, c }; S.lights.push(l); return l; };

  /* trunk, limbs, and leaves where the limbs end */
  function limb(q, x0, y0, z0, x1, y1, z1, r, c, shape = 'limb') { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz); q.part(shape, r * 2, L * 1.05, r * 2, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { ry: Math.atan2(dx, dz), rx: Math.acos(Math.max(-1, Math.min(1, dy / L))), mat: 'bark' }); }
  function tree(g, x, z, s = 1, pic = 'broad') {
    const q = g.group(x, -.05, z, rr(0, 6)), pal = pic === 'blossom' ? pick([['#e8a07c', '#f0bd96'], ['#c884b8', '#dba4cc']]) : [pick(LEAF), pick(LEAF)], lf = (w, h, a, b, e) => q.part('leaf', w, h, w, pick(pal), a, b, e, { sway: .03, ry: rr(0, 6), rx: rr(-.3, .3), leaf: pic }), top = 2.3 * s; q.scale = 1; g.cyl(.02, 2.3 * s, '#94775c', x, 1.1 * s, z, { mat: 'bark', solid: { r: .24 * s } });
    limb(q, 0, 0, 0, .1, top * .6, .05, .19 * s, '#94775c', 'trunk'); limb(q, .1, top * .55, .05, .05, top * 1.1, 0, .15 * s, '#94775c');
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + rr(-.3, .3), l = 1.3 * s * rr(.8, 1.1), ex = Math.sin(a) * l, ez = Math.cos(a) * l, ey = top + s * rr(.4, 1.2); limb(q, .05, top * .98, 0, ex, ey, ez, .07 * s, '#94775c'); lf(1.6 * s, 1.15 * s, ex, ey + .1, ez); lf(.95 * s, .75 * s, ex * 1.3, ey - .3 * s, ez * 1.3); } lf(1.9 * s, 1.4 * s, 0, top + 1.55 * s, 0); lf(1.6 * s, 1.1 * s, .1, top + .8 * s, -.1);
  }
  const near = (d, r = 70) => (G.player.x - d.x) ** 2 + (G.player.z - d.z) ** 2 < r * r;

  return G.villageTools = { S, openInfo, openPost, site, light, tree, near };
}
export { WOOD2, IRON, RED, PI, GY, rr, pick, M, PT, WD, MT, FL, FB, INFO, WRITING };
