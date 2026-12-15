/* theme.js: the theme switch in the header. three themes: light, chalk and ember.
   the inline script in each page's head has already set the theme before the first
   paint (saved choice, else the system setting: dark means chalk). chalk is
   html[data-theme="dark"]; ember is html[data-theme="dark"][data-dark="ember"], so it
   starts from every chalk rule and changes only colours. this adds the button, which
   shows the theme in use and moves to the next one on each press, saves the choice,
   and follows the system while nothing is saved. saved values: light, dark (chalk), ember. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'theme';
  var ORDER = ['light', 'dark', 'ember'];
  var NAME = { light: 'light', dark: 'chalk', ember: 'ember' };
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function current() {
    if (root.getAttribute('data-theme') !== 'dark') return 'light';
    return root.getAttribute('data-dark') === 'ember' ? 'ember' : 'dark';
  }

  var ICON = {
    light: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    ember: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21.5c-3.9 0-6.6-2.7-6.6-6.3 0-3.4 2.4-5.4 3.9-7.6.5 1.6 1.4 2.6 2.4 3.1.3-3 1.5-5.6 3.6-7.2-.3 2.9.8 4.9 2.2 6.8 1 1.4 1.7 3 1.7 4.9 0 3.6-3.1 6.3-7.2 6.3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 18.6c-1.5 0-2.5-1-2.5-2.3 0-1.5 1.2-2.3 2-3.6.9 1.2 3 2 3 3.7 0 1.2-1 2.2-2.5 2.2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle';

  function next(t) { return ORDER[(ORDER.indexOf(t) + 1) % ORDER.length]; }

  function paint() {
    var t = current(), n = next(t);
    // the button shows the theme in use; the label says what a press does
    btn.innerHTML = ICON[t] + '<span class="tt-label"></span>';
    btn.querySelector('.tt-label').textContent = NAME[t];
    var say = 'theme: ' + NAME[t] + '. switch to ' + NAME[n];
    btn.setAttribute('aria-label', say);
    btn.title = say;
  }

  function set(theme, keep) {
    root.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
    if (theme === 'ember') root.setAttribute('data-dark', 'ember');
    else root.removeAttribute('data-dark');
    if (keep) { try { localStorage.setItem(KEY, theme); } catch (e) {} }
    paint();
    try { document.dispatchEvent(new CustomEvent('themechange', { detail: theme })); } catch (e) {}
  }

  btn.addEventListener('click', function () { set(next(current()), true); });

  if (media) {
    var follow = function (e) { if (!saved()) set(e.matches ? 'dark' : 'light', false); };
    if (media.addEventListener) media.addEventListener('change', follow);
    else if (media.addListener) media.addListener(follow);
  }

  paint();
  var header = document.getElementById('header');
  if (header) header.appendChild(btn);
})();
