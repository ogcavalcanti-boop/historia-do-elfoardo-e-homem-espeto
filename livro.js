/* Leitor dos lançamentos. Quem libera o texto é o servidor. */
(() => {
  'use strict';
  const host = document.getElementById('leitura');
  if (!host) return;
  const id = host.dataset.obra;
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const posicao = 'sc_cap_' + id;
  const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let letra = Number(ler('sc_letra')) || 1;

  async function token() {
    try {
      const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
      return (await c.auth.getSession()).data.session?.access_token;
    } catch { return null; }
  }
  (async () => {
    const t = await token();
    const r = await fetch('/api/livro?obra=' + id, { headers: t ? { Authorization: 'Bearer ' + t } : {}, cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (d.locked) {
      const capa = document.querySelector('.l-capa');
      if (capa && window.SeloCadeado) {
        const caixa = el('div', 'l-capa-caixa'); capa.before(caixa); caixa.append(capa, window.SeloCadeado());
        const ler = document.querySelector('a[href="#leitura"]'); if (ler) ler.style.setProperty('display', 'none', 'important');
      }
    }
    if (!r.ok) { host.replaceChildren(el('p', 'l-aviso', d.error || 'Não foi possível abrir o livro. Tente de novo.')); return; }

    const barra = el('div', 'l-barra'), sel = el('select'), menor = el('button', '', 'A−'), maior = el('button', '', 'A+');
    sel.setAttribute('aria-label', 'Capítulo'); menor.type = maior.type = 'button';
    d.chapters.forEach((c, i) => { const o = el('option', '', c.title); o.value = i; sel.append(o); });
    barra.append(sel, menor, maior);
    const folha = el('article', 'l-folha'), nav = el('div', 'l-nav'), volta = el('button', '', '← Anterior'), segue = el('button', '', 'Próximo →'), fim = el('div', 'l-fim');
    volta.type = segue.type = 'button'; nav.append(volta, segue);
    host.replaceChildren(barra, folha, nav, fim);
    const tamanho = p => { letra = Math.min(1.5, Math.max(.9, Math.round((letra + p) * 10) / 10)); folha.style.setProperty('--letra', letra); gravar('sc_letra', letra); };
    tamanho(0); menor.onclick = () => tamanho(-.1); maior.onclick = () => tamanho(.1);
    let atual = Math.min(Math.max(Number(ler(posicao)) || 0, 0), d.chapters.length - 1);
    function abrir(i, rolar) {
      atual = i; sel.value = i; gravar(posicao, i);
      const c = d.chapters[i];
      folha.replaceChildren(el('h2', '', c.title), ...c.text.split(/\n\s*\n/).map(p => el('p', '', p)));
      volta.disabled = i === 0; segue.disabled = i === d.chapters.length - 1;
      fim.replaceChildren();
      if (!d.full && i === d.chapters.length - 1) {
        const assinar = el('a', 'u-btn', 'Ver planos'); assinar.href = '/assinaturas.html';
        const entrar = el('a', 'u-btn ghost', 'Já assino: entrar'); entrar.href = '/?conta=entrar';
        const acoes = el('div', 'u-actions'); acoes.append(assinar, entrar);
        fim.append(el('p', '', 'Você leu a parte gratuita. Assine qualquer plano para continuar: são ' + d.total + ' partes no total.'), acoes);
      }
      if (rolar) barra.scrollIntoView({ behavior: 'smooth' });
    }
    sel.onchange = () => abrir(Number(sel.value), true);
    volta.onclick = () => abrir(atual - 1, true);
    segue.onclick = () => abrir(atual + 1, true);
    abrir(atual);
  })().catch(() => host.replaceChildren(el('p', 'l-aviso', 'Não foi possível abrir o livro. Tente de novo.')));
})();
