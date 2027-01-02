/* Livro 3D da página de Doze Segundos. */
(() => {
  'use strict';
  const livro = document.getElementById('livro3d');
  if (livro && window.Selo3D) {
    livro.replaceChildren();
    window.Selo3D.viewer(livro, { title: 'Doze Segundos', cover: '/capas/doze-segundos.jpg', back: '', desc: 'Um vídeo de doze segundos viraliza. Dias depois, um homem que aparece ao fundo é encontrado morto.', eyebrow: 'Selo Cavalcanti', tags: ['Suspense', 'Mistério'] });
    livro.querySelectorAll('button').forEach(b => { if (b.textContent.trim().toLowerCase() === 'abrir') b.remove(); });
  }
})();
