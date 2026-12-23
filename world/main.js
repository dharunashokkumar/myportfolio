/* main.js: puts the world together and runs it. each module is loaded on its own, so
   one that fails leaves a gap in the island instead of a blank page. */
import { createEngine, Scene, Group, daylight, damp, redrawText } from './engine.js';
import { createPhysics } from './physics.js';
import * as terrain from './terrain.js';
import createInput from './input.js';
import { foot, mask } from './land.js';
import './shapes-cars.js'; import './shapes-build.js'; import './shapes-village.js'; import './shapes-people.js';

const MODULES = ['audio', 'ui', 'player', 'island', 'places', 'village', 'vehicles', 'life', 'games-world', 'games-arcade'];
const q = new URLSearchParams(location.search), canvas = document.getElementById('view');
const touch = matchMedia('(pointer: coarse)').matches, low = q.has('low') || (touch && (navigator.hardwareConcurrency || 4) <= 4);
const E = createEngine(canvas, { low, touch, tier: q.get('tier'), ratio: low ? .75 : 1, keep: q.has('shot') });

function fail(why) { document.documentElement.classList.add('no-world'); const p = document.getElementById('boot-text'); if (p) p.textContent = why; }

if (!E) fail("this browser can't open webgl2, so the island can't be drawn. the normal site has everything that's in here.");
else boot().catch((e) => { console.error(e); fail('the island did not load. reload the page, or use the normal site.'); });

async function boot() {
  const listeners = {}, phys = createPhysics(terrain.height), scene = new Scene(phys); scene.water = true; scene.foot = foot;
  const G = window.G = {
    E, phys, scene, terrain, Group, Scene, q, touch, low, time: 0, dt: 0, paused: false, playing: false, env: daylight(12), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    hour: q.has('t') ? +q.get('t') : 16.8, dayLength: 1440, clock: !q.has('t'),   // late afternoon, with the sunset still to come
    on(n, f) { (listeners[n] || (listeners[n] = [])).push(f); return () => { listeners[n] = listeners[n].filter((x) => x !== f); }; },
    emit(n, ...a) { for (const f of listeners[n] || []) { try { f(...a); } catch (e) { if (!f.err) { f.err = 1; console.error('[' + n + ']', e); } } } },
    save: { get(k, d) { try { const v = JSON.parse(localStorage.getItem('boxworld') || '{}')[k]; return v === undefined ? d : v; } catch (e) { return d; } }, set(k, v) { try { const o = JSON.parse(localStorage.getItem('boxworld') || '{}'); o[k] = v; localStorage.setItem('boxworld', JSON.stringify(o)); } catch (e) { /* private mode: nothing is kept */ } } }
  };
  G.input = createInput(G, canvas);

  // things you can press e at. addInteract({x,y,z,r,label,use(),when()}) returns it; set .off = true to disable
  G.interacts = []; G.addInteract = (o) => { const i = { r: 2.6, y: 2, ...o }; G.interacts.push(i); return i; }; G.removeInteract = (i) => { const n = G.interacts.indexOf(i); if (n >= 0) G.interacts.splice(n, 1); };

  // games. register({id, title, blurb, x, z, start(), stop()}). one runs at a time
  G.games = { list: [], active: null, register(g) { G.games.list.push(g); return g; }, start(id) { const g = G.games.list.find((x) => x.id === id); if (!g || G.games.active) return; G.games.active = g; G.emit('gamestart', g); g.start(); }, stop() { const g = G.games.active; if (!g) return; G.games.active = null; if (g.stop) g.stop(); G.ui.clearStats(); G.emit('gamestop', g); }, best(id, v, higher = true) { const k = 'best.' + id, o = G.save.get(k, null); if (v === undefined) return o; const better = o === null || (higher ? v > o : v < o); if (better) G.save.set(k, v); return { best: better ? v : o, fresh: better }; } };

  // a game with its own scene takes the screen: G.takeover = { scene, update(dt), camera(cam, dt), focus:[x,y,z] }; set null to give it back
  G.takeover = null;

  try { await Promise.race([Promise.all(['300', '700', '900'].map((w) => document.fonts.load(w + ' 40px Merriweather'))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* georgia will do */ }
  const only = q.get('only') && q.get('only').split(',');
  for (const m of MODULES) {
    if (only && !['audio', 'ui', 'player', ...only].includes(m)) continue;
    G.emit('loading', m); try { const mod = await import('./' + m + '.js'); await mod.default(G); } catch (e) { console.error('[module ' + m + ']', e); }
    await new Promise((r) => setTimeout(r));
  }
  await E.ready((v) => G.emit('light', v)); E.setLand({ H: terrain.H, n: terrain.GRID, half: terrain.HALF, mask: mask() }); redrawText();
  addEventListener('resize', E.resize); E.resize();
  if (q.has('x')) { G.player.teleport(+q.get('x'), +(q.get('z') || 0), q.has('yaw') ? +q.get('yaw') : undefined); } if (q.has('pitch')) G.cam.pitch = +q.get('pitch'); if (q.has('dist')) { G.cam.want = +q.get('dist'); G.cam.max = 400; }

  let last = performance.now(), slow = 0, fast = 0, fps = 60, env = G.env = daylight(G.hour), envH = G.hour;
  const step = (dt) => {
    G.dt = dt; G.time += dt; G.input.begin();
    if (G.takeover) { if (!G.paused) G.takeover.update(dt); if (G.takeover && G.takeover.camera) G.takeover.camera(E.cam, dt); G.emit('ui', dt); }
    else {
      if (G.clock && !G.paused && !q.has('shot')) G.hour = (G.hour + dt * 24 / G.dayLength) % 24;
      if (!G.paused) G.emit('update', dt); G.emit('late', dt); interact(); G.emit('ui', dt);
    }
    G.input.end();
  };
  const draw = (dt) => { const T = G.takeover, away = !T && G.cam && G.cam.override && !G.cam.near, f = T ? T.focus || E.cam.target : away ? E.cam.target : [G.player.x, G.player.y, G.player.z]; E.fx.look = away; if (Math.abs(envH - G.hour) > .01) { env = daylight(G.hour); envH = G.hour; } G.env = env; E.render(T ? T.scene : scene, env, f, dt); };
  let cur = null; function interact() {
    const P = G.player; let b = null, bd = 1e9; if (!G.paused && G.playing && P.control && !P.vehicle && !G.games.active) for (const i of G.interacts) { if (i.off || (i.when && !i.when())) continue; const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < i.r && Math.abs(i.y - P.y) < 3 && d < bd) { b = i; bd = d; } }
    if (b !== cur) { cur = b; G.ui.prompt(b ? b.label : null); } if (cur && G.input.pressed('use')) { const c = cur; G.audio.play('click'); c.use(c); }
  }
  G.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(dt); draw(dt); };       // for tests: run n frames by hand
  G.start = () => { if (G.playing) return; G.playing = true; G.emit('start'); };
  G.emit('ready'); document.documentElement.classList.add('ready'); if (q.has('skip')) G.start();
  function frame(now) {
    requestAnimationFrame(frame); const real = Math.max(0, (now - last) / 1000); last = now; if (G.manual || document.hidden) return; const dt = Math.min(.05, real); step(dt); draw(dt);
    // keep it smooth: drop the resolution a notch when frames are late, take it back when they aren't
    fps = damp(fps, 1 / Math.max(real, .001), 1.5, Math.min(real, .1)); G.fps = fps; if (G.time > 4 && !q.has('shot')) { slow = fps < 42 ? slow + real : 0; fast = fps > 57 ? fast + real : 0; if (slow > 2) { slow = 0; if (E.ratio > .78) E.ratio -= .12; else if (E.tier === 'high') { E.tier = 'medium'; E.ratio = 1; } else if (E.tier === 'medium') { E.tier = 'low'; E.ratio = .9; } else if (E.ratio > .5) E.ratio = Math.max(.5, E.ratio - .15); } else if (fast > 12 && E.ratio < (low ? .75 : 1)) { E.ratio = Math.min(1, E.ratio + .1); fast = 0; } }
  }
  requestAnimationFrame(frame);
}
