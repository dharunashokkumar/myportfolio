// the "numbers, live" tile on the home page. reads /api/stats (the same pages function behind
// /stats, cached at the edge for 15 minutes) and swaps the written numbers for live ones.
// while it loads, the four numbers show as plain placeholder blocks (css/pages.css, .is-loading).
// without javascript, or if the call fails or takes over 8 seconds, the numbers written in the html stay.
// output goes in with textContent only.
(function () {
  var box = document.querySelector('[data-home-live]');
  if (!box || !window.fetch) return;
  function q(sel) { return box.querySelector(sel); }
  box.classList.add('is-loading');
  box.setAttribute('aria-busy', 'true');
  function done() { box.classList.remove('is-loading'); box.removeAttribute('aria-busy'); }
  var ctl = window.AbortController ? new AbortController() : null;
  var limit = setTimeout(function () { if (ctl) ctl.abort(); done(); }, 8000);
  function put(name, value, label) {
    var v = q('[data-live="' + name + '"]');
    var l = q('[data-live-label="' + name + '"]');
    if (!v || value == null) return;
    v.textContent = value;
    if (l && label) l.textContent = label;
  }
  function short(n) {
    if (n >= 1e6) return (Math.round(n / 1e5) / 10) + 'm';
    if (n >= 1e4) return Math.round(n / 1e3) + 'k';
    return Number(n).toLocaleString('en-GB');
  }
  fetch('/api/stats', { headers: { accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      clearTimeout(limit);
      done();
      var h = d.homelab, a = d.api, g = d.github, any = false;
      if (h && h.ok) {
        if (h.guests_total) { put('guests', h.guests_up + '/' + h.guests_total, 'containers and vms running at home'); any = true; }
        if (h.uptime_s != null) {
          var days = Math.floor(h.uptime_s / 86400);
          put('uptime', days + (days === 1 ? ' day' : ' days'), 'since the last power cut or reboot');
          any = true;
        }
      }
      if (a && a.ok && a.lifetime) { put('api', short(a.lifetime), 'requests india api has answered'); any = true; }
      if (g && g.ok && g.public_repos != null) { put('repos', String(g.public_repos), 'public repositories on github'); any = true; }
      if (!any) return;
      var dot = q('[data-live-dot]'); if (dot) dot.className = 'live-dot';
      var when = q('[data-live-when]'); if (when) when.textContent = 'live, from /api/stats';
    })
    .catch(function () { clearTimeout(limit); done(); });
})();
