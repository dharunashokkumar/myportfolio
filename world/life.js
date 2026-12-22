/* life.js: everyone who lives here. islanders, a cat, birds, a cow, the lost packets,
   hats, a short list of things to do, and emotes. nothing here is needed to walk around. */
import { damp, clamp, angDiff, rng } from './engine.js';
import { makePerson, animatePerson } from './people.js';

const INK = '#3b3835', CREAM = '#f6f1e6', CARD = '#cf9f68', BLUE = '#9CCDE8', PEACH = '#F6BD78', YELLOW = '#F7DD72', GREEN = '#B7DFA4', PURPLE = '#CDB6EC', GREY = '#D1D1D1', WOOD = '#c79a6b', STONE = '#bdb8ae';
const PASTEL = [BLUE, PEACH, YELLOW, GREEN, PURPLE, CREAM], TAU = Math.PI * 2;

export default function install(G) {
  const { phys, scene, terrain, Group } = G, P = G.player, R = rng(77), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const dist = (o) => Math.hypot(o.x - P.x, o.z - P.z);
  const night = () => G.env ? G.env.night : 0;     // no env before the first frame is drawn
  const say = (name, at, v = 1, p = 1) => { const d = at ? dist(at) : 0; if (d < 45) G.audio.play(name, { v: v * (1 - d / 45), p }); };
  /* the car the player is in, or null */
  const car = () => { const c = P.vehicle || (G.vehicles && G.vehicles.current); return c && Number.isFinite(c.x) ? c : null; };
  /* highest solid thing under a point, ignoring sensors */
  const top = (x, z, pad = .2) => { let g = phys.height(x, z); phys.near(x, z, pad + .1, (c) => { if (!c.sensor && phys.over(c, x, z, pad)) { const t = phys.topAt(c, x, z); if (t > g) g = t; } }); return g; };
  const clear = (x, z, r) => { const g = phys.height(x, z); if (g < .4) return false; let ok = true; phys.near(x, z, r, (c) => { if (!c.sensor && c.y1 > g + .3 && c.y0 < g + 2 && phys.over(c, x, z, r)) ok = false; }); return ok; };
  /* nearest free bit of verge to a point: not a road, not inside anything */
  function spot(x, z, r = .55, road = false, far = 5) { for (let d = 0; d <= far; d += .7) for (let i = 0, n = d ? 10 : 1; i < n; i++) { const a = i / n * TAU + d, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if ((road || !terrain.onRoad(px, pz, .4)) && clear(px, pz, r)) return { x: px, z: pz }; } return null; }

  // ---- bits of box in the air --------------------------------------------------------
  const bits = new Group(); bits.visible = false; scene.add(bits); const pool = []; let bi = 0, alive = 0;
  for (let i = 0; i < 130; i++) { const p = bits.box(.1, .1, .1, CREAM, 0, 0, 0, { ink: 0 }); p.visible = false; pool.push({ p, t: 0 }); }
  function burst(x, y, z, n = 14, cols = PASTEL, o = {}) {
    if (G.reduced) n = Math.ceil(n / 3); const v = o.v || 3.2;
    for (let i = 0; i < n; i++) { const b = pool[bi = (bi + 1) % pool.length], a = Math.random() * TAU, q = Math.random() * v, s = (o.s || .13) * (.6 + Math.random() * .8); b.t = b.life = (o.life || 1) * (.6 + Math.random() * .6); b.x = x; b.y = y; b.z = z; b.vx = Math.sin(a) * q; b.vz = Math.cos(a) * q; b.vy = (o.up ?? 3.5) * (.5 + Math.random() * .8); b.g = o.g ?? 11; b.s = s; b.w = Math.random() * 9 - 4; b.p.set({ c: pick(cols), e: o.e || 0, visible: true }); }
  }
  G.on('update', (dt) => {
    alive = 0; for (const b of pool) { if (b.t <= 0) continue; b.t -= dt; if (b.t <= 0) { b.p.visible = false; continue; } alive++; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = b.s * Math.min(1, b.t / b.life * 2.2); b.p.set({ x: b.x, y: b.y, z: b.z, rx: b.t * b.w, ry: b.t * b.w * .7, w: s, h: s, d: s }); }
    bits.visible = alive > 0;
  });

  // ---- islanders -----------------------------------------------------------------------
  const skins = ['#a9714d', '#8a5a3c', '#c99672', '#e0b590', '#6f4a33', '#b98058'];
  const specs = [
    { id: 'ops', name: 'ops, still awake', shirt: '#6d7780', legs: '#4d5560', hair: '#2f2a28', skin: 0, path: [[7, -81], [15, -81], [17, -85], [10, -82.5]], slow: .6, hint: true,
      wear(p) { p.neck.box(.13, .03, .01, '#8b6f86', -.1, .2, .226, { ink: 0 }); p.neck.box(.13, .03, .01, '#8b6f86', .1, .2, .226, { ink: 0 }); p.neck.box(.2, .1, .1, '#3a322d', .1, .62, .1, { rz: .5 }); const m = p.armR.group(0, -.64, .12); m.cyl(.08, .16, CREAM); m.cyl(.065, .01, '#6b4a34', 0, .08, 0, { ink: 0 }); },
      talk: [['i slept in march.', 'a power cut here used to take 13 minutes to recover from. now it takes 53 seconds.', 'i still flinch.'], ['everything on this island runs on one server, up on this hill.', 'please walk softly.'], ['the green light means it is fine.', 'the other green light means nobody has checked.'], ['someone dropped 24 packets around the island.', 'the network says there is no loss. the network was not asked.']] },
    { id: 'post', name: 'the postmaster', shirt: '#b0887b', legs: '#6b5a52', hair: '#d9d4ca', skin: 1, path: [[-5.6, -16], [-5.6, -27], [-5.8, -38], [-5.6, -22]],
      wear(p) { p.hat.box(.54, .14, .52, '#7d8fa0', 0, .05, 0); p.hat.box(.5, .04, .2, INK, 0, 0, .32); p.chest.box(.12, .8, .4, WOOD, 0, .3, 0, { rz: .75 }); const b = p.chest.group(-.36, -.02, .05); b.box(.16, .36, .42, WOOD); b.box(.17, .14, .44, '#a97e55', 0, .12, 0); b.box(.02, .1, .22, CREAM, -.01, .24, .02); p.neck.box(.3, .07, .04, '#d9d4ca', 0, .15, .23, { ink: 0 }); },
      talk: [['before we speak: pincode.', 'no? fine. there are 19,299 of them. i will wait.'], ['157,125 post offices. i have a favourite.', 'i can\'t tell you which. the others would find out.'], ['the india api keeps every pincode in a drawer.', 'go in and pull one. gently. six digits, not five.'], ['a parcel without a pincode is just a box.', 'no offence.']] },
    { id: 'duck', duck: true, name: 'rubber duck', at: [6.2, 17], talk: [] },
    { id: 'build', name: 'someone waiting for a build', shirt: GREEN, legs: '#6a6f86', hair: '#4a3a30', skin: 3, sit: [6.4, 40],
      talk: [['shh. it\'s at 97 percent.', 'it was at 98 yesterday.'], ['i could have written it by hand by now.', 'don\'t tell the compiler.'], ['i sat down for a quick build.', 'this crate wasn\'t even here. it was delivered to me, in this position.'], ['if you\'re not waiting for anything, the workshops are open.', 'if you are, there\'s room on the crate. there isn\'t, but it\'s polite.']] },
    { id: 'accepted', name: '202 accepted', shirt: BLUE, legs: '#77808a', hair: '#6b4a34', skin: 2, path: [[15, -5.6], [28, -5.6], [41, -5.6], [30, -5.8]],
      wear(p) { p.hat.box(.52, .1, .5, CREAM, 0, .02, 0); p.neck.box(.16, .13, .03, INK, -.1, .27, .235, { ink: 0 }); p.neck.box(.16, .13, .03, INK, .1, .27, .235, { ink: 0 }); p.neck.box(.1, .08, .035, '#dfeaf0', -.1, .27, .24, { ink: 0 }); p.neck.box(.1, .08, .035, '#dfeaf0', .1, .27, .24, { ink: 0 }); p.chest.box(.02, .42, .32, CREAM, 0, .28, .36, { ry: Math.PI / 2 }); p.hold = 'carry'; },
      talk: [['202 accepted.'], ['202 accepted.', '...', '202 accepted.'], ['202 accepted.', '(they write something down. you will hear back later.)'], ['202 accepted.', '(they glance at d\'s labs, and then at a queue you can\'t see.)']] },
    { id: 'reader', name: 'the reader', shirt: PURPLE, legs: '#5f5a70', hair: '#77756f', skin: 4, path: [[-5.6, 17], [-5.8, 28], [-5.6, 40], [-5.7, 24]], slow: .75,
      wear(p) { p.neck.box(.52, .4, .1, '#77756f', 0, .2, -.24); p.neck.box(.18, .18, .18, '#77756f', 0, .62, -.12); p.chest.box(.5, .3, .42, '#a897c4', 0, -.1, 0); const b = p.chest.group(0, .3, .42); b.box(.2, .02, .3, CREAM, -.1, 0, 0, { rz: -.2 }); b.box(.2, .02, .3, CREAM, .1, 0, 0, { rz: .2 }); b.box(.44, .02, .32, '#b0887b', 0, -.03, 0); p.hold = 'carry'; },
      talk: [['i\'m on the last page.', 'i\'ve been on it since tuesday. i don\'t want it to end.'], ['the library is just there. short shelves, honest books.', 'nothing in it says "delve".'], ['reading while walking is safe if everyone else looks where they\'re going.', 'so far they do.'], ['there\'s a parcel in one of the high places near the library.', 'i won\'t climb. i have a bookmark to protect.']] },
    { id: 'gull', name: 'the gull watcher', shirt: YELLOW, legs: '#6f8794', hair: '#8a5a3c', skin: 3, path: [[-69.5, 9], [-70, 17], [-67.5, 25], [-69.5, 14]],
      wear(p) { p.hat.box(.62, .06, .6, '#e5c95f', 0, 0, 0); p.hat.box(.46, .2, .44, YELLOW, 0, .1, 0); p.chest.box(.64, .3, .4, '#e5c95f', 0, -.02, 0); const b = p.chest.group(0, .28, .24); b.box(.1, .12, .16, INK, -.07, 0, 0); b.box(.1, .12, .16, INK, .07, 0, 0); },
      talk: [['that one is called gerald.', 'that one is also called gerald. it saves time.'], ['there\'s a letterbox at the harbour. real letters come out the other end.', 'say hello. people do.'], ['the gulls know something.', 'it\'s mostly about chips.'], ['i counted the parcels on the jetty.', 'it\'s one of those numbers you can count standing up.']] },
    { id: 'kid', name: 'arcade regular', shirt: PEACH, legs: '#58708a', hair: '#3a322d', skin: 5, small: .8, path: [[69.5, 9], [71, 17], [67.8, 24], [70, 13]], fast: 1.5,
      wear(p) { p.hat.box(.52, .16, .5, '#b7667a', 0, .04, 0); p.hat.box(.36, .04, .24, '#b7667a', 0, -.02, -.32); p.chest.box(.42, .46, .22, '#8a7bb0', 0, .34, -.28); p.chest.box(.3, .18, .08, '#a596c8', 0, .24, -.42); },
      talk: [['the arcade is the loud building. east. you can\'t miss it.', 'i tried to. i was grounded.'], ['i hold every record in there.', 'don\'t look at the records.'], ['why is there a box on your head.', 'can i have one.'], ['my mum says one more game.', 'she said it in june.']] },
    { id: 'jog', name: 'the jogger', shirt: '#f4f2ec', legs: '#b7667a', hair: '#2f2a28', skin: 1, ring: 56.6, fast: 2.7,
      wear(p) { p.neck.box(.52, .08, .5, PEACH, 0, .42, 0); p.armL.box(.2, .06, .24, PEACH, 0, -.52, 0); p.armR.box(.2, .06, .24, PEACH, 0, -.52, 0); },
      talk: [['can\'t stop. nearly at the end.', 'it\'s a ring road.'], ['they race cars on this road. there\'s a clock and everything.', 'i\'ve been overtaken by a cow.'], ['i\'m training for a longer circle.'], ['if you drive, use the horn.', 'if you don\'t, use your legs. i can recommend them.']] },
    { id: 'shep', name: 'the shepherd', shirt: '#a5bd92', legs: '#7a6a58', hair: '#cbb08a', skin: 2, path: [[49, -50], [44.5, -54.5], [40, -57.5], [45, -53]], slow: .7,
      wear(p) { p.hat.box(.78, .05, .76, '#d8c08c', 0, 0, 0); p.hat.box(.44, .2, .42, '#d8c08c', 0, .1, 0); p.hat.box(.46, .06, .44, '#8d7a5a', 0, .05, 0, { ink: 0 }); p.chest.box(.66, .5, .42, '#8fa77c', 0, .3, 0); const s = p.armL.group(0, -.6, .06); s.box(.06, 1.9, .06, WOOD, 0, .25, 0); s.box(.24, .06, .06, WOOD, .09, 1.2, 0); s.box(.06, .16, .06, WOOD, .2, 1.13, 0); },
      talk: [['i had a flock. it\'s in the quiet forest now, being independent.', 'if you can round them up, i\'ll look impressed.'], ['the trick with sheep is to stand behind them and want something.', 'it also works on meetings.'], ['i count them to fall asleep.', 'then i\'m asleep and nobody\'s counting. you see the problem.'], ['something is glowing under the trees.', 'too square to be a sheep.']] },
    { id: 'hike', name: 'the hiker', shirt: '#c98f7d', legs: '#6d6a5e', hair: '#5a4030', skin: 5, path: [[-49, -50.5], [-44, -54.5], [-54, -45], [-50, -50]],
      wear(p) { p.chest.box(.5, .62, .28, '#7f9a72', 0, .36, -.32); p.chest.box(.6, .16, .16, PEACH, 0, .76, -.32); p.chest.box(.34, .22, .1, '#6b8460', 0, .22, -.5); p.hat.box(.52, .18, .5, '#b7667a', 0, .04, 0); p.hat.box(.14, .14, .14, CREAM, 0, .2, 0, { ink: .4 }); p.neck.box(.4, .16, .1, '#5a4030', 0, .1, .2, { ink: .4 }); },
      talk: [['mount uptime. it has never been down.', 'geologically.'], ['the steps are a metre each. you have to jump.', 'i use the word "summit" as a verb now. nobody likes it.'], ['there\'s a packet right at the top. of course there is.', 'nobody loses things halfway up.'], ['the view is good. you can see your house from there.', 'if it\'s one of the four houses.']] },
    { id: 'bowl', name: 'league night', shirt: '#c7a4b9', legs: '#4f5666', hair: '#8b8377', skin: 0, path: [[50, 49], [45, 54], [54.5, 44], [49, 50]],
      wear(p) { p.chest.box(.2, .67, .37, CREAM, 0, .33, 0); p.neck.box(.32, .1, .06, '#8b8377', 0, .14, .22, { ink: .4 }); const b = p.armR.group(0, -.72, .06); b.sphere(.19, '#7a86a8'); b.box(.03, .03, .02, INK, .02, .08, .17, { ink: 0 }); b.box(.03, .03, .02, INK, -.05, .05, .175, { ink: 0 }); },
      talk: [['the alley\'s to the south east. ten pins, one ball, no excuses.', 'i brought my own excuses.'], ['i bowl a 40.', 'some nights, a brave 41.'], ['people say aim for the front one.', 'it knows. it always knows.'], ['nice box. does it come in a wider lane.']] },
    { id: 'cove', name: 'professional sitter-down', shirt: '#9fc4c0', legs: '#d9c08f', hair: '#a06a4a', skin: 2, path: [[-49.5, 50], [-45, 54.5], [-54.5, 45], [-50, 50]], slow: .55,
      wear(p) { p.hat.box(.9, .04, .88, '#e3d3a2', 0, 0, 0); p.hat.box(.42, .16, .4, '#e3d3a2', 0, .08, 0); p.neck.box(.18, .1, .03, INK, -.11, .28, .235, { ink: 0 }); p.neck.box(.18, .1, .03, INK, .11, .28, .235, { ink: 0 }); p.neck.box(.1, .02, .03, INK, 0, .3, .235, { ink: 0 }); const t = p.chest.group(.36, .1, -.1); t.cyl(.1, .6, PEACH, 0, 0, 0, { rx: Math.PI / 2 }); },
      talk: [['i\'m off to the cove to do nothing.', 'i\'m told i\'m overqualified.'], ['the tide comes in, the tide goes out.', 'no changelog, no deploy window. just does it.'], ['there are ducks on the water round here. they swim in order.', 'nobody has ever explained to them that they don\'t have to.'], ['i found something glowing on the beach once.', 'i left it. it looked like work.']] }
  ];
  const folk = [], byId = {}; let talking = null;
  const duckLines = [['...', '(the duck considers this.)', '(you realise you never checked if the file was saved.)'], ['...', '(silence.)', '(it was dns. you both knew it was dns.)'], ['(the duck looks at line 41.)', '(so do you.)', '(oh.)'], ['...', '(you explain it from the start.)', '(halfway through, you stop, and say "never mind".)'], ['(the duck has seen worse.)', '(the duck will not say where.)']];

  function mark(g, y) { const m = g.group(0, y, 0); m.box(.09, .3, .09, '#d9745f', 0, .26, 0, { ink: .4 }); m.box(.09, .09, .09, '#d9745f', 0, 0, 0, { ink: .4 }); m.visible = false; return m; }
  function duckModel() {
    const g = new Group(), y = '#f0d062', b = g.body = g.group(0, 0, 0); b.box(1, .52, 1.2, y, 0, .32, 0); b.box(.84, .2, .96, '#e5c452', 0, .06, 0); b.box(.6, .3, .3, y, 0, .62, -.56, { rx: .5 });
    b.box(.14, .34, .7, '#e5c452', -.54, .36, -.06); b.box(.14, .34, .7, '#e5c452', .54, .36, -.06); const h = g.neck = b.group(0, .58, .3); h.box(.66, .6, .62, y, 0, .3, 0); h.box(.42, .12, .3, '#e39a5a', 0, .22, .42); h.box(.36, .06, .24, '#c98348', 0, .13, .39);
    h.box(.08, .13, .02, INK, -.17, .4, .32, { ink: 0 }); h.box(.08, .13, .02, INK, .17, .4, .32, { ink: 0 }); return g;
  }
  for (const s of specs) {
    let start, pts = [];
    if (s.ring) { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = spot(Math.sin(a) * s.ring, Math.cos(a) * s.ring, .5, true, 2.2); if (q) pts.push(q); } }
    else if (s.path) for (const [x, z] of s.path) { const q = spot(x, z); if (q) pts.push(q); }
    else pts.push(spot(...(s.sit || s.at), 1.1) || { x: (s.sit || s.at)[0], z: (s.sit || s.at)[1] });
    if (!pts.length) continue; start = pts[0];
    const p = s.duck ? duckModel() : makePerson({ head: 'plain', shirt: s.shirt, legs: s.legs, hair: s.hair, skin: skins[s.skin] });
    if (s.wear) s.wear(p); if (s.small) p.scale = s.small; p.cull = 2; p.mark = mark(p, s.duck ? 1.75 : 2.25); scene.add(p);
    const y = top(start.x, start.z), f = { ...s, p, pts, i: 1 % pts.length, x: start.x, y, z: start.z, vx: 0, vy: 0, vz: 0, r: .32, h: 1.8, grounded: true, yaw: s.sit || s.at ? Math.atan2(-start.x, 0) : R() * TAU, state: 'walk', t: R() * 3, hi: 0, scare: 0, stuck: 0, side: 0, emo: null, n: Math.floor(R() * s.talk.length), met: false };
    if (s.sit) { const g = new Group(f.x, y, f.z, f.yaw); g.box(.8, .66, .7, CARD, 0, .33, -.12, { solid: true }); g.box(.14, .012, .71, '#e3c594', 0, .667, -.12, { ink: 0 }); g.box(.5, .4, .5, '#c08f5c', .95, .2, -.2, { solid: true, ry: .3 }); g.cyl(.07, .14, CREAM, .92, .47, -.15); scene.addStatic(g); const l = p.chest.group(0, .02, .42); l.box(.46, .03, .32, GREY, 0, 0, 0); const lid = l.group(0, .02, .16); lid.rx = .3; lid.box(.46, .32, .03, GREY, 0, .16, 0); lid.box(.4, .26, .01, '#4d565c', 0, .16, -.022, { ink: 0 }); f.bar = lid.box(.3, .05, .01, GREEN, 0, .16, -.03, { ink: 0, e: .8 }); p.pose = 'sit'; p.t = 1; }
    if (s.duck) { const g = new Group(f.x, y, f.z); g.cyl(.95, .1, BLUE, 0, .05, 0, { ink: 0 }); g.cyl(1.05, .06, STONE, 0, .03, 0, { ink: 0 }); scene.addStatic(g); f.y = y + .08; phys.add({ kind: 'cyl', x: f.x, z: f.z, r: .62, y0: y, y1: y + 1.5 }); }
    p.at(f.x, f.y, f.z, f.yaw); f.it = G.addInteract({ x: f.x, y: f.y, z: f.z, r: s.duck ? 2.4 : 2.3, label: s.duck ? 'explain a bug to the duck' : 'talk to ' + s.name, use: () => talk(f), when: () => !f.scare }); folk.push(f); byId[s.id] = f;
  }

  const WIND = ['south', 'south east', 'east', 'north east', 'north', 'north west', 'west', 'south west'];
  function whereNext() { const q = nearestPacket(); if (!q) return ['none left. you have them all.', 'i might sleep now. i won\'t, but i might.']; const d = dist(q), k = terrain.placeAt(q.x, q.z), w = WIND[Math.round((Math.atan2(q.x - P.x, q.z - P.z) + TAU) / (TAU / 8)) % 8]; return ['the logs say one is ' + (d < 12 ? 'right here somewhere' : Math.round(d / 5) * 5 + ' metres ' + w) + (k ? ', near ' + terrain.PLACES[k].name : '') + '.', q.y > phys.height(q.x, q.z) + 2 ? 'it\'s up on something. they always are.' : 'on the ground, for once.']; }
  function talk(f) {
    talking = f; f.met = true; const end = () => { talking = null; f.state = 'walk'; f.t = 0; f.hi = 14; };
    if (f.duck) { G.audio.play('bounce', { v: .6, p: 1.9 }); G.ui.dialog({ name: f.name, lines: duckLines[f.n++ % duckLines.length], onEnd: () => { talking = null; if (Math.random() < .5) { G.audio.play('bounce', { v: .5, p: 2.2 }); burst(f.x, f.y + 1.8, f.z, 6, [YELLOW, CREAM]); } } }); return; }
    const lines = f.talk[f.n++ % f.talk.length]; G.audio.play('pop', { v: .5, p: .8 + (f.skin || 0) * .1 });
    const o = { name: f.name, lines, onEnd: end };
    if (f.hint) o.choices = [{ label: 'any lost packets nearby?', fn: () => { setTimeout(() => { talking = f; G.ui.dialog({ name: f.name, lines: whereNext(), onEnd: end }); }, 30); } }, { label: 'get some rest', fn: () => G.ui.toast('ops nods. ops will not get some rest.') }];
    G.ui.dialog(o);
  }

  const DANCE = (p, t) => { const s = Math.sin(t * 7), b = Math.floor(t * 7 / Math.PI) % 4; p.armL.rx = b < 2 ? -2.6 + s * .3 : -.4; p.armR.rx = b < 2 ? -.4 : -2.6 + s * .3; p.armL.rz = -.35; p.armR.rz = .35; p.body.ry = s * .55; p.body.rz = Math.sin(t * 7) * .09; p.body.y = .78 + Math.abs(Math.cos(t * 7)) * .13; p.hipL.rx = Math.max(0, s) * -.7; p.hipR.rx = Math.max(0, -s) * -.7; p.neck.ry = -s * .4; };
  const undance = (p) => { p.armL.rz = p.armR.rz = p.body.ry = p.body.rz = p.neck.ry = 0; p.body.y = .78; };

  function live(f, dt) {
    const p = f.p, d = dist(f); f.it.x = f.x; f.it.y = f.y; f.it.z = f.z; if (d > 70) return; f.t -= dt; f.hi -= dt;
    if (f.duck) { const want = d < 9 ? Math.atan2(P.x - f.x, P.z - f.z) : Math.sin(G.time * .2) * .8; f.yaw += angDiff(f.yaw, want) * (1 - Math.exp(-2 * dt)); p.ry = f.yaw; p.y = f.y + Math.sin(G.time * 1.6) * .025; p.body.rz = Math.sin(G.time * 1.1) * .03; const near = d < 1.3 && P.speed > 1; if (near && !f.sq) { say('bounce', f, .4, 2); p.body.sy = .82; } f.sq = near; p.body.sy = damp(p.body.sy, 1, 6, dt); p.neck.rz = d < 4 ? Math.sin(G.time * 1.3) * .12 : 0; return; }
    const C = car(); let speed = 0, face = null;
    // a car coming close: jump first, think later
    if (C && f.scare <= 0 && !f.sit) { const cs = Math.abs(C.speed ?? Math.hypot(C.vx || 0, C.vz || 0)), cd = Math.hypot(C.x - f.x, C.z - f.z); if (cs > 5 && cd < 3 + cs * .12) { let ax = (f.x - C.x) / (cd || 1), az = (f.z - C.z) / (cd || 1); const o = terrain.onRoad(f.x + ax * 3, f.z + az * 3) && !terrain.onRoad(f.x - ax * 3, f.z - az * 3) ? .3 : 1; f.scare = 1.7; f.vy = 7.5; f.vx = ax * 4.2 * o; f.vz = az * 4.2 * o; f.grounded = false; say('pop', f, .8, 1.5); burst(f.x, f.y + 2, f.z, 5, [CREAM, PEACH]); } }
    if (f.scare > 0) { f.scare -= dt; f.vy -= 24 * dt; if (f.grounded) { f.vx = damp(f.vx, 0, 6, dt); f.vz = damp(f.vz, 0, 6, dt); face = C || P; } phys.move(f, dt); p.mark.visible = true; p.mark.sy = 1 + Math.sin(G.time * 18) * .1; p.pose = f.grounded ? 'cheer' : null; if (f.scare <= 0) { p.mark.visible = false; p.pose = null; f.t = 1; f.state = 'idle'; } }
    else if (f.emo) { f.emo.wait -= dt; face = P; if (f.emo.wait < 0) { f.emo.t -= dt; p.pose = f.emo.kind === 'dance' ? null : f.sit && f.emo.kind === 'sit' ? 'sit' : f.emo.kind; if (f.emo.t < 0) { f.emo = null; p.pose = f.sit ? 'sit' : null; undance(p); } } }
    else if (f.party) { face = { x: 0, z: 0 }; p.pose = null; }
    else if (!f.sit) {
      const stop = d < 3.1 && !terrain.onRoad(f.x, f.z, .3) && !C;
      if (stop && f.state !== 'greet' && f.hi < 6) { f.state = 'greet'; f.t = 9; if (f.hi <= 0) { f.wave = 1.5; f.hi = 22; } }
      if (f.state === 'greet') { face = P; if (d > 4.4 || f.t < 0) { f.state = 'walk'; f.hi = Math.max(f.hi, 6.5); } }
      else if (f.state === 'idle') { if (f.t < 0) f.state = 'walk'; }
      else {
        const q = f.pts[f.i]; let dx = q.x - f.x, dz = q.z - f.z; const l = Math.hypot(dx, dz);
        if (l < .7) { f.i = (f.i + 1) % f.pts.length; if (!f.ring && !terrain.onRoad(f.x, f.z, .6)) { f.state = 'idle'; f.t = 1.5 + Math.random() * 4.5; } }
        else { dx /= l; dz /= l; if (f.side > 0) { f.side -= dt; const s = f.sd; [dx, dz] = [dx * .35 - dz * s, dz * .35 + dx * s]; } speed = 1.35 * (f.slow || 1) * (f.fast || 1); f.vx = damp(f.vx, dx * speed, 8, dt); f.vz = damp(f.vz, dz * speed, 8, dt); f.yaw += angDiff(f.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-7 * dt)); }
        const m = Math.hypot(f.x - (f.ox ?? f.x + 1), f.z - (f.oz ?? 0)); f.ck = (f.ck || 0) + dt; if (f.ck > .8) { if (m < .35 && speed) { f.stuck++; f.side = .9; f.sd = f.stuck % 2 ? 1 : -1; if (f.stuck > 3) { f.i = (f.i + 1) % f.pts.length; f.stuck = 0; } } else f.stuck = 0; f.ck = 0; f.ox = f.x; f.oz = f.z; }
      }
      if (d < 7 && f.hi <= 0 && f.state !== 'greet') { f.wave = 1.6; f.hi = 22; }
      if (f.wave > 0) { f.wave -= dt; p.pose = f.wave > 0 ? 'wave' : null; } else p.pose = p.hold || null;
    } else { if (d < 6 && f.hi <= 0) { f.wave = 1.6; f.hi = 25; } if (f.wave > 0) { f.wave -= dt; } p.pose = 'sit'; const k = .9 + Math.sin(G.time * .13) * .08; f.bar.set({ w: .34 * k, x: (.34 * k - .34) / -2 }); }
    // be shoved aside rather than block the way
    if (!f.sit && d < .75 && !P.vehicle && Math.abs(P.y - f.y) < 1.5) { const k = (.75 - d) * 10; f.vx += (f.x - P.x) / (d || 1) * k; f.vz += (f.z - P.z) / (d || 1) * k; }
    if (f.scare <= 0 && !f.sit) { if (!speed) { f.vx = damp(f.vx, 0, 10, dt); f.vz = damp(f.vz, 0, 10, dt); } f.vy -= 24 * dt; phys.move(f, dt); }
    if (face) f.yaw += angDiff(f.yaw, Math.atan2(face.x - f.x, face.z - f.z)) * (f.sit ? 0 : 1 - Math.exp(-6 * dt));
    p.at(f.x, f.y, f.z, f.yaw); animatePerson(p, dt, speed, f.grounded, f.vy);
    if (f.sit && f.wave > 0) { p.armR.rx = -2.9; p.armR.rz = Math.sin(p.t * 9) * .4; }
    if ((f.party && f.scare <= 0) || (f.emo && f.emo.kind === 'dance' && f.emo.wait < 0)) DANCE(p, G.time + f.skin * .4); else { const near = d < 8 ? clamp(angDiff(f.yaw, Math.atan2(P.x - f.x, P.z - f.z)), -1, 1) : f.state === 'idle' ? Math.sin(G.time * .7 + f.skin) * .7 : 0; p.neck.ry = damp(p.neck.ry, near, 5, dt); if (f.emo && f.emo.kind === 'sit' && f.emo.wait < 0 && !f.sit) p.body.y = .22; }
  }
  G.on('update', (dt) => { for (const f of folk) live(f, dt); });
  // the world stands still during a conversation, the person talking doesn't
  G.on('ui', (dt) => { if (!talking || !G.paused) return; const f = talking, p = f.p, a = Math.atan2(P.x - f.x, P.z - f.z); if (f.duck) { p.body.rz = Math.sin(G.time * 5) * .05; return; } if (!f.sit) { f.yaw += angDiff(f.yaw, a) * (1 - Math.exp(-6 * dt)); p.ry = f.yaw; } p.pose = f.sit ? 'sit' : p.hold || null; animatePerson(p, dt, 0, true, 0); p.neck.ry = damp(p.neck.ry, clamp(angDiff(f.yaw, a), -1, 1), 5, dt); p.neck.rx = Math.sin(p.t * 7) * .07; if (!p.hold && !f.sit) p.armR.rx = -.5 + Math.sin(p.t * 4) * .35; if (!P.vehicle) { P.yaw += angDiff(P.yaw, a + Math.PI) * (1 - Math.exp(-6 * dt)); P.model.ry = P.yaw; animatePerson(P.model, dt, 0, true, 0); } });

  // ---- the cat ------------------------------------------------------------------------------
  const cat = (() => {
    const g = new Group(), c = '#d9a066', d = '#b77f4c', b = g.body = g.group(0, .3, 0); b.box(.24, .23, .52, c, 0, 0, 0); for (const z of [-.14, 0, .14]) b.box(.245, .12, .06, d, 0, .06, z, { ink: 0 }); b.box(.16, .1, .3, CREAM, 0, -.08, .1, { ink: 0 });
    const h = g.head = b.group(0, .14, .3); h.box(.28, .24, .24, c, 0, .06, .04); h.pyr(.1, .13, .08, d, -.09, .23, .03); h.pyr(.1, .13, .08, d, .09, .23, .03); h.box(.14, .09, .05, CREAM, 0, .01, .17, { ink: 0 }); h.box(.04, .03, .02, '#b7667a', 0, .045, .2, { ink: 0 }); g.eyes = [h.box(.04, .07, .01, INK, -.075, .09, .165, { ink: 0 }), h.box(.04, .07, .01, INK, .075, .09, .165, { ink: 0 })];
    g.tail = b.group(0, .08, -.26); g.tail.box(.07, .07, .26, c, 0, 0, -.12); g.tip = g.tail.group(0, 0, -.24); g.tip.box(.065, .065, .24, d, 0, 0, -.11);
    g.legs = [[-.08, .19], [.08, .19], [-.08, -.19], [.08, -.19]].map(([x, z]) => { const l = b.group(x, -.1, z); l.box(.075, .2, .09, c, 0, -.1, 0); l.box(.08, .05, .11, CREAM, 0, -.175, .01, { ink: 0 }); return l; }); g.cull = 1; scene.add(g);
    const at = spot(7.2, 14.6, .4) || { x: 8, z: 14 }; return { g, home: at, x: at.x, y: top(at.x, at.z), z: at.z, vx: 0, vy: 0, vz: 0, r: .2, h: .5, grounded: true, yaw: .6, love: 0, state: 'sit', t: 5, ph: 0, sit: 1, tgt: at };
  })();
  cat.it = G.addInteract({ x: cat.x, y: cat.y, z: cat.z, r: 1.9, label: 'pet the cat', use() {
    cat.love = 75; cat.t = 1.6; cat.state = 'purr'; burst(cat.x, cat.y + .7, cat.z, 7, ['#e39aa6', PURPLE, CREAM], { g: -1, up: 1, v: .7, life: 1.4 }); G.audio.play('bounce', { v: .35, p: 2.4 }); cat.n = (cat.n || 0) + 1;
    G.ui.toast(pick(cat.n === 1 ? ['the cat has decided you work here now'] : ['the cat allows it', 'purring, at about 25 hertz', 'the cat is closing this ticket', 'you may continue']));
    P.model.pose = 'carry'; setTimeout(() => { if (P.model.pose === 'carry') P.model.pose = null; }, 700);
  } });
  G.on('update', (dt) => {
    const c = cat, g = c.g, d = dist(c); c.it.x = c.x; c.it.y = c.y; c.it.z = c.z; if (d > 70) { if (c.love > 0) { c.love = 0; } c.state = 'sit'; return; }
    c.t -= dt; c.love -= dt; let sp = 0, look = d < 6 ? P : null, sit = 0;
    if (c.state === 'purr') { sit = 1; c.yaw += angDiff(c.yaw, Math.atan2(P.x - c.x, P.z - c.z)) * (1 - Math.exp(-5 * dt)); if (c.t < 0) c.state = 'follow'; }
    else if (c.love > 0) { c.state = 'follow'; if (d > 2.3) { c.tgt = P; sp = clamp((d - 1.6) * 2.2, 1.2, 8.4); c.t = 1.2; } else sit = c.t < 0 ? 1 : 0; if (d > 34 || P.vehicle) { c.love = 0; if (P.vehicle && d < 20) G.ui.toast('the cat does not do cars'); } }
    else if (c.state === 'follow') { c.state = 'sit'; c.t = 6; c.home = { x: c.x, z: c.z }; }
    else if (c.state === 'sit') { sit = 1; if (c.t < 0 && night() < .7) { const a = Math.random() * TAU, q = spot(c.home.x + Math.sin(a) * 4, c.home.z + Math.cos(a) * 4, .4, false, 1.5); c.state = q ? 'stroll' : 'sit'; c.tgt = q; c.t = 9; } }
    else { sp = .9; if (Math.hypot(c.tgt.x - c.x, c.tgt.z - c.z) < .5 || c.t < 0) { c.state = 'sit'; c.t = 6 + Math.random() * 10; } }
    if (sp) { const a = Math.atan2(c.tgt.x - c.x, c.tgt.z - c.z); c.yaw += angDiff(c.yaw, a) * (1 - Math.exp(-9 * dt)); c.vx = damp(c.vx, Math.sin(c.yaw) * sp, 9, dt); c.vz = damp(c.vz, Math.cos(c.yaw) * sp, 9, dt); } else { c.vx = damp(c.vx, 0, 12, dt); c.vz = damp(c.vz, 0, 12, dt); }
    c.vy -= 22 * dt; const ox = c.x, oz = c.z, hits = phys.move(c, dt); if (sp && hits.length && c.grounded) { c.vy = 6.6; c.grounded = false; } if (c.y < -1) { c.x = c.home.x; c.z = c.home.z; c.y = top(c.x, c.z); c.love = 0; }
    const v = Math.min(9, Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, .001)); c.ph += dt * (5 + v * 3.2) * (v > .2 ? 1 : 0); c.sit = damp(c.sit, sit && v < .3 ? 1 : 0, 7, dt); const s = Math.sin(c.ph), k = v > .2 ? Math.min(1, .4 + v * .12) : 0, S = c.sit;
    g.at(c.x, c.y, c.z, c.yaw); g.body.rx = -S * .62 + (c.grounded ? 0 : -.3); g.body.y = .3 - S * .06 + Math.abs(s) * .03 * k; g.legs.forEach((l, i) => { l.rx = c.grounded ? (i % 3 ? -s : s) * .8 * k + (i < 2 ? S * .62 : -S * .9) : i < 2 ? -1 : 1; });
    g.head.rx = S * .6 + (c.state === 'purr' ? .2 : 0); g.head.ry = damp(g.head.ry, look ? clamp(angDiff(c.yaw, Math.atan2(P.x - c.x, P.z - c.z)), -1.2, 1.2) : Math.sin(G.time * .5) * .5, 5, dt); g.tail.rx = v > .2 ? .9 : S * 1.1 + .1; g.tail.ry = Math.sin(G.time * (S > .5 ? 1.4 : 3)) * .5; g.tip.rx = .4 + Math.sin(G.time * 2.1) * .3; g.tip.ry = Math.sin(G.time * 1.7) * .4;
    const shut = c.state === 'purr' || G.time % 4.1 < .14 || (S > .5 && night() > .7 && d > 5); if (shut !== c.shut) { c.shut = shut; for (const e of g.eyes) e.set({ h: shut ? .015 : .07 }); }
  });

  // ---- birds -----------------------------------------------------------------------------------
  function bird(par, s, body, wing, head, beak) { const g = par.group(0, 0, 0); g.scale = s; g.box(.17, .16, .32, body, 0, .2, 0, { ink: .6 }); g.box(.12, .04, .18, wing, 0, .23, -.22, { ink: 0 }); const h = g.head = g.group(0, .3, .14); h.box(.12, .13, .13, head, 0, .06, 0, { ink: .6 }); h.box(.05, .04, .08, beak, 0, .045, .1, { ink: 0 }); h.box(.125, .03, .03, INK, 0, .08, .03, { ink: 0 }); g.wl = g.group(-.08, .26, 0); g.wl.box(.3, .03, .24, wing, -.15, 0, 0, { ink: .3 }); g.wr = g.group(.08, .26, 0); g.wr.box(.3, .03, .24, wing, .15, 0, 0, { ink: .3 }); g.box(.02, .13, .02, '#d0885a', -.04, .06, 0, { ink: 0 }); g.box(.02, .13, .02, '#d0885a', .04, .06, 0, { ink: 0 }); return g; }
  const wings = (g, a) => { g.wl.rz = -a; g.wr.rz = a; }, fold = (g) => { g.wl.rz = 1.35; g.wr.rz = -1.35; };
  const flock = new Group(); flock.cull = 40; scene.add(flock); const camps = [[6.5, 5.5], [-7, 6], [6.5, -7], [-6.5, -6.5], [15, 6.2], [-15, 6.2]]; let camp = 0, coo = 4;
  const pigeons = Array.from({ length: 9 }, (_, i) => { const g = bird(flock, .95, i % 4 === 3 ? '#e6e1d6' : i % 3 ? '#9aa3ad' : '#aeb1ae', '#7f8893', i % 4 === 3 ? '#e6e1d6' : '#77909a', '#e0a878'); fold(g); return { g, x: 0, y: 2, z: 0, yaw: R() * TAU, t: R() * 3, fly: 0, wait: 0 }; });
  const settle = (b) => { for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, r = .5 + Math.random() * 2.8, x = camps[camp][0] + Math.sin(a) * r, z = camps[camp][1] + Math.cos(a) * r, y = top(x, z, .15); if (i > 10 || y < phys.height(x, z) + 1.2) return { x, y, z }; } };
  for (const b of pigeons) { Object.assign(b, settle(b)); b.g.at(b.x, b.y, b.z, b.yaw); }
  G.on('update', (dt) => {
    if (Math.hypot(P.x, P.z) > 75) return; const C = car(); let boo = false;
    for (const b of pigeons) if (!b.fly) { const d = Math.hypot(b.x - P.x, b.z - P.z); if (Math.abs(P.y - b.y) < 3 && (d < 1.1 || (d < 3.6 && P.speed > 3) || (C && d < 7))) boo = true; }
    if (boo) { let far = 0, n = camp; camps.forEach((c, i) => { const d = Math.hypot(c[0] - P.x, c[1] - P.z) + Math.random() * 6; if (d > far && i !== camp) { far = d; n = i; } }); camp = n; let k = 0; for (const b of pigeons) if (!b.fly) { const q = settle(b); b.a = { x: b.x, y: b.y, z: b.z }; b.b = q; b.T = clamp(Math.hypot(q.x - b.x, q.z - b.z) / 7, 2, 4.5) + Math.random() * .8; b.wait = Math.random() * .3; b.fly = .0001; b.H = 4 + Math.random() * 4; b.cv = (Math.random() - .5) * 9; k++; } if (k > 3) { say('whoosh', pigeons[0], .5, 1.5); burst(pigeons[0].x, pigeons[0].y + .4, pigeons[0].z, 5, ['#e6e1d6', '#aeb1ae'], { g: 2, up: 1.5, life: 1.6, s: .08 }); } }
    coo -= dt;
    for (const b of pigeons) {
      const g = b.g; b.t -= dt;
      if (b.fly) {
        if (b.wait > 0) { b.wait -= dt; continue; } b.fly += dt / b.T; const t = Math.min(1, b.fly), e = t * t * (3 - 2 * t), sn = Math.sin(Math.PI * t), dx = b.b.x - b.a.x, dz = b.b.z - b.a.z, l = Math.hypot(dx, dz) || 1, nx = b.a.x + dx * e - dz / l * sn * b.cv, nz = b.a.z + dz * e + dx / l * sn * b.cv, ny = b.a.y + (b.b.y - b.a.y) * e + Math.pow(sn, .7) * b.H;
        b.yaw = Math.atan2(nx - b.x, nz - b.z); g.rx = clamp((b.y - ny) * 3, -.5, .5); b.x = nx; b.y = ny; b.z = nz; wings(g, Math.sin(G.time * 30 + b.H * 7) * (t > .85 || t < .6 ? 1 : .35) + .15); if (t >= 1) { b.fly = 0; g.rx = 0; fold(g); b.t = Math.random(); }
      } else if (b.hop > 0) { b.hop -= dt; b.x += Math.sin(b.yaw) * dt * .8; b.z += Math.cos(b.yaw) * dt * .8; g.head.z = .14 + Math.sin(G.time * 22) * .03; }
      else { const peck = b.t < .5 && b.t > 0; g.head.rx = damp(g.head.rx, peck ? 1.2 + Math.sin(G.time * 20) * .3 : 0, 16, dt); g.head.y = damp(g.head.y, peck ? .16 : .3, 16, dt); if (b.t < 0) { b.t = .6 + Math.random() * 2.4; const h = camps[camp], a = Math.hypot(h[0] - b.x, h[1] - b.z) > 3 ? Math.atan2(h[0] - b.x, h[1] - b.z) : Math.random() * TAU; if (Math.random() < .6) { const y = top(b.x + Math.sin(a) * .5, b.z + Math.cos(a) * .5, .15); if (Math.abs(y - b.y) < .1) { b.yaw = a; b.hop = .4; } } } }
      g.at(b.x, b.y, b.z, b.yaw);
    }
  });

  // gulls keep to whichever bit of coast is closest to you
  const gulls = new Group(-100, 13, 4); gulls.cull = 22; scene.add(gulls); const gg = Array.from({ length: 4 }, (_, i) => { const g = bird(gulls, 1.7, '#f4f2ec', '#c3c8cc', '#f4f2ec', '#e8b04f'); g.parts.length -= 2; g.wl.box(.16, .03, .18, '#77797c', -.36, 0, 0, { ink: .3 }); g.wr.box(.16, .03, .18, '#77797c', .36, 0, 0, { ink: .3 }); return { g, r: 8 + i * 3.2, w: (.34 - i * .04) * (i % 2 ? -1 : 1), a: i * 1.7, h: i * 1.6 }; });
  G.on('update', (dt) => {
    const r = Math.hypot(P.x, P.z), far = r > 58, tx = far ? P.x / r * 112 : -100, tz = far ? P.z / r * 112 : 4, k = 1 - Math.exp(-.35 * dt); gulls.x += (tx - gulls.x) * k; gulls.z += (tz - gulls.z) * k; if (dist(gulls) > 100) return;
    for (const b of gg) { b.a += b.w * dt; const s = Math.sign(b.w), flap = Math.sin(G.time * .5 + b.h * 3) > .3; b.g.at(Math.sin(b.a) * b.r, b.h + Math.sin(G.time * .4 + b.r) * 1.4, Math.cos(b.a) * b.r, b.a + s * Math.PI / 2); b.g.rz = -s * .28; b.f = damp(b.f || 0, flap ? 1 : 0, 3, dt); wings(b.g, .12 + Math.sin(G.time * 9 + b.r) * .55 * b.f); }
  });

  // a duck and her three ducklings, along the shore between the harbour and the cove
  const swim = []; for (let a = -2.02; a <= -1.02; a += .05) { for (let r = 70; r < 158; r++) { const x = Math.sin(a) * r, z = Math.cos(a) * r; if (terrain.height(x, z) < -.9) { let ok = true; phys.near(x, z, 3, (c) => { if (!c.sensor && phys.over(c, x, z, 2)) ok = false; }); if (ok) swim.push([Math.sin(a) * (r + 3), Math.cos(a) * (r + 3)]); break; } } }
  if (swim.length > 3) {
    const raft = new Group(swim[0][0], 0, swim[0][1]); raft.cull = 5; scene.add(raft); let u = 0, dir = 1; const ds = [0, 1, 2, 3].map((i) => { const g = i ? bird(raft, 1.15, '#f0d98a', '#e3c76e', '#f0d98a', '#e39a5a') : bird(raft, 2.3, '#a98b6b', '#8d7358', '#6f8f78', '#e8b04f'); g.parts.length -= 2; fold(g); return g; });
    const at = (q) => { q = clamp(q, 0, swim.length - 1.001); const i = Math.floor(q), f = q - i, a = swim[i], b = swim[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }; let q8 = 0; G.ducks = raft;
    G.on('update', (dt) => { const d = dist(raft); if (d > 90) return; u += dt * dir * (d < 6 ? .42 : .11); if (u > swim.length - 2 || u < 0) { dir = -dir; u = clamp(u, 0, swim.length - 2); } const [x, z] = at(u); raft.x = x; raft.z = z; ds.forEach((g, i) => { const p = at(u - dir * i * .11), wx = p[0] + Math.sin(G.time * .9 - i) * .3; g.at(wx - x, -.12 * g.scale + Math.sin(G.time * 2.3 + i) * .04, p[1] - z, g.ry + angDiff(g.ry, Math.atan2(x - swim[Math.max(0, Math.floor(u) - 1)][0], z - swim[Math.max(0, Math.floor(u) - 1)][1]) + (dir < 0 ? Math.PI : 0)) * dt * 2); g.rz = Math.sin(G.time * 1.9 + i * 2) * .05; g.head.z = .14 + Math.sin(G.time * 3 + i) * .02; }); q8 -= dt; if (d < 14 && q8 < 0) { q8 = 5 + Math.random() * 6; say('bounce', raft, .35, 1.5); } });
  }

  // butterflies by day, fireflies by night: the glow does the work
  const flits = [[-9, -47], [9.5, 47], [46.5, 9.5]].map(([x, z], n) => { const q = spot(x, z, .5) || { x, z }, g = new Group(q.x, top(q.x, q.z), q.z); g.cull = 4; scene.add(g); g.bs = [0, 1, 2].map((i) => { const b = g.group(0, 1, 0), c = PASTEL[(n * 2 + i) % 5]; b.box(.04, .04, .16, '#e9cf74', 0, 0, 0, { ink: 0, glow: 1 }); b.l = b.group(); b.r = b.group(); b.l.box(.16, .015, .2, c, -.09, 0, 0, { ink: .3 }); b.r.box(.16, .015, .2, c, .09, 0, 0, { ink: .3 }); return b; }); return g; });
  G.on('update', (dt) => { for (const [n, g] of flits.entries()) { const d = dist(g); if (d > 50) continue; const T = G.time * (night() > .5 ? .5 : 1); g.bs.forEach((b, i) => { const t = T * .55 + i * 2.1 + n * 4, x = Math.sin(t) * 2 + Math.sin(t * 2.7) * .7, z = Math.cos(t * .8) * 2 + Math.cos(t * 2.3) * .6; b.ry += angDiff(b.ry, Math.atan2(x - b.x, z - b.z)) * Math.min(1, dt * 6); b.x = x; b.z = z; b.y = 1.1 + Math.sin(t * 3.1) * .35 + Math.sin(G.time * 9 + i) * .05; const w = Math.abs(Math.sin(G.time * 11 + i * 2)) * 1.2; b.l.rz = -w; b.r.rz = w; }); } });

  // ---- the cow ----------------------------------------------------------------------------------
  const cow = (() => {
    const g = new Group(), w = '#f1ece1', k = '#6b625c', b = g.body = g.group(0, 1, 0); b.box(.92, .84, 1.7, w, 0, .1, 0); b.box(.94, .46, .6, k, 0, .28, -.3, { ink: 0 }); b.box(.5, .5, .4, k, -.23, .02, .55, { ink: 0 }); b.box(.3, .86, .3, k, .32, .1, -.55, { ink: 0 }); b.box(.4, .16, .4, '#e3b0a6', 0, -.36, -.42);
    const h = g.head = b.group(0, .4, .86); h.box(.48, .5, .54, w, 0, .1, .2); h.box(.5, .24, .22, '#e3b0a6', 0, -.04, .44); h.box(.2, .3, .02, k, -.12, .22, .475, { ink: 0 }); for (const s of [-1, 1]) { h.box(.26, .12, .08, k, s * .35, .24, .06, { rz: s * -.3 }); h.box(.08, .18, .08, '#d9cfb4', s * .17, .42, .1); h.box(.06, .08, .02, INK, s * .16, .18, .485, { ink: 0 }); h.box(.05, .05, .02, '#a8746c', s * .1, -.03, .56, { ink: 0 }); }
    g.jaw = h.box(.34, .1, .3, '#d79f95', 0, -.2, .38); h.box(.02, .16, .02, GREEN, .2, -.18, .56, { ink: 0, rz: .5 }); b.box(.26, .1, .1, '#8d6a4a', 0, .02, .84, { ink: 0 }); b.box(.16, .18, .14, '#e0bd5c', 0, -.1, 1.0);
    g.tail = b.group(0, .4, -.86); g.tail.box(.07, .7, .07, w, 0, -.35, 0); g.tail.box(.13, .2, .13, k, 0, -.76, 0); g.legs = [[-.3, .6], [.3, .6], [-.3, -.6], [.3, -.6]].map(([x, z]) => { const l = b.group(x, -.3, z); l.box(.24, .56, .24, w, 0, -.26, 0); l.box(.26, .16, .26, k, 0, -.62, 0); return l; }); g.cull = 3; scene.add(g);
    return { g, a: -2.42, r: 57.9, dir: 1, v: 0, t: 6, chew: 0, n: 0 };
  })();
  const cowAt = () => { cow.x = Math.sin(cow.a) * cow.r; cow.z = Math.cos(cow.a) * cow.r; cow.y = terrain.height(cow.x, cow.z); }; cowAt(); cow.col = phys.add({ kind: 'box', x: cow.x, z: cow.z, hw: .55, hd: 1.2, y0: 1, y1: cow.y + 1.7 });
  cow.it = G.addInteract({ x: cow.x, y: cow.y, z: cow.z, r: 3, label: 'negotiate with the cow', use() { G.audio.play('honk', { v: .5, p: .45 }); G.ui.dialog({ name: 'cow', lines: [['...', 'moo.'], ['(the cow has right of way.)', '(it has always had right of way.)'], ['moo.', '(this is a rate limit.)'], ['(the cow is not blocking the road.)', '(the road is passing the cow.)'], ['moo.', '(see the previous moo.)']][cow.n++ % 5] }); } });
  let moo = 9, honked = false; G.on('honk', () => { honked = true; for (const f of folk) if (!f.duck && !f.sit && f.scare <= 0 && dist(f) < 9) { f.scare = 1.1; f.vy = 5; f.vx = f.vz = 0; f.grounded = false; } });
  G.on('update', (dt) => {
    const c = cow, g = c.g, d = dist(c); if (d > 80) return; c.t -= dt; moo -= dt; const race = !!G.games.active; if (c.t < 0) { c.go = !c.go; c.t = c.go ? 5 + Math.random() * 6 : 7 + Math.random() * 9; if (Math.random() < .3) c.dir = -c.dir; }
    if (c.a > -2.1) c.dir = -1; if (c.a < -2.7) c.dir = 1; const lane = race ? 55.4 : 57.9, blocked = d < 2.6 && Math.sign(angDiff(c.a, Math.atan2(P.x, P.z))) === c.dir; const sp = Math.abs(lane - c.r) > .1 ? .6 : c.go && !blocked ? .28 : 0; c.v = damp(c.v, sp, 2, dt); c.r += clamp(lane - c.r, -1, 1) * dt * .5; c.a += c.dir * c.v * dt / c.r; cowAt(); c.it.x = c.x; c.it.z = c.z;
    c.yaw = c.yaw ?? c.a + Math.PI / 2; const want = c.a + c.dir * Math.PI / 2; c.yaw += clamp(angDiff(c.yaw, want), -.5 * dt, .5 * dt); g.at(c.x, c.y, c.z, c.yaw); if (Math.abs(c.x - c.col.x) + Math.abs(c.z - c.col.z) > .03 || c.v > .02) c.col.move(c.x, c.z, c.yaw);
    c.ph = (c.ph || 0) + dt * c.v * 5; g.legs.forEach((l, i) => { l.rx = Math.sin(c.ph + (i % 3 ? Math.PI : 0)) * .3 * Math.min(1, c.v * 4); }); g.jaw.set({ x: Math.sin(G.time * 3.2) * .035, y: -.2 - Math.abs(Math.sin(G.time * 3.2)) * .03 }); g.tail.rz = Math.sin(G.time * 1.7) * .35 * (Math.sin(G.time * .4) > 0 ? 1 : .2); g.tail.rx = -.12;
    const honk = honked && d < 20; honked = false; const graze = !c.go && Math.sin(G.time * .23) > .2 && d > 7; g.head.ry = damp(g.head.ry, d < 11 ? clamp(angDiff(c.yaw, Math.atan2(P.x - c.x, P.z - c.z)), -1.1, 1.1) : 0, 1.6, dt); g.head.rx = damp(g.head.rx, graze ? .95 : 0, 1.5, dt); if (honk || (d < 16 && moo < 0)) { moo = 14 + Math.random() * 12; say('honk', c, .4, .42); if (honk) G.ui.toast(pick(['the cow heard you', 'the cow has added you to a list', 'moo'])); }
  });

  // ---- lost packets --------------------------------------------------------------------------------
  /* [x, z, where to look for a better spot]. 'roof': the highest thing you can really climb to there */
  const HIDE = [[0, -19], [37, 1.5], [-1.5, 45], [-47, -1.5], [43.6, -43.6], [-43.6, 43.6], [38, -38], [30, -14, 'roof', 'dslabs'], [-30, -14, 'roof', 'indiaapi'], [-37, 37, 'roof', 'library'], [36, 36, 'roof', 'workshops'], [15, -104, 'roof', 'homelab'], [-16, -104], [-76, -76, 'roof', 'mountain'], [-60, -72], [89, -89], [62, -92], [105, 17, 'roof', 'arcade'], [14, 104, 'roof', 'home'], [-104, 2, 'jetty'], [-90, 90], [94, 62, 'roof', 'alley'], [-6, 113], [111, -34]];
  const saved = G.save.get('packets', []), got = new Set(Array.isArray(saved) ? saved.filter((i) => i >= 0 && i < HIDE.length) : []);
  const packets = G.packets = { total: HIDE.length, get got() { return got.size; }, positions: HIDE.map(([x, z], id) => ({ id, x, y: 3, z, got: got.has(id) })) };
  const nearestPacket = () => { let b = null, bd = 1e9; for (const q of packets.positions) if (!q.got) { const d = dist(q); if (d < bd) { bd = d; b = q; } } return b; };
  /* flood the island from the plaza with a player's legs, so nothing is ever left where you can't get */
  function survey() {
    const N = 249, O = 124, h = new Float32Array(N * N), seen = new Uint8Array(N * N), sea = (x, z) => terrain.height(x, z) < -.35; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = Math.max(-.75, top(i - O, j - O, .3));
    const q = new Int32Array(N * N); let a = 0, n = 1; q[0] = (O + 9) * N + O; seen[q[0]] = 1; while (a < n) { const c = q[a++], i = c % N; for (const s of [1, -1, N, -N]) { const e = c + s; if (e < 0 || e >= N * N || seen[e] || (Math.abs(s) === 1 && Math.abs(e % N - i) !== 1)) continue; if (h[e] - h[c] <= (h[c] < 0 ? 1 : 1.25)) { seen[e] = 1; q[n++] = e; } } }
    const at = (x, z) => { const i = Math.round(x) + O, j = Math.round(z) + O; return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i; }, ok = (c) => c >= 0 && seen[c] && h[c] > -.1;
    const flat = (c) => [1, -1, N, -N].reduce((s, e) => s + (Math.abs(h[c + e] - h[c]) < .3 ? 1 : 0), 0), used = [];
    const nearest = (x, z) => { let b = -1, bd = 1e9; for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const c = at(x + i, z + j), d = i * i + j * j; if (d < bd && ok(c) && flat(c) >= 2) { bd = d; b = c; } } return b; };
    packets.positions.forEach((p, k) => {
      const [x, z, how, place] = HIDE[k]; let c = -1;
      if (how === 'roof') { const g = terrain.PLACES[place]; let best = (g.y || 2) + 1.4; for (let j = -g.hd; j <= g.hd; j++) for (let i = -g.hw; i <= g.hw; i++) { const e = at(g.x + i, g.z + j); if (!ok(e) || flat(e) < 2) continue; const v = h[e] - (Math.abs(i) + Math.abs(j)) * .002; if (v > best) { best = v; c = e; } } }
      if (how === 'jetty') { let best = 0; for (let j = -24; j <= 24; j++) for (let i = -123; i <= -80; i++) { const e = at(i, j); if (ok(e) && sea(i, j) && h[e] > .2 && h[e] < 4 && -i > best) { best = -i; c = e; } } }
      if (c < 0) c = nearest(x, z); if (c < 0) { p.y = top(x, z); return; } p.x = c % N - O; p.z = Math.floor(c / N) - O; p.y = h[c]; if (p.x === Math.round(x) && p.z === Math.round(z)) { p.x = x; p.z = z; } used.push(c);
    });
  }
  packets.survey = () => { survey(); sortPackets(); aim(); }; G.on('ready', packets.survey);     // call again if something solid is built later
  function parcel(par) { const g = par ? par.group() : new Group(); const b = g.in = g.group(0, .75, 0); b.box(.52, .4, .52, '#d9a96f', 0, 0, 0, { e: .28 }); b.box(.13, .41, .53, '#f3dfae', 0, 0, 0, { ink: 0, e: .6 }); b.box(.2, .13, .01, CREAM, .13, .04, .266, { ink: 0, e: .4 }); b.box(.54, .03, .54, '#f7e39a', 0, -.24, 0, { ink: 0, e: .9 }); g.pad = g.box(.5, .02, .5, '#f7e39a', 0, .03, 0, { ink: 0, e: .75 }); return g; }
  const shown = Array.from({ length: 8 }, () => { const g = parcel(); g.cull = 1.5; g.visible = false; scene.add(g); return g; }), lamp = { x: 0, y: -50, z: 0, r: 7, i: 1.3, c: '#ffe0a0' }; scene.lights.push(lamp);
  let sortT = 0; function sortPackets() { const l = packets.positions.filter((q) => !q.got && dist(q) < 95).sort((a, b) => dist(a) - dist(b)); shown.forEach((g, i) => { g.q = l[i] || null; g.visible = !!g.q; if (g.q) g.at(g.q.x, g.q.y, g.q.z); }); const n = l[0]; lamp.y = n ? n.y + 1.2 : -50; if (n) { lamp.x = n.x; lamp.z = n.z; } }
  G.on('update', (dt) => {
    sortT -= dt; if (sortT < 0) { sortT = .4; sortPackets(); }
    for (const g of shown) { const q = g.q; if (!q) continue; const t = G.time * 1.2 + q.id, d = dist(q); g.in.ry = t; g.in.y = .8 + Math.sin(t * 1.7) * .1; g.in.rz = Math.sin(t * .8) * .08; g.pad.set({ w: .5 + (t * .5 % 1) * .7, d: .5 + (t * .5 % 1) * .7, visible: d < 40 });
      if (d < 11 && !q.near) { q.near = true; say('tick', q, .5, 1.6); } else if (d > 20) q.near = false;
      if (G.playing && d < (P.vehicle ? 2.6 : 1.25) && P.y - q.y < 1.6 && q.y - P.y < 1.5) take(q); }
  });
  function take(q) {
    q.got = true; got.add(q.id); G.save.set('packets', [...got]); G.audio.play('packet', { p: 1 + got.size * .015 }); burst(q.x, q.y + .9, q.z, 20, ['#d9a96f', '#f3dfae', YELLOW, CREAM], { e: .3, up: 4.5 }); G.emit('collect', 'packet'); sortT = 0; unlock();
    if (got.size < packets.total) G.ui.toast('packet ' + got.size + ' of ' + packets.total); else setTimeout(finale, 700);
  }

  // all of them: the packets throw a party
  let party = null;
  function makeParty() { if (party) return; party = new Group(0, 0, 0); party.cull = 16; party.ps = Array.from({ length: 24 }, (_, i) => { const g = parcel(party), a = i / 24 * TAU, r = i % 2 ? 9.6 : 8.4, x = Math.sin(a) * r, z = Math.cos(a) * r; let y = top(x, z, .3); if (y > 3.6) y = phys.height(x, z); g.at(x, y, z, a); g.y0 = y; g.pad.visible = false; g.in.y = .24; g.cone(.12, .26, PASTEL[i % 5], 0, .57, 0, { ink: .3 }); return g; }); party.t = 0; scene.add(party);
    ['post', 'accepted', 'reader', 'kid', 'bowl', 'gull'].forEach((id, i) => { const f = byId[id], a = i / 6 * TAU + .4, q = f && spot(Math.sin(a) * 11.4, Math.cos(a) * 11.4, .5, true, 3); if (q) { f.party = true; f.x = q.x; f.z = q.z; f.y = top(q.x, q.z); f.p.at(f.x, f.y, f.z, a + Math.PI); } }); }
  function finale() {
    G.audio.play('fanfare'); G.ui.big('24 of 24', { ms: 1800 }); makeParty(); wear('gold'); const go = () => { P.teleport(0, 6.6, Math.PI); G.audio.play('crowd'); };
    setTimeout(() => G.ui.dialog({ name: 'the network', lines: ['all 24 packets delivered. zero loss.', 'nobody at work is going to believe you.', 'the parcels are having a party on the plaza. your box is gold now. those are the terms.'], choices: P.vehicle ? [{ label: 'nice', fn() {} }] : [{ label: 'take me to the party', fn: go }, { label: 'i\'ll walk', fn() {} }] }), 1700);
  }
  if (got.size === HIDE.length) G.on('ready', makeParty);
  G.on('update', (dt) => { if (!party || Math.hypot(P.x, P.z) > 70) return; party.t -= dt; const b = G.time * 4.4; party.ps.forEach((g, i) => { const s = Math.abs(Math.sin(b + (i % 2) * Math.PI / 2 + Math.floor(i / 6) * .3)); g.y = g.y0 + s * .55; g.ry += dt * (i % 2 ? 1.2 : -1.2); g.sy = .85 + s * .2; }); if (party.t < 0) { party.t = .9; const a = Math.random() * TAU; burst(Math.sin(a) * 8, 6.5, Math.cos(a) * 8, 12, PASTEL, { g: 2.2, up: .5, v: 3, life: 2.6 }); } });

  // ---- hats: they sit on top of the box (.72 wide, .66 deep) -------------------------------------------
  const HATS = [
    { id: 'party', name: 'party cone', how: 'find 3 packets', need: () => got.size >= 3, make(g) { g.cone(.24, .58, PURPLE, 0, .3, 0); g.cyl(.2, .06, YELLOW, 0, .12, 0, { ink: 0 }); g.cyl(.12, .06, BLUE, 0, .3, 0, { ink: 0 }); g.box(.13, .13, .13, YELLOW, 0, .6, 0, { ink: .4, ry: .7 }); g.rz = -.12; g.x = .08; } },
    { id: 'plant', name: 'plant pot', how: 'find 6 packets', need: () => got.size >= 6, make(g) { g.box(.36, .26, .36, '#c98f7d', 0, .14, 0); g.box(.44, .09, .44, '#d6a08e', 0, .29, 0); g.box(.34, .03, .34, '#6f5848', 0, .335, 0, { ink: 0 }); const s = g.sway = g.group(0, .33, 0); s.box(.05, .34, .05, '#8fb57c', 0, .16, 0, { ink: 0 }); for (let i = 0; i < 5; i++) s.box(.13, .05, .32, i % 2 ? '#a9cf95' : '#8fb57c', Math.sin(i * 1.26) * .16, .14 + i * .05, Math.cos(i * 1.26) * .16, { ry: i * 1.26, rx: -.5, ink: .4 }); s.box(.12, .12, .12, YELLOW, 0, .4, 0, { ink: .4 }); }, tick(g, t, v) { g.sway.rx = -v * .04 + Math.sin(t * 2) * .05; g.sway.rz = Math.sin(t * 1.6) * .06; } },
    { id: 'cone', name: 'traffic cone', how: 'put a score on any game', need: () => scores() >= 1, make(g) { g.box(.62, .06, .62, '#d9875f', 0, .04, 0); g.cone(.24, .74, '#e39a6e', 0, .43, 0); g.cyl(.165, .1, CREAM, 0, .27, 0, { ink: 0 }); g.cyl(.1, .09, CREAM, 0, .47, 0, { ink: 0 }); g.rz = .06; } },
    { id: 'phones', name: 'headphones', how: 'find 9 packets', need: () => got.size >= 9, make(g) { g.box(.94, .08, .14, '#6d7780', 0, .06, 0); for (const s of [-1, 1]) { g.box(.08, .42, .13, '#6d7780', s * .45, -.13, 0); g.box(.14, .34, .34, '#8896a3', s * .45, -.42, 0); g.box(.05, .24, .24, PEACH, s * .535, -.42, 0, { ink: .4 }); } g.nb = [0, 1].map((i) => { const n = g.group(i ? .6 : -.6, 0, 0); n.box(.1, .08, .05, INK, 0, 0, 0, { ink: 0 }); n.box(.025, .22, .03, INK, .04, .11, 0, { ink: 0 }); n.box(.1, .05, .03, INK, .08, .21, 0, { ink: 0 }); return n; }); }, tick(g, t) { g.nb.forEach((n, i) => { const k = (t * .6 + i * .5) % 1; n.y = -.2 + k * .8; n.x = (i ? 1 : -1) * (.65 + Math.sin(t * 3 + i) * .08); n.scale = Math.sin(k * Math.PI) * .9 + .01; }); } },
    { id: 'chef', name: 'chef hat', how: 'put a score on 3 different games', need: () => scores() >= 3, make(g) { g.box(.56, .28, .52, '#f4f2ec', 0, .15, 0); g.box(.58, .06, .54, GREY, 0, .05, 0, { ink: .4 }); g.box(.72, .24, .66, '#fbf8f1', 0, .4, 0); g.box(.4, .14, .4, '#fbf8f1', -.1, .56, .02); g.box(.26, .16, .28, '#f1ede3', .2, .54, -.06); g.rz = -.05; } },
    { id: 'prop', name: 'propeller', how: 'find 12 packets', need: () => got.size >= 12, make(g) { g.box(.6, .12, .56, YELLOW, 0, .07, 0); g.box(.44, .12, .42, BLUE, 0, .18, 0); g.box(.3, .1, .16, PEACH, 0, .06, .34); g.cyl(.03, .2, '#6d7780', 0, .33, 0, { ink: 0 }); const r = g.rot = g.group(0, .44, 0); r.box(1, .025, .13, '#d9745f', 0, 0, 0, { rx: .12 }); r.box(.1, .07, .1, '#6d7780', 0, .01, 0); }, tick(g, t, v, dt, air) { g.sp = damp(g.sp || 2, air ? 34 : 3 + v * 2.6, 3, dt); g.rot.ry += g.sp * dt; } },
    { id: 'server', name: 'tiny server', how: 'find 18 packets', need: () => got.size >= 18, make(g) { g.box(.58, .46, .5, '#6b747c', 0, .27, 0); g.box(.62, .05, .54, '#555d64', 0, .025, 0); g.led = []; for (let i = 0; i < 3; i++) { g.box(.5, .11, .02, '#8b959e', 0, .13 + i * .145, .255, { ink: .5 }); g.box(.22, .03, .01, '#565e66', -.1, .13 + i * .145, .27, { ink: 0 }); for (let j = 0; j < 2; j++) g.led.push(g.box(.035, .035, .015, GREEN, .11 + j * .08, .13 + i * .145, .27, { ink: 0, e: 1 })); } g.box(.02, .3, .02, '#555d64', -.22, .64, -.15, { ink: 0 }); g.fan = g.group(.1, .52, 0); g.fan.box(.24, .02, .06, GREY, 0, 0, 0, { ink: 0 }); g.fan.box(.06, .02, .24, GREY, 0, 0, 0, { ink: 0 }); }, tick(g, t, v, dt) { g.fan.ry += dt * 16; g.led.forEach((l, i) => { const on = Math.sin(t * (5 + i * 2.3) + i * 4) > -.2 ? 1 : 0; if (l.e !== on) l.set({ e: on, c: on ? i % 3 === 2 ? PEACH : GREEN : '#4d555b' }); }); } },
    { id: 'gold', name: 'the gold box', how: 'find all 24 packets', need: () => got.size >= HIDE.length, make(g) { const c = '#e0bd5c', d = '#c9a243'; g.box(.8, .14, .06, c, 0, .04, .34); g.box(.8, .14, .06, c, 0, .04, -.34); g.box(.06, .14, .7, c, -.38, .04, 0); g.box(.06, .14, .7, c, .38, .04, 0); for (const x of [-.36, 0, .36]) for (const z of [-.34, .34]) { g.pyr(.16, .22, .07, c, x, .21, z); g.box(.07, .07, .07, x ? PURPLE : BLUE, x, .34, z, { ink: .4, ry: .7 }); } g.pyr(.07, .22, .16, c, -.38, .21, 0); g.pyr(.07, .22, .16, c, .38, .21, 0); const p = g.rot = g.group(0, .3, 0); p.box(.26, .2, .26, d, 0, 0, 0, { e: .2 }); p.box(.07, .21, .27, CREAM, 0, 0, 0, { ink: 0 }); }, tick(g, t) { g.rot.ry = t; g.rot.y = .36 + Math.sin(t * 2) * .05; } }
  ];
  const scores = () => (G.games.list || []).filter((g) => { const b = G.games.best(g.id); return b !== null && b !== undefined; }).length;
  const ownedIds = new Set(G.save.get('hats', [])), box = P.model.neck.parts[0], boxC = box && box.c, tape = P.model.neck.parts[1], tapeC = tape && tape.c; let on = null;
  const hats = G.hats = { list: HATS.map((h) => ({ id: h.id, name: h.name, how: h.how, get owned() { return ownedIds.has(h.id); } })), current: null, wear, model: (id) => { const h = HATS.find((x) => x.id === id), g = new Group(); if (h) h.make(g); return g; } };
  function wear(id, quiet) {
    const h = HATS.find((x) => x.id === id) || null; if (h && !ownedIds.has(id)) { G.ui.toast(h.name + ': ' + h.how); return false; }
    if (on) { P.model.hat.remove(on.g); on = null; } hats.current = h ? h.id : null; if (h) { const g = new Group(0, 0, 0); h.make(g); P.model.hat.add(g); on = { h, g }; }
    if (box) { box.set({ c: id === 'gold' ? '#e6c56b' : boxC }); tape.set({ c: id === 'gold' ? '#f8eabd' : tapeC }); } G.save.set('hat', hats.current); if (!quiet) { G.audio.play('place'); G.ui.toast(h ? 'wearing: ' + h.name : 'no hat. just the box'); P.model.squash = .6; } G.emit('hat', hats.current); return true;
  }
  function unlock(quiet) { for (const h of HATS) if (!ownedIds.has(h.id) && h.need()) { ownedIds.add(h.id); G.save.set('hats', [...ownedIds]); G.emit('hat', h.id); if (!quiet && h.id !== 'gold') setTimeout(() => { G.ui.toast('new hat: ' + h.name + (G.touch ? '' : '. press c'), { ms: 3500 }); G.audio.play('coin'); }, 1600); } }
  G.on('ready', () => { unlock(true); const h = G.save.get('hat', null); if (h && ownedIds.has(h)) wear(h, true); });
  G.on('gamestop', () => setTimeout(unlock, 400));
  G.on('update', (dt) => {
    if (on && on.h.tick) on.h.tick(on.g, G.time, P.speed, dt, !P.grounded && !P.vehicle);
    if (G.playing && G.input.pressed('hat') && !G.games.active) { const l = HATS.filter((h) => ownedIds.has(h.id)).map((h) => h.id); if (!l.length) G.ui.toast('no hats yet. ' + HATS[0].how + ' for the first one'); else { const i = l.indexOf(hats.current) + 1; wear(i >= l.length ? null : l[i]); } }
  });

  // ---- things to do --------------------------------------------------------------------------------------
  const done = { ...G.save.get('quest', {}) }, mark3 = (...ids) => { for (const id of ids) { const l = (G.landmarks || []).find((x) => x && x.id === id); if (l) return l; } return null; };
  const near = (l, k) => l.sort((a, b) => dist(a) - dist(b))[0] || k; let walked = 0, lx = P.x, lz = P.z;
  const vehicles = () => { const v = G.vehicles && (G.vehicles.list || G.vehicles.all); return Array.isArray(v) ? v.filter((c) => c && Number.isFinite(c.x)) : []; };
  const inside = (k, pad = 0) => { const p = terrain.PLACES[k]; return Math.abs(P.x - p.x) < p.hw + pad && Math.abs(P.z - p.z) < p.hd + pad; };
  const letterbox = () => mark3('letterbox', 'contact', 'harbour') || terrain.PLACES.harbour;
  const QUEST = [
    { id: 'plaza', text: () => 'look around the plaza', at: () => terrain.PLACES.plaza, ok: () => walked > 14, bye: 'that was the plaza. it goes on like that' },
    { id: 'labs', text: () => "visit d's labs, north east of the plaza", at: () => mark3('dslabs', 'ds-labs') || terrain.PLACES.dslabs, ok: () => inside('dslabs', -1) || dist(mark3('dslabs', 'ds-labs') || terrain.PLACES.dslabs) < 5, bye: "you found d's labs. go in, it's open" },
    { id: 'packets', text: () => 'find 3 lost packets (' + Math.min(3, got.size) + ' of 3)', at: () => nearestPacket() || terrain.PLACES.plaza, ok: () => got.size >= 3, bye: 'three packets found. the other 21 are less obvious' },
    { id: 'game', text: () => 'play any game', at: () => near((G.games.list || []).filter((g) => Number.isFinite(g.x)), terrain.PLACES.arcade), ok: () => false, bye: 'you played a game. that counts as research' },
    { id: 'drive', text: () => 'drive something', at: () => near(vehicles(), terrain.PLACES.workshops), ok: () => !!car(), bye: 'you are driving. nobody asked for a licence' },
    { id: 'homelab', text: () => 'climb to the homelab, north', at: () => mark3('homelab') || terrain.PLACES.homelab, ok: () => inside('homelab', -1) && P.y > 5, bye: 'the homelab. all of this runs up here' },
    { id: 'hello', text: () => 'say hello at the harbour letterbox, west', at: letterbox, ok: () => dist(letterbox()) < 5, bye: 'hello said. that was the whole list' }
  ];
  const finish = (id) => { if (done[id]) return; const cur = QUEST.find((q) => !done[q.id]); done[id] = true; G.save.set('quest', { ...done }); if (cur && cur.id === id) { setTimeout(() => { G.ui.toast(cur.bye, { ms: 3800 }); G.audio.play('win', { v: .6 }); burst(P.x, P.y + 2.4, P.z, 16, PASTEL, { up: 3 }); }, id === 'packets' ? 1200 : 200); if (!P.vehicle && P.grounded && id !== 'hello') emote('cheer', 1.3); } aim(); };
  G.quest = { text: '', x: 0, z: 0 };
  function aim() { const q = QUEST.find((s) => !done[s.id]), was = G.quest.text; if (!q) G.quest = { text: 'wander as you like', x: undefined, z: undefined, done: true, n: QUEST.length, of: QUEST.length }; else { const a = q.at(); G.quest = { id: q.id, text: q.text(), x: a.x, z: a.z, n: QUEST.indexOf(q), of: QUEST.length }; } if (G.quest.text !== was) G.emit('quest', G.quest); }
  G.on('gamestop', () => finish('game')); G.on('collect', aim); G.on('ready', aim); let qt = 0;
  G.on('update', (dt) => { if (!G.playing) { lx = P.x; lz = P.z; return; } const s = Math.hypot(P.x - lx, P.z - lz); if (s < 3) walked += s; lx = P.x; lz = P.z; qt -= dt; if (qt > 0) return; qt = .4; if (G.games.active) return; for (const q of QUEST) if (!done[q.id] && q.ok()) { finish(q.id); break; } aim(); });

  // ---- emotes: wave, cheer, sit down, dance ------------------------------------------------------------------
  let emo = null, ei = -1, last = -9; const KINDS = ['wave', 'cheer', 'sit', 'dance'];
  function emote(kind, t) { const m = P.model; if (emo && emo.kind === 'dance') undance(m); emo = { kind, t }; m.pose = kind === 'dance' ? null : kind; }
  const stopEmote = () => { const m = P.model; if (!emo) return; if (m.pose === emo.kind) m.pose = null; if (emo.kind === 'dance') undance(m); m.body.y = .78; emo = null; };
  G.emote = (kind) => { ei = kind ? KINDS.indexOf(kind) : G.time - last > 7 ? 0 : (ei + 1) % 4; kind = KINDS[ei]; last = G.time; emote(kind, { wave: 2.2, cheer: 2.4, sit: 1e9, dance: 6 }[kind]); G.audio.play('pop', { v: .5, p: 1 + ei * .15 }); for (const f of folk) if (!f.duck && !f.scare && dist(f) < 11) f.emo = { kind, wait: .25 + Math.random() * .9, t: { wave: 1.8, cheer: 2, sit: 4, dance: 5 }[kind] }; };
  G.on('update', (dt) => {
    if (G.playing && P.control && !P.vehicle && !G.games.active && G.input.pressed('emote')) G.emote(); if (!emo) return; emo.t -= dt; if (P.vehicle || !P.grounded || P.speed > 1.2 || emo.t < 0 || !P.control) { stopEmote(); return; }
    if (emo.kind === 'dance') DANCE(P.model, G.time); else if (emo.kind === 'sit') { P.model.body.y = damp(P.model.body.y < .7 ? P.model.body.y : .5, .22, 12, dt); emo.y = P.model.body.y; }
  });

  G.life = { folk, cat, cow, burst, talk, pigeons };
}
