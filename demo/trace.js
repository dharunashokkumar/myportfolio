/* Idea 2: send a real request to india api and watch the path it takes. The route is the
   real one (browser, cloudflare, the tunnel, the server at home, the go program, a sqlite
   file). The dot is paced; the numbers under it are measured by the reader's browser. */
(() => {
  'use strict';
  const root = document.querySelector('[data-trace]');
  if (!root) return;
  const API = 'https://api.dharun.dev';
  const asks = [
    ['which district is pincode 637001 in?', '/v1/pincode/637001'],
    ['which branch is ifsc SBIN0000001?', '/v1/ifsc/SBIN0000001'],
    ['is 16 jan 2026 a bank working day in tamil nadu?', '/v1/working-days/2026-01-16?calendar=bank&state=TN'],
  ];
  const hops = [
    ['your browser', 'wherever you are'],
    ['cloudflare', 'the edge nearest you'],
    ['the tunnel', 'out from the house, so no open port'],
    ['the server', 'proxmox, at my family\'s home'],
    ['india api', 'one go program'],
    ['sqlite', 'one read-only file per dataset'],
  ];

  root.textContent = '';
  const picks = document.createElement('div');
  picks.className = 'tr-picks';
  const own = document.createElement('form');
  own.className = 'tr-own';
  const ownLabel = document.createElement('label');
  ownLabel.htmlFor = 'tr-pin';
  ownLabel.textContent = 'or your own pincode';
  const ownIn = document.createElement('input');
  ownIn.id = 'tr-pin';
  ownIn.inputMode = 'numeric';
  ownIn.maxLength = 6;
  ownIn.placeholder = '600001';
  const ownGo = document.createElement('button');
  ownGo.type = 'submit';
  ownGo.textContent = 'send';
  own.append(ownLabel, ownIn, ownGo);
  const wrap = document.createElement('div');
  wrap.className = 'tr-map';
  const svg = SK.el('svg', { role: 'img', 'aria-label': 'the path a request takes: ' + hops.map((h) => h[0]).join(', ') });
  wrap.appendChild(svg);
  const times = document.createElement('div');
  times.className = 'tr-times';
  const curlLine = document.createElement('pre');
  curlLine.className = 'tr-curl';
  const outPre = document.createElement('pre');
  outPre.className = 'tr-json';
  outPre.hidden = true;
  const note = document.createElement('p');
  note.className = 'small-note';
  note.textContent = 'the route is the real one. your browser can\'t see inside the trip, so the dot is paced; the times are this request\'s own, measured by your browser.';
  root.append(picks, own, wrap, times, curlLine, outPre, note);

  const buttons = asks.map(([q, path]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = q;
    b.addEventListener('click', () => send(path, b));
    picks.appendChild(b);
    return b;
  });
  own.addEventListener('submit', (e) => {
    e.preventDefault();
    const pin = ownIn.value.replace(/\D/g, '');
    if (pin.length !== 6) { ownIn.focus(); return; }
    send('/v1/pincode/' + pin, null);
  });

  // ---- the drawing ----
  let pts = [];
  let dot, trail;
  function draw() {
    svg.textContent = '';
    const narrow = wrap.clientWidth < 560;
    const W = narrow ? 360 : 960, H = narrow ? 560 : 210;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    pts = hops.map((_, i) => narrow ? [110, 40 + i * 96] : [80 + i * 160, 92]);
    // the path between the stops
    trail = SK.el('path', { d: SK.line(pts, 'trail', 2), class: 'sk-ink tr-path' }, svg);
    hops.forEach(([name, sub], i) => {
      const [x, y] = pts[i];
      const g = SK.el('g', { class: 'tr-hop', 'data-i': i }, svg);
      const fills = ['grey', 'yellow', 'peach', 'green', 'blue', 'purple'];
      SK.el('path', { d: SK.line(circle(x + 2, y + 3, 24), 'hf' + i, 3, true), class: 'p-' + fills[i] }, g);
      SK.el('path', { d: SK.line(circle(x, y, 22), 'h' + i, 1.4, true), class: 'sk-ink tr-ring' }, g);
      SK.text(g, x, y + 5, String(i + 1), 'sk-t sk-num');
      if (narrow) {
        SK.text(g, x + 40, y - 2, name, 'sk-t', 'start');
        SK.text(g, x + 40, y + 16, sub, 'sk-t sk-sub', 'start');
      } else {
        SK.text(g, x, y + 50, name, 'sk-t');
        SK.text(g, x, y + 68, sub.length > 22 ? sub.slice(0, sub.lastIndexOf(' ', 22)) : sub, 'sk-t sk-sub');
        if (sub.length > 22) SK.text(g, x, y + 84, sub.slice(sub.lastIndexOf(' ', 22) + 1), 'sk-t sk-sub');
      }
    });
    dot = SK.el('circle', { r: 7, cx: pts[0][0], cy: pts[0][1], class: 'tr-dot' }, svg);
  }
  function circle(cx, cy, r) {
    return Array.from({ length: 12 }, (_, i) => [cx + r * Math.cos(i / 12 * 2 * Math.PI), cy + r * Math.sin(i / 12 * 2 * Math.PI)]);
  }
  draw();
  let lastW = wrap.clientWidth;
  addEventListener('resize', () => { if (Math.abs(wrap.clientWidth - lastW) > 40) { lastW = wrap.clientWidth; draw(); } });

  function light(i, on) {
    const g = svg.querySelector(`.tr-hop[data-i="${i}"]`);
    if (g) g.classList.toggle('on', on);
  }
  async function move(from, to, ms) {
    const steps = SK.calm() ? 1 : Math.max(1, Math.round(ms / 16));
    const dir = to > from ? 1 : -1;
    for (let i = from; i !== to; i += dir) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + dir];
      const n = Math.max(1, Math.round(steps / Math.abs(to - from)));
      for (let s = 1; s <= n; s++) {
        dot.setAttribute('cx', x0 + (x1 - x0) * s / n);
        dot.setAttribute('cy', y0 + (y1 - y0) * s / n);
        if (!SK.calm()) await new Promise(requestAnimationFrame);
      }
      light(i + dir, true);
    }
  }

  function bar(label, ms, total, cls) {
    const row = document.createElement('div');
    row.className = 'tr-row';
    const l = document.createElement('span');
    l.textContent = label;
    const track = document.createElement('span');
    track.className = 'tr-track';
    const fill = document.createElement('span');
    fill.className = 'tr-fill ' + (cls || '');
    fill.style.width = Math.max(2, Math.round(100 * ms / total)) + '%';
    track.appendChild(fill);
    const v = document.createElement('b');
    v.textContent = ms < 1 ? '<1 ms' : Math.round(ms) + ' ms';
    row.append(l, track, v);
    times.appendChild(row);
  }

  let busy = false;
  async function send(path, btn) {
    if (busy) return;
    busy = true;
    buttons.forEach((b) => b.classList.toggle('on', b === btn));
    const url = API + path;
    curlLine.textContent = '$ curl ' + (path.includes('?') ? `'${url}'` : url);
    times.textContent = '';
    outPre.hidden = true;
    svg.querySelectorAll('.tr-hop').forEach((g) => g.classList.remove('on', 'back'));
    light(0, true);
    dot.setAttribute('cx', pts[0][0]);
    dot.setAttribute('cy', pts[0][1]);
    dot.classList.remove('back');
    const t0 = performance.now();
    let res, body, err;
    const req = fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) })
      .then(async (r) => { res = r; body = await r.text(); })
      .catch((e) => { err = e; });
    await Promise.all([move(0, hops.length - 1, 1500), req]);
    const total = performance.now() - t0;
    if (err || !res) {
      times.textContent = 'no answer this time: india api may be busy, or my home line may be down.';
      busy = false;
      return;
    }
    dot.classList.add('back');
    await move(hops.length - 1, 0, 900);
    // what the browser could measure
    const entry = performance.getEntriesByName(url).pop();
    const head = document.createElement('p');
    head.className = 'tr-head';
    head.textContent = `${res.status} ${res.ok ? 'ok' : ''} · ${Math.round(total)} ms there and back · ${(body.length / 1024).toFixed(1)} kb`;
    times.appendChild(head);
    if (entry && entry.responseStart > 0) {
      const conn = Math.max(0, entry.requestStart - entry.startTime);
      const wait = Math.max(0, entry.responseStart - entry.requestStart);
      const down = Math.max(0, entry.responseEnd - entry.responseStart);
      const sum = conn + wait + down || 1;
      bar('finding and opening the line', conn, sum, 'f-grey');
      bar('the trip through cloudflare, the tunnel and the house', wait, sum, 'f-blue');
      bar('reading the answer', down, sum, 'f-green');
    } else {
      bar('the whole trip, there and back', total, total, 'f-blue');
    }
    try {
      const j = JSON.parse(body);
      let text = JSON.stringify(j, null, 2).split('\n');
      if (text.length > 28) text = [...text.slice(0, 28), '  …'];
      outPre.textContent = text.join('\n');
    } catch (e) {
      outPre.textContent = body.slice(0, 1200);
    }
    outPre.hidden = false;
    busy = false;
  }
})();
