/* pack.js: keeps short tiles in a .b-grid from stretching to a tall neighbour.
   css grid makes every tile in a row as tall as the tallest one, which left big
   empty blocks under short tiles. this measures each tile's own height and gives it
   that many thin grid rows, so a short tile keeps its size and the next tile moves
   up under it. order stays the same (no dense packing), so reading order is unchanged.
   with javascript off, or on one-column phones, the grid is left as it was. */
(function () {
  'use strict';
  if (!window.ResizeObserver || !window.getComputedStyle) return;
  var ROW = 4; // px per grid row while packed

  function pack(g) {
    var cs = getComputedStyle(g);
    var cols = cs.display === 'grid' ? cs.gridTemplateColumns.split(' ').filter(Boolean).length : 0;
    var kids = Array.prototype.slice.call(g.children);
    if (cols < 2) {
      g.classList.remove('is-packed');
      kids.forEach(function (k) { k.style.gridRowEnd = ''; });
      return;
    }
    g.classList.add('is-packed');
    var gap = parseFloat(getComputedStyle(g).columnGap) || 12;
    kids.forEach(function (k) {
      var h = k.getBoundingClientRect().height;
      k.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((h + gap) / ROW));
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.b-grid'), function (g) {
    var queued = false;
    function later() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; pack(g); });
    }
    var ro = new ResizeObserver(later);
    ro.observe(g);
    Array.prototype.forEach.call(g.children, function (k) { ro.observe(k); });
    pack(g);
  });
})();
