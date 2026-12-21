/* MOVEE BANK - JS DO LOGIN (autenticação e recuperação de senha) */
(function () {
  'use strict';
  var A = window.MoveeAuth;
  var $ = function (id) { return document.getElementById(id); };

  if (A.getSession()) { window.location.replace('dashboard.html'); return; }

  var loginForm = $('login-form'), recForm = $('recover-form');
  function setMsg(id, text, type) { var el = $(id); el.textContent = text || ''; el.className = 'form-msg' + (type ? ' ' + type : ''); }
  function show(which) {
    loginForm.hidden = which !== 'login';
    recForm.hidden = which !== 'recover';
    $('login-links').hidden = which !== 'login';
    $('panel-title').textContent = which === 'login' ? '' : 'Recuperar senha';
    $('panel-title').hidden = which === 'login';
    (which === 'login' ? $('login-doc') : $('rec-doc')).focus();
  }

  var qs = new URLSearchParams(window.location.search);
  if (qs.get('expirou') === '1') setMsg('login-msg', 'Sua sessão expirou. Faça login novamente.', 'info');
  if (qs.get('saiu') === '1') setMsg('login-msg', 'Você saiu da sua conta com segurança.', 'success');

  ['login-doc', 'rec-doc'].forEach(function (id) {
    $(id).addEventListener('input', function (e) { e.target.value = A.maskAuto(e.target.value); });
  });

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var doc = $('login-doc').value, pw = $('login-pw').value;
    setMsg('login-msg', '');
    $('login-doc').classList.remove('invalid'); $('login-pw').classList.remove('invalid');
    if (!A.docType(doc)) { $('login-doc').classList.add('invalid'); return setMsg('login-msg', 'Informe um CPF ou CNPJ válido.', 'error'); }
    if (!pw) { $('login-pw').classList.add('invalid'); return setMsg('login-msg', 'Informe sua senha.', 'error'); }
    var btn = $('btn-login'); btn.disabled = true; btn.textContent = 'Verificando...';
    A.login(doc, pw).then(function (res) {
      btn.disabled = false; btn.textContent = 'Acessar minha conta';
      if (res.ok) { $('login-pw').value = ''; window.location.replace('dashboard.html'); return; }
      $('login-pw').value = '';
      setMsg('login-msg', res.error, 'error');
    });
  });

  $('go-recover').addEventListener('click', function () { setMsg('login-msg', ''); show('recover'); });
  $('go-login').addEventListener('click', function () { setMsg('rec-msg', ''); show('login'); });

  recForm.addEventListener('submit', function (e) {
    e.preventDefault();
    setMsg('rec-msg', '');
    var pw = $('rec-pw').value;
    if ($('rec-pw2').value !== pw) return setMsg('rec-msg', 'As senhas não coincidem.', 'error');
    var btn = $('btn-recover'); btn.disabled = true;
    A.resetPassword($('rec-doc').value, $('rec-email').value, pw).then(function (res) {
      btn.disabled = false;
      if (res.error) return setMsg('rec-msg', res.error, 'error');
      recForm.reset();
      show('login');
      setMsg('login-msg', 'Senha redefinida com sucesso. Faça login com a nova senha.', 'success');
    });
  });
})();
