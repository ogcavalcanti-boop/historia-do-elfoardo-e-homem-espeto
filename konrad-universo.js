/* Universo de As Fitas de Konrad Weiss, aberto somente de dentro do editor.
   Este arquivo só desenha: os textos chegam do servidor depois da senha. */
(() => {
  'use strict';
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  let host = null, fechar = () => {};

  function abrir(u, extra = {}) {
    if (host) fechar();
    const voltarPara = document.activeElement;
    host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const folha = href => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; root.append(l); return l; };
    folha('https://fonts.googleapis.com/css2?family=Anton&display=swap');
    folha('/livro3d.css?v=3');
    folha('https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap');
    const estilo = folha('/konrad-universo.css?v=4');

    const tela = el('div', 'u');
    tela.setAttribute('role', 'dialog');
    tela.setAttribute('aria-modal', 'true');
    tela.setAttribute('aria-label', u.title);
    tela.style.visibility = 'hidden';
    estilo.addEventListener('load', () => { tela.style.visibility = ''; });
    const fundo = el('div', 'bg');
    ['eye', 'glow', 'drip', 'rain', 'scan', 'track'].forEach(c => fundo.append(el('i', c)));

    const topo = el('div', 'top');
    const sair = el('button', '', extra.voltar || 'Voltar ao editor');
    sair.type = 'button';
    topo.append(el('span', 'rec', u.stamp), sair);
    if (extra.ler) { const b = el('button', 'ler', 'Ler agora'); b.type = 'button'; b.onclick = extra.ler; topo.append(b); }

    const corpo = el('div', 'wrap');
    const secao = (kicker, titulo) => {
      const s = el('section', 'entra');
      s.append(el('div', 'kicker', kicker), el('h2', '', titulo));
      corpo.append(s);
      return s;
    };

    const capa = el('section', 'hero');
    const texto = el('div');
    const h1 = el('h1');
    h1.append(el('span', '', u.titleTop), document.createTextNode(u.titleMain));
    const tags = el('ul', 'tags');
    u.tags.forEach(t => tags.append(el('li', '', t)));
    texto.append(el('div', 'kicker', u.kicker), h1, el('p', 'tagline', u.tagline), el('p', 'synopsis', u.synopsis), tags);
    const livro = el('div', 'book');
    capa.append(texto, livro);
    corpo.append(capa);

    // sala de câmeras: os três lugares do livro, no lugar das fitas
    let cameras = null;
    const ligar = el('button', 'monitor', 'Ligar o monitor');
    ligar.type = 'button';
    ligar.onclick = () => { if (cameras) return; tela.inert = true; cameras = window.CamerasKonrad.abrir(root, u.cameras, () => { cameras = null; tela.inert = false; ligar.focus(); }); };
    if (u.cameras && window.CamerasKonrad) secao('Circuito interno · 3 câmeras', 'Sala de câmeras').append(el('p', 'synopsis', 'Troque de câmera, arraste a imagem para olhar em volta e toque nos objetos marcados. Melhor com fone de ouvido.'), ligar);

    const mural = el('div', 'board');
    u.evidence.forEach(e => {
      const p = el('div', 'paper');
      p.append(el('small', '', e.tag), el('p', '', e.text));
      mural.append(p);
    });
    secao('Dossiê', u.evidenceTitle).append(mural);

    const gente = el('div', 'people');
    u.people.forEach(p => {
      const c = el('article', 'person');
      c.append(el('strong', '', p.name), el('small', '', p.role), el('p', '', p.text));
      gente.append(c);
    });
    secao('Quem está na história', u.peopleTitle).append(gente);

    const porta = el('section', 'knock entra');
    const toc = el('h2');
    const marcas = [0, 1, 2, 3, 4].map(() => { const b = el('b', '', 'TOC.'); toc.append(b); return b; });
    const ouvir = el('button', '', 'Bater na porta');
    ouvir.type = 'button';
    porta.append(el('div', 'kicker', u.knockKicker), toc, ouvir);
    corpo.append(porta, el('div', 'foot', u.footer));

    let audio = null;
    ouvir.addEventListener('click', () => {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) { audio = audio || new Ctx(); audio.resume(); }
      [0, 420, 840, 1700, 1960].forEach((ms, i) => {
        if (audio) {
          const t = audio.currentTime + ms / 1000, o = audio.createOscillator(), g = audio.createGain();
          o.frequency.setValueAtTime(170, t);
          o.frequency.exponentialRampToValueAtTime(60, t + .14);
          g.gain.setValueAtTime(.9, t);
          g.gain.exponentialRampToValueAtTime(.001, t + .22);
          o.connect(g).connect(audio.destination);
          o.start(t);
          o.stop(t + .25);
        }
        setTimeout(() => marcas[i].classList.add('on'), ms);
        setTimeout(() => marcas[i].classList.remove('on'), ms + 1500);
      });
    });

    tela.append(fundo, topo, corpo);
    root.append(tela);
    document.body.append(host);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.Selo3D.viewer(livro, { title: u.title, cover: '/capas/konrad-capa.jpg', spine: '/capas/konrad-lombada.jpg', back: '',
      desc: u.backText, eyebrow: 'Selo Cavalcanti', tags: u.tags });

    const olho = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visto'); olho.unobserve(e.target); }
    }), { root: tela });
    root.querySelectorAll('.entra').forEach(s => olho.observe(s));

    const tecla = e => { if (e.key === 'Escape' && document.activeElement === host) fechar(); };
    document.addEventListener('keydown', tecla);
    fechar = () => {
      document.removeEventListener('keydown', tecla);
      olho.disconnect();
      if (cameras) cameras.fechar();
      if (audio) audio.close();
      host.remove();
      host = null;
      document.body.style.overflow = rolagem;
      if (voltarPara && voltarPara.focus) voltarPara.focus();
    };
    sair.addEventListener('click', () => fechar());
    sair.focus();
  }
  window.UniversoKonrad = { abrir };
})();
