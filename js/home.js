/* the home page: the box that talks, the drawing beside the contents, and one live line from the server.
   without this script the box is a box, the list is a list, and the line keeps the words in the html. */
(() => {
  'use strict';
  const LINES = ['hello.', 'two thousand kilometres to the power button.', 'fifty-three seconds. that is how long a power cut lasts.', 'there is a cardboard box on my head. it is fine.', 'the server started first try.', 'one practice test, sixty percent. i passed.', 'this was a landing page once.'];
  const say = document.getElementById('say');
  let i = 0;
  document.getElementById('box').addEventListener('click', () => { say.textContent = LINES[i++ % LINES.length]; });

  const main = document.getElementById('content');
  const plate = document.getElementById('plate');
  const img = plate.querySelector('img');
  const cap = plate.querySelector('figcaption');
  const show = (e) => {
    const li = e.target.closest?.('[data-art]');
    if (!li) return;
    img.src = `img/pen/${li.dataset.art}.svg`;
    cap.textContent = li.dataset.caption;
    plate.className = 'on';
  };
  const busy = () => main.matches(':hover') || document.activeElement?.closest?.('[data-art]');
  main.addEventListener('mouseover', show);
  main.addEventListener('focusin', show);
  main.addEventListener('mouseleave', () => { plate.className = ''; });
  addEventListener('scroll', () => { if (!busy()) plate.className = ''; }, { passive: true });

  fetch('/api/stats', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()).then((d) => {
    const s = d.homelab?.ok && d.homelab.uptime_s;
    if (!s) return;
    const h = Math.floor(s / 3600);
    const t = h < 1 ? 'less than an hour' : h < 48 ? `${h} hour${h === 1 ? '' : 's'}` : `${Math.floor(h / 24)} days`;
    document.querySelector('[data-up]').textContent = `the server has been up for ${t}.`;
  }).catch(() => {});
})();
