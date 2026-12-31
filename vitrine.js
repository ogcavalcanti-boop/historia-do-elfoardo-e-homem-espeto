/* Vitrine 3D da Selo Cavalcanti. Apenas visual: não lê nem altera login, assinatura ou pagamento.
   As capas são os mesmos arquivos já publicados no site, sem recorte nem filtro. */
(() => {
  'use strict';
  const hero = document.getElementById('inicio');
  if (!hero || typeof publications === 'undefined' ) return;

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (cls, text, label) => {
    const b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  };
  const pad = n => String(n).padStart(2, '0');

  // Capas definidas por endereço da obra, sem depender da ordem do carrossel antigo.
  const COVERS = {
    '/universos/taboas-city/': { cover: '/api/comic-image/8aa7d5a0-0882-4963-9d9b-d2d2810d1e6a', back: '' },
    '/universos/antes-que-voce-fosse-embora/': { cover: '/capas/antes-frente.webp', back: '/capas/antes-verso.jpg' },
    '/universos/a-menina-do-outro-lado/': { cover: '/capas/menina-frente.jpg', back: '/capas/menina-verso.jpg' }
  };
  const books = publications.map(p => Object.assign({
    title: p.title, eyebrow: p.eyebrow, desc: p.description, tags: p.tags.slice(), href: p.href, cta: p.button
  }, COVERS[p.href] || { cover: '', back: '' }));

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
    spine.append(el('span', '', data.title), el('b', '', 'SC'));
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

  /* ---------- palco ---------- */
  const stage = el('div', 'vt');
  const row = el('div', 'vt-row');
  const tag = el('div', 'vt-tag');
  const ruler = el('div', 'vt-ruler');
  const info = el('div', 'vt-info');
  const meta = el('div', 'vt-meta');
  const title = el('h2', 'vt-title');
  const desc = el('p', 'vt-desc');
  const nav = el('div', 'vt-arrows');
  const prev = button('', '←', 'Livro anterior');
  const next = button('', '→', 'Próximo livro');
  const views = el('div', 'vt-views');
  views.setAttribute('role', 'group');
  views.setAttribute('aria-label', 'Modo de exibição');
  const wave = button('', 'Onda');
  const shelf = button('', 'Estante');
  views.append(wave, shelf);
  nav.append(prev, next);
  info.append(meta, title, desc);
  stage.append(views, tag, row, ruler, info, nav);
  hero.append(stage);
  document.body.classList.add('vitrine');

  let active = 0, view = 'wave', items = [];

  function build() {
    row.replaceChildren();
    ruler.replaceChildren();
    items = books.map((data, i) => {
      const slot = button('vt-slot', undefined, 'Ver ' + data.title);
      slot.append(holdBook(data).hold);
      slot.addEventListener('click', () => {
        if (swiped) return;
        if (i === active) openDetail(i, slot); else select(i);
      });
      row.append(slot);
      const mark = button('', pad(i + 1), 'Destacar ' + data.title);
      mark.addEventListener('click', () => select(i));
      ruler.append(mark);
      return slot;
    });
    select(Math.min(active, books.length - 1));
  }

  function select(i) {
    const n = books.length;
    active = (i + n) % n;
    items.forEach((slot, index) => {
      let o = index - active;
      if (o > n / 2) o -= n;
      if (o < -n / 2) o += n;
      slot.style.setProperty('--o', o);
      slot.style.setProperty('--a', Math.abs(o));
      slot.classList.toggle('on', o === 0);
      [...ruler.children][index].classList.toggle('on', o === 0);
    });
    const data = books[active];
    tag.textContent = data.tags.join(' · ');
    meta.replaceChildren(el('b', '', pad(active + 1) + ' / ' + pad(n)), el('span', '', data.eyebrow));
    title.textContent = data.title;
    desc.textContent = data.desc;
  }

  function setView(name) {
    view = name;
    stage.classList.toggle('shelf', name === 'shelf');
    wave.setAttribute('aria-pressed', String(name === 'wave'));
    shelf.setAttribute('aria-pressed', String(name === 'shelf'));
  }
  wave.addEventListener('click', () => setView('wave'));
  shelf.addEventListener('click', () => setView('shelf'));
  prev.addEventListener('click', () => select(active - 1));
  next.addEventListener('click', () => select(active + 1));
  stage.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    select(active + (e.key === 'ArrowRight' ? 1 : -1));
  });
  let start = null, swiped = false;
  row.addEventListener('pointerdown', e => { start = { x: e.clientX, y: e.clientY }; swiped = false; });
  row.addEventListener('pointerup', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) { swiped = true; select(active + (dx < 0 ? 1 : -1)); }
  });

  /* ---------- detalhe: girar 360° e abrir a capa ---------- */
  const detail = el('div', 'vd');
  detail.hidden = true;
  detail.setAttribute('role', 'dialog');
  detail.setAttribute('aria-modal', 'true');
  const close = button('vd-close', '← Voltar');
  const view3d = el('div', 'vd-stage');
  const hint = el('div', 'vd-hint', 'Arraste para girar 360°');
  const controls = el('div', 'vd-controls');
  const side = el('div', 'vd-side');
  detail.append(close, view3d, hint, controls, side);
  document.body.append(detail);

  let current = null, angle = -25, opener = null, grab = null;
  const rotate = () => {
    if (!current) return;
    current.style.setProperty('--ry', angle + 'deg');
    // Cada face escurece conforme se afasta da luz, que vem da frente e um pouco da esquerda.
    const shade = normal => (0.55 * (1 - Math.max(0, Math.cos((angle + normal + 20) * Math.PI / 180)))).toFixed(3);
    current.style.setProperty('--shade-front', shade(0));
    current.style.setProperty('--shade-spine', shade(-90));
    current.style.setProperty('--shade-back', (shade(180) * .5).toFixed(3));
    current.style.setProperty('--glare', (50 + 60 * Math.sin(angle * Math.PI / 180)).toFixed(1) + '%');
  };
  function turn(to) {
    current.classList.remove('open');
    openBtn.textContent = 'Abrir capa';
    angle = to + Math.round((angle - to) / 360) * 360;
    rotate();
  }
  [['Capa', -25], ['Lombada', 90], ['Verso', 180]].forEach(([name, deg]) => {
    const b = button('', name);
    b.addEventListener('click', () => turn(deg));
    controls.append(b);
  });
  const openBtn = button('', 'Abrir capa');
  openBtn.addEventListener('click', () => {
    if (current.classList.contains('open')) { turn(-25); return; }
    turn(12);
    current.classList.add('open');
    openBtn.textContent = 'Fechar capa';
  });
  controls.append(openBtn);

  function openDetail(i, from) {
    const data = books[i];
    opener = from;
    const made = holdBook(data);
    current = made.book;
    angle = -25;
    openBtn.textContent = 'Abrir capa';
    rotate();
    view3d.replaceChildren(made.hold);
    const link = el('a', 'vd-cta', data.cta);
    link.href = data.href;
    const list = el('div', 'vd-tags');
    data.tags.forEach(t => list.append(el('span', '', t)));
    side.replaceChildren(el('small', '', data.eyebrow), el('h2', '', data.title), el('p', '', data.desc), list, link);
    detail.setAttribute('aria-label', data.title);
    detail.hidden = false;
    document.body.style.overflow = 'hidden';
    close.focus();
  }
  function closeDetail() {
    detail.hidden = true;
    document.body.style.overflow = '';
    current = null;
    view3d.replaceChildren();
    if (opener) opener.focus();
  }
  close.addEventListener('click', closeDetail);
  detail.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDetail();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { angle += e.key === 'ArrowRight' ? 30 : -30; rotate(); }
    else if (e.key === 'Tab') {
      const focusable = [...detail.querySelectorAll('button,a[href]')];
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  view3d.addEventListener('pointerdown', e => {
    grab = { x: e.clientX, angle };
    view3d.setPointerCapture(e.pointerId);
    view3d.classList.add('dragging');
  });
  view3d.addEventListener('pointermove', e => { if (grab) { angle = grab.angle + (e.clientX - grab.x) * .6; rotate(); } });
  const release = () => { grab = null; view3d.classList.remove('dragging'); };
  view3d.addEventListener('pointerup', release);
  view3d.addEventListener('pointercancel', release);

  /* ---------- carrossel de destaque: livro de pé, frente e verso ---------- */
  const side3d = document.querySelector('#featuredPublication .covers-side');
  if (side3d && typeof applyFeaturedBookConfig === 'function') {
    const pair = el('a', 'fb-pair');
    side3d.append(pair);
    let shown = '';
    const renderPair = () => {
      // Uma foto de destaque cadastrada no painel tem prioridade sobre os livros em 3D.
      const photo = side3d.classList.contains('has-full-photo');
      side3d.classList.toggle('has-pair', !photo);
      pair.hidden = photo;
      let data = books.find(b => b.href === publications[publicationIndex].href);
      if (photo || !data) return;
      // Capa enviada no painel especificamente para este carrossel.
      const own = typeof publicationCoverUrls === 'undefined' ? '' :
        publicationIndex === 1 ? publicationCoverUrls.romance : publicationIndex === 2 ? publicationCoverUrls.suspense : '';
      if (own) data = Object.assign({}, data, { cover: own });
      pair.href = data.href;
      pair.setAttribute('aria-label', 'Abrir ' + data.title);
      const state = publicationIndex + '|' + data.cover;
      if (shown === state) return;
      shown = state;
      const back = holdBook(data), front = holdBook(data);
      back.hold.classList.add('fb-back');
      front.hold.classList.add('fb-front');
      pair.replaceChildren(back.hold, front.hold);
    };
    const original = applyFeaturedBookConfig;
    applyFeaturedBookConfig = function () { original(); renderPair(); };
    renderPair();
    // O gesto de deslizar continua trocando de obra.
    let from = null, moved = false;
    pair.addEventListener('pointerdown', e => { from = e.clientX; moved = false; });
    pair.addEventListener('pointerup', e => {
      if (from !== null && Math.abs(e.clientX - from) > 42) { moved = true; stepPublication(e.clientX < from ? 1 : -1); }
      from = null;
    });
    pair.addEventListener('click', e => { if (moved) e.preventDefault(); });
    pair.addEventListener('dragstart', e => e.preventDefault());
  }

  setView(view);
  build();

  /* Outras capas de capítulo já publicadas entram como volumes; a sinopse do suspense segue o painel. */
  const getJson = url => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all([getJson('/api/gallery'), getJson('/api/suspense-world')]).then(([gallery, suspense]) => {
    let changed = false;
    const synopsis = suspense && suspense.world && suspense.world.synopsis;
    const menina = books.find(b => b.href === publications[2].href);
    if (synopsis && menina) { menina.desc = synopsis; changed = true; }
    const all = (gallery && gallery.items) || [];
    let covers = all.filter(x => x.imageType === 'hero-cover');
    if (!covers.length) covers = all.filter(x => x.imageType === 'selo-cover');
    const main = all.find(x => books[0].cover.endsWith('/' + x.id));
    const seen = new Set([String((main && main.chapter) || '1')]);
    covers.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    covers.forEach(item => {
      const chapter = String(item.chapter || '1');
      if (seen.has(chapter) || books[0].cover.endsWith('/' + item.id)) return;
      seen.add(chapter);
      books.push(Object.assign({}, books[0], { title: books[0].title + ' · Capítulo ' + pad(chapter), cover: item.url }));
      changed = true;
    });
    if (changed) build();
  });
})();
