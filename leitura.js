/* Conforto de leitura: letra, modo noturno e continuar de onde parou (neste aparelho).
   Só muda a aparência e a posição; quem libera o texto continua sendo o servidor. */
(() => {
  'use strict';
  const livro = document.getElementById('bookReader'), arquivo = document.getElementById('readerShell');
  const leitor = livro || arquivo;
  if (!leitor) return;
  const ler = (k, padrao) => { try { return localStorage.getItem(k) || padrao; } catch (e) { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const chave = 'sc_posicao_' + location.pathname;

  const style = document.createElement('style');
  style.textContent = '.sc-conforto{display:flex;gap:8px;justify-content:center;flex:0 0 auto;padding:6px}'
    + '.sc-conforto button{min-width:46px;min-height:38px;border-radius:99px;border:1px solid #ffffff55;background:#00000055;color:#fff!important;-webkit-text-fill-color:#fff;font:700 13px system-ui;cursor:pointer;padding:0 14px}'
    + '.sc-conforto button[aria-pressed=true]{background:#FFD21F;color:#000!important;-webkit-text-fill-color:#000}'
    + 'html body .book-page-text{font-size:calc(clamp(13px,3.6vw,15px)*var(--sc-letra,1))!important}'
    + '.book-page-content{overflow-y:auto}'
    + 'html body .reader-sheet-text{font-size:calc(17px*var(--sc-letra,1))!important}'
    + 'html body .sc-noite .book-page,html body .sc-noite .reader-sheet{background:#17151a!important}'
    + 'html body .sc-noite .book-page :is(h3,div,span),html body .sc-noite .reader-sheet :is(h2,div,span){color:#d9d2c7!important;-webkit-text-fill-color:#d9d2c7!important}'
    + 'html body .sc-noite .book-page-text,html body .sc-noite .book-page-content{background:transparent!important}';
  document.head.append(style);

  let letra = Number(ler('sc_letra', '1')) || 1;
  const barra = document.createElement('div');
  barra.className = 'sc-conforto';
  const botao = (texto, nome, acao) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = texto; b.setAttribute('aria-label', nome);
    b.addEventListener('click', acao); barra.append(b); return b;
  };
  const tamanho = passo => {
    letra = Math.min(1.5, Math.max(.9, Math.round((letra + passo) * 10) / 10));
    leitor.style.setProperty('--sc-letra', letra); gravar('sc_letra', letra);
  };
  botao('A−', 'Diminuir a letra', () => tamanho(-.1));
  botao('A+', 'Aumentar a letra', () => tamanho(.1));
  const noite = botao('Modo escuro', 'Ligar ou desligar o modo escuro', () => aplicar(!leitor.classList.contains('sc-noite')));
  const aplicar = sim => { leitor.classList.toggle('sc-noite', sim); noite.setAttribute('aria-pressed', String(sim)); gravar('sc_noite', sim ? '1' : '0'); };
  aplicar(ler('sc_noite', '0') === '1');
  tamanho(0);
  if (livro) livro.querySelector('.reader-topbar').after(barra);
  else document.getElementById('readerScroll').before(barra);

  let pronto = false;
  new MutationObserver(() => {
    if (leitor.hidden) { pronto = false; return; }
    const salvo = Number(ler(chave, '0'));
    if (livro) {
      if (salvo > 0 && salvo < romancePages.length) { romancePageIndex = salvo; renderRomancePage(); }
    } else if (salvo > 1) {
      const folha = document.querySelector('.reader-sheet[data-page="' + salvo + '"]');
      const rolo = document.getElementById('readerScroll');
      if (folha) rolo.scrollTo({ top: rolo.scrollTop + folha.getBoundingClientRect().top - rolo.getBoundingClientRect().top, behavior: 'instant' });
    }
    pronto = true;
  }).observe(leitor, { attributes: true, attributeFilter: ['hidden'] });

  if (livro) {
    new MutationObserver(() => { if (pronto && !leitor.hidden) gravar(chave, romancePageIndex); })
      .observe(document.getElementById('readerPageCount'), { childList: true, characterData: true, subtree: true });
  } else {
    const rolo = document.getElementById('readerScroll');
    rolo.addEventListener('scroll', () => {
      if (!pronto) return;
      const meio = rolo.getBoundingClientRect().top + rolo.clientHeight * .3;
      const atual = [...rolo.querySelectorAll('.reader-sheet')].filter(f => f.getBoundingClientRect().top <= meio).pop();
      if (atual) gravar(chave, atual.dataset.page);
    }, { passive: true });
  }
})();
