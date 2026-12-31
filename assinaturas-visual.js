/* Só arruma o visual dos cartões: não lê nem altera login, assinatura ou pagamento. */
(() => {
  'use strict';
  const planos = document.getElementById('plans');
  if (!planos) return;
  const arrumar = () => planos.querySelectorAll('.plan:not([data-ilha])').forEach(plano => {
    plano.dataset.ilha = '1';
    const descricao = plano.querySelector('.desc'), lista = plano.querySelector('.features');
    if (!lista) return;
    const mais = document.createElement('details');
    mais.className = 'inclui';
    const titulo = document.createElement('summary');
    titulo.textContent = 'O que está incluído';
    mais.append(titulo);
    if (descricao) mais.append(descricao);
    mais.append(lista);
    plano.append(mais);
  });
  arrumar();
  new MutationObserver(arrumar).observe(planos, { childList: true });
})();
