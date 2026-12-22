/* audio.js: every sound on the island, made on the spot with webaudio. no files.
   the palette is a desk: cardboard thumps, pencil taps, paper, and a small wooden marimba.
   nothing here may throw: a browser without sound just gets a quiet island. */
export default function install(G) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = (a) => a[Math.random() * a.length | 0], hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const safe = (f) => (...a) => { try { return f(...a); } catch (e) { return undefined; } };
  let C = null, B = {}, dead = false, muted = !!G.save.get('muted', false), volume = clamp(num(G.save.get('volume', .8), .8), 0, 1);
  let white, soft, voices = [], lastAt = {}, end = 0, off = 0;

  /* ---- the desk: buses, a small wooden room, a limiter ---- */
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { dead = true; return; }
    C = new AC({ latencyHint: 'interactive' }); const rate = C.sampleRate;
    white = C.createBuffer(1, rate * 2, rate); soft = C.createBuffer(1, rate * 5, rate);
    const w = white.getChannelData(0), s = soft.getChannelData(0); let b = 0;
    for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    for (let i = 0; i < s.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .12; s[i] = b; }
    for (let i = 0, n = rate * .4 | 0; i < n; i++) { const k = i / n, j = s.length - n + i; s[j] = s[j] * Math.sqrt(1 - k) + s[i] * Math.sqrt(k); }     // hide the loop point
    soft.loopFrom = .4;
    const room = C.createBuffer(2, rate * 1.5 | 0, rate);
    for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; y += ((Math.random() * 2 - 1) - y) * (.5 - .4 * k); d[i] = y * Math.pow(1 - k, 3.2); } }
    B.master = gain(muted ? 0 : volume); const comp = C.createDynamicsCompressor(); set(comp.threshold, -16); set(comp.knee, 14); set(comp.ratio, 5); set(comp.attack, .004); set(comp.release, .18);
    const lim = C.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .55 ? a : .55 + .37 * Math.tanh((a - .55) / .37)); } lim.curve = curve;
    B.master.connect(comp); comp.connect(lim); lim.connect(C.destination);
    const conv = C.createConvolver(); conv.buffer = room; B.wet = gain(.5); conv.connect(B.wet); B.wet.connect(B.master); B.room = conv;
    B.fx = gain(1, B.master); const send = gain(.13, conv); B.fx.connect(send);
    B.music = gain(BAND, B.master); const ms = gain(.34, conv); B.music.connect(ms);
    B.amb = gain(0, B.master); B.car = gain(1, B.master);
    ambience(); if (want) music(want);
    setInterval(tick, 60);
  }
  const set = (p, v) => { p.value = v; }, ease = (p, v, k = .1) => p.setTargetAtTime(v, C.currentTime, k);
  function gain(v, to) { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function filt(type, f, q, to) { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
  function pan(v, to) { if (!C.createStereoPanner) return to; const p = C.createStereoPanner(); p.pan.value = v; p.connect(to); return p; }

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
  const onRoad = () => { const P = G.player; return !!(P && G.terrain && G.terrain.onRoad(P.x, P.z)); };
  const FX = {
    jump(o, t, p) { tone(o, t, 215 * p, .17, .34, { to: 450 * p, slide: .12, type: 'triangle', lp: 1400 }); puff(o, t, 700, .06, .22); },
    land(o, t, p) { tone(o, t, 135 * p, .17, .6, { to: 58 }); puff(o, t, 480, .09, .5, { type: 'lowpass' }); },
    step(o, t, p, { y } = {}) {
      if (num(y, 2) < 1.7) puff(o, t, 1900 * p, .14, .34, { q: .7, a: .025, to: 1200 });
      else if (onRoad()) { puff(o, t, 1500 * p, .035, .75, { q: 2.5 }); tone(o, t, 210 * p, .05, .26, { to: 130 }); }
      else { puff(o, t, 780 * p, .08, .5, { q: .8, a: .008, to: 420 }); tone(o, t, 105 * p, .06, .2, { to: 70 }); }
    },
    click(o, t, p) { puff(o, t, 2300 * p, .02, .5, { q: 2 }); bar(o, t, 740 * p, .07, .16, 0); },
    open(o, t, p) { puff(o, t, 700, .2, .2, { to: 2600, a: .05 }); notes(o, t + .03, [67, 74], .07, .32, .2, p); },
    close(o, t, p) { puff(o, t, 2200, .17, .18, { to: 500, a: .02 }); notes(o, t, [74, 67], .06, .24, .18, p); },
    coin(o, t, p) { bar(o, t, hz(83) * p, .12, .2); bar(o, t + .07, hz(88) * p, .5, .24); },
    packet(o, t, p) { puff(o, t, 1100, .05, .4, { q: 1.5 }); notes(o, t + .02, [76, 79, 84], .055, .22, .2, p); tone(o, t, 170, .07, .3, { to: 110 }); },
    hit(o, t, p) { puff(o, t, 560 * p, .09, .9, { q: .9 }); tone(o, t, 200 * p, .13, .55, { to: 78 }); puff(o, t, 1900, .02, .4, { q: 2 }); },
    thud(o, t, p) { tone(o, t, 96 * p, .3, .8, { to: 42 }); puff(o, t, 260, .16, .8, { type: 'lowpass' }); },
    splash(o, t, p) { puff(o, t, 480 * p, .65, .6, { mid: 1900, to: 500, q: .7, a: .03 }); for (let i = 0; i < 6; i++) { const f = rnd(900, 380) * p; tone(o, t + .1 + rnd(.45), f, .07, .1, { to: f * 1.7 }); } },
    honk(o, t, p) { const f = filt('bandpass', 900, .8, o); for (const n of [311, 392]) tone(f, t, n * p, .34, .26, { type: 'sawtooth', a: .02, hold: .24, to: n * p * .96, lp: 1700 }); },
    baa(o, t, p) {
      const am = gain(.62), l = C.createOscillator(), lg = gain(.38, am.gain), d = rnd(.75, .55); l.frequency.value = rnd(10, 7.5); l.connect(lg); l.start(t); l.stop(t + d);
      am.connect(filt('bandpass', 720 * p, 2.2, o)); am.connect(filt('bandpass', 1450 * p, 3, gain(.55, o))); tone(am, t, 265 * p, d, .75, { type: 'sawtooth', a: .06, hold: d * .7, to: 215 * p });
    },
    pop(o, t, p) { tone(o, t, 330 * p, .08, .5, { to: 980 * p, slide: .06 }); puff(o, t, 1300, .015, .3); },
    tick(o, t, p) { puff(o, t, 3000 * p, .014, .6, { q: 1.6 }); tone(o, t, 1500 * p, .025, .12); },
    go(o, t, p) { notes(o, t, [72, 76, 79, 84], .012, .75, .2, p); puff(o, t, 700, .3, .2, { to: 2600, a: .03 }); tone(o, t, 130 * p, .2, .4, { to: 65 }); },
    win(o, t, p) { notes(o, t, [72, 76, 79, 84], .1, .3, .24, p); notes(o, t + .42, [76, 79, 84, 88], .018, 1, .15, p); },
    lose(o, t, p) { notes(o, t, [67, 66, 65], .2, .32, .25, p, felt); tone(o, t + .6, hz(64) * p, .75, .27, { type: 'triangle', to: hz(59) * p, vib: [5.5, .012], a: .02, lp: 900, hold: .3 }); },
    fall(o, t, p) { tone(o, t, 920 * p, .75, .24, { to: 170 * p, type: 'triangle', vib: [9, .02], a: .02, hold: .55, lp: 1800 }); },
    slide(o, t, p) { const am = gain(.6, o), l = C.createOscillator(); l.type = 'triangle'; l.frequency.value = 31; l.connect(gain(.35, am.gain)); l.start(t); l.stop(t + .42); puff(am, t, 1250 * p, .38, .65, { to: 480 * p, a: .04, q: .9 }); },
    place(o, t, p) { bar(o, t, 300 * p, .11, .36, .9); puff(o, t, 620, .06, .5, { type: 'lowpass' }); tone(o, t, 150, .09, .4, { to: 85 }); },
    perfect(o, t, p) { bar(o, t, hz(72) * p, .5, .26); bar(o, t + .035, hz(79) * p, .55, .17, 0); bar(o, t + .07, hz(84) * p, .7, .13, 0); },
    zap(o, t, p) { tone(o, t, 1300 * p, .2, .2, { to: 110 * p, type: 'sawtooth', lp: 1900 }); for (let i = 0; i < 4; i++) puff(o, t + i * .035 + rnd(.015), rnd(3200, 1600), .02, .32, { q: 3 }); },
    power(o, t, p) { for (const [f, v] of [[98, .24], [147, .16], [196, .12]]) tone(o, t, f * p * .5, .95, v, { to: f * p, slide: .5, type: 'sawtooth', a: .08, hold: .55, lp: 620 }); bar(o, t + .5, hz(79) * p, .5, .16); puff(o, t, 1500, .02, .5, { q: 2 }); },
    beep(o, t, p) { tone(o, t, 784 * p, .12, .17, { type: 'square', a: .006, hold: .08, lp: 1500 }); },
    whoosh(o, t, p) { puff(o, t, 320 * p, .45, .75, { mid: 1500 * p, to: 380 * p, a: .16, q: 1.1 }); },
    roll(o, t, p) { const am = gain(.6, o), l = C.createOscillator(); l.frequency.value = 13 * p; l.connect(gain(.4, am.gain)); l.start(t); l.stop(t + .62); puff(am, t, 300 * p, .58, .75, { type: 'lowpass', a: .08 }); tone(am, t, 64 * p, .58, .4, { a: .08 }); },
    strike(o, t, p) { puff(o, t, 480, .14, .8, { q: .7 }); tone(o, t, 120, .2, .5, { to: 50 }); for (let i = 0; i < 11; i++) { const k = Math.pow(i / 11, 1.5) * .5; bar(pan(rnd(.6, -.6), o), t + k + rnd(.02), rnd(1150, 520) * p, .08, .3 * (1 - k), .8); } },
    crowd(o, t, p) {
      for (const [f, v] of [[520, .5], [950, .4], [1700, .16]]) puff(pan(rnd(.5, -.5), o), t, f * p * .85, 1.5, v, { q: 2.6, a: .3, mid: f * p * 1.15, to: f * p * .9 });
      for (let i = 0; i < 22; i++) puff(pan(rnd(.8, -.8), o), t + .08 + rnd(1.05), rnd(1700, 900), .03, rnd(.3, .1), { q: 1.6 });
    },
    bounce(o, t, p) { tone(o, t, 290 * p, .22, .5, { to: 118 * p, slide: .1 }); tone(o, t + .015, 420 * p, .12, .12, { to: 250 * p, vib: [28, .08] }); puff(o, t, 700, .03, .35); },
    fanfare(o, t, p) {
      const horn = (n, at, d, v) => { tone(o, t + at, hz(n) * p, d, v, { type: 'sawtooth', a: .025, hold: d * .6, lp: 1300 }); tone(o, t + at, hz(n) * p * 1.004, d, v * .7, { type: 'triangle', a: .02, hold: d * .6 }); };
      horn(67, 0, .13, .2); horn(67, .15, .13, .2); horn(67, .3, .13, .2); horn(72, .45, .4, .22); horn(70, .82, .16, .17); horn(74, 1, .16, .18); for (const n of [64, 67, 72, 76]) horn(n, 1.2, .9, .12); notes(o, t + 1.2, [84, 88, 91], .05, .8, .1, p); tone(o, t + 1.2, 130, .25, .4, { to: 60 });
    }
  };
  const TRIM = { jump: 1.3, step: 1.8, click: 1.5, tick: 1.8, slide: 1.7, zap: 1.7, pop: 1.5, hit: 1.4, place: 1.5, splash: 1.3, crowd: 1.6, bounce: 1.2, honk: .6, baa: .7, power: .5, lose: .55, fall: .55, win: .75, fanfare: .62, roll: .6, go: .8, open: .8 },
    BAND = .42, GAP = { step: .09, roll: .16, crowd: .5, slide: .1, tick: .02, beep: .03, honk: .12, baa: .15, strike: .12, splash: .12, land: .08 }, FIXED = { perfect: 1, coin: 1, win: 1, lose: 1, go: 1, fanfare: 1, beep: 1, packet: 1, open: 1, close: 1 }, BIG = { win: 1.4, lose: 1.3, fanfare: 2.2, go: .6 };

  const play = safe((name, o) => {
    if (!C || muted || document.hidden) return; if (!Object.prototype.hasOwnProperty.call(FX, name)) name = 'click';
    o = o && typeof o === 'object' ? o : {}; const now = C.currentTime, v = clamp(num(o.v, 1), 0, 1); if (v < .01) return;
    if (now - num(lastAt[name], -9) < (GAP[name] || .035)) return; if (voices.length >= 24) sweep(now); if (voices.length >= (BIG[name] ? 28 : 24)) return; lastAt[name] = now;
    const p = clamp(num(o.p, 1), .25, 4) * (FIXED[name] ? 1 : rnd(1.05, .95)), out = gain(v * num(TRIM[name], 1), B.fx); end = now; FX[name](out, now + .004, p, o); voices.push({ out, end });
    if (BIG[name]) { const g = B.music.gain; g.cancelScheduledValues(now); g.setTargetAtTime(BAND * .35, now, .05); g.setTargetAtTime(BAND, now + BIG[name], .5); }       // the band steps back for the big moments
  });
  function sweep(now) { voices = voices.filter((s) => { if (s.end > now) return true; s.out.disconnect(); return false; }); }

  /* ---- the island itself: wind up high, waves by the shore, birds by day, crickets by night ---- */
  let A = null, near = 0, look = 0, bird = 2, cricket = 1;
  function ambience() {
    const loop = (buf, to) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; if (buf.loopFrom) { s.loopStart = buf.loopFrom; s.loopEnd = buf.duration; } s.connect(to); s.start(0, rnd(1)); };
    A = { wind: gain(0, B.amb), sea: gain(0, B.amb), hiss: gain(0, B.amb), life: gain(1, B.amb) }; A.windF = filt('bandpass', 380, .6, A.wind); loop(soft, A.windF); loop(soft, filt('lowpass', 520, .3, A.sea)); loop(white, filt('bandpass', 1500, .5, A.hiss)); A.life.connect(gain(.3, B.room));
  }
  function shore(x, z) { const H = G.terrain.height; if (H(x, z) < .1) return 1; for (const r of [5, 11, 18, 27, 38]) for (let i = 0; i < 8; i++) if (H(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r) < 0) return 1 - r / 46; return 0; }
  function world(now) {
    const P = G.player; if (!P || !G.terrain) return; if (now > look) { look = now + .5; near += (shore(P.x, P.z) - near) * .6; }
    const h = num(G.hour, 12), day = clamp(Math.min(h - 5.2, 19.2 - h), 0, 1), high = clamp((P.y - 2.5) / 14, 0, 1), away = !!G.takeover, gust = .65 + .35 * Math.sin(now * .37) * Math.sin(now * .23 + 1);
    ease(B.amb.gain, away ? .12 : G.playing ? 1 : .6, .5); ease(A.wind.gain, (.035 + high * .15) * gust, .5); ease(A.windF.frequency, 300 + high * 420 + gust * 160, .6);
    const w = Math.pow(.5 + .5 * Math.sin(now * .72 + Math.sin(now * .19) * 1.4), 2); ease(A.sea.gain, near * near * (.035 + .1 * w), .35); ease(A.hiss.gain, near * near * (.002 + .012 * w * w), .45);
    if (away) return; const wood = Math.hypot(P.x - 76, P.z + 76) < 34;
    if (now > bird) { bird = now + (wood ? rnd(4, 1.4) : rnd(11, 4)); if (day > .3 && Math.random() < day) chirp(now); }
    if (now > cricket) { cricket = now + rnd(1.25, .75); if (day < .3 && near < .9) { const o = pan(rnd(.9, -.9), A.life), f = rnd(4300, 3900), v = rnd(.03, .012) * (1 - day); for (let i = 0; i < 3; i++) tone(o, now + .02 + i * .052, f, .04, v, { a: .01 }); } }
  }
  function chirp(now) {
    const o = pan(rnd(.9, -.9), A.life), f = rnd(3300, 2100), v = rnd(.034, .014), kind = Math.random() * 3 | 0; let t = now + .03;
    for (let i = 0, n = 2 + rnd(4) | 0; i < n; i++) { if (kind === 0) { tone(o, t, f * 1.25, .09, v, { to: f * .9, a: .012 }); t += .13; } else if (kind === 1) { tone(o, t, f * (i % 2 ? 1.18 : 1), .13, v, { to: f * (i % 2 ? 1.2 : 1.08), a: .02 }); t += rnd(.2, .16); } else { tone(o, t, f * .85, .05, v, { to: f * 1.2, a: .01 }); t += .075; } }
  }

  /* ---- music: one way of writing tunes, three moods. a two bar idea on five notes, played, bent a little, answered ---- */
  const FIVE = [0, 2, 4, 7, 9], deg = (root, i) => root + 12 * Math.floor(i / 5) + FIVE[((i % 5) + 5) % 5];
  function idea(n, busy, span = 7) { const m = []; let at = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { const strong = i % 4 === 0; if (Math.random() < (strong ? Math.min(1, busy * 1.7) : busy)) { at = clamp(at + pick([-2, -1, -1, 1, 1, 2, 0]), 0, span); m.push(at); } else m.push(null); } if (m[0] === null) m[0] = at; return m; }
  const bend = (m) => m.map((n, i) => n === null || i < m.length / 2 ? n : Math.random() < .35 ? clamp(n + pick([-1, 1]), 0, 7) : n);
  const TRACKS = {
    // slow and sparse. eight bars of tune, then a long rest with only the weather
    island: {
      step: () => T.night ? .56 : .47, vol: .8,
      begin(T) { T.rest = 0; T.night = G.hour < 5.6 || G.hour > 19; T.a = idea(16, T.night ? .2 : .27); T.b = idea(16, .2); T.form = [T.a, bend(T.a), T.b, bend(T.a)]; T.root = T.night ? 57 : 60; T.ch = T.night ? [[45, 52, 60, 64], [41, 48, 57, 64], [38, 45, 57, 60], [40, 47, 55, 62]] : pick([[[48, 55, 64, 67], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]], [[41, 48, 57, 64], [48, 55, 64, 67], [38, 45, 57, 60], [43, 50, 59, 62]]]); },
      play(T, t, i) {
        const n = i % 64, d = T.step(); if (n === 0 && i > 0) { T.next += rnd(20, 11); this.begin(T); }                          // breathe, then a new idea
        const at = n === 0 && i > 0 ? T.next : t, o = T.bus;
        if (n % 16 === 0) for (const k of T.ch[n / 16]) { tone(o, at, hz(k), d * 17, .034, { type: 'triangle', a: d * 5, lp: T.night ? 480 : 640, hold: d * 9 }); tone(o, at, hz(k) * 1.004, d * 17, .02, { a: d * 6, hold: d * 9 }); }
        if (n % 16 === 0 || (n % 16 === 8 && Math.random() < .6)) felt(o, at, hz(T.ch[n / 16 | 0][n % 16 ? 1 : 0]), 2.4, .1);
        const m = T.form[n / 16 | 0][n % 16]; if (m === null || n > 60) return; const f = hz(deg(T.night ? 60 : 72, m)), late = at + rnd(.025); if (T.night) felt(o, late, f, 2.6, rnd(.13, .08)); else kalimba(o, late, f, 1.8, rnd(.14, .085)); if (!T.night && n % 8 === 0 && Math.random() < .35) kalimba(o, late + .03, f / 2, 1.8, .05);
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

  /* ---- a small engine: putt putt putt ---- */
  let M = null, rev = -1;
  const engine = safe((s) => {
    if (s === null || s === undefined || typeof s !== 'number' || !isFinite(s)) { if (M && C) { const m = M, now = C.currentTime; M = null; rev = -1; m.out.gain.cancelScheduledValues(now); m.out.gain.setTargetAtTime(0, now, .12); for (const x of m.src) x.stop(now + .9); setTimeout(safe(() => m.out.disconnect()), 1500); } return; }
    if (!C || muted) return; s = clamp(Math.abs(s), 0, 1);
    if (!M) {
      const out = gain(0, B.car), lp = filt('lowpass', 300, .8, out), am = gain(.5, lp), a = C.createOscillator(), b = C.createOscillator(), l = C.createOscillator(), n = C.createBufferSource(), nf = filt('bandpass', 420, .8, gain(.5, am)), lg = gain(.5, am.gain), sm = filt('lowpass', 60, .5, lg);
      a.type = 'sawtooth'; b.type = 'triangle'; l.type = 'square'; n.buffer = white; n.loop = true; a.connect(gain(.4, am)); b.connect(gain(.7, am)); n.connect(nf); l.connect(sm); M = { out, lp, a, b, l, src: [a, b, l, n] }; for (const x of M.src) x.start();
    }
    if (Math.abs(s - rev) < .008) return; rev = s; const f = 44 + s * 62; ease(M.a.frequency, f, .09); ease(M.b.frequency, f * 1.5, .09); ease(M.l.frequency, 7 + s * 17, .09); ease(M.lp.frequency, 330 + s * 620, .1); ease(M.out.gain, .09 + s * .05, .1);
  });

  /* ---- switching on, off, and staying out of the way ---- */
  const tick = safe(() => { if (muted || document.hidden) return; const now = C.currentTime; sweep(now); ease(B.car.gain, G.paused ? .25 : 1, .15); world(now); band(now); });
  const wake = safe(() => { if (dead || document.hidden) return; if (!C) build(); if (C && !muted && C.state !== 'running' && C.state !== 'closed') { const r = C.resume(); if (r && r.catch) r.catch(() => {}); } });
  const nap = safe(() => { if (C && C.state === 'running') { const r = C.suspend(); if (r && r.catch) r.catch(() => {}); } });
  const gesture = (e) => { const u = navigator.userActivation; if (e && e.isTrusted && u && !u.isActive) return; wake(); };         // a finger going down does not count yet, coming up does
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, gesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) nap(); else if (C) wake(); });
  const level = safe(() => { if (!C) return; B.master.gain.cancelScheduledValues(C.currentTime); ease(B.master.gain, muted ? 0 : volume, .05); });
  const mute = (m) => { m = !!m; if (m === muted) return muted; muted = m; G.save.set('muted', muted); clearTimeout(off); if (muted) { if (M) engine(null); level(); off = setTimeout(nap, 400); } else { wake(); level(); } return muted; };

  G.audio = {
    play, music, engine, toggle: () => mute(!muted),
    get muted() { return muted; }, set muted(m) { mute(m); },
    get volume() { return volume; }, set volume(v) { volume = clamp(num(v, volume), 0, 1); G.save.set('volume', volume); level(); }
  };
  G.on('start', () => { music('island'); const u = navigator.userActivation; if (!u || u.hasBeenActive) wake(); });
  G.on('gamestop', () => music('island'));
}
