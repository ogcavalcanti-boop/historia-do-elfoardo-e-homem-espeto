/* Livro 3D e catálogo da Selo Cavalcanti. Apenas visual: não lê nem altera login, assinatura ou pagamento. */
(() => {
  'use strict';
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  /* ---------- livro em 3D ---------- */
  function makeBook(data) {
    const book = el('div', 'bk');
    const face = name => { const f = el('div', 'bk-face bk-' + name); book.append(f); return f; };

    const back = face('back');
    if (data.back) {
      const art = new Image();
      art.src = data.back;
      art.alt = 'Verso de ' + data.title + '. ' + data.desc;
      art.draggable = false;
      back.classList.add('art');
      back.append(art);
    } else {
      back.classList.add('gen');
      if (data.cover) back.style.setProperty('--art', 'url("' + data.cover + '")');
      back.append(el('strong', '', data.title), el('p', '', data.desc), el('small', '', data.tags.join(' · ')), el('em', '', 'SELO CAVALCANTI'));
    }
    const spine = face('spine');
    if (data.spine) {
      const art = new Image();
      art.src = data.spine;
      art.alt = '';
      art.draggable = false;
      spine.classList.add('art');
      spine.append(art);
    } else spine.append(el('span', '', data.title), el('b', '', 'SC'));
    face('top'); face('bottom'); face('edge'); face('liner');
    // Espessura das duas capas duras (topo, pé e corte).
    face('rim bk-rim-back bk-rim-t'); face('rim bk-rim-back bk-rim-b'); face('rim bk-rim-back bk-rim-r');
    const page = face('page');
    page.append(el('small', '', data.eyebrow), el('strong', '', data.title), el('p', '', data.desc));

    const hinge = el('div', 'bk-hinge');
    const front = el('div', 'bk-face bk-front');
    front.append(el('span', 'bk-fallback', data.title));
    if (data.cover) {
      const img = new Image();
      img.alt = 'Capa de ' + data.title;
      img.draggable = false;
      img.addEventListener('load', () => {
        front.replaceChildren(img);
        book.style.setProperty('--ratio', (img.naturalWidth / img.naturalHeight).toFixed(4));
        paint(book, img);
      });
      img.src = data.cover;
    }
    hinge.append(front, el('div', 'bk-face bk-inside'),
      el('div', 'bk-face bk-rim bk-rim-t'), el('div', 'bk-face bk-rim bk-rim-b'), el('div', 'bk-face bk-rim bk-rim-r'));
    book.append(hinge);
    return book;
  }

  function holdBook(data) {
    const hold = el('span', 'vt-hold');
    const book = makeBook(data);
    hold.append(book);
    return { hold, book };
  }

  // Lombada e verso usam um tom escuro retirado da própria capa.
  function paint(book, img) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 16;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4;
      r /= n; g /= n; b /= n;
      const lum = .299 * r + .587 * g + .114 * b;
      const k = lum > 70 ? 70 / lum : 1;
      book.style.setProperty('--cloth', 'rgb(' + [r, g, b].map(v => Math.round(v * k)).join(',') + ')');
    } catch (error) { /* mantém a cor padrão */ }
  }

  // O Safari do iPhone pode desenhar faces viradas para trás por cima das outras durante o giro.
  // Aqui quem está de costas é escondido de fato, sem depender da ordenação 3D do navegador.
  function cull(book, angle) {
    const rad = angle * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad), open = book.classList.contains('open');
    book.classList.toggle('sem-frente', !open && c < -0.001);
    book.classList.toggle('sem-verso', !open && c > 0.001);
    book.classList.toggle('sem-lombada', !open && s < -0.001);
    book.classList.toggle('sem-corte', !open && s > 0.001);
  }
  const semCorte = book => book.classList.remove('sem-frente', 'sem-verso', 'sem-lombada', 'sem-corte');

  /* ---------- vitrine individual: girar, ver o verso e abrir ---------- */
  function viewer(host, data) {
    const root = el('div', 'l3');
    const stage = el('div', 'l3-stage');
    const { hold, book } = holdBook(data);
    stage.append(hold);
    const controls = el('div', 'l3-controls');
    let angle = -24, grab = null, swaying = !matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = null;
    const rotate = () => {
      book.style.setProperty('--ry', angle + 'deg');
      const shade = n => (0.55 * (1 - Math.max(0, Math.cos((angle + n + 20) * Math.PI / 180)))).toFixed(3);
      book.style.setProperty('--shade-spine', shade(-90));
      book.style.setProperty('--shade-back', (shade(180) * .5).toFixed(3));
      book.style.setProperty('--glare', (50 + 60 * Math.sin(angle * Math.PI / 180)).toFixed(1) + '%');
      if (grab || swaying) cull(book, angle);
    };
    let settle = 0;
    const stop = () => { swaying = false; stage.classList.remove('sway'); };
    const tick = time => {
      if (!swaying || !root.isConnected) return;
      if (t0 === null) t0 = time;
      angle = -24 + Math.sin((time - t0) / 1700) * 14;
      rotate();
      requestAnimationFrame(tick);
    };
    const button = (text, fn) => {
      const b = el('button', '', text);
      b.type = 'button';
      b.addEventListener('click', () => { stop(); fn(b); });
      controls.append(b);
      return b;
    };
    let open;
    const turn = to => {
      book.classList.remove('open');
      open.textContent = 'Abrir';
      angle = to + Math.round((angle - to) / 360) * 360;
      clearTimeout(settle);
      semCorte(book);
      rotate();
      settle = setTimeout(() => cull(book, angle), 900);
    };
    button('Capa', () => turn(-24));
    button('Lombada', () => turn(90));
    button('Verso', () => turn(180));
    open = button('Abrir', () => {
      if (book.classList.contains('open')) return turn(-24);
      turn(12);
      clearTimeout(settle);
      book.classList.add('open');
      open.textContent = 'Fechar';
    });
    stage.addEventListener('pointerdown', e => {
      stop();
      clearTimeout(settle);
      grab = { x: e.clientX, angle };
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('dragging');
    });
    stage.addEventListener('pointermove', e => { if (grab) { angle = grab.angle + (e.clientX - grab.x) * .6; rotate(); } });
    const release = () => { grab = null; stage.classList.remove('dragging'); };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    root.append(stage, controls, el('div', 'l3-hint', 'Arraste o livro para girar'));
    host.replaceChildren(root);
    rotate();
    if (swaying) { stage.classList.add('sway'); requestAnimationFrame(tick); }
  }

  /* ---------- catálogo ---------- */
  const OBRAS = [
    { title: 'Elfoardo & Homem Espeto', eyebrow: 'Quadrinhos · Taboas City', desc: 'Uma cidade cheia de contrastes, onde heróis, figuras improváveis e forças que agem nos bastidores se cruzam.', tags: ['Quadrinhos', 'Super-heróis'], href: '/universos/taboas-city/', cover: '', back: '' },
    { title: 'Antes Que Você Fosse Embora', eyebrow: 'Romance', desc: 'Gabriel tenta manter o coração protegido. Helena concilia um amor que começa a nascer com o cuidado da mãe, cuja memória está mudando.', tags: ['Romance', 'Recomeços'], href: '/universos/antes-que-voce-fosse-embora/', cover: '/capas/antes-frente.webp', back: '/capas/antes-verso.jpg' },
    { title: 'A Menina do Outro Lado', eyebrow: 'Suspense psicológico', desc: 'Quase vinte anos depois de um desaparecimento, uma especialista em áudio reconhece a própria voz infantil em uma gravação esquecida.', tags: ['Suspense', 'Mistério'], href: '/universos/a-menina-do-outro-lado/', cover: '/capas/menina-frente.jpg', back: '/capas/menina-verso.jpg' }
  ];
  // Lançamentos de 5 de janeiro: entram sozinhos no catálogo e na vitrine nessa data.
  const ANTES_DO_DIA = Date.now() < Date.parse('2027-01-05T00:00:00-03:00');
  const NOVOS = [
    { title: 'Doze Segundos', eyebrow: 'Suspense psicológico', desc: 'Um vídeo de doze segundos viraliza. Dias depois, um homem que aparece ao fundo é encontrado morto.', tags: ['Suspense', 'Mistério'], href: '/universos/doze-segundos/', cover: '/capas/doze-segundos.jpg', back: '', cta: 'Conhecer a obra' },
    { title: 'As Fitas de Konrad Weiss', eyebrow: 'Terror psicológico', desc: 'Algumas gravações deveriam ter permanecido esquecidas.', tags: ['Terror', 'Suspense'], href: '/universos/as-fitas-de-konrad-weiss/', cover: '/capas/konrad-capa.jpg', spine: '/capas/konrad-lombada.jpg', back: '', cta: 'Conhecer a obra' }
  ];
  const LANCADOS = ANTES_DO_DIA ? [] : NOVOS;
  // Antes da data, só a vitrine mostra os dois, com cadeado ao abrir.
  const emBreve = ANTES_DO_DIA ? NOVOS.map(o => Object.assign({ trancado: true }, o)) : [];
  const getJson = url => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
  const slug = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  // Obras cadastradas no painel do editor (Catálogo editorial) que ainda não têm página própria.
  function novas() {
    return getJson('/api/publications').then(data => {
      const seen = new Set();
      OBRAS.concat(NOVOS).forEach(o => { seen.add(o.href); seen.add(slug(o.title)); });
      return LANCADOS.concat(((data && data.publications) || []).filter(p => {
        if (!p.title || seen.has(p.href) || seen.has(slug(p.title))) return false;
        seen.add(p.href); seen.add(slug(p.title));
        return true;
      }).map(p => ({
        title: p.title, eyebrow: p.universe || 'Lançamento', desc: p.description || '', tags: p.universe ? [p.universe] : ['Lançamento'],
        source: p.href, cover: p.cover || '', back: '', cta: 'Conhecer a obra',
        href: p.href.startsWith('/universos/') ? '/obra/?livro=' + encodeURIComponent(p.href) : p.href
      })));
    });
  }
  // Capa atual dos quadrinhos, vinda do painel.
  function capaTaboas() {
    return getJson('/api/gallery').then(data => {
      const all = (data && data.items) || [];
      const pick = type => all.filter(x => x.imageType === type).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0];
      const item = pick('hero-cover') || pick('selo-cover') || pick('cover');
      return item ? item.url : '';
    });
  }
  function todas() {
    return Promise.all([novas(), capaTaboas()]).then(([extra, capa]) =>
      [OBRAS[1], OBRAS[2]].concat(extra, Object.assign({}, OBRAS[0], { cover: capa }))); // HQ sempre por último
  }

  // Prateleira de obras; "except" retira a obra da página atual.
  function prateleira(host, except) {
    todas().then(list => {
      host.replaceChildren(...list.filter(o => o.href !== except).map(o => {
        const a = el('a', 'u-item');
        a.href = o.href;
        const h = holdBook(o);
        a.append(h.hold, el('small', '', o.eyebrow), el('strong', '', o.title));
        return a;
      }));
    });
  }

  window.Selo3D = { el, cull, semCorte, makeBook, holdBook, viewer, novas, todas, prateleira, obras: OBRAS, emBreve };
  document.querySelectorAll('[data-prateleira]').forEach(h => prateleira(h, h.dataset.prateleira));
})();
