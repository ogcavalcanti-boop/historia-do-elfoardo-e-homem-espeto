/* Toca-fitas do universo privado: chiado, motor e voz. Os textos chegam do servidor depois da senha. */
(() => {
  'use strict';
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const VOZES = { narrador: { rate: .82, pitch: .7 }, mulher: { rate: 1.02, pitch: 1.35 }, homem: { rate: .9, pitch: .45 }, medo: { rate: .72, pitch: 1.1 } };
  const NOMES = { narrador: 'Narração', mulher: 'Voz feminina', homem: 'Voz masculina', medo: 'Voz na fita' };

  const FEMININA = /luciana|francisca|maria|joana|catarina|fernanda|let[ií]cia|vit[óo]ria|female|feminin|flo|sandy|shelley/i;
  const MASCULINA = /felipe|ant[oô]nio|daniel|ricardo|thiago|julio|donato|\bmale\b|masculin|reed|eddy|rocko/i;
  const nota = v => (/premium|enhanced|aprimorad|natural|neural|online/i.test(v.name + v.voiceURI) ? 4 : 0) + (/^pt[-_]BR/i.test(v.lang) ? 2 : 0) - (/eloquence|flo|sandy|shelley|reed|eddy|rocko|grand/i.test(v.name + v.voiceURI) ? 1 : 0);

  function deck(fitas, gravacoes, senha, opcoes = {}) {
    // leitores só ouvem; enviar e remover gravação é do editor
    const endereco = opcoes.audio || '/api/admin/konrad-universo';
    let ctx = null, atual = null, ruido = null;
    const tem = new Set(gravacoes || []);
    const fala = window.speechSynthesis || null;
    if (fala) fala.getVoices();

    const contexto = () => {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!ctx) {
        ctx = new C();
        ruido = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
        const d = ruido.getChannelData(0);
        let marrom = 0;
        for (let i = 0; i < d.length; i++) {
          const branco = Math.random() * 2 - 1;
          marrom = (marrom + .02 * branco) / 1.02;
          d[i] = branco * .22 + marrom * 1.6 + (Math.random() < .00012 ? (Math.random() - .5) * 3 : 0);
        }
      }
      ctx.resume();
      return ctx;
    };
    // estalo da tecla do toca-fitas
    const estalo = () => {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'square';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(40, t + .06);
      g.gain.setValueAtTime(.35, t);
      g.gain.exponentialRampToValueAtTime(.001, t + .09);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + .1);
    };
    // chiado, zumbido da rede e motor, enquanto a fita roda
    const fundo = nos => {
      const chiado = ctx.createBufferSource(), passa = ctx.createBiquadFilter(), vol = ctx.createGain();
      chiado.buffer = ruido; chiado.loop = true;
      passa.type = 'bandpass'; passa.frequency.value = 1800; passa.Q.value = .35;
      vol.gain.value = .11;
      chiado.connect(passa).connect(vol).connect(ctx.destination);
      chiado.start(); nos.push(chiado);
      [[60, .035], [47, .025]].forEach(([f, v]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; g.gain.value = v;
        o.connect(g).connect(ctx.destination);
        o.start(); nos.push(o);
      });
    };
    // gravação real com cara de fita velha: banda estreita, saturação e rotação instável
    const fitaVelha = (buffer, nos) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const alta = ctx.createBiquadFilter(), baixa = ctx.createBiquadFilter(), satura = ctx.createWaveShaper();
      alta.type = 'highpass'; alta.frequency.value = 380;
      baixa.type = 'lowpass'; baixa.frequency.value = 2900;
      const curva = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curva[i] = Math.tanh((i / 511.5 - 1) * 3);
      satura.curve = curva;
      const atraso = ctx.createDelay(.1), saida = ctx.createGain();
      atraso.delayTime.value = .012;
      [[.6, .004], [7.3, .0007]].forEach(([f, p]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; g.gain.value = p;
        o.connect(g).connect(atraso.delayTime);
        o.start(); nos.push(o);
      });
      saida.gain.value = .85;
      src.connect(alta).connect(baixa).connect(satura).connect(atraso).connect(saida).connect(ctx.destination);
      nos.push(src);
      return src;
    };

    const parar = () => {
      if (!atual) return;
      const a = atual;
      atual = null;
      a.vivo = false;
      a.tempos.forEach(clearTimeout);
      clearInterval(a.relogio);
      if (fala) fala.cancel();
      a.nos.forEach(n => { try { n.stop(); } catch (e) {} });
      estalo();
      a.ui.caixa.classList.remove('tocando');
      a.ui.play.textContent = '▶ Tocar';
    };

    const mostrar = (ui, linha) => {
      const p = el('p', 'linha ' + linha.quem);
      p.append(el('small', '', NOMES[linha.quem] || ''), document.createTextNode(linha.texto));
      ui.texto.append(p);
      ui.texto.scrollTop = ui.texto.scrollHeight;
    };
    // sem voz no aparelho: as falas aparecem como legenda
    const legendas = a => {
      let t = 600;
      a.falas.forEach(l => { a.tempos.push(setTimeout(() => mostrar(a.ui, l), t)); t += 1200 + l.texto.length * 65; });
      a.tempos.push(setTimeout(() => { if (atual === a) parar(); }, t + 800));
    };

    const tocar = (i, ui) => {
      if (atual && atual.ui === ui) return parar();
      parar();
      const a = { ui, vivo: true, nos: [], tempos: [], falas: fitas[i].falas || [], seg: 0 };
      atual = a;
      ui.texto.replaceChildren();
      ui.caixa.classList.add('tocando');
      ui.play.textContent = '■ Parar';
      a.relogio = setInterval(() => { a.seg++; ui.contador.textContent = String(a.seg).padStart(4, '0'); }, 1000);
      if (contexto()) { estalo(); fundo(a.nos); }

      if (tem.has(String(i)) && ctx) {
        a.falas.forEach((l, k) => a.tempos.push(setTimeout(() => mostrar(ui, l), 500 + k * 2600)));
        fetch(endereco + '?fita=' + i, { headers: { Authorization: 'Bearer ' + senha }, cache: 'no-store' })
          .then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then(b => new Promise((ok, erro) => ctx.decodeAudioData(b, ok, erro)))
          .then(buffer => {
            if (!a.vivo) return;
            const src = fitaVelha(buffer, a.nos);
            src.onended = () => { if (atual === a) parar(); };
            src.start(ctx.currentTime + .4);
          })
          .catch(() => { if (a.vivo) ui.aviso.textContent = 'Não consegui tocar essa gravação.'; });
        return;
      }
      if (!fala || !window.SpeechSynthesisUtterance) return legendas(a);
      // voz de homem e de mulher de verdade quando o aparelho tiver; as melhorias instaladas vêm primeiro
      const vozes = fala.getVoices().filter(v => /^pt/i.test(v.lang))
        .sort((x, y) => nota(y) - nota(x));
      const feminina = vozes.find(v => FEMININA.test(v.name)) || vozes[0];
      const masculina = vozes.find(v => MASCULINA.test(v.name));
      const escolher = quem => quem === 'homem' || quem === 'narrador' ? (masculina || feminina) : feminina;
      let comecou = false;
      a.falas.forEach((linha, k) => {
        const u = new SpeechSynthesisUtterance(linha.texto);
        const t = VOZES[linha.quem] || VOZES.narrador;
        const voz = escolher(linha.quem), homem = voz && voz === masculina;
        u.lang = voz ? voz.lang : 'pt-BR';
        if (voz) u.voice = voz;
        u.rate = t.rate;
        // com voz masculina real não precisa forçar o grave, que soa artificial
        u.pitch = homem ? (linha.quem === 'narrador' ? .9 : 1) : (feminina === voz && !masculina ? t.pitch : (linha.quem === 'medo' ? 1.08 : 1));
        u.onstart = () => { comecou = true; if (a.vivo) mostrar(ui, linha); };
        if (k === a.falas.length - 1) u.onend = () => a.tempos.push(setTimeout(() => { if (atual === a) parar(); }, 1400));
        fala.speak(u);
      });
      a.tempos.push(setTimeout(() => { if (a.vivo && !comecou) { fala.cancel(); legendas(a); } }, 3500));
    };

    const enviar = async (i, arquivo, ui) => {
      ui.aviso.textContent = 'Enviando...';
      try {
        const r = await fetch('/api/admin/konrad-universo?fita=' + i, { method: 'PUT',
          headers: { Authorization: 'Bearer ' + senha, 'Content-Type': arquivo.type || 'audio/mp4' }, body: arquivo });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Falha no envio.');
        tem.add(String(i)); ui.marcar();
        ui.aviso.textContent = 'Gravação salva. Toque a fita para ouvir.';
      } catch (e) { ui.aviso.textContent = e.message; }
    };
    const remover = async (i, ui) => {
      const r = await fetch('/api/admin/konrad-universo?fita=' + i, { method: 'DELETE', headers: { Authorization: 'Bearer ' + senha } });
      if (r.ok) { tem.delete(String(i)); ui.marcar(); ui.aviso.textContent = 'Voltou para a voz do aparelho.'; }
    };

    function cassete(f, i) {
      const item = el('div', 'item');
      const caixa = el('button', 'cassete');
      caixa.type = 'button';
      caixa.setAttribute('aria-label', 'Tocar ou parar a fita ' + f.label);
      const etiqueta = el('span', 'etiqueta');
      etiqueta.append(el('b', '', f.label), el('em', '', 'LADO A'));
      const janela = el('span', 'janela');
      janela.append(el('i', 'rolo a'), el('i', 'visor'), el('i', 'rolo b'));
      const base = el('span', 'base');
      base.append(el('i'), el('i'), el('i'), el('i'));
      caixa.append(etiqueta, janela, base);
      const painel = el('div', 'painel');
      const play = el('button', 'play', '▶ Tocar');
      play.type = 'button';
      const contador = el('span', 'contador', '0000');
      const vu = el('span', 'vu');
      for (let k = 0; k < 12; k++) vu.append(el('i'));
      painel.append(play, vu, contador);
      const texto = el('div', 'transcricao');
      texto.setAttribute('aria-live', 'polite');
      const extras = el('div', 'extras');
      const rotulo = el('label', 'enviar', 'Usar uma gravação real');
      const campo = el('input');
      campo.type = 'file';
      campo.accept = 'audio/*';
      rotulo.append(campo);
      const tirar = el('button', 'tirar', 'Remover gravação');
      tirar.type = 'button';
      const aviso = el('span', 'aviso');
      aviso.setAttribute('role', 'status');
      extras.append(rotulo, tirar, aviso);
      const ui = { caixa: item, play, contador, texto, aviso, marcar: () => { tirar.hidden = !tem.has(String(i)); } };
      ui.marcar();
      caixa.addEventListener('click', () => tocar(i, ui));
      play.addEventListener('click', () => tocar(i, ui));
      campo.addEventListener('change', () => { const a = campo.files[0]; campo.value = ''; if (a) { parar(); enviar(i, a, ui); } });
      tirar.addEventListener('click', () => { parar(); remover(i, ui); });
      item.append(caixa, el('span', 'note', f.note), painel, texto);
      if (opcoes.leitor) item.append(aviso); else item.append(extras);
      return item;
    }
    return { cassete, parar, fechar: () => { parar(); if (ctx) ctx.close(); ctx = null; } };
  }
  window.FitasKonrad = { deck };
})();
