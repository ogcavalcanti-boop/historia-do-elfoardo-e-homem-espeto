/* Entrada em cascata dos blocos. Apenas visual: não lê nem altera login, assinatura ou pagamento. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const PASSO = 70, DURACAO = 420, MAXIMO = 8;
  const BLOCOS = [
    // página inicial
    '.vt-views', '.vt-slot', '.vt-info', '.vt-arrows', '.lanc-copy', '.lanc-book',
    '.section-heading > *', '#featuredPublication', '.works-library-head > *', '.work-tile',
    '.about-grid > *', '.footer-brand', '.footer-group', '.footer-bottom',
    // universos, obras e obra
    '.u-hero .u-kicker', '.u-hero h1', '.u-tagline', '.u-lead', '.u-tags', '.u-actions', '.u-3d',
    '.u-sec .u-kicker', '.u-sec h2', '.u-text > *', '.u-note', '.u-person', '.u-cenas > *', '.u-shelf > *',
    '.u-ficha .u-wrap > *', '.u-foot .u-wrap > *',
    '.newspaper-masthead', '.newspaper-feature', '.newspaper-character',
    // Taboas City
    '.hero-copy > *', '.hq-3d', '.section-title', '.chapter-card', '.character-scene',
    // termos e privacidade
    'main .eyebrow', 'main h1', 'main .date', 'main .lead', '.content > *'
  ].join(',');
  const FORA = '.auth-overlay, .reader-overlay, .reader-shell, .reader';

  const style = document.createElement('style');
  style.textContent = '[data-stg]{opacity:0!important}';
  document.head.append(style);

  const vistos = new WeakSet();
  const observador = new IntersectionObserver(entradas => {
    entradas.filter(e => e.isIntersecting).forEach((entrada, i) => {
      const bloco = entrada.target;
      observador.unobserve(bloco);
      bloco.removeAttribute('data-stg');
      bloco.animate([{ opacity: 0, translate: '0 22px', offset: 0 }], {
        duration: DURACAO, delay: Math.min(i, MAXIMO) * PASSO,
        easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards'
      });
    });
  });

  const preparar = () => {
    document.querySelectorAll(BLOCOS).forEach(bloco => {
      if (vistos.has(bloco)) return;
      vistos.add(bloco);
      // um bloco dentro de outro que já anima não anima de novo
      if (bloco.closest(FORA) || bloco.parentElement.closest(BLOCOS)) return;
      bloco.setAttribute('data-stg', '');
      observador.observe(bloco);
    });
  };
  preparar();
  new MutationObserver(preparar).observe(document.body, { childList: true, subtree: true });
})();
