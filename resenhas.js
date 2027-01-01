/* Resenhas do público, antes do rodapé. Todo texto é inserido como texto puro. */
(() => {
  'use strict';
  const footer = document.querySelector('body > footer');
  if (!footer) return;
  const ALVOS = { site: 'O site', elfoardo: 'Elfoardo & Homem Espeto', antes: 'Antes Que Você Fosse Embora', menina: 'A Menina do Outro Lado' };
  const p = location.pathname;
  const daPagina = p.includes('taboas-city') ? 'elfoardo' : p.includes('antes-que') ? 'antes' : p.includes('a-menina') ? 'menina' : '';
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const sec = el('section', 'rs'); sec.id = 'resenhas';
  const box = el('div', 'rs-box');
  box.append(el('small', '', 'Quem leu, comenta'), el('h2', '', 'Resenhas'));
  const filtros = el('div', 'rs-filtros'), lista = el('div', 'rs-lista'), area = el('div', 'rs-area');
  box.append(filtros, lista, area); sec.append(box); footer.before(sec);
  let todas = [], filtro = daPagina;

  function mostrar() {
    filtros.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.a === filtro)));
    const itens = todas.filter(r => !filtro || r.alvo === filtro).slice(0, 12);
    lista.replaceChildren(...itens.map(r => {
      const card = el('article', 'rs-card');
      const notas = el('div', 'rs-notas', '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars)); notas.setAttribute('aria-label', r.stars + ' de 5');
      card.append(notas, el('p', '', r.text), el('strong', '', r.name), el('span', '', (ALVOS[r.alvo] || '') + ' · ' + new Date(r.date).toLocaleDateString('pt-BR')));
      return card;
    }));
    if (!itens.length) lista.append(el('p', 'rs-vazio', 'Ainda não há resenhas aqui. A primeira pode ser a sua.'));
  }
  [['', 'Todas'], ...Object.entries(ALVOS)].forEach(([a, nome]) => {
    const b = el('button', '', nome); b.type = 'button'; b.dataset.a = a;
    b.addEventListener('click', () => { filtro = a; mostrar(); }); filtros.append(b);
  });
  mostrar();
  fetch('/api/reviews').then(r => r.json()).then(d => { todas = Array.isArray(d.reviews) ? d.reviews : []; mostrar(); }).catch(() => {});

  const carregar = src => new Promise((ok, erro) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.append(s); });
  let cliente;
  async function conta() {
    if (!window.supabase) await carregar('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    if (!window.SELO_AUTH_CONFIG) await carregar('/auth-config.js');
    cliente = cliente || window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
    return (await cliente.auth.getSession()).data.session;
  }

  const abrir = el('button', 'rs-btn', 'Escrever resenha'); abrir.type = 'button'; area.append(abrir);
  abrir.addEventListener('click', async () => {
    abrir.disabled = true;
    let sessao; try { sessao = await conta(); } catch { abrir.disabled = false; area.append(el('p', 'rs-msg', 'Não foi possível carregar as contas. Tente de novo.')); return; }
    if (!sessao) {
      const entrar = el('a', 'rs-btn', 'Entrar para comentar'); entrar.href = '/?conta=entrar';
      const botao = document.getElementById('accountBtn');
      if (botao) entrar.addEventListener('click', e => { e.preventDefault(); botao.click(); area.replaceChildren(abrir); abrir.disabled = false; });
      area.replaceChildren(el('p', 'rs-msg', 'Para evitar spam, é preciso entrar na sua conta. Depois volte aqui.'), entrar);
      return;
    }
    const form = el('form', 'rs-form');
    const campo = (rotulo, node) => { const l = el('label', '', rotulo); l.append(node); return l; };
    const alvo = el('select'); Object.entries(ALVOS).forEach(([v, n]) => { const o = el('option', '', n); o.value = v; alvo.append(o); }); alvo.value = filtro || 'site';
    const nota = el('select'); ['5', '4', '3', '2', '1'].forEach(v => { const o = el('option', '', '★'.repeat(+v) + '☆'.repeat(5 - v)); o.value = v; nota.append(o); });
    const nome = el('input'); nome.required = true; nome.minLength = 2; nome.maxLength = 40;
    nome.value = (sessao.user.user_metadata?.full_name || sessao.user.user_metadata?.name || '').slice(0, 40);
    const texto = el('textarea'); texto.required = true; texto.minLength = 10; texto.maxLength = 600; texto.rows = 5;
    const enviar = el('button', 'rs-btn', 'Enviar'); enviar.type = 'submit';
    const msg = el('p', 'rs-msg'); msg.setAttribute('role', 'status');
    form.append(campo('Sobre', alvo), campo('Sua nota', nota), campo('Nome que vai aparecer', nome), campo('Comentário', texto), enviar, msg);
    area.replaceChildren(form);
    form.addEventListener('submit', async e => {
      e.preventDefault(); enviar.disabled = true; msg.textContent = 'Enviando...';
      try {
        const atual = await conta();
        const r = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + atual?.access_token }, body: JSON.stringify({ alvo: alvo.value, stars: +nota.value, name: nome.value, text: texto.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Não foi possível enviar.');
        area.replaceChildren(el('p', 'rs-msg', 'Recebemos sua resenha. Ela aparece aqui depois da aprovação. Obrigado!'));
      } catch (erro) { msg.textContent = erro.message; enviar.disabled = false; }
    });
  });
})();
