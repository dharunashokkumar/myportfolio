/* the one small thing every page shares: "copy link" on posts. the button stays hidden without this. */
(() => {
  'use strict';
  document.querySelectorAll('[data-copy]').forEach((b) => {
    if (!navigator.clipboard) return;
    b.hidden = false;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(document.querySelector('link[rel=canonical]')?.href || location.href); b.textContent = 'copied'; } catch (e) { b.textContent = 'not copied'; }
      setTimeout(() => { b.textContent = 'copy link'; }, 1600);
    });
  });
})();
