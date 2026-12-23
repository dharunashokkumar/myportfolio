# box world: how the modules fit together

A small open-world game that is also the portfolio. Plain ES modules, WebGL2, no library, no build.
`engine.js` renders (hdr, two shadow maps, sky and clouds, sea, grass, bloom), `shaders.js` is the light, `textures.js` makes
every material at the start, `shapes.js` every mesh, `terrain.js` the land, `land.js` where grass grows.
The player is the figure from the home page: white t-shirt, cardboard box on the head.

`main.js` creates `G` and then loads each module in turn (`audio, ui, player, island, places, dslabs, indiaapi, workshops,
workshops-west, library, harbour, vehicles, life, nav, games-world, games-arcade`). `places-kit.js` and `village.js` (which also holds
`INFO`, what every project's panel says) are tools the district files import. Each module exports `default function install(G)`. A module that
throws is skipped, the rest still run. Read `engine.js`, `physics.js`, `terrain.js`, `player.js`, `people.js`,
`input.js` and `main.js` before writing: they are short and they are the truth.

## Look

- It should feel like a real place on a warm coast: real materials, a low sun, long shadows, wind in the grass. The
  only box that is meant to look like a box is the cardboard one on the player's head (and parcels).
- Nothing may read as a stack of cubes. Big silhouettes first (roofs with overhang, curved bodies, round columns),
  then a second layer (gutters, frames, sills, pipes, vents, cables, plants). `box` already has a rounded, worn edge;
  use `soft`, `cyl`, `cone`, `sphere`, `prism`, `rock0..2`, or your own `loft`/`hull` mesh where a box would be lazy.
- Colours are natural and a bit deep: the shader darkens and enriches what you pass in, so pass ordinary mid-tones and
  let the light do the rest. No neon, no pure black. `ink` is gone (still accepted, ignored).
- Text is always lowercase, Merriweather, first person, short sentences, no marketing words, no emoji, no exclamation
  spam. Dry and a bit silly is good. `d's labs` is always written like that.
- Only true facts about Dharun, taken from `../llms-full.txt`, `../txt/*.txt` and the pages. Do not invent numbers.
  Use they/them or first person ("i") for Dharun.

## Materials and shapes

Every part has a material. Give it with `{ mat: 'name' }`; without it `textures.js` guesses from the colour and size.
`paint plaster wood planks stone concrete metal brick fabric asphalt turf sand rock soil bark card tiles siding gloss
glass skin rubber flat`. `gloss` is car paint with a clear coat, `glass` shows a lit room behind it at night, `siding`
is painted clapboard, `tiles` are roof tiles, `flat` has no texture. `glow: 1` lights up at night, `e: 0..1` always.

- `g.soft(w,h,d,c,x,y,z,{ round: 0..1 })` a box rounded all over; 1 is a pill. `g.round = .4` makes every `box` made on
  that group and its later children soft (pass `hard: true` to opt out).
- `g.part('leaf'|'bough'|'frond'|'tuft', w,h,d, colour, x,y,z, { leaf: 'broad'|'blossom'|'fir'|'palm'|'fern'|'flower'|'reed', sway })`
  real foliage. A `box` with `sway` and a leafy colour turns into a clump by itself.
- `import { loft, hull } from './shapes.js'` registers a new mesh by name. `loft(name, [[y, rx, rz, ox, oz, square], ...], segments, crease)` stacks rings from y -.5
  to .5; `hull(name, [[z, [[x, y], ...]], ...], crease)` sweeps a half outline (bottom centre to top centre) along z -.5
  to .5. Then `g.part(name, w, h, d, colour, x, y, z, { mat: 'gloss' })`. Keep each under about 1,500 triangles.
- Modules load after the engine is created, so new meshes go in `shapes-cars.js`, `shapes-build.js`, `shapes-village.js` or
  `shapes-people.js`, which `main.js` imports first. Each exports nothing and just calls `loft`, `hull` or `shape`.

## World

Metres. `x` east, `z` south, `y` up. Sea level `y = 0`, normal ground `y = 2` (`terrain.GROUND`). North is `-z`.
Yaw `0` faces `+z`; forward is `(sin yaw, cos yaw)`. A model's front is `+z`. Player is 1.9 tall, radius .36, walks 5,
runs 9.2, jumps about 1.4 (steps up .6 without jumping). Doors 2.4+ tall.
`terrain.PLACES` lists every district's pad (centre `x,z`, half size `hw,hd`, optional ground `y`).
**Stay inside the pads you own.** Roads: ring road (circle r 62, width 8) and straight spokes on both axes
(`terrain.SPOKES`). Never put anything solid on a road: `terrain.onRoad(x, z, pad)`. `terrain.height(x,z)` is the ground.

## Building things

```js
const g = new G.Group(x, y, z, yaw);
g.box(w, h, d, '#hex', x, y, z, { ry, rx, rz, ink, glow, e, sway, solid: true })   // centred at x,y,z
g.cyl(r, h, c, ...)  g.cone(r, h, c, ...)  g.sphere(r, c, ...)
g.wedge(w, h, d, c, ...)  // ramp: low edge at +z, full height at -z      g.prism(...) gable roof, ridge along x
g.pyr(w, h, d, c, ...)    // four sided roof
g.text('two\nlines', { size: .5, color: '#3b3835', bg: null | '#f6f1e6', x, y, z, ry, glow, pad, align })  // faces +z
g.paint(pxW, pxH, (ctx, w, h) => {...}, { w, h, x, y, z, ry })  // any 2d canvas drawing; returns part with .repaint()
g.group(x, y, z, yaw)     // a child group
G.scene.addStatic(g)      // baked once, very cheap. parts with solid:true become colliders. cannot be changed after
G.scene.add(g) / G.scene.remove(g)   // dynamic: change g.x, g.rx, part.set({...}) every frame. set g.cull = radius
G.scene.lights.push({ x, y, z, r: 12, i: 1.6, c: '#ffcf8a' })        // point light at night; night:false = always
```

- `solid` colliders work for upright parts only (yaw ok, no tilt). Wedges become walkable ramps. Dynamic things add
  their own: `const c = G.phys.add({ kind:'box'|'cyl'|'ramp', x,z,hw,hd,r,yaw,y0,y1,sensor,onTouch })`, `c.move(...)`, `c.remove()`.
- `G.phys.move(body, dt)` moves `{x,y,z,vx,vy,vz,r,h,grounded}` (you apply gravity) and returns hits `{c,nx,nz}`.
- Text shares a stack of up to six 2048×2048 sheets for the whole game (`G.E.sheets` tells how many are in use). Keep
  `paint` canvases at 512 px wide or less, use `px: 40` for long text. Same text reuses its slot. `live: true` for text you repaint.
- Budget: the whole island should stay under 60,000 instances and 120 dynamic groups. Prefer static. No allocation-heavy
  loops per frame. Skip updating things more than 70 m from the player.

## Buildings you can walk into (deco.js)

Every building on the island is one of these. They are clean coastal deco: smooth pastel stucco, rounded corners, thin white
ledges, tall glass, and a lit lobby you walk straight into. Read `deco.js` once: it is short, and the list of furniture is there.

```js
import { building, desk, sofa, plinth, display, framed, shelves, books, plant, rug, pave, hedge, palm, T } from './deco.js';
const B = building(G, { id, name, x, z, yaw, w, d, wall: T.shell, accent: T.teal,   // x, z: middle of the footprint, world metres. the front is +z of yaw
  floors: 1, h: 4.4, door: { x: 0, w: 3 }, left/right/back: 'windows' | 'glass' | undefined, fin: 'left' | 'right', short: 'name for the fin', floor, inner, y: 2 });
desk(B.in, x, z, ry); ...      // B.in: y 0 is the floor inside. B.room: { x0, x1, z0, z1, h }. walls face in: back wall z = B.room.z0 + .01
pave(B.g, ...); hedge(B.g, ...); // B.g: y 0 is the ground outside, same axes
B.lamp(x, y, z); B.downlights([[x, z], ...]);                     // about one lamp per 45 square metres, y about 3.2
B.spot({ x, z, label, use, look: [x, z], dot: 1.5, r: 1.9, kind: 'read' | 'talk' | 'use' | 'play' });   // stand here, about this thing
B.person({ x, z, ry, name, lines: [[...], ...] });
B.landmark({ blurb, href, panel });                               // the pin on the map and the route both lead to the front door
const m = B.moving(); G.on('update', () => { if (G.inside !== B) return; ... });   // things that move, in B.in coordinates
B.done();
```

- **One idea per room.** From the door you see one large thing that is the project, in the middle or on the back wall, lit and
  with clear floor in front. Then a desk to one side and at most two or three small things. Empty floor is good.
- **Always clear:** 3 m inside the door, the straight line from the door to the main thing, and the whole width of the path outside.
  No tree, planter, lamp, sign or stall within 2.5 m of a door's centre line, from the door to the road or plaza.
- **At most four spots in a building**, 2 m or more apart. The main one opens the project's panel (`INFO`). Every spot does something
  worth pressing for: the panel, one short conversation, or a thing that visibly moves. No joke-only spots that open nothing.
- Outside: one sign (the kit's), a paved path at least 4 m wide to the nearest road or the plaza, low planting at the edges.
- `stucco` (walls) and `terrazzo` (floors) are the smooth materials. `plaster`, `concrete` and `stone` are rough up close.

## G

```
G.time, G.dt, G.hour (0-24), G.reduced, G.touch, G.low, G.env.night (0..1)
G.on('update', dt)   world tick (not while paused or during a takeover)    G.on('late', dt) after it, camera
G.on('ui', dt)       always        G.on('ready') all modules loaded        G.on('start') title screen dismissed
G.on('gamestart', game) / ('gamestop', game)      G.on('collect', kind)    G.emit(name, ...)
G.player { x,y,z,vx,vy,vz,yaw,speed,grounded,control,vehicle,model{body,neck,hat,armL,armR,pose},teleport(x,z,yaw,y) }
G.cam { yaw,pitch,want,shake,override }  G.shake(.3)
G.input.axis() {x right, y forward}  .down(a)  .pressed(a)  .eat(a)  .press(a,on)    actions: jump run use back map horn time reset mute hat emote photo alt
G.addInteract({ x, y, z, r, label, use(), when() })     a spot where 'e' does something. label: "read about dropbin"
    also: kind ('read'|'use'|'talk'|'play'|'drive': the mark it gets), dot [x,y,z] (the thing itself, where the label floats),
    b (the building it is in: only offered from inside. `B.spot` in deco.js sets it)
G.nearby, G.focus                the spots within 10 m (closest first), and the one 'e' would use now
G.inside, G.on('inside', now, was)                       the building the player stands in, or null
G.save.get(key, default) / G.save.set(key, value)
people.js: makePerson({head:'plain'|box, shirt, legs, skin, hair, card}), animatePerson(p, dt, speed, grounded, vy)
```

### G.ui (ui.js)

```
toast(text, {ms})            big(text, {ms})  large centre text: "3", "go"        prompt(label|null)
passed(title, sub)           the banner when a step of the tour is done         title(name, sub, colour)
stat(id, label, value)       a chip in the hud while a game runs     clearStats()
panel({ kicker, title, body:[paragraphs], facts:[[k,v]], sketch:'/img/sketch/x.svg', links:[{label,href,primary}], actions:[{label,fn}], onClose })
dialog({ name, lines:[...], choices:[{label,fn}], onEnd })      a talking box, one line at a time
intro({ title, blurb, how:[lines], best, start, cancel })       before a game      
result({ title, score, best, fresh, lines:[...], again, done }) after a game
buttons([{action,label}]) extra touch buttons while a game or vehicle needs them; buttons() clears
marker({x,y,z,label}) -> {set(o), remove()}   a floating pointer to a place         isOpen()
```
Opening panel, dialog, intro or result sets `G.paused = true` and closing it clears it.

### G.audio (audio.js): public-domain clips in snd/, everything else synthesised

`play(name, {v: volume 0..1, p: pitch})`: jump land step click open close coin packet hit thud splash honk baa pop tick go win lose
fall slide place perfect zap power beep whoosh roll strike crowd bounce fanfare slam slam2 riser warp boom whooshbig firework sparkle bird gull door skid bell foghorn clang. `x, z` in the options
pans it and fades it with distance. Every clip has a synth stand-in. Sources and licences are in `snd/README.md`; add a line there for any new file.
`unlock()` starts sound from a click or key, `ready` says whether it is running. `engine(speed 0..1 | null)`, `music('island'|'race'|'arcade'|null)`, `toggle()`, `muted`.

### G.nav (nav.js): where to go

`go(landmark id | {name, x, z}, quiet)` sets a waypoint, `clear()` drops it, `way` is the current one. With no waypoint it leads to
`G.quest`, the next step of the tour in `life.js`. The route is A* on a one-metre grid of what you can walk on, made at the
first request from the colliders, so a new building needs nothing special: keep its door clear. It is drawn as arrows on the
ground, a ring where it ends, a line on the radar and a trail on the map. `points` is the route, `left` the metres to go.

### Games

`G.games.register({ id, title, blurb, x, z, start(), stop() })`; put an arcade cabinet, sign or person at the spot with
`addInteract` that calls `G.games.start(id)`. `start()` shows `G.ui.intro`, plays, then `G.ui.result`; when finished or cancelled call
`G.games.stop()` exactly once. `stop()` must undo everything (props, override, control, takeover, stats, buttons). Escape (`G.input.pressed('back')`)
always leaves a game. `G.games.best(id, score, higherIsBetter)` saves and returns `{best, fresh}`; `best(id)` reads.
A game with its own scene: `const s = new G.Scene(); s.env = {...partial env}; G.takeover = { scene: s, focus:[x,y,z], update(dt), camera(cam, dt) }`; back to the
island with `G.takeover = null`. Every game must work with keyboard and with touch (`G.input.touch` stick through `axis()`, `jump`/`use` buttons).

## Opening

`stars.js` is a plain script that runs before anything else and draws from a worker, so loading can't make it stutter.
`intro.js` then goes load, gate, warp, cards, slam, menu, gone. Any key skips ahead; `T.leave` flies the camera down to
the player. `?skip` goes straight into the game, `?menu` straight to the menu. A second visit in the same tab, or
reduced motion, starts at the menu.

## Speed

- `shapes.js` keeps lighter twins in `LOW`; the engine makes a rough one for any big mesh without one. Shadows, far
  chunks and far moving groups use them. Set `group.cull` on anything that moves, or it is always drawn in full.
- Instances in a chunk are sorted big to small, so far chunks and shadows stop before the crumbs.
- Tiers are high, medium and low (`?tier=`). `main.js` lowers the resolution first, then the tier, when fps drops.
- `E.stats` has draws, tris, inst and blades for the last frame. Aim for under 2,000 draws in the street.

## Testing

A server runs on http://localhost:5501 (`python -m http.server 5501` from the repo root). `?skip` no title, `?shot` still clock,
`?t=10` hour, `?x= z= yaw= pitch= dist=` camera, `?tier=low|medium|high`, `?only=island,places` load only these modules.
For exact tests set `G.manual = true` and call `G.step(60)` to run 60 frames; drive with `G.input.press('up')`.
Every run must print no errors.
