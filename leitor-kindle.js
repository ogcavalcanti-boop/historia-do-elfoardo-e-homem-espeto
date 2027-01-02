/* Leitor em formato de e-reader, usado por todos os livros.
   Só mostra o que recebe: quem libera o texto é sempre o servidor. */
(() => {
  'use strict';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const CSS = `
:host{all:initial}
.fundo{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:10px;background:#000e;font-family:"DM Sans",system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
.aparelho{position:relative;display:flex;flex-direction:column;width:min(480px,100%);height:min(860px,100%);padding:44px 14px 0;border-radius:28px;background:linear-gradient(160deg,#2b2b2e,#121214);box-shadow:0 30px 80px #000,inset 0 0 0 1px #ffffff1c}
button{font:600 13px "DM Sans",system-ui,sans-serif;cursor:pointer}
.fechar{position:absolute;top:5px;right:12px;width:36px;height:36px;border:0;background:none;color:#bbb;font-size:18px}
.marca{display:block;padding:12px 0 14px;text-align:center;color:#8d8d92;font-size:12px;letter-spacing:.22em;text-transform:uppercase}
.tela{--papel:#e8e5dc;--tinta:#1c1b19;flex:1;min-height:0;display:flex;flex-direction:column;padding:12px 18px 6px;border-radius:4px;background:var(--papel);color:var(--tinta);box-shadow:inset 0 0 14px #00000030}
.noite{--papel:#151517;--tinta:#c9c5bc}
.barra{display:flex;gap:6px;margin-bottom:10px}
.barra button{min-height:38px;border-radius:6px;border:1px solid #88888866;background:var(--papel);color:var(--tinta)}
.barra{justify-content:flex-end}.barra button{min-width:44px}
.proximo{display:block;width:100%;min-height:48px;margin:18px 0 4px;border:0;border-radius:99px;background:#b3202a;color:#fff;font-weight:700;break-inside:avoid}
.miolo{position:relative;flex:1;min-height:0}
.folha{height:100%;overflow:hidden;column-fill:auto;column-gap:40px;font:400 calc(18px*var(--letra,1))/1.6 Georgia,serif;overflow-wrap:anywhere;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.folha h2{font-size:1.45em;font-weight:500;line-height:1.25;margin:4px 0 18px}.folha p{white-space:pre-line;margin-bottom:.8em;orphans:2;widows:2}
.folha.virou{animation:tinta .22s steps(3)}@keyframes tinta{from{opacity:.15}}
.fim{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;line-height:1.6;font-size:15px}
.fim[hidden]{display:none}.fim h2{font:500 24px Georgia,serif}
.fim a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:99px;border:1px solid #b3202a;background:#b3202a;color:#fff;font-weight:700;font-size:13px;text-decoration:none}
.fim a.vazio{background:none;border-color:currentColor;color:inherit}
.setas{display:flex;justify-content:space-between;margin-top:4px}.setas button{min-height:40px;padding:0 22px;border:0;background:none;color:var(--tinta);font-size:24px}
.pagina{text-align:center;font-size:11px;opacity:.7}
.aviso{margin:auto 0;text-align:center;font:18px/1.7 Georgia,serif}`;

  function abrir({ titulo, chave, capitulos, aviso, convite, aoFechar }) {
    const antes = document.activeElement, rolagem = document.body.style.overflow;
    const host = el('div'), root = host.attachShadow({ mode: 'open' });
    const fundo = el('div', 'fundo'); fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true'); fundo.setAttribute('aria-label', 'Leitor: ' + titulo);
    const aparelho = el('div', 'aparelho'), tela = el('div', 'tela'), x = el('button', 'fechar', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar o leitor');
    aparelho.append(x, tela, el('b', 'marca', 'Selo Cavalcanti')); fundo.append(aparelho); root.append(el('style', '', CSS), fundo);
    let virar = () => {}, montar = () => {};
    const noResize = () => requestAnimationFrame(montar);
    const fechar = () => { document.removeEventListener('keydown', tecla); removeEventListener('resize', noResize); host.remove(); document.body.style.overflow = rolagem; antes?.focus?.({ preventScroll: true }); aoFechar?.(); };
    const tecla = e => { if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowRight') virar(1); else if (e.key === 'ArrowLeft') virar(-1); };
    x.onclick = fechar; document.addEventListener('keydown', tecla); addEventListener('resize', noResize);
    document.body.style.overflow = 'hidden'; document.body.append(host); x.focus({ preventScroll: true });
    if (!capitulos?.length) { tela.append(el('p', 'aviso', aviso || 'Não foi possível abrir o livro.')); return { fechar }; }

    const barra = el('div', 'barra'), menor = el('button', '', 'A−'), maior = el('button', '', 'A+'), luz = el('button', '', '☾');
    luz.setAttribute('aria-label', 'Modo escuro');
    menor.type = maior.type = luz.type = 'button'; menor.setAttribute('aria-label', 'Diminuir a letra'); maior.setAttribute('aria-label', 'Aumentar a letra');
    barra.append(menor, maior, luz);
    const miolo = el('div', 'miolo'), folha = el('article', 'folha'), fim = el('div', 'fim'); fim.hidden = true; miolo.append(folha, fim);
    const setas = el('div', 'setas'), volta = el('button', '', '‹'), segue = el('button', '', '›'), numero = el('p', 'pagina');
    volta.type = segue.type = 'button'; volta.setAttribute('aria-label', 'Página anterior'); segue.setAttribute('aria-label', 'Próxima página');
    setas.append(volta, segue); tela.append(barra, miolo, setas, numero);
    if (convite) {
      fim.append(el('h2', '', convite.titulo), el('p', '', convite.texto));
      convite.links.forEach(([nome, href, vazio]) => { const a = el('a', vazio ? 'vazio' : '', nome); a.href = href; fim.append(a); });
    }

    const VAO = 40, marcador = 'sc_cap_' + chave;
    const [c0, f0] = String(ler(marcador) || '0').split(':').map(Number);
    let cap = Math.min(Math.max(c0 || 0, 0), capitulos.length - 1), pagina = 0, fracao = f0 || 0;
    const colunas = () => Math.max(1, Math.round((folha.scrollWidth + VAO) / (folha.clientWidth + VAO)));
    const total = () => colunas() + (convite && cap === capitulos.length - 1 ? 1 : 0);
    function mostrar(n) {
      const t = total(), noTexto = colunas(); pagina = Math.max(0, Math.min(n, t - 1));
      fim.hidden = pagina < noTexto; folha.style.visibility = fim.hidden ? '' : 'hidden';
      folha.scrollLeft = pagina * (folha.clientWidth + VAO);
      numero.textContent = 'Página ' + (pagina + 1) + ' de ' + t;
      fracao = pagina / noTexto; gravar(marcador, cap + ':' + Math.min(fracao, .999).toFixed(3));
    }
    montar = () => { if (!folha.clientWidth) return; folha.style.columnWidth = folha.clientWidth + 'px'; mostrar(Math.round(fracao * colunas())); };
    // Texto do capítulo e, no final dele, o botão para o próximo.
    function preencher(i) {
      const c = capitulos[i];
      folha.replaceChildren(el('h2', '', c.title), ...String(c.text || '').split(/\n\s*\n/).map(p => el('p', '', p)));
      if (i < capitulos.length - 1) {
        const b = el('button', 'proximo', 'Próximo capítulo'); b.type = 'button';
        b.onclick = e => { e.stopPropagation(); capitulo(i + 1); };
        b.onpointerup = e => e.stopPropagation();
        folha.append(b);
      }
    }
    function capitulo(i, noFim) {
      cap = i; preencher(i);
      folha.style.columnWidth = folha.clientWidth + 'px';
      mostrar(noFim ? total() - 1 : 0);
    }
    virar = passo => {
      const alvo = pagina + passo;
      if (alvo >= 0 && alvo < total()) mostrar(alvo);
      else if (cap + passo >= 0 && cap + passo < capitulos.length) capitulo(cap + passo, passo < 0);
      else return;
      folha.classList.remove('virou'); void folha.offsetWidth; folha.classList.add('virou');
    };
    volta.onclick = () => virar(-1); segue.onclick = () => virar(1);
    let toque = null, arrastou = false;
    folha.addEventListener('pointerdown', e => { toque = e.clientX; arrastou = false; });
    folha.addEventListener('pointerup', e => { if (toque != null && Math.abs(e.clientX - toque) > 45) { arrastou = true; virar(e.clientX < toque ? 1 : -1); } toque = null; });
    folha.addEventListener('click', e => { if (arrastou) return; const r = folha.getBoundingClientRect(); virar(e.clientX - r.left < r.width / 3 ? -1 : 1); });
    let letra = Number(ler('sc_letra')) || 1;
    const tamanho = p => { letra = Math.min(1.5, Math.max(.9, Math.round((letra + p) * 10) / 10)); folha.style.setProperty('--letra', letra); gravar('sc_letra', letra); montar(); };
    menor.onclick = () => tamanho(-.1); maior.onclick = () => tamanho(.1);
    const noite = sim => { tela.classList.toggle('noite', sim); luz.setAttribute('aria-pressed', String(sim)); gravar('sc_noite', sim ? '1' : '0'); };
    luz.onclick = () => noite(!tela.classList.contains('noite')); noite(ler('sc_noite') === '1');
    folha.style.setProperty('--letra', letra);
    preencher(cap);
    montar();
    return { fechar };
  }
  window.SeloKindle = { abrir };
})();
