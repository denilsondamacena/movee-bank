/* MOVEE BANK - JS DO CADASTRO (validação, máscara e criação de conta) */
(function () {
  'use strict';
  var A = window.MoveeAuth;
  var $ = function (id) { return document.getElementById(id); };

  var type = 'CPF';
  var track = $('stepTrack');
  var steps = [1, 2, 3, 4].map(function (n) { return $('step-' + n); });
  var INPUT = { doc: 'doc_input', nome: 'nome', email: 'email', senha: 'senha', senha2: 'senha2', termos: 'termos' };

  function setError(key, msg) {
    var el = $('err-' + key);
    if (el) el.textContent = msg || '';
    var inp = $(INPUT[key]);
    if (inp && inp.type !== 'checkbox') inp.classList.toggle('invalid', !!msg);
  }
  function clearErrors() { Object.keys(INPUT).forEach(function (k) { setError(k, ''); }); setError('geral', ''); }

  function go(n) {
    track.style.transform = 'translateX(-' + ((n - 1) * 25) + '%)';
    steps.forEach(function (s, i) { s.inert = (i + 1) !== n; });
    for (var i = 1; i <= 3; i++) {
      $('dot-' + i).classList.toggle('active', n >= i);
      $('dot-' + i).classList.toggle('completed', n > i);
    }
    setTimeout(function () {
      var f = steps[n - 1].querySelector('input, button');
      if (f) f.focus({preventScroll: true});
    }, 350);
  }

  /* ---------- Passo 1: documento ---------- */
  function setDocType(t) {
    type = t;
    $('doc_input').value = '';
    $('btn-cpf').classList.toggle('active', t === 'CPF');
    $('btn-cnpj').classList.toggle('active', t === 'CNPJ');
    $('btn-cpf').setAttribute('aria-pressed', String(t === 'CPF'));
    $('btn-cnpj').setAttribute('aria-pressed', String(t === 'CNPJ'));
    $('doc_input').setAttribute('maxlength', t === 'CPF' ? '14' : '18');
    $('doc_label').textContent = t;
    $('nome-label').textContent = t === 'CPF' ? 'Nome Completo' : 'Razão Social';
    setError('doc', '');
  }
  $('btn-cpf').addEventListener('click', function () { setDocType('CPF'); });
  $('btn-cnpj').addEventListener('click', function () { setDocType('CNPJ'); });

  $('doc_input').addEventListener('input', function (e) {
    var raw = A.cleanDoc(e.target.value);
    raw = type === 'CPF' ? raw.replace(/\D/g, '').slice(0, 11) : raw.slice(0, 14);
    e.target.value = A.mask(type, raw);
    setError('doc', '');
  });

  $('step-1').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = A.cleanDoc($('doc_input').value);
    var valid = type === 'CPF' ? A.validateCPF(id) : A.validateCNPJ(id);
    if (!valid) return setError('doc', 'Informe um ' + type + ' válido.');
    if (A.exists(id)) return setError('doc', 'Já existe uma conta com este documento. Acesse pela tela de login.');
    go(2);
  });

  /* ---------- Passo 2: dados ---------- */
  $('step-2').addEventListener('submit', function (e) {
    e.preventDefault();
    var nameErr = A.validateName(type, $('nome').value);
    setError('nome', nameErr);
    var emailOk = A.validateEmail($('email').value);
    setError('email', emailOk ? '' : 'Informe um e-mail válido.');
    if (nameErr || !emailOk) return;
    if (A.emailTaken($('email').value)) return setError('email', 'Este e-mail já está em uso.');
    go(3);
  });

  /* ---------- Passo 3: senha ---------- */
  function updateRules() {
    var c = A.passwordChecks($('senha').value);
    document.querySelectorAll('#pw-rules li').forEach(function (li) {
      li.classList.toggle('ok', !!c[li.getAttribute('data-rule')]);
    });
  }
  $('senha').addEventListener('input', function () { updateRules(); setError('senha', ''); });
  $('senha2').addEventListener('input', function () { setError('senha2', ''); });
  $('termos').addEventListener('change', function () { setError('termos', ''); });

  $('step-3').addEventListener('submit', function (e) {
    e.preventDefault();
    var doc = A.cleanDoc($('doc_input').value);
    var pw = $('senha').value;
    var pwErr = A.validatePassword(pw, { doc: doc });
    setError('senha', pwErr);
    var same = pw === $('senha2').value;
    setError('senha2', same ? '' : 'As senhas não coincidem.');
    var terms = $('termos').checked;
    setError('termos', terms ? '' : 'É necessário aceitar os termos para continuar.');
    setError('geral', '');
    if (pwErr || !same || !terms) return;

    var btn = $('btn-create');
    btn.disabled = true; btn.textContent = 'Criando conta...';
    A.register({ type: type, doc: doc, name: $('nome').value, email: $('email').value, password: pw }).then(function (res) {
      btn.disabled = false; btn.textContent = 'Criar Conta';
      if (!res.ok) {
        if (res.field === 'doc') { go(1); setError('doc', res.error); }
        else if (res.field === 'nome' || res.field === 'email') { go(2); setError(res.field, res.error); }
        else if (res.field === 'senha') setError('senha', res.error);
        else setError('geral', res.error);
        return;
      }
      $('senha').value = ''; $('senha2').value = '';
      $('success-account').textContent = 'Agência 0001 • Conta ' + res.account;
      go(4);
    });
  });

  document.querySelectorAll('[data-prev]').forEach(function (b) {
    b.addEventListener('click', function () { clearErrors(); go(Number(b.getAttribute('data-prev'))); });
  });

  $('btn-go-login').addEventListener('click', function () { window.location.href = 'login.html'; });
  $('step-4').addEventListener('submit', function (e) { e.preventDefault(); });

  window.addEventListener('load', function () {
    var p = new URLSearchParams(window.location.search);
    setDocType(p.get('tipo') === 'pj' ? 'CNPJ' : 'CPF');
    go(1);
  });
})();
