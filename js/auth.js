(function (global) {
  'use strict';

  var USERS_KEY = 'movee_users_v1';
  var SESSION_KEY = 'movee_session_v1';
  var ATTEMPTS_KEY = 'movee_attempts_v1';
  var PBKDF2_ITER = 150000;
  var MAX_ATTEMPTS = 5;
  var LOCK_MS = 5 * 60 * 1000;
  var IDLE_MS = 10 * 60 * 1000;
  var GENERIC_LOGIN_ERROR = 'CPF/CNPJ ou senha inválidos.';

  /* ---------------- armazenamento ---------------- */
  function read(store, key, fallback) {
    try { var raw = store.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function write(store, key, value) {
    try { store.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  /* ---------------- aleatoriedade ---------------- */
  function randBytes(n) { var b = new Uint8Array(n); global.crypto.getRandomValues(b); return b; }
  function uid(n) { return Array.from(randBytes(n || 8), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function randomDigits(n) { return Array.from(randBytes(n), function (x) { return x % 10; }).join(''); }
  function randomCode(n) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(randBytes(n), function (x) { return chars[x % chars.length]; }).join('');
  }

  /* ---------------- documentos (CPF / CNPJ numérico e alfanumérico) ---------------- */
  function cleanDoc(v) { return String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }

  function validateCPF(raw) {
    var d = cleanDoc(raw);
    if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
    for (var t = 9; t < 11; t++) {
      var s = 0;
      for (var i = 0; i < t; i++) s += Number(d[i]) * (t + 1 - i);
      if (((s * 10) % 11) % 10 !== Number(d[t])) return false;
    }
    return true;
  }

  function validateCNPJ(raw) {
    var d = cleanDoc(raw);
    if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(.)\1{13}$/.test(d)) return false;
    var vals = Array.from(d, function (c) { return c.charCodeAt(0) - 48; });
    var w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    var w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    function calc(v, w) {
      var r = v.reduce(function (a, x, i) { return a + x * w[i]; }, 0) % 11;
      return r < 2 ? 0 : 11 - r;
    }
    var d1 = calc(vals.slice(0, 12), w1);
    var d2 = calc(vals.slice(0, 12).concat(d1), w2);
    return d1 === vals[12] && d2 === vals[13];
  }

  /* Retorna 'CPF', 'CNPJ' ou null (documento inválido) */
  function docType(raw) {
    var d = cleanDoc(raw);
    if (/^\d{11}$/.test(d)) return validateCPF(d) ? 'CPF' : null;
    if (d.length === 14) return validateCNPJ(d) ? 'CNPJ' : null;
    return null;
  }

  function applyMask(pattern, v) {
    var out = '', i = 0;
    for (var k = 0; k < pattern.length; k++) {
      if (i >= v.length) break;
      if (pattern[k] === '#') out += v[i++]; else out += pattern[k];
    }
    return out;
  }
  function mask(type, raw) {
    var d = cleanDoc(raw);
    if (type === 'CPF') return applyMask('###.###.###-##', d.replace(/\D/g, '').slice(0, 11));
    return applyMask('##.###.###/####-##', d.slice(0, 14));
  }
  function maskAuto(raw) {
    var d = cleanDoc(raw);
    return (/[A-Z]/.test(d) || d.length > 11) ? mask('CNPJ', d) : mask('CPF', d);
  }

  /* ---------------- validações de campos ---------------- */
  function validateName(type, name) {
    var n = String(name || '').replace(/\s+/g, ' ').trim();
    if (type === 'CNPJ') {
      if (n.length < 3 || n.length > 120) return 'Informe a razão social (3 a 120 caracteres).';
      if (!/^[\p{L}\p{N}][\p{L}\p{N} .,&'\/\-]*$/u.test(n)) return 'A razão social contém caracteres inválidos.';
      return '';
    }
    if (n.length < 5 || n.length > 100) return 'Informe seu nome completo (5 a 100 caracteres).';
    if (!/^\p{L}[\p{L} '.\-]*$/u.test(n)) return 'O nome deve conter apenas letras, espaços, apóstrofo, ponto ou hífen.';
    if (n.split(' ').length < 2) return 'Informe nome e sobrenome.';
    return '';
  }
  function normalizeName(name) { return String(name || '').replace(/\s+/g, ' ').trim(); }

  function validateEmail(email) {
    var v = String(email || '').trim().toLowerCase();
    if (v.length < 6 || v.length > 254 || v.indexOf('..') !== -1) return false;
    return /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/.test(v);
  }
  function normalizeEmail(email) { return String(email || '').trim().toLowerCase(); }

  var WEAK = ['12345678', '123456789', '1234567890', 'password', 'senha123', 'senha1234', 'qwertyui', 'abc12345', 'movee123'];

  function passwordChecks(pw) {
    pw = String(pw || '');
    return {
      len: pw.length >= 8 && pw.length <= 64,
      upper: /[A-Z]/.test(pw),
      lower: /[a-z]/.test(pw),
      digit: /\d/.test(pw),
      special: /[^A-Za-z0-9\s]/.test(pw),
      nospace: !/\s/.test(pw)
    };
  }
  /* ctx: { doc, name } - retorna mensagem de erro ou '' */
  function validatePassword(pw, ctx) {
    pw = String(pw || '');
    var c = passwordChecks(pw);
    if (!c.len) return 'A senha deve ter de 8 a 64 caracteres.';
    if (!c.nospace) return 'A senha não pode conter espaços.';
    if (!c.upper) return 'Inclua ao menos uma letra maiúscula.';
    if (!c.lower) return 'Inclua ao menos uma letra minúscula.';
    if (!c.digit) return 'Inclua ao menos um número.';
    if (!c.special) return 'Inclua ao menos um caractere especial (ex.: ! @ # $ %).';
    var low = pw.toLowerCase();
    if (WEAK.indexOf(low) !== -1) return 'Esta senha é muito comum. Escolha outra.';
    ctx = ctx || {};
    var doc = cleanDoc(ctx.doc).toLowerCase();
    if (doc && low.indexOf(doc) !== -1) return 'A senha não pode conter o seu documento.';
    return '';
  }

  /* ---------------- hash de senha (PBKDF2-SHA256) ---------------- */
  function b64(buf) { var s = ''; new Uint8Array(buf).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s); }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }

  function derive(password, saltBytes, iter) {
    if (!global.crypto || !global.crypto.subtle) return Promise.reject(new Error('crypto-unavailable'));
    var enc = new TextEncoder().encode(String(password).normalize('NFKC'));
    return global.crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']).then(function (key) {
      return global.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: iter }, key, 256);
    }).then(b64);
  }
  function safeEqual(a, b) {
    if (a.length !== b.length) return false;
    var r = 0;
    for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return r === 0;
  }
  var CRYPTO_ERROR = 'Seu navegador não oferece suporte à criptografia necessária. Use HTTPS ou um navegador atualizado.';
  function isCryptoErr(e) { return e && e.message === 'crypto-unavailable'; }

  /* ---------------- bloqueio por tentativas ---------------- */
  function lockRemaining(key) {
    var a = read(global.localStorage, ATTEMPTS_KEY, {})[key];
    return a && a.until && a.until > Date.now() ? a.until - Date.now() : 0;
  }
  function registerFailure(key) {
    var all = read(global.localStorage, ATTEMPTS_KEY, {});
    var a = all[key] || { count: 0, until: 0 };
    if (a.until && a.until <= Date.now()) { a.count = 0; a.until = 0; }
    a.count++;
    if (a.count >= MAX_ATTEMPTS) { a.until = Date.now() + LOCK_MS; a.count = 0; }
    all[key] = a;
    write(global.localStorage, ATTEMPTS_KEY, all);
    return { left: MAX_ATTEMPTS - a.count, locked: a.until > Date.now() };
  }
  function clearFailures(key) {
    var all = read(global.localStorage, ATTEMPTS_KEY, {});
    delete all[key];
    write(global.localStorage, ATTEMPTS_KEY, all);
  }
  function lockMessage(ms) {
    return 'Muitas tentativas. Por segurança, tente novamente em ' + Math.max(1, Math.ceil(ms / 60000)) + ' min.';
  }

  /* ---------------- dados da conta ---------------- */
  function loadUsers() { return read(global.localStorage, USERS_KEY, {}); }
  function getUser(id) { return loadUsers()[id] || null; }
  function exists(docRaw) { return !!loadUsers()[cleanDoc(docRaw)]; }
  function emailTaken(email) {
    var e = normalizeEmail(email), users = loadUsers();
    return Object.keys(users).some(function (k) { return users[k].email === e; });
  }

  /* Executa fn(users) e grava. Se fn retornar {error}, nada é gravado. */
  function mutate(fn) {
    var users = loadUsers();
    var result = fn(users);
    if (result && result.error) return result;
    if (!write(global.localStorage, USERS_KEY, users)) return { error: 'Não foi possível salvar os dados neste navegador.' };
    return result || { ok: true };
  }

  function addTx(u, tx) {
    var t = { id: uid(6), ts: Date.now(), kind: tx.kind, desc: tx.desc, sub: tx.sub, amount: tx.amount };
    u.transactions.unshift(t);
    if (u.transactions.length > 500) u.transactions.length = 500;
    return t;
  }
  function notify(u, title, text) {
    u.notifications.unshift({ id: uid(6), title: title, text: text, ts: Date.now(), read: false });
    if (u.notifications.length > 30) u.notifications.length = 30;
  }
  function findCharge(code) {
    var users = loadUsers();
    for (var id in users) {
      if (!Object.prototype.hasOwnProperty.call(users, id)) continue;
      var c = (users[id].charges || []).find(function (x) { return x.code === code; });
      if (c) return { ownerId: id, charge: c };
    }
    return null;
  }

  /* Cartão (algoritmo de Luhn) */
  function luhnDigit(partial) {
    var sum = 0;
    for (var i = 0; i < partial.length; i++) {
      var d = Number(partial[partial.length - 1 - i]);
      if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return String((10 - (sum % 10)) % 10);
  }
  function generateCardNumber() { var p = '5' + randomDigits(14); return p + luhnDigit(p); }
  function cardExpiry() {
    var d = new Date();
    return ('0' + (d.getMonth() + 1)).slice(-2) + '/' + String((d.getFullYear() + 5) % 100).padStart(2, '0');
  }
  function genAccountNumber(users) {
    var used = {};
    Object.keys(users).forEach(function (k) { if (users[k].account) used[users[k].account.number] = true; });
    var n;
    do {
      var d = randomDigits(6);
      var dv = d.split('').reduce(function (a, x) { return a + Number(x); }, 0) % 10;
      n = d + '-' + dv;
    } while (used[n]);
    return n;
  }

  /* ---------------- cadastro ---------------- */
  function register(data) {
    var type = data.type === 'CNPJ' ? 'CNPJ' : 'CPF';
    var id = cleanDoc(data.doc);
    if (type === 'CPF' ? !validateCPF(id) : !validateCNPJ(id)) return Promise.resolve({ ok: false, field: 'doc', error: 'Documento inválido.' });
    var nameErr = validateName(type, data.name);
    if (nameErr) return Promise.resolve({ ok: false, field: 'nome', error: nameErr });
    if (!validateEmail(data.email)) return Promise.resolve({ ok: false, field: 'email', error: 'Informe um e-mail válido.' });
    var pwErr = validatePassword(data.password, { doc: id });
    if (pwErr) return Promise.resolve({ ok: false, field: 'senha', error: pwErr });

    var email = normalizeEmail(data.email);
    var users = loadUsers();
    if (users[id]) return Promise.resolve({ ok: false, field: 'doc', error: 'Já existe uma conta com este documento. Acesse pela tela de login.' });
    if (emailTaken(email)) return Promise.resolve({ ok: false, field: 'email', error: 'Este e-mail já está em uso.' });

    var salt = randBytes(16);
    return derive(data.password, salt, PBKDF2_ITER).then(function (hash) {
      var card = generateCardNumber();
      var accountNumber = '';
      var res = mutate(function (all) {
        if (all[id]) return { error: 'Já existe uma conta com este documento.' };
        accountNumber = genAccountNumber(all);
        all[id] = {
          id: id, type: type, name: normalizeName(data.name), email: email,
          salt: b64(salt), hash: hash, iter: PBKDF2_ITER, createdAt: Date.now(),
          account: { agency: '0001', number: accountNumber },
          balance: 0, invested: 0, lastYield: Date.now(),
          card: { last4: card.slice(-4), expiry: cardExpiry(), blocked: false, limit: 100000, invoice: 0, virtuals: [] },
          transactions: [], charges: [], paidBoletos: [],
          notifications: [{ id: uid(6), title: 'Bem-vindo ao Movee', text: 'Sua conta foi criada com sucesso. Explore o app!', ts: Date.now(), read: false }]
        };
        return { ok: true };
      });
      if (res.error) return { ok: false, error: res.error };
      return { ok: true, account: accountNumber };
    }).catch(function (e) {
      return { ok: false, error: isCryptoErr(e) ? CRYPTO_ERROR : 'Não foi possível criar a conta. Tente novamente.' };
    });
  }

  /* ---------------- sessão ---------------- */
  function startSession(id) {
    var t = Date.now();
    write(global.sessionStorage, SESSION_KEY, { id: id, token: uid(16), start: t, last: t });
  }
  function endSession() { try { global.sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }
  function getSession() {
    var s = read(global.sessionStorage, SESSION_KEY, null);
    if (!s || !s.id) return null;
    if (Date.now() - s.last > IDLE_MS) { endSession(); return null; }
    if (!loadUsers()[s.id]) { endSession(); return null; }
    return s;
  }
  function touch() {
    var s = read(global.sessionStorage, SESSION_KEY, null);
    if (s) { s.last = Date.now(); write(global.sessionStorage, SESSION_KEY, s); }
  }
  function requireAuth(loginUrl) {
    var s = getSession();
    if (!s) { global.location.replace((loginUrl || 'login.html') + '?expirou=1'); return null; }
    return s;
  }

  /* ---------------- login ---------------- */
  function login(docRaw, password) {
    var id = cleanDoc(docRaw);
    if (!docType(id) || !password) return Promise.resolve({ ok: false, error: GENERIC_LOGIN_ERROR });
    var lock = lockRemaining(id);
    if (lock > 0) return Promise.resolve({ ok: false, locked: true, error: lockMessage(lock) });

    var u = loadUsers()[id];
    var salt = u ? unb64(u.salt) : randBytes(16);
    return derive(password, salt, u ? u.iter : PBKDF2_ITER).then(function (hash) {
      if (u && safeEqual(hash, u.hash)) {
        clearFailures(id);
        startSession(id);
        return { ok: true };
      }
      var f = registerFailure(id);
      if (f.locked) return { ok: false, locked: true, error: lockMessage(LOCK_MS) };
      return { ok: false, error: GENERIC_LOGIN_ERROR + (f.left <= 2 ? ' Tentativas restantes: ' + f.left + '.' : '') };
    }).catch(function (e) {
      return { ok: false, error: isCryptoErr(e) ? CRYPTO_ERROR : 'Não foi possível entrar. Tente novamente.' };
    });
  }

  function setPassword(id, newPassword) {
    var salt = randBytes(16);
    return derive(newPassword, salt, PBKDF2_ITER).then(function (hash) {
      return mutate(function (all) {
        if (!all[id]) return { error: 'Conta não encontrada.' };
        all[id].salt = b64(salt); all[id].hash = hash; all[id].iter = PBKDF2_ITER;
        notify(all[id], 'Senha alterada', 'A senha da sua conta foi alterada. Se não foi você, entre em contato imediatamente.');
        return { ok: true };
      });
    });
  }

  /* Alteração de senha com a sessão ativa */
  function changePassword(id, current, next) {
    var key = 'chg:' + id;
    var lock = lockRemaining(key);
    if (lock > 0) return Promise.resolve({ error: lockMessage(lock) });
    var u = getUser(id);
    if (!u) return Promise.resolve({ error: 'Conta não encontrada.' });
    var err = validatePassword(next, { doc: id });
    if (err) return Promise.resolve({ error: err });
    return derive(current, unb64(u.salt), u.iter).then(function (hash) {
      if (!safeEqual(hash, u.hash)) {
        var f = registerFailure(key);
        return { error: f.locked ? lockMessage(LOCK_MS) : 'Senha atual incorreta.' };
      }
      clearFailures(key);
      return setPassword(id, next);
    }).catch(function (e) { return { error: isCryptoErr(e) ? CRYPTO_ERROR : 'Não foi possível alterar a senha.' }; });
  }

  /* Recuperação (modo protótipo): confirma documento + e-mail cadastrado.
     Em produção, substitua por link/token enviado ao e-mail. */
  function resetPassword(docRaw, email, newPassword) {
    var id = cleanDoc(docRaw), key = 'rec:' + id;
    var generic = { error: 'Os dados informados não conferem.' };
    if (!docType(id) || !validateEmail(email)) return Promise.resolve(generic);
    var lock = lockRemaining(key);
    if (lock > 0) return Promise.resolve({ error: lockMessage(lock) });
    var err = validatePassword(newPassword, { doc: id });
    if (err) return Promise.resolve({ error: err });
    var u = getUser(id);
    if (!u || u.email !== normalizeEmail(email)) {
      var f = registerFailure(key);
      return Promise.resolve(f.locked ? { error: lockMessage(LOCK_MS) } : generic);
    }
    clearFailures(key);
    return setPassword(id, newPassword).catch(function (e) {
      return { error: isCryptoErr(e) ? CRYPTO_ERROR : 'Não foi possível redefinir a senha.' };
    });
  }

  global.MoveeAuth = {
    cleanDoc: cleanDoc, validateCPF: validateCPF, validateCNPJ: validateCNPJ, docType: docType,
    mask: mask, maskAuto: maskAuto,
    validateName: validateName, normalizeName: normalizeName, validateEmail: validateEmail,
    passwordChecks: passwordChecks, validatePassword: validatePassword,
    register: register, login: login, changePassword: changePassword, resetPassword: resetPassword,
    startSession: startSession, endSession: endSession, getSession: getSession, touch: touch, requireAuth: requireAuth,
    getUser: getUser, exists: exists, emailTaken: emailTaken, mutate: mutate,
    addTx: addTx, notify: notify, findCharge: findCharge,
    generateCardNumber: generateCardNumber, uid: uid, randomCode: randomCode, randomDigits: randomDigits
  };
})(window);
