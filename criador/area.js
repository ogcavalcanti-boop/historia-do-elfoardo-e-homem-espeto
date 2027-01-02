/* Área do criador. O conteúdo vem do servidor, só para quem tem parceria ativa. */
(() => {
  'use strict';
  const host = document.getElementById('area');
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const btn = (x, href, c) => { const a = el('a', 'btn' + (c ? ' ' + c : ''), x); a.href = href; return a; };
  const marcar = sim => { try { sim ? localStorage.setItem('sc_criador', '1') : localStorage.removeItem('sc_criador'); } catch {} };
  async function token() {
    try {
      const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
      return (await c.auth.getSession()).data.session?.access_token;
    } catch { return null; }
  }
  const CAMPOS = [['nome', 'Como quer ser chamado', 40, 'Seu nome'], ['instagram', 'Instagram', 60, '@seuperfil'], ['tiktok', 'TikTok', 60, '@seuperfil'], ['youtube', 'YouTube', 100, '@seucanal'], ['link', 'Outro link', 200, 'https://'], ['cidade', 'Cidade', 60, ''], ['sobre', 'Sobre o seu conteúdo', 240, 'Que tipo de vídeo você faz']];
  function configuracoes(d, saudacao) {
    const abrir = el('button', 'btn vazio', '⚙ Configurações'); abrir.type = 'button'; abrir.setAttribute('aria-expanded', 'false');
    const form = el('form', 'config'); form.hidden = true;
    const entradas = CAMPOS.map(([id, rotulo, max, dica]) => {
      const l = el('label', '', rotulo), i = el(id === 'sobre' ? 'textarea' : 'input');
      i.name = id; i.maxLength = max; i.placeholder = dica; i.value = d.perfil?.[id] || '';
      if (id !== 'nome' && id !== 'sobre') { i.autocapitalize = 'off'; i.spellcheck = false; }
      l.append(i); form.append(l); return i;
    });
    const salvar = el('button', 'btn', 'Salvar'), aviso = el('p'); salvar.type = 'submit'; aviso.setAttribute('role', 'status');
    form.append(salvar, aviso);
    abrir.onclick = () => { form.hidden = !form.hidden; abrir.setAttribute('aria-expanded', String(!form.hidden)); };
    form.onsubmit = async e => {
      e.preventDefault(); salvar.disabled = true; aviso.textContent = 'Salvando...';
      try {
        const r = await fetch('/api/criador', { method: 'PUT', headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(entradas.map(i => [i.name, i.value]))) });
        const x = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(x.error);
        d.perfil = x.perfil; saudacao.textContent = 'Olá, ' + x.nome; aviso.textContent = 'Salvo.';
      } catch (erro) { aviso.textContent = erro.message || 'Não foi possível salvar. Tente de novo.'; }
      salvar.disabled = false;
    };
    return [abrir, form];
  }
  const UNIVERSOS = [
    ['Doze Segundos', '/capas/doze-segundos.jpg', '/universos/doze-segundos/#universo'],
    ['As Fitas de Konrad Weiss', '/capas/konrad-capa.jpg', '/universos/as-fitas-de-konrad-weiss/#universo']
  ];
  function desenhar(d) {
    const saudacao = el('h1', '', 'Olá, ' + d.nome), livros = el('div', 'livros');
    UNIVERSOS.forEach(([nome, capa, pagina]) => {
      const card = el('article', 'livro'), img = el('img'); img.src = capa; img.alt = 'Capa de ' + nome;
      const texto = el('div'); texto.append(el('h3', '', nome), btn('Abrir o universo', pagina));
      card.append(img, texto); livros.append(card);
    });
    host.replaceChildren(el('span', 'selo', 'Criador parceiro'), saudacao, ...configuracoes(d, saudacao), el('h2', '', 'Universos'), livros);
  }
  (async () => {
    const t = await token();
    const r = await fetch('/api/criador', { headers: t ? { Authorization: 'Bearer ' + t } : {}, cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { marcar(true); return desenhar(d); }
    if (r.status !== 401 && r.status !== 403) throw new Error();
    marcar(false);
    host.replaceChildren(el('h1', '', 'Área do criador'), el('p', '', d.logado ? 'Sua conta ainda não tem um código de parceria. Ative o código em Meu perfil.' : 'Entre na sua conta para abrir a área do criador.'),
      d.logado ? btn('Ativar meu código', '/perfil.html#codigo') : btn('Entrar', '/?conta=entrar'));
  })().catch(() => host.replaceChildren(el('p', '', 'Não foi possível abrir sua área. Atualize a página.')));
})();
