/* the ink dots above the page. the script in <head> has already picked an ink: a new one on every
   refresh, the same one while you walk around the site. this draws the dots, and a click changes it.
   it also runs the small things most pages share: the filter tabs, "on this page" and "copy link". */
(() => {
  'use strict';
  const INKS = ['cobalt', 'ember', 'moss', 'lagoon', 'rose', 'violet', 'marigold'];
  const root = document.documentElement;
  const box = document.querySelector('[data-inks]');
  const name = document.querySelector('[data-ink-name]');
  const swatches = document.querySelectorAll('[data-set-ink]');
  const show = () => {
    const now = root.dataset.ink;
    document.querySelectorAll('[data-inks] button, [data-set-ink]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.setInk || b.dataset.k) === now)));
    if (name) name.textContent = now;
  };
  const set = (ink) => {
    root.dataset.ink = ink;
    try { sessionStorage.setItem('ink', ink); localStorage.setItem('ink', ink); } catch (e) { /* private mode: it lasts for this page */ }
    show();
  };
  if (box) {
    INKS.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.k = k;
      b.title = k;
      b.setAttribute('aria-label', k + ' ink');
      b.style.setProperty('--c', `var(--${k})`);
      b.addEventListener('click', () => set(k));
      box.append(b);
    });
  }
  swatches.forEach((b) => b.addEventListener('click', () => set(b.dataset.setInk)));
  show();
  // a page the browser prepared early, or brought back with the back button, may hold an older ink
  const sync = () => {
    try { const s = sessionStorage.getItem('ink'); if (INKS.includes(s)) root.dataset.ink = s; } catch (e) { /* keep what it has */ }
    show();
  };
  addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  document.addEventListener('prerenderingchange', sync);

  // filter tabs: buttons with data-show, items with data-kind
  const tabs = document.querySelectorAll('[data-show]');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
    document.querySelectorAll('[data-kind]').forEach((s) => { s.hidden = t.dataset.show !== 'all' && !s.dataset.kind.split(' ').includes(t.dataset.show); });
  }));

  // "on this page": mark the part being read. the huge top margin keeps passed headings counted, so a long jump still updates it
  const toc = [...document.querySelectorAll('.toc a')].map((a) => [a, document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter((p) => p[1]);
  if (toc.length && 'IntersectionObserver' in window) {
    const mark = () => {
      let now = null;
      toc.forEach(([a, h]) => { if (h.getBoundingClientRect().top < innerHeight * .35) now = a; });
      toc.forEach(([a]) => { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    const seen = new IntersectionObserver(mark, { rootMargin: '9999999px 0px -65% 0px' });
    toc.forEach(([, h]) => seen.observe(h));
  }

  document.querySelectorAll('[data-copy]').forEach((b) => {
    if (!navigator.clipboard) return;
    b.hidden = false;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(document.querySelector('link[rel=canonical]')?.href || location.href); b.textContent = 'copied'; } catch (e) { b.textContent = 'not copied'; }
      setTimeout(() => { b.textContent = 'copy link'; }, 1600);
    });
  });
})();
