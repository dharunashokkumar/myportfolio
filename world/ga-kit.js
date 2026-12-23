/* ga-kit.js: what the three arcade games share. one pool of particles, floating words, screen shake,
   and the frame around a game: intro, play, result, again, leave. */
import { daylight, hex, clamp, lerp, damp } from './engine.js';

export const C = { cream: '#f6f1e6', ink: '#3b3835', blue: '#9CCDE8', peach: '#F6BD78', yellow: '#F7DD72', green: '#B7DFA4', purple: '#CDB6EC', grey: '#D1D1D1',
  blueD: '#6f9fba', peachD: '#cf9553', yellowD: '#cdb14d', greenD: '#86b075', purpleD: '#9d86bd', greyD: '#9b9b98', wood: '#c79a6b', card: '#cf9f68', stone: '#bdb8ae', roof: '#c98f7d', red: '#d98f83' };
export const PASTEL = [C.blue, C.peach, C.yellow, C.green, C.purple];

// ---- moods: a day hour from the engine, with some colours replaced ----------------------------
const lin = (h) => hex(h).map((v) => Math.pow(v, 2.2)), sc = (v, s) => v.map((q) => q * s);
export function mood(hour, o = {}) {
  const e = daylight(hour); for (const k of ['top', 'fog', 'fogs']) if (o[k]) e[k] = lin(o[k]);
  if (o.sun) e.sunc = sc(lin(o.sun), o.sunp ?? 1); if (o.amb) e.amb = sc(lin(o.amb), o.ambp ?? .75); if (o.gnd) e.gnd = sc(lin(o.gnd), o.gndp ?? .65);
  if (o.dir) { const l = Math.hypot(...o.dir); e.sun = o.dir.map((v) => v / l); } for (const k of ['night', 'fogd']) if (o[k] !== undefined) e[k] = o[k]; return e;
}
const TRI = ['sun', 'top', 'fog', 'fogs', 'sunc', 'orb', 'amb', 'gnd'];
export function blend(out, a, b, t) { for (const k of TRI) { const q = out[k] || (out[k] = [0, 0, 0]); for (let i = 0; i < 3; i++) q[i] = lerp(a[k][i], b[k][i], t); } out.night = lerp(a.night, b.night, t); out.fogd = lerp(a.fogd, b.fogd, t); return out; }

// ---- easing --------------------------------------------------------------------------------------
export const ease = { out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t * t, io: (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- particles: little boxes, one group, never allocated while playing -----------------------------
export function particles(G, scene, n = 130) {
  const g = new G.Group(), ps = []; let at = 0; scene.add(g);
  for (let i = 0; i < n; i++) { const p = { q: g.box(1, 1, 1, '#ffffff', 0, 0, 0, { ink: 0 }), t: 0, l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s: .1, w: 0, dr: 0, fl: null }; p.q.visible = false; ps.push(p); }
  const pick = (c) => Array.isArray(c) ? c[Math.random() * c.length | 0] : c, r = () => Math.random() * 2 - 1;
  return {
    /* burst({x,y,z, n, c, v speed, up, g gravity, life, size, spread, box:[w,h,d], e, floor}) */
    burst(o) {
      const k = Math.ceil((o.n || 10) * (G.low ? .6 : 1));
      for (let i = 0; i < k; i++) {
        const p = ps[at]; at = (at + 1) % n; const b = o.box || [0, 0, 0], v = o.v ?? 3; let dx = r(), dy = r(), dz = r(); const l = Math.hypot(dx, dy, dz) || 1, m = v * (.4 + Math.random() * .6) / l;
        p.x = o.x + r() * b[0] / 2; p.y = o.y + r() * b[1] / 2; p.z = o.z + r() * b[2] / 2; p.vx = dx * m + (o.vx || 0); p.vy = dy * m + (o.up || 0); p.vz = dz * m + (o.vz || 0);
        p.g = o.g ?? 9; p.l = p.t = (o.life || .7) * (.6 + Math.random() * .6); p.s = (o.size || .14) * (.6 + Math.random() * .8); p.w = r() * 9; p.dr = o.drag || 0; p.fl = o.floor ?? null;
        p.q.visible = true; p.q.set({ c: pick(o.c || C.cream), e: o.e || 0, w: p.s, h: p.s, d: p.s, x: p.x, y: p.y, z: p.z });
      }
    },
    puff(x, y, z, n = 7, c = ['#efe8da', '#ded6c8']) { this.burst({ x, y, z, n, c, v: 2.2, up: .8, g: -.4, life: .5, size: .22, drag: 4, box: [.6, .1, .6] }); },
    update(dt) {
      for (const p of ps) {
        if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) { p.q.visible = false; continue; }
        p.vy -= p.g * dt; if (p.dr) { const k = Math.exp(-p.dr * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.fl !== null && p.y < p.fl + p.s / 2) { p.y = p.fl + p.s / 2; p.vy *= -.45; p.vx *= .6; p.vz *= .6; }
        const s = p.s * Math.min(1, p.t / p.l * 2.2), q = p.q; q.x = p.x; q.y = p.y; q.z = p.z; q.w = q.h = q.d = s; q.rx += p.w * dt; q.ry += p.w * dt; q.dirty = true;
      }
    },
    clear() { for (const p of ps) { p.t = 0; p.q.visible = false; } }
  };
}

// ---- words that float up from a point in the scene. plain dom, a pool of eight ---------------------
function words(G) {
  const box = document.createElement('div'), pool = []; box.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 8; i++) { const e = document.createElement('span'); e.style.cssText = 'position:absolute;left:0;top:0;font:900 20px Merriweather,Georgia,serif;white-space:nowrap;text-transform:lowercase;color:#3b3835;-webkit-text-stroke:5px #f6f1e6;paint-order:stroke fill;will-change:transform;display:none'; box.append(e); pool.push({ e, t: 0 }); }
  let at = 0;
  return {
    show() { document.getElementById('ui').prepend(box); }, hide() { box.remove(); for (const p of pool) { p.t = 0; p.e.style.display = 'none'; } },
    pop(x, y, z, text, size = 22, life = .9) { const p = pool[at]; at = (at + 1) % 8; p.x = x; p.y = y; p.z = z; p.t = p.l = life; p.e.textContent = text; p.e.style.fontSize = size + 'px'; p.e.style.display = ''; },
    update(dt) { for (const p of pool) { if (p.t <= 0) continue; p.t -= dt; const s = G.E.project(p.x, p.y, p.z); if (p.t <= 0 || !s) { p.t = 0; p.e.style.display = 'none'; continue; } const k = 1 - p.t / p.l, q = k < .18 ? ease.back(k / .18) : 1; p.e.style.transform = `translate(${s.x.toFixed(1)}px,${(s.y - ease.out(k) * 46).toFixed(1)}px) translate(-50%,-50%) scale(${q.toFixed(2)})`; p.e.style.opacity = Math.min(1, p.t / p.l * 3).toFixed(2); } }
  };
}

/* defineGame(G, { id, title, blurb, x, z, how(touch), lower, fmt, buttons, build(kit) })
   build runs once, on the first start, and returns { scene, focus, reset(), go(), update(dt), camera(cam, dt), leave() }.
   kit: tap() one press of jump/use/click, fx, pop, stat, shake, over({title, score, lines, wait}) */
export function defineGame(G, d) {
  let game = null, state = 'off', wait = 0, idle = 0, result = null, taps = 0, shk = 0; const cv = G.E.canvas, off = [], stats = {}, W = words(G), fmt = d.fmt || String;
  const listen = (t, f, o) => { cv.addEventListener(t, f, o); off.push(() => cv.removeEventListener(t, f, o)); };
  const kit = {
    G, C, fx: null, get playing() { return state === 'play'; },
    tap() { const t = taps > 0; taps = 0; const a = G.input.eat('jump'), b = G.input.eat('use'); return t || a || b; },
    clearTap() { taps = 0; }, listen, pop: W.pop,
    stat(id, label, v) { v = String(v); if (stats[id] !== v) { stats[id] = v; G.ui.stat(id, label, v); } },
    shake(v) { shk = Math.max(shk, G.reduced ? v * .25 : v); }, sound: (n, v, p) => G.audio.play(n, { v: v ?? 1, p: p ?? 1 }),
    over(r) { if (state !== 'play') return; state = 'over'; result = r; wait = r.wait ?? 1.1; }
  };
  const mine = () => G.games.active === reg, leave = () => { if (mine()) G.games.stop(); };
  function play() { for (const k in stats) delete stats[k]; G.ui.clearStats(); kit.fx.clear(); game.reset(); taps = 0; state = 'play'; result = null; game.go(); }
  function finish() {
    state = 'result'; idle = 0; const b = G.games.best(d.id, result.score, !d.lower); kit.sound(b.fresh ? 'fanfare' : result.won ? 'win' : 'lose', .8);
    G.ui.result({ title: result.title, score: fmt(result.score), best: fmt(b.best), fresh: b.fresh, lines: result.lines || [], again: () => { if (mine()) play(); }, done: leave });
  }
  const reg = G.games.register({
    from(l) { kit.from = l; }, id: d.id, title: d.title, blurb: d.blurb, x: d.x, z: d.z,
    start() {
      if (!game) { const s = { fx: null }; game = d.build(kit); if (G.q.has('shot')) G.gaDebug = { ...G.gaDebug, [d.id]: game.debug }; kit.fx = kit.fx || particles(G, game.scene, s.n); }
      state = 'intro'; idle = 0; shk = 0; game.reset(); W.show(); listen('pointerdown', () => { taps++; }); if (game.enter) game.enter();
      G.takeover = { scene: game.scene, focus: game.focus,
        update(dt) {
          if (G.input.eat('back')) { leave(); return; }
          if (state === 'intro' || state === 'result') { idle += dt; if (idle > .4 && !G.ui.isOpen()) leave(); else if (game.idle) game.idle(dt); return; }      // closed some other way
          game.update(dt); kit.fx.update(dt); if (state === 'over' && (wait -= dt) <= 0) finish();
        },
        camera(cam, dt) { game.camera(cam, G.paused ? 0 : dt); if (shk > .002) { for (let i = 0; i < 3; i++) { const q = (Math.random() - .5) * shk; cam.pos[i] += q; cam.target[i] += q * .6; } shk = damp(shk, 0, 8, dt); } W.update(dt); taps = Math.min(taps, 1); }
      };
      G.ui.prompt(null); G.ui.buttons(d.buttons || []); G.audio.music('arcade'); const best = G.games.best(d.id);
      G.ui.intro({ title: d.title, blurb: d.blurb, how: d.how(G.touch), best: best === null ? null : fmt(best), start: () => { if (mine()) play(); }, cancel: leave });
    },
    stop() {
      state = 'off'; for (const f of off.splice(0)) f(); if (game && game.leave) game.leave(); W.hide(); kit.fx.clear(); for (const k in stats) delete stats[k];
      G.takeover = null; G.ui.buttons(); G.ui.big(''); G.audio.engine(null); G.audio.music('island'); G.E.cam.roll = 0; G.E.cam.near = .1; G.E.cam.far = 1500; G.cam.snap = true;
      if (kit.from) { G.ui.prompt(kit.from); kit.from = null; }                                       // main.js only sends the prompt again when the spot changes
    }
  });
  return reg;
}
