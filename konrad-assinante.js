/* Universo de Konrad na página do livro. Quem decide o acesso é o servidor. */
(async () => {
  'use strict';
  const tela = window.SeloAbrindo || { pronto() {}, quandoAparecer() {} };
  const ler = document.querySelector('a[href="#leitura"]');
  if (!ler || !window.UniversoKonrad) return tela.pronto();
  let token;
  try {
    const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
    token = (await c.auth.getSession()).data.session?.access_token;
  } catch { return tela.pronto(); }
  if (!token) return tela.pronto();
  const r = await fetch('/api/konrad-universo', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' }).catch(() => null);
  if (!r?.ok) return tela.pronto();
  const { universe, gravacoes } = await r.json();
  const abrir = () => window.UniversoKonrad.abrir(universe, { gravacoes, senha: token, audio: '/api/konrad-universo', leitor: true, voltar: 'Voltar', ler: () => ler.click() });
  const b = document.createElement('button'); b.type = 'button'; b.className = 'u-btn ghost'; b.textContent = 'Universo completo'; b.onclick = abrir;
  ler.after(b);
  if (location.hash === '#universo') { abrir(); tela.quandoAparecer(); } else tela.pronto();
})();
