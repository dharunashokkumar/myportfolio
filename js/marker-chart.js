// marker-chart: charts drawn like the sketches in img/sketch. wobbly dark ink, loose pastel
// patches that spill to the lower right, a fine pen for detail. it's the same rules as
// the marker-svg generator, ported to the browser so the charts can be live.
//
// every chart is drawn at the element's real pixel width (and redrawn when that width
// changes), so a 2.5 stroke is 2.5 pixels and labels are plain readable text. the wobble
// is seeded per chart, so a reload draws the same lines. text goes in with textContent.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#2E2E2E';
  var PAL = {
    blue: ['#9CCDE8', '#2F7CC4'], peach: ['#F6BD78', '#D97757'], yellow: ['#F7DD72', '#D97757'],
    green: ['#B7DFA4', '#2E8B57'], purple: ['#CDB6EC', '#7C5CBF'], grey: ['#D1D1D1', '#878787'],
  };
  var SHADE = [0.62, 0.78]; // light from the upper left; colour spills lower right

  // ---------- seeded wobble ----------
  function rng(seed) {
    var h = 1779033703 ^ seed.length;
    for (var i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
      var t = (h ^= h >>> 16) >>> 0; return t / 4294967296;
    };
  }
  function f(v) { return Math.round(v * 10) / 10; }

  function Pen(seed) { this.r = rng(seed); }
  Pen.prototype.j = function (a) { return (this.r() * 2 - 1) * a; };
  // catmull-rom through points -> cubic path segments
  Pen.prototype.cr = function (pts) {
    var d = '';
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d;
  };
  // straight wobbly edges with sharp corners; a closed shape overshoots its start a touch
  Pen.prototype.poly = function (pts, closed, amp) {
    var self = this; amp = amp == null ? 1 : amp;
    pts = pts.map(function (p) { return [p[0] + self.j(0.6), p[1] + self.j(0.6)]; });
    var ring = closed ? pts.concat([pts[0]]) : pts, d = 'M' + f(ring[0][0]) + ' ' + f(ring[0][1]);
    for (var i = 0; i < ring.length - 1; i++) {
      var a = ring[i], b = ring[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      var n = Math.max(1, Math.round(L / 20)), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, e = [];
      for (var k = 0; k <= n; k++) {
        var t = k / n, o = k > 0 && k < n ? self.j(amp) : 0;
        e.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o]);
      }
      d += self.cr(e);
    }
    if (closed && ring.length > 2) {
      var A = ring[0], B = ring[1], LL = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, q = Math.min(6, LL * 0.3) / LL;
      d += 'L' + f(A[0] + (B[0] - A[0]) * q + self.j(1.2)) + ' ' + f(A[1] + (B[1] - A[1]) * q + self.j(1.2));
    }
    return d;
  };
  Pen.prototype.curve = function (pts, amp) {
    var self = this; amp = amp == null ? 0.8 : amp;
    pts = pts.map(function (p) { return [p[0] + self.j(amp), p[1] + self.j(amp)]; });
    return 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]) + this.cr(pts);
  };
  // loose patch: spills past the outline on the shaded side, stops short on the lit side
  Pen.prototype.patch = function (pts, spill, inset) {
    var self = this, cx = 0, cy = 0; spill = spill == null ? 6 : spill; inset = inset == null ? 3 : inset;
    pts.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length;
    return pts.map(function (p) {
      var dx = p[0] - cx, dy = p[1] - cy, L = Math.hypot(dx, dy) || 1;
      var dot = (dx * SHADE[0] + dy * SHADE[1]) / L, m = dot > 0 ? spill * dot : inset * dot;
      return [p[0] + dx / L * m + self.j(1.2), p[1] + dy / L * m + self.j(1.2)];
    });
  };

  // ---------- svg helpers ----------
  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(w, h, label) {
    var s = el('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, role: 'img', class: 'mc-svg' });
    s.style.display = 'block'; s.style.overflow = 'visible';
    if (label) el('title', {}, s).textContent = label;
    return s;
  }
  function ink(s, d, w, colour, op) {
    return el('path', { d: d, fill: 'none', stroke: colour || INK, 'stroke-width': w || 2.5, 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'stroke-opacity': op }, s);
  }
  function fill(s, pts, colour, op) {
    return el('polygon', { points: pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' '), fill: colour, 'fill-opacity': op }, s);
  }
  function text(s, x, y, str, anchor, cls) {
    var t = el('text', { x: f(x), y: f(y), 'text-anchor': anchor || 'start', class: cls || 'mc-t' }, s);
    t.textContent = str;
    return t;
  }
  function tip(node, str) { el('title', {}, node).textContent = str; return node; }

  // ---------- redraw at the real width ----------
  function mount(box, draw) {
    var last = 0;
    function go() {
      var w = Math.floor(box.clientWidth);
      if (!w || Math.abs(w - last) < 4) return;
      last = w;
      while (box.firstChild) box.removeChild(box.firstChild);
      draw(w);
    }
    go();
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(go); }).observe(box);
    box.setAttribute('data-mc-drawn', '');
  }

  // a fine-pen circle drawn twice-round, like circling a number on paper
  function ring(s, pen, x, y, r) {
    var pts = [];
    for (var i = 0; i <= 16; i++) {
      var a = -2.2 + i / 14 * Math.PI * 2, rr = r + pen.j(1.5);
      pts.push([x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr]);
    }
    ink(s, pen.curve(pts, 0.4), 1.2);
  }

  // ---------- charts ----------

  // line chart over time. series: [{ data: [[unix, v], ...], colour, name }]. the first
  // series gets the pastel patch under it; later ones are lines with a lighter patch.
  // o: { min, max, unit, fmt, ago: ['7 days ago', 'now'], seed, peak: true }
  function line(box, series, o) {
    o = o || {};
    var fmt = o.fmt || function (v) { return Math.round(v) + (o.unit || ''); };
    series = series.filter(function (s) { return s.data && s.data.length > 1; });
    if (!series.length) return empty(box, o.none);
    mount(box, function (W) {
      var H = o.height || 170, L = 40, R = 14, T = 16, B = 24, pen = new Pen(o.seed || 'line');
      var all = [];
      series.forEach(function (s) { s.data.forEach(function (p) { if (p[1] != null) all.push(p); }); });
      var t0 = Math.min.apply(null, all.map(function (p) { return p[0]; })), t1 = Math.max.apply(null, all.map(function (p) { return p[0]; }));
      var top = Math.max.apply(null, all.map(function (p) { return p[1]; }));
      // o.clip: a rare spike shouldn't flatten the whole week. scale to the bulk of the
      // values, draw spikes running off the top, and still label the true peak.
      if (o.clip) {
        var sorted = all.map(function (p) { return p[1]; }).sort(function (a, b) { return a - b; });
        top = Math.min(top, sorted[Math.floor(sorted.length * 0.95)] * 1.8);
      }
      var vmax = o.max != null ? o.max : niceMax(Math.max(o.floor || 0, top));
      var cap = function (v) { return Math.min(v, vmax * 1.06); };
      var vmin = o.min != null ? o.min : 0;
      var X = function (t) { return L + (t - t0) / ((t1 - t0) || 1) * (W - L - R); };
      var Y = function (v) { return T + (1 - (v - vmin) / ((vmax - vmin) || 1)) * (H - T - B); };
      var s = svg(W, H, o.label);

      [0.5, 1].forEach(function (g) {
        var y = Y(vmin + (vmax - vmin) * g);
        ink(s, pen.poly([[L, y], [W - R, y]], false, 0.6), 1, '#D1D1D1');
        text(s, L - 8, y + 4, fmt(vmin + (vmax - vmin) * g), 'end');
      });
      text(s, L - 8, Y(vmin) + 4, fmt(vmin), 'end');

      series.forEach(function (sr, i) {
        var pts = sr.data.filter(function (p) { return p[1] != null; }).map(function (p) { return [X(p[0]), Y(cap(p[1]))]; });
        var col = PAL[sr.colour || 'blue'];
        if (i === 0 || sr.patch) {
          var area = pts.concat([[pts[pts.length - 1][0], Y(vmin)], [pts[0][0], Y(vmin)]]);
          fill(s, pen.patch(simplify(area, 60), 4, 1.5), col[0], i === 0 ? 1 : 0.55);
        }
      });
      ink(s, pen.poly([[L, Y(vmin)], [W - R, Y(vmin)]], false, 0.5), 1.2); // baseline
      for (var k = 0; k <= 6; k++) { var x = L + k / 6 * (W - L - R); ink(s, pen.poly([[x, Y(vmin)], [x, Y(vmin) + 4]], false, 0.2), 1.2); }
      series.forEach(function (sr, i) {
        var pts = sr.data.filter(function (p) { return p[1] != null; }).map(function (p) { return [X(p[0]), Y(cap(p[1]))]; });
        ink(s, pen.curve(pts, 0.5), i === 0 ? 2.5 : 1.8, INK, i === 0 ? null : 0.75);
        if (i === 0) {
          var lastP = pts[pts.length - 1];
          el('circle', { cx: f(lastP[0]), cy: f(lastP[1]), r: 3.6, fill: PAL[sr.colour || 'blue'][1], stroke: INK, 'stroke-width': 1.2 }, s);
          if (o.peak !== false) {
            var vals = sr.data.filter(function (p) { return p[1] != null; }), mi = 0;
            vals.forEach(function (p, j) { if (p[1] > vals[mi][1]) mi = j; });
            var pk = pts[mi];
            if (mi < vals.length - 2) {
              ring(s, pen, pk[0], pk[1], 7);
              var right = pk[0] < W - 110;
              text(s, pk[0] + (right ? 13 : -13), Math.max(12, pk[1] - 9), 'peak ' + fmt(vals[mi][1]), right ? 'start' : 'end', 'mc-t mc-strong');
            }
          }
        }
      });
      var ago = o.ago || ['', 'now'];
      text(s, L, H - 4, ago[0]); text(s, W - R, H - 4, ago[1], 'end');
      box.appendChild(s);
    });
  }

  // bars over time: data [[unix, v], ...]; o.tip(t, v) gives each bar's tooltip
  function bars(box, data, o) {
    o = o || {};
    if (!data || !data.length) return empty(box, o.none);
    var fmt = o.fmt || num;
    mount(box, function (W) {
      var H = o.height || 170, L = 40, R = 8, T = 18, B = 24, pen = new Pen(o.seed || 'bars'), col = PAL[o.colour || 'peach'];
      var vmax = niceMax(Math.max.apply(null, data.map(function (d) { return d[1]; })) || 1);
      var Y = function (v) { return T + (1 - v / vmax) * (H - T - B); };
      var s = svg(W, H, o.label), n = data.length, slot = (W - L - R) / n, bw = Math.max(2, slot * 0.68);
      ink(s, pen.poly([[L, Y(vmax)], [W - R, Y(vmax)]], false, 0.6), 1, '#D1D1D1');
      text(s, L - 8, Y(vmax) + 4, fmt(vmax), 'end'); text(s, L - 8, Y(0) + 4, '0', 'end');
      var mi = 0; data.forEach(function (d, i) { if (d[1] > data[mi][1]) mi = i; });
      data.forEach(function (d, i) {
        var x = L + i * slot + (slot - bw) / 2, y = Y(d[1]), g = el('g', {}, s);
        if (d[1] > 0) {
          var box4 = [[x, y], [x + bw, y], [x + bw, Y(0)], [x, Y(0)]];
          fill(g, pen.patch(box4, 3, 1.5), col[0]);
          if (bw > 6) fill(g, [[x + bw * 0.62, y + 2], [x + bw, y], [x + bw, Y(0)], [x + bw * 0.62, Y(0)]], col[1], 0.3);
          ink(g, pen.poly([[x, Y(0)], [x, y], [x + bw, y], [x + bw, Y(0)]], false, 0.5), bw > 7 ? 1.8 : 1.2);
        }
        var hit = el('rect', { x: f(L + i * slot), y: T, width: f(slot), height: H - T - B, fill: 'transparent' }, g);
        tip(hit, o.tip ? o.tip(d[0], d[1]) : fmt(d[1]));
      });
      ink(s, pen.poly([[L, Y(0)], [W - R, Y(0)]], false, 0.5), 2.5);
      var px = L + mi * slot + slot / 2;
      text(s, Math.min(Math.max(px, L + 30), W - R - 30), Y(data[mi][1]) - 6, fmt(data[mi][1]), 'middle', 'mc-t mc-strong');
      var ago = o.ago || ['', 'today'];
      text(s, L, H - 4, ago[0]); text(s, W - R, H - 4, ago[1], 'end');
      box.appendChild(s);
    });
  }

  // horizontal bars: rows [{ k, v }]. o.fmt for the value, o.name(k) for the row's name,
  // o.label for the whole chart
  function hbars(box, rows, o) {
    o = o || {};
    if (!rows || !rows.length) return empty(box, o.none);
    var fmt = o.fmt || num;
    mount(box, function (W) {
      var rowH = 30, s = svg(W, rows.length * rowH + 6, o.label), pen = new Pen(o.seed || 'hbars'), col = PAL[o.colour || 'purple'];
      var lw = Math.min(150, Math.round(W * 0.34)), vw = 64, x0 = lw + 10, x1 = W - vw;
      var vmax = Math.max.apply(null, rows.map(function (r) { return r.v; })) || 1;
      ink(s, pen.poly([[x0, 2], [x0, rows.length * rowH + 2]], false, 0.6), 1.2);
      rows.forEach(function (r, i) {
        var y = i * rowH + 7, h = rowH - 13, x = x0 + Math.max(3, (x1 - x0) * r.v / vmax), g = el('g', {}, s);
        var name = o.name ? o.name(r.k) : r.k;
        text(g, lw, y + h - 2, clip(name, lw), 'end');
        fill(g, pen.patch([[x0, y], [x, y], [x, y + h], [x0, y + h]], 4, 1.5), col[0]);
        fill(g, [[x0, y + h * 0.62], [x, y + h * 0.62], [x, y + h], [x0, y + h]], col[1], 0.3);
        ink(g, pen.poly([[x0, y], [x, y], [x, y + h], [x0, y + h]], false, 0.5), i === 0 ? 2.5 : 1.8);
        text(g, x + 8, y + h - 2, fmt(r.v), 'start', i === 0 ? 'mc-t mc-strong' : 'mc-t');
        tip(g, name + ': ' + fmt(r.v));
      });
      box.appendChild(s);
    });
  }

  // when things last happened: rows [{ k, t: unix seconds }] on a track from o.span days
  // ago (left) to now (right)
  function timeline(box, rows, o) {
    o = o || {};
    if (!rows || !rows.length) return empty(box, o.none);
    var span = (o.span || 30) * 86400, now = Date.now() / 1000;
    mount(box, function (W) {
      var rowH = 30, H = rows.length * rowH + 22, s = svg(W, H, o.label), pen = new Pen(o.seed || 'time'), col = PAL[o.colour || 'grey'];
      var lw = Math.min(150, Math.round(W * 0.34)), x0 = lw + 14, x1 = W - 12;
      var X = function (t) { return x0 + Math.max(0, Math.min(1, 1 - (now - t) / span)) * (x1 - x0); };
      for (var k = 0; k <= 4; k++) { var gx = x0 + k / 4 * (x1 - x0); ink(s, pen.poly([[gx, 2], [gx, H - 20]], false, 0.4), 1, '#D1D1D1'); }
      rows.forEach(function (r, i) {
        var y = i * rowH + 16, x = X(r.t), g = el('g', {}, s), d = (now - r.t) / 86400;
        var when = d < 1 ? 'today' : d < 2 ? 'yesterday' : Math.round(d) + ' days ago';
        text(g, lw, y + 4, clip(r.k, lw), 'end');
        ink(g, pen.poly([[x0, y], [x1, y]], false, 0.5), 1.2);
        var c = []; for (var a = 0; a < 10; a++) c.push([x + Math.cos(a / 10 * 6.283) * 7, y + Math.sin(a / 10 * 6.283) * 6]);
        fill(g, pen.patch(c, 2.5, 1), col[0]);
        ink(g, pen.poly(c, true, 0.3), i === 0 ? 2.5 : 1.8);
        var right = x < x1 - 90;
        text(g, x + (right ? 12 : -12), y - 6, when, right ? 'start' : 'end', 'mc-t mc-small');
        tip(g, r.k + ': pushed ' + when);
      });
      text(s, x0, H - 4, (o.span || 30) + ' days ago'); text(s, x1, H - 4, 'today', 'end');
      box.appendChild(s);
    });
  }

  // a calendar of days: days [[yyyy-mm-dd, count], ...], oldest first, as weeks in columns
  function calendar(box, days, o) {
    o = o || {};
    if (!days || !days.length) return empty(box, o.none);
    var col = PAL[o.colour || 'green'], word = o.word || 'contributions';
    var nz = days.map(function (d) { return d[1]; }).filter(Boolean).sort(function (a, b) { return a - b; });
    var q = function (p) { return nz.length ? nz[Math.min(nz.length - 1, Math.floor(p * nz.length))] : 1; };
    var cuts = [q(0.25), q(0.5), q(0.8)];
    var level = function (c) { return !c ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4; };
    var first = new Date(days[0][0] + 'T00:00:00Z').getUTCDay();
    mount(box, function (W) {
      var weeksAll = Math.ceil((days.length + first) / 7);
      var cell = Math.max(9, Math.min(15, Math.floor((W - 8) / weeksAll)));
      var weeks = Math.min(weeksAll, Math.floor((W - 8) / cell));
      var skip = (weeksAll - weeks) * 7 - first, pen = new Pen(o.seed || 'cal');
      var shown = days.slice(Math.max(0, skip)), off = skip > 0 ? 0 : first, T = 18;
      var s = svg(W, T + cell * 7 + 4, o.label), lastMonth = '';
      shown.forEach(function (d, i) {
        var idx = i + off, wk = Math.floor(idx / 7), dow = idx % 7, x = 4 + wk * cell, y = T + dow * cell, c = cell - 3;
        var m = d[0].slice(5, 7);
        if (dow === 0 || i === 0) {
          if (m !== lastMonth && (i === 0 ? true : x < W - 30)) { if (i > 0 || shown.length < 60) text(s, x, 12, MONTHS[+m - 1], 'start', 'mc-t mc-small'); lastMonth = m; }
        }
        var lv = level(d[1]), g = el('g', {}, s), sq = [[x, y], [x + c, y], [x + c, y + c], [x, y + c]];
        if (lv) {
          fill(g, pen.patch(sq, 1.6, 0.6), col[0]);
          if (lv >= 2) fill(g, pen.patch(sq, 1.2, 0.4), col[1], lv === 2 ? 0.3 : lv === 3 ? 0.55 : 0.85);
          ink(g, pen.poly(sq, true, 0.3), 1.1);
        } else {
          ink(g, pen.poly(sq, true, 0.3), 1, '#D1D1D1');
        }
        tip(g, d[0] + ': ' + d[1] + ' ' + (d[1] === 1 ? word.replace(/s$/, '') : word));
      });
      box.appendChild(s);
    });
  }

  // a number on a marker tile. value is text; colour one of the palette names
  function tile(box, value, colour, seed) {
    box.classList.add('mc-tile');
    var v = box.querySelector('.mc-v');
    if (v) v.textContent = value;
    var old = box.querySelector('.mc-frame');
    if (old) old.remove();
    var W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    if (old && box._mc === W + 'x' + H + value) { box.insertBefore(old, box.firstChild); return; }
    box._mc = W + 'x' + H + value;
    var pen = new Pen(seed || value), col = PAL[colour || 'yellow'];
    var s = svg(W, H); s.setAttribute('class', 'mc-frame'); s.setAttribute('aria-hidden', 'true'); s.removeAttribute('role');
    s.style.position = 'absolute'; s.style.left = '0'; s.style.top = '0'; s.style.zIndex = '0'; s.style.pointerEvents = 'none';
    var r = [[3, 3], [W - 6, 3], [W - 6, H - 6], [3, H - 6]];
    // colour first: a loose patch that stops short of the upper left and spills past the
    // frame at the lower right, then the mid-tone on the shaded side, then the ink
    fill(s, pen.patch([[16, 14], [W - 10, 10], [W - 6, H - 8], [12, H - 10]], 7, 9), col[0]);
    fill(s, [[W * 0.78, 8], [W - 4, 6], [W - 2, H - 3], [W * 0.7, H - 4]], col[1], 0.3);
    ink(s, pen.poly(r, true, 0.8), 2.5);
    ink(s, pen.poly([[W - 22, 12], [W - 14, 12]], false, 0.3), 1.2);
    ink(s, pen.poly([[W - 14, 12], [W - 14, 20]], false, 0.3), 1.2);
    box.insertBefore(s, box.firstChild);
  }

  // ---------- small things ----------
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function num(n) { return Number(n).toLocaleString('en-GB'); }
  function niceMax(v) {
    if (!(v > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
    var steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) if (m <= steps[i]) return steps[i] * p;
    return 10 * p;
  }
  function simplify(pts, n) {
    if (pts.length <= n) return pts;
    var out = [], step = (pts.length - 3) / (n - 3);
    for (var i = 0; i < n - 3; i++) out.push(pts[Math.round(i * step)]);
    return out.concat(pts.slice(-3));
  }
  function clip(str, px) {
    var max = Math.floor(px / 7.4);
    return str.length > max ? str.slice(0, max - 1) + '…' : str;
  }
  function empty(box, msg) {
    while (box.firstChild) box.removeChild(box.firstChild);
    var p = document.createElement('p');
    p.className = 'mc-none';
    p.textContent = msg || 'nothing to draw yet.';
    box.appendChild(p);
  }

  window.MarkerChart = { line: line, bars: bars, hbars: hbars, calendar: calendar, timeline: timeline, tile: tile, empty: empty, num: num, months: MONTHS };
})();
