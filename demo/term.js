/* Idea 1: the home page hero as a terminal. It types a few commands on its own, then
   hands the prompt to the reader. "curl" and "uptime" are real: they call india api and
   /api/stats from the reader's browser. Everything is written with textContent.
   Without JavaScript the two plain paragraphs above it stay as they are. */
(() => {
  'use strict';
  const root = document.querySelector('[data-hero-term]');
  if (!root) return;
  const fallback = document.querySelector('[data-hero-plain]');
  const API = 'https://api.dharun.dev';
  const PROMPT = 'guest@dharun.dev:~$';

  const projects = [
    ['ds-labs', "d's labs", 'linux, security and devops labs in the browser, one click each. my main project.', '/projects/ds-labs'],
    ['india-api', 'india api', 'free apis for indian data, from one go service.', '/projects/india-api'],
    ['logsutra', 'logsutra', 'log pre-processing gateway between the shippers and loki. rust, team of three.', '/projects/logsutra'],
    ['clearing-engine', 'open clearing engine', 'experimental clearing and settlement engine in rust.', '/projects/open-clearing-engine'],
    ['vmmanager', 'vmmanager', 'gtk4 desktop app for qemu/kvm and incus/lxd, in c.', '/projects/vmmanager'],
    ['home-server', 'the home server', 'one proxmox box at home. no ups, so it recovers by itself.', '/homelab'],
  ];
  const pages = ['projects', 'reflections', 'explainers', 'homelab', 'science', 'stats', 'now', 'uses', 'resume', 'about', 'contact', 'changelog'];

  // ---- the panel ----
  root.hidden = false;
  if (fallback) fallback.hidden = true;
  const bar = document.createElement('div');
  bar.className = 'ht-bar';
  bar.textContent = 'guest@dharun.dev · type help';
  const out = document.createElement('div');
  out.className = 'ht-out';
  out.setAttribute('role', 'log');
  out.setAttribute('aria-live', 'polite');
  const form = document.createElement('form');
  form.className = 'ht-form';
  const label = document.createElement('label');
  label.htmlFor = 'ht-in';
  label.textContent = PROMPT;
  const input = document.createElement('input');
  input.id = 'ht-in';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('aria-label', 'type a command');
  form.append(label, input);
  root.append(bar, out, form);

  let pin = null; // the newest command line: long answers scroll so it stays at the top
  function line(text = '', cls) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = text;
    out.appendChild(d);
    out.scrollTop = pin ? pin.offsetTop - 6 : out.scrollHeight;
    return d;
  }
  function linkLine(before, text, href, after = '') {
    const d = line(before);
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    d.append(a, document.createTextNode(after));
    return d;
  }
  function echo(cmd) {
    const d = line('', 'ht-cmd');
    const p = document.createElement('span');
    p.className = 'ht-p';
    p.textContent = PROMPT + ' ';
    d.append(p, document.createTextNode(cmd));
    pin = d;
    out.scrollTop = d.offsetTop - 6;
    return d;
  }
  async function typeCmd(cmd) {
    const d = echo('');
    const t = d.lastChild;
    for (const c of cmd) { t.textContent += c; await SK.wait(55); }
    await SK.wait(220);
  }

  // ---- live numbers ----
  let stats = null;
  async function getStats() {
    if (stats) return stats;
    try {
      const r = await fetch('/api/stats', { signal: AbortSignal.timeout(8000) });
      stats = await r.json();
    } catch (e) { stats = {}; }
    return stats;
  }
  function dur(s) {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d ? `${d} day${d === 1 ? '' : 's'}, ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
  }

  async function curl(kind, arg) {
    const routes = {
      pincode: (a) => `/v1/pincode/${encodeURIComponent(a || '637001')}`,
      ifsc: (a) => `/v1/ifsc/${encodeURIComponent((a || 'SBIN0000001').toUpperCase())}`,
      workday: (a) => `/v1/working-days/${encodeURIComponent(a || '2026-01-16')}?calendar=bank&state=TN`,
    };
    if (!routes[kind]) { line('usage: curl pincode 637001 · curl ifsc SBIN0000001 · curl workday 2026-01-16'); return; }
    const url = API + routes[kind](arg);
    line(`→ GET ${url.replace(API, 'api.dharun.dev')}`, 'ht-dim');
    const t0 = performance.now();
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const body = await r.json();
      const ms = Math.round(performance.now() - t0);
      line(`← ${r.status} in ${ms} ms, from a server at my family's home`, 'ht-dim');
      const data = body && body.data;
      const pick = Array.isArray(data) ? data[0] : data;
      const shown = {};
      if (pick && typeof pick === 'object') {
        for (const [k, v] of Object.entries(pick)) {
          if (Object.keys(shown).length >= 7) break;
          if (v == null || typeof v === 'object' && !Array.isArray(v)) continue;
          if (Array.isArray(v) && v.some((x) => x && typeof x === 'object')) {
            const names = v.slice(0, 2).map((x) => (x && (x.name || x.title || x.id)) || '…');
            if (v.length > 2) names.push(`+ ${v.length - 2} more`);
            shown[k] = names;
          } else shown[k] = Array.isArray(v) ? v.slice(0, 3) : v;
        }
      }
      line(JSON.stringify(Object.keys(shown).length ? shown : body, null, 2), 'ht-json');
      if (Array.isArray(data) && data.length > 1) line(`… and ${data.length - 1} more`, 'ht-dim');
    } catch (e) {
      line('no answer this time. india api may be busy or my home line may be down.', 'ht-dim');
    }
  }

  const cmds = {
    help() {
      line('whoami        who this is');
      line('ls            what i\'ve built');
      line('cat <name>    one project, in a line');
      line('open <page>   go to a page (projects, homelab, resume…)');
      line('uptime        the home server, live');
      line('fetch         the machine, in specs');
      line('curl pincode 637001   a real call to india api');
      line('curl ifsc SBIN0000001 · curl workday 2026-01-16');
      line('clear · history');
    },
    whoami() {
      line("dharun ashokkumar. i build backend and infrastructure software in rust, go and c,");
      line("and i run d's labs: browser lab environments, served from a server at home.");
      line('studying computer science at lovely professional university, india.');
    },
    ls() {
      for (const [k, , desc, href] of projects) {
        const d = line('');
        const a = document.createElement('a');
        a.href = href;
        a.textContent = k.padEnd(16, ' ');
        a.className = 'ht-name';
        d.append(a, document.createTextNode(desc));
      }
    },
    cat(arg) {
      const p = projects.find(([k, name]) => k === arg || name === arg);
      if (!p) { line(`cat: ${arg || '(nothing)'}: try one of ${projects.map((x) => x[0]).join(', ')}`); return; }
      line(`${p[1]}: ${p[2]}`);
      linkLine('read more: ', 'dharun.dev' + p[3], p[3]);
    },
    open(arg) {
      const p = projects.find(([k]) => k === arg);
      const to = p ? p[3] : pages.includes(arg) ? '/' + arg : null;
      if (!to) { line(`open: try ${pages.slice(0, 6).join(', ')}, or a project name from ls`); return; }
      line(`opening ${to}`);
      setTimeout(() => { location.href = to; }, SK.calm() ? 0 : 350);
    },
    async uptime() {
      const s = await getStats();
      const h = s && s.homelab;
      if (h && h.ok !== false && h.uptime_s) {
        const cpu = Array.isArray(h.cpu) && h.cpu.length ? h.cpu[h.cpu.length - 1][1] : null;
        line(`up ${dur(h.uptime_s)} since the last power cut or reboot`);
        if (h.guests_up != null) line(`${h.guests_up} of ${h.guests_total} guests running${cpu != null ? `, cpu ${Math.round(cpu)}% busy` : ''}${h.stale ? ' (last good reading)' : ''}`);
      } else {
        line("the server's numbers aren't answering right now.");
        line('last measured: 22 guests back in 53 seconds after a power cut.');
      }
    },
    fetch() {
      const art = ['   .------.    ', '   | :::: |    ', '   | :::: |    ', "   '------'    "];
      const facts = ['host      proxmox ve, at my family\'s home', 'cpu       intel core i9-14900k, 32 threads', 'memory    32 gb ddr4-3200', 'disks     1 tb nvme + 2 tb nas drive', 'ups       none. it recovers by itself.'];
      for (let i = 0; i < facts.length; i++) line((art[i] || '               ') + facts[i]);
    },
    curl(arg, rest) { return curl(arg, rest); },
    clear() { out.textContent = ''; },
    history() { hist.forEach((h, i) => line(`${String(i + 1).padStart(3)}  ${h}`)); },
    sudo() { line('nice try. this is a website, and you are a guest.'); },
    exit() { line('there is no exit. try open projects.'); },
  };
  const hist = [];
  let hpos = 0;

  async function run(raw) {
    const [cmd, a1 = '', a2 = ''] = raw.trim().toLowerCase().split(/\s+/);
    if (!cmd) return;
    hist.push(raw.trim());
    hpos = hist.length;
    const f = cmds[cmd] || (cmd === 'cd' ? () => cmds.open(a1) : null);
    if (!f) { line(`${cmd}: command not found. type help.`); return; }
    await f(a1, cmd === 'curl' ? raw.trim().split(/\s+/)[2] : a2);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    echo(v);
    input.disabled = true;
    await run(v);
    input.disabled = false;
    input.focus({ preventScroll: true });
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && hpos > 0) { input.value = hist[--hpos]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { hpos = Math.min(hist.length, hpos + 1); input.value = hist[hpos] || ''; e.preventDefault(); }
    else if (e.key === 'Tab') {
      const words = input.value.split(' ');
      const pool = words.length > 1 ? [...projects.map((p) => p[0]), ...pages, 'pincode', 'ifsc', 'workday'] : Object.keys(cmds);
      const hit = pool.filter((w) => w.startsWith(words[words.length - 1]));
      if (hit.length === 1) { words[words.length - 1] = hit[0]; input.value = words.join(' ') + ' '; }
      e.preventDefault();
    }
  });
  out.addEventListener('click', () => input.focus({ preventScroll: true }));

  // ---- the opening ----
  (async () => {
    input.disabled = true;
    for (const c of ['whoami', 'ls', 'uptime']) {
      await typeCmd(c);
      await run(c);
      await SK.wait(380);
    }
    line('');
    line('your turn. try: curl pincode 637001', 'ht-dim');
    input.disabled = false;
  })();
})();
