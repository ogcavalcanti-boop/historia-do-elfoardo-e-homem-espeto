/* Menu por áreas e tela de números da Central de Gestão.
   Usa as mesmas seções, formulários e permissões que o painel já tinha. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const editor = byId('editor');
  if (!editor) return;

  const AREAS = [
    { name: 'Início', views: [{ name: 'Resumo', ids: ['dashboard'] }] },
    { name: 'Livros', views: [
        { name: 'Todos os livros', ids: ['estante'] },
        { name: 'Catálogo do site', ids: ['catalogo'] }],
      ocultas: [
        { name: 'Antes · Texto', ids: ['livro'] }, { name: 'Antes · Universo', ids: ['romance'] }, { name: 'Antes · Capa', ids: ['destaque-livro'] },
        { name: 'Menina · Texto', ids: ['suspense'] }, { name: 'Menina · Universo', ids: ['suspense-universe'] }, { name: 'Menina · Capa', ids: ['suspense-feature'] }] },
    { name: 'Leitores', views: [{ name: 'Selos de leitor', ids: ['selos'] }], links: [['Comentários', '/admin-resenhas.html']] },
    { name: 'Site', views: [
        { name: 'Capas da página inicial', ids: ['capas'] },
        { name: 'Imagens de abertura', ids: ['visual'] },
        { name: 'Cores e fontes', ids: ['cores'] }] },
    { name: 'Vendas', views: [
        { name: 'Números', ids: ['numeros'] },
        { name: 'Criadores parceiros', ids: ['criadores'] }],
      links: [['Planos e preços', '/admin-assinaturas.html']] }
  ];
  const ALL = AREAS.flatMap(a => a.views.concat(a.ocultas || []).flatMap(v => v.ids));
  const ANTES_DO_DIA = Date.now() < Date.parse('2027-01-05T00:00:00-03:00');
  const novo = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const acao = (texto, alvo) => {
    const n = novo(alvo.startsWith('/') ? 'a' : 'button', 'g-acao', texto);
    if (alvo.startsWith('/')) n.href = alvo; else { n.type = 'button'; n.addEventListener('click', () => activateEditorSection(alvo)); }
    return n;
  };

  // Estante: todos os livros no mesmo formato. A HQ fica sempre por último.
  const lancamento = ANTES_DO_DIA ? ['Abre em 5/1', 'aguarda'] : ['Publicado', 'ok'];
  const LIVROS = [
    ['Antes Que Você Fosse Embora', '/capas/antes-frente.webp', 'No site', 'ok', '/universos/antes-que-voce-fosse-embora/', [['Texto', 'livro'], ['Universo', 'romance'], ['Capa', 'destaque-livro']]],
    ['A Menina do Outro Lado', '/capas/menina-frente.jpg', 'No site', 'ok', '/universos/a-menina-do-outro-lado/', [['Texto', 'suspense'], ['Universo', 'suspense-universe'], ['Capa', 'suspense-feature']]],
    ['Doze Segundos', '/capas/doze-segundos.jpg', ...lancamento, '/universos/doze-segundos/', [['Texto', '/admin-doze.html']]],
    ['As Fitas de Konrad Weiss', '/capas/konrad-capa.jpg', ...lancamento, '/universos/as-fitas-de-konrad-weiss/', [['Texto e universo', '/admin-konrad.html']]],
    ['Elfoardo & Homem Espeto', '/api/comic-image/8aa7d5a0-0882-4963-9d9b-d2d2810d1e6a', 'No site', 'ok', '/universos/taboas-city/', [['Capas e páginas', '/admin.html']]]
  ];
  const estante = novo('section', 'panel'); estante.id = 'estante'; estante.hidden = true;
  estante.append(novo('h2', '', 'Livros'));
  LIVROS.forEach(([titulo, capa, status, tom, pagina, acoes]) => {
    const card = novo('article', 'g-livro'), img = novo('img'), corpo = novo('div'), linha = novo('div', 'g-acoes');
    img.src = capa; img.alt = ''; img.loading = 'lazy';
    acoes.forEach(([t, alvo]) => linha.append(acao(t, alvo)));
    linha.append(acao('Ver no site', pagina));
    const copiar = novo('button', 'g-acao', 'Copiar link'); copiar.type = 'button';
    copiar.addEventListener('click', () => navigator.clipboard.writeText(location.origin + pagina).then(() => { copiar.textContent = 'Link copiado'; setTimeout(() => copiar.textContent = 'Copiar link', 1800); }));
    linha.append(copiar);
    corpo.append(novo('h3', '', titulo), novo('span', 'g-status ' + tom, status), linha);
    card.append(img, corpo); estante.append(card);
  });
  byId('dashboard').after(estante);

  // Início: o que importa hoje.
  const hoje = novo('div', 'g-hoje');
  const dias = Math.ceil((Date.parse('2027-01-05T00:00:00-03:00') - Date.now()) / 864e5);
  const proximo = novo('div', 'g-card');
  proximo.append(novo('strong', '', ANTES_DO_DIA ? dias + (dias === 1 ? ' dia' : ' dias') : 'No ar'), novo('span', '', ANTES_DO_DIA ? 'para Doze Segundos e Konrad Weiss' : 'Doze Segundos e Konrad Weiss'));
  const comentarios = novo('a', 'g-card'); comentarios.href = '/admin-resenhas.html';
  const total = novo('strong', '', '…'); comentarios.append(total, novo('span', '', 'comentários no site'));
  fetch('/api/reviews').then(r => r.ok ? r.json() : null).then(d => total.textContent = d && d.items ? d.items.length : '—').catch(() => total.textContent = '—');
  hoje.append(proximo, comentarios);
  const atalhos = novo('div', 'g-acoes');
  [['Escrever Doze Segundos', '/admin-doze.html'], ['Escrever Konrad Weiss', '/admin-konrad.html'], ['Todos os livros', 'estante'], ['Números', 'numeros']].forEach(([t, alvo]) => atalhos.append(acao(t, alvo)));
  byId('dashboard').replaceChildren(novo('h2', '', 'Hoje'), hoje, atalhos, ...[...byId('dashboard').children].map(n => { n.hidden = true; return n; }));

  // Criadores parceiros mexem em assinaturas: só abrem com a senha.
  const trava = novo('form', 'g-trava');
  const campo = novo('input'); campo.type = 'password'; campo.autocomplete = 'current-password'; campo.placeholder = 'Senha da área de assinaturas'; campo.setAttribute('aria-label', campo.placeholder);
  const abrir = novo('button', 'btn', 'Liberar'), aviso = novo('p');
  trava.append(novo('p', '', 'Os códigos dão acesso de assinante. Digite a senha para ver e alterar.'), campo, abrir, aviso);
  byId('criadores').prepend(trava);
  trava.addEventListener('submit', async e => {
    e.preventDefault(); aviso.textContent = 'Verificando...';
    if (await window.EditorSessao.liberar(campo.value)) { campo.value = ''; await loadCreatorCodes(); mostrarTrava(); aviso.textContent = ''; }
    else aviso.textContent = 'Senha incorreta.';
  });
  function mostrarTrava() {
    const livre = !!(window.EditorSessao && window.EditorSessao.liberado());
    trava.hidden = livre;
    [...byId('criadores').children].forEach(n => { if (n !== trava && n.tagName !== 'H2') n.style.display = livre ? '' : 'none'; });
  }

  // Tela de números.
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = 'numeros';
  panel.hidden = true;
  panel.innerHTML = '<h2>Acessos e assinaturas</h2><div id="numerosCorpo" aria-live="polite"><p>Carregando…</p></div>';
  byId('dashboard').after(panel);

  const card = (value, label) => '<div class="g-card"><strong>' + Number(value || 0).toLocaleString('pt-BR') + '</strong><span>' + label + '</span></div>';
  async function loadNumbers() {
    const host = byId('numerosCorpo');
    try {
      const d = await api('/api/admin/stats', { cache: 'no-store' });
      const visits = d.visits
        ? '<div class="g-grid">' + card(d.visits.visits, 'visitas em 30 dias') + card(d.visits.views, 'páginas vistas em 30 dias') + '</div>'
        : '<p>As visitas são contadas pelo Cloudflare. <a class="g-link" href="https://dash.cloudflare.com/?to=/:account/web-analytics" target="_blank" rel="noopener">Abrir o relatório de visitas ↗</a></p>';
      host.innerHTML = '<h3>Visitas</h3>' + visits +
        '<h3>Tentativas de pagamento</h3><div class="g-grid">' +
        card(d.attempts.total, 'checkouts abertos') + card(d.attempts.people, 'contas diferentes') + card(d.attempts.last30, 'nos últimos 30 dias') +
        card(d.attempts.pix, 'escolheram Pix') + card(d.attempts.card, 'escolheram cartão') + '</div>' +
        '<h3>Assinaturas</h3><div class="g-grid">' + card(d.subscribers, 'assinantes ativos') + card(d.payments, 'pagamentos registrados') + '</div>' +
        '<p>“Checkout aberto” é quem clicou para pagar, tendo concluído ou não. Os valores e o dinheiro recebido continuam no painel do Asaas.' +
        (d.partial ? ' Alguns totais por tipo consideram só os primeiros 400 registros.' : '') + '</p>';
    } catch (error) {
      host.textContent = error.message || 'Não foi possível carregar os números.';
    }
  }

  const areas = document.createElement('nav');
  areas.className = 'g-areas';
  areas.setAttribute('aria-label', 'Áreas de gestão');
  const tabs = document.createElement('div');
  tabs.className = 'g-tabs';
  editor.prepend(areas, tabs);

  let area = AREAS[0], view = area.views[0];
  function paint() {
    ALL.forEach(id => { const s = byId(id); if (s) s.hidden = !view.ids.includes(id); });
    [...areas.children].forEach((b, i) => b.setAttribute('aria-current', String(AREAS[i] === area)));
    mostrarTrava();
    window.dispatchEvent(new CustomEvent('editor-secao', { detail: view.ids[0] }));
    window.scrollTo(0, 0);
    tabs.replaceChildren();
    const dentro = (area.ocultas || []).includes(view);
    if (dentro) {
      const v = document.createElement('button'); v.type = 'button'; v.textContent = '← Todos os livros';
      v.addEventListener('click', () => { view = area.views[0]; paint(); });
      const t = document.createElement('strong'); t.textContent = view.name; tabs.append(v, t);
    } else if (area.views.length > 1 || area.links) {
      area.views.forEach(v => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = v.name;
        b.setAttribute('aria-current', String(v === view));
        b.addEventListener('click', () => { view = v; paint(); });
        tabs.append(b);
      });
      (area.links || []).forEach(([name, href]) => {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = name + ' ↗';
        tabs.append(a);
      });
    }
    if (view.ids.includes('numeros')) loadNumbers();
  }
  AREAS.forEach(a => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.name;
    b.addEventListener('click', () => { area = a; view = a.views[0]; paint(); });
    areas.append(b);
  });

  // Atalhos e o login/logout do painel continuam chamando esta função pelo nome antigo.
  const tem = (v, id) => v.ids.includes(id);
  activateEditorSection = id => {
    area = AREAS.find(a => a.views.concat(a.ocultas || []).some(v => tem(v, id))) || AREAS[0];
    view = area.views.concat(area.ocultas || []).find(v => tem(v, id)) || area.views[0];
    paint();
  };
  // A barra das outras páginas do editor chega aqui por #livros, #site etc.
  const destino = () => { const h = location.hash.slice(1); return ({ livros: 'estante', leitores: 'selos', site: 'capas', vendas: 'numeros' })[h] || (ALL.includes(h) ? h : 'dashboard'); };
  const abrirDestino = () => activateEditorSection(destino());
  window.addEventListener('editor-aberto', () => setTimeout(abrirDestino, 0));
  window.addEventListener('hashchange', abrirDestino);
  abrirDestino();
})();
