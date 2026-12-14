// /stats (and the status line on /homelab): reads /api/stats, a pages function that asks
// my grafana and github for a few fixed numbers, and draws them with marker-chart.js.
// without javascript, the text written in the html stays. while the numbers load, the tiles
// and charts show plain placeholder blocks (css/marker-chart.css, .mc-loading); if the call
// fails or takes longer than 12 seconds, each empty chart says so instead of staying blank.
// output goes in with textContent only.
(function () {
  if (!window.fetch) return;
  var MC = window.MarkerChart;
  var root = document.documentElement;
  var busy = document.querySelector('[data-stats]') || document.body;
  root.classList.add('mc-loading');
  busy.setAttribute('aria-busy', 'true');
  var finished = false;
  // after the answer (or the lack of one): any tile or chart still empty gets a line instead of a blank
  function finish(failed) {
    if (finished) return;
    finished = true;
    root.classList.remove('mc-loading');
    busy.removeAttribute('aria-busy');
    Array.prototype.forEach.call(document.querySelectorAll('.mc'), function (box) {
      if (box.firstChild) return;
      var p = document.createElement('p');
      p.className = 'mc-none';
      p.textContent = failed ? 'this chart didn’t load. reload the page to try again.' : 'no numbers for this chart right now.';
      box.appendChild(p);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.mc-tile'), function (t) {
      var v = t.querySelector('.mc-v');
      if (v && !t.querySelector('.mc-frame') && v.textContent === '…') { v.textContent = '–'; v.title = 'not loaded'; }
    });
  }
  var $ = function (sel) { return document.querySelector(sel); };
  function num(n) { return Number(n).toLocaleString('en-GB'); }
  function set(sel, str) { var e = $(sel); if (e) e.textContent = str; }
  function ago(iso) {
    var s = (Date.now() - Date.parse(iso)) / 1000;
    if (!(s >= 0)) return 'just now';
    if (s < 90) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' minutes ago';
    if (s < 86400) { var h = Math.round(s / 3600); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
    var d = Math.round(s / 86400); return d + (d === 1 ? ' day ago' : ' days ago');
  }
  function days(sec) { var d = Math.floor(sec / 86400); return d + (d === 1 ? ' day' : ' days'); }
  function short(n) {
    if (n >= 1e6) return (Math.round(n / 1e5) / 10) + 'm';
    if (n >= 1e4) return Math.round(n / 1e3) + 'k';
    return num(n);
  }
  function day(t) { var d = new Date(t * 1000); return d.getUTCDate() + ' ' + MC.months[d.getUTCMonth()]; }
  function tile(name, value, colour) {
    var e = document.querySelector('[data-tile="' + name + '"]');
    if (!e || value == null) return;
    var draw = function () { MC.tile(e, value, colour, name); };
    draw();
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(draw); }).observe(e);
  }
  function chart(name) { return document.querySelector('[data-mc="' + name + '"]'); }
  // each page holds only some of the charts (/stats has them all); draw what's there
  var D = {};
  ['line', 'bars', 'hbars', 'calendar', 'timeline'].forEach(function (k) {
    D[k] = function (box) { if (box && MC) MC[k].apply(null, arguments); };
  });
  function off(section, why) {
    var e = document.querySelector('[data-off="' + section + '"]');
    if (e) { e.hidden = false; e.textContent = why; }
  }
  // a part that failed this time comes back as its last good copy, marked stale
  function stale(section, part, what) {
    if (part.stale && part.at) off(section, what + ' didn’t answer this time, so these are the numbers from ' + ago(part.at) + '.');
  }

  var KIND = { person: 'people', 'ai-assistant': 'ai assistants', program: 'programs and scripts', crawlers: 'search crawlers',
    'search-crawler': 'search crawlers', 'ai-crawler': 'ai crawlers', bot: 'other bots', unknown: 'couldn’t tell' };
  var COUNTRY = { IN: 'india', US: 'united states', DE: 'germany', GB: 'united kingdom', SG: 'singapore', NL: 'netherlands',
    FR: 'france', JP: 'japan', CA: 'canada', AU: 'australia', IE: 'ireland', FI: 'finland', SE: 'sweden', CN: 'china',
    BR: 'brazil', RU: 'russia', HK: 'hong kong', KR: 'south korea', AE: 'uae', ID: 'indonesia', VN: 'vietnam', PL: 'poland' };

  function lab(h) {
    var status = $('[data-lab-status]');
    if (!h.ok) {
      off('homelab', 'the home server’s numbers aren’t reachable right now, so these charts are blank. that usually means it’s a power cut at home.');
      return;
    }
    stale('homelab', h, 'the home server');
    if (status && h.uptime_s != null) {
      status.textContent = 'up for ' + days(h.uptime_s) + (h.guests_total ? ', with ' + h.guests_up + ' of ' + h.guests_total + ' containers and vms running' : '') + '. ';
      if (chart('cpu')) {
        status.appendChild(document.createTextNode('the last 7 days are drawn below.'));
      } else {
        var a = document.createElement('a'); a.href = '/homelab#live'; a.textContent = 'the last 7 days, drawn.';
        status.appendChild(a);
      }
    }
    if (!MC) return;
    if (h.uptime_s != null) tile('uptime', days(h.uptime_s), 'blue');
    if (h.guests_total) tile('guests', h.guests_up + ' / ' + h.guests_total, 'green');
    if (h.targets_total) tile('targets', h.targets_up + ' / ' + h.targets_total, 'yellow');
    if (h.cores) tile('size', h.cores + ' threads · ' + h.mem_gb + ' gb', 'grey');
    var wk = ['7 days ago', 'now'];
    D.line(chart('cpu'), [{ data: h.cpu, colour: 'blue' }], { unit: '%', floor: 10, ago: wk, seed: 'cpu', label: 'cpu busy over the last 7 days' });
    D.line(chart('mem'), [{ data: h.mem, colour: 'green' }], { unit: '%', max: 100, ago: wk, seed: 'mem', label: 'memory in use over the last 7 days' });
    D.line(chart('net'), [{ data: h.net_in, colour: 'purple' }, { data: h.net_out, colour: 'peach', patch: true }],
      { fmt: function (v) { return (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)) + ' mb/s'; }, ago: wk, seed: 'net', clip: true, label: 'network traffic in and out over the last 7 days' });
  }

  function api(a) {
    if (!a.ok) { off('api', 'india api’s numbers live on the home server, which isn’t answering right now.'); return; }
    stale('api', a, 'india api');
    tile('api-life', short(a.lifetime), 'peach');
    tile('api-countries', String(a.countries_count), 'blue');
    tile('api-states', String(a.states_count), 'green');
    tile('api-attacks', short(a.attacks_30d), 'grey');
    var month = a.per_day.filter(function (d) { return d[1] != null; });
    D.bars(chart('api-days'), month, { colour: 'peach', seed: 'apidays', ago: [month.length ? day(month[0][0]) : '', 'today'],
      tip: function (t, v) { return day(t) + ': ' + num(v) + ' requests'; }, label: 'requests per day over the last 30 days' });
    D.hbars(chart('api-kinds'), a.kinds, { colour: 'yellow', seed: 'kinds', label: 'who asked, last 30 days', fmt: short,
      name: function (k) { return KIND[k] || k; } });
    D.hbars(chart('api-countries'), a.countries, { colour: 'blue', seed: 'countries', fmt: short, label: 'where requests came from, last 30 days',
      name: function (k) { return COUNTRY[k] || k.toLowerCase(); } });
    D.hbars(chart('api-routes'), a.routes, { colour: 'peach', seed: 'routes', fmt: short, label: 'the busiest endpoints, last 30 days' });
    D.line(chart('api-speed'), [{ data: a.p95_ms, colour: 'grey' }, { data: a.p50_ms, colour: 'green', patch: true }],
      { fmt: function (v) { return (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)) + ' ms'; }, ago: ['7 days ago', 'now'], seed: 'speed', clip: true, label: 'response time over the last 7 days' });
  }

  function github(g) {
    if (!g.ok) { off('github', 'github didn’t answer this time. it will on the next try.'); return; }
    stale('github', g, 'github');
    var c = g.calendar;
    if (c) {
      tile('gh-total', num(c.total), 'green');
      set('[data-gh-span]', c.kind === 'contributions' ? 'contributions in the last year' : 'public events, last ' + c.span);
      D.calendar(chart('gh-cal'), c.days, { colour: 'green', seed: 'cal', word: c.kind === 'contributions' ? 'contributions' : 'events',
        label: 'a calendar of my github activity' });
      if (c.commits != null) {
        D.hbars(chart('gh-kinds'), [
          { k: 'commits', v: c.commits }, { k: 'pull requests', v: c.prs }, { k: 'issues', v: c.issues }, { k: 'reviews', v: c.reviews },
        ].filter(function (r) { return r.v > 0; }), { colour: 'green', seed: 'ghkinds', label: 'contributions by kind, last year' });
      } else {
        var w = chart('gh-kinds'); if (w && w.parentNode) w.parentNode.hidden = true;
      }
    }
    tile('gh-repos', String(g.public_repos), 'purple');
    tile('gh-stars', String(g.stars), 'yellow');
    tile('gh-followers', String(g.followers), 'blue');
    D.hbars(chart('gh-langs'), g.languages, { colour: 'purple', seed: 'langs', label: 'main language of my public repositories',
      fmt: function (v) { return v + (v === 1 ? ' repo' : ' repos'); } });
    D.timeline(chart('gh-recent'), g.recent.map(function (r) { return { k: r.name, t: Date.parse(r.pushed) / 1000 }; }),
      { colour: 'grey', seed: 'recent', span: 30, label: 'when my repositories were last pushed' });
  }

  var ctl = window.AbortController ? new AbortController() : null;
  var limit = setTimeout(function () {
    if (ctl) ctl.abort();
    set('[data-stats-fetched]', 'the numbers took too long this time. reload to try again.');
    finish(true);
  }, 12000);
  fetch('/api/stats', { headers: { accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      clearTimeout(limit);
      if (finished) return;
      if (data.homelab) lab(data.homelab);
      if (MC) {
        if (data.api) api(data.api);
        if (data.github) github(data.github);
        if (data.fetched) set('[data-stats-fetched]', 'drawn from numbers fetched ' + ago(data.fetched) + '.');
        var page = $('[data-stats]'); if (page) page.setAttribute('data-live', '');
      }
      finish(false);
    })
    .catch(function () {
      clearTimeout(limit);
      if (finished) return;
      set('[data-stats-fetched]', 'the numbers didn’t load this time. reload to try again.');
      finish(true);
    });
})();
