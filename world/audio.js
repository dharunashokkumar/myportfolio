/* audio.js: every sound on the island. the short ones, the engine and the music are made on the spot with webaudio;
   birds, sea, wind, steps and knocks are real recordings from snd/ (all public domain or cc0, listed in snd/README.md).
   the recordings arrive after the title screen is up, and until then, or if one never comes, the made one plays instead.
   nothing here may throw: a browser without sound just gets a quiet island. */
export default function install(G) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = (a) => a[Math.random() * a.length | 0], hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const safe = (f) => (...a) => { try { return f(...a); } catch (e) { return undefined; } };
  let C = null, B = {}, dead = false, muted = !!G.save.get('muted', false), volume = clamp(num(G.save.get('volume', .8), .8), 0, 1);
  let white, soft, voices = [], lastAt = {}, end = 0, off = 0, asked = -1e9, hush = 0;

  /* ---- the desk: buses, a small wooden room, a wide valley, a gentle compressor and a limiter ---- */
  function echo(sec, pow, dull, pre = 0) {
    const rate = C.sampleRate, b = C.createBuffer(2, rate * sec | 0, rate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), p = pre * rate * (1 + c * .13) | 0; let y = 0; for (let i = p; i < d.length; i++) { const k = (i - p) / (d.length - p); y += ((Math.random() * 2 - 1) - y) * (dull[0] + (dull[1] - dull[0]) * k); d[i] = y * Math.pow(1 - k, pow); } }
    const v = C.createConvolver(); v.buffer = b; return v;
  }
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { dead = true; return; }
    C = new AC({ latencyHint: 'interactive' }); const rate = C.sampleRate;
    white = C.createBuffer(1, rate * 2, rate); soft = C.createBuffer(1, rate * 5, rate);
    const w = white.getChannelData(0), s = soft.getChannelData(0); let b = 0;
    for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    for (let i = 0; i < s.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .12; s[i] = b; }
    for (let i = 0, n = rate * .4 | 0; i < n; i++) { const k = i / n, j = s.length - n + i; s[j] = s[j] * Math.sqrt(1 - k) + s[i] * Math.sqrt(k); }     // hide the loop point
    soft.loopFrom = .4;
    B.master = gain(muted ? 0 : volume); const comp = C.createDynamicsCompressor(); set(comp.threshold, -15); set(comp.knee, 16); set(comp.ratio, 3.2); set(comp.attack, .006); set(comp.release, .22);
    const lim = C.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .55 ? a : .55 + .37 * Math.tanh((a - .55) / .37)); } lim.curve = curve;
    B.master.connect(comp); comp.connect(lim); lim.connect(C.destination);
    B.room = echo(1.4, 3.2, [.5, .1]); B.room.connect(gain(.5, B.master)); B.hall = echo(G.low ? 1.8 : 3.6, 2.6, [.42, .04], .018); B.hall.connect(gain(.8, B.master));
    B.fx = gain(1, B.master); B.fx.connect(gain(.1, B.room));
    B.music = gain(BAND, B.master); B.music.connect(gain(.3, B.hall));
    B.air = filt('lowpass', 19000, .3, B.master);               // the outside. it goes dull behind a menu
    B.amb = gain(0, B.air); B.car = gain(1, B.air);
    ambience(); if (want) music(want);
    setInterval(tick, 60);
  }
  const set = (p, v) => { p.value = v; }, ease = (p, v, k = .1) => p.setTargetAtTime(v, C.currentTime, k);
  function gain(v, to) { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function filt(type, f, q, to) { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
  function pan(v, to) { if (!C.createStereoPanner) return gain(1, to); const p = C.createStereoPanner(); p.pan.value = clamp(v, -1, 1); p.connect(to); return p; }

  /* ---- the recordings. several takes share a file, one every `slot` seconds; loops run on past both ends so the padding in an mp3 never clicks ---- */
  const CLIPS = { blast: { n: 4, slot: 3 }, thunder: { n: 1, slot: 6.4 }, ui: { n: 4, slot: 0.35 }, sea: { loop: 28 }, birds: { loop: 20 }, trees: { loop: 20 }, steps: { n: 16, slot: 0.5 }, calls: { n: 6, slot: 3.6 }, wind: { loop: 14 }, hits: { n: 8, slot: 0.8 }, gulls: { n: 3, slot: 3.4 }, crickets: { loop: 10 }, idle: { loop: 2.48844 }, run: { loop: 2.08347 }, paper: { n: 3, slot: 0.9 }, sheep: { n: 2, slot: 1.8 }, splash: { n: 3, slot: 1.7 }, coin: { n: 1, slot: 1 }, bell: { n: 1, slot: 4.4 }, ship: { n: 1, slot: 4.6 }, clap: { n: 1, slot: 2.9 } }, ORDER = ['blast', 'thunder', 'ui', 'sea', 'birds', 'trees', 'steps', 'calls', 'wind', 'hits', 'gulls', 'crickets', 'idle', 'run', 'paper', 'sheep', 'splash', 'coin', 'bell', 'ship', 'clap'];
  const S = {}, took = {}, wait = {};
  const decode = (raw) => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, r = new O(1, 1, 44100).decodeAudioData(raw, ok, no); if (r && r.catch) r.catch(no); });
  function takes(b, k) {                                        // decoders disagree about where an mp3 starts, so listen for each take
    if (k.loop) return null; const d = b.getChannelData(0), r = b.sampleRate, out = [];
    for (let i = 0; i < k.n; i++) { let j = (i * k.slot + .02) * r | 0; const stop = Math.min(d.length, ((i + 1) * k.slot - .05) * r | 0); while (j < stop && Math.abs(d[j]) < .012) j++; const at = Math.max(0, (j < stop ? j / r : i * k.slot + .08) - .004); out.push([at, Math.max(.05, (i + 1) * k.slot - .03 - at)]); } return out;
  }
  let loading = false;
  const load = safe(() => {
    if (loading || dead || muted || !ORDER.length || (navigator.connection && navigator.connection.saveData)) return; loading = true; const todo = ORDER.slice();
    const next = async () => { const n = todo.shift(); if (!n) return; try { const r = await fetch(new URL('./snd/' + n + '.mp3', import.meta.url)); if (r.ok) { const b = await decode(await r.arrayBuffer()); S[n] = { b, cuts: takes(b, CLIPS[n]) }; (wait[n] || []).forEach((f) => f()); delete wait[n]; } } catch (e) { /* the made one stays */ } return next(); };
    for (let i = 0; i < 3; i++) next();
  });
  // play one take. false when there is no recording (yet), so the caller can make the sound itself
  function clip(o, t, name, { i, v = 1, p = 1, lp, a = 0, cut } = {}) {
    const k = S[name]; if (!k) return false; const list = i || k.cuts.map((_, n) => n); let n = pick(list); if (list.length > 1 && n === took[name]) n = list[(list.indexOf(n) + 1) % list.length]; took[name] = n;
    const s = C.createBufferSource(), e = C.createGain(), [at, d0] = k.cuts[n], d = Math.min(d0, cut || 99); p = clamp(p, .2, 4); s.buffer = k.b; s.playbackRate.value = p;
    if (a) { e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); } else e.gain.setValueAtTime(v, t); if (cut) e.gain.setTargetAtTime(0, t + d * .6 / p, d * .1 / p);
    s.connect(e); e.connect(lp ? filt('lowpass', lp, .5, o) : o); s.start(t, at, d); end = Math.max(end, t + d / p + .03); return true;
  }

  /* ---- three things to make a sound with ---- */
  function shape(g, t, d, v, a) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); g.exponentialRampToValueAtTime(Math.max(v * .001, 1e-5), t + Math.max(d, a + .01)); }
  // an oscillator with an envelope. to: pitch it slides to, lp: a lowpass, hold: stay loud for this long first
  function tone(o, t, f, d, v, { type = 'sine', to, a = .004, lp, slide = d, vib, hold } = {}) {
    const s = C.createOscillator(), e = C.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + slide);
    if (hold) { e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.setValueAtTime(v, t + hold); e.gain.exponentialRampToValueAtTime(v * .001, t + d); } else shape(e.gain, t, d, v, a);
    if (vib) { const l = C.createOscillator(), lg = gain(f * vib[1], s.frequency); l.frequency.value = vib[0]; l.connect(lg); l.start(t); l.stop(t + d + .03); }
    s.connect(e); e.connect(lp ? filt('lowpass', lp, .5, o) : o); s.start(t); s.stop(t + d + .03); end = Math.max(end, t + d + .03); return s;
  }
  // a puff of filtered noise: paper, sand, air, card
  function puff(o, t, f, d, v, { type = 'bandpass', q = 1, to, mid, a = .002, buf = white } = {}) {
    const s = C.createBufferSource(), e = C.createGain(), b = filt(type, f, q, e); s.buffer = buf; s.loop = true;
    b.frequency.setValueAtTime(f, t); if (mid) b.frequency.exponentialRampToValueAtTime(mid, t + d * .4); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    shape(e.gain, t, d, v, a); s.connect(b); e.connect(o); s.start(t, rnd(1.5)); s.stop(t + d + .03); end = Math.max(end, t + d + .03); return e;
  }
  // a wooden bar: the note, its fourth partial two octaves up, and the tap of the stick
  function bar(o, t, f, d, v, tap = .25) { tone(o, t, f, d, v, { a: .003 }); if (f < 2200) tone(o, t, f * 3.93, d * .28, v * .22, { a: .002 }); if (tap) puff(o, t, Math.min(f * 3, 3600), .02, v * tap, { q: 1.4 }); }
  // the same for music: softer, with a little felt
  function felt(o, t, f, d, v) { tone(o, t, f, d, v, { a: .012, type: 'triangle', lp: Math.min(f * 3, 2600) }); tone(o, t, f * 2.003, d * .5, v * .14, { a: .008 }); }
  function kalimba(o, t, f, d, v) { tone(o, t, f, d, v, { a: .004 }); tone(o, t, f * 2, d * .4, v * .16, { a: .004 }); tone(o, t, f * 5.4, .07, v * .1, { a: .002 }); }
  const notes = (o, t, list, gap, d, v, p = 1, f = bar) => list.forEach((n, i) => f(o, t + i * gap, hz(n) * p, d, v));

  /* ---- the effects. each gets (out, time, pitch, options) and is tuned to sit at a similar loudness ---- */
  const FEET = { grass: 0, road: 4, wood: 8, sand: 12 };
  function ground({ y, on } = {}) { if (on in FEET) return on; const P = G.player, T = G.terrain; if (!P || !T) return 'grass'; if (num(y, P.y) - T.height(P.x, P.z) > .22) return 'wood'; if (num(y, 2) < 1.7) return 'sand'; return T.onRoad(P.x, P.z) ? 'road' : 'grass'; }
  function foot(o, t, p, v, q) { const i = FEET[ground(q)]; return clip(o, t, 'steps', { i: [i, i + 1, i + 2, i + 3], v, p }); }
  const FX = {
    jump(o, t, p) { tone(o, t, 215 * p, .17, .34, { to: 450 * p, slide: .12, type: 'triangle', lp: 1400 }); puff(o, t, 700, .06, .22); },
    land(o, t, p) { if (clip(o, t, 'hits', { i: [0, 1], v: .8, p })) { foot(o, t + .01, p * .85, 1); tone(o, t, 90 * p, .14, .35, { to: 48 }); return; } tone(o, t, 135 * p, .17, .6, { to: 58 }); puff(o, t, 480, .09, .5, { type: 'lowpass' }); },
    step(o, t, p, q = {}) {
      const on = ground(q); if (foot(o, t, p, 1, q)) { if (on !== 'wood') tone(o, t, 98 * p, .07, .12, { to: 60 }); return; }
      if (on === 'sand') puff(o, t, 1900 * p, .14, .34, { q: .7, a: .025, to: 1200 });
      else if (on === 'road') { puff(o, t, 1500 * p, .035, .75, { q: 2.5 }); tone(o, t, 210 * p, .05, .26, { to: 130 }); }
      else if (on === 'wood') { bar(o, t, 190 * p, .07, .4, .5); puff(o, t, 420, .05, .4, { type: 'lowpass' }); }
      else { puff(o, t, 780 * p, .08, .5, { q: .8, a: .008, to: 420 }); puff(o, t + .02, 3800 * p, .06, .12, { q: .6, a: .015 }); tone(o, t, 105 * p, .06, .2, { to: 70 }); }
    },
    click(o, t, p) { if (clip(o, t, 'ui', { v: .8, p })) { tone(o, t, 520 * p, .05, .08, { to: 380 * p }); return; } puff(o, t, 2300 * p, .02, .5, { q: 2 }); bar(o, t, 740 * p, .07, .16, 0); },
    open(o, t, p) { if (!clip(o, t, 'paper', { v: .9, p: p * rnd(1.06, .96) })) puff(o, t, 700, .2, .2, { to: 2600, a: .05 }); notes(o, t + .03, [67, 74], .07, .32, .12, p); },
    close(o, t, p) { if (!clip(o, t, 'paper', { v: .7, p: p * rnd(1.26, 1.14) })) puff(o, t, 2200, .17, .18, { to: 500, a: .02 }); notes(o, t, [74, 67], .06, .24, .1, p); },
    coin(o, t, p) { clip(o, t, 'coin', { v: .35, p: p * 1.1 }); bar(o, t, hz(83) * p, .12, .18); bar(o, t + .07, hz(88) * p, .5, .22); },
    packet(o, t, p) { if (!clip(o, t, 'hits', { i: [0, 1], v: .6, p: 1.5 })) puff(o, t, 1100, .05, .4, { q: 1.5 }); clip(o, t + .03, 'paper', { v: .35, p: 1.4 }); notes(o, t + .02, [76, 79, 84], .055, .22, .2, p); tone(o, t, 170, .07, .3, { to: 110 }); },
    hit(o, t, p) { if (clip(o, t, 'hits', { i: [2, 3, 4], v: .9, p })) { clip(o, t, 'hits', { i: [0, 1], v: .5, p }); tone(o, t, 150 * p, .1, .3, { to: 70 }); return; } puff(o, t, 560 * p, .09, .9, { q: .9 }); tone(o, t, 200 * p, .13, .55, { to: 78 }); puff(o, t, 1900, .02, .4, { q: 2 }); },
    thud(o, t, p) { if (clip(o, t, 'hits', { i: [0, 1, 6, 7], v: .9, p: p * .85 })) { tone(o, t, 80 * p, .26, .5, { to: 40 }); return; } tone(o, t, 96 * p, .3, .8, { to: 42 }); puff(o, t, 260, .16, .8, { type: 'lowpass' }); },
    splash(o, t, p) { if (clip(o, t, 'splash', { v: 1, p })) { tone(o, t, 120 * p, .2, .25, { to: 55 }); return; } puff(o, t, 480 * p, .65, .6, { mid: 1900, to: 500, q: .7, a: .03 }); for (let i = 0; i < 6; i++) { const f = rnd(900, 380) * p; tone(o, t + .1 + rnd(.45), f, .07, .1, { to: f * 1.7 }); } },
    honk(o, t, p) {                                             // two horns a third apart behind a grille. slowed down a lot it is a cow
      if (p < .6) { const f = filt('bandpass', 520, 1.1, o); tone(f, t, 282 * p, .95, .7, { type: 'sawtooth', a: .12, hold: .6, to: 189 * p, lp: 900, vib: [5, .012] }); return; }
      const f = filt('peaking', 1900, .9, filt('highpass', 260, .5, o)); f.gain.value = 7; for (const [n, v] of [[392, .3], [494, .26]]) { tone(f, t, n * p, .42, v, { type: 'sawtooth', a: .012, hold: .33, lp: 3600 }); tone(f, t, n * p * 1.006, .42, v * .5, { type: 'square', a: .012, hold: .33, lp: 2600 }); }
    },
    baa(o, t, p) {
      if (clip(o, t, 'sheep', { v: .9, p })) return;
      const am = gain(.62), l = C.createOscillator(), lg = gain(.38, am.gain), d = rnd(.75, .55); l.frequency.value = rnd(10, 7.5); l.connect(lg); l.start(t); l.stop(t + d);
      am.connect(filt('bandpass', 720 * p, 2.2, o)); am.connect(filt('bandpass', 1450 * p, 3, gain(.55, o))); tone(am, t, 265 * p, d, .75, { type: 'sawtooth', a: .06, hold: d * .7, to: 215 * p });
    },
    pop(o, t, p) { if (clip(o, t, 'pop', { v: .8, p })) return; tone(o, t, 330 * p, .08, .5, { to: 980 * p, slide: .06 }); puff(o, t, 1300, .015, .3); },
    tick(o, t, p) { puff(o, t, 3000 * p, .014, .6, { q: 1.6 }); tone(o, t, 1500 * p, .025, .12); },
    go(o, t, p) { notes(o, t, [72, 76, 79, 84], .012, .75, .2, p); puff(o, t, 700, .3, .2, { to: 2600, a: .03 }); tone(o, t, 130 * p, .2, .4, { to: 65 }); },
    win(o, t, p) { notes(o, t, [72, 76, 79, 84], .1, .3, .24, p); notes(o, t + .42, [76, 79, 84, 88], .018, 1, .15, p); },
    lose(o, t, p) { notes(o, t, [67, 66, 65], .2, .32, .25, p, felt); tone(o, t + .6, hz(64) * p, .75, .27, { type: 'triangle', to: hz(59) * p, vib: [5.5, .012], a: .02, lp: 900, hold: .3 }); },
    fall(o, t, p) { tone(o, t, 920 * p, .75, .24, { to: 170 * p, type: 'triangle', vib: [9, .02], a: .02, hold: .55, lp: 1800 }); },
    slide(o, t, p) { const am = gain(.6, o), l = C.createOscillator(); l.type = 'triangle'; l.frequency.value = 31; l.connect(gain(.35, am.gain)); l.start(t); l.stop(t + .42); puff(am, t, 1250 * p, .38, .65, { to: 480 * p, a: .04, q: .9 }); },
    place(o, t, p) { if (clip(o, t, 'hits', { i: [6, 7], v: .8, p: p * 1.15 })) { bar(o, t, 300 * p, .1, .15, .3); return; } bar(o, t, 300 * p, .11, .36, .9); puff(o, t, 620, .06, .5, { type: 'lowpass' }); tone(o, t, 150, .09, .4, { to: 85 }); },
    perfect(o, t, p) { bar(o, t, hz(72) * p, .5, .26); bar(o, t + .035, hz(79) * p, .55, .17, 0); bar(o, t + .07, hz(84) * p, .7, .13, 0); },
    zap(o, t, p) { tone(o, t, 1300 * p, .2, .2, { to: 110 * p, type: 'sawtooth', lp: 1900 }); for (let i = 0; i < 4; i++) puff(o, t + i * .035 + rnd(.015), rnd(3200, 1600), .02, .32, { q: 3 }); },
    power(o, t, p) { for (const [f, v] of [[98, .24], [147, .16], [196, .12]]) tone(o, t, f * p * .5, .95, v, { to: f * p, slide: .5, type: 'sawtooth', a: .08, hold: .55, lp: 620 }); bar(o, t + .5, hz(79) * p, .5, .16); puff(o, t, 1500, .02, .5, { q: 2 }); },
    beep(o, t, p) { tone(o, t, 784 * p, .12, .17, { type: 'square', a: .006, hold: .08, lp: 1500 }); },
    whoosh(o, t, p) { puff(o, t, 320 * p, .45, .75, { mid: 1500 * p, to: 380 * p, a: .16, q: 1.1 }); },
    roll(o, t, p) { const am = gain(.6, o), l = C.createOscillator(); l.frequency.value = 13 * p; l.connect(gain(.4, am.gain)); l.start(t); l.stop(t + .62); puff(am, t, 300 * p, .58, .75, { type: 'lowpass', a: .08 }); tone(am, t, 64 * p, .58, .4, { a: .08 }); },
    strike(o, t, p) { puff(o, t, 480, .14, .8, { q: .7 }); tone(o, t, 120, .2, .5, { to: 50 }); for (let i = 0; i < 11; i++) { const k = Math.pow(i / 11, 1.5) * .5, q = pan(rnd(.6, -.6), o), at = t + k + rnd(.02); if (!clip(q, at, 'hits', { i: [2, 3, 4], v: .55 * (1 - k), p: p * rnd(1.35, .85) })) bar(q, at, rnd(1150, 520) * p, .08, .3 * (1 - k), .8); } },
    crowd(o, t, p) {
      if (clip(o, t, 'clap', { v: 1, p })) return;
      for (const [f, v] of [[520, .5], [950, .4], [1700, .16]]) puff(pan(rnd(.5, -.5), o), t, f * p * .85, 1.5, v, { q: 2.6, a: .3, mid: f * p * 1.15, to: f * p * .9 });
      for (let i = 0; i < 22; i++) puff(pan(rnd(.8, -.8), o), t + .08 + rnd(1.05), rnd(1700, 900), .03, rnd(.3, .1), { q: 1.6 });
    },
    bounce(o, t, p) { tone(o, t, 290 * p, .22, .5, { to: 118 * p, slide: .1 }); tone(o, t + .015, 420 * p, .12, .12, { to: 250 * p, vib: [28, .08] }); puff(o, t, 700, .03, .35); },
    fanfare(o, t, p) {
      const horn = (n, at, d, v) => { tone(o, t + at, hz(n) * p, d, v, { type: 'sawtooth', a: .025, hold: d * .6, lp: 1300 }); tone(o, t + at, hz(n) * p * 1.004, d, v * .7, { type: 'triangle', a: .02, hold: d * .6 }); };
      horn(67, 0, .13, .2); horn(67, .15, .13, .2); horn(67, .3, .13, .2); horn(72, .45, .4, .22); horn(70, .82, .16, .17); horn(74, 1, .16, .18); for (const n of [64, 67, 72, 76]) horn(n, 1.2, .9, .12); notes(o, t + 1.2, [84, 88, 91], .05, .8, .1, p); tone(o, t + 1.2, 130, .25, .4, { to: 60 });
    },

    /* the big ones, for the opening. each is a recording under a made sub and a long valley */
    slam(o, t, p) {
      const hit = clip(o, t, 'blast', { i: [0], v: .75, p: .62 * p }); clip(o, t + .02, 'thunder', { v: .8, p: .8 * p });
      puff(o, t, 2600, .035, .55, { type: 'highpass', q: .5 }); puff(o, t, 900, .16, hit ? .4 : .9, { type: 'lowpass', to: 160 });                       // the crack
      tone(o, t, 150 * p, .16, .7, { to: 48 * p, a: .002 }); tone(o, t, 62 * p, 2.6, .8, { to: 29 * p, a: .004, slide: 1.5 }); tone(o, t, 124 * p, .8, .2, { to: 58 * p, type: 'triangle', lp: 300 });   // the weight
      for (const [f, d] of [[98, 2.4], [146.8, 2], [220.5, 1.4]]) tone(o, t + .01, f * p, d, .035, { type: 'sawtooth', lp: 700, a: .01 });                          // something large ringing
      if (!hit) puff(o, t + .03, 210, 2.6, .5, { type: 'lowpass', to: 60, buf: soft, a: .02 });
    },
    slam2(o, t, p) {
      const hit = clip(o, t, 'blast', { i: [1], v: .6, p: .8 * p }); puff(o, t, 3200, .025, .4, { type: 'highpass', q: .5 }); puff(o, t, 1100, .12, hit ? .3 : .75, { type: 'lowpass', to: 220 });
      tone(o, t, 175 * p, .12, .55, { to: 60 * p, a: .002 }); tone(o, t, 74 * p, 1.5, .6, { to: 36 * p, a: .004, slide: .9 }); for (const f of [146.8, 220.5]) tone(o, t + .01, f * p, 1.3, .03, { type: 'sawtooth', lp: 900, a: .01 });
    },
    riser(o, t, p, { d } = {}) {                                // 2.2 s in all. it peaks where the opening cuts to the island, then lets go
      const L = clamp(num(d, 2.2), .4, 8), k = L * .8, e = gain(0, o); e.gain.setValueAtTime(.0008, t); e.gain.exponentialRampToValueAtTime(1, t + k); e.gain.setTargetAtTime(0, t + k, .07);
      puff(e, t, 260 * p, L, .5, { q: 1.6, mid: 900 * p, to: 5200 * p, a: k * .9 }); for (const [f, v] of [[73.4, .2], [110, .14], [146.8, .1], [220.7, .06]]) tone(e, t, f * p, L, v, { type: 'sawtooth', to: f * p * 2.02, slide: k, a: k * .6, hold: k, lp: 1500 });
      for (let at = 0; at < k - .04; at += .3 * Math.pow(1 - at / k, .8) + .035) tone(e, t + at, 58, .09, .5, { to: 40 });                                            // a drum that can't wait
    },
    warp(o, t, p) {                                             // stars going past both ears
      puff(o, t, 180 * p, 2, .55, { q: .8, mid: 1700 * p, to: 4200 * p, a: 1.2 }); puff(o, t + .3, 90, 1.8, .7, { type: 'lowpass', to: 320, a: 1.1, buf: soft });
      for (let i = 0; i < 22; i++) { const at = Math.pow(rnd(), .6) * 1.65, f = rnd(3400, 900) * p, s = rnd() < .5 ? -1 : 1; puff(pan(s * rnd(1, .4), o), t + at, f * 1.5, .16, .1 + at * .16, { q: 5, to: f * .45, a: .05 }); if (i % 3 === 0) tone(pan(-s * rnd(.9, .3), o), t + at, f * 1.4, .3, .018, { to: f * .6, a: .06 }); }
    },
    boom(o, t, p) {
      clip(o, t, 'thunder', { v: .4, p: .62 * p, lp: 240, a: .12, cut: 1.6 }); tone(o, t, 58 * p, 2.2, .62, { to: 33 * p, a: .09, slide: 1.4 }); tone(o, t, 87 * p, 1.1, .16, { to: 50 * p, a: .07, type: 'triangle', lp: 260 }); puff(o, t, 170 * p, 1.7, .5, { type: 'lowpass', to: 70, a: .14, buf: soft });
    },
    whooshbig(o, t, p) {                                        // up through the cloud for .85 s, then all the way down
      const side = pan(-.5, o); if (side.pan) { side.pan.setValueAtTime(-.5, t); side.pan.linearRampToValueAtTime(.55, t + 1.1); side.pan.linearRampToValueAtTime(0, t + 3); }
      puff(side, t, 220 * p, 1.15, .75, { q: .9, mid: 900 * p, to: 2300 * p, a: .8 }); puff(side, t + .7, 2600 * p, 2.7, .62, { q: .7, mid: 900 * p, to: 210 * p, a: .4 });
      puff(o, t, 120, 3.3, .8, { type: 'lowpass', mid: 420, to: 90, a: .9, buf: soft }); tone(o, t + .5, 96 * p, 2.6, .22, { to: 42 * p, a: .5 });
    },
    firework(o, t, p, { d } = {}) {                             // d 0 is overhead, 1 is across the bay: later and duller
      d = clamp(num(d, .3), 0, 1); const far = filt('lowpass', 15000 * Math.pow(.05, d), .4, o), up = rnd(1.15, .85), at = t + up + d * .55;
      tone(far, t, 620 * p, up, .05 * (1 - d * .7), { to: 1900 * p, a: .15, vib: [17, .012] }); puff(far, t, 1500 * p, up, .11 * (1 - d * .7), { q: 1.2, to: 3400 * p, a: .2 });
      if (!clip(far, at, 'blast', { v: 1, p: p * rnd(1.08, .92) })) { puff(far, at, 1600, .06, .8, { type: 'lowpass' }); puff(far, at, 420, 1.1, .7, { type: 'lowpass', to: 90 }); tone(far, at, 110, .5, .7, { to: 38 }); }
      for (let i = 0; i < 16; i++) puff(pan(rnd(.7, -.7), far), at + .18 + Math.pow(rnd(), 1.4) * 1.2, rnd(5200, 2200), .03, rnd(.13, .04), { q: 1.5 });                                  // crackle coming down
    },
    sparkle(o, t, p) { for (let i = 0; i < 7; i++) kalimba(pan(rnd(.7, -.7), o), t + i * .055 + rnd(.03), hz(pick([84, 86, 88, 91, 93, 96, 98])) * p, rnd(.9, .5), rnd(.075, .035)); puff(o, t, 6500, .5, .05, { q: .8, a: .1 }); },
    bird(o, t, p) { if (!clip(o, t, 'calls', { v: 1, p })) chirp(o, t, .22, p); },
    gull(o, t, p) {
      if (clip(o, t, 'gulls', { v: 1, p })) return; const f = filt('bandpass', 1500, 1.1, o); let at = t;
      for (let i = 0, n = 3 + rnd(3) | 0; i < n; i++) { const h = rnd(1.08, .94) * p, L = i ? .22 : .5; tone(f, at, 720 * h, .06, .3, { type: 'sawtooth', to: 1180 * h, a: .02 }); tone(f, at + .05, 1180 * h, L, .42, { type: 'sawtooth', to: 780 * h, a: .02, lp: 3200, hold: L * .4 }); at += L + .07; }
    },
    door(o, t, p) {                                             // latch, then the thump of a heavy panel on rubber
      clip(o, t, 'ui', { v: .3, p: .7 * p }); const at = t + .05; if (!clip(o, at, 'hits', { i: [6, 7], v: .9, p: .62 * p, lp: 1500 })) { puff(o, t, 2100, .02, .3, { q: 2 }); puff(o, at, 520 * p, .1, .8, { type: 'lowpass', to: 180 }); } tone(o, at, 118 * p, .16, .6, { to: 52 * p }); puff(o, at + .07, 1700, .03, .12, { q: 2 });
    },
    skid(o, t, p) {                                             // rubber sings a little off key and shakes
      const f = filt('bandpass', 1250 * p, 1.4, o), L = rnd(.75, .55); for (const [n, v] of [[820, .2], [1090, .16], [1630, .07]]) { const s = tone(f, t, n * p * rnd(1.03, .97), L, v, { type: 'sawtooth', to: n * p * .8, a: .04, hold: L * .55 }), j = C.createBufferSource(); j.buffer = white; j.loop = true; j.connect(filt('lowpass', 90, .5, gain(520 * p, s.frequency))); j.start(t, rnd(1.5)); j.stop(t + L); }
      puff(o, t, 2100 * p, L, .34, { q: .8, to: 1300 * p, a: .03 }); puff(o, t, 420 * p, L * .9, .3, { type: 'lowpass', a: .03 });
    },
    bell(o, t, p) { if (clip(o, t, 'bell', { v: .9, p })) return; for (const [r, d, v] of [[.5, 3.2, .16], [1, 2.6, .24], [1.19, 1.9, .13], [1.5, 1.5, .1], [2, 1.2, .12], [2.74, .7, .07], [4.1, .35, .05]]) tone(o, t, 523 * r * p, d, v, { a: .003 }); puff(o, t, 3000, .02, .3, { q: 1.5 }); },
    clang(o, t, p) { if (clip(o, t, 'hits', { i: [5], v: .9, p })) return; for (const [f, d, v] of [[412, .7, .2], [963, .5, .14], [1530, .35, .1], [2710, .2, .06]]) tone(o, t, f * p, d, v, { a: .002 }); puff(o, t, 2400, .03, .5, { q: 1.5 }); },
    foghorn(o, t, p) { if (clip(o, t, 'ship', { v: 1, p })) return; for (const [f, v] of [[87.3, .4], [131, .2], [174.6, .12]]) tone(o, t, f * p, 2.6, v, { type: 'sawtooth', a: .18, hold: 2, lp: 520 }); }
  };
  const TRIM = { jump: 1.3, step: 1.15, click: 1.5, tick: 1.8, slide: 1.7, zap: 1.7, pop: 1.5, hit: 1.3, place: 1.4, splash: .95, crowd: 1.1, bounce: 1.2, honk: .42, whooshbig: .65, bell: 1.2, gull: .75, foghorn: .5, boom: .8, bird: .55, baa: .65, door: .85, power: .5, lose: .55, fall: .55, win: .75, fanfare: .62, roll: .6, go: .8, open: .9 },
    BAND = .5, GAP = { step: .09, roll: .16, crowd: .5, slide: .1, tick: .02, beep: .03, honk: .12, baa: .15, strike: .12, splash: .12, land: .08, skid: .3, bird: .1, gull: .2, door: .1 }, FIXED = { perfect: 1, coin: 1, win: 1, lose: 1, go: 1, fanfare: 1, beep: 1, packet: 1, open: 1, close: 1, slam: 1, slam2: 1, riser: 1, warp: 1, boom: 1, bell: 1, foghorn: 1 };
  const BIG = { win: 1.4, lose: 1.3, fanfare: 2.2, go: .6, slam: 3, slam2: 2, riser: 1.8, warp: 1.6 }, WET = { slam: .5, slam2: .42, boom: .3, riser: .16, warp: .2, whooshbig: .2, firework: .4, sparkle: .35, bell: .3, gull: .22, bird: .2, foghorn: .5, splash: .08, crowd: .1, fanfare: .1 };
  // how something at x,z sounds from the camera: which ear, how loud
  function heard(x, z) { const c = G.E && G.E.cam, P = G.player; if (!c && !P) return [0, 1]; const ex = c ? c.pos[0] : P.x, ez = c ? c.pos[2] : P.z, fx = c ? c.target[0] - ex : 0, fz = c ? c.target[2] - ez : -1, f = Math.hypot(fx, fz) || 1, dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz); return [d < .5 ? 0 : clamp((dx * -fz + dz * fx) / f / d, -1, 1) * .8 * clamp(d / 6, 0, 1), d > 110 ? 0 : 1 / (1 + Math.pow(d / 16, 1.6))]; }
  const awake = () => C && (C.state === 'running' || performance.now() - asked < 900);
  const play = safe((name, o) => {
    if (!awake() || muted || document.hidden) return; if (!Object.prototype.hasOwnProperty.call(FX, name)) name = 'click';
    o = o && typeof o === 'object' ? o : {}; const now = C.currentTime, at = typeof o.x === 'number' && typeof o.z === 'number' ? heard(o.x, o.z) : null, big = BIG[name], v = clamp(num(o.v, 1), 0, 1) * (at ? at[1] : 1) * (FIXED[name] ? 1 : rnd(1.06, .9)); if (v < .01) return;
    if (now - num(lastAt[name], -9) < (GAP[name] || .035)) return; if (voices.length >= 24) sweep(now); if (voices.length >= (big ? 30 : 24)) return; lastAt[name] = now;
    const p = clamp(num(o.p, 1), .25, 4) * (FIXED[name] ? 1 : rnd(1.05, .95)), out = gain(v * num(TRIM[name], 1), at ? pan(at[0], B.fx) : B.fx); if (WET[name]) out.connect(gain(WET[name], B.hall)); end = now; FX[name](out, now + .004, p, o); voices.push({ out, end });
    if (name === 'riser' || name === 'warp') hush = now + 1.7; if (name === 'slam') { hush = now + 1.9; setTimeout(() => { if (!want) music('island'); }, 2400); }                          // the island holds its breath
    if (big) { const g = B.music.gain; g.cancelScheduledValues(now); g.setTargetAtTime(BAND * .35, now, .05); g.setTargetAtTime(BAND, now + big, .5); }       // the band steps back for the big moments
  });
  function sweep(now) { voices = voices.filter((s) => { if (s.end > now) return true; s.out.disconnect(); return false; }); }

  /* ---- the island itself. each layer starts as made noise and hands over to its recording when that has arrived ---- */
  let A = null, near = 0, sx = 0, sz = 0, look = 0, bird = 2, cricket = 1, gull = 6, horn = 40;
  function ambience() {
    const loop = (buf, to) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; if (buf.loopFrom) { s.loopStart = buf.loopFrom; s.loopEnd = buf.duration; } s.connect(to); s.start(0, rnd(1)); return s; };
    const layer = (name, made) => {
      const side = pan(0, B.amb), g = gain(0, side), syn = gain(1, g), l = { g: g.gain, side, src: made ? made(syn) : [], real: false };
      const swap = safe(() => {
        const k = CLIPS[name], rec = gain(0, g); l.real = true;
        for (const w of [-.75, .75]) { const s = C.createBufferSource(); s.buffer = S[name].b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + k.loop; s.playbackRate.value = w < 0 ? 1 : .985; s.connect(pan(w, rec)); s.start(0, .15 + (w < 0 ? 0 : .47) * k.loop); }           // the same tape twice, far apart, is wide
        ease(rec.gain, .75, .8); ease(syn.gain, 0, .8); setTimeout(safe(() => { for (const s of l.src) s.stop(); syn.disconnect(); }), 5000);
      });
      if (S[name]) swap(); else (wait[name] || (wait[name] = [])).push(swap); return l;
    };
    A = { life: gain(1, B.amb) }; A.life.connect(gain(.35, B.hall));
    A.wind = layer('wind', (to) => { A.windF = filt('bandpass', 380, .6, gain(.8, to)); return [loop(soft, A.windF)]; });
    A.trees = layer('trees', (to) => [loop(white, filt('bandpass', 2600, .4, filt('lowpass', 5200, .3, gain(.1, to))))]);
    A.sea = layer('sea', (to) => { A.swell = gain(.6, to); A.hiss = gain(.05, to); return [loop(soft, filt('lowpass', 520, .3, A.swell)), loop(white, filt('bandpass', 1500, .5, A.hiss))]; });
    A.birds = layer('birds'); A.crickets = layer('crickets');
  }
  // 1 in the water, 0 far inland, and which way the water is
  function shore(x, z) { const H = G.terrain.height; if (H(x, z) < .1) { sx = sz = 0; return 1; } for (const r of [5, 11, 18, 27, 38, 52]) { let n = 0, dx = 0, dz = 0; for (let i = 0; i < 8; i++) { const c = Math.cos(i * .785), s = Math.sin(i * .785); if (H(x + c * r, z + s * r) < 0) { n++; dx += c; dz += s; } } if (n) { sx = dx / n; sz = dz / n; return 1 - r / 58; } } return 0; }
  function world(now) {
    const P = G.player, behind = G.playing && G.paused; ease(B.air.frequency, behind ? 750 : 19000, .15); if (!P || !G.terrain) return;
    const cam = !G.playing && G.E && G.E.cam, x = clamp(cam ? cam.pos[0] : P.x, -150, 150), z = clamp(cam ? cam.pos[2] : P.z, -150, 150), y = cam ? cam.pos[1] : P.y; if (now > look) { look = now + .5; near += (shore(x, z) - near) * .6; }
    const h = num(G.hour, 12), day = clamp(Math.min(h - 4.8, 19.4 - h), 0, 1), dawn = clamp(1 - Math.abs(h - 6.6) / 2, 0, 1), away = !!G.takeover, gust = .62 + .38 * Math.sin(now * .37) * Math.sin(now * .23 + 1);
    const wood = clamp(1.25 - Math.hypot(x - 76, z + 76) / 44, 0, 1), peak = clamp(1.2 - Math.hypot(x + 76, z + 76) / 34, 0, 1) * clamp((y - 2) / 11, 0, 1), high = Math.max(peak, clamp((y - 6) / 30, 0, .8));
    ease(B.amb.gain, now < hush ? 0 : away ? .1 : (G.playing ? 1 : .7) * (behind ? .6 : 1), now < hush ? .12 : .5);
    ease(A.wind.g, (.05 + high * .5) * gust, .6); ease(A.windF.frequency, 300 + high * 420 + gust * 160, .6); ease(A.trees.g, (.08 + wood * .27) * (.45 + .55 * gust) * (1 - high * .5), .7);
    const w = Math.pow(.5 + .5 * Math.sin(now * .72 + Math.sin(now * .19) * 1.4), 2); ease(A.sea.g, near * near * .42 + near * .03, .5); ease(A.swell.gain, .25 + .7 * w, .35); ease(A.hiss.gain, .015 + .085 * w * w, .45);
    if (A.sea.side.pan && G.E && G.E.cam) ease(A.sea.side.pan, sx || sz ? heard(G.E.cam.pos[0] + sx * 30, G.E.cam.pos[2] + sz * 30)[0] * .7 : 0, .4);
    ease(A.birds.g, day * (.12 + wood * .21) * (1 + dawn * .7) * (1 - near * .5) * (1 - high * .6), .8); ease(A.crickets.g, (1 - day) * .15 * (1 - near * .55) * (1 - high * .6), .8);
    if (away || now < hush) return;
    const far = (v) => gain(v, pan(rnd(.95, -.95), A.life));
    if (now > bird) { bird = now + (wood > .3 ? rnd(7, 2.5) : rnd(16, 6)) * (dawn > .4 ? .6 : 1); if (day > .3) { const o = far(rnd(.22, .08) * (1 - near * .4)), p = rnd(1.08, .94); if (!clip(o, now + .03, 'calls', { p, lp: rnd(9000, 4000) })) chirp(o, now + .03, .16, p); } }
    if (now > gull) { gull = now + rnd(24, 9); if (day > .2 && near > .3) FX.gull(filt('lowpass', rnd(5000, 2200), .4, far(rnd(.13, .05) * near)), now + .03, rnd(1.06, .94)); }
    if (now > horn) { horn = now + rnd(190, 90); if (x < -40 && near > .4) FX.foghorn(filt('lowpass', 700, .4, far(.12)), now + .03, rnd(1, .94)); }                                             // a ship somewhere past the harbour
    if (!A.crickets.real && now > cricket) { cricket = now + rnd(1.25, .75); if (day < .3 && near < .9) { const o = far(1), f = rnd(4300, 3900), v = rnd(.03, .012) * (1 - day); for (let i = 0; i < 3; i++) tone(o, now + .02 + i * .052, f, .04, v, { a: .01 }); } }
  }
  function chirp(o, t, v, p = 1) {
    const f = rnd(3300, 2100) * p, kind = Math.random() * 3 | 0;
    for (let i = 0, n = 2 + rnd(4) | 0; i < n; i++) { if (kind === 0) { tone(o, t, f * 1.25, .09, v, { to: f * .9, a: .012 }); t += .13; } else if (kind === 1) { tone(o, t, f * (i % 2 ? 1.18 : 1), .13, v, { to: f * (i % 2 ? 1.2 : 1.08), a: .02 }); t += rnd(.2, .16); } else { tone(o, t, f * .85, .05, v, { to: f * 1.2, a: .01 }); t += .075; } }
  }

  /* ---- a guitar: a burst of noise going round a short delay, a string's worth long. made once every few notes and bent to the rest ---- */
  const strings = {};
  function string(root) {
    if (strings[root]) return strings[root]; const r = 32000, b = C.createBuffer(1, r * 2.6 | 0, r), d = b.getChannelData(0), per = r / hz(root) - .4, N = Math.floor(per), fr = per - N, bright = root < 50 ? .55 : .72; let y = 0, c = 0, m = 0;
    for (let i = 0; i <= N; i++) { y += ((Math.random() * 2 - 1) - y) * bright; d[i] = y; } for (let i = 0, k = N * .19 | 0; i < N - k; i++) d[i] -= d[i + k] * .7;                       // plucked a fifth of the way along
    const loss = Math.pow(.001, 1 / (hz(root) * (root < 52 ? 4.6 : 3.1))); for (let i = N + 1; i < d.length; i++) { const a = d[i - N] * (1 - fr) + d[i - N - 1] * fr; d[i] = loss * (a * .6 + c * .4); c = a; }
    for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= .9 / (m || 1) * Math.min(1, (d.length - i) / (r * .3)); return strings[root] = b;
  }
  function pluck(o, t, n, v, { d = 2.4, lp = 3200, side = 0 } = {}) {
    const root = 40 + Math.round((n - 40) / 5) * 5, s = C.createBufferSource(), e = C.createGain(), f = filt('lowpass', lp, .4, side ? pan(side, o) : o); s.buffer = string(root); s.playbackRate.value = hz(n) / hz(root); e.gain.setValueAtTime(v, t); e.gain.setTargetAtTime(0, t + d * .55, d * .16);
    f.frequency.setValueAtTime(lp, t); f.frequency.setTargetAtTime(lp * .4, t, .5); s.connect(e); e.connect(f); s.start(t); s.stop(t + d + .2);
  }
  // breath through a tin whistle, a long way off, and a slow bowed chord under everything
  function air(o, t, n, d, v) { const f = hz(n); tone(o, t, f, d, v, { type: 'triangle', a: .09, hold: d * .7, lp: f * 2.6, vib: [4.7, .006] }); puff(o, t, f * 2, d * .8, v * .16, { q: 5, a: .06 }); }
  function warm(o, t, ch, d, v, lp) { for (const w of [-1, 1]) { const q = pan(w * .55, o); for (const n of ch) tone(q, t, hz(n) * (1 + w * .0022), d * 1.25, v, { type: 'sawtooth', a: d * .35, hold: d * .85, lp }); } }

  /* ---- music. the race and the arcade still improvise on five notes; the island has a tune ---- */
  const FIVE = [0, 2, 4, 7, 9], deg = (root, i) => root + 12 * Math.floor(i / 5) + FIVE[((i % 5) + 5) % 5];
  function idea(n, busy, span = 7) { const m = []; let at = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { const strong = i % 4 === 0; if (Math.random() < (strong ? Math.min(1, busy * 1.7) : busy)) { at = clamp(at + pick([-2, -1, -1, 1, 1, 2, 0]), 0, span); m.push(at); } else m.push(null); } if (m[0] === null) m[0] = at; return m; }
  const bend = (m) => m.map((n, i) => n === null || i < m.length / 2 ? n : Math.random() < .35 ? clamp(n + pick([-1, 1]), 0, 7) : n);
  // chords as a hand would hold them, low string first. one bar of eight steps each
  const HAND = { D: [38, 50, 57, 62, 66, 69], G: [43, 50, 55, 59, 62, 69], Bm: [35, 47, 54, 59, 62, 69], A: [33, 45, 52, 57, 59, 64], Em: [40, 47, 55, 59, 64, 66], Fm: [42, 49, 54, 57, 61, 64] };
  const ROLL = [[0, 0], [2, 2], [3, 3], [4, 4], [5, 3], [6, 5], [7, 3]];                              // step, which string
  // the tune: [step, note, how long in steps] for each bar. a climb, a look round, and a slow way back down
  const TUNE = [
    [[0, 69, 3], [3, 71, 1], [4, 74, 4]], [[1, 73, 1], [2, 71, 2], [4, 66, 4]], [[0, 67, 3], [3, 69, 1], [4, 71, 3], [7, 69, 1]], [[0, 64, 6]],
    [[0, 66, 2], [2, 69, 2], [4, 76, 4]], [[0, 74, 3], [3, 71, 3], [6, 69, 2]], [[0, 67, 4], [4, 66, 2], [6, 64, 2]], [[0, 62, 7]]];
  const LOW = [[[0, 66, 6]], [[4, 62, 2], [6, 64, 2]], [[0, 59, 7]], [], [[0, 62, 4], [4, 64, 4]], [[0, 67, 6]], [[2, 66, 2], [4, 61, 4]], [[0, 59, 7]]];
  const SONGS = { day: [['D', 'Bm', 'G', 'A', 'D', 'G', 'Em', 'D'], TUNE], turn: [['Em', 'G', 'D', 'A', 'Bm', 'G', 'A', 'D'], null], night: [['Bm', 'G', 'Em', 'Bm', 'G', 'Em', 'Fm', 'Bm'], LOW] };
  const TRACKS = {
    // a guitar on a porch by the sea. it wanders, plays the tune, gets some company, and leaves room for the weather
    island: {
      step: () => T && T.night ? .43 : .36, vol: .85,
      begin(T) { T.night = G.hour < 5.4 || G.hour > 19.2; T.form = T.night ? ['bare', 'night', 'bare', 'night'] : pick([['bare', 'day', 'turn', 'full'], ['bare', 'turn', 'day', 'full']]); T.i = 0; },
      play(T, t, i) {
        const part = T.form[i >> 6]; if (!part) { T.next += rnd(26, 14); this.begin(T); T.i = -1; return; }                       // breathe, then again from the top
        const d = T.step(), n = i % 8, b = (i >> 3) % 8, o = T.bus, [ch, tune] = SONGS[part === 'full' ? 'day' : part === 'bare' ? (T.night ? 'night' : 'turn') : part], hand = HAND[ch[b]], loud = part === 'full' ? 1 : part === 'bare' ? .7 : .85, hum = () => rnd(.024, .002);
        if (n === 0) { warm(o, t, [hand[1], hand[3], hand[4]], d * 8, part === 'full' ? .017 : .012, T.night ? 420 : part === 'full' ? 820 : 600); tone(o, t, hz(hand[0] < 36 ? hand[0] + 12 : hand[0]), d * 7, .12 * loud, { a: .02, hold: d * 3 }); }
        for (const [s, k] of ROLL) if (s === n && !(part === 'bare' && n % 2) && !(T.night && (n === 3 || n === 7))) pluck(o, t + hum(), hand[k], (n === 0 ? .26 : rnd(.17, .11)) * loud, { side: -.3, lp: n ? 2300 : 1700 });
        if (tune && part !== 'bare') for (const [s, m, len] of tune[b]) if (s === n) { pluck(o, t + hum(), m, rnd(.27, .22) * (T.night ? .8 : 1), { side: .25, lp: 3600, d: Math.max(1.4, len * d + 1) }); if (part === 'full' && len > 1) air(o, t + .03, m + 12, len * d * .95, .022); if (len > 5 && Math.random() < .5) pluck(o, t + d * 2 + hum(), m - 5, .1, { side: .3 }); }
        if (part === 'full' || part === 'turn') { if (n === 0 || (n === 5 && b % 2)) { tone(o, t, 92, .32, .2 * loud, { to: 52, a: .006 }); puff(o, t, 240, .1, .1, { type: 'lowpass' }); } if (n === 4) { puff(o, t, 700, .09, .055, { q: .7 }); tone(o, t, 170, .09, .05, { to: 120 }); } if (part === 'full') puff(o, t + hum(), 5200, .05, n % 2 ? .028 : .014, { q: .8, a: .014 }); }     // a palm on a drum, sand in a tin
      }
    },
    // plucked bass, pencils and a cardboard box for a drum
    race: {
      step: (n) => 60 / 138 / 4 * (n % 2 ? .86 : 1.14), vol: .85,
      begin(T) { T.a = idea(16, .42, 6); T.b = idea(16, .36, 6); T.ch = pick([[50, 47, 43, 45], [50, 45, 47, 43], [43, 45, 50, 47]]); },
      play(T, t, i) {
        const n = i % 16, bar16 = (i / 16 | 0), root = T.ch[bar16 % 4], o = T.bus, quiet = bar16 % 16 >= 12; if (i && i % 256 === 0) this.begin(T);
        const b = [0, null, null, 0, null, null, 12, null, 0, null, 7, null, 12, null, 7, null][n]; if (b !== null) { tone(o, t, hz(root - 12 + b), .2, .24, { type: 'triangle', lp: 700, a: .004 }); puff(o, t, 900, .012, .05); }
        if (n === 0 || n === 8 || (n === 11 && bar16 % 2)) tone(o, t, 118, .13, .3, { to: 46 }); if (n === 4 || n === 12) { puff(o, t, 850, .075, .2, { q: .8 }); tone(o, t, 210, .05, .08, { to: 150 }); }
        if (n % 2 === 0) puff(o, t, 4200, .018, n % 4 === 2 ? .13 : .06, { q: 1.2 }); else if (Math.random() < .3) puff(o, t, 5200, .012, .04);
        if (n === 6 || n === 14) for (const k of [12, 19, 24]) tone(o, t, hz(k + (root > 48 ? root - 12 : root)), .11, .035, { type: 'triangle', lp: 1600 });
        const m = quiet ? null : (bar16 % 4 === 2 ? T.b : bar16 % 4 === 3 ? T.a.slice().reverse() : T.a)[n]; if (m !== null && bar16 > 0) bar(o, t, hz(deg(62 + 12, m)), .2, .095, .3);
      }
    },
    // an old machine with a blanket over the speaker
    arcade: {
      step: () => 60 / 116 / 4, vol: .8,
      begin(T) { T.a = idea(16, .38); T.b = idea(16, .3); T.ch = pick([[[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]], [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]]]); },
      play(T, t, i) {
        const n = i % 16, br = i / 16 | 0, ch = T.ch[br % 4], o = T.bus, d = T.step(); if (i && i % 256 === 0) this.begin(T);
        if (n % 2 === 0) tone(o, t, hz(ch[[0, 1, 2, 1][n / 2 % 4]] + 12), d * 1.7, .036, { type: 'square', lp: 1100, a: .006 });
        if (n % 8 === 0 || n % 8 === 5) tone(o, t, hz(ch[0] - 12), d * 2.6, .2, { type: 'triangle', a: .006, lp: 500 });
        if (n % 8 === 4) puff(o, t, 2600, .04, .07, { q: .7 }); else if (n % 4 === 2) puff(o, t, 5000, .015, .06);
        const m = br % 8 < 2 ? null : (br % 4 === 3 ? T.b : T.a)[n]; if (m !== null) tone(o, t, hz(deg(65, m)), d * 2.4, .06, { type: 'square', lp: 1500, a: .008, hold: d * 1.1, vib: [5.5, .004] });
      }
    }
  };
  let want = null, T = null;
  const music = safe((name) => {
    if (name && !Object.prototype.hasOwnProperty.call(TRACKS, name)) return; want = name || null; if (!C || (T && T.name === want)) return; const now = C.currentTime;
    if (T) { const old = T.bus; old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, .45); T = null; setTimeout(safe(() => old.disconnect()), 3500); }
    if (!want) return; const k = TRACKS[want]; T = { name: want, bus: gain(0, B.music), next: now + (want === 'island' ? 1.6 : .25), i: 0, step: k.step, k }; T.bus.gain.setTargetAtTime(k.vol, now, want === 'island' ? .9 : .35); k.begin(T);
  });
  function band(now) { if (!T) return; if (T.next < now - .3) T.next = now + .05; for (let g = 0; T.next < now + .3 && g < 32; g++) { const at = T.next; T.k.play(T, at, T.i); T.next += T.step(T.i); T.i++; } }

  /* ---- the engine. two real ones, one ticking over and one pulling, bent by speed, over a made putt putt putt that is there from the start ---- */
  let M = null, rev = -1;
  const engine = safe((s) => {
    if (s === null || s === undefined || typeof s !== 'number' || !isFinite(s)) { if (M && C) { const m = M, now = C.currentTime; M = null; rev = -1; m.out.gain.cancelScheduledValues(now); m.out.gain.setTargetAtTime(0, now, .12); for (const x of m.src) x.stop(now + .9); setTimeout(safe(() => m.out.disconnect()), 1500); } return; }
    if (!awake() || muted) return; s = clamp(Math.abs(s), 0, 1);
    if (!M) {
      const out = gain(0, B.car), syn = gain(1, out), lp = filt('lowpass', 300, .8, syn), am = gain(.5, lp), a = C.createOscillator(), b = C.createOscillator(), l = C.createOscillator(), n = C.createBufferSource(), nf = filt('bandpass', 420, .8, gain(.5, am)), lg = gain(.5, am.gain), sm = filt('lowpass', 60, .5, lg);
      a.type = 'sawtooth'; b.type = 'triangle'; l.type = 'square'; n.buffer = white; n.loop = true; a.connect(gain(.4, am)); b.connect(gain(.7, am)); n.connect(nf); l.connect(sm); const src = [a, b, l, n], m = { out, lp, a, b, l, src };
      if (S.idle && S.run) { m.tone = filt('lowpass', 1200, .4, out); m.real = ['idle', 'run'].map((k) => { const g = gain(0, m.tone), x = C.createBufferSource(); x.buffer = S[k].b; x.loop = true; x.loopStart = .15; x.loopEnd = .15 + CLIPS[k].loop; x.connect(g); src.push(x); return { g: g.gain, r: x.playbackRate }; }); syn.gain.value = .3; }
      const road = gain(0, out), x = C.createBufferSource(); x.buffer = white; x.loop = true; x.connect(filt('bandpass', 700, .5, road)); m.road = road.gain; src.push(x); for (const y of src) { if (y.loopStart) y.start(0, y.loopStart); else y.start(); } M = m;
    }
    if (Math.abs(s - rev) < .008) return; rev = s; const f = 44 + s * 62; ease(M.a.frequency, f, .09); ease(M.b.frequency, f * 1.5, .09); ease(M.l.frequency, 7 + s * 17, .09); ease(M.lp.frequency, 330 + s * 620, .1); ease(M.road, s * s * .1, .15);
    if (M.real) { const [i, r] = M.real, k = clamp((s - .12) / .35, 0, 1), box = s < .45 ? s / .45 : s < .75 ? .55 + (s - .45) / .3 * .45 : .7 + (s - .75) / .25 * .4; ease(i.g, Math.cos(k * 1.57), .1); ease(r.g, Math.sin(k * 1.57), .1); ease(i.r, .95 + s * 1.5, .1); ease(r.r, .62 + box * .75, .12); ease(M.tone.frequency, 1000 + s * 4200, .12); }          // box: it changes gear twice
    ease(M.out.gain, M.real ? .3 + s * .16 : .09 + s * .05, .1);
  });

  /* ---- switching on, off, and staying out of the way ---- */
  const tick = safe(() => { if (muted || document.hidden || C.state !== 'running') return; const now = C.currentTime; sweep(now); ease(B.car.gain, G.paused ? .25 : 1, .15); world(now); band(now); });
  const allowed = () => { const u = navigator.userActivation; return !u || u.hasBeenActive; };                                     // asking before a click only earns a warning in the console
  const wake = safe(() => { if (dead || document.hidden || !allowed()) return; if (!C) build(); if (C && !muted && C.state !== 'running' && C.state !== 'closed') { asked = performance.now(); const r = C.resume(); if (r && r.catch) r.catch(() => {}); return r; } });
  const nap = safe(() => { if (C && C.state === 'running') { asked = -1e9; const r = C.suspend(); if (r && r.catch) r.catch(() => {}); } });
  const ready = () => !!C && C.state === 'running';
  // call it from a click or a key. resolves true once sound can be heard, false when it can't; never rejects
  const unlock = () => new Promise((ok) => { const r = wake(), done = () => ok(ready() && !muted); if (ready() || !C || muted) return done(); setTimeout(done, 600); if (r && r.then) r.then(done, done); });
  const gesture = (e) => { const u = navigator.userActivation; if (e && e.isTrusted && u && !u.isActive) return; wake(); };         // a finger going down does not count yet, coming up does
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, gesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) nap(); else if (C) wake(); });
  const level = safe(() => { if (!C) return; B.master.gain.cancelScheduledValues(C.currentTime); ease(B.master.gain, muted ? 0 : volume, .05); });
  const mute = (m) => { m = !!m; if (m === muted) return muted; muted = m; G.save.set('muted', muted); clearTimeout(off); if (muted) { if (M) engine(null); level(); off = setTimeout(nap, 400); } else { wake(); level(); load(); } return muted; };

  G.audio = {
    play, music, engine, unlock, toggle: () => mute(!muted), names: Object.keys(FX),
    get ready() { return ready(); }, get clips() { return Object.keys(S); },
    get muted() { return muted; }, set muted(m) { mute(m); },
    get volume() { return volume; }, set volume(v) { volume = clamp(num(v, volume), 0, 1); G.save.set('volume', volume); level(); }
  };
  G.on('ready', () => setTimeout(load, 200));
  G.on('start', () => { music('island'); load(); wake(); });
  G.on('gamestop', () => music('island'));
}
