/* Menu por áreas e tela de números da Central de Gestão.
   Usa as mesmas seções, formulários e permissões que o painel já tinha. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const editor = byId('editor');
  if (!editor) return;

  const AREAS = [
    { name: 'Painel', views: [{ name: 'Resumo', ids: ['dashboard'] }] },
    { name: 'Números', views: [{ name: 'Acessos e assinaturas', ids: ['numeros'] }] },
    { name: 'Obras', views: [
        { name: 'Catálogo e lançamentos', ids: ['catalogo'] },
        { name: 'Antes Que Você Fosse Embora', ids: ['romance', 'livro'] },
        { name: 'A Menina do Outro Lado', ids: ['suspense-universe', 'suspense'] }],
      links: [['HQs de Taboas City', '/admin.html'], ['As Fitas de Konrad Weiss', '/admin-konrad.html'], ['Doze Segundos', '/admin-doze.html'], ['Moderar comentários', '/admin-resenhas.html']] },
    { name: 'Aparência', views: [
        { name: 'Capas e destaques', ids: ['destaque-livro', 'capas', 'suspense-feature'] },
        { name: 'Imagens de abertura', ids: ['visual'] },
        { name: 'Cores e fontes', ids: ['cores'] }] },
    { name: 'Leitores', views: [
        { name: 'Criadores parceiros', ids: ['criadores'] },
        { name: 'Selos de leitor', ids: ['selos'] }],
      links: [['Planos e assinaturas', '/admin-assinaturas.html']] }
  ];
  const ALL = AREAS.flatMap(a => a.views.flatMap(v => v.ids));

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
    tabs.replaceChildren();
    if (area.views.length > 1 || area.links) {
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
  activateEditorSection = id => {
    area = AREAS.find(a => a.views.some(v => v.ids.includes(id))) || AREAS[0];
    view = area.views.find(v => v.ids.includes(id)) || area.views[0];
    paint();
  };
  activateEditorSection('dashboard');
})();
