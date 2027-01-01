/* Comentários do público. Todo texto é inserido como texto puro. */
(() => {
  'use strict';
  const footer = document.querySelector('body > footer');
  const antes = document.getElementById('editora') || footer;
  if (!antes) return;
  const ALVOS = { site: 'O site', elfoardo: 'Elfoardo & Homem Espeto', antes: 'Antes Que Você Fosse Embora', menina: 'A Menina do Outro Lado', doze: 'Doze Segundos', konrad: 'As Fitas de Konrad Weiss' };
  const p = location.pathname;
  const daPagina = p.includes('taboas-city') ? 'elfoardo' : p.includes('antes-que') ? 'antes' : p.includes('a-menina') ? 'menina' : p.includes('doze-segundos') ? 'doze' : p.includes('konrad') ? 'konrad' : '';
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const foto = (url, nome) => {
    const a = el('span', 'rs-foto', (nome || '?').trim().charAt(0).toUpperCase());
    if (url) { const i = el('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.remove(); i.src = url; a.append(i); }
    return a;
  };
  const sec = el('section', 'rs'); sec.id = 'resenhas';
  const box = el('div', 'rs-box'), titulo = el('h2', '', 'Comentários');
  const form = el('form', 'rs-form'), lista = el('div', 'rs-lista'), mais = el('button', 'rs-mais');
  const minha = foto('', '?'), campo = el('div', 'rs-campo'), texto = el('textarea'), acoes = el('div', 'rs-acoes');
  texto.rows = 1; texto.maxLength = 1000; texto.placeholder = 'Adicione um comentário...'; texto.setAttribute('aria-label', 'Seu comentário');
  const alvo = el('select'); alvo.setAttribute('aria-label', 'Sobre o quê'); Object.entries(ALVOS).forEach(([v, n]) => { const o = el('option', '', 'Sobre: ' + n); o.value = v; alvo.append(o); }); alvo.value = daPagina || 'site';
  const enviar = el('button', 'rs-btn', 'Comentar'); enviar.type = 'submit'; enviar.disabled = true;
  const msg = el('p', 'rs-msg'); msg.setAttribute('role', 'status');
  acoes.append(alvo, enviar); campo.append(texto, acoes, msg); form.append(minha, campo);
  mais.type = 'button'; mais.hidden = true;
  box.append(titulo, form, lista, mais); sec.append(box); antes.before(sec);
  let todos = [], aberto = false;

  function quando(data) {
    const s = (Date.now() - new Date(data)) / 1000;
    if (s < 60) return 'agora';
    if (s < 3600) return 'há ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'há ' + Math.floor(s / 3600) + ' h';
    return new Date(data).toLocaleDateString('pt-BR');
  }
  function cartao(c) {
    const item = el('article', 'rs-item'), corpo = el('div', 'rs-corpo'), topo = el('div', 'rs-topo');
    topo.append(el('strong', '', c.name), el('span', '', quando(c.date) + (daPagina ? '' : ' · ' + (ALVOS[c.alvo] || ''))));
    const t = el('p', 'rs-texto', c.text); corpo.append(topo, t);
    if (c.text.length > 220 || c.text.split('\n').length > 4) {
      t.classList.add('curto');
      const b = el('button', 'rs-ler', 'Ler mais'); b.type = 'button';
      b.addEventListener('click', () => { b.textContent = t.classList.toggle('curto') ? 'Ler mais' : 'Ler menos'; });
      corpo.append(b);
    }
    item.append(foto(c.photo, c.name), corpo);
    return item;
  }
  function mostrar() {
    const itens = todos.filter(c => !daPagina || c.alvo === daPagina);
    titulo.textContent = itens.length ? itens.length + (itens.length === 1 ? ' comentário' : ' comentários') : 'Comentários';
    lista.replaceChildren(...(aberto ? itens : itens.slice(0, 2)).map(cartao));
    if (!itens.length) lista.append(el('p', 'rs-msg', 'Ainda não há comentários. Escreva o primeiro.'));
    mais.hidden = itens.length <= 2;
    mais.textContent = aberto ? 'Mostrar menos' : 'Ler mais comentários (' + (itens.length - 2) + ')';
  }
  mais.addEventListener('click', () => { aberto = !aberto; mostrar(); });
  mostrar();
  fetch('/api/reviews').then(r => r.json()).then(d => { if (Array.isArray(d.comments)) todos = d.comments; mostrar(); }).catch(() => {});

  const carregar = src => new Promise((ok, erro) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.append(s); });
  let cliente;
  async function conta() {
    if (!window.supabase) await carregar('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    if (!window.SELO_AUTH_CONFIG) await carregar('/auth-config.js');
    cliente = cliente || window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
    return (await cliente.auth.getSession()).data.session;
  }
  function pedirLogin() {
    const entrar = el('a', 'rs-ler', 'Entrar ou criar conta'); entrar.href = '/?conta=entrar';
    const botao = document.getElementById('accountBtn');
    if (botao) entrar.addEventListener('click', e => { e.preventDefault(); botao.click(); });
    msg.replaceChildren('Para comentar, é preciso entrar. ', entrar);
  }
  let preparado = false;
  async function preparar() {
    if (preparado) return;
    preparado = true;
    try {
      const sessao = await conta();
      if (!sessao) { preparado = false; return pedirLogin(); }
      msg.textContent = '';
      const u = sessao.user;
      const r = await cliente.from('reader_profiles').select('display_name,avatar_url').eq('id', u.id).maybeSingle().then(x => x.data, () => null);
      const nova = foto(r?.avatar_url, r?.display_name || u.user_metadata?.full_name || u.user_metadata?.name || u.email);
      minha.replaceChildren(...nova.childNodes);
    } catch { preparado = false; }
  }
  texto.addEventListener('focus', () => { form.classList.add('ativo'); preparar(); });
  texto.addEventListener('input', () => { enviar.disabled = !texto.value.trim(); texto.style.height = 'auto'; texto.style.height = texto.scrollHeight + 'px'; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!texto.value.trim()) return;
    enviar.disabled = true; msg.textContent = 'Publicando...';
    try {
      const sessao = await conta();
      if (!sessao) { pedirLogin(); enviar.disabled = false; return; }
      const r = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessao.access_token }, body: JSON.stringify({ alvo: alvo.value, text: texto.value }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Não foi possível publicar.');
      todos.unshift(d.comment); texto.value = ''; texto.style.height = 'auto'; msg.textContent = ''; mostrar();
    } catch (erro) { msg.textContent = erro.message; enviar.disabled = false; }
  });
})();
