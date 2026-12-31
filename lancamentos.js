/* Aviso dos próximos lançamentos. Some sozinho quando a data chega (horário de Brasília). */
(() => {
  const DATA = new Date('2027-01-05T00:00:00-03:00');
  const host = document.querySelector('[data-lancamentos]');
  if (!host) return;
  if (Date.now() >= DATA.getTime()) { host.remove(); return; }
  const { el, holdBook } = window.Selo3D;
  host.className = 'lanc';
  const box = el('div', 'lanc-box');
  const copy = el('div', 'lanc-copy');
  copy.append(el('small', '', 'Próximos lançamentos'), el('h2', '', '5 de janeiro'), el('p', '', 'Doze Segundos e As Fitas de Konrad Weiss chegam ao catálogo da Selo Cavalcanti.'));
  const books = el('div', 'lanc-books');
  [
    { title: 'Doze Segundos', cover: '/capas/doze-segundos.jpg', desc: 'Em breve.', tags: ['05 · 01'] },
    { title: 'As Fitas de Konrad Weiss', cover: '/capas/konrad-capa.jpg', spine: '/capas/konrad-lombada.jpg', tags: ['05 · 01'],
      desc: 'Algumas gravações deveriam ter permanecido esquecidas. O que essas fitas registram — e por que alguém tentou deixá-las para trás?' }
  ].forEach(data => {
    const item = el('div', 'lanc-book');
    item.append(holdBook(Object.assign({ eyebrow: 'Selo Cavalcanti', back: '' }, data)).hold, el('strong', '', data.title));
    books.append(item);
  });
  box.append(copy, books);
  host.append(box);
})();
