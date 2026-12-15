/* The demo switcher: a small pill in the corner that names the idea and steps between them. */
(() => {
  'use strict';
  const ideas = [
    ['terminal', 'a terminal you can type in'],
    ['request-trace', 'send a real request, watch it travel'],
    ['refresh-gate', 'try to break a dataset refresh'],
    ['server-map', 'the server, as a live map'],
    ['power-cut', 'cut the power, watch it come back'],
    ['git-log', 'the about page as a git log'],
  ];
  const here = location.pathname.replace(/\.html$/, '').split('/').pop();
  const i = Math.max(0, ideas.findIndex(([k]) => k === here));
  const nav = document.createElement('nav');
  nav.className = 'demo-switch';
  nav.setAttribute('aria-label', 'demo ideas');
  const prev = document.createElement('a');
  prev.href = ideas[(i + ideas.length - 1) % ideas.length][0];
  prev.textContent = '←';
  prev.setAttribute('aria-label', 'previous idea');
  const label = document.createElement('span');
  label.textContent = `idea ${i + 1} of ${ideas.length} · ${ideas[i][1]}`;
  const next = document.createElement('a');
  next.href = ideas[(i + 1) % ideas.length][0];
  next.textContent = '→';
  next.setAttribute('aria-label', 'next idea');
  nav.append(prev, label, next);
  document.body.appendChild(nav);
})();
