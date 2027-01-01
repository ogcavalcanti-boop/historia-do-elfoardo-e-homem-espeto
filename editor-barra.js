/* Barra do topo do editor: todas as funções a um toque. "Menu" mostra tudo de uma vez. */
window.EditorBarra = () => {
  'use strict';
  if (document.querySelector('.eb')) return;
  const P = '/admin-selo.html#';
  const GRUPOS = [
    ['Livros', [['Início', P + 'dashboard'], ['Todos os livros', P + 'estante'], ['Doze Segundos', '/admin-doze.html'], ['Konrad Weiss', '/admin-konrad.html'], ['Antes: texto', P + 'livro'], ['Menina: texto', P + 'suspense'], ['HQs', '/admin.html']]],
    ['Universos e catálogo', [['Universo de Antes', P + 'romance'], ['Universo da Menina', P + 'suspense-universe'], ['Catálogo', P + 'catalogo']]],
    ['Aparência do site', [['Destaque de livro', P + 'destaque-livro'], ['Destaque do suspense', P + 'suspense-feature'], ['Capas', P + 'capas'], ['Imagens', P + 'visual'], ['Cores e fontes', P + 'cores']]],
    ['Leitores', [['Comentários', '/admin-resenhas.html'], ['Selos', P + 'selos']]],
    ['Vendas', [['Números', P + 'numeros'], ['Criadores', P + 'criadores'], ['Planos e preços', '/admin-assinaturas.html']]]
  ];
  const novo = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const barra = novo('div', 'eb'), linha = novo('div', 'eb-linha'), faixa = novo('nav', 'eb-faixa'), menu = novo('div', 'eb-menu');
  const botao = novo('button', 'eb-todas', '☰ Menu'); botao.type = 'button'; botao.setAttribute('aria-expanded', 'false');
  faixa.setAttribute('aria-label', 'Funções do editor'); menu.hidden = true;
  const links = [];
  const fechar = () => { menu.hidden = true; botao.setAttribute('aria-expanded', 'false'); botao.textContent = '☰ Menu'; };
  const link = ([nome, href]) => {
    const a = novo('a', '', nome); a.href = href; links.push(a);
    a.addEventListener('click', e => {
      fechar();
      // Dentro do painel principal a troca é na hora, sem recarregar.
      if (href.startsWith(P) && document.getElementById('dashboard') && typeof activateEditorSection === 'function') {
        e.preventDefault(); history.replaceState(null, '', href); activateEditorSection(href.slice(P.length));
      }
    });
    return a;
  };
  GRUPOS.forEach(([titulo, itens]) => {
    const grupo = novo('div', 'eb-grupo'); grupo.append(novo('strong', '', titulo));
    itens.forEach(i => { faixa.append(link(i)); grupo.append(link(i)); });
    menu.append(grupo);
  });
  const rodape = novo('div', 'eb-grupo');
  const site = novo('a', '', 'Ver o site'); site.href = '/';
  rodape.append(novo('strong', '', 'Conta'), site);
  if (window.EditorSessao) {
    const sair = novo('button', '', 'Sair'); sair.type = 'button';
    sair.addEventListener('click', () => window.EditorSessao.sair());
    rodape.append(sair);
  }
  menu.append(rodape);
  botao.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    botao.setAttribute('aria-expanded', String(!menu.hidden));
    botao.textContent = menu.hidden ? '☰ Menu' : '✕ Fechar';
  });
  const marcar = secao => {
    const atual = secao ? P + secao : location.pathname.replace(/^\/?/, '/').replace(/\/$/, '');
    const igual = a => { const h = a.getAttribute('href'); return h === atual || h === atual + '.html'; };
    links.forEach(a => a.setAttribute('aria-current', String(igual(a))));
    const ativo = [...faixa.children].find(igual);
    if (ativo) faixa.scrollLeft = ativo.offsetLeft - faixa.clientWidth / 2 + ativo.offsetWidth / 2;
  };
  linha.append(botao, faixa); barra.append(linha, menu);
  document.body.classList.add('gestao', 'com-barra');
  document.body.prepend(barra);
  window.addEventListener('editor-secao', e => marcar(e.detail));
  marcar(document.getElementById('dashboard') ? (location.hash.slice(1) || 'dashboard') : '');
};
