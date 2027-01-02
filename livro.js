/* Leitura dos lançamentos. Quem libera o texto é o servidor. */
(() => {
  'use strict';
  const host = document.getElementById('leitura');
  if (!host) return;
  const id = host.dataset.obra;

  async function token() {
    try {
      const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
      return (await c.auth.getSession()).data.session?.access_token;
    } catch { return null; }
  }
  const pedido = (async () => {
    const t = await token();
    const r = await fetch('/api/livro?obra=' + id, { headers: t ? { Authorization: 'Bearer ' + t } : {}, cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (d.locked) {
      const capa = document.querySelector('.l-capa');
      if (capa && window.SeloCadeado) {
        const caixa = document.createElement('div'); caixa.className = 'l-capa-caixa'; capa.before(caixa); caixa.append(capa, window.SeloCadeado(d.exclusivo));
      }
    }
    if (!r.ok) return { exclusivo: d.exclusivo, aviso: d.error || 'Não foi possível abrir o livro. Tente de novo.' };
    return {
      capitulos: d.chapters,
      convite: d.full ? null : { titulo: 'O livro continua', texto: 'Você leu a parte gratuita. Assine qualquer plano para continuar: são ' + d.total + ' partes no total.', links: [['Ver planos', '/assinaturas.html'], ['Já assino: entrar', '/?conta=entrar', true]] }
    };
  })().catch(() => ({ aviso: 'Não foi possível abrir o livro. Tente de novo.' }));

  const titulo = document.querySelector('h1')?.textContent || 'Livro';
  let aberto = false;
  async function abrir() {
    if (aberto) return; aberto = true;
    const d = await pedido;
    window.SeloKindle.abrir({ titulo, chave: id, ...d, aoFechar: () => { aberto = false; } });
  }
  document.querySelectorAll('#abrirLeitor, a[href="#leitura"]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); abrir(); }));
  pedido.then(d => {
    host.textContent = d.aviso || '';
    if (d.exclusivo) { const a = document.createElement('a'); a.className = 'u-btn'; a.href = '/assinaturas.html'; a.textContent = 'Ver planos'; host.append(document.createElement('br'), a); }
    if (location.hash === '#leitura') abrir(); });
})();
