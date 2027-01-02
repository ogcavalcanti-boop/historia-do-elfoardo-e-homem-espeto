/* Livro 3D e leitor em páginas de Doze Segundos. Só aparência: o texto e a trava vêm de livro.js e do servidor. */
(() => {
  'use strict';
  const livro = document.getElementById('livro3d'), leitor = document.getElementById('leitor'), abrir = document.getElementById('abrirLeitor');
  if (livro && window.Selo3D) {
    livro.replaceChildren();
    window.Selo3D.viewer(livro, { title: 'Doze Segundos', cover: '/capas/doze-segundos.jpg', back: '', desc: 'Um vídeo de doze segundos viraliza. Dias depois, um homem que aparece ao fundo é encontrado morto.', eyebrow: 'Selo Cavalcanti', tags: ['Suspense', 'Mistério'] });
    livro.querySelectorAll('button').forEach(b => { if (b.textContent.trim().toLowerCase() === 'abrir') b.remove(); });
  }
  if (!leitor || !abrir) return;
  const host = leitor.querySelector('#leitura'), numero = leitor.querySelector('.pagina'), fechar = leitor.querySelector('.fechar');
  const VAO = 40; let pagina = 0, paraOFim = false, largura = 0;
  const folha = () => host.querySelector('.l-folha');
  const colunas = f => Math.max(1, Math.round((f.scrollWidth + VAO) / (f.clientWidth + VAO)));
  // o convite para assinar ganha uma página própria, depois do texto
  const total = f => colunas(f) + (host.querySelector('.l-fim')?.childElementCount ? 1 : 0);
  function mostrar(n) {
    const f = folha(); if (!f || leitor.hidden || !f.clientWidth) { numero.textContent = ''; return; }
    const t = total(f); pagina = Math.max(0, Math.min(n, t - 1));
    f.scrollLeft = pagina * (f.clientWidth + VAO);
    numero.textContent = 'Página ' + (pagina + 1) + ' de ' + t;
    const convite = pagina >= colunas(f);
    host.querySelector('.l-fim')?.classList.toggle('espera', !convite);
    f.style.visibility = convite ? 'hidden' : '';
  }
  function montar() {
    const f = folha(); if (!f || leitor.hidden || !f.clientWidth) return;
    largura = f.clientWidth; f.style.columnWidth = largura + 'px';
    mostrar(paraOFim ? total(f) - 1 : pagina); paraOFim = false;
  }
  function virar(passo) {
    const f = folha(); if (!f) return;
    const alvo = pagina + passo;
    if (alvo >= 0 && alvo < total(f)) { mostrar(alvo); f.classList.remove('virou'); void f.offsetWidth; f.classList.add('virou'); return; }
    const botao = host.querySelectorAll('.l-nav button')[passo < 0 ? 0 : 1];
    if (botao && !botao.dataset.fim) { paraOFim = passo < 0; pagina = 0; botao.click(); }
  }
  // as setas viram página; só passam de capítulo nas pontas
  host.addEventListener('click', e => {
    const seta = e.target.closest('.l-nav button');
    if (seta && e.isTrusted) { e.stopImmediatePropagation(); virar(seta === seta.parentNode.firstChild ? -1 : 1); return; }
    const f = e.target.closest('.l-folha');
    if (f) { const r = f.getBoundingClientRect(); virar(e.clientX - r.left < r.width / 3 ? -1 : 1); }
    if (e.target.closest('.l-barra button')) requestAnimationFrame(montar);
  }, true);
  host.addEventListener('change', () => { pagina = 0; }, true);
  new MutationObserver(ms => {
    // capítulo novo ou leitor recém-carregado
    if (ms.some(m => m.target === host || m.target.classList?.contains('l-folha'))) {
      host.querySelectorAll('.l-nav button').forEach((b, i) => { b.textContent = i ? '›' : '‹'; b.setAttribute('aria-label', i ? 'Próxima página' : 'Página anterior'); b.dataset.fim = b.disabled ? '1' : ''; b.disabled = false; });
      requestAnimationFrame(montar);
    }
  }).observe(host, { childList: true, subtree: true });
  let antes = '';
  const fecha = () => { leitor.hidden = true; document.body.style.overflow = antes; abrir.focus({ preventScroll: true }); };
  abrir.addEventListener('click', () => { antes = document.body.style.overflow; document.body.style.overflow = 'hidden'; leitor.hidden = false; montar(); fechar.focus({ preventScroll: true }); });
  fechar.addEventListener('click', fecha);
  document.addEventListener('keydown', e => { if (leitor.hidden) return; if (e.key === 'Escape') fecha(); else if (e.key === 'ArrowRight') virar(1); else if (e.key === 'ArrowLeft') virar(-1); });
  addEventListener('resize', () => requestAnimationFrame(montar));
})();
