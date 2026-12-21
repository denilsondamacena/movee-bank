/* MOVEE BANK - JS DAS PÁGINAS DE PRODUTO (destaque do sub-menu ao rolar) */
(function () {
  'use strict';
  var sections = document.querySelectorAll('.content-section');
  var links = document.querySelectorAll('.sub-nav__link');
  if (!sections.length || !links.length) return;
  var ticking = false;

  function update() {
    var current = '';
    sections.forEach(function (s) {
      if (window.pageYOffset >= s.offsetTop - 150) current = s.getAttribute('id');
    });
    links.forEach(function (l) {
      l.classList.toggle('active', current !== '' && l.getAttribute('href') === '#' + current);
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();
