/* Som do monitor de câmeras: tudo sintetizado com Web Audio, sem arquivos.
   Uso (dentro de um toque): const som = CamSom.criar(); som.ambiente(0); */
(function () {
  'use strict'; const rnd = (a, b) => a + Math.random() * (b - a);
  const mudos = () => Object.fromEntries(
    ['trocar', 'clique', 'fechar', 'ambiente', 'susto', 'mudo'].map(n => [n, () => {}]));
  function criar() {
    const AC = window.AudioContext || window.webkitAudioContext; let ctx;
    try { ctx = new AC(); } catch (e) { return mudos(); }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 0; lim.ratio.value = 20;
    lim.attack.value = 0.002; lim.release.value = 0.2; const master = ctx.createGain(), teto = ctx.createGain();
    teto.gain.value = 0.8; // folga para transientes que passam pelo compressor
    master.connect(lim); lim.connect(teto); teto.connect(ctx.destination);
    const buffer = marrom => {
      const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0, v = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1; v = (v + 0.02 * w) / 1.02; d[i] = marrom ? v * 3.5 : w;
      }
      return b;
    };
    const branco = buffer(false), marrom = buffer(true); let cena = null, atual = null, fechado = false;
    const acordar = () => {
      if (ctx.state !== 'running' && ctx.resume) { const p = ctx.resume(); if (p) p.catch(() => {}); }
    };
    const ganho = (v, dest) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };
    const filtro = (tipo, f, q, dest) => {
      const n = ctx.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q; n.connect(dest); return n;
    };
    const osc = (tipo, f, dest) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(dest); return o; };
    const ruido = (buf, dest) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(dest); return s; };
    // Envelope percussivo: sobe em `at` até `pico` e decai até sumir em `dur`.
    const env = (dest, t, pico, at, dur) => {
      const g = ganho(0, dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return g;
    };
    const toca = (s, t, dur) => { s.start(t); s.stop(t + dur + 0.05); return s; };
    const tom = (dest, t, tipo, f0, f1, pico, dur, at = 0.003) => {
      const o = toca(osc(tipo, f0, env(dest, t, pico, at, dur)), t, dur);
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    };
    const chiado = (dest, t, tipo, f, q, pico, dur, at = 0.002, buf = branco) =>
      toca(ruido(buf, filtro(tipo, f, q, env(dest, t, pico, at, dur))), t, dur);
    function novaCena() {
      const c = { g: ganho(0, master), fontes: [], timers: new Set() };
      // Caminho "distante": abafado, com eco de cômodo vazio.
      c.longe = filtro('lowpass', 900, 0.5, c.g); const eco = ctx.createDelay(1); eco.delayTime.value = 0.23;
      c.longe.connect(eco); eco.connect(ganho(0.35, filtro('lowpass', 600, 0.5, c.longe))); eco.connect(c.g);
      c.fixo = s => { s.start(); c.fontes.push(s); return s; };
      c.depois = (seg, fn) => {
        const id = setTimeout(() => {
          c.timers.delete(id); fn(ctx.currentTime + 0.05);
        }, seg * 1000);
        c.timers.add(id);
      };
      // Repete em intervalos; não acumula sons enquanto o contexto está suspenso.
      c.repete = (intervalo, fn, primeiro = intervalo()) => c.depois(primeiro, t => {
        if (ctx.state === 'running') fn(t); c.repete(intervalo, fn);
      });
      return c;
    }
    const zumbido = (c, pares) => pares.forEach(([f, v]) => c.fixo(osc('sine', f, ganho(v, c.g))));
    const leito = (c, buf, tipo, f, q, v) => {
      const g = ganho(v, c.g); c.fixo(ruido(buf, filtro(tipo, f, q, g))); return g;
    };
    const lfo = (c, f, prof, param) => c.fixo(osc('sine', f, ganho(prof, param)));
    const ambientes = [
      function loja(c) {
        zumbido(c, [[60, 0.05], [120, 0.035], [180, 0.012]]); const tubo = ganho(0.012, c.g);
        c.fixo(osc('sawtooth', 120, filtro('bandpass', 2800, 2, tubo)));
        const ar = leito(c, marrom, 'lowpass', 420, 0.7, 0.11); lfo(c, 0.13, 0.025, ar.gain);
        c.repete(() => rnd(3, 11), t => { // tubo falhando
          for (let i = 0, x = t; i < 4; i++, x += rnd(0.04, 0.13)) {
            tubo.gain.setValueAtTime(rnd(0, 0.004), x); tubo.gain.setValueAtTime(0.012, x + 0.03);
          }
          chiado(c.g, t, 'highpass', 4000, 1, 0.025, 0.05);
        });
      },
      function porao(c) {
        zumbido(c, [[46, 0.07], [46.7, 0.05], [92.5, 0.025], [138, 0.008]]);
        const res = leito(c, marrom, 'bandpass', 110, 9, 0.22); lfo(c, 0.07, 0.1, res.gain);
        c.repete(() => rnd(14, 22), t => { // ciclo da bomba de drenagem
          const dur = rnd(4, 6), g = ganho(0, c.g); g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(1, t + 0.7); g.gain.setValueAtTime(1, t + dur - 0.8);
          g.gain.linearRampToValueAtTime(0, t + dur);
          const motor = toca(osc('sawtooth', 35, filtro('lowpass', 320, 2, ganho(0.07, g))), t, dur);
          motor.frequency.setValueAtTime(35, t); motor.frequency.linearRampToValueAtTime(58, t + 0.9);
          toca(ruido(branco, filtro('bandpass', 650, 1.5, ganho(0.04, g))), t, dur);
          tom(c.g, t, 'square', 120, 60, 0.04, 0.08);      // relé liga
          tom(c.g, t + dur, 'sine', 90, 40, 0.12, 0.25);   // golpe no cano
        }, 3);
        c.repete(() => rnd(1.2, 5), t => {
          const f = rnd(700, 1300); tom(c.longe, t, 'sine', f, f * 1.9, rnd(0.05, 0.11), 0.09);
        });
      },
      function cozinha(c) {
        zumbido(c, [[60, 0.035], [120, 0.04], [240, 0.008]]);
        const geladeira = leito(c, marrom, 'lowpass', 220, 1, 0.09); lfo(c, 0.09, 0.03, geladeira.gain);
        const motor = osc('triangle', 196, filtro('lowpass', 900, 1, ganho(0.01, c.g)));
        c.fixo(motor); lfo(c, 0.8, 2.5, motor.frequency); // oscilação do gravador
        const fita = leito(c, branco, 'highpass', 5000, 0.5, 0.008); lfo(c, 6.5, 0.002, fita.gain); let tic = false;
        c.repete(() => 1, t => {
          tic = !tic; chiado(c.g, t, 'bandpass', tic ? 2600 : 1900, 8, 0.12, 0.04);
        });
      }
    ];
    const eventos = [
      function batidas(c, t) { // três, pausa, duas
        [0, 0.38, 0.76, 1.9, 2.28].forEach(d => {
          tom(c.longe, t + d, 'sine', 170, 75, 0.22, 0.18); chiado(c.longe, t + d, 'bandpass', 420, 4, 0.25, 0.09);
        });
      },
      function rangido(c, t) {
        const dur = rnd(1.2, 2.2), g = env(c.longe, t, 0.09, dur * 0.5, dur);
        const o = toca(osc('sawtooth', 70, filtro('bandpass', 620, 12, g)), t, dur);
        for (let d = 0; d < dur; d += 0.15) o.frequency.linearRampToValueAtTime(rnd(55, 110), t + d + 0.15);
      },
      function passos(c, t) {
        for (let i = 0; i < 6; i++) {
          const x = t + i * 0.62 + rnd(-0.04, 0.04), v = 0.12 + 0.18 * Math.sin(Math.PI * (i + 0.5) / 6);
          chiado(c.longe, x, 'lowpass', 300, 1, v, 0.16, 0.008); tom(c.longe, x, 'sine', 95, 50, v * 0.5, 0.14);
        }
      }
    ];
    function parar() {
      const c = cena; cena = atual = null; if (!c) return; c.timers.forEach(clearTimeout); c.timers.clear();
      const t = ctx.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t);
      c.g.gain.linearRampToValueAtTime(0, t + 0.8); c.fontes.forEach(s => s.stop(t + 0.85));
      setTimeout(() => c.g.disconnect(), 1200);
    }
    // Destrava o áudio no iOS enquanto ainda estamos dentro do toque.
    acordar(); const s0 = ctx.createBufferSource(); s0.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s0.connect(ctx.destination); s0.start(0);
    const api = {
      ambiente(i) { // índice fora de 0..2 apenas silencia o ambiente
        acordar(); if (i === atual) return; parar(); if (!ambientes[i]) return;
        const c = cena = novaCena(), t = ctx.currentTime; atual = i;
        c.g.gain.setValueAtTime(0, t); c.g.gain.linearRampToValueAtTime(0.65, t + 1.2); // ambiente abaixo dos efeitos
        ambientes[i](c);
        c.repete(() => rnd(25, 60), x => eventos[Math.floor(rnd(0, eventos.length))](c, x), rnd(15, 30));
      },
      trocar() {
        acordar(); const t = ctx.currentTime + 0.01;
        for (let d = 0; d < 0.22; d += 0.028) // estática picotada
          chiado(master, t + d, 'bandpass', rnd(1500, 4500), 0.6, rnd(0.1, 0.25), 0.035);
        tom(master, t + 0.03, 'square', 1480, 1480, 0.04, 0.07);
        tom(master, t + 0.2, 'square', 150, 55, 0.14, 0.11); // chunk
        chiado(master, t + 0.2, 'lowpass', 1200, 1, 0.22, 0.06);
      },
      clique() {
        acordar(); const t = ctx.currentTime + 0.005; chiado(master, t, 'highpass', 2500, 0.7, 0.7, 0.03, 0.001);
        tom(master, t, 'triangle', 1100, 700, 0.25, 0.03, 0.001);
      },
      susto() {
        acordar(); const t = ctx.currentTime + 0.01;
        [41, 43.5, 58, 87].forEach(f => tom(master, t, 'sawtooth', f, f * 1.5, 0.07, 2.1, 1.5));
        chiado(master, t, 'lowpass', 500, 2, 0.28, 2.1, 1.5, marrom);
      },
      mudo(sim) {
        if (!sim) acordar(); master.gain.setTargetAtTime(sim ? 0 : 1, ctx.currentTime, 0.03);
      },
      fechar() {
        if (fechado) return; parar(); fechado = true; const p = ctx.close && ctx.close(); if (p) p.catch(() => {});
      }
    };
    // Depois de fechar(), tudo vira no-op.
    for (const n of Object.keys(api)) {
      const f = api[n]; api[n] = x => { if (!fechado) f(x); };
    }
    return api;
  }
  window.CamSom = { criar };
})();
