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
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function assistente() {
    const secao = el('section', 'ia'), topo = el('div', 'ia-topo'), nova = el('button', 'copiar', 'Nova conversa'), conversa = el('div', 'conversa'), vazio = el('div', 'ia-vazio'), atalhos = el('div', 'atalhos'), form = el('form', 'ia-caixa'), campo = el('textarea'), enviar = el('button', 'ia-enviar', '↑'), aviso = el('p', 'nota'), leitor = el('p', 'so-leitor');
    let mensagens = [], ocupado = false;
    nova.type = 'button'; enviar.type = 'submit'; enviar.setAttribute('aria-label', 'Enviar'); aviso.setAttribute('role', 'status'); leitor.setAttribute('aria-live', 'polite');
    campo.maxLength = 2000; campo.rows = 1; campo.placeholder = 'Peça um roteiro, uma legenda...'; campo.setAttribute('aria-label', 'Seu pedido para o assistente');
    const fim = () => { conversa.scrollTop = conversa.scrollHeight; };
    const ajustar = () => { campo.style.height = 'auto'; campo.style.height = Math.min(campo.scrollHeight, 140) + 'px'; };
    campo.oninput = ajustar;
    campo.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } };
    ATALHOS.forEach(([rotulo, pedido]) => { const b = el('button', 'copiar', rotulo); b.type = 'button'; b.onclick = () => { campo.value = pedido; ajustar(); if (pedido.endsWith(': ')) campo.focus(); else form.requestSubmit(); }; atalhos.append(b); });
    vazio.append(el('h3', '', 'O que vamos criar hoje?'), atalhos);
    conversa.append(vazio);
    nova.onclick = () => { if (ocupado) return; mensagens = []; conversa.replaceChildren(vazio); aviso.textContent = ''; campo.value = ''; ajustar(); };
    // enquanto a resposta não chega, o aviso vai mudando de etapa
    const pensando = () => {
      const d = el('div', 'pensa'), texto = el('span', '', 'Pensando'); d.setAttribute('aria-hidden', 'true'); d.append(el('i', '', '✦'), texto);
      const etapas = ['Pensando', 'Buscando ideias', 'Criando', 'Ajustando o texto', 'Quase pronto'];
      let n = 0; const t = setInterval(() => { n = Math.min(n + 1, etapas.length - 1); texto.textContent = etapas[n]; }, 1800);
      conversa.append(d); fim();
      return () => { clearInterval(t); d.remove(); };
    };
    // a resposta aparece aos poucos, como se estivesse sendo escrita
    const escrever = texto => new Promise(pronto => {
      const d = el('div', 'resposta'), p = el('p'); d.append(p); conversa.append(d);
      const acabar = () => { d.remove(); const f = copiavel(texto); f.className = 'resposta'; conversa.append(f); fim(); pronto(); };
      if (calmo) return acabar();
      let i = 0; const passo = Math.max(3, Math.ceil(texto.length / 150));
      const t = setInterval(() => {
        const perto = conversa.scrollHeight - conversa.scrollTop - conversa.clientHeight < 60;
        i += passo; p.textContent = texto.slice(0, i); if (perto) fim();
        if (i >= texto.length) { clearInterval(t); const topoAntes = conversa.scrollTop; acabar(); if (!perto) conversa.scrollTop = topoAntes; }
      }, 20);
    });
    form.onsubmit = async e => {
      e.preventDefault();
      const pedido = campo.value.trim();
      if (!pedido || ocupado) return;
      ocupado = true; enviar.disabled = nova.disabled = true; aviso.textContent = ''; leitor.textContent = 'Pensando';
      vazio.remove();
      const meu = el('div', 'meu', pedido); conversa.append(meu); mensagens.push({ role: 'user', content: pedido }); campo.value = ''; ajustar();
      const parar = pensando();
      try {
        const r = await fetch('/api/criador-assistente', { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ mensagens: mensagens.slice(-7) }) });
        const x = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(x.error);
        const texto = x.resposta.replace(/\*\*/g, '').replace(/^#{1,6}\s+/gm, '');
        mensagens.push({ role: 'assistant', content: texto }); parar(); await escrever(texto);
        leitor.textContent = texto;
        aviso.textContent = x.restam + ' pedidos restantes hoje.';
      } catch (erro) {
        parar(); mensagens.pop(); meu.remove(); if (!mensagens.length) conversa.append(vazio);
        campo.value = pedido; ajustar(); leitor.textContent = ''; aviso.textContent = erro instanceof TypeError ? 'Sem conexão. Tente de novo.' : erro.message || 'Não deu certo. Tente de novo.';
      }
      ocupado = false; enviar.disabled = nova.disabled = false;
    };
    topo.append(el('h2', '', 'Assistente de conteúdo'), nova);
    form.append(campo, enviar);
    secao.append(topo, conversa, aviso, form, leitor, el('p', 'ia-rodape', 'É uma IA e pode errar. Confira antes de publicar.'));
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
