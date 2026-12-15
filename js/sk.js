/* Small helpers for the drawings made by script: seeded wobble, so a line drawn by script looks
   like the marker sketches (same idea as js/marker-chart.js). SVG is built with
   createElementNS; text always goes in with textContent. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function rng(seed) {
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  function el(tag, attrs = {}, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }
  // a wobbly polyline through pts; amp is how far the pen strays
  function line(pts, seed, amp = 1.4, closed = false) {
    const r = rng(seed);
    const p = closed ? [...pts, pts[0]] : pts;
    let d = `M${(p[0][0] + (r() - .5) * amp).toFixed(1)} ${(p[0][1] + (r() - .5) * amp).toFixed(1)}`;
    for (let i = 1; i < p.length; i++) {
      const [x0, y0] = p[i - 1], [x1, y1] = p[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(1, Math.round(len / 40));
      for (let j = 1; j <= n; j++) {
        const t = j / n;
        const mx = x0 + (x1 - x0) * (t - .5 / n) + (r() - .5) * amp * 1.6;
        const my = y0 + (y1 - y0) * (t - .5 / n) + (r() - .5) * amp * 1.6;
        const ex = x0 + (x1 - x0) * t + (j === n ? (r() - .5) * amp : 0);
        const ey = y0 + (y1 - y0) * t + (j === n ? (r() - .5) * amp : 0);
        d += ` Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      }
    }
    return d;
  }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  // a pastel patch that spills a little to the lower right, then the ink box on top
  function box(svg, x, y, w, h, { seed = 'b', fill = null, cls = 'sk-ink' } = {}) {
    const g = el('g', {}, svg);
    if (fill) el('path', { d: line(rect(x + 3, y + 4, w + 2, h + 1), seed + 'f', 3, true), class: 'p-' + fill }, g);
    el('path', { d: line(rect(x, y, w, h), seed, 1.6, true), class: cls }, g);
    return g;
  }
  function text(svg, x, y, s, cls = 'sk-t', anchor = 'middle') {
    const t = el('text', { x, y, class: cls, 'text-anchor': anchor }, svg);
    t.textContent = s;
    return t;
  }
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));
  window.SK = { rng, el, line, rect, box, text, calm, wait };
})();
