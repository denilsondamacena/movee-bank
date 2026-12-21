/* ============================================================
   MOVEE BANK - COMPONENTES COMPARTILHADOS
   Injeta o rodapé universal em <div id="site-footer"></div>.
   Atributos opcionais: data-tagline="false" (oculta o slogan).
   ============================================================ */
(function () {
  'use strict';

  /* Preencha com as URLs oficiais (https://...) quando existirem.
     Enquanto vazio, o ícone é exibido sem link. */
  var SOCIAL = { facebook: '', instagram: '', linkedin: '' };
  var STORES = { google: '', apple: '' };

  var ICON = {
    facebook: 'M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z',
    instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
    linkedin: 'M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z',
    google: 'M22.1 10.9L3.5 1.1C2.8.7 2 1.2 2 2v19.9c0 .8.8 1.3 1.5.9l18.6-9.8c.8-.4.8-1.7 0-2.1zM4 3.8L15.3 10 4 15.2V3.8zM4 16.8l11.3-5.2 3.4 1.8L4 18.6v-1.8z',
    apple: 'M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.62 1.54-1.3 3.12-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.36 2.25-1.63 4.2-3.74 4.25z'
  };

  function safeUrl(u) { return /^https:\/\//i.test(u || '') ? u : ''; }
  function svg(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[name] + '"/></svg>'; }

  function social(name, label) {
    var url = safeUrl(SOCIAL[name]);
    return url
      ? '<a class="social-icon" href="' + url + '" target="_blank" rel="noopener noreferrer" aria-label="' + label + '">' + svg(name) + '</a>'
      : '<div class="social-icon" role="img" aria-label="' + label + '">' + svg(name) + '</div>';
  }
  function store(name, small, big) {
    var url = safeUrl(STORES[name]);
    var inner = svg(name) + '<div><span>' + small + '</span><strong>' + big + '</strong></div>';
    return url
      ? '<a class="store-btn" href="' + url + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>'
      : '<div class="store-btn">' + inner + '</div>';
  }

  var host = document.getElementById('site-footer');
  if (!host) return;
  var tagline = host.getAttribute('data-tagline') !== 'false'
    ? '<p class="footer__tagline">O banco que movimenta o seu futuro.</p>' : '';

  host.outerHTML =
    '<footer class="footer"><div class="container">' +
      '<div class="footer__top-brands">' +
        '<div><a href="index.html" class="footer__logo">Movee<span>.</span></a>' + tagline +
          '<div class="social-icons">' +
            social('facebook', 'Facebook') + social('instagram', 'Instagram') + social('linkedin', 'LinkedIn') +
          '</div></div>' +
        '<div class="app-stores" id="baixar-app">' +
          store('google', 'Disponível no', 'Google Play') + store('apple', 'Baixar na', 'App Store') +
        '</div>' +
      '</div>' +
      '<div class="footer__grid">' +
        '<div><h4>Pessoa Física</h4><ul>' +
          '<li><a href="para-voce.html">Conta Digital</a></li>' +
          '<li><a href="para-voce.html#cartoes">Cartões Movee</a></li>' +
          '<li><a href="para-voce.html#emprestimos">Empréstimos</a></li>' +
          '<li><a href="para-voce.html#investimentos">Investimentos</a></li></ul></div>' +
        '<div><h4>Para Empresas</h4><ul>' +
          '<li><a href="para-empresas.html">Conta PJ</a></li>' +
          '<li><a href="para-empresas.html#maquininha">Maquininhas</a></li>' +
          '<li><a href="para-empresas.html#credito">Capital de Giro</a></li></ul></div>' +
        '<div><h4>Institucional</h4><ul>' +
          '<li><a href="sobre.html">Sobre nós</a></li>' +
          '<li><a href="carreiras.html">Trabalhe conosco</a></li>' +
          '<li><a href="ajuda.html#imprensa">Imprensa</a></li></ul></div>' +
        '<div><h4>Ajuda</h4><ul>' +
          '<li><a href="ajuda.html">Central de Ajuda</a></li>' +
          '<li><a href="ajuda.html#ouvidoria">Ouvidoria</a></li>' +
          '<li><a href="termos.html">Termos e Privacidade</a></li></ul></div>' +
      '</div>' +
      '<div class="footer__bottom">' +
        '<p>Movee Instituição de Pagamento S.A. - CNPJ: 00.AAA.00A/AAAA-00</p>' +
        '<p>Endereço: Rua dos Bancários, 123 - CEP 00000-00 - São Paulo - Brasil.</p>' +
        '<p class="footer__copy">© ' + new Date().getFullYear() + ' Movee. Todos os direitos reservados.</p>' +
      '</div>' +
    '</div></footer>';
})();
