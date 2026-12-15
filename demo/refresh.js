/* Idea 3: the dataset refresh as something you can try to break. It runs the real rule
   from the india api page (a weekly ifsc refresh that loses more than five percent of the
   branches is refused) against a number you choose. A simulation, labelled as one. */
(() => {
  'use strict';
  const root = document.querySelector('[data-refresh]');
  if (!root) return;
  const IN_USE = 183214;
  const fmt = (n) => n.toLocaleString('en-US');
  const stages = [
    ['due?', 'once an hour it asks: is ifsc due? it\'s weekly.'],
    ['fetched', 'into a temporary directory. nothing served is touched.'],
    ['built', 'the same code that builds the seed builds a fresh file.'],
    ['checked', 'the new file against the one in use.'],
    ['swapped', 'a pointer moves. no restart.'],
  ];

  root.textContent = '';
  const ctl = document.createElement('div');
  ctl.className = 'rf-ctl';
  const lab = document.createElement('label');
  lab.htmlFor = 'rf-n';
  lab.textContent = 'branches in this week\'s source';
  const val = document.createElement('b');
  const range = document.createElement('input');
  range.type = 'range';
  range.id = 'rf-n';
  range.min = '0';
  range.max = '200000';
  range.step = '1';
  range.value = '183402';
  const run = document.createElement('button');
  run.type = 'button';
  run.className = 'solid';
  run.textContent = 'run the refresh';
  const brk = document.createElement('button');
  brk.type = 'button';
  brk.textContent = 'break the source';
  const fix = document.createElement('button');
  fix.type = 'button';
  fix.textContent = 'a normal week';
  const btns = document.createElement('div');
  btns.className = 'rf-btns';
  btns.append(run, brk, fix);
  ctl.append(lab, val, range, btns);

  const wrap = document.createElement('div');
  wrap.className = 'tr-map';
  const svg = SK.el('svg', { role: 'img', 'aria-label': 'the five steps of a refresh, two copies of the dataset, and the pointer that says which one is served' });
  wrap.appendChild(svg);
  const log = document.createElement('pre');
  log.className = 'rf-log';
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  const note = document.createElement('p');
  note.className = 'small-note';
  note.textContent = `a simulation of the real rule, with today's ${fmt(IN_USE)} branches as the copy in use. the server runs the same steps on its own, every hour.`;
  root.append(ctl, wrap, log, note);

  const show = () => { val.textContent = fmt(+range.value); };
  range.addEventListener('input', show);
  show();
  brk.addEventListener('click', () => { range.value = '61071'; show(); go(); });
  fix.addEventListener('click', () => { range.value = '183402'; show(); go(); });
  run.addEventListener('click', go);

  let boxes = [], served = 'old', pointer, files = {}, narrow;
  function draw() {
    svg.textContent = '';
    narrow = wrap.clientWidth < 560;
    const W = narrow ? 360 : 960, H = narrow ? 600 : 330;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    boxes = stages.map(([name], i) => {
      const [x, y, w, h] = narrow ? [20, 18 + i * 62, 150, 44] : [20 + i * 188, 24, 150, 56];
      const g = SK.box(svg, x, y, w, h, { seed: 'st' + i, fill: 'grey' });
      g.classList.add('rf-stage');
      SK.text(g, x + w / 2, y + h / 2 + 5, `${i + 1}. ${name}`, 'sk-t sk-b');
      if (i < stages.length - 1) {
        const a = narrow ? [[x + w / 2, y + h + 2], [x + w / 2, y + 60]] : [[x + w + 4, y + h / 2], [x + 184, y + h / 2]];
        SK.el('path', { d: SK.line(a, 'ar' + i, 1), class: 'sk-fine' }, svg);
      }
      return g;
    });
    // the two copies and the api pointing at one of them
    const fy = narrow ? 360 : 150;
    const fx = narrow ? [20, 190] : [430, 700];
    files.old = file(fx[0], fy, 'in use', `${fmt(IN_USE)} branches`, 'green', 'fo');
    files.new = file(fx[1], fy, 'this week\'s', 'not built yet', 'blue', 'fn');
    const ax = narrow ? 180 : 140, ay = narrow ? 540 : fy + 60;
    const api = SK.box(svg, ax - 70, ay - 24, 140, 48, { seed: 'api', fill: 'purple' });
    SK.text(api, ax, ay + 5, 'india api', 'sk-t sk-b');
    pointer = SK.el('path', { class: 'sk-ink rf-pointer' }, svg);
    point(served);
  }
  function file(x, y, title, sub, fill, seed) {
    const g = SK.el('g', { class: 'rf-file' }, svg);
    const w = 150, h = 120;
    SK.el('path', { d: SK.line([[x + 4, y + 5], [x + w - 16, y + 5], [x + w + 4, y + 25], [x + w + 4, y + h + 4], [x + 4, y + h + 4]], seed + 'f', 3, true), class: 'p-' + fill }, g);
    SK.el('path', { d: SK.line([[x, y], [x + w - 20, y], [x + w, y + 20], [x + w, y + h], [x, y + h]], seed, 1.4, true), class: 'sk-ink' }, g);
    SK.el('path', { d: SK.line([[x + w - 20, y], [x + w - 20, y + 20], [x + w, y + 20]], seed + 'c', 1), class: 'sk-fine' }, g);
    for (let i = 0; i < 3; i++) SK.el('path', { d: SK.line([[x + 16, y + 74 + i * 12], [x + w - 22 - i * 14, y + 74 + i * 12]], seed + 'l' + i, 1), class: 'sk-fine' }, g);
    SK.text(g, x + 14, y + 30, title, 'sk-t sk-b', 'start');
    const t = SK.text(g, x + 14, y + 52, sub, 'sk-t sk-sub', 'start');
    const cross = SK.el('path', { d: SK.line([[x - 6, y - 6], [x + w + 6, y + h + 6]], seed + 'x', 3) + ' ' + SK.line([[x + w + 6, y - 6], [x - 6, y + h + 6]], seed + 'y', 3), class: 'rf-cross' }, g);
    cross.style.display = 'none';
    return { g, x, y, w, h, t, cross };
  }
  function point(which) {
    const f = files[which];
    const [ax, ay] = narrow ? [180, 516] : [210, 210];
    const tx = f.x + f.w / 2, ty = narrow ? f.y + f.h + 6 : f.y + f.h / 2;
    const tip = narrow ? [tx, ty] : [f.x - 6, ty];
    pointer.setAttribute('d', SK.line([[ax, ay], tip], 'p' + which, 2) + ` M${tip[0] - 9} ${tip[1] + (narrow ? 12 : -7)} L${tip[0]} ${tip[1]} L${tip[0] - (narrow ? -9 : 9)} ${tip[1] + (narrow ? 12 : 7)}`);
  }
  draw();
  let lastW = wrap.clientWidth;
  addEventListener('resize', () => { if (Math.abs(wrap.clientWidth - lastW) > 40) { lastW = wrap.clientWidth; draw(); } });

  const say = (s) => { log.textContent += s + '\n'; log.scrollTop = log.scrollHeight; };
  let busy = false;
  async function go() {
    if (busy) return;
    busy = true;
    const n = +range.value;
    served = 'old';
    draw();
    log.textContent = '';
    files.new.t.textContent = 'not built yet';
    const step = async (i, msg) => { boxes[i].classList.add('on'); say(msg); await SK.wait(650); };
    await step(0, 'ifsc: due. weekly, and the last refresh was 7 days ago.');
    await step(1, 'ifsc: fetched into a temporary directory.');
    files.new.t.textContent = `${fmt(n)} branches`;
    await step(2, `ifsc: built a fresh file with ${fmt(n)} branches.`);
    const loss = (IN_USE - n) / IN_USE;
    const pct = (Math.abs(loss) * 100).toFixed(1);
    boxes[3].classList.add('on');
    if (loss > 0.05) {
      boxes[3].classList.add('bad');
      say(`ifsc: checked. ${pct}% of branches gone since last week. more than 5%: the source broke, the branches didn't close.`);
      await SK.wait(500);
      files.new.cross.style.display = '';
      say('ifsc: refused. the old copy keeps serving. nobody asking for an ifsc notices.');
    } else {
      say(`ifsc: checked. ${loss > 0 ? pct + '% fewer' : pct + '% more'} branches than the copy in use. within 5%, so it's fine.`);
      await SK.wait(500);
      await step(4, 'ifsc: swapped. the server opened the new file and moved a pointer. no restart.');
      served = 'new';
      point('new');
      say('ifsc: the old file closes a minute later.');
    }
    busy = false;
  }
})();
