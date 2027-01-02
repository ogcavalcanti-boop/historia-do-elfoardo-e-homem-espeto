/* Cenário público de Doze Segundos: textos de apresentação, sem spoiler. */
(() => {
  'use strict';
  const alvo = document.getElementById('cenario');
  if (!alvo || !window.UniversoDoze) return;
  const t = (title, text) => ({ title, text });
  const spots = {
    laura: t('Laura Mendes', 'Videomaker, 29 anos. Às quintas, filma Santos quando a cidade acha que ninguém está olhando.'),
    camera: t('A filmadora', 'Março de 2009. Ela pesava mais do que a menina esperava.\n\n“Segura com as duas mãos”, disse o pai.'),
    agua: t('O canal', 'Do outro lado, as luzes do Guarujá tremem. A água é a única coisa que não pede para ninguém sorrir.'),
    boia: t('A boia', '“É só uma boia.”\n\nHá frases que uma criança repete até acreditar.'),
    lancha: t('A lancha', 'Uma lancha deixa o píer com as luzes apagadas. Alguém estava filmando.'),
    navio: t('O porto', 'Quando um navio entra no canal, devagar, parece que é a cidade que se mexe.'),
    janela: t('A janela acesa', 'Quem assiste também pode estar sendo assistido.'),
    arvore: t('A árvore', 'Daqui dá para ver a mureta inteira sem ser visto.'),
    poste: t('O homem ao fundo', 'Ele aparece no vídeo por poucos segundos. Dias depois, é encontrado morto.'),
    vela: t('A vela', 'Alguém acende uma vela nesta mureta todo dia catorze.'),
    celular: t('A localização', '“Aparece que você está na Ponta da Praia.”\n\nA mãe sempre sabe onde Laura está.'),
    envelope: t('O envelope', 'Quem assiste a um vídeo doze vezes vê um tapa. Quem assiste quinhentas começa a ver a sala inteira.')
  };
  const root = alvo.attachShadow({ mode: 'open' });
  const folha = href => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; root.append(l); return l; };
  const bloco = document.createElement('div'); bloco.className = 'pub'; bloco.style.visibility = 'hidden';
  folha('/doze-universo.css?v=3').onload = () => { bloco.style.visibility = ''; };
  const titulo = document.createElement('h2'); titulo.textContent = 'O cenário';
  const conta = document.createElement('span'); conta.className = 'conta';
  const { cena, folhaMsg, esconder } = window.UniversoDoze.montarCena(spots, conta, 'pistas');
  bloco.append(titulo, conta, cena);
  root.append(bloco, folhaMsg);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !folhaMsg.hidden) esconder(); });
  // a mensagem fecha quando o cenário sai da tela
  new IntersectionObserver(([v]) => { if (!v.isIntersecting) folhaMsg.hidden = true; }).observe(alvo);
})();
