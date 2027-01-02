/* Evita que a página antiga apareça por um instante enquanto o acesso é conferido.
   Carrega no <head>, antes de qualquer desenho. Só aparência: quem libera continua sendo o servidor. */
(() => {
  'use strict';
  const h = document.documentElement, universo = location.hash === '#universo';
  const estilo = document.createElement('style');
  estilo.textContent = 'html.sc-conferindo .u-hero .u-actions{visibility:hidden}'
    + 'html.sc-abrindo:before{content:"Abrindo o universo...";position:fixed;inset:0;z-index:3000;display:grid;place-items:center;background:#070709;color:#a49a8e;font:600 14px system-ui,sans-serif}';
  document.head.append(estilo);
  h.classList.add(universo ? 'sc-abrindo' : 'sc-conferindo');
  const pronto = () => h.classList.remove('sc-abrindo', 'sc-conferindo');
  setTimeout(pronto, 6000); // se algo falhar, a página aparece mesmo assim
  window.SeloAbrindo = {
    pronto,
    // solta a tela só quando o universo já estiver desenhado
    quandoAparecer() {
      const host = document.body.lastElementChild;
      const olhar = () => {
        const tela = host?.shadowRoot?.querySelector('.u');
        if (!tela || getComputedStyle(tela).visibility !== 'hidden') pronto();
        else requestAnimationFrame(olhar);
      };
      requestAnimationFrame(olhar);
    }
  };
})();
