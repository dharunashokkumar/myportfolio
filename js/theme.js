/* theme.js: the light/dark toggle in the header.
   the inline script in each page's head has already set html[data-theme]
   before the first paint (saved choice, else the system setting). this adds the
   button, saves the reader's choice, and follows the system while nothing is saved. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'theme';
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function current() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle';

  function paint() {
    var dark = current() === 'dark';
    // the button shows what pressing it does
    btn.innerHTML = (dark ? SUN : MOON) + '<span class="tt-label"></span>';
    btn.querySelector('.tt-label').textContent = dark ? 'light' : 'dark';
    btn.setAttribute('aria-label', dark ? 'switch to light mode' : 'switch to dark mode');
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.title = dark ? 'switch to light mode' : 'switch to dark mode';
  }

  function set(theme, keep) {
    root.setAttribute('data-theme', theme);
    if (keep) { try { localStorage.setItem(KEY, theme); } catch (e) {} }
    paint();
  }

  btn.addEventListener('click', function () {
    set(current() === 'dark' ? 'light' : 'dark', true);
  });

  if (media) {
    var follow = function (e) { if (!saved()) set(e.matches ? 'dark' : 'light', false); };
    if (media.addEventListener) media.addEventListener('change', follow);
    else if (media.addListener) media.addListener(follow);
  }

  paint();
  var header = document.getElementById('header');
  if (header) header.appendChild(btn);
})();
