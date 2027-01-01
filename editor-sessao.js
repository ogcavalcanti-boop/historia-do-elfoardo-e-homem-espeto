/* Entrada do editor pela conta Google, sem senha. A senha fica só para a área de assinaturas,
   guardada apenas na memória desta página. Quem confere tudo é o servidor. */
(() => {
  'use strict';
  const SO_COM_SENHA = ['/api/admin/plans', '/api/admin/creator-codes'];
  const original = window.fetch.bind(window);
  const cfg = window.SELO_AUTH_CONFIG || {};
  const cliente = window.supabase && cfg.url ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
  const token = async () => cliente ? (await cliente.auth.getSession()).data.session?.access_token || '' : '';
  let senha = '', senhaDeReserva = '';
  const resposta = (corpo, status) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/admin/')) return original(input, init);
    const headers = new Headers(init.headers || input.headers || {});
    if (SO_COM_SENHA.includes(url.pathname)) {
      const chave = senha || senhaDeReserva;
      if (!chave) {
        // Sem senha, nada é pedido ao servidor (para não contar como tentativa errada).
        return (init.method || 'GET') === 'GET' ? resposta({ codes: [], plans: [] }, 200) : resposta({ error: 'Digite a senha da área de assinaturas.' }, 401);
      }
      headers.set('Authorization', 'Bearer ' + chave);
    } else {
      const chave = senhaDeReserva || await token();
      if (chave) headers.set('Authorization', 'Bearer ' + chave);
    }
    return original(input, Object.assign({}, init, { headers }));
  };

  window.EditorSessao = {
    liberado: () => !!(senha || senhaDeReserva),
    async liberar(valor) {
      const r = await original('/api/admin/creator-codes', { headers: { Authorization: 'Bearer ' + valor }, cache: 'no-store' });
      if (r.ok) senha = valor;
      return r.ok;
    }
  };

  const novo = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  function barra() {
    if (document.getElementById('dashboard') || document.querySelector('.g-barra')) return;
    const nav = novo('nav', 'g-barra'); nav.setAttribute('aria-label', 'Áreas de gestão');
    [['Início', ''], ['Livros', '#livros'], ['Leitores', '#leitores'], ['Site', '#site'], ['Vendas', '#vendas']].forEach(([nome, h]) => {
      const a = novo('a', '', nome); a.href = '/admin-selo.html' + h; nav.append(a);
    });
    document.body.classList.add('gestao'); document.body.append(nav);
  }

  async function iniciar() {
    const campo = document.getElementById('password') || document.getElementById('s');
    if (!campo) return;
    const painel = document.getElementById('loginPanel') || document.getElementById('f');
    const originais = [...painel.children];
    originais.forEach(n => n.style.display = 'none');
    const caixa = novo('div', 'es-entrar'), msg = novo('p', '', 'Abrindo o editor...');
    const google = novo('button', 'btn', 'Entrar com Google'), outra = novo('button', 'g-acao', 'Usar a senha');
    google.type = outra.type = 'button'; google.hidden = outra.hidden = true;
    caixa.append(msg, google, outra); painel.prepend(caixa);

    const entrar = () => {
      campo.value = senhaDeReserva || 'sessao';
      const botao = document.getElementById('loginBtn');
      if (botao) botao.click(); else painel.requestSubmit();
      const editor = document.getElementById('editor');
      const pronto = () => { barra(); window.dispatchEvent(new Event('editor-aberto')); };
      if (!editor) return pronto();
      const olhar = setInterval(() => {
        if (!editor.hidden && !editor.classList.contains('hidden')) { clearInterval(olhar); pronto(); }
      }, 150);
      setTimeout(() => clearInterval(olhar), 30000);
    };
    google.addEventListener('click', async () => {
      if (!cliente) return;
      await cliente.auth.signOut({ scope: 'local' });
      await cliente.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
    });
    outra.addEventListener('click', () => { caixa.remove(); originais.forEach(n => n.style.display = ''); });
    const sair = document.getElementById('logoutBtn');
    if (sair) sair.addEventListener('click', async () => { senha = senhaDeReserva = ''; if (cliente) await cliente.auth.signOut({ scope: 'local' }); location.reload(); });
    // Se a pessoa usar a senha como reserva, ela vale para a página inteira.
    const guardar = () => { if (campo.value && campo.value !== 'sessao') senhaDeReserva = campo.value; };
    document.getElementById('loginBtn')?.addEventListener('click', guardar, true);
    painel.addEventListener('submit', guardar, true);
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') guardar(); }, true);

    const chave = await token();
    const r = chave ? await original('/api/admin/list', { headers: { Authorization: 'Bearer ' + chave }, cache: 'no-store' }).catch(() => null) : null;
    if (r && r.ok) return entrar();
    msg.textContent = chave ? 'Esta conta não tem acesso ao editor. Entre com a conta Google da editora.' : 'Entre com a conta Google da editora. Depois disso o editor abre direto.';
    google.hidden = outra.hidden = false;
  }
  if (document.readyState === 'complete') iniciar(); else window.addEventListener('load', iniciar);
})();
