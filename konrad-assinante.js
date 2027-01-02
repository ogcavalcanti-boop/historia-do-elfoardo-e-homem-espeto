/* Universo de Konrad na página do livro. Quem decide o acesso é o servidor. */
(async () => {
  'use strict';
  const ler = document.querySelector('a[href="#leitura"]');
  if (!ler || !window.UniversoKonrad) return;
  let token;
  try {
    const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
    token = (await c.auth.getSession()).data.session?.access_token;
  } catch { return; }
  if (!token) return;
  const r = await fetch('/api/konrad-universo', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' }).catch(() => null);
  if (!r?.ok) return;
  const { universe, gravacoes } = await r.json();
  const abrir = () => window.UniversoKonrad.abrir(universe, { gravacoes, senha: token, audio: '/api/konrad-universo', leitor: true, voltar: 'Voltar', ler: () => ler.click() });
  const b = document.createElement('button'); b.type = 'button'; b.className = 'u-btn ghost'; b.textContent = 'Universo completo'; b.onclick = abrir;
  ler.after(b);
  if (location.hash === '#universo') abrir();
})();
