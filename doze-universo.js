/* Universo de Doze Segundos, aberto somente de dentro do editor.
   Este arquivo só desenha: os textos chegam do servidor. */
(() => {
  'use strict';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const tempo = s => '0:' + String(s).padStart(2, '0');
  function abrir(u) {
    const voltarPara = document.activeElement;
    const host = el('div'), root = host.attachShadow({ mode: 'open' });
    const fonte = el('link'); fonte.rel = 'stylesheet'; fonte.href = 'https://fonts.googleapis.com/css2?family=Anton&display=swap'; root.append(fonte);
    const css = el('link'); css.rel = 'stylesheet'; css.href = '/doze-universo.css?v=1'; root.append(css);
    const tela = el('div', 'u'); tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true'); tela.setAttribute('aria-label', u.title);
    tela.style.visibility = 'hidden'; css.onload = () => { tela.style.visibility = ''; };
    const topo = el('div', 'top'), sair = el('button', '', 'Voltar ao editor'); sair.type = 'button';
    topo.append(el('span', 'rec', 'ARQUIVO PRIVADO'), sair);
    const corpo = el('div', 'wrap');
    const secao = titulo => { const s = el('section'); s.append(el('h2', '', titulo)); corpo.append(s); return s; };

    const capa = el('section', 'hero'), img = el('img'); img.src = '/capas/doze-segundos.jpg'; img.alt = 'Capa de Doze Segundos';
    const texto = el('div'); texto.append(el('h1', '', u.title), el('p', 'tagline', u.tagline), el('p', 'sinopse', u.synopsis));
    capa.append(img, texto); corpo.append(capa);

    // A gravação da balsa: arrastar mostra o que cada trecho escondia.
    const rec = secao(u.recordingTitle), visor = el('div', 'visor'), marca = el('div', 'marca'), frase = el('p'), nota = el('small');
    visor.append(marca, frase, nota);
    const trilha = el('div', 'trilha'), corte = el('i'), barra = el('input');
    barra.type = 'range'; barra.min = 0; barra.max = u.recordingLength; barra.value = 0; barra.setAttribute('aria-label', 'Segundo da gravação');
    corte.style.width = (12 / u.recordingLength * 100) + '%'; trilha.append(corte, barra);
    const mostrar = () => {
      const s = Number(barra.value), t = u.recording.find(r => s <= r.until) || u.recording[u.recording.length - 1];
      marca.textContent = tempo(s); frase.textContent = t.text; nota.textContent = t.note; visor.classList.toggle('fora', s > 12);
    };
    barra.oninput = mostrar; mostrar();
    rec.append(visor, trilha, el('p', 'dica', 'Arraste para além do corte.'));

    const gente = el('div', 'grade');
    u.people.forEach(p => {
      const d = el('details'), s = el('summary'); s.append(el('strong', '', p.name), el('small', '', p.role));
      d.append(s, el('p', '', p.face), el('p', 'ferida', 'Ferida: ' + p.wound), el('p', 'ferida', 'Segredo: ' + p.secret)); gente.append(d);
    });
    secao('Quem está no quadro').append(gente);

    const linha = el('ol', 'linha');
    u.timeline.forEach(e => { const li = el('li'); li.append(el('b', '', e.when), el('span', '', e.what)); linha.append(li); });
    secao('Linha do tempo').append(linha);

    const provas = el('div', 'grade');
    u.objects.forEach(o => { const c = el('article'); c.append(el('strong', '', o.name), el('p', '', o.text)); provas.append(c); });
    secao('Objetos que guardam a história').append(provas);

    const lugares = el('div', 'grade');
    u.places.forEach(o => { const c = el('article'); c.append(el('strong', '', o.name), el('p', '', o.text)); lugares.append(c); });
    secao('Lugares').append(lugares);

    const regras = el('ul', 'regras'); u.rules.forEach(r => regras.append(el('li', '', r)));
    secao('Regras deste mundo').append(regras);

    tela.append(topo, corpo); root.append(tela); document.body.append(host);
    const rolagem = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const fechar = () => { document.removeEventListener('keydown', tecla); host.remove(); document.body.style.overflow = rolagem; voltarPara?.focus?.(); };
    const tecla = e => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla); sair.onclick = fechar; sair.focus();
  }
  window.UniversoDoze = { abrir };
})();
