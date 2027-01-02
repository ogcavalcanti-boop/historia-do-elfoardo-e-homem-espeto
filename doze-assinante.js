/* Botão do universo completo. Quem decide o acesso é o servidor. */
(async () => {
  'use strict';
  const ler = document.getElementById('abrirLeitor');
  if (!ler || !window.UniversoDoze) return;
  let token;
  try {
    const c = window.supabase.createClient(window.SELO_AUTH_CONFIG.url, window.SELO_AUTH_CONFIG.anonKey);
    token = (await c.auth.getSession()).data.session?.access_token;
  } catch { return; }
  if (!token) return;
  const r = await fetch('/api/doze-universo', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' }).catch(() => null);
  if (!r?.ok) return;
  const { universe } = await r.json();
  const abrir = () => window.UniversoDoze.abrir(universe, 'Voltar', () => ler.click());
  const b = document.createElement('button'); b.type = 'button'; b.className = 'u-btn ghost'; b.textContent = 'Universo completo'; b.onclick = abrir;
  const nota = document.createElement('p'); nota.className = 'nota-universo'; nota.textContent = 'O universo completo contém spoilers.';
  ler.after(b); ler.parentNode.after(nota);
  if (location.hash === '#universo') abrir();
})();
