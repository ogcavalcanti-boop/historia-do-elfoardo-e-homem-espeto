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
  function copiavel(texto) {
    const b = el('button', 'copiar', 'Copiar'); b.type = 'button';
    b.onclick = async () => { try { await navigator.clipboard.writeText(texto); b.textContent = 'Copiado'; } catch { b.textContent = 'Segure o texto'; } };
    const caixa = el('div', 'bloco'); caixa.append(el('p', '', texto), b); return caixa;
  }
  const lista = itens => { const u = el('ul', 'lista'); itens.forEach(i => { const li = el('li'); if (Array.isArray(i)) li.append(el('b', '', i[0]), document.createTextNode(i[1])); else li.textContent = i; u.append(li); }); return u; };
  // assistente de conteúdo: a conversa fica só nesta página
  const ATALHOS = [
    ['Ideias da semana', 'Me dê três ideias de vídeo diferentes entre si para esta semana, sobre As Fitas de Konrad Weiss.'],
    ['Roteiro de 20 s', 'Escreva um roteiro de 20 segundos sobre As Fitas de Konrad Weiss, com imagem, fala e texto na tela.'],
    ['Legenda', 'Escreva três opções de legenda para um vídeo sobre As Fitas de Konrad Weiss.'],
    ['Avaliar meu texto', 'Avalie este gancho ou legenda e reescreva melhor: ']
  ];
  function assistente() {
    const secao = el('section', 'ia'), conversa = el('div', 'conversa'), atalhos = el('div', 'atalhos'), form = el('form'), campo = el('textarea'), enviar = el('button', 'btn', 'Enviar'), nova = el('button', 'btn vazio', 'Nova conversa'), aviso = el('p', 'nota');
    let mensagens = [], ocupado = false;
    conversa.setAttribute('aria-live', 'polite');
    campo.maxLength = 2000; campo.placeholder = 'Ex.: um roteiro sem mostrar o rosto'; campo.setAttribute('aria-label', 'Seu pedido para o assistente');
    enviar.type = 'submit'; nova.type = 'button'; aviso.setAttribute('role', 'status');
    const balao = (quem, texto) => {
      const d = quem === 'assistant' ? copiavel(texto) : el('div', 'meu', texto);
      conversa.append(d); d.scrollIntoView({ block: 'nearest' }); return d;
    };
    ATALHOS.forEach(([rotulo, pedido]) => { const b = el('button', 'copiar', rotulo); b.type = 'button'; b.onclick = () => { campo.value = pedido; if (pedido.endsWith(': ')) campo.focus(); else form.requestSubmit(); }; atalhos.append(b); });
    nova.onclick = () => { if (ocupado) return; mensagens = []; conversa.replaceChildren(); aviso.textContent = ''; campo.value = ''; };
    form.onsubmit = async e => {
      e.preventDefault();
      const pedido = campo.value.trim();
      if (!pedido || ocupado) return;
      ocupado = true; enviar.disabled = true; aviso.textContent = 'Escrevendo, pode levar alguns segundos...';
      mensagens.push({ role: 'user', content: pedido }); const meu = balao('user', pedido); campo.value = '';
      try {
        const r = await fetch('/api/criador-assistente', { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ mensagens: mensagens.slice(-7) }) });
        const x = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(x.error);
        const texto = x.resposta.replace(/\*\*/g, '').replace(/^#{1,6}\s+/gm, '');
        mensagens.push({ role: 'assistant', content: texto }); balao('assistant', texto);
        aviso.textContent = x.restam + ' pedidos restantes hoje.';
      } catch (erro) { mensagens.pop(); meu.remove(); campo.value = pedido; aviso.textContent = erro.message || 'Sem conexão. Tente de novo.'; }
      ocupado = false; enviar.disabled = false;
    };
    form.append(campo, enviar, nova);
    secao.append(el('h2', '', 'Assistente de conteúdo'), el('p', '', 'Peça ideias, roteiros, ganchos e legendas. É uma IA: confira antes de publicar.'), atalhos, conversa, form, aviso);
    return secao;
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
    const baixar = btn('Baixar a capa', d.obra.capa, 'vazio'); baixar.download = 'konrad-weiss-capa.jpg';
    host.replaceChildren(el('span', 'selo', 'Criador parceiro'), saudacao, ...configuracoes(d, saudacao), assistente(),
      el('h2', '', 'Universos'), livros, btn('Ler o Konrad', d.obra.pagina), btn('Ler Doze Segundos', '/universos/doze-segundos/#leitura'), baixar,
      el('h2', '', 'Sinopse'), copiavel(d.obra.sinopse),
      el('h2', '', 'Ganchos para o começo do vídeo'), ...d.ganchos.map(copiavel),
      el('h2', '', 'Três roteiros'), lista(d.roteiros),
      el('h2', '', 'Legendas prontas'), ...d.legendas.map(copiavel),
      el('h2', '', 'Para alcançar mais gente'), lista(d.desempenho),
      el('h2', '', 'Regras da parceria'), lista(d.regras));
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
