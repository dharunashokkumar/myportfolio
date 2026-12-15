/* Idea 5: cut the power and watch the server come back. The two totals are measured
   (october 2026, from the incidents list): up to thirteen minutes before the fix, 53
   seconds for 22 guests after it. The guests are spaced evenly between those totals. */
(() => {
  'use strict';
  const root = document.querySelector('[data-power]');
  if (!root) return;
  const GUESTS = 22;
  const lanes = [
    { key: 'now', title: 'now', total: 53, speed: 10, note: '53 seconds for 22 guests. measured, october 2026.' },
    { key: 'before', title: 'before the fix', total: 13 * 60, speed: 60, note: 'up to 13 minutes. each container waited about 42 seconds after an unclean stop.' },
  ];

  root.textContent = '';
  const btns = document.createElement('div');
  btns.className = 'rf-btns';
  const cut = document.createElement('button');
  cut.type = 'button';
  cut.className = 'solid';
  cut.textContent = 'cut the power';
  const old = document.createElement('button');
  old.type = 'button';
  old.textContent = 'replay the old boot';
  btns.append(cut, old);

  const stage = document.createElement('div');
  stage.className = 'pw-stage';
  const clock = document.createElement('p');
  clock.className = 'pw-clock';
  clock.textContent = 'mains on · 22 guests running';
  const phone = document.createElement('div');
  phone.className = 'pw-phone';
  phone.setAttribute('aria-live', 'polite');
  const ph = document.createElement('span');
  ph.className = 'pw-phone-h';
  ph.textContent = 'my phone';
  phone.appendChild(ph);
  const lanesEl = document.createElement('div');
  lanesEl.className = 'pw-lanes';
  const art = document.createElement('img');
  art.className = 'pw-art';
  art.src = '/img/sketch/home-server.svg';
  art.alt = '';
  art.width = 480;
  art.height = 360;
  stage.append(art, clock, lanesEl, phone);

  const rows = lanes.map((l) => {
    const row = document.createElement('div');
    row.className = 'pw-lane';
    const h = document.createElement('p');
    h.className = 'pw-title';
    h.textContent = l.title;
    const dots = document.createElement('div');
    dots.className = 'pw-dots';
    for (let i = 0; i < GUESTS; i++) {
      const d = document.createElement('span');
      d.className = 'pw-dot up';
      dots.appendChild(d);
    }
    const t = document.createElement('p');
    t.className = 'pw-time';
    t.textContent = l.note;
    row.append(h, dots, t);
    lanesEl.appendChild(row);
    return { l, row, dots: [...dots.children], t };
  });

  const note = document.createElement('p');
  note.className = 'small-note';
  note.textContent = 'the totals are measured; the guests are spaced evenly between them, and time runs faster than real. the fibre router has a small battery of its own, so it stays lit.';
  root.append(btns, stage, note);

  function push(text) {
    const n = document.createElement('div');
    n.className = 'pw-push';
    const b = document.createElement('b');
    b.textContent = 'uptime check';
    const s = document.createElement('span');
    s.textContent = text;
    n.append(b, s);
    phone.appendChild(n);
    while (phone.querySelectorAll('.pw-push').length > 2) phone.querySelector('.pw-push').remove();
  }
  const fmt = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s` : `${Math.round(s)} s`);

  let busy = false;
  async function play(which) {
    if (busy) return;
    busy = true;
    const r = rows.find((x) => x.l.key === which);
    rows.forEach((x) => x.row.classList.toggle('dim', x !== r));
    phone.querySelectorAll('.pw-push').forEach((p) => p.remove());
    // the cut
    stage.classList.add('dark');
    r.dots.forEach((d) => d.classList.remove('up'));
    clock.textContent = 'power cut · 0 of 22 guests';
    push('home server: down');
    await SK.wait(1400);
    // mains back; the bios powers on by itself
    clock.textContent = 'mains back · the bios powers on by itself';
    stage.classList.remove('dark');
    stage.classList.add('booting');
    await SK.wait(900);
    const { total, speed } = r.l;
    const t0 = performance.now();
    let up = 0;
    await new Promise((done) => {
      const tick = () => {
        const sim = SK.calm() ? total : Math.min(total, ((performance.now() - t0) / 1000) * speed);
        const want = Math.min(GUESTS, Math.floor(sim / total * GUESTS + 1e-9));
        while (up < want) r.dots[up++].classList.add('up');
        clock.textContent = `${fmt(sim)} after power returned · ${up} of 22 guests`;
        if (sim >= total) return done();
        requestAnimationFrame(tick);
      };
      tick();
    });
    stage.classList.remove('booting');
    push(`home server: back, after ${fmt(total)}`);
    r.t.textContent = r.l.note;
    rows.forEach((x) => x.row.classList.remove('dim'));
    busy = false;
  }
  cut.addEventListener('click', () => play('now'));
  old.addEventListener('click', () => play('before'));
})();
