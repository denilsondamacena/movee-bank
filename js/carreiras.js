/* MOVEE BANK - JS DE CARREIRAS (filtro, modal e candidatura) */
(function () {
  'use strict';
  var A = window.MoveeAuth;
  var APPS_KEY = 'movee_applications_v1';
  var currentCategory = 'Todos';
  var currentJob = '';
  var lastFocus = null;

  var modal = document.getElementById('jobModal');
  var form = document.getElementById('apply-form');
  var msg = document.getElementById('apply-msg');

  /* ---------- filtro ---------- */
  function filterJobs() {
    var q = document.getElementById('searchInput').value.toLowerCase().trim();
    var visible = 0;
    document.querySelectorAll('.job-card').forEach(function (job) {
      var title = job.querySelector('h3').textContent.toLowerCase();
      var ok = title.indexOf(q) !== -1 && (currentCategory === 'Todos' || job.getAttribute('data-category') === currentCategory);
      job.style.display = ok ? 'flex' : 'none';
      if (ok) visible++;
    });
    document.getElementById('noJobsMsg').style.display = visible === 0 ? 'block' : 'none';
  }
  document.getElementById('searchInput').addEventListener('input', filterJobs);
  document.querySelectorAll('.filter-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentCategory = btn.getAttribute('data-category');
      document.querySelectorAll('.filter-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      filterJobs();
    });
  });

  /* ---------- modal ---------- */
  function setMsg(text, type) { msg.textContent = text || ''; msg.className = 'form-msg' + (type ? ' ' + type : ''); }

  function openModal(card) {
    currentJob = card.querySelector('h3').textContent;
    document.getElementById('m-title').textContent = currentJob;
    var tags = document.getElementById('m-tags');
    tags.textContent = '';
    var parts = [card.querySelector('.job-tag').textContent];
    card.querySelectorAll('.job-meta > span:not(.job-tag)').forEach(function (s) { parts.push(s.textContent); });
    parts.forEach(function (t) { var sp = document.createElement('span'); sp.textContent = t; tags.appendChild(sp); });
    form.reset(); setMsg('');
    form.querySelectorAll('.invalid').forEach(function (i) { i.classList.remove('invalid'); });
    lastFocus = document.activeElement;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('modal-close').focus();
  }
  function closeModal() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('.btn-apply').forEach(function (b) {
    b.addEventListener('click', function () { openModal(b.closest('.job-card')); });
  });
  document.getElementById('modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('active')) closeModal(); });

  /* ---------- candidatura ---------- */
  function validUrl(u) {
    try { var x = new URL(u); return x.protocol === 'https:' && x.hostname.indexOf('.') > 0 && u.length <= 300; } catch (e) { return false; }
  }
  function mark(id, bad) { document.getElementById(id).classList.toggle('invalid', !!bad); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('ap-nome').value;
    var email = document.getElementById('ap-email').value;
    var link = document.getElementById('ap-link').value.trim();
    var note = document.getElementById('ap-msg').value.replace(/[<>]/g, '').trim().slice(0, 500);

    var nameErr = A.validateName('CPF', name);
    var emailOk = A.validateEmail(email);
    var linkOk = validUrl(link);
    mark('ap-nome', nameErr); mark('ap-email', !emailOk); mark('ap-link', !linkOk);
    if (nameErr) return setMsg(nameErr, 'error');
    if (!emailOk) return setMsg('Informe um e-mail válido.', 'error');
    if (!linkOk) return setMsg('Informe o link do seu currículo/LinkedIn (começando com https://).', 'error');

    var list;
    try { list = JSON.parse(localStorage.getItem(APPS_KEY)) || []; } catch (err) { list = []; }
    var mail = A.validateEmail(email) ? email.trim().toLowerCase() : '';
    if (list.some(function (a) { return a.email === mail && a.job === currentJob; })) {
      return setMsg('Você já se candidatou a esta vaga.', 'error');
    }
    list.push({ id: A.uid(6), job: currentJob, name: A.normalizeName(name), email: mail, link: link, note: note, ts: Date.now() });
    try { localStorage.setItem(APPS_KEY, JSON.stringify(list.slice(-200))); }
    catch (err) { return setMsg('Não foi possível registrar a candidatura neste navegador.', 'error'); }
    form.reset();
    setMsg('Candidatura enviada com sucesso! Entraremos em contato pelo e-mail informado.', 'success');
  });
})();
