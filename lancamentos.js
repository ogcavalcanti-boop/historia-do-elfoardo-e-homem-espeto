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
  copy.append(el('small', '', 'Próximos lançamentos'), el('h2', '', '5 de janeiro'), el('p', '', 'Dois novos títulos chegam ao catálogo da Selo Cavalcanti.'));
  const books = el('div', 'lanc-books');
  books.setAttribute('aria-hidden', 'true');
  ['Novo título I', 'Novo título II'].forEach(title => books.append(holdBook({ title, desc: 'Em breve.', tags: ['05 · 01'], eyebrow: 'Selo Cavalcanti', cover: '', back: '' }).hold));
  box.append(copy, books);
  host.append(box);
})();
