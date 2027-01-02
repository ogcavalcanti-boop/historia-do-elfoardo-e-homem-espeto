/* Barra fixa do celular. Apenas navegação: não lê nem altera login, assinatura ou pagamento. */
(() => {
  'use strict';
  const icone = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const caminho = location.pathname;
  const barra = document.createElement('nav');
  barra.className = 'sc-tab';
  barra.setAttribute('aria-label', 'Atalhos');
  let criador = false;
  try { criador = localStorage.getItem('sc_criador') === '1'; } catch {}
  [['/', 'Início', 'M3 11l9-8 9 8M5 10v10h14V10', caminho === '/' || caminho === '/index.html'],
   ['/obras/', 'Obras', 'M4 5h6a2 2 0 012 2v13a3 3 0 00-3-2H4zM20 5h-6a2 2 0 00-2 2v13a3 3 0 013-2h5z', /^\/(obras?|universos)\//.test(caminho)],
   ['/assinante/', 'Assinante', 'M12 3l2.6 5.6 6 .7-4.4 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.400 9.300l6-.7z', caminho.startsWith('/assinante')],
   ...(criador || caminho.startsWith('/criador') ? [['/criador/', 'Criador', 'M4 7h12v10H4zM16 10l5-3v10l-5-3', caminho.startsWith('/criador')]] : []),
   ['/?conta=entrar', 'Minha conta', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6', false]
  ].forEach(([href, nome, d, atual]) => {
    const a = document.createElement('a');
    a.href = href;
    a.innerHTML = icone(d) + '<span>' + nome + '</span>';
    if (atual) a.setAttribute('aria-current', 'page');
    // Na página inicial usa o próprio botão de conta, sem recarregar.
    const conta = href.includes('conta') && document.getElementById('accountBtn');
    if (conta) a.addEventListener('click', e => { e.preventDefault(); conta.click(); });
    barra.append(a);
  });
  document.body.append(barra);
})();
