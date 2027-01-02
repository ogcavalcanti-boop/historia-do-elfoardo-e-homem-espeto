/* Cadeado sobre a capa dos lançamentos ainda fechados. Apenas visual: a trava do texto é no servidor. */
window.SeloCadeado = exclusivo => {
  const box = document.createElement('div');
  box.className = 'sc-cadeado';
  box.setAttribute('role', 'note');
  box.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3M5 11h14v10H5zM12 15v3"/></svg></i>';
  box.insertAdjacentHTML('beforeend', exclusivo ? '<p>Exclusivo para <b>assinantes e criadores</b>.</p>' : '<p>Esta obra só vai estar disponível em <b>5 de janeiro</b>.</p>');
  return box;
};
