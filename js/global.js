(function () {
  'use strict';

  var PREF_KEY = 'movee_a11y_v1';

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch (e) { return {}; }
  }
  function savePrefs(p) {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) { /* armazenamento indisponível */ }
  }

  var prefs = loadPrefs();
  var fontSize = (typeof prefs.font === 'number') ? Math.min(20, Math.max(14, prefs.font)) : 16;
  var contrast = prefs.contrast === true;

  function applyPrefs() {
    document.documentElement.style.fontSize = fontSize + 'px';
    document.body.classList.toggle('high-contrast', contrast);
    document.querySelectorAll('[data-a11y="contrast"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(contrast));
    });
  }

  document.querySelectorAll('[data-a11y]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.getAttribute('data-a11y');
      if (action === 'contrast') contrast = !contrast;
      if (action === 'font-up') fontSize = Math.min(20, fontSize + 1);
      if (action === 'font-down') fontSize = Math.max(14, fontSize - 1);
      applyPrefs();
      savePrefs({ font: fontSize, contrast: contrast });
    });
  });
  applyPrefs();

  /* ---------- Animação de entrada (scroll reveal) ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -80px 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('active'); });
  }

  /* ---------- VLibras (Libras - plugin gratuito do governo federal) ---------- */
  if (document.querySelector('[vw]')) {
    var s = document.createElement('script');
    s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
    s.async = true;
    s.onload = function () {
      try { new window.VLibras.Widget('https://vlibras.gov.br/app'); } catch (e) { /* plugin indisponível */ }
    };
    document.body.appendChild(s);
  }
})();
