/* the about page as `git log --graph`. Every commit is a real, dated thing from
   this site (the changelog, the about page, the incidents list). Open one to read the
   paragraph it came from. The paragraphs stay in the page for readers without JavaScript. */
(() => {
  'use strict';
  const root = document.querySelector('[data-gitlog]');
  if (!root) return;
  const src = document.querySelector('[data-gitlog-src]');
  const lanes = [
    ['site', 'grey', 'the site and the writing'],
    ['projects', 'blue', 'things i built'],
    ['homelab', 'green', 'the server at home'],
    ['life', 'peach', 'school, work, licences, travel'],
  ];
  // [date, lane, message, body: a section id on this page, or [text, href]]
  const commits = [
    ['2026-12-27', 'site', 'redraw both films with one pen', ['one long line on the home page, and the home server story from start to finish. the coloured pictures are gone.', '/#film'], 'head -> main'],
    ['2026-12-26', 'site', 'set the whole site like a small old book', ['white paper, one typeface, pen drawings, and three prints in red.', '/colophon']],
    ['2026-12-23', 'site', 'redraw the whole site in one ink', ['a dark sheet, stamped drawings, a layout for every page, and an ink that changes on every refresh.', '/colophon']],
    ['2026-12-15', 'site', 'add things to try instead of read, and a third theme', ['send india api a real request, cut the home server\'s power, read this page as a log. and ember, beside light and chalk.', '/projects/india-api#try']],
    ['2026-12-14', 'site', 'redraw the whole site as tiles', ['every page, with new drawings for the projects and the indexes.', '/colophon']],
    ['2026-12-14', 'projects', 'write up logsutra, a log gateway in rust, team of three', ['a gateway between log shippers and loki, from a 24-hour hackathon.', '/projects/logsutra']],
    ['2026-12-03', 'site', 'add live charts, drawn in marker', ['the home server, india api and github, from the server\'s own grafana.', '/stats']],
    ['2026-12-01', 'projects', 'write up india api: free apis for indian data', ['81 apis from one go service, at api.dharun.dev.', '/projects/india-api']],
    ['2026-11-13', 'life', 'get a ham radio licence in ten days: vu36da', ['zero to vu36da, written up.', '/reflections/ham-radio-licence-india'], 'tag: vu36da'],
    ['2026-11-12', 'homelab', 'give spare cpu to folding@home and boinc', ['on demand, at the lowest priority on the machine.', '/science']],
    ['2026-11-11', 'projects', "give d's labs its own page", 'notable-projects'],
    ['2026-10-21', 'homelab', 'leave home; pass the remote drill from hostel wi-fi', ['every change must be safe to make from two thousand kilometres away.', '/homelab#rules']],
    ['2026-10', 'homelab', 'fix cold boots: 13 minutes down to 53 seconds', ['multi-mount protection waited about 42 seconds per container after an unclean stop. turned it off and reordered the boot.', '/homelab#incidents']],
    ['2026-10-02', 'homelab', 'build day. the server posts first try', ['a home server that runs without me, with a seven-minute video.', '/reflections/home-server'], 'tag: pve'],
    ['2026-09-09', 'projects', 'write up dropbin and termcall', ['upload a file, get a 4-digit pin; and terminal video calls drawn in characters.', '/projects/dropbin']],
    ['2026-07-16', 'site', 'move to dharun.dev', ['same site, its own domain.', '/colophon']],
    ['2026-06-19', 'life', 'open source summit, mumbai, on lfx travel funding', 'lfx-trip', 'tag: mumbai'],
    ['2026-05-17', 'projects', 'publish open clearing engine', ['an experimental clearing and settlement engine in rust, built to be replayed.', '/projects/open-clearing-engine']],
    ['2026-04-10', 'site', 'build in public, even the unfinished and the archived', 'open-source'],
    ['2026-03-18', 'projects', 'write a vm manager in c, on purpose', ['gtk4, qemu/kvm and incus/lxd in one window, and why i took the longer route.', '/reflections/vmmanager-in-c']],
    ['2025', 'life', 'start a b.tech in computer science at lpu (to 2029)', 'lpu-profile', 'tag: lpu'],
    ['2024-10', 'life', 'development intern at pantech prolabs, to jan 2025', 'career'],
    ['before', 'life', 'arduino at school, then raspberry pi and esp32', 'early-life', 'root'],
  ];
  const hash = (s) => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
  };

  root.textContent = '';
  const filt = document.createElement('div');
  filt.className = 'gl-filter';
  const cmd = document.createElement('p');
  cmd.className = 'gl-cmd';
  const list = document.createElement('ol');
  list.className = 'gl-list';
  root.append(cmd, filt, list);

  let only = null;
  const all = document.createElement('button');
  all.type = 'button';
  all.textContent = 'all';
  all.className = 'on';
  filt.appendChild(all);
  const fbtns = lanes.map(([k, colour, about]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.k = k;
    b.title = about;
    const sw = document.createElement('i');
    sw.className = 'gl-sw p-bg-' + colour;
    b.append(sw, document.createTextNode(k));
    filt.appendChild(b);
    return b;
  });
  const setFilter = (k) => {
    only = k;
    all.classList.toggle('on', !k);
    fbtns.forEach((b) => b.classList.toggle('on', b.dataset.k === k));
    render();
  };
  all.addEventListener('click', () => setFilter(null));
  fbtns.forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.k)));

  const LW = 22;
  function graph(i, rowsShown) {
    // which lanes are alive at this row: between their newest and oldest commit
    const svg = SK.el('svg', { class: 'gl-graph', viewBox: `0 0 ${LW * lanes.length + 8} 40`, width: LW * lanes.length + 8, height: 40, 'aria-hidden': 'true', preserveAspectRatio: 'none' });
    const c = rowsShown[i];
    lanes.forEach(([k, colour], li) => {
      const idx = rowsShown.map((r, j) => (r[1] === k ? j : -1)).filter((j) => j >= 0);
      if (!idx.length) return;
      const first = idx[0], last = idx[idx.length - 1];
      const x = 12 + li * LW;
      if (i > first && i <= last) SK.el('line', { x1: x, y1: 0, x2: x, y2: 20, class: 'gl-l s-' + colour }, svg);
      if (i >= first && i < last) SK.el('line', { x1: x, y1: 20, x2: x, y2: 40, class: 'gl-l s-' + colour }, svg);
      if (c[1] === k) ['gl-ring', 'gl-c p-' + colour].forEach((cls) => SK.el('line', { x1: x, y1: 20, x2: x, y2: 20, class: cls }, svg));
    });
    return svg;
  }

  function body(ref) {
    const box = document.createElement('div');
    box.className = 'gl-body';
    if (typeof ref === 'string' && src) {
      const sec = src.querySelector('#' + ref);
      const tile = sec && sec.closest('section');
      if (tile) tile.querySelectorAll('p').forEach((p) => box.appendChild(p.cloneNode(true)));
    } else if (Array.isArray(ref)) {
      const p = document.createElement('p');
      p.textContent = ref[0] + ' ';
      const a = document.createElement('a');
      a.href = ref[1];
      a.textContent = 'read it →';
      p.appendChild(a);
      box.appendChild(p);
    }
    return box;
  }

  function render() {
    list.textContent = '';
    const shown = commits.filter((c) => !only || c[1] === only);
    cmd.textContent = `$ git log --graph --oneline${only ? ' -- ' + only + '/' : ''}  (${shown.length} commits, newest first)`;
    shown.forEach((c, i) => {
      const [date, lane, msg, ref, deco] = c;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gl-row';
      btn.setAttribute('aria-expanded', 'false');
      const h = document.createElement('code');
      h.className = 'gl-hash';
      h.textContent = hash(date + msg);
      const d = document.createElement('span');
      d.className = 'gl-date';
      d.textContent = date;
      const m = document.createElement('span');
      m.className = 'gl-msg';
      if (deco) {
        const t = document.createElement('span');
        t.className = 'gl-deco';
        t.textContent = `(${deco})`;
        m.append(t, ' ');
      }
      m.append(`${lane}: ${msg}`);
      btn.append(graph(i, shown), h, d, m);
      const b = body(ref);
      b.hidden = true;
      btn.addEventListener('click', () => {
        b.hidden = !b.hidden;
        btn.setAttribute('aria-expanded', String(!b.hidden));
        li.classList.toggle('open', !b.hidden);
      });
      li.append(btn, b);
      list.appendChild(li);
    });
  }
  render();
  if (src) src.hidden = true;
  // open the newest one, so the shape is obvious
  const first = list.querySelector('.gl-row');
  if (first) first.click();
})();
