/* Cenário de Doze Segundos. Este arquivo só posiciona os pontos clicáveis.
   No editor, os textos completos chegam do servidor; na página pública, vêm de doze-publico.js (sem spoiler). */
(() => {
  'use strict';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  // [id, área (esquerda, topo, largura, altura em %), ponto (x, y em %)]
  const PONTOS = [
    ['agua', [14, 55, 44, 13], [42, 60]],
    ['poste', [3, 0, 14, 62], [10, 28]],
    ['arvore', [60, 0, 40, 45], [80, 19]],
    ['navio', [32, 34, 30, 8], [48, 39]],
    ['janela', [23, 31, 10, 6], [27.6, 33.8]],
    ['lancha', [12, 43, 40, 10], [25, 47]],
    ['boia', [57, 59, 19, 8], [66.5, 62.9]],
    ['laura', [68, 29, 30, 31], [84.5, 45]],
    ['camera', [19, 68, 52, 16], [50, 74]],
    ['vela', [70, 64, 11, 12], [75.2, 67]],
    ['celular', [4, 83, 28, 12], [19, 88.5]],
    ['envelope', [58, 82, 30, 10], [73.5, 87.3]]
  ];
  function montarCena(spots, conta, nome) {
    const cena = el('div', 'cena'), img = el('img'); img.src = '/capas/doze-cena.jpg?v=3'; img.alt = 'A mureta da Ponta da Praia à noite, diante do canal do porto, com Laura segurando uma filmadora';
    cena.append(img, el('i', 'fx vela'), el('i', 'fx rec'), el('i', 'fx janela'), el('i', 'fx lampada'), el('i', 'fx farol'));
    const folhaMsg = el('div', 'msg'); folhaMsg.hidden = true; folhaMsg.setAttribute('role', 'status');
    const titulo = el('h2'), texto = el('p'), fecharMsg = el('button', 'x', 'Fechar'); fecharMsg.type = 'button';
    folhaMsg.append(titulo, texto, fecharMsg);
    const vistos = new Set(); let atual = null;
    const total = PONTOS.filter(p => spots?.[p[0]]).length;
    const contar = () => { conta.textContent = vistos.size + ' de ' + total + ' ' + nome; };
    const esconder = () => { folhaMsg.hidden = true; atual?.focus({ preventScroll: true }); };
    fecharMsg.onclick = esconder;
    PONTOS.forEach(([id, [x, y, w, h], [px, py]]) => {
      const m = spots?.[id]; if (!m) return;
      const b = el('button', 'ponto'); b.type = 'button'; b.setAttribute('aria-label', m.title);
      b.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + h + '%';
      const d = el('b'); d.style.cssText = 'left:' + (px - x) / w * 100 + '%;top:' + (py - y) / h * 100 + '%'; b.append(d);
      b.onclick = () => { atual = b; titulo.textContent = m.title; texto.textContent = m.text; folhaMsg.hidden = false; vistos.add(id); b.classList.add('visto'); contar(); };
      cena.append(b);
    });
    contar();
    return { cena, folhaMsg, esconder };
  }
  function abrir(u, voltar, ler) {
    const voltarPara = document.activeElement;
    const host = el('div'), root = host.attachShadow({ mode: 'open' });
    const folha = href => { const l = el('link'); l.rel = 'stylesheet'; l.href = href; root.append(l); return l; };
    folha('https://fonts.googleapis.com/css2?family=Anton&display=swap');
    folha('/livro3d.css?v=3');
    const css = folha('/doze-universo.css?v=5');
    const tela = el('div', 'u'); tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true'); tela.setAttribute('aria-label', u.title);
    tela.style.visibility = 'hidden'; css.onload = () => { tela.style.visibility = ''; };

    const topo = el('div', 'top'), sair = el('button', 'sair', voltar || 'Voltar ao editor'), conta = el('span', 'conta'); sair.type = 'button'; topo.append(sair, conta);
    if (ler) { const b = el('button', 'sair ler', 'Ler agora'); b.type = 'button'; b.onclick = ler; topo.append(b); }
    const { cena, folhaMsg, esconder } = montarCena(u.spots, conta, 'lembranças');
    const obra = el('section', 'obra'), livro = el('div', 'book');
    obra.append(el('h1', '', u.title), el('p', 'tagline', u.tagline), livro);
    tela.append(topo, cena, obra); root.append(tela, folhaMsg); document.body.append(host);
    window.Selo3D?.viewer(livro, { title: u.title, cover: '/capas/doze-segundos.jpg', back: '', desc: u.synopsis, eyebrow: 'Selo Cavalcanti', tags: ['Suspense', 'Mistério'] });

    const rolagem = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const fechar = () => { document.removeEventListener('keydown', tecla); host.remove(); document.body.style.overflow = rolagem; voltarPara?.focus?.(); };
    const tecla = e => { if (e.key !== 'Escape' || document.activeElement !== host) return; folhaMsg.hidden ? fechar() : esconder(); };
    document.addEventListener('keydown', tecla); sair.onclick = fechar; sair.focus({ preventScroll: true });
  }
  window.UniversoDoze = { abrir, montarCena };
})();
