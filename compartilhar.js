/* Botão de compartilhar. Usa o menu do aparelho ou copia o link. */
(() => {
  'use strict';
  const alvo = document.querySelector('main') || document.querySelector('footer');
  if (!alvo) return;
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = 'Compartilhar esta página';
  b.style.cssText = 'display:block;margin:24px auto 40px;min-height:48px;padding:0 24px;border-radius:99px;border:1px solid currentColor;background:transparent;color:inherit;font:700 12px "DM Sans",system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer';
  b.addEventListener('click', async () => {
    const dados = { title: document.title, url: location.href.split('#')[0] };
    try {
      if (navigator.share) return await navigator.share(dados);
      await navigator.clipboard.writeText(dados.url); b.textContent = 'Link copiado';
    } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Não foi possível compartilhar'; }
  });
  if (alvo.tagName === 'FOOTER') alvo.before(b); else alvo.append(b);
})();
