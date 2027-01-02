/* Área do assinante. Mostra o que cada plano libera; quem libera o texto é o servidor. */
(() => {
  'use strict';
  const host = document.getElementById('area');
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const btn = (x, href, c) => { const a = el('a', 'btn' + (c ? ' ' + c : ''), x); a.href = href; return a; };
  const LIVROS = [
    ['Doze Segundos', '/capas/doze-segundos.jpg', '/universos/doze-segundos/'],
    ['As Fitas de Konrad Weiss', '/capas/konrad-capa.jpg', '/universos/as-fitas-de-konrad-weiss/']
  ];
  async function token() {
    try {
      const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
      return (await c.auth.getSession()).data.session?.access_token;
    } catch { return null; }
  }
  const marcarCriador = sim => { try { sim ? localStorage.setItem('sc_criador', '1') : localStorage.removeItem('sc_criador'); } catch {} };
  function desenhar(d) {
    const topo = d.nivel
      ? [el('span', 'selo', 'Plano ' + d.plano), el('h1', '', 'Sua área de assinante')]
      : [el('h1', '', 'Leia antes de todo mundo'), el('p', '', d.logado ? 'Sua conta ainda não tem uma assinatura ativa.' : 'Entre na sua conta para abrir sua área, ou escolha um plano.')];
    if (!d.nivel) {
      topo.push(btn('Ver planos', '/assinaturas.html'));
      if (!d.logado) topo.push(btn('Já assino: entrar', '/?conta=entrar', 'vazio'));
    }
    marcarCriador(d.criador);
    if (d.criador) topo.push(btn('Área do criador', '/criador/', 'vazio'));
    const livros = el('div', 'livros');
    LIVROS.forEach(([nome, capa, pagina]) => {
      const doze = nome.includes('Doze'), parceria = d.criador && (doze || nome.includes('Konrad'));
      const antecipado = d.antecipado || (doze && d.nivel >= 1);
      const liberado = antecipado || d.aberto || parceria;
      const card = el('article', 'livro' + (liberado ? '' : ' fechado'));
      const img = el('img'); img.src = capa; img.alt = 'Capa de ' + nome;
      const texto = el('div'); texto.append(el('h3', '', nome));
      // Doze com acesso ao universo: um botão só, a leitura fica lá dentro
      if (doze && (d.nivel >= 1 || d.criador)) texto.append(el('p', '', d.aberto ? 'Livro completo.' : 'Acesso antecipado: completo.'), btn('Abrir o universo', pagina + '#universo'));
      else if (parceria && !antecipado) texto.append(el('p', '', 'Liberado pela sua parceria: completo.'), btn('Ler agora', pagina + '#leitura'));
      else if (antecipado) texto.append(el('p', '', d.aberto ? 'Livro completo.' : 'Acesso antecipado: completo.'), btn('Ler agora', pagina + '#leitura'));
      else if (d.aberto) texto.append(el('p', '', d.nivel ? 'Livro completo no seu plano.' : 'Uma parte é gratuita.'), btn('Abrir', pagina));
      else texto.append(el('p', '', doze ? 'Já liberado para assinantes. Para os demais, abre em 5 de janeiro.' : 'Antecipado no Plus e no Premium. Para os demais, abre em 5 de janeiro.'), btn('Conhecer', pagina, 'vazio'));
      card.append(img, texto); livros.append(card);
    });
    const lista = el('ul');
    [['Elfoardo & Homem Espeto', 'Leitura gratuita e completa', 0],
     ['Lançamentos completos', 'Essencial, Plus e Premium', 1],
     ['Lançamentos antecipados', 'Plus e Premium', 2],
     ['Bastidores e materiais extras', 'Plus e Premium · em preparação', 2],
     ['Materiais e bônus especiais', 'Premium · em preparação', 3]
    ].forEach(([nome, quem, minimo]) => {
      const li = el('li', d.nivel >= minimo ? '' : 'nao');
      li.append(el('b', '', (d.nivel >= minimo ? '✓ ' : '🔒 ') + nome), el('span', '', quem));
      lista.append(li);
    });
    const partes = [...topo, el('h2', '', d.antecipado && !d.aberto ? 'Antes do lançamento' : 'Lançamentos'), livros, el('h2', '', 'Seus benefícios'), lista];
    if (d.nivel === 1) partes.push(el('p', '', 'Quer ler antes? Escolha o Plus quando o seu período atual terminar, ou fale com a gente.'));
    host.replaceChildren(...partes);
  }
  (async () => {
    const t = await token();
    const r = await fetch('/api/assinante', { headers: t ? { Authorization: 'Bearer ' + t } : {}, cache: 'no-store' });
    if (!r.ok) throw new Error();
    desenhar(await r.json());
  })().catch(() => host.replaceChildren(el('p', '', 'Não foi possível abrir sua área. Atualize a página.')));
})();
