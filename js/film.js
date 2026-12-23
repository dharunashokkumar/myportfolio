// the film on the home page. the poster is an ink drawing, so it shows today's ink; pressing it swaps in the video.
// without this script the plain video, with its own controls and poster, is what you get.
document.querySelectorAll('[data-film]').forEach(function (film) {
  var video = film.querySelector('video'), cover = film.querySelector('button');
  video.controls = false; video.tabIndex = -1; cover.hidden = false;
  cover.addEventListener('click', function () {
    cover.hidden = true; video.controls = true; video.removeAttribute('tabindex'); video.focus();
    var p = video.play(); if (p) p.catch(function () {});
  });
});
