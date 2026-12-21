/* MOVEE BANK - JS DA HOME (index.html) */
(function () {
  'use strict';

  /* Efeito "lanterna" do mouse no showcase do app */
  var showcase = document.getElementById('app-showcase');
  var glow = document.getElementById('showcase-glow');
  if (showcase && glow) {
    showcase.addEventListener('mousemove', function (e) {
      var rect = showcase.getBoundingClientRect();
      glow.style.left = (e.clientX - rect.left) + 'px';
      glow.style.top = (e.clientY - rect.top) + 'px';
    });
  }

  /* Accordion do FAQ (acessível por teclado) */
  var items = document.querySelectorAll('.faq__item');
  items.forEach(function (item) {
    var q = item.querySelector('.faq__question');
    function toggle() {
      items.forEach(function (o) {
        if (o !== item) { o.classList.remove('active'); o.querySelector('.faq__question').setAttribute('aria-expanded', 'false'); }
      });
      var open = item.classList.toggle('active');
      q.setAttribute('aria-expanded', String(open));
    }
    q.addEventListener('click', toggle);
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* Fecha o menu mobile ao clicar em um link */
  var chk = document.getElementById('menu-toggle');
  document.querySelectorAll('.header__nav a').forEach(function (a) {
    a.addEventListener('click', function () { if (chk) chk.checked = false; });
  });
})();
