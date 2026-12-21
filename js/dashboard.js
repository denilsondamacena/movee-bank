/* ============================================================
   MOVEE BANK - JS DO DASHBOARD
   Dados da conta, Pix, boletos, cobranças, investimentos,
   cartões, extrato, notificações e segurança.
   (Protótipo: dados no localStorage. Valores em centavos.)
   ============================================================ */
(function () {
  'use strict';
  var A = window.MoveeAuth;
  var session = A.requireAuth('login.html');
  if (!session) return;

  var $ = function (id) { return document.getElementById(id); };
  var DAILY_RATE = 0.0004;            // rendimento estimado ao dia (simulação)
  var MAX_TX = 5000000;               // R$ 50.000,00 por operação
  var MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  var EXPENSE = { pix_out: 1, boleto: 1, credit_purchase: 1 };

  var nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function fmt(c) { return nf.format(c / 100); }
  function money(c) { return 'R$ ' + fmt(c); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function parseMoney(s) {
    s = String(s || '').trim().replace(/^R\$\s?/i, '');
    if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(s)) return NaN;
    return Math.round(parseFloat(s.replace(/\./g, '').replace(',', '.')) * 100);
  }
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  }
  var ICON = {
    in: svg('<polyline points="20 6 9 17 4 12"></polyline>'),
    out: svg('<line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline>'),
    cart: svg('<circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>'),
    doc: svg('<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><line x1="8" y1="12" x2="16" y2="12"></line>'),
    card: svg('<rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line>'),
    chart: svg('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>')
  };
  var KIND = {
    pix_in: 'in', pix_out: 'out', boleto: 'doc', credit_purchase: 'cart', invoice_payment: 'card',
    invest: 'chart', redeem: 'in', deposit: 'in', yield: 'chart'
  };
  var TYPE_LABEL = {
    pix_in: 'Pix recebido', pix_out: 'Pix enviado', boleto: 'Pagamento de boleto', credit_purchase: 'Compra no crédito',
    invoice_payment: 'Pagamento de fatura', invest: 'Aplicação', redeem: 'Resgate', deposit: 'Depósito', yield: 'Rendimento'
  };

  var user = null;
  var valuesHidden = true;

  function load() {
    user = A.getUser(session.id);
    if (!user) { A.endSession(); window.location.replace('login.html?expirou=1'); return false; }
    return true;
  }

  /* ---------- rendimento dos investimentos ---------- */
  function applyYield() {
    A.mutate(function (all) {
      var u = all[session.id];
      if (!u) return { error: 'x' };
      var days = Math.floor((Date.now() - u.lastYield) / 86400000);
      if (days < 1) return { ok: true };
      if (u.invested > 0) {
        var gained = Math.round(u.invested * (Math.pow(1 + DAILY_RATE, days) - 1));
        if (gained > 0) {
          u.invested += gained;
          A.addTx(u, { kind: 'yield', desc: 'Rendimento CDB Liquidez Diária', sub: 'Investimentos', amount: gained });
        }
      }
      u.lastYield += days * 86400000;
      return { ok: true };
    });
  }

  /* ---------- helpers de data ---------- */
  function fmtWhen(ts) {
    var d = new Date(ts), n = new Date();
    var hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    var today = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    if (ts >= today) return 'Hoje, ' + hm;
    if (ts >= today - 86400000) return 'Ontem, ' + hm;
    return ('0' + d.getDate()).slice(-2) + '/' + MONTHS[d.getMonth()];
  }

  /* ---------- renderização ---------- */
  function txRow(t) {
    var pos = t.amount > 0;
    return '<div class="transaction-item" data-tx="' + esc(t.id) + '" role="button" tabindex="0">' +
      '<div class="transaction-info"><div class="t-icon' + (pos ? ' positive' : '') + '">' + ICON[KIND[t.kind] || 'out'] + '</div>' +
      '<div class="t-details"><h4>' + esc(t.desc) + '</h4><span>' + esc(t.sub) + ' • ' + fmtWhen(t.ts) + '</span></div></div>' +
      '<div class="t-amount ' + (pos ? 'positive' : 'negative') + ' money-value">' + (pos ? '+ ' : '- ') + 'R$ ' + fmt(Math.abs(t.amount)) + '</div></div>';
  }
  function emptyNote(text) { return '<p class="empty-note">' + text + '</p>'; }

  function initials(name) {
    var p = name.split(' ').filter(Boolean);
    return ((p[0] || '')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  }

  function nextDue() {
    var n = new Date();
    var d = new Date(n.getFullYear(), n.getMonth() + (n.getDate() > 10 ? 1 : 0), 10);
    return '10/' + ('0' + (d.getMonth() + 1)).slice(-2);
  }

  function renderHeader() {
    $('greeting-name').textContent = 'Olá, ' + user.name.split(' ')[0];
    $('user-avatar').textContent = initials(user.name);
    $('user-name').textContent = user.name;
    $('user-account').textContent = 'Ag: ' + user.account.agency + ' - Cc: ' + user.account.number;
  }

  function renderWidgets() {
    $('val-balance').textContent = fmt(user.balance);
    $('val-invoice').textContent = fmt(user.card.invoice);
    $('val-invested').textContent = fmt(user.invested);
    $('invoice-due').textContent = 'Vence em ' + nextDue();
  }

  function renderLists() {
    var tx = user.transactions;
    $('recent-list').innerHTML = tx.length ? tx.slice(0, 5).map(txRow).join('') : emptyNote('Nenhuma transação ainda.');
    var f = $('statement-filter').value;
    var list = tx.filter(function (t) { return f === 'all' || (f === 'in' ? t.amount > 0 : t.amount < 0); });
    $('statement-list').innerHTML = list.length ? list.map(txRow).join('') : emptyNote('Nenhuma transação encontrada.');
  }

  function shortMoney(reais) {
    return reais >= 1000 ? (Math.round(reais / 100) / 10).toString().replace('.', ',') + 'k' : String(Math.round(reais));
  }

  function renderChart() {
    var now = new Date(), months = [], i;
    for (i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ y: d.getFullYear(), m: d.getMonth(), total: 0 });
    }
    user.transactions.forEach(function (t) {
      if (!EXPENSE[t.kind]) return;
      var d = new Date(t.ts);
      months.forEach(function (s) { if (s.y === d.getFullYear() && s.m === d.getMonth()) s.total += Math.abs(t.amount); });
    });
    var max = Math.max.apply(null, months.map(function (s) { return s.total; })) / 100;
    var top = Math.max(3000, Math.ceil(max / 3000) * 3000);
    var ticks = [top, top * 2 / 3, top / 3, 0];
    $('y-axis').innerHTML = ticks.map(function (v) { return '<span>R$ ' + shortMoney(v) + '</span>'; }).join('');
    $('chart').innerHTML = months.map(function (s, idx) {
      var pct = Math.min(100, (s.total / 100) / top * 100);
      return '<div class="chart-col"><span class="chart-value money-value">' + shortMoney(s.total / 100) + '</span>' +
        '<div class="chart-bar' + (idx === 5 ? ' highlight' : '') + '" style="height:' + pct.toFixed(1) + '%;"><span class="chart-label">' + MONTHS[s.m] + '</span></div></div>';
    }).join('');
    $('chart-empty').textContent = max === 0 ? 'Sem despesas nos últimos 6 meses.' : '';
  }

  function renderCard() {
    var c = user.card;
    $('card-number').textContent = '**** **** **** ' + c.last4;
    $('card-name').textContent = user.name.slice(0, 22);
    $('card-expiry').textContent = c.expiry;
    $('physical-card').classList.toggle('blocked', c.blocked);
    var st = $('card-status');
    st.textContent = c.blocked ? 'Cartão bloqueado' : 'Cartão ativo';
    st.classList.toggle('blocked', c.blocked);
    $('card-block-label').textContent = c.blocked ? 'Desbloquear Cartão' : 'Bloquear Cartão Temporariamente';
    $('card-limit-info').textContent = 'Limite: ' + money(c.limit) + ' • Disponível: ' + money(Math.max(0, c.limit - c.invoice));
    $('virtual-list').innerHTML = c.virtuals.length ? c.virtuals.map(function (v) {
      return '<div class="transaction-item"><div class="transaction-info"><div class="t-icon">' + ICON.card + '</div>' +
        '<div class="t-details"><h4>Cartão virtual •••• ' + esc(v.last4) + '</h4><span>Validade ' + esc(v.expiry) + '</span></div></div></div>';
    }).join('') : '';
  }

  function renderNotifs() {
    var n = user.notifications;
    $('notif-list').innerHTML = n.length ? n.map(function (x) {
      return '<div class="notif-item"><strong>' + esc(x.title) + '</strong><p>' + esc(x.text) + '</p></div>';
    }).join('') : '<div class="notif-item"><p>Nenhuma notificação.</p></div>';
    $('notif-badge').hidden = !n.some(function (x) { return !x.read; });
  }

  function applyVisibility() {
    document.querySelectorAll('.money-value').forEach(function (el) { el.classList.toggle('hidden', valuesHidden); });
    $('eye-icon').innerHTML = valuesHidden
      ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>'
      : '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>';
    $('btn-visibility').setAttribute('aria-label', valuesHidden ? 'Mostrar valores' : 'Ocultar valores');
  }

  function renderAll() {
    renderHeader(); renderWidgets(); renderLists(); renderChart(); renderCard(); renderNotifs(); applyVisibility();
  }
  function refresh() { if (load()) renderAll(); }

  /* ---------- navegação entre views ---------- */
  function switchView(view) {
    document.querySelectorAll('.view-section').forEach(function (s) { s.classList.remove('active'); });
    document.querySelectorAll('.nav-item').forEach(function (i) { i.classList.toggle('active', i.getAttribute('data-view') === view); });
    $('view-' + view).classList.add('active');
  }

  /* ---------- painéis (notificações / perfil) ---------- */
  function closePanels() { document.querySelectorAll('.dropdown-panel').forEach(function (p) { p.classList.remove('active'); }); }
  function togglePanel(id, ev) {
    ev.stopPropagation();
    var panel = $(id), was = panel.classList.contains('active');
    closePanels();
    if (!was) {
      panel.classList.add('active');
      if (id === 'notif-panel') {
        A.mutate(function (all) { all[session.id].notifications.forEach(function (n) { n.read = true; }); return { ok: true }; });
        $('notif-badge').hidden = true;
      }
    }
  }

  /* ---------- modal genérico ---------- */
  var modalCfg = null, modalDone = false, lastFocus = null;

  function setMsg(text, type) { var m = $('modal-msg'); m.textContent = text || ''; m.className = 'modal-msg' + (type ? ' ' + type : ''); }

  function openModal(cfg) {
    modalCfg = cfg; modalDone = false;
    $('m-title').textContent = cfg.title;
    $('m-desc').textContent = cfg.desc || '';
    $('m-desc').hidden = !cfg.desc;
    var wrap = $('modal-fields'); wrap.textContent = '';
    (cfg.fields || []).forEach(function (f) {
      var input;
      var label = document.createElement('label');
      label.className = 'modal-label'; label.htmlFor = 'mf-' + f.id; label.textContent = f.label;
      if (f.type === 'select') {
        input = document.createElement('select');
        f.options.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; input.appendChild(op); });
      } else {
        input = document.createElement('input');
        input.type = f.type || 'text';
        if (f.placeholder) input.placeholder = f.placeholder;
        if (f.inputmode) input.inputMode = f.inputmode;
        input.maxLength = f.maxlength || 80;
        if (f.value) input.value = f.value;
      }
      input.className = 'modal-input'; input.id = 'mf-' + f.id; input.name = f.id; input.autocomplete = 'off';
      if (f.onInput) input.addEventListener('input', function () { f.onInput(collect(), setMsg); });
      wrap.appendChild(label); wrap.appendChild(input);
    });
    $('modal-rows').innerHTML = (cfg.rows || []).map(function (r) {
      return '<div class="detail-row"><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></div>';
    }).join('');
    setMsg(cfg.info || '', cfg.info ? 'info' : '');
    $('modal-code').hidden = true; $('modal-copy').hidden = true;
    var btn = $('modal-submit'); btn.hidden = false; btn.disabled = false; btn.textContent = cfg.confirm || 'Confirmar Operação';
    lastFocus = document.activeElement;
    var ov = $('actionModal'); ov.classList.add('active'); ov.setAttribute('aria-hidden', 'false');
    var first = wrap.querySelector('input, select');
    (first || btn).focus();
  }
  function closeModal() {
    var ov = $('actionModal'); ov.classList.remove('active'); ov.setAttribute('aria-hidden', 'true');
    modalCfg = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function collect() {
    var v = {};
    ((modalCfg && modalCfg.fields) || []).forEach(function (f) { v[f.id] = $('mf-' + f.id).value; });
    return v;
  }

  $('modal-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!modalCfg) return;
    if (modalDone || !modalCfg.onSubmit) return closeModal();
    var btn = $('modal-submit'); btn.disabled = true; setMsg('');
    Promise.resolve().then(function () { return modalCfg.onSubmit(collect()); }).catch(function () {
      return { error: 'Não foi possível concluir a operação. Tente novamente.' };
    }).then(function (res) {
      btn.disabled = false;
      if (!res || res.error) return setMsg((res && res.error) || 'Erro inesperado.', 'error');
      modalDone = true;
      $('modal-fields').textContent = '';
      setMsg(res.message || 'Operação concluída com sucesso!', 'success');
      if (res.code) { $('modal-code').textContent = res.code; $('modal-code').hidden = false; $('modal-copy').hidden = false; }
      btn.textContent = 'Concluir';
      refresh();
    });
  });
  $('modal-copy').addEventListener('click', function () {
    var code = $('modal-code').textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () { setMsg('Código copiado!', 'success'); }, function () { setMsg('Selecione e copie o código manualmente.', 'info'); });
    } else setMsg('Selecione e copie o código manualmente.', 'info');
  });
  $('modal-close').addEventListener('click', closeModal);
  $('actionModal').addEventListener('click', function (e) { if (e.target === $('actionModal')) closeModal(); });

  /* ---------- fluxos de operação ---------- */
  function cleanNote(s) { return String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); }

  function pixFlow() {
    openModal({
      title: 'Transferência Pix',
      desc: 'Qual é a chave Pix do recebedor? Informe o CPF/CNPJ de um cliente Movee ou um código de cobrança.',
      fields: [
        { id: 'key', label: 'Chave Pix', placeholder: 'CPF, CNPJ ou código MOVEE-XXXXXXXX', maxlength: 24 },
        { id: 'amount', label: 'Valor (R$) - não necessário para códigos de cobrança', placeholder: '0,00', inputmode: 'decimal', maxlength: 14 },
        { id: 'note', label: 'Mensagem (opcional)', maxlength: 60 }
      ],
      onSubmit: function (v) {
        var key = v.key.trim().toUpperCase(), targetId, cents, code = null;
        if (/^MOVEE-[A-Z0-9]{8}$/.test(key)) {
          var found = A.findCharge(key);
          if (!found || found.charge.status !== 'pending') return { error: 'Código de cobrança inválido ou já pago.' };
          targetId = found.ownerId; cents = found.charge.amount; code = key;
        } else {
          targetId = A.cleanDoc(key);
          if (!A.docType(targetId)) return { error: 'Chave Pix inválida. Informe um CPF/CNPJ válido ou um código de cobrança.' };
          cents = parseMoney(v.amount);
          if (!isFinite(cents) || cents <= 0) return { error: 'Informe um valor válido (ex.: 150,00).' };
        }
        if (cents > MAX_TX) return { error: 'O limite por operação é de ' + money(MAX_TX) + '.' };
        if (targetId === session.id) return { error: 'Você não pode transferir para a sua própria conta.' };
        var note = cleanNote(v.note), toName = '';
        var res = A.mutate(function (all) {
          var me = all[session.id], to = all[targetId];
          if (!to) return { error: 'Chave Pix não encontrada. O destinatário precisa ser cliente Movee.' };
          if (me.balance < cents) return { error: 'Saldo insuficiente.' };
          me.balance -= cents; to.balance += cents; toName = to.name;
          A.addTx(me, { kind: 'pix_out', desc: 'Pix para ' + to.name, sub: note ? 'Pix • ' + note : 'Pix', amount: -cents });
          A.addTx(to, { kind: 'pix_in', desc: 'Pix de ' + me.name, sub: note ? 'Pix • ' + note : 'Pix', amount: cents });
          A.notify(to, 'Nova transferência recebida', 'Você recebeu um Pix de ' + money(cents) + ' de ' + me.name + '.');
          if (code) { var ch = to.charges.find(function (c) { return c.code === code; }); if (ch) ch.status = 'paid'; }
          return { ok: true };
        });
        if (res.error) return res;
        return { message: 'Pix de ' + money(cents) + ' enviado para ' + toName + '.' };
      }
    });
  }

  function boletoFlow() {
    openModal({
      title: 'Pagar Boleto',
      desc: 'Digite a linha digitável do boleto:',
      fields: [
        { id: 'line', label: 'Linha digitável', placeholder: '47 ou 48 dígitos', inputmode: 'numeric', maxlength: 60 },
        { id: 'amount', label: 'Valor (R$) - obrigatório se não constar no código', placeholder: '0,00', inputmode: 'decimal', maxlength: 14 }
      ],
      onSubmit: function (v) {
        var digits = v.line.replace(/[\s.\-]/g, '');
        if (!/^\d{47,48}$/.test(digits)) return { error: 'Linha digitável inválida. Informe 47 ou 48 dígitos.' };
        var cents = null;
        if (digits.length === 47) { var val = parseInt(digits.slice(37), 10); if (val > 0) cents = val; }
        if (cents === null) {
          cents = parseMoney(v.amount);
          if (!isFinite(cents) || cents <= 0) return { error: 'Informe o valor do boleto.' };
        }
        if (cents > MAX_TX) return { error: 'O limite por operação é de ' + money(MAX_TX) + '.' };
        var res = A.mutate(function (all) {
          var me = all[session.id];
          if (me.paidBoletos.indexOf(digits) !== -1) return { error: 'Este boleto já foi pago.' };
          if (me.balance < cents) return { error: 'Saldo insuficiente.' };
          me.balance -= cents; me.paidBoletos.push(digits);
          A.addTx(me, { kind: 'boleto', desc: 'Pagamento de boleto', sub: 'Boleto', amount: -cents });
          return { ok: true };
        });
        if (res.error) return res;
        return { message: 'Boleto de ' + money(cents) + ' pago com sucesso.' };
      }
    });
  }

  function chargeFlow() {
    openModal({
      title: 'Cobrar Alguém',
      desc: 'Qual valor você deseja cobrar via Pix ou Link?',
      fields: [{ id: 'amount', label: 'Valor (R$)', placeholder: '0,00', inputmode: 'decimal', maxlength: 14 }],
      confirm: 'Gerar cobrança',
      onSubmit: function (v) {
        var cents = parseMoney(v.amount);
        if (!isFinite(cents) || cents <= 0) return { error: 'Informe um valor válido (ex.: 150,00).' };
        if (cents > MAX_TX) return { error: 'O limite por operação é de ' + money(MAX_TX) + '.' };
        var code = 'MOVEE-' + A.randomCode(8);
        var res = A.mutate(function (all) {
          var me = all[session.id];
          me.charges.unshift({ code: code, amount: cents, status: 'pending', createdAt: Date.now() });
          if (me.charges.length > 30) me.charges.length = 30;
          return { ok: true };
        });
        if (res.error) return res;
        return { message: 'Cobrança de ' + money(cents) + ' criada. Compartilhe o código: quem pagar via Pix informa este código como chave.', code: code };
      }
    });
  }

  function depositFlow() {
    openModal({
      title: 'Depósito de demonstração',
      desc: 'Adiciona saldo fictício à conta para testar as operações do protótipo.',
      fields: [{ id: 'amount', label: 'Valor (R$)', placeholder: '0,00', inputmode: 'decimal', maxlength: 14 }],
      onSubmit: function (v) {
        var cents = parseMoney(v.amount);
        if (!isFinite(cents) || cents <= 0) return { error: 'Informe um valor válido.' };
        if (cents > 10000000) return { error: 'O limite do depósito de demonstração é R$ 100.000,00.' };
        var res = A.mutate(function (all) {
          var me = all[session.id];
          me.balance += cents;
          A.addTx(me, { kind: 'deposit', desc: 'Depósito (demonstração)', sub: 'Depósito', amount: cents });
          return { ok: true };
        });
        if (res.error) return res;
        return { message: money(cents) + ' adicionados ao seu saldo.' };
      }
    });
  }

  function investFlow() {
    function project(v, set) {
      var c = parseMoney(v.amount);
      if (v.op === 'invest' && isFinite(c) && c > 0) {
        set('Em 30 dias, ' + money(c) + ' renderia aproximadamente ' + money(Math.round(c * Math.pow(1 + DAILY_RATE, 30))) + ' (simulação a 0,04% ao dia).', 'info');
      } else set('', '');
    }
    openModal({
      title: 'Simular Investimento',
      desc: 'Quanto você deseja investir hoje para render acima da poupança?',
      fields: [
        { id: 'op', label: 'Operação', type: 'select', options: [['invest', 'Aplicar (CDB Liquidez Diária)'], ['redeem', 'Resgatar para a conta']], onInput: project },
        { id: 'amount', label: 'Valor (R$)', placeholder: '0,00', inputmode: 'decimal', maxlength: 14, onInput: project }
      ],
      info: 'Investido atual: ' + money(user.invested) + '. Rendimento estimado de 0,04% ao dia (simulação).',
      onSubmit: function (v) {
        var cents = parseMoney(v.amount);
        if (!isFinite(cents) || cents <= 0) return { error: 'Informe um valor válido.' };
        var invest = v.op !== 'redeem';
        var res = A.mutate(function (all) {
          var me = all[session.id];
          if (invest) {
            if (me.balance < cents) return { error: 'Saldo insuficiente.' };
            if (me.invested === 0) me.lastYield = Date.now();
            me.balance -= cents; me.invested += cents;
            A.addTx(me, { kind: 'invest', desc: 'Aplicação CDB Liquidez Diária', sub: 'Investimentos', amount: -cents });
          } else {
            if (me.invested < cents) return { error: 'Valor maior que o saldo investido.' };
            me.invested -= cents; me.balance += cents;
            A.addTx(me, { kind: 'redeem', desc: 'Resgate CDB Liquidez Diária', sub: 'Investimentos', amount: cents });
          }
          return { ok: true };
        });
        if (res.error) return res;
        return { message: (invest ? 'Aplicação' : 'Resgate') + ' de ' + money(cents) + ' realizado com sucesso.' };
      }
    });
  }

  function invoiceFlow() {
    var inv = user.card.invoice;
    if (inv <= 0) {
      return openModal({ title: 'Fatura do cartão', desc: 'Você não possui fatura em aberto.', confirm: 'Fechar' });
    }
    openModal({
      title: 'Pagar Fatura',
      desc: 'Valor da fatura atual: ' + money(inv) + '. O pagamento será debitado do seu saldo.',
      confirm: 'Pagar ' + money(inv),
      onSubmit: function () {
        var res = A.mutate(function (all) {
          var me = all[session.id];
          if (me.card.invoice <= 0) return { error: 'Não há fatura em aberto.' };
          if (me.balance < me.card.invoice) return { error: 'Saldo insuficiente para pagar a fatura.' };
          var v = me.card.invoice;
          me.balance -= v; me.card.invoice = 0;
          A.addTx(me, { kind: 'invoice_payment', desc: 'Pagamento de fatura', sub: 'Cartão de Crédito', amount: -v });
          return { ok: true, v: v };
        });
        if (res.error) return res;
        return { message: 'Fatura de ' + money(res.v) + ' paga com sucesso.' };
      }
    });
  }

  function toggleBlock() {
    A.mutate(function (all) {
      var c = all[session.id].card; c.blocked = !c.blocked;
      A.notify(all[session.id], c.blocked ? 'Cartão bloqueado' : 'Cartão desbloqueado', c.blocked ? 'Seu cartão foi bloqueado temporariamente.' : 'Seu cartão foi desbloqueado.');
      return { ok: true };
    });
    refresh();
  }

  function limitFlow() {
    openModal({
      title: 'Ajustar Limite',
      desc: 'Qual valor deseja definir para o seu limite mensal? (de R$ 100,00 a R$ 20.000,00)',
      fields: [{ id: 'amount', label: 'Novo limite (R$)', placeholder: '1.000,00', inputmode: 'decimal', maxlength: 14 }],
      onSubmit: function (v) {
        var cents = parseMoney(v.amount);
        if (!isFinite(cents) || cents < 10000 || cents > 2000000) return { error: 'O limite deve estar entre R$ 100,00 e R$ 20.000,00.' };
        var res = A.mutate(function (all) {
          var c = all[session.id].card;
          if (cents < c.invoice) return { error: 'O limite não pode ser menor que a fatura atual (' + money(c.invoice) + ').' };
          c.limit = cents; return { ok: true };
        });
        if (res.error) return res;
        return { message: 'Limite atualizado para ' + money(cents) + '.' };
      }
    });
  }

  function virtualFlow() {
    openModal({
      title: 'Gerar Cartão Virtual',
      desc: 'Será criado um cartão virtual para compras online seguras.',
      confirm: 'Gerar cartão',
      onSubmit: function () {
        if (user.card.blocked) return { error: 'Desbloqueie o cartão para gerar um cartão virtual.' };
        var number = A.generateCardNumber(), cvv = A.randomDigits(3);
        var d = new Date(), expiry = ('0' + (d.getMonth() + 1)).slice(-2) + '/' + String((d.getFullYear() + 3) % 100).padStart(2, '0');
        var res = A.mutate(function (all) {
          var v = all[session.id].card.virtuals;
          v.unshift({ last4: number.slice(-4), expiry: expiry, createdAt: Date.now() });
          if (v.length > 10) v.length = 10;
          return { ok: true };
        });
        if (res.error) return res;
        return { message: 'Validade ' + expiry + ' • CVV ' + cvv + '. Guarde estes dados: o número completo e o CVV não ficam armazenados.', code: number.replace(/(\d{4})(?=\d)/g, '$1 ') };
      }
    });
  }

  function purchaseFlow() {
    openModal({
      title: 'Simular compra no crédito',
      desc: 'Registra uma compra de demonstração no cartão de crédito (soma na fatura).',
      fields: [
        { id: 'desc', label: 'Estabelecimento', placeholder: 'Ex.: Loja Online', maxlength: 40 },
        { id: 'amount', label: 'Valor (R$)', placeholder: '0,00', inputmode: 'decimal', maxlength: 14 }
      ],
      onSubmit: function (v) {
        var desc = cleanNote(v.desc);
        if (desc.length < 2) return { error: 'Informe o nome do estabelecimento.' };
        var cents = parseMoney(v.amount);
        if (!isFinite(cents) || cents <= 0) return { error: 'Informe um valor válido.' };
        var res = A.mutate(function (all) {
          var me = all[session.id], c = me.card;
          if (c.blocked) return { error: 'Cartão bloqueado. Desbloqueie para realizar compras.' };
          if (c.limit - c.invoice < cents) return { error: 'Limite disponível insuficiente.' };
          c.invoice += cents;
          A.addTx(me, { kind: 'credit_purchase', desc: desc, sub: 'Cartão de Crédito', amount: -cents });
          return { ok: true };
        });
        if (res.error) return res;
        return { message: 'Compra de ' + money(cents) + ' registrada na fatura.' };
      }
    });
  }

  function accountInfo() {
    var d = user.id;
    openModal({
      title: 'Minha Conta',
      confirm: 'Fechar',
      rows: [
        [user.type === 'CNPJ' ? 'Razão social' : 'Nome', user.name],
        [user.type, '••••••' + d.slice(-4)],
        ['E-mail', user.email],
        ['Agência', user.account.agency],
        ['Conta', user.account.number],
        ['Cliente desde', new Date(user.createdAt).toLocaleDateString('pt-BR')]
      ]
    });
  }

  function securityFlow() {
    openModal({
      title: 'Segurança',
      desc: 'Altere a senha de acesso da sua conta.',
      fields: [
        { id: 'cur', label: 'Senha atual', type: 'password', maxlength: 64 },
        { id: 'next', label: 'Nova senha', type: 'password', maxlength: 64 },
        { id: 'next2', label: 'Confirmar nova senha', type: 'password', maxlength: 64 }
      ],
      info: 'Mín. 8 caracteres com maiúscula, minúscula, número e caractere especial.',
      confirm: 'Alterar senha',
      onSubmit: function (v) {
        if (v.next !== v.next2) return { error: 'As senhas não coincidem.' };
        return A.changePassword(session.id, v.cur, v.next).then(function (res) {
          if (res && res.error) return res;
          return { message: 'Senha alterada com sucesso.' };
        });
      }
    });
  }

  function txDetail(id) {
    var t = user.transactions.find(function (x) { return x.id === id; });
    if (!t) return;
    openModal({
      title: 'Detalhes da transação', confirm: 'Fechar',
      rows: [
        ['Descrição', t.desc], ['Tipo', TYPE_LABEL[t.kind] || t.kind],
        ['Valor', (t.amount > 0 ? '+ ' : '- ') + money(Math.abs(t.amount))],
        ['Data', new Date(t.ts).toLocaleString('pt-BR')], ['Detalhe', t.sub], ['Protocolo', t.id.toUpperCase()]
      ]
    });
  }

  /* ---------- eventos ---------- */
  var ACTIONS = {
    pix: pixFlow, boleto: boletoFlow, charge: chargeFlow, deposit: depositFlow, invest: investFlow,
    'pay-invoice': invoiceFlow, 'card-block': toggleBlock, 'card-limit': limitFlow, 'card-virtual': virtualFlow,
    'card-purchase': purchaseFlow, account: accountInfo, security: securityFlow
  };

  document.addEventListener('click', function (e) {
    var act = e.target.closest('[data-action]');
    if (act && ACTIONS[act.getAttribute('data-action')]) { e.preventDefault(); closePanels(); ACTIONS[act.getAttribute('data-action')](); return; }
    var view = e.target.closest('[data-view]');
    if (view) { e.preventDefault(); switchView(view.getAttribute('data-view')); return; }
    var row = e.target.closest('[data-tx]');
    if (row) { txDetail(row.getAttribute('data-tx')); return; }
    if (!e.target.closest('.dropdown-panel') && !e.target.closest('#btn-notif') && !e.target.closest('#btn-profile')) closePanels();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (modalCfg) closeModal(); closePanels(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-tx]')) { e.preventDefault(); e.target.click(); }
  });

  $('btn-visibility').addEventListener('click', function () { valuesHidden = !valuesHidden; applyVisibility(); });
  $('btn-notif').addEventListener('click', function (e) { togglePanel('notif-panel', e); });
  $('btn-profile').addEventListener('click', function (e) { togglePanel('profile-panel', e); });
  $('notif-clear').addEventListener('click', function () {
    A.mutate(function (all) { all[session.id].notifications = []; return { ok: true }; });
    refresh();
  });
  $('statement-filter').addEventListener('change', renderLists);
  document.querySelectorAll('[data-logout]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); A.endSession(); window.location.replace('login.html?saiu=1'); });
  });

  /* ---------- sessão: inatividade e botão "voltar" ---------- */
  var lastTouch = 0;
  ['click', 'keydown', 'pointermove', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      var n = Date.now();
      if (n - lastTouch > 15000) { lastTouch = n; A.touch(); }
    }, { passive: true });
  });
  setInterval(function () { if (!A.getSession()) window.location.replace('login.html?expirou=1'); }, 30000);
  window.addEventListener('pageshow', function (e) { if (e.persisted && !A.getSession()) window.location.replace('login.html?expirou=1'); });

  /* ---------- início ---------- */
  if (load()) { applyYield(); load(); renderAll(); }
})();
