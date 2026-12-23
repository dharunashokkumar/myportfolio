/* ui.js: everything drawn on top of the island: title, hud, map, cards, talking boxes,
   menu, photo mode and the touch pad. all dom is built with textContent, never innerHTML.
   while a card is open its keys are caught here, before input.js can see them. */
import { clamp, damp, rng, angDiff } from './engine.js';
import { CELL, HALF, cells, cell, height, RING, SPOKES, PLACES, placeAt } from './terrain.js';
import makeIntro from './intro.js';

const NS = 'http://www.w3.org/2000/svg', HOME = 'dharun.dev', PI2 = Math.PI * 2;

/* h('button.btn.big', { onclick, title }, 'text', node) */
function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.'), n = document.createElement(tag || 'div'); if (cls.length) n.className = cls.join(' ');
  for (const k in props || {}) { const v = props[k]; if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); }
  if (tag === 'button' && !n.hasAttribute('type')) n.type = 'button';
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}
const ICONS = {
  map: 'M3 6.2 9 3.8l6 2.5 6-2.4v14l-6 2.4-6-2.5-6 2.4zM9 4v13.6M15 6.4v13.8',
  sound: 'M4 9.6v5h3.4l4.6 4V5.4L7.4 9.6zM15.4 9c1.5 1.8 1.5 4.3 0 6M18 6.6c2.8 3.2 2.8 7.7 0 10.9',
  mute: 'M4 9.6v5h3.4l4.6 4V5.4L7.4 9.6zM15.6 9.6l5 5M20.6 9.5l-5 5.1',
  photo: 'M3.4 7.6h4l1.6-2.5h6l1.7 2.5h4v11.2H3.4zM12 16.2a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z',
  menu: 'M4 6.8c5-.4 11 .3 16 0M4 12.1c5 .3 11-.3 16 0M4 17.3c5-.3 11 .3 16 0',
  exit: 'M13.5 4H5v16h8.4M10 12h10.4M16.6 8.2l3.9 3.8-3.8 3.9',
  close: 'M5.6 5.8c4 4 8.4 8.6 12.8 12.5M18.4 5.6C14.3 10 10 14 5.7 18.5',
  flag: 'M6 21V4c4-1.6 7 1.7 12 0v8.4c-5 1.7-8-1.6-12 0',
  box: 'M4 8l8-4 8 4v8.6l-8 4-8-4zM4 8l8 4 8-4M12 12v8.6',
  up: 'M12 19.5V5M6 11l6-6.2 6 6.2',
  arrow: 'M12 3.5 19 20l-7-4-7 4z',
  run: 'M5 6l6 6-6 6M12.5 6l6 6-6 6',
  read: 'M12 6.4C9.8 4.8 6.8 4.6 4 5.2v13c2.8-.6 5.8-.4 8 1.2 2.2-1.6 5.2-1.8 8-1.2v-13c-2.8-.6-5.8-.4-8 1.2zM12 6.4v13', talk: 'M4 5h16v11h-9l-4.6 4V16H4z', use: 'M9 11V5.4a1.6 1.6 0 0 1 3.2 0V10l5.2 1.2c1.2.3 1.8 1.2 1.6 2.4l-1 6.4H10l-4.4-5.4c-1-1.4.6-2.8 1.8-1.8L9 14z', play: 'M8 5.2v13.6L19 12z',
  drive: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 14.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8zM3.8 10.6l5.9.8M20.2 10.6l-5.9.8M12 14.4v6', check: 'M5 12.6l4.6 4.6L19 7', pin: 'M12 21c4.6-5 6.6-8 6.6-11a6.6 6.6 0 0 0-13.2 0c0 3 2 6 6.6 11zM12 12.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z',
  screen: 'M4 5h16v11H4zM9 20h6M12 16v4M7.6 8.6l2.4 2-2.4 2M12 12.8h3.6', drawers: 'M5 4h14v16H5zM5 9.4h14M5 14.6h14M10.6 6.8h2.8M10.6 12h2.8M10.6 17.4h2.8', server: 'M5 4h14v5H5zM5 9.5h14v5H5zM5 15h14v5H5zM8 6.5h.1M8 12h.1M8 17.5h.1', house: 'M4 11.4L12 4.6l8 6.8M6.4 10v9.4h11.2V10M10 19.4v-5.4h4v5.4', mail: 'M4 6h16v12H4zM4 6.6l8 6.4 8-6.4', phone: 'M7 3.6h10v16.8H7zM10.6 17.6h2.8', tool: 'M14.6 6.6a4 4 0 0 1 5-1l-2.8 2.8 1 2 2.2.2 1-2a4.4 4.4 0 0 1-6 4.6L7.6 20.4 4 16.8l7.2-7.2',
  scale: 'M12 4v16M7.6 20h8.8M5 7h14M5 7l-2.4 6h4.8zM19 7l-2.4 6h4.8z', chart: 'M7 4v16M12 6v13M17 3v14M5.4 8h3.2v7H5.4zM10.4 9h3.2v5h-3.2zM15.4 6h3.2v6h-3.2z', layers: 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4', logs: 'M4 7h12M4 12h16M4 17h9', lamp: 'M9 20h6l-1-11h-4zM9.4 9V5.4h5.2V9M3.4 6.4l3.6.8M20.6 6.4l-3.6.8', cube: 'M4 8l8-4 8 4v8.6l-8 4-8-4zM4 8l8 4 8-4M12 12v8.6', disk: 'M5 4h12l3 3v13H5zM9 4v5h6V4M8.4 20v-6.4h7.8V20'
};
/* what each place looks like on the radar and the map. anything not named here gets its kind's icon */
const GLYPH = { dslabs: 'screen', indiaapi: 'drawers', library: 'read', homelab: 'server', home: 'house', contact: 'mail', termcall: 'lamp', dropbin: 'box', aisoul: 'phone', 'cs-archive': 'disk', 'open-clearing-engine': 'scale', 'indie-market-analyst': 'chart', 'alt-data-platform': 'layers', rler: 'chart', vmmanager: 'cube', logsutra: 'logs', workshops: 'tool' };
const KIND = (i) => i.kind || (/^(talk|explain|pet|negotiate|say)/.test(i.label) ? 'talk' : /^(drive|get in|take the|sail|row)/.test(i.label) ? 'drive' : /^(play|bowl|herd|climb|race|kick|shoot)/.test(i.label) ? 'play' : /^(read|look|see)/.test(i.label) ? 'read' : 'use');
function icon(name, size = 22) {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ico');
  p.setAttribute('d', ICONS[name]); p.setAttribute('fill', name === 'arrow' ? 'currentColor' : 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); return s;
}
const arr = (v) => v === null || v === undefined ? [] : Array.isArray(v) ? v : typeof v === 'object' ? Object.values(v) : [v];
const num = (v) => typeof v === 'number' && isFinite(v);
/* only ordinary links: our own pages stay in this tab, everything else opens a new one */
function link(o, sel = 'a.btn') {
  let u; try { u = new URL(o.href, location.origin); } catch (e) { return null; } if (!/^(https?|mailto):$/.test(u.protocol)) return null;
  const mine = u.origin === location.origin || u.hostname === HOME || u.protocol === 'mailto:';
  return h(sel + (o.primary ? '.primary' : ''), { href: u.hostname === HOME ? u.pathname + u.hash : o.href, ...(mine ? {} : { target: '_blank', rel: 'noopener' }) }, o.label || o.name || o.href, h('span.go', { 'aria-hidden': 'true' }, mine ? ' →' : ' ↗'), mine ? null : h('span.sr', null, ' (new tab)'));
}
const hourText = (v) => { const m = Math.floor(v * 60 + .01) % 1440, s = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); return s + ', ' + (v < 5 ? 'night' : v < 7 ? 'dawn' : v < 12 ? 'morning' : v < 17 ? 'afternoon' : v < 19.6 ? 'evening' : 'night'); };

/* one line under each district's name */
const SAY = {
  plaza: 'every road starts here', dslabs: 'browser labs, served from a server at home', indiaapi: 'free apis for indian data', workshops: 'most of the projects live on this street', library: 'reflections and explainers',
  homelab: 'one server, no ups, a lot of cables', arcade: 'the games are not good for you', home: 'nobody has made the bed', harbour: 'boats, and things that fall off boats', mountain: 'it stays up, mostly', forest: 'nothing to deploy here', alley: 'mind the pins', cove: 'low tide, low stakes'
};

export default function install(G) {
  const E = G.E, I = G.input, root = document.getElementById('ui'), html = document.documentElement, boot = document.getElementById('boot-text');
  const cls = (n, on) => { if (html.classList.contains(n) !== !!on) html.classList.toggle(n, !!on); };
  const sfx = (n, o) => { if (G.audio) G.audio.play(n, o); };
  let touch = G.touch; cls('touch', touch); cls('dim', true);
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !touch) { touch = G.touch = true; cls('touch', true); } }, true);
  if (boot) boot.remove();

  // ---- the hud ---------------------------------------------------------------------------------
  const live = h('p.sr', { 'aria-live': 'polite' });
  const mini = h('canvas.mini-c', { width: 2, height: 2 }), miniB = h('button.mini.card', { 'aria-label': 'open the map', title: 'map (m)', onclick: () => openMap() }, mini);
  const tool = (ic, label, fn, c = '') => h('button.tool' + c, { 'aria-label': label, title: label, onclick: fn }, icon(ic));
  const bSound = tool('mute', 'sound', () => sound());
  const tools = h('div.tools.card', { role: 'group', 'aria-label': 'tools' }, tool('map', 'map (m)', () => openMap(), '.t-map'), bSound, tool('photo', 'photo mode (p)', () => photo(true)), tool('menu', 'menu and controls (esc)', () => openMenu()), h('a.tool.t-exit', { href: '/', 'aria-label': 'leave for the normal site', title: 'the normal site' }, icon('exit')));
  const questT = h('span.q-text'), questD = h('span.q-dist'), questK = h('span.q-k'), quest = h('div.quest.card', { hidden: true }, h('span.q-in', null, questK, questT, questD));
  const packN = h('b'), pack = h('div.packs.card', { hidden: true }, icon('box', 18), packN, h('span', null, 'packets'));
  const stats = h('div.stats'), leave = h('button.leave.card', { hidden: true, onclick: () => tap('back') }, h('kbd', null, 'esc'), h('span', null, 'leave'));
  const toasts = h('div.toasts', { role: 'status' }), bigE = h('p.bigword', { hidden: true, 'aria-hidden': 'true' });
  const place = h('div.place', { hidden: true }, h('p.place-n'), h('span.place-r'), h('p.place-s')), where = h('div.where', { 'aria-hidden': 'true' }, h('b'), h('span'));
  const passT = h('p.pass-t'), passS = h('p.pass-s'), pass = h('div.pass', { hidden: true, role: 'status' }, h('span.pass-k', null, 'done'), passT, passS);
  const promptL = h('span'), prompt = h('button.prompt.card', { hidden: true, tabindex: '-1', onclick: () => tap('use') }, h('kbd', null, 'e'), promptL);
  const marks = h('div.marks', { 'aria-hidden': 'true' }), dots = Array.from({ length: 7 }, () => { const n = h('span.spot3', { hidden: true }); marks.append(n); return { n, i: null }; });
  const hud = h('div.hud', null, marks, h('div.tl', null, quest, pack), h('div.tr', null, miniB, tools), h('div.tc', null, stats, leave), where, toasts, place, pass, prompt);
  const fade = h('div.fade', { 'aria-hidden': 'true' });
  root.append(hud, bigE, fade, live);
  hud.addEventListener('click', (e) => { if (e.detail > 0 && document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });   // so space still jumps after a mouse click

  const tapped = []; function tap(a) { I.press(a, true); tapped.push(a); }

  // ---- cards that stop the game -------------------------------------------------------------------
  let modal = null, frame = 0, quietEsc = -1;
  /* o: { kind, label, node, focus, outside(), escape(), go(), advance(), key(e, early) -> true when handled, dismiss(), end(), guard } */
  function open(o) {
    if (modal) { const old = modal; close(true); if (old.dismiss) old.dismiss(true); }
    const act = document.activeElement; o.back = act && act !== document.body && act.matches(':focus-visible') ? act : null;
    o.at = performance.now(); o.frame = frame; o.scrim = h('div.scrim.' + o.kind, null, o.node); o.node.setAttribute('role', 'dialog'); o.node.setAttribute('aria-modal', 'true'); if (o.label) o.node.setAttribute('aria-label', o.label); o.node.tabIndex = -1;
    if (o.outside) o.scrim.addEventListener('pointerdown', (e) => { if (e.target === o.scrim) { e.preventDefault(); o.outside(); } });
    modal = o; G.paused = true; hud.inert = true; pad.inert = true; I.touch.x = I.touch.y = 0; I.press('run', false); cls('modal', true); if (document.pointerLockElement) document.exitPointerLock();
    root.append(o.scrim); (o.focus || o.node).focus({ preventScroll: true }); return o;
  }
  function close(silent) {
    const m = modal; if (!m) return; modal = null; m.scrim.remove(); if (m.end) m.end(); G.paused = false; hud.inert = false; pad.inert = false; cls('modal', false); quietEsc = frame + 2;
    if (!silent && m.back && m.back.isConnected && !m.back.closest('[hidden]')) m.back.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
  }
  const done = (fn, ...a) => { sfx('close'); close(); if (fn) fn(...a); };
  const isB = (a) => a && /^(BUTTON|A)$/.test(a.tagName);
  const focusables = (n) => [...n.querySelectorAll('a[href],button:not([disabled]),input,[tabindex="0"]')].filter((x) => x.offsetParent !== null);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement;
    if (title && !modal) { e.stopImmediatePropagation(); if (e.repeat || title.over || /^(Tab|Shift|Control|Alt|Meta|F\d|Audio|Volume|Print|Caps)/.test(e.code) || e.ctrlKey || e.metaKey || e.altKey || (a && a.tagName === 'A' && e.code === 'Enter')) return; e.preventDefault(); if (title.poke()) start(); return; }
    if (shooting && !modal) { photoKey(e); return; }
    if (!modal) return; const m = modal, field = a && a.tagName === 'INPUT'; e.stopImmediatePropagation();
    if (e.code === 'Tab') { const f = focusables(m.node); if (!f.length) { e.preventDefault(); return; } const i = f.indexOf(a); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    const early = e.repeat || performance.now() - m.at < (m.guard || 120);
    if (field && !/^(Escape|Enter)$/.test(e.code)) return;
    if (m.key && m.key(e, early)) { e.preventDefault(); return; }
    if (e.code === 'Escape') { e.preventDefault(); if (!early && m.escape) m.escape(); return; }
    if (/^(Enter|Space|KeyE)$/.test(e.code)) { e.preventDefault(); if (early) return; if (isB(a) && m.node.contains(a)) a.click(); else if (e.code !== 'Space' && m.go) m.go(); }
  }, true);
  addEventListener('keyup', (e) => { if (modal && e.code === 'Space' && isB(document.activeElement)) e.preventDefault(); }, true);
  /* the gamepad and the touch buttons arrive through input instead */
  function modalPad() {
    const m = modal; if (frame <= m.frame + 1 || performance.now() - m.at < (m.guard || 120)) return;
    if (I.eat('back')) { if (m.escape) m.escape(); return; }
    if (I.eat('use') || I.eat('jump')) { if (m.advance) { m.advance(); return; } const a = document.activeElement; if (isB(a) && m.node.contains(a)) a.click(); else if (m.go) m.go(); return; }
    const d = I.eat('down_') || I.eat('right') ? 1 : I.eat('up') || I.eat('left') ? -1 : 0; if (d) { const f = focusables(m.node), i = f.indexOf(document.activeElement); if (f.length) f[(i + d + f.length) % f.length].focus(); }
  }
  const closeB = (fn) => h('button.x', { 'aria-label': 'close', title: 'close (esc)', onclick: fn }, icon('close', 20));
  const btn = (label, fn, primary) => h('button.btn' + (primary ? '.primary' : ''), { onclick: fn }, label);
  const para = (t) => h('p', null, t);

  function panel(o) {
    const end = () => done(o.onClose), all = arr(o.links), few = all.length <= 3, top = few ? all : all.filter((l) => l.primary).slice(0, 2); if (!top.length && all.length) top.push(all[0]);
    const links = top.map((l) => link(l)).filter(Boolean), rest = all.filter((l) => !top.includes(l)).map((l) => link(l, 'a')).filter(Boolean);      // two buttons stay in reach, a longer list scrolls with the text
    const acts = arr(o.actions).map((a) => btn(a.label, () => { done(o.onClose); if (a.fn) a.fn(); }, a.primary));
    const facts = arr(o.facts).length ? h('dl.facts', null, ...o.facts.map((f) => h('div', null, h('dt', null, f[0]), h('dd', null, f[1])))) : null;
    const pic = o.sketch ? h('div.pic', null, h('img', { src: o.sketch, alt: '', width: 480, height: 360, decoding: 'async' })) : null;
    const node = h('section.panel.card' + (pic ? '.has-pic' : ''), null, closeB(end), h('div.scroll', null, h('div.head', null, pic, h('div.head-t', null, o.kicker ? h('p.kick', null, o.kicker) : null, h('h2', null, o.title || ''))), h('div.text', null, ...arr(o.body).map(para)), facts, rest.length ? h('ul.rest', null, ...rest.map((a) => h('li', null, a))) : null), links.length || acts.length ? h('div.btns', null, ...links, ...acts) : null);
    const s = node.querySelector('.scroll');
    open({ kind: 'k-panel', label: o.title, node, outside: end, escape: end, dismiss: o.onClose, go: end, focus: links[0] || acts[0] || node.querySelector('.x'),
      key(e) { const d = { ArrowDown: 70, KeyS: 70, ArrowUp: -70, KeyW: -70, PageDown: 300, PageUp: -300 }[e.code]; if (d) { s.scrollTop += d; return true; } return false; } }); sfx('open');
  }

  const TINTS = ['blue', 'peach', 'yellow', 'green', 'purple']; const tint = (s) => TINTS[[...String(s || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  function dialog(o) {
    const lines = arr(o.lines), choices = arr(o.choices); let i = -1, full = '', shown = 0, t0 = 0, raf = 0, picked = false;
    const out = h('p.say', { 'aria-hidden': 'true' }), sr = h('p.sr', { 'aria-live': 'polite' }), more = h('span.more', { 'aria-hidden': 'true' }, touch ? 'tap →' : 'e →'), ch = h('div.choices', { hidden: true });
    const node = h('section.talk.card', null, o.name ? h('p.name.t-' + tint(o.name), null, o.name) : null, out, sr, ch, more);
    const settle = () => { shown = full.length; out.textContent = full; const last = i >= lines.length - 1; more.hidden = last && choices.length > 0; if (last && choices.length && ch.hidden) { ch.hidden = false; ch.firstChild.focus({ preventScroll: true }); } };
    const type = (now) => { if (!modal || modal.node !== node) return; const n = clamp(Math.floor((now - t0) / 1000 * 52), 0, full.length); if (n !== shown) { if (n % 3 === 0 && full[n - 1] !== ' ') sfx('tick', { v: .1, p: 1.2 }); shown = n; out.textContent = full.slice(0, n); } if (n < full.length) raf = requestAnimationFrame(type); else settle(); };
    const next = () => { if (shown < full.length) { cancelAnimationFrame(raf); settle(); return; } if (i >= lines.length - 1) { if (!choices.length) done(o.onEnd); else settle(); return; } i++; full = String(lines[i]); shown = 0; t0 = performance.now(); sr.textContent = full; out.textContent = ''; more.hidden = true; if (G.reduced) settle(); else raf = requestAnimationFrame(type); };
    choices.forEach((c, n) => ch.append(h('button.btn', { onclick: () => { if (picked) return; picked = true; sfx('click'); close(); if (c.fn) c.fn(); if (o.onEnd) o.onEnd(); } }, choices.length > 1 && !touch ? h('kbd', null, n + 1) : null, c.label)));
    const m = open({ kind: 'k-talk', label: (o.name || 'someone') + ' says', node, escape: () => done(o.onEnd), dismiss: o.onEnd, end: () => cancelAnimationFrame(raf),
      advance() { if (ch.hidden) next(); else if (ch.contains(document.activeElement)) document.activeElement.click(); },
      key(e, early) {
        const n = /^Digit([1-9])$/.exec(e.code), f = [...ch.children]; if (n && !ch.hidden && f[n[1] - 1]) { f[n[1] - 1].click(); return true; }
        if (!ch.hidden && /^(Arrow|KeyW|KeyS)/.test(e.code)) { const d = /Up|Left|KeyW/.test(e.code) ? -1 : 1; f[(f.indexOf(document.activeElement) + d + f.length) % f.length].focus(); return true; }
        if (ch.hidden && /^(Enter|Space|KeyE)$/.test(e.code)) { if (!early) next(); return true; } return false;
      } });
    m.scrim.addEventListener('click', (e) => { if (!e.target.closest('button') && ch.hidden && performance.now() - m.at > 120) next(); }); next();
  }

  const has = (v) => v !== null && v !== undefined && v !== '';
  function intro(o) {
    const cancel = () => done(o.cancel), go = () => { close(); sfx('go', { v: .6 }); if (o.start) o.start(); }, sb = btn('start', go, true);
    const node = h('section.game.card', null, closeB(cancel), h('div.scroll', null, h('p.kick', null, 'a small game'), h('h2', null, o.title || ''), o.blurb ? h('p.blurb', null, o.blurb) : null, h('ul.how', null, ...arr(o.how).map((x) => h('li', null, x))), has(o.best) ? h('p.best', null, 'your best: ', h('b', null, o.best)) : null, h('div.btns', null, sb, btn('not now', cancel))));
    open({ kind: 'k-game', label: o.title, node, escape: cancel, dismiss: o.cancel, focus: sb, go, guard: 200 }); sfx('open');
  }
  function result(o) {
    const end = () => done(o.done), again = () => { close(); sfx('click'); if (o.again) o.again(); }, ab = o.again ? btn('again', again, true) : null, db = btn('done', end, !ab);
    const node = h('section.game.result.card', null, h('div.scroll', null, h('p.kick', null, o.title || 'finished'), has(o.score) ? h('p.score', null, o.score) : null, o.fresh ? h('p.tag', null, 'a new best') : has(o.best) ? h('p.best', null, 'your best: ', h('b', null, o.best)) : null, ...arr(o.lines).map((x) => h('p.line', null, x)), h('div.btns', null, ab, db)));
    open({ kind: 'k-game', label: (o.title || '') + ', finished', node, escape: end, dismiss: o.done, focus: ab || db, go: ab ? again : end, guard: 650 });   // the guard: nobody means the space bar they were still hammering
  }

  // ---- small things --------------------------------------------------------------------------------
  function toast(text, o = {}) { const t = h('p.toast.card', null, text); toasts.append(t); while (toasts.children.length > 3) toasts.firstChild.remove(); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 350); }, o.ms || 2600); }
  let bigT = 0; function big(text, o = {}) { clearTimeout(bigT); bigE.hidden = !has(text); if (bigE.hidden) return; bigE.textContent = text; bigE.classList.remove('pop'); void bigE.offsetWidth; bigE.classList.add('pop'); live.textContent = text; bigT = setTimeout(() => { bigE.hidden = true; }, o.ms || 900); }
  let promptOn = null; function setPrompt(l) { promptOn = l || null; if (l) { promptL.textContent = l; prompt.classList.remove('in'); void prompt.offsetWidth; prompt.classList.add('in'); live.textContent = l + (touch ? '' : ', press e'); } prompt.hidden = !l; useB.classList.toggle('hot', !!l); }
  const S = new Map(); function stat(id, label, value) {
    let s = S.get(id); if (value === null || value === undefined) { if (s) { s.n.remove(); S.delete(id); } return; }
    if (!s) { s = { l: h('span.s-l'), v: h('b.s-v') }; s.n = h('div.stat.card', null, s.l, s.v); S.set(id, s); stats.append(s.n); }
    if (s.a !== label) s.l.textContent = s.a = label; const v = String(value); if (s.b !== v) s.v.textContent = s.b = v;
  }
  function clearStats() { S.clear(); stats.replaceChildren(); }

  /* a pointer that stays over a place, and slides along the edge of the screen when the place is out of view */
  const M = new Set(); function marker(o, c = '') {
    const lab = h('span.m-l'), dist = h('span.m-d'), ar = h('span.m-a', null, icon('arrow', 16)), n = h('div.mark' + c, null, h('span.m-t', null, lab, dist), ar);
    const m = { o: { x: 0, y: 2, z: 0, ...o }, n, lab, dist, ar, set(p) { Object.assign(m.o, p); }, remove() { M.delete(m); n.remove(); } }; marks.append(n); M.add(m); return m;
  }
  function place3(m, W, H) {
    const o = m.o, c = E.cam, P = G.player, d = Math.hypot(o.x - P.x, o.z - P.z), hide = !!(o.hidden || (m.near && d < m.near)); if (m.n.hidden !== hide) m.n.hidden = hide; if (hide) return;
    const lt = o.label || ''; if (m.lt !== lt) m.lab.textContent = m.lt = lt; const ds = o.dist === false || G.takeover ? '' : Math.round(m.far ? m.far() : d) + ' m'; if (m.ds !== ds) m.dist.textContent = m.ds = ds;
    const p = E.project(o.x, o.y, o.z), px = touch ? 34 : 46, top = touch ? 70 : 54, bot = touch ? 170 : 60; let x, y, a = 0, edge = false;
    if (p && p.x > px && p.x < W - px && p.y > top && p.y < H - bot) { x = p.x; y = p.y; }
    else {
      edge = true; let dx, dy; const fx = c.target[0] - c.pos[0], fz = c.target[2] - c.pos[2], rx = o.x - c.pos[0], rz = o.z - c.pos[2];
      if (p && p.w > 1) { dx = p.x - W / 2; dy = p.y - H / 2; } else { const l = Math.hypot(fx, fz) || 1; dx = (-fz * rx + fx * rz) / l; dy = Math.abs(dx) * .4 + 1; }
      const k = Math.min((W / 2 - px) / Math.max(1e-3, Math.abs(dx)), (dy < 0 ? H / 2 - top : H / 2 - bot) / Math.max(1e-3, Math.abs(dy))); x = W / 2 + dx * k; y = H / 2 + dy * k; a = Math.atan2(dx, -dy);
    }
    if (!touch && y > H - 270 && x < 260) { if (edge && y > H - 100) { x = 290; y = H - 116; } else y = H - 280; } else if (!touch && y > H - 116 && x < 470) y = H - 116; if (x < (touch ? 0 : 330) && y < 156) y = 156; else if (x > W - (touch ? 140 : 215) && y < (touch ? 200 : 100)) { if (edge && y > 100) x = W - (touch ? 150 : 230); else y = touch ? 205 : 110; }     // not under the cards in the corners
    if (m.e !== edge) { m.e = edge; m.n.classList.toggle('edge', edge); }
    m.n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; m.ar.style.transform = edge ? `rotate(${a.toFixed(2)}rad)` : '';
  }

  // ---- touch pad ---------------------------------------------------------------------------------
  const knob = h('span.knob'), base = h('span.base', null, knob), zone = h('div.zone', { 'aria-hidden': 'true' }, base);
  const hold = (n, a) => { const on = (e) => { e.preventDefault(); n.classList.add('on'); I.press(a, true); try { n.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } }, off = () => { n.classList.remove('on'); I.press(a, false); }; n.addEventListener('pointerdown', on); n.addEventListener('pointerup', off); n.addEventListener('pointercancel', off); n.addEventListener('contextmenu', (e) => e.preventDefault()); return n; };
  const jumpB = hold(h('button.tb.jump', { tabindex: '-1', 'aria-label': 'jump' }, icon('up', 30)), 'jump'), useB = hold(h('button.tb.use', { tabindex: '-1', 'aria-label': 'use' }, 'use'), 'use');
  let running = false; const runB = h('button.tb.run', { tabindex: '-1', 'aria-label': 'run', 'aria-pressed': 'false', onclick: () => setRun(!running) }, icon('run', 24)), setRun = (v) => { running = v; runB.classList.toggle('hot', v); runB.setAttribute('aria-pressed', String(v)); if (!v) I.press('run', false); };
  const extra = h('div.extra'), pad = h('div.pad', null, zone, h('div.tbs', null, extra, runB, useB, jumpB)); root.insertBefore(pad, bigE);
  let sid = null, sx = 0, sy = 0; const R = 46;
  const stick = (e) => { let x = (e.clientX - sx) / R, y = (e.clientY - sy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } knob.style.transform = `translate(${x * R}px,${y * R}px)`; const dead = l < .14 ? 0 : 1; I.touch.x = x * dead; I.touch.y = -y * dead; };
  zone.addEventListener('pointerdown', (e) => { e.preventDefault(); if (sid !== null) return; sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (x) { /* synthetic */ } const r = zone.getBoundingClientRect(); sx = clamp(e.clientX, r.left + 62, r.right - 40); sy = clamp(e.clientY, r.top + 40, r.bottom - 62); base.style.left = sx - r.left + 'px'; base.style.top = sy - r.top + 'px'; base.classList.add('on'); stick(e); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === sid) stick(e); });
  const lift = (e) => { if (e.pointerId !== sid) return; sid = null; I.touch.x = I.touch.y = 0; knob.style.transform = base.style.left = base.style.top = ''; base.classList.remove('on'); }; zone.addEventListener('pointerup', lift); zone.addEventListener('pointercancel', lift);
  addEventListener('blur', () => { I.touch.x = I.touch.y = 0; });
  function buttons(list) { cls('extras', arr(list).length > 0); extra.replaceChildren(...arr(list).map((b) => hold(h('button.tb.small', { tabindex: '-1' }, b.label), b.action))); }

  // ---- sound (the button, the menu and the n key all end up here) ------------------------------------
  function sound() { G.audio.toggle(); paintSound(); if (!G.audio.muted) sfx('click'); }
  let wasMuted = null; function paintSound() { const m = !!(G.audio && G.audio.muted); if (m === wasMuted) return; wasMuted = m; bSound.replaceChildren(icon(m ? 'mute' : 'sound')); const t = m ? 'sound is off (n)' : 'sound is on (n)'; bSound.title = t; bSound.setAttribute('aria-label', t); }

  // ---- drawing the island as a marker map -------------------------------------------------------------
  const MR = 130;    // the map shows this many metres from the middle to each edge
  const LIGHT = { sea: '#d3e4ea', shoal: '#e0edf0', sand: '#f1e4c3', grass: '#d3e3bf', hill: ['#dcdccf', '#d3d1c6', '#cbc8bd'], ink: '#3b3835', road: '#f7f1e4', roof: '#faf5ea', tree: '#a9c795', line: .3 };
  const DARK = { sea: '#14212b', shoal: '#1b303a', sand: '#5a5340', grass: '#2c3a31', hill: ['#3a463e', '#48534c', '#59625c'], ink: '#e6dfd0', road: '#a09b8e', roof: '#56605c', tree: '#38503d', line: .16 };
  const PADC = { dslabs: '#9CCDE8', indiaapi: '#B7DFA4', workshops: '#F6BD78', library: '#CDB6EC', homelab: '#9CCDE8', arcade: '#F7DD72', home: '#F6BD78', harbour: '#9CCDE8', plaza: '#D1D1D1', mountain: '#D1D1D1', forest: '#B7DFA4', alley: '#CDB6EC', cove: '#F7DD72' };
  const maps = {};
  function island(px, dark) {
    const key = px + (dark ? 'd' : 'l'); if (maps[key]) return maps[key]; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), K = dark ? DARK : LIGHT, s = px / (MR * 2), X = (v) => (v + MR) * s, r = rng(7), lw = Math.max(1, px / 520);
    g.fillStyle = K.sea; g.fillRect(0, 0, px, px); g.lineCap = g.lineJoin = 'round';
    const at = (i) => X(i * CELL - HALF), sz = CELL * s, i0 = Math.floor((HALF - MR) / CELL), i1 = cells - i0;
    for (let j = i0; j < i1; j++) for (let i = i0; i < i1; i++) { const y = cell(i, j); if (y < -1.6) continue; const x = (i + .5) * CELL - HALF, z = (j + .5) * CELL - HALF, lab = Math.abs(x) < 24 && z < -76; g.fillStyle = y < 0 ? K.shoal : y < 1.6 ? K.sand : y < 3.6 ? K.grass : lab ? K.hill[0] : K.hill[Math.min(2, Math.floor((y - 3.6) / 5))]; g.fillRect(at(i) - .3, at(j) - .3, sz + .6, sz + .6); }
    // the pads, as a loose patch of marker
    for (const k in PLACES) { if (k === 'mountain') continue; const p = PLACES[k], n = 4, q = (a, b) => g.lineTo(X(p.x + a * p.hw * .94) + (r() - .5) * 3 * s, X(p.z + b * p.hd * .94) + (r() - .5) * 3 * s); g.globalAlpha = dark ? .16 : .42; g.fillStyle = PADC[k]; g.globalAlpha *= dark ? .55 : 1; g.beginPath(); for (let t = 0; t < n; t++) q(-1 + 2 * t / n, -1); for (let t = 0; t < n; t++) q(1, -1 + 2 * t / n); for (let t = 0; t < n; t++) q(1 - 2 * t / n, 1); for (let t = 0; t < n; t++) q(-1, 1 - 2 * t / n); g.closePath(); g.fill(); g.globalAlpha = 1; }
    // coast and steps
    const run = (test, w, al) => { g.strokeStyle = K.ink; g.lineWidth = w; g.globalAlpha = al; g.beginPath(); for (let j = i0; j < i1; j++) for (let i = i0; i < i1; i++) { const y = cell(i, j); if (test(y, cell(i + 1, j))) { g.moveTo(at(i + 1), at(j)); g.lineTo(at(i + 1), at(j + 1)); } if (test(y, cell(i, j + 1))) { g.moveTo(at(i), at(j + 1)); g.lineTo(at(i + 1), at(j + 1)); } } g.stroke(); g.globalAlpha = 1; };
    run((a, b) => (a > 0) !== (b > 0), lw * 1.7, .85); run((a, b) => a > 1.9 && b > 1.9 && Math.abs(a - b) > .4, lw * .8, K.line);
    // roads: ink first, paper on top
    const roads = (w, col, dash) => { g.strokeStyle = col; g.setLineDash(dash || []); g.lineCap = dash ? 'butt' : 'round'; g.lineWidth = dash ? w : RING.w * s + w; g.beginPath(); g.arc(X(0), X(0), RING.r * s, 0, PI2); g.stroke(); for (const p of SPOKES) { g.lineWidth = dash ? w : p.w * s + w; g.beginPath(); g.moveTo(X(p.x0), X(p.z0)); g.lineTo(X(p.x1), X(p.z1)); g.stroke(); } g.setLineDash([]); g.lineCap = 'round'; };
    roads(lw * 2.4, dark ? '#1b2420' : '#6b6660'); roads(0, K.road); if (!dark) { g.globalAlpha = .35; roads(lw, K.ink, [s * 2.4, s * 2.4]); g.globalAlpha = 1; }
    // whatever is solid, seen from above
    const list = []; G.phys.near(0, 0, MR, (o) => { if (!o.sensor && Math.max(Math.abs(o.x), Math.abs(o.z)) < MR) list.push(o); }); list.sort((a, b) => a.y1 - b.y1);
    const town = G.town ? G.town.all : [];
    for (const o of list) {
      if (o.y1 - height(o.x, o.z) < 1.4 || o.vehicle || town.some((b) => b.holds(o.x, o.z, 1.2))) continue;
      if (o.kind === 'cyl') { if (o.r < .22 || o.r > 9) continue; g.beginPath(); g.arc(X(o.x), X(o.z), Math.max(o.r, 1.1) * s, 0, PI2); g.fillStyle = o.r < 1.4 ? K.tree : K.roof; g.fill(); g.lineWidth = lw * .7; g.strokeStyle = K.ink; g.globalAlpha = .45; g.stroke(); g.globalAlpha = 1; continue; }
      const area = o.hw * o.hd; if (area < 1.1 || o.hw > 24 || o.hd > 24) continue; const w = o.hw * s, d = o.hd * s; g.save(); g.translate(X(o.x), X(o.z)); g.rotate(-o.yaw); g.fillStyle = K.roof; g.fillRect(-w, -d, w * 2, d * 2);
      if (area > 5) { g.fillStyle = PADC[placeAt(o.x, o.z)] || '#D1D1D1'; g.globalAlpha = dark ? .3 : .55; g.fillRect(-w, -d, w * 2, d * 2); } g.globalAlpha = .85; g.lineWidth = lw * (area > 5 ? 1.3 : .8); g.strokeStyle = K.ink; g.strokeRect(-w, -d, w * 2, d * 2); g.restore();
    }
    // the buildings you can go into: one clean block each in their own colour, with a gap where the door is
    for (const b of town) { g.save(); g.translate(X(b.x), X(b.z)); g.rotate(-b.yaw); const w = b.w * s, d = b.d * s, q = Math.min(w, d) * .12; g.beginPath(); g.moveTo(-w / 2, -d / 2); g.lineTo(w / 2, -d / 2); g.lineTo(w / 2, d / 2 - q); g.quadraticCurveTo(w / 2, d / 2, w / 2 - q, d / 2); g.lineTo(-w / 2 + q, d / 2); g.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - q); g.closePath(); g.fillStyle = b.accent; g.globalAlpha = .92; g.fill(); g.globalAlpha = 1; g.lineWidth = lw * 1.3; g.strokeStyle = dark ? 'rgba(255,246,230,.75)' : K.ink; g.stroke(); const o = b.doors[0]; if (o) { g.fillStyle = '#ffe2a8'; g.fillRect((o.x - o.w / 2) * s, d / 2 - lw * 1.6, o.w * s, lw * 3.4); } g.restore(); }
    if (px > 700) { g.strokeStyle = K.ink; g.globalAlpha = .28; g.lineWidth = lw * 1.1; for (let n = 0; n < 90; n++) { const x = (r() - .5) * 1.92 * MR, z = (r() - .5) * 1.92 * MR; if (height(x, z) > -2.4 || height(x + 8, z) > -2 || height(x - 5, z) > -2) continue; g.beginPath(); g.moveTo(X(x - 3), X(z)); g.quadraticCurveTo(X(x - 1.5), X(z - 1.8), X(x), X(z)); g.quadraticCurveTo(X(x + 1.5), X(z + 1.5), X(x + 3), X(z - .3)); g.stroke(); } g.globalAlpha = 1; }
    return maps[key] = c;
  }

  // ---- places, games and packets, however the other modules spell them ----------------------------------
  function spots() {
    const out = [], add = (o, kind) => { if (!o || !num(o.x) || !num(o.z)) return; const name = o.name || o.label || o.title || o.id; if (!name || out.some((q) => q.name === name && Math.hypot(q.x - o.x, q.z - o.z) < 20)) return; out.push({ name: String(name), x: o.x, z: o.z, blurb: o.blurb || o.text || o.desc || '', href: o.href || o.url || (typeof o.link === 'string' ? o.link : ''), kind: o.kind === 'game' ? 'game' : kind, game: kind === 'game' ? o.id : null, id: o.id || null, door: !!o.door, accent: o.accent || null, at: o.at || o.stand || null, yaw: o.yaw }); };
    for (const o of arr(G.landmarks)) add(o, 'place'); for (const g of G.games.list) add(g, 'game');
    for (const k in PLACES) { const p = PLACES[k]; if (!out.some((q) => q.name === p.name || (q.kind === 'place' && Math.abs(q.x - p.x) < p.hw && Math.abs(q.z - p.z) < p.hd))) add({ id: k, name: p.name, x: p.x, z: p.z, blurb: SAY[k] + '.' }, 'place'); }
    return out;
  }
  function packs() {
    const p = G.packets; if (p === undefined || p === null) return null; if (num(p)) return { n: p, list: [] };
    const list = arr(Array.isArray(p) ? p : p.positions || p.list || p.items).filter((q) => q && typeof q === 'object'), got = (q) => q.got || q.taken || q.found || q.off, n = [p.count, p.got, p.n, p.found].find(num);
    return { n: n === undefined ? list.filter(got).length : n, total: num(p.total) ? p.total : list.length || undefined, list: list.filter((q) => num(q.x) && !got(q)) };
  }

  // ---- the round trip: fade, move, look at the thing ----------------------------------------------------
  function blink(fn) { if (G.reduced) { fn(); return; } fade.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => fade.classList.remove('on'), 90); }, 240); }
  function freeSpot(s) {
    const ok = (x, z) => {
      const g = height(x, z), y = G.phys.groundAt(x, z); if (g < .4 || Math.abs(y - g) > .7) return false; for (let a = 0; a < 6.2; a += 1.57) if (Math.abs(height(x + Math.sin(a) * .9, z + Math.cos(a) * .9) - g) > .7) return false;
      let free = true; G.phys.near(x, z, 1.1, (c) => { if (!c.sensor && c.y1 > g + .7 && c.y0 < g + 1.9 && G.phys.over(c, x, z, .8)) free = false; }); return free;
    };
    if (s.at) { const a = Array.isArray(s.at) ? { x: s.at[0], z: s.at[1] } : s.at; if (num(a.x) && ok(a.x, a.z)) return a; }
    // the front first (+z, or the way the thing faces), then around it, then further out
    const f = num(s.yaw) ? s.yaw : 0; for (let r = 2.2; r < 26; r += 1.1) for (let i = 0; i < 16; i++) { const a = f + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 8, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (ok(x, z)) return { x, z }; }
    return { x: 0, z: 8.5 };
  }
  function travel(s) {
    close(); blink(() => {
      const P = G.player, V = P.vehicle, VS = G.vehicles; if (V) { if (V.exit) V.exit(); else if (V.leave) V.leave(); else if (VS && VS.exit) VS.exit(V); else if (VS && VS.leave) VS.leave(V); } if (P.vehicle) { toast('get out of that first.'); return; }
      const p = freeSpot(s); P.teleport(p.x, p.z, s.door && num(s.yaw) ? s.yaw : Math.atan2(s.x - p.x, s.z - p.z)); lastPlace = placeAt(p.x, p.z); sfx('whoosh', { v: .5 }); toast(s.name);
    });
  }

  const glyph = (s) => GLYPH[s.id] || (s.kind === 'game' ? 'play' : 'pin');
  // ---- map screen ------------------------------------------------------------------------------------------
  const plainLists = () => [...document.querySelectorAll('#plain ul[data-list]')].map((ul) => { const c = ul.cloneNode(true); return h('div.pl', null, h('h3', null, ul.dataset.list), c); });
  function openMap() {
    if (title || shooting || G.games.active || G.takeover) return; const all = spots(), seen = new Set(G.save.get('seen', [])), doors = all.filter((s) => s.door), end = () => done(), way = (s) => { close(); if (G.nav) G.nav.go({ ...s, x: s.at ? (s.at.x ?? s.at[0]) : s.x, z: s.at ? (s.at.z ?? s.at[1]) : s.z }); }, dark = html.classList.contains('dim'), q = G.quest, P = G.player, pc = (v) => (v + MR) / (2 * MR) * 100 + '%';
    const cv = h('canvas', { width: 1200, height: 1200, 'aria-hidden': 'true' }), lines = document.createElementNS(NS, 'svg'), wrap = h('div.sheet', null, cv, lines), info = h('div.pick', { 'aria-live': 'polite' }); lines.setAttribute('class', 'leads'); lines.setAttribute('aria-hidden', 'true');
    const me = h('span.me', { 'aria-hidden': 'true' }, icon('arrow', 20)); me.style.left = pc(P.x); me.style.top = pc(P.z); me.style.transform = `translate(-50%,-50%) rotate(${Math.PI - P.yaw}rad)`;
    const pins = all.map((s, i) => { const b = h('button.pin.pin-' + s.kind, { 'aria-label': s.name + (s.kind === 'game' ? ', a game' : ''), title: s.name, onclick: (e) => { e.stopPropagation(); pick(i); }, ondblclick: () => way(s) }, h('span.dot', { style: s.accent ? 'background:' + s.accent : null }, icon(glyph(s), 13)), h('span.lab', null, s.name)); if (seen.has(s.id)) b.classList.add('seen'); b.style.left = pc(s.x); b.style.top = pc(s.z); return b; });
    const pick = (i, free) => { pins.forEach((p, n) => p.classList.toggle('sel', n === i)); flagW.hidden = !free; const s = free || all[i], best = s.game ? G.games.best(s.game) : null; info.replaceChildren(...[h('p.kick', null, s.free ? 'anywhere you like' : s.kind === 'game' ? 'a game' : seen.has(s.id) ? 'a place. you have been inside' : s.door ? 'a place. the door is open' : 'a place'), h('h3', null, s.name), s.blurb ? para(s.blurb) : null, has(best) && typeof best !== 'object' ? h('p.best', null, 'your best: ', h('b', null, best)) : null, h('div.btns', null, btn('show me the way', () => way(s), true), s.free ? null : btn('drop me there', () => travel(s)), s.href ? link({ label: /^mailto:/.test(s.href) ? 'write an email' : 'open the page', href: s.href }) : null)].filter(Boolean)); sfx('click', { v: .5 }); };
    if (q && num(q.x)) { const f = h('span.qflag', { 'aria-hidden': 'true' }, icon('flag', 22)); f.style.left = pc(q.x); f.style.top = pc(q.z); wrap.append(f); }
    info.append(...[h('p.kick', null, 'the map'), h('h3', null, G.nav && G.nav.way ? 'on the way to ' + G.nav.way.name : 'where to'), h('p.hint', null, 'pick a place, or anywhere on the island. follow the arrows from there.'), doors.length ? h('p.hint', null, 'been inside ' + doors.filter((s) => seen.has(s.id)).length + ' of ' + doors.length + ' buildings.') : null, h('div.btns', null, G.nav && G.nav.way ? btn('forget it', () => { G.nav.clear(); end(); }) : null, q && q.text && !q.done && num(q.x) ? btn('next: ' + q.text, () => { if (G.nav) G.nav.clear(); end(); }) : null)].filter(Boolean));
    const flagW = h('span.qflag.w', { 'aria-hidden': 'true', hidden: true }, icon('pin', 24)), W0 = G.nav && G.nav.way; if (W0) { flagW.hidden = false; flagW.style.left = pc(W0.x); flagW.style.top = pc(W0.z); }
    wrap.addEventListener('click', (e) => { const r = wrap.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * 2 - 1) * MR, z = ((e.clientY - r.top) / r.height * 2 - 1) * MR; if (height(x, z) < .4) return; flagW.style.left = pc(x); flagW.style.top = pc(z); pick(-1, { name: 'this spot', x, z, free: true, kind: 'place', blurb: Math.round(Math.hypot(x - P.x, z - P.z)) + ' m from where you stand.' }); });
    if (G.nav && G.nav.points.length > 1) { const l = document.createElementNS(NS, 'polyline'); l.setAttribute('points', [[P.x, P.z], ...G.nav.points].map(([x, z]) => ((x + MR) / (2 * MR) * 100).toFixed(2) + ',' + ((z + MR) / (2 * MR) * 100).toFixed(2)).join(' ')); const v = document.createElementNS(NS, 'svg'); v.setAttribute('viewBox', '0 0 100 100'); v.setAttribute('class', 'trail'); v.append(l); wrap.append(v); }
    wrap.append(...pins, flagW, me);
    const node = h('section.atlas.card', null, closeB(end), h('div.left', null, wrap), h('div.right', null, info, h('div.plain', null, h('p.kick', null, 'or skip the walking'), ...plainLists(), h('p.foot', null, link({ label: 'the normal site', href: '/' }, 'a')))));
    const near = all.map((s, i) => [Math.hypot(s.x - P.x, s.z - P.z), i]).sort((a, b) => a[0] - b[0])[0], lay = () => layLabels(wrap, lines, pins, all, me), ro = new ResizeObserver(lay);
    open({ kind: 'k-map', label: 'map of the island', node, outside: end, escape: end, end: () => ro.disconnect(), focus: near ? pins[near[1]] : null,
      key(e, early) {
        if (e.code === 'KeyM') { if (!early) end(); return true; } const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code], i = pins.indexOf(document.activeElement); if (!d || i < 0) return false;
        let b = -1, bd = 1e9; all.forEach((s, n) => { const x = s.x - all[i].x, z = s.z - all[i].z, al = x * d[0] + z * d[1], v = al + (Math.abs(x * d[1]) + Math.abs(z * d[0])) * 2.2; if (n !== i && al > .5 && v < bd) { bd = v; b = n; } }); if (b >= 0) { pins[b].focus({ preventScroll: true }); pick(b); } return true;
      } });
    cv.getContext('2d').drawImage(island(1200, dark), 0, 0); ro.observe(wrap); lay(); sfx('open');
  }
  /* put every name next to its dot without covering another one; further away gets a thin line back to the dot */
  function layLabels(wrap, svg, pins, all, me) {
    const W = wrap.clientWidth; if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${W}`); svg.replaceChildren(); const small = W < 470; wrap.classList.toggle('tiny', small);
    const pt = all.map((s) => [(s.x + MR) / (2 * MR) * W, (s.z + MR) / (2 * MR) * W]), boxes = pt.map((p) => [p[0] - 11, p[1] - 11, p[0] + 11, p[1] + 11]), segs = []; boxes.push([me.offsetLeft - 9, me.offsetTop - 9, me.offsetLeft + 9, me.offsetTop + 9]); { const a = wrap.closest('.card').querySelector('.x').getBoundingClientRect(), b = wrap.getBoundingClientRect(); boxes.push([a.left - b.left, a.top - b.top, a.right - b.left, a.bottom - b.top]); }
    const clash = (a, skip) => boxes.some((b, i) => i !== skip && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]), o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cross = (p, q) => segs.some((s) => o(p, q, s[0]) * o(p, q, s[1]) < 0 && o(s[0], s[1], p) * o(s[0], s[1], q) < 0);
    // the middle is the crowded part, so it chooses first
    const order = all.map((s, i) => i).sort((a, b) => Math.hypot(all[a].x, all[a].z) - Math.hypot(all[b].x, all[b].z));
    for (const i of order) {
      const lab = pins[i].lastChild; lab.style.left = lab.style.top = ''; pins[i].classList.remove('bare'); const w = lab.offsetWidth, hh = lab.offsetHeight, [x, y] = pt[i], out = Math.atan2(y - W / 2, x - W / 2); let best = null, bs = 1e9; if (!w) continue;
      for (const r of small ? [13, 19] : [13, 17, 26, 38, 54, 74, 96]) {
        for (let k = 0; k < 24; k++) {
          const a = k * PI2 / 24, c = Math.cos(a), s = Math.sin(a), ex = x + c * r, ey = y + s * r, bx = c > .3 ? ex : c < -.3 ? ex - w : ex - w / 2, by = s > .8 ? ey : s < -.8 ? ey - hh : ey - hh / 2 + s * hh * .4, b = [bx - 1, by - 1, bx + w + 1, by + hh + 1];
          if (b[0] < 3 || b[1] < 3 || b[2] > W - 3 || b[3] > W - 3 || clash(b, i)) continue; const score = r + (1 - Math.cos(a - out)) * r * .25 + (Math.abs(s) > .5 ? 3 : 0) + (r > 16 && cross([x, y], [ex, ey]) ? 60 : 0); if (score < bs) { bs = score; best = [bx, by, ex, ey, r, b]; }
        }
        if (best && bs < r * 1.5) break;
      }
      pins[i].classList.toggle('bare', !best); if (!best) { if (x > W / 2) lab.style.left = -9 - w + 'px'; continue; } lab.style.left = best[0] - x + 'px'; lab.style.top = best[1] - y + 'px'; boxes.push(best[5]);
      if (best[4] > 19) { segs.push([[x, y], [best[2], best[3]]]); const l = document.createElementNS(NS, 'path'); l.setAttribute('d', `M${x} ${y}L${best[2]} ${best[3]}`); svg.append(l); }
    }
  }

  // ---- menu ---------------------------------------------------------------------------------------------------
  const KEYS = [[['w', 'a', 's', 'd'], 'walk, arrows too'], [['shift'], 'run'], [['space'], 'jump'], [['e'], 'read, talk, drive'], [['mouse', 'wheel'], 'look, zoom. no button to hold'], [['m'], 'map, and the way there'], [['p'], 'photo'], [['q'], 'wave, or worse'], [['c'], 'change hat'], [['h'], 'horn'], [['t'], 'skip some hours'], [['n'], 'sound'], [['esc'], 'this, or leave a game']];
  const TKEYS = [['left thumb', 'walk'], ['drag anywhere else', 'look around'], ['use', 'read, talk, drive'], ['up arrow', 'jump'], ['double arrow', 'run, it stays on'], ['the little map', 'opens the big one']];
  const hats = () => { const T = G.hats; return T ? arr(T.list).map((q) => typeof q === 'string' ? { id: q, name: q, got: true } : { id: q.id ?? q.name, name: q.name || q.label || q.id, got: !(q.locked === true || q.got === false || q.owned === false || q.unlocked === false || (typeof T.has === 'function' && !T.has(q.id ?? q.name))), hint: q.hint || q.how || '' }) : []; };
  const T0 = E.tier; let gfxNow = G.save.get('gfx', G.low ? 'low' : 'high'); function gfx(v) { gfxNow = v; G.save.set('gfx', v); E.tier = v === 'low' ? 'low' : T0; E.ratio = v === 'low' ? .7 : G.low ? .75 : 1; }
  function openMenu() {
    if (title || G.takeover || G.games.active) return; if (shooting) photo(false); const end = () => done(), pressed = (b, v) => b.setAttribute('aria-pressed', String(!!v));
    const out = h('output', null), range = h('input', { type: 'range', min: 0, max: 23.75, step: .25, 'aria-label': 'time of day' }), clock = h('button.chip', { 'aria-pressed': String(!!G.clock) }, 'let time pass'), say = () => { out.textContent = hourText(G.hour); range.setAttribute('aria-valuetext', hourText(G.hour)); }; range.value = G.hour; say();
    range.addEventListener('input', () => { G.hour = +range.value; G.clock = false; pressed(clock, false); say(); }); clock.addEventListener('click', () => { G.clock = !G.clock; pressed(clock, G.clock); });
    const seg = (label, opts, cur, fn) => { const bs = opts.map(([v, t]) => h('button.chip', { 'aria-pressed': String(v === cur), onclick: () => { fn(v); bs.forEach((b, i) => pressed(b, opts[i][0] === v)); } }, t)); return h('div.set', { role: 'group', 'aria-label': label }, h('span.set-l', null, label), h('div.chips', null, ...bs)); };
    const snd = seg('sound', [[true, 'on'], [false, 'off']], !G.audio.muted, (v) => { if (v === !!G.audio.muted) sound(); }), gf = seg('graphics', [['high', 'sharp'], ['low', 'light']], gfxNow, gfx);
    const list = hats(), T = G.hats, worn = () => { const c = T.current ?? T.worn ?? null; return c && typeof c === 'object' ? c.id : c; }, next = list.find((q) => !q.got && q.hint);
    if (T) list.unshift({ id: null, name: 'just the box', got: true }); const mark = () => hb.forEach((b, i) => pressed(b, list[i].id === worn()));
    const hb = list.map((q) => h('button.chip', { disabled: !q.got, title: q.got ? null : q.hint, onclick: () => { T.wear(q.id); mark(); } }, q.name)); if (T) mark();
    const ward = T ? h('div.set.tall', { role: 'group', 'aria-label': 'wardrobe' }, h('span.set-l', null, 'wardrobe'), h('div.chips', null, ...hb), next ? h('p.note', null, next.name + ': ' + next.hint + '.') : null) : null;
    const reset = h('div.reset'), idle = () => { const b = h('button.textlink', { onclick: ask }, 'start over'), had = reset.contains(document.activeElement); reset.replaceChildren(b); if (had) b.focus(); };
    function ask() { const no = btn('keep it', idle); reset.replaceChildren(h('span', null, 'forget every score, hat and packet?'), btn('yes, forget', () => { try { localStorage.removeItem('boxworld'); sessionStorage.removeItem('boxworld.at'); } catch (e) { /* nothing was kept */ } leaving = true; location.reload(); }), no); no.focus(); } idle();
    const keys = h('dl.keys' + (touch ? '.t' : ''), null, ...(touch ? TKEYS : KEYS).map(([a, b]) => h('div', null, h('dt', null, ...(touch ? [a] : a.map((k) => h('kbd', null, k)))), h('dd', null, b))));
    const res = btn('resume', end, true), node = h('section.menu.card', null, closeB(end), h('div.scroll', null, h('h2', null, 'paused'), h('p.hint', null, 'the sea is still moving. nothing else is.'), h('div.btns', null, res, btn('map', openMap), btn('photo', () => { close(true); photo(true); }), link({ label: 'the normal site', href: '/' })), h('div.cols', null, h('div', null, h('h3', null, 'controls'), keys), h('div', null, h('h3', null, 'settings'), h('div.set.tall', null, h('span.set-l', null, 'time of day ', out), range, h('div.chips', null, clock)), snd, gf, ward, reset))));
    open({ kind: 'k-menu', label: 'paused', node, outside: end, escape: end, focus: res, go: end }); sfx('open');
  }

  // ---- photo mode ------------------------------------------------------------------------------------------------
  let shooting = false, idleT = 0, ph = null; const stamp = h('p.stamp', { hidden: true }, 'dharun.dev/world'), save = btn('save the picture', () => snap(), true);
  const bar = h('div.photobar.card', { hidden: true, role: 'group', 'aria-label': 'photo mode' }, save, btn('done', () => photo(false)), h('span.hint', null, touch ? 'drag to look around' : 'drag to look, wheel to zoom, wasd to move')); root.append(bar, stamp);
  const wake = () => { idleT = 0; cls('idle', false); }; addEventListener('pointermove', wake); addEventListener('pointerdown', wake); addEventListener('focusin', wake);
  function photo(on) {
    if (on === shooting || (on && (title || modal || G.takeover || G.games.active || G.cam.override))) return; shooting = on; cls('photo', on); hud.inert = on; pad.inert = on; bar.hidden = stamp.hidden = !on; G.paused = on; wake();
    if (on) { const c = E.cam, P = G.player, t = [P.x, P.y + 1.2, P.z], d = [c.pos[0] - t[0], c.pos[1] - t[1], c.pos[2] - t[2]], l = Math.hypot(...d) || 5; ph = { t, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(clamp(d[1] / l, -1, 1)), dist: clamp(l, 2, 40), sm: l }; G.cam.override = orbit; sfx('click'); }
    else { if (G.cam.override === orbit) G.cam.override = null; ph = null; quietEsc = frame + 2; if (document.activeElement) document.activeElement.blur(); }
  }
  function orbit(cam, dt) {
    const L = I.look(), a = I.axis(), p = ph, P = G.player; p.yaw -= L.x; p.pitch = clamp(p.pitch + L.y, -.5, 1.5); p.dist = clamp(p.dist + L.zoom * (p.dist * .12 + .2), 1.4, 90); p.sm = damp(p.sm, p.dist, 10, dt);
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), v = dt * (3 + p.dist * .7), T = p.t; T[0] += (s * a.y - c * a.x) * v; T[2] += (c * a.y + s * a.x) * v; if (I.down('jump')) T[1] += v * .6; if (I.down('run')) T[1] -= v * .6; const far = Math.hypot(T[0] - P.x, T[2] - P.z); if (far > 45) { T[0] = P.x + (T[0] - P.x) * 45 / far; T[2] = P.z + (T[2] - P.z) * 45 / far; } T[1] = clamp(T[1], height(T[0], T[2]) + .3, 45);
    const cp = Math.cos(p.pitch), dx = -s * cp, dy = Math.sin(p.pitch), dz = -c * cp, d = Math.max(.8, G.phys.ray(T[0], T[1], T[2], dx, dy, dz, p.sm + .3) - .3); cam.pos[0] = T[0] + dx * d; cam.pos[1] = Math.max(.3, T[1] + dy * d); cam.pos[2] = T[2] + dz * d; for (let i = 0; i < 3; i++) cam.target[i] = T[i]; cam.fov = damp(cam.fov, 48, 5, dt); cam.roll = 0;
  }
  function photoKey(e) {
    const b = isB(document.activeElement), hit = (fn) => { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) fn(); };
    if (e.code === 'Escape' || e.code === 'KeyP') hit(() => photo(false)); else if ((e.code === 'Enter' || e.code === 'KeyE') && !b) hit(snap);
  }
  /* printed on paper, with the address underneath */
  function snap() {
    G.step(0); const cv = E.canvas, w = cv.width, hh = cv.height, m = Math.round(Math.min(w, hh) * .035), foot = Math.round(m * 1.6), c = document.createElement('canvas'), g = c.getContext('2d'), f = Math.round(m * .72), y = hh + m + (m + foot) / 2; c.width = w + m * 2; c.height = hh + m * 2 + foot;
    g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, m, m); g.strokeStyle = '#3b3835'; g.lineWidth = Math.max(1.5, m * .06); g.strokeRect(m, m, w, hh); g.fillStyle = '#3b3835'; g.textBaseline = 'middle'; g.font = '900 ' + f + 'px Merriweather, Georgia, serif'; g.fillText('box world', m, y); g.font = '300 ' + f + 'px Merriweather, Georgia, serif'; g.textAlign = 'right'; g.fillText('dharun.dev/world', w + m, y);
    c.toBlob((b) => { if (!b) return; const u = URL.createObjectURL(b), a = h('a', { href: u, download: 'box-world.png' }); root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); save.textContent = 'saved'; setTimeout(() => { save.textContent = 'save the picture'; }, 1600); }, 'image/png'); G.lastPhoto = c; sfx('click');
  }

  // ---- title ---------------------------------------------------------------------------------------------------------
  /* the opening itself lives in intro.js; this is where it hands over to the game */
  let title = null, leaving = false; title = makeIntro(G, { h, root, touch, onStart: () => start() }); hud.inert = true; pad.inert = true; cls('titled', true);
  function start() {
    const T = title; if (!T || T.over) return; if (document.activeElement) document.activeElement.blur(); if (!touch && I.lock) I.lock(true); const C = G.cam, P = G.player;
    try { const s = JSON.parse(sessionStorage.getItem('boxworld.at') || 'null'); if (s && !G.q.has('x') && Date.now() - s.t < 36e5) P.teleport(s.x, s.z, s.yaw, s.y); else P.yaw = C.yaw; } catch (e) { /* start in the middle */ }
    T.leave(P, C, () => { title = null; hud.inert = false; pad.inert = false; cls('titled', false); G.start(); lastPlace = ''; });
  }
  addEventListener('pointerdown', (e) => { if (!title || title.over || e.target.closest('a, button')) return; if (title.poke()) start(); });
  G.on('loading', (m) => { if (title) title.loading(m); }); G.on('light', (v) => { if (title) title.light(v); });
  G.on('ready', () => {
    if (gfxNow === 'low') gfx('low'); paintSound(); setTimeout(() => island(1200, true), 400);
    if (G.q.has('skip')) { title.node.remove(); if (window.Stars) window.Stars.stop(); title.tick = () => {}; const F = E.fx; title.leave = null; title = null; hud.inert = false; pad.inert = false; cls('titled', false); G.stopIntro = true; F.gain = [1, 1, 1]; return; }
    G.cam.override = title.drift; title.ready();
  });
  /* remember the spot, so coming back from a page doesn't mean starting over */
  addEventListener('pagehide', () => { const P = G.player; if (leaving || !G.playing || !P) return; const s = P.vehicle || !P.grounded ? P.safe : P; try { sessionStorage.setItem('boxworld.at', JSON.stringify({ x: s.x, y: s.y, z: s.z, yaw: P.yaw, t: Date.now() })); } catch (e) { /* fine */ } });

  // ---- every frame ----------------------------------------------------------------------------------------------------------
  let lastPlace = 'plaza', placeT = 0, slowT = 0, qm = null, qref = null, qway = null, qtext = '', packS = '';
  function showPlace(k) { title3(PLACES[k].name, SAY[k] || ''); }
  function title3(name, sub, c) { place.children[0].textContent = name; place.children[2].textContent = sub; place.style.setProperty('--c', c || 'var(--amber)'); place.hidden = false; place.classList.remove('in'); void place.offsetWidth; place.classList.add('in'); live.textContent = name; clearTimeout(placeT); placeT = setTimeout(() => { place.hidden = true; }, 3600); }
  /* one thing off the list: what it was, and what is next */
  let passT0 = 0; function passed(t, sub) { passT.textContent = t; passS.textContent = sub || ''; pass.hidden = false; pass.classList.remove('in'); void pass.offsetWidth; pass.classList.add('in'); root.classList.add('passing'); clearTimeout(passT0); setTimeout(() => root.classList.remove('passing'), 2600); passT0 = setTimeout(() => { pass.hidden = true; }, 4600); }
  G.on('inside', (b) => { if (!b || !G.playing) return; const l = (G.landmarks || []).find((q) => q.b === b); title3(l ? l.name : b.name, l ? l.blurb : '', b.accent); const seen = G.save.get('seen', []); if (!seen.includes(b.id)) G.save.set('seen', [...seen, b.id]); });
  function drawQuest() {
    const w = G.nav && G.nav.way, q = w ? { text: w.name, x: w.x, z: w.z } : G.quest, was = qtext; qref = G.quest; qway = w; qtext = q ? (w ? '>' : '') + q.text : ''; quest.hidden = !q || !q.text; quest.classList.toggle('way', !!w);
    if (q && qtext !== was) { questK.textContent = w ? 'going to' : G.quest.done ? 'nothing left to do' : num(G.quest.n) ? 'next, ' + (G.quest.n + 1) + ' of ' + G.quest.of : 'next'; questT.textContent = q.text || ''; questD.textContent = ''; quest.classList.remove('new'); void quest.offsetWidth; quest.classList.add('new'); }
    if (!q || !num(q.x) || !num(q.z)) { if (qm) { qm.remove(); qm = null; } return; } const o = { x: q.x, z: q.z, y: (q.y ?? Math.max(0, height(q.x, q.z))) + 2.5 }; if (qm) qm.set(o); else { qm = marker(o, '.quest-m'); qm.near = 9; qm.far = () => G.nav ? G.nav.left || 0 : 0; }
  }
  G.on('way', drawQuest);
  G.on('quest', drawQuest); G.on('gamestop', () => { quietEsc = frame + 1; buttons(); });

  /* small round marks float on everything you can use nearby. the one 'e' would use opens into its label */
  function spots3(W, H) {
    const P = G.player, F = G.focus, head = E.project(P.x, P.y + 1.62, P.z), list = G.nearby || []; let n = 0;
    for (const i of list) {
      if (i === F && promptOn) continue; const q = dots[n], d = Math.hypot(i.x - P.x, i.z - P.z), p = i.dot ? E.project(...i.dot) : E.project(i.x, i.y + 1.5, i.z); if (!q) break; if (!p || p.x < 20 || p.x > W - 20 || p.y < 60 || p.y > H - 30 || p.w < 1) continue; n++;
      const k = KIND(i); if (q.k !== k) { q.k = k; q.n.replaceChildren(icon(k, 15)); } if (q.n.hidden) q.n.hidden = false; q.n.style.opacity = clamp((10 - d) / 3.5, 0, .95).toFixed(2); q.n.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${clamp(1.25 - d * .055, .62, 1.05).toFixed(2)})`;
    }
    for (; n < dots.length; n++) if (!dots[n].n.hidden) dots[n].n.hidden = true;
    if (!promptOn || touch) return; const o = F ? (F.dot ? E.project(...F.dot) : E.project(F.x, F.y + 1.5, F.z)) : null, w = prompt.offsetWidth; let x = o ? o.x - w / 2 : W / 2 - w / 2, y = o ? o.y - 24 : H * .62;
    if (head) { const r = 34 + 190 / head.w; if (x < head.x + r && x + w > head.x - r && y < head.y + r * 1.5 && y + 46 > head.y - r) x = (o ? o.x : W) >= head.x ? head.x + r : head.x - r - w; }      // never over your own head
    x = clamp(x, 14, W - w - 14); y = clamp(y, 70, H - 90); if (x < 270) y = Math.min(y, H - 320); prompt.x = prompt.x === undefined || prompt.was !== F ? x : damp(prompt.x, x, 14, G.dt || .016); prompt.y = prompt.y0 === undefined || prompt.was !== F ? y : damp(prompt.y0, y, 14, G.dt || .016); prompt.y0 = prompt.y; prompt.was = F; prompt.style.transform = `translate(${prompt.x.toFixed(1)}px,${prompt.y.toFixed(1)}px)`;
  }

  const P2 = {}, glyph2 = (n) => P2[n] || (P2[n] = new Path2D(ICONS[n]));
  /* the radar: round, turns with you, the way there in amber. places you can enter carry their icon */
  let mW = 0; function drawMini() {
    const css = mini.clientWidth; if (!css) return; const dpr = Math.min(2, devicePixelRatio || 1), n = Math.round(css * dpr); if (mW !== n) { mW = n; mini.width = mini.height = n; }
    const g = mini.getContext('2d'), P = G.player, c = E.cam, V = P.vehicle, yaw = Math.atan2(c.target[0] - c.pos[0], c.target[2] - c.pos[2]) + Math.PI, range = mini.r = damp(mini.r || 40, V ? 62 + Math.min(24, Math.abs(V.speed || 0)) : G.inside ? 22 : 40, 4, .033), R = n / 2, s = R / range, cs = Math.cos(yaw), sn = Math.sin(yaw), to = (x, z) => { const a = (x - P.x) * s, b = (z - P.z) * s; return [a * cs - b * sn, a * sn + b * cs]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = DARK.sea; g.fillRect(0, 0, n, n); g.save(); g.translate(R, R); g.rotate(yaw); g.scale(s, s); g.translate(-P.x, -P.z); g.drawImage(island(1200, true), -MR, -MR, MR * 2, MR * 2); g.restore(); g.translate(R, R); g.lineJoin = g.lineCap = 'round';
    const T = G.nav && !G.games.active ? G.nav.target : null, pts = T ? G.nav.points : []; if (pts.length > 1) { g.beginPath(); g.moveTo(0, 0); for (let i = 1; i < pts.length; i++) g.lineTo(...to(pts[i][0], pts[i][1])); g.strokeStyle = 'rgba(12,14,18,.75)'; g.lineWidth = 7.5 * dpr; g.stroke(); g.strokeStyle = '#ffb347'; g.lineWidth = 4.2 * dpr; g.stroke(); }
    const lim = R - 13 * dpr, blip = (x, z, r, col, ic, stay, fg = '#fff8ea') => { let [a, b] = to(x, z); const l = Math.hypot(a, b); if (l > lim) { if (!stay) { if (l > R + r) return; } else { a *= lim / l; b *= lim / l; } } g.beginPath(); g.arc(a, b, r, 0, PI2); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(12,14,18,.85)'; g.lineWidth = 1.6 * dpr; g.stroke(); if (ic) { const k = r * 1.3 / 24; g.save(); g.translate(a - 12 * k, b - 12 * k); g.scale(k, k); g.strokeStyle = fg; g.lineWidth = 2.4; g.stroke(glyph2(ic)); g.restore(); } };
    const pk = packs(); if (pk) for (const q of pk.list) if (Math.hypot(q.x - P.x, q.z - P.z) < 30) blip(q.x, q.z, 3.6 * dpr, '#d9a96f');
    for (const q of G.games.list) if (num(q.x)) blip(q.x, q.z, 7 * dpr, '#f0c94c', 'play', false, '#2a2418'); if (!V && G.vehicles && G.vehicles.list) for (const v of G.vehicles.list) if (Math.hypot(v.x - P.x, v.z - P.z) < range) blip(v.x, v.z, 5.5 * dpr, '#7fb6d6', 'drive', false, '#14212b');
    for (const l of G.landmarks || []) blip(l.b ? l.b.x : l.x, l.b ? l.b.z : l.z, 8.6 * dpr, l.accent || '#6c7a74', GLYPH[l.id] || 'pin');
    for (const m of M) if (m !== qm && !m.o.hidden && !G.takeover) blip(m.o.x, m.o.z, 6 * dpr, '#9CCDE8', null, true);
    if (T) blip(T.x, T.z, 8.5 * dpr, '#ffb347', way2(T) ? 'pin' : 'flag', true, '#2a1c08');
    g.save(); g.rotate(yaw - (V && num(V.yaw) ? V.yaw : P.yaw) + Math.PI); g.beginPath(); g.moveTo(0, -9 * dpr); g.lineTo(6.4 * dpr, 7.4 * dpr); g.lineTo(0, 4 * dpr); g.lineTo(-6.4 * dpr, 7.4 * dpr); g.closePath(); g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(12,14,18,.9)'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
    const [nx, ny] = [sn, -cs], k = R - 11 * dpr; g.beginPath(); g.arc(nx * k, ny * k, 8.5 * dpr, 0, PI2); g.fillStyle = 'rgba(12,14,18,.85)'; g.fill(); g.fillStyle = '#f6efe2'; g.font = '900 ' + 11 * dpr + 'px Merriweather, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('n', nx * k, ny * k - dpr * .5);
  }
  const way2 = (T) => G.nav.way === T;

  G.on('ui', (dt) => {
    frame++; while (tapped.length) I.press(tapped.pop(), false); const P = G.player; if (!P) return; const game = !!G.games.active, take = !!G.takeover;
    
    if (gfxNow === 'low' && E.ratio > .72) E.ratio = .7;      // main.js raises the resolution when there is time to spare; "light" means light
    if (I.eat('mute')) sound();
    if (modal) modalPad();
    else if (title) { if (!title.over && (I.eat('jump') || I.eat('use') || I.eat('back')) && title.poke()) start(); }
    else if (shooting) { if (I.eat('back')) photo(false); idleT += dt; if (idleT > 2.6 && !bar.querySelector(':focus-visible')) cls('idle', true); return; }
    else if (G.playing) {
      if (!game && !take) { if (frame > quietEsc && I.eat('back')) openMenu(); else if (I.eat('map')) openMap(); else if (I.eat('photo')) photo(true); }
      if (touch && running) I.press('run', Math.hypot(I.touch.x, I.touch.y) > .1);
    }
    cls('gaming', game); cls('away', take); if (leave.hidden === game) leave.hidden = !game;
    if (G.quest !== qref || (G.nav && G.nav.way !== qway)) drawQuest(); if (qm) qm.o.hidden = game || take || !G.playing;
    if (G.playing && !modal) {
      const W = innerWidth, H = innerHeight; for (const m of M) place3(m, W, H);
      spots3(W, H);
      if (!take && frame % 2 === 0 && !mini.closest('[hidden]')) drawMini();
    }
    slowT -= dt; if (slowT > 0) return; slowT = .25; paintSound();
    const pk = packs(), ps = pk ? pk.n + (pk.total ? ' of ' + pk.total : '') : ''; if (ps && ps !== packS) { packS = ps; packN.textContent = ps; pack.hidden = false; }
    if (qm && !quest.hidden) questD.textContent = G.inside && G.nav && G.nav.target && G.nav.target.id && G.inside.id === G.nav.target.id ? 'you are here' : Math.round(G.nav && G.nav.left || Math.hypot(qm.o.x - P.x, qm.o.z - P.z)) + ' m';
    { const k = placeAt(P.x, P.z), l = G.inside ? (G.landmarks || []).find((q) => q.b === G.inside) : null, a = l ? l.name : G.inside ? G.inside.name : k ? PLACES[k].name : Math.abs(Math.hypot(P.x, P.z) - RING.r) < 7 ? 'the ring road' : height(P.x, P.z) < 1.2 ? 'the shore' : 'somewhere green'; if (where.a !== a) { where.a = a; where.children[0].textContent = a; } const c = hourText(G.hour); if (where.c !== c) { where.c = c; where.children[1].textContent = c; } }
    if (G.playing && !modal) { const k = placeAt(P.x, P.z); if (k && k !== lastPlace && !game && !take && !G.inside) { lastPlace = k; showPlace(k); } }
  });

  G.ui = { toast, big, passed, title: title3, prompt: setPrompt, stat, clearStats, panel, dialog, intro, result, buttons, marker: (o) => marker(o), close() { const m = modal; if (m) { close(); if (m.dismiss) m.dismiss(); } }, isOpen: () => !!modal || shooting || !!title, map: openMap, menu: openMenu, photo };
}
