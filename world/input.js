/* input.js: keys, mouse, gamepad and the touch pad, read as actions rather than keys.
   ui.js fills input.touch from the on-screen stick and buttons. */
const MAP = {
  up: ['KeyW', 'ArrowUp'], down_: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  jump: ['Space'], run: ['ShiftLeft', 'ShiftRight'], use: ['KeyE', 'Enter'], back: ['Escape'], map: ['KeyM'], horn: ['KeyH'], time: ['KeyT'], reset: ['KeyR'], mute: ['KeyN'], hat: ['KeyC'], emote: ['KeyQ'], photo: ['KeyP'], alt: ['KeyF']
};
export default function createInput(G, canvas) {
  const held = new Set(), hit = new Set(), pad = { x: 0, y: 0, lx: 0, ly: 0, held: new Set(), was: new Set() }; let mx = 0, my = 0, wheel = 0, drag = null;
  const I = { touch: { x: 0, y: 0 }, map: MAP, enabled: true };
  const names = {}; for (const k in MAP) for (const c of MAP[k]) names[c] = k;
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  addEventListener('keydown', (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const n = names[e.code]; if (!n) return;
    if (/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName) && (e.code === 'Enter' || e.code === 'Space')) return;    // let a focused button be a button
    if (G.playing && e.code !== 'Escape') e.preventDefault(); if (!e.repeat) hit.add(n); held.add(n);
  });
  addEventListener('keyup', (e) => { const n = names[e.code]; if (n) held.delete(n); });
  addEventListener('blur', () => held.clear());
  /* the mouse is the camera, no button to hold: the pointer is locked while you walk and let go
     whenever a card opens. where locking isn't allowed, moving the mouse still turns the view. */
  const free = () => G.touch || !G.playing || G.paused || (G.ui && G.ui.isOpen()) || (G.takeover && !G.takeover.look), locked = () => document.pointerLockElement === canvas; let mine = false, wait = 0, over = false, again = false; 
  function lock(force) { if (force) I.hold = true; if ((free() && !force) || locked() || !canvas.requestPointerLock || performance.now() < wait) return; try { const r = canvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(() => { const q = canvas.requestPointerLock(); if (q && q.catch) q.catch(() => { wait = performance.now() + 900; }); }); } catch (e) { wait = performance.now() + 900; } }
  I.lock = lock; I.unlock = () => { if (locked()) { mine = true; document.exitPointerLock(); } };
  document.addEventListener('pointerlockchange', () => { if (locked()) { mine = again = false; return; } if (mine || (G.playing && free())) again = true; wait = performance.now() + 250; if (!mine && G.playing && !free()) hit.add('back'); mine = false; });      // escape lets the mouse go and opens the menu, like any other game
  I.keep = () => { if (G.playing) I.hold = false; if (locked() && free() && !I.hold) I.unlock(); else if (again && !free()) { again = false; wait = 0; lock(); } };      // a closed card gives the mouse back to the camera
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') lock(); if (!drag && e.pointerType !== 'mouse') { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ } } if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { if (locked() || (!free() && e.target === canvas)) { const k = locked() ? .62 : .8, c = (v) => Math.max(-160, Math.min(160, v)); mx += c(e.movementX) * k; my += c(e.movementY) * k; over = !locked(); px = e.clientX; py = e.clientY; } return; } if (!drag || drag.id !== e.pointerId) return; mx += (e.clientX - drag.x) * 1.5; my += (e.clientY - drag.y) * 1.5; drag.x = e.clientX; drag.y = e.clientY; });
  document.addEventListener('mouseleave', () => { over = false; }); let px = 0, py = 0;
  const up = (e) => { if (drag && drag.id === e.pointerId) drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); wheel += Math.sign(e.deltaY); }, { passive: false }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  let L = { x: 0, y: 0, zoom: 0 };
  I.begin = () => {
    I.keep(); if (over && !locked() && !free()) { const W = innerWidth, H = innerHeight, m = 46; if (px < m) mx -= 7; else if (px > W - m) mx += 7; if (py < 10) my -= 3; else if (py > H - 10) my += 3; }      // unlocked: resting on the edge of the window keeps turning
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); const now = new Set(); pad.x = pad.y = pad.lx = pad.ly = 0;
    if (g) { const dz = (v) => Math.abs(v || 0) < .16 ? 0 : v; pad.x = dz(g.axes[0]); pad.y = -dz(g.axes[1]); pad.lx = dz(g.axes[2]); pad.ly = dz(g.axes[3]); const b = (i, n) => { if (g.buttons[i] && g.buttons[i].pressed) now.add(n); }; b(0, 'jump'); b(2, 'use'); b(1, 'back'); b(3, 'horn'); b(5, 'run'); b(7, 'run'); b(4, 'alt'); b(8, 'map'); b(9, 'back'); b(12, 'up'); b(13, 'down_'); b(14, 'left'); b(15, 'right'); for (const n of now) if (!pad.was.has(n)) hit.add(n); }
    pad.held = now; pad.was = now; L = { x: mx * .0042 + pad.lx * .045, y: my * .0036 + pad.ly * .032, zoom: wheel }; mx = my = wheel = 0;
  };
  I.end = () => hit.clear();
  I.down = (n) => held.has(n) || pad.held.has(n);                       // is it held
  I.pressed = (n) => hit.has(n);                                        // did it go down this frame
  I.eat = (n) => { const h = hit.has(n); hit.delete(n); return h; };    // pressed, and hide it from later readers
  I.press = (n, on = true) => { if (on) { if (!held.has(n)) hit.add(n); held.add(n); } else held.delete(n); };   // for on-screen buttons and tests
  I.axis = () => { let x = (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0) + pad.x + I.touch.x, y = (I.down('up') ? 1 : 0) - (I.down('down_') ? 1 : 0) + pad.y + I.touch.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y }; };   // x right, y forward
  I.look = () => L;
  return I;
}
