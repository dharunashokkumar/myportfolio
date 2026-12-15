/* Idea 4: the homelab as a live map. The boxes are the real layout from this page (no
   addresses); the numbers on the host come from /api/stats. Pick a box to read it. */
(() => {
  'use strict';
  const root = document.querySelector('[data-map]');
  if (!root) return;
  const parts = {
    net: ['the internet', 'you, and everyone else reaching d\'s labs, india api and this site.'],
    cf: ['cloudflare', 'between the internet and the house. a login sits in front of anything sensitive.'],
    tun: ['the tunnel', 'it goes out from the house, so no inbound port is needed. the isp blocks inbound web ports anyway.'],
    host: ['proxmox ve', 'the host: an i9-14900k with 32 gb of memory, at my family\'s home. no ups, so a power cut is a hard power-off, and it\'s built to come back by itself.'],
    front: ['d\'s labs front door', 'a virtual machine that is always on. it powers the lab host on and off.', '/projects/ds-labs'],
    labhost: ['d\'s labs lab host', 'a virtual machine that runs only while someone has a lab running. student containers live here, away from everything else.', '/projects/ds-labs'],
    api: ['india api', 'free apis for indian data. it deploys itself from github releases and rolls back on its own if a release fails its health check.', '/projects/india-api'],
    personal: ['personal', 'photos, files, passwords, a document archive with tamil and hindi ocr, a private git server, rss, automations and a code editor in the browser.', '/uses'],
    mon: ['monitoring', 'prometheus, grafana, loki and uptime kuma inside, and a small check from outside that pushes exactly two alerts on a power cut: down, and back.', '/stats'],
    sci: ['science', 'folding@home and boinc, switched on when i want them, at the lowest priority on the machine.', '/science'],
    disk: ['2 tb disk', 'nightly backups, plus a second restic copy of photos and files. a backup only counts once a restore has worked.'],
    admin: ['admin', 'how i get in from two thousand kilometres away: tailscale first, and two independent fallbacks. i never change both in one session.'],
  };

  root.textContent = '';
  const wrap = document.createElement('div');
  wrap.className = 'tr-map map-wrap';
  const svg = SK.el('svg', { role: 'group', 'aria-label': 'a map of the home server. pick a part to read about it.' });
  wrap.appendChild(svg);
  const panel = document.createElement('div');
  panel.className = 'map-panel';
  panel.setAttribute('aria-live', 'polite');
  const btns = document.createElement('div');
  btns.className = 'rf-btns';
  const follow = document.createElement('button');
  follow.type = 'button';
  follow.className = 'solid';
  follow.textContent = 'follow a request to india api';
  const follow2 = document.createElement('button');
  follow2.type = 'button';
  follow2.textContent = 'start a lab';
  btns.append(follow, follow2);
  const live = document.createElement('p');
  live.className = 'small-note';
  live.textContent = 'live numbers load from the server\'s own grafana.';
  root.append(btns, wrap, panel, live);

  let pos = {}, narrow, liveText = null, dot;
  function draw() {
    svg.textContent = '';
    narrow = wrap.clientWidth < 600;
    const W = narrow ? 380 : 960, H = narrow ? 820 : 520;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // layout: [x, y, w, h, fill]
    pos = narrow ? {
      net: [120, 14, 140, 44, 'grey'], cf: [120, 92, 140, 44, 'yellow'], tun: [150, 168, 80, 0],
      host: [14, 230, 352, 470, null],
      front: [32, 322, 150, 58, 'purple'], labhost: [198, 322, 150, 58, 'purple'],
      api: [32, 400, 150, 58, 'blue'], personal: [198, 400, 150, 58, 'peach'],
      mon: [32, 478, 150, 58, 'green'], sci: [198, 478, 150, 58, 'yellow'],
      disk: [32, 740, 150, 56, 'grey'], admin: [198, 740, 150, 56, 'grey'],
    } : {
      net: [40, 34, 150, 50, 'grey'], cf: [250, 34, 160, 50, 'yellow'], tun: [470, 50, 80, 0],
      host: [300, 150, 620, 340, null],
      front: [330, 250, 170, 64, 'purple'], labhost: [520, 250, 170, 64, 'purple'],
      api: [710, 250, 180, 64, 'blue'], personal: [330, 340, 170, 64, 'peach'],
      mon: [520, 340, 170, 64, 'green'], sci: [710, 340, 180, 64, 'yellow'],
      disk: [40, 330, 180, 64, 'grey'], admin: [40, 216, 180, 64, 'grey'],
    };
    // wires first, under the boxes
    const c = (k) => { const [x, y, w, h] = pos[k]; return [x + w / 2, y + h / 2]; };
    const wire = (pts, seed, cls = 'sk-ink map-wire') => SK.el('path', { d: SK.line(pts, seed, 1.2), class: cls }, svg);
    if (narrow) {
      wire([[190, 58], [190, 92]], 'w1');
      wire([[190, 136], [190, 260]], 'w2', 'sk-ink map-wire tunnel');
      wire([[107, 700], [107, 740]], 'w3', 'sk-fine');
      wire([[273, 700], [273, 740]], 'w4', 'sk-fine dashed');
    } else {
      wire([[190, 59], [250, 59]], 'w1');
      wire([[410, 59], [610, 59], [610, 180]], 'w2', 'sk-ink map-wire tunnel');
      wire([[220, 362], [300, 362]], 'w3', 'sk-fine');
      wire([[220, 248], [300, 248]], 'w4', 'sk-fine dashed');
    }
    // the house around the host
    const [hx, hy, hw, hh] = pos.host;
    SK.el('path', { d: SK.line([[hx - 6, hy + 30], [hx + hw / 2, hy - 30], [hx + hw + 6, hy + 30]], 'roof', 2), class: 'sk-ink' }, svg);
    const host = SK.box(svg, hx, hy + 30, hw, hh - 30, { seed: 'host', fill: 'grey' });
    host.classList.add('map-part');
    host.dataset.k = 'host';
    SK.text(svg, hx + 16, hy + 56, 'proxmox ve, at home', 'sk-t sk-b', 'start');
    liveText = SK.text(svg, hx + 16, hy + 76, 'i9-14900k · 32 gb', 'sk-t sk-sub', 'start');
    if (!narrow) SK.text(svg, hx + hw - 16, hy + hh - 14, 'no ups. every power cut is a hard power-off.', 'sk-t sk-sub', 'end');
    else SK.text(svg, hx + 16, hy + hh - 14, 'no ups: it comes back by itself.', 'sk-t sk-sub', 'start');
    for (const k of Object.keys(pos)) {
      if (k === 'host') continue;
      const [x, y, w, h, fill] = pos[k];
      if (k === 'tun') {
        SK.text(svg, narrow ? 200 : 520, narrow ? 190 : 46, 'tunnel, outbound', 'sk-t sk-sub', narrow ? 'start' : 'middle');
        continue;
      }
      const g = SK.box(svg, x, y, w, h, { seed: k, fill });
      g.classList.add('map-part');
      g.dataset.k = k;
      SK.text(g, x + w / 2, y + h / 2 + (k === 'labhost' || k === 'sci' ? -2 : 5), parts[k][0], 'sk-t sk-b');
      if (k === 'labhost') SK.text(g, x + w / 2, y + h / 2 + 16, 'on while a lab runs', 'sk-t sk-sub');
      if (k === 'sci') SK.text(g, x + w / 2, y + h / 2 + 16, 'on when i want it', 'sk-t sk-sub');
    }
    svg.querySelectorAll('.map-part').forEach((g) => {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', parts[g.dataset.k][0]);
      g.addEventListener('click', () => pick(g.dataset.k));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g.dataset.k); } });
    });
    dot = SK.el('circle', { r: 7, cx: -20, cy: -20, class: 'tr-dot', opacity: 0 }, svg);
    if (current) mark(current);
    paintLive();
  }

  let current = null;
  function mark(k) { svg.querySelectorAll('.map-part').forEach((g) => g.classList.toggle('on', g.dataset.k === k)); }
  function pick(k) {
    current = k;
    mark(k);
    const [name, text, href] = parts[k];
    panel.textContent = '';
    const h = document.createElement('h3');
    h.textContent = name;
    const p = document.createElement('p');
    p.textContent = text;
    panel.append(h, p);
    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = 'more →';
      p.append(' ', a);
    }
  }
  pick('host');

  async function travel(route) {
    dot.setAttribute('opacity', 1);
    for (let i = 1; i < route.length; i++) {
      const [x0, y0] = route[i - 1], [x1, y1] = route[i];
      const n = SK.calm() ? 1 : Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6));
      for (let s = 1; s <= n; s++) {
        dot.setAttribute('cx', x0 + (x1 - x0) * s / n);
        dot.setAttribute('cy', y0 + (y1 - y0) * s / n);
        if (!SK.calm()) await new Promise(requestAnimationFrame);
      }
    }
  }
  const mid = (k) => { const [x, y, w, h] = pos[k]; return [x + w / 2, y + h / 2]; };
  follow.addEventListener('click', async () => {
    const r = narrow
      ? [mid('net'), mid('cf'), [190, 260], [190, 312], [107, 312], mid('api')]
      : [mid('net'), mid('cf'), [610, 59], [610, 180], [610, 240], [800, 240], mid('api')];
    for (const [k, at] of [['net', 0], ['cf', 1]]) { pick(k); await travel(r.slice(at, at + 2)); }
    pick('tun');
    await travel(r.slice(1 + 1));
    pick('api');
    dot.setAttribute('opacity', 0);
  });
  follow2.addEventListener('click', async () => {
    const r = narrow
      ? [mid('net'), mid('cf'), [190, 260], [190, 312], [107, 312], mid('front')]
      : [mid('net'), mid('cf'), [610, 59], [610, 180], [610, 240], [415, 240], mid('front')];
    pick('cf');
    await travel(r);
    pick('front');
    dot.setAttribute('opacity', 0);
    await SK.wait(500);
    const lh = svg.querySelector('.map-part[data-k="labhost"]');
    lh.classList.add('waking');
    await travel([mid('front'), mid('labhost')]);
    await SK.wait(400);
    lh.classList.remove('waking');
    pick('labhost');
    dot.setAttribute('opacity', 0);
  });

  draw();
  let lastW = wrap.clientWidth;
  addEventListener('resize', () => { if (Math.abs(wrap.clientWidth - lastW) > 40) { lastW = wrap.clientWidth; draw(); } });

  let h = null;
  function paintLive() {
    if (!h || !liveText) return;
    const last = (a) => (Array.isArray(a) && a.length ? a[a.length - 1][1] : null);
    const bits = [];
    if (h.guests_total) bits.push(`${h.guests_up}/${h.guests_total} guests up`);
    const cpu = last(h.cpu), mem = last(h.mem);
    if (cpu != null) bits.push(`cpu ${Math.round(cpu)}%`);
    if (mem != null) bits.push(`memory ${Math.round(mem)}%`);
    if (h.uptime_s) bits.push(`up ${Math.floor(h.uptime_s / 86400)} d`);
    if (bits.length) liveText.textContent = bits.join(' · ');
  }
  fetch('/api/stats', { signal: AbortSignal.timeout(9000) })
    .then((r) => r.json())
    .then((d) => {
      if (!d.homelab || d.homelab.ok === false) throw new Error('off');
      h = d.homelab;
      paintLive();
      live.textContent = h.stale
        ? 'the numbers on the host are the last good reading; the server\'s grafana isn\'t answering right now.'
        : 'the numbers on the host are live from the server\'s own grafana, at most 15 minutes old.';
    })
    .catch(() => { live.textContent = 'the server\'s numbers aren\'t answering right now, so the host shows its specs instead.'; });
})();
