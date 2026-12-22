# box world: how the modules fit together

A small open-world game that is also the portfolio. Plain ES modules, WebGL2, no library, no build.
The player is the figure from the home page: white t-shirt, cardboard box on the head.

`main.js` creates `G` and then loads each module in turn (`audio, ui, player, island, places, village,
vehicles, life, games-world, games-arcade`). Each module exports `default function install(G)`. A module that
throws is skipped, the rest still run. Read `engine.js`, `physics.js`, `terrain.js`, `player.js`, `people.js`,
`input.js` and `main.js` before writing: they are short and they are the truth.

## Look

- Everything is boxes, first and always. Cylinders, wedges, prisms and pyramids where a box would be silly.
- Paper and marker: cream `#f6f1e6`, ink `#3b3835`, and the six marker pastels: blue `#9CCDE8`, peach `#F6BD78`,
  yellow `#F7DD72`, green `#B7DFA4`, purple `#CDB6EC`, grey `#D1D1D1`, with their mid-tones (darker, slightly
  greyer versions). Wood `#c79a6b`, card `#cf9f68`, stone `#bdb8ae`, roof reds `#c98f7d`. Never neon, never saturated,
  no gradients, no pure black.
- The engine draws a dark marker line on every box edge (`ink: 1` by default). Use `ink: 0` for ground, foliage and
  tiny parts, `ink: .4` for soft things. `glow: 0..1` makes a part light up only at night (windows, lamps); `e: 0..1`
  makes it lit always. `sway: .05` moves in the wind.
- Big readable silhouettes first, then a second layer of small detail (trim, steps, frames, pipes, vents, crates,
  plants), so a building looks made and not like a grey box. Vary sizes. No z-fighting: offset faces by at least .02.
- Text is always lowercase, Merriweather, first person, short sentences, no marketing words, no emoji, no exclamation
  spam. Dry and a bit silly is good. `d's labs` is always written like that.
- Only true facts about Dharun, taken from `../llms-full.txt`, `../txt/*.txt` and the pages. Do not invent numbers.
  Use they/them or first person ("i") for Dharun.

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
G.save.get(key, default) / G.save.set(key, value)
people.js: makePerson({head:'plain'|box, shirt, legs, skin, hair, card}), animatePerson(p, dt, speed, grounded, vy)
```

### G.ui (ui.js)

```
toast(text, {ms})            big(text, {ms})  large centre text: "3", "go"        prompt(label|null)
stat(id, label, value)       a chip in the hud while a game runs     clearStats()
panel({ kicker, title, body:[paragraphs], facts:[[k,v]], sketch:'/img/sketch/x.svg', links:[{label,href,primary}], actions:[{label,fn}], onClose })
dialog({ name, lines:[...], choices:[{label,fn}], onEnd })      a talking box, one line at a time
intro({ title, blurb, how:[lines], best, start, cancel })       before a game      
result({ title, score, best, fresh, lines:[...], again, done }) after a game
buttons([{action,label}]) extra touch buttons while a game or vehicle needs them; buttons() clears
marker({x,y,z,label}) -> {set(o), remove()}   a floating pointer to a place         isOpen()
```
Opening panel, dialog, intro or result sets `G.paused = true` and closing it clears it.

### G.audio (audio.js), all synthesised

`play(name, {v: volume 0..1, p: pitch})`: jump land step click open close coin packet hit thud splash honk baa pop tick go win lose
fall slide place perfect zap power beep whoosh roll strike crowd bounce fanfare. `engine(speed 0..1 | null)`, `music('island'|'race'|'arcade'|null)`, `toggle()`, `muted`.

### Games

`G.games.register({ id, title, blurb, x, z, start(), stop() })`; put an arcade cabinet, sign or person at the spot with
`addInteract` that calls `G.games.start(id)`. `start()` shows `G.ui.intro`, plays, then `G.ui.result`; when finished or cancelled call
`G.games.stop()` exactly once. `stop()` must undo everything (props, override, control, takeover, stats, buttons). Escape (`G.input.pressed('back')`)
always leaves a game. `G.games.best(id, score, higherIsBetter)` saves and returns `{best, fresh}`; `best(id)` reads.
A game with its own scene: `const s = new G.Scene(); s.env = {...partial env}; G.takeover = { scene: s, focus:[x,y,z], update(dt), camera(cam, dt) }`; back to the
island with `G.takeover = null`. Every game must work with keyboard and with touch (`G.input.touch` stick through `axis()`, `jump`/`use` buttons).

## Testing

A server is already running on http://localhost:5501. Do not start or stop it. Use the shot tool (own headless chrome, 4 s a run):

```
node <scratchpad>/shot.mjs "<query>" <scratchpad>/<yourname>-1.png "<js>" [1280x720] [touch]
```
Query: `skip` (no title screen), `shot`, `t=10` hour, `x= z= yaw= pitch= dist=` (camera), `only=island,places` (load only these modules).
The js can `return` a value. For exact tests set `G.manual = true` and call `G.step(60)` to run 60 frames; drive with `G.input.press('up')`.
Look at the picture with the Read tool. Every run must print no errors from your module.
