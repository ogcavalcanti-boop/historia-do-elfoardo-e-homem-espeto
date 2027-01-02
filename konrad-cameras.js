/* Sala de câmeras do universo de Konrad Weiss: três cenários em 3D com filtro de VHS.
   Este arquivo só desenha o lugar; nomes e textos dos objetos chegam do servidor. */
(() => {
  'use strict';
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const CSS = `
.cam{position:fixed;inset:0;z-index:1600;background:#000;color:#d8e4d8;display:flex;flex-direction:column;font:22px/1.1 VT323,"Courier New",monospace;touch-action:none}
.cam .visor{position:relative;flex:1;min-height:0;overflow:hidden}
.cam canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cam .osd{position:absolute;left:14px;right:14px;top:max(12px,env(safe-area-inset-top));display:flex;justify-content:space-between;gap:10px;text-shadow:2px 0 #c21f2b80,-2px 0 #2a8f9a80;pointer-events:none}
.cam .osd b{font-weight:400;display:block}.cam .rec:before{content:"● ";color:#e0303c;animation:camp 1.2s steps(1) infinite}
@keyframes camp{50%{opacity:0}}
.cam button{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;border:2px solid #d8e4d866;background:#000b;color:#d8e4d8;min-height:44px;padding:4px 12px}
.cam button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.cam button[aria-pressed="true"]{background:#d8e4d8;color:#000;border-color:#d8e4d8}
.cam .alvo{position:absolute;width:44px;height:44px;min-height:0;margin:-22px 0 0 -22px;padding:0;border:0;background:none}
.cam .alvo:after{content:"";position:absolute;inset:13px;border:2px solid #d8e4d8;box-shadow:0 0 10px #000;opacity:.75;animation:campulso 2.4s ease-in-out infinite}
.cam .alvo.visto:after{background:#d8e4d8;animation:none;opacity:.4}
@keyframes campulso{50%{transform:scale(1.35);opacity:.3}}
.cam .barra{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px 10px max(10px,env(safe-area-inset-bottom));border-top:2px solid #d8e4d833}
.cam .barra button[data-cam]{display:flex;flex-direction:column;justify-content:center}
.cam .barra small{font-size:16px;opacity:.75}
.cam .menor{font-size:19px}
.cam .ficha{position:absolute;left:10px;right:10px;bottom:10px;max-width:520px;margin:auto;max-height:70%;overflow:auto;background:#050805f2;border:2px solid #d8e4d8;padding:16px;touch-action:pan-y;box-shadow:0 0 40px #000}
.cam .ficha h3{font:400 26px/1.1 VT323,monospace;margin:0 0 10px}
.cam .ficha p{font:17px/1.6 "DM Sans",system-ui,sans-serif;margin:0 0 14px}
.cam .aviso{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:30px}
.cam [hidden]{display:none!important}
@media (prefers-reduced-motion:reduce){.cam .alvo:after,.cam .rec:before{animation:none}}`;

  /* ---------- ruído procedural ---------- */
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const suave = t => t * t * (3 - 2 * t);
  function ruido(x, y, z = 0) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = suave(x - ix), fy = suave(y - iy), fz = suave(z - iz);
    const m = (a, b, t) => a + (b - a) * t;
    const plano = k => m(m(hash(ix, iy, k), hash(ix + 1, iy, k), fx), m(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), fx), fy);
    return m(plano(iz), plano(iz + 1), fz);
  }
  const fbm = (x, y, z = 0) => ruido(x, y, z) * .55 + ruido(x * 2.1, y * 2.1, z * 2.1) * .3 + ruido(x * 4.3, y * 4.3, z * 4.3) * .15;

  function montar(T) {
    const textura = (cor, tipo, rx = 1, ry = 1) => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d'), img = g.createImageData(256, 256), base = new T.Color(cor).convertLinearToSRGB();
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        let v;
        if (tipo === 'madeira') v = .55 + .6 * fbm(x / 60, y / 7) + .25 * Math.sin(y / 5 + fbm(x / 40, y / 40) * 9) * .5;
        else if (tipo === 'tijolo') { const l = Math.floor(y / 32), bx = (x + (l % 2) * 32) % 64; v = (y % 32 < 3 || bx < 3) ? .45 : .75 + .5 * fbm(x / 18, y / 18) + .25 * hash(Math.floor((x + (l % 2) * 32) / 64), l, 1); }
        else v = .55 + .75 * fbm(x / 34, y / 34) + .2 * hash(x, y, 2) - (fbm(x / 70 + 9, y / 22) > .66 ? .25 : 0);
        const i = (y * 256 + x) * 4;
        img.data[i] = base.r * 255 * v; img.data[i + 1] = base.g * 255 * v; img.data[i + 2] = base.b * 255 * v; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = T.SRGBColorSpace; return t;
    };
    const mat = (cor, o = {}) => new T.MeshStandardMaterial({ color: cor, roughness: .85, ...o });
    const tmat = (cor, tipo, rx, ry, o = {}) => { const t = textura(cor, tipo, rx, ry); return new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.4, roughness: .9, ...o }); };
    const madeira = tmat('#6a4428', 'madeira', 1, 1, { roughness: .65 }), escura = tmat('#3a2618', 'madeira', 1, 1), metal = mat('#8d8a82', { metalness: .75, roughness: .4 }), latao = mat('#a8843f', { metalness: .8, roughness: .35 }), preto = mat('#141212', { roughness: .5 }), papel = tmat('#d8ccae', 'reboco', 1, 1);

    // malha esculpida: cada vértice é empurrado pela normal com ruído
    const esculpir = (geo, forca, escala = 3) => {
      const p = geo.attributes.position, v = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const n = (fbm(v.x * escala + 5, v.y * escala + 11, v.z * escala + 17) - .5) * forca;
        const l = v.length() || 1;
        p.setXYZ(i, v.x + v.x / l * n, v.y + v.y / l * n, v.z + v.z / l * n);
      }
      geo.computeVertexNormals(); return geo;
    };
    const malha = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const caixa = (g, w, h, d, m, x, y, z, f = .012) => malha(g, esculpir(new T.BoxGeometry(w, h, d, 8, 8, 8), f, 6), m, x, y, z);
    const cilindro = (g, r1, r2, h, m, x, y, z, s = 24) => malha(g, new T.CylinderGeometry(r1, r2, h, s), m, x, y, z);

    const cadeira = () => {
      const g = new T.Group();
      const torno = [[0, 0], [.028, 0], [.036, .05], [.024, .09], [.038, .22], [.027, .3], [.033, .45], [0, .46]].map(([x, y]) => new T.Vector2(x, y));
      const perna = esculpir(new T.LatheGeometry(torno, 20), .004, 20);
      [[-.21, -.19], [.21, -.19], [-.21, .19], [.21, .19]].forEach(([x, z]) => malha(g, perna, madeira, x, 0, z));
      const assento = new T.CylinderGeometry(.31, .29, .055, 48, 3); assento.scale(1, 1, .92);
      malha(g, esculpir(assento, .016, 7), madeira, 0, .48, 0);
      const arco = new T.CatmullRomCurve3([[-.23, .48, -.22], [-.25, .82, -.27], [-.17, 1.05, -.3], [0, 1.12, -.31], [.17, 1.05, -.3], [.25, .82, -.27], [.23, .48, -.22]].map(p => new T.Vector3(...p)));
      malha(g, new T.TubeGeometry(arco, 80, .024, 12), madeira);
      [-.1, 0, .1].forEach(x => cilindro(g, .012, .015, .6, madeira, x, .79, -.275).rotation.x = -.09);
      [[-.21, 0, Math.PI / 2, 0], [.21, 0, Math.PI / 2, 0], [0, .19, 0, Math.PI / 2]].forEach(([x, z, rx, rz]) => { const t = cilindro(g, .012, .012, .4, escura, x, .17, z, 10); t.rotation.set(rx, 0, rz); });
      return g;
    };
    const poltrona = () => {
      const g = new T.Group(), couro = tmat('#5a2f28', 'reboco', 2, 2, { roughness: .6 }), espuma = tmat('#a8935f', 'reboco', 3, 3);
      caixa(g, .66, .2, .6, couro, 0, .3, 0, .035); caixa(g, .54, .1, .5, couro, 0, .45, .02, .045);
      caixa(g, .66, .68, .16, couro, 0, .76, -.28, .05).rotation.x = -.1;
      [-.37, .37].forEach(x => { caixa(g, .14, .34, .62, couro, x, .47, 0, .04); [-.25, .25].forEach(z => cilindro(g, .03, .02, .2, escura, x * .85, .1, z, 10)); });
      const corte = new T.CatmullRomCurve3([[-.2, .99, -.175], [-.06, .84, -.17], [.02, .72, -.178], [.19, .55, -.195]].map(p => new T.Vector3(...p)));
      malha(g, esculpir(new T.TubeGeometry(corte, 40, .022, 8), .05, 30), espuma);
      return g;
    };
    const gravador = () => {
      const g = new T.Group();
      caixa(g, .46, .11, .28, mat('#4a4743', { metalness: .4, roughness: .45 }), 0, .055, 0, .005);
      caixa(g, .2, .012, .15, preto, -.08, .115, -.02, .002);
      [-.13, -.03].forEach(x => cilindro(g, .032, .032, .012, metal, x, .126, -.02, 6).name = 'rolo');
      for (let i = 0; i < 5; i++) caixa(g, .052, .022, .05, i === 2 ? mat('#a3202a') : metal, -.15 + i * .062, .118, .11, .002);
      for (let i = 0; i < 6; i++) caixa(g, .14, .006, .012, preto, .13, .113, -.09 + i * .028, .001);
      malha(g, new T.TorusGeometry(.17, .012, 8, 32, Math.PI), preto, 0, .09, -.14).rotation.x = -1.2;
      return g;
    };
    const sala = (cena, piso, parede) => {
      const chao = new T.PlaneGeometry(9, 8, 140, 120), p = chao.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, (fbm(p.getX(i) * 2.2, p.getY(i) * 2.2) - .5) * .045);
      chao.computeVertexNormals();
      malha(cena, chao, piso).rotation.x = -Math.PI / 2;
      const muro = (w, x, z, ry) => { const geo = new T.PlaneGeometry(w, 4, 90, 60), q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, (fbm(q.getX(i) * 1.6, q.getY(i) * 1.6, x) - .5) * .08); geo.computeVertexNormals(); malha(cena, geo, parede, x, 2, z).rotation.y = ry; };
      muro(9, 0, -2.6, 0); muro(8, -3.2, 0, Math.PI / 2); muro(8, 3.2, 0, -Math.PI / 2);
    };
    const luzes = (cena, cor, forca) => {
      cena.add(new T.HemisphereLight('#6a7c90', '#140d0a', .75));
      const s = new T.SpotLight(cor, forca, 12, .95, .65, 1.6); s.position.set(0, 2.85, .1); s.target.position.set(0, 0, 0);
      s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0006; cena.add(s, s.target);
      const fundo = new T.PointLight(cor, forca * .16, 5, 1.6); fundo.position.set(0, 2.2, -1.5); cena.add(fundo);
      const f = new T.PointLight(cor, forca * .09, 6, 2); f.position.set(-.9, 1.9, 1); cena.add(f);
      cilindro(cena, .006, .006, 1, preto, 0, 3.4, .1, 6);
      cilindro(cena, .05, .2, .16, mat('#1c201c', { metalness: .5, side: T.DoubleSide }), 0, 2.94, .1);
      const bulbo = malha(cena, new T.SphereGeometry(.05, 16, 12), new T.MeshBasicMaterial({ color: '#fff2cf' }), 0, 2.86, .1); bulbo.castShadow = false;
      return { s, f, bulbo, forca };
    };
    const poeira = (cena, n) => {
      const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const y = Math.random() * 2.8, r = Math.sqrt(Math.random()) * (.25 + (2.9 - y) * .65), a = Math.random() * 6.283; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const pts = new T.Points(geo, new T.PointsMaterial({ color: '#e8dcc0', size: .008, transparent: true, opacity: .32, depthWrite: false, blending: T.AdditiveBlending }));
      cena.add(pts); return pts;
    };

    function cenario(id) {
      const cena = new T.Scene(); cena.background = new T.Color('#020202'); cena.fog = new T.FogExp2('#020202', .07);
      const alvos = {}, cad = id === 'loja' ? poltrona() : cadeira(); cad.scale.setScalar(1.22); cena.add(cad);
      const alvo = (nome, x, y, z) => { alvos[nome] = new T.Vector3(x, y, z); };
      alvo('cadeira', 0, .9, -.1);
      let luz, animar = () => {};
      if (id === 'loja') {
        sala(cena, tmat('#5b4a38', 'madeira', 3, 5), tmat('#5d6357', 'reboco', 4, 2));
        luz = luzes(cena, '#dfe8d0', 34);
        const formica = tmat('#9a8c6a', 'reboco', 3, 1, { roughness: .45 });
        caixa(cena, 1.7, .95, .55, escura, -1.2, .475, -1.15); caixa(cena, 1.8, .06, .66, formica, -1.2, .98, -1.15);
        cilindro(cena, .075, .095, .03, preto, -.75, 1.025, -1); malha(cena, new T.SphereGeometry(.08, 24, 12, 0, 6.283, 0, 1.571), latao, -.75, 1.03, -1); cilindro(cena, .012, .012, .045, metal, -.75, 1.12, -1, 8);
        alvo('campainha', -.75, 1.1, -1);
        caixa(cena, 1.8, 2.1, .42, madeira, .75, 1.05, -2.3);
        for (let i = 0; i < 26; i++) { const x = .09 + (i % 5) * .33, y = 1.9 - Math.floor(i / 5) * .31; caixa(cena, .3, .27, .03, escura, x, y, -2.08, .008); caixa(cena, .08, .045, .012, latao, x, y + .04, -2.058, .001); cilindro(cena, .016, .016, .03, latao, x, y - .045, -2.05, 10).rotation.x = Math.PI / 2; }
        alvo('gavetas', .75, 1.55, -2.05);
        cilindro(cena, .19, .19, .05, madeira, -.95, .36, -.45);
        [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]].forEach(([a, b]) => cilindro(cena, .02, .028, .34, escura, -.95 + a, .17, -.45 + b, 10));
        alvo('banquinho', -.95, .4, -.45);
        caixa(cena, .62, .004, .46, tmat('#5d564a', 'reboco', 2, 2), -1.5, 1.012, -1.12, 0); caixa(cena, .4, .006, .25, mat('#e4d9ba', { roughness: .4 }), -1.5, 1.015, -1.12, 0); alvo('gravador', -1.5, 1.05, -1.12);
        for (let i = 0; i < 14; i++) caixa(cena, .34 + hash(i, 1, 1) * .2, .26, .34, tmat('#7a5f3e', 'reboco', 1, 1), 2.1 + hash(i, 2, 2) * .5 - (i % 2) * .15, .14 + (i % 4) * .265, -1.9 + Math.floor(i / 4) * .45, .03).rotation.y = hash(i, 3, 3) * .5 - .25;
      } else if (id === 'porao') {
        sala(cena, tmat('#55524c', 'reboco', 4, 4), tmat('#6b3b2d', 'tijolo', 5, 3));
        luz = luzes(cena, '#ffcf8a', 30);
        cilindro(cena, .25, .25, .006, tmat('#a4715c', 'reboco', 1, 1), .9, 2.05, -2.52, 48).rotation.x = Math.PI / 2;
        cilindro(cena, .012, .012, .09, metal, .9, 2.24, -2.48, 8).rotation.x = Math.PI / 2;
        alvo('relogio', .9, 2.05, -2.45);
        [-1.75, -.65].forEach(x => [-2.45, -2.1].forEach(z => caixa(cena, .05, 2.1, .05, escura, x, 1.05, z)));
        [.4, .95, 1.5, 2.05].forEach((y, k) => { caixa(cena, 1.2, .04, .42, madeira, -1.2, y, -2.28); if (k < 3) for (let i = 0; i < 4; i++) { const h = .16 + hash(i, k, 4) * .2; if (hash(i, k, 5) > .25) cilindro(cena, .09, .1, h, i % 2 ? metal : mat('#5a6652', { roughness: .6 }), -1.65 + i * .29, y + h / 2 + .02, -2.28); } });
        alvo('estante', -1.2, 1.55, -2.05);
        cilindro(cena, .19, .22, .36, mat('#3c4a45', { metalness: .6, roughness: .55 }), 1.25, .18, -.7); cilindro(cena, .11, .11, .16, metal, 1.25, .44, -.7);
        const cano = new T.CatmullRomCurve3([[1.25, .5, -.7], [1.3, .95, -.8], [1.8, 1.1, -1.7], [2, 2, -2.5], [2, 3.4, -2.55]].map(p => new T.Vector3(...p)));
        malha(cena, new T.TubeGeometry(cano, 60, .035, 10), metal);
        alvo('bomba', 1.25, .45, -.7);
        for (let i = 0; i < 13; i++) caixa(cena, .85, .06, .27, escura, 2.15, .12 + i * .21, .2 - i * .21, .02);
        alvo('escada', 1.65, .75, -.4);
      } else {
        sala(cena, tmat('#6d6254', 'reboco', 5, 5), tmat('#8a8466', 'reboco', 4, 2));
        luz = luzes(cena, '#ffd9a0', 30);
        cad.position.set(0, 0, .15); alvo('cadeira', 0, .6, .15);
        caixa(cena, 1.5, .055, .8, madeira, 0, .76, -.75);
        [[-.68, -1.08], [.68, -1.08], [-.68, -.42], [.68, -.42]].forEach(([x, z]) => caixa(cena, .07, .74, .07, escura, x, .37, z));
        caixa(cena, .6, .012, .42, tmat('#c9c2b0', 'reboco', 2, 2), -.28, .797, -.75, .008);
        const gv = gravador(); gv.position.set(-.28, .805, -.75); cena.add(gv); alvo('gravador', -.28, .93, -.75);
        caixa(cena, .3, .012, .21, mat('#b99a62'), .38, .795, -.66, .004).rotation.y = -.35; alvo('envelope', .38, .82, -.66);
        cilindro(cena, .02, .02, .12, mat('#e8e4da'), .15, .85, -.98); cilindro(cena, .045, .04, .09, mat('#7d8f99', { roughness: .3 }), .55, .835, -.95);
        caixa(cena, .5, .7, .02, papel, -1.05, 1.75, -2.52, .004); caixa(cena, .5, .22, .024, mat('#3f6b52'), -1.05, 1.99, -2.518, .002);
        for (let i = 0; i < 35; i++) caixa(cena, .04, .035, .004, preto, -1.23 + (i % 7) * .06, 1.75 - Math.floor(i / 7) * .065, -2.505, 0);
        alvo('calendario', -1.05, 1.75, -2.5);
        cilindro(cena, .008, .008, .08, metal, 1.05, 1.6, -2.5, 8).rotation.x = Math.PI / 2;
        [-.07, 0, .07].forEach((d, i) => { const k = new T.Group(); k.position.set(1.05 + d, 1.55 - i * .02, -2.46); k.rotation.z = d * 2; cena.add(k); malha(k, new T.TorusGeometry(.035, .007, 8, 20), latao); caixa(k, .012, .13, .006, latao, 0, -.095, 0, .001); caixa(k, .035, .02, .006, latao, .018, -.15, 0, .001); });
        alvo('chaves', 1.05, 1.47, -2.45);
        caixa(cena, 1.5, .9, .6, mat('#b9b4a4', { roughness: .5 }), 1.9, .45, -2.2);
        caixa(cena, .75, 1.8, .65, mat('#cfcbbd', { roughness: .35, metalness: .15 }), -2.35, .9, -2.1);
      }
      return { cena, alvos, cad, luz, animar, pos0: cad.position.clone(), po: poeira(cena, 350) };
    }
    return cenario;
  }

  const VHS = {
    vert: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    frag: `uniform sampler2D t;uniform float tempo,estatica,calmo;uniform vec2 res;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 vec2 c=v-.5;vec2 u=.5+c*(1.+.07*dot(c,c))/1.035;
 float linha=floor(u.y*res.y*.5);
 float faixa=smoothstep(.06,0.,abs(u.y-fract(-tempo*.09*calmo)))*calmo;
 u.x+=(h(vec2(linha,floor(tempo*24.)))-.5)*(.0016+faixa*.018+estatica*.09);
 float d=.0025+estatica*.02;
 vec3 cor=vec3(texture2D(t,u+vec2(d,0.)).r,texture2D(t,u).g,texture2D(t,u-vec2(d,0.)).b);
 float l=dot(cor,vec3(.299,.587,.114));cor=mix(vec3(l),cor,.62)*vec3(.94,1.04,.97);
 cor=pow(max(cor,0.),vec3(.4545));
 float g=h(u*res+fract(tempo)*91.);
 cor+=(g-.5)*.13+faixa*g*.12;
 cor*=.88+.12*sin(u.y*res.y*3.14159);
 cor*=smoothstep(.95,.25,length(c*vec2(1.05,.9)));
 cor=mix(cor,vec3(g*.75),clamp(estatica,0.,1.));
 if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)cor=vec3(0.);
 gl_FragColor=vec4(cor,1.);
}`
  };

  function abrir(raiz, dados, aoFechar) {
    if (!document.querySelector('link[data-vt323]')) { const f = el('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=VT323&display=swap'; f.dataset.vt323 = '1'; document.head.append(f); }
    // o som precisa nascer dentro do toque do usuário
    const som = window.CamSom ? window.CamSom.criar() : null;
    const tocar = (n, ...a) => { try { if (som) som[n](...a); } catch (e) {} };
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
    const estilo = el('style', '', CSS), tela = el('div', 'cam');
    tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true'); tela.setAttribute('aria-label', 'Sala de câmeras');
    const visor = el('div', 'visor'), osd = el('div', 'osd'), esq = el('div'), dir = el('div'), nome = el('b'), hora = el('b');
    esq.append(el('b', 'rec', 'REC'), nome); dir.style.textAlign = 'right'; dir.append(hora, el('b', '', 'SP  VHS')); osd.append(esq, dir);
    const aviso = el('div', 'aviso', 'Ligando o monitor...'), alvosBox = el('div'), ficha = el('div', 'ficha'), titulo = el('h3'), corpo = el('p'), ok = el('button', 'menor', 'Fechar ficha');
    ok.type = 'button'; ficha.hidden = true; ficha.setAttribute('aria-live', 'polite'); ficha.append(titulo, corpo, ok);
    visor.append(aviso, alvosBox, osd, ficha);
    const barra = el('div', 'barra');
    const botoes = dados.cams.map((c, i) => { const b = el('button'); b.type = 'button'; b.dataset.cam = i; b.append(el('span', '', 'CAM 0' + (i + 1)), el('small', '', { loja: 'Loja', porao: 'Porão', cozinha: 'Cozinha' }[c.id] || c.nome)); b.onclick = () => trocar(i); barra.append(b); return b; });
    const mudo = el('button', 'menor', 'Som ligado'), sair = el('button', 'menor', 'Desligar');
    mudo.type = sair.type = 'button'; sair.style.gridColumn = 'span 2';
    let calado = false;
    mudo.onclick = () => { calado = !calado; tocar('mudo', calado); mudo.textContent = calado ? 'Som desligado' : 'Som ligado'; };
    barra.append(mudo, sair); tela.append(visor, barra); raiz.append(estilo, tela); sair.focus();

    let vivo = true, limpar = () => {}, trocar = () => {};
    const fechar = () => { if (!vivo) return; vivo = false; limpar(); tocar('fechar'); tela.remove(); estilo.remove(); if (aoFechar) aoFechar(); };
    sair.onclick = fechar;
    tela.addEventListener('keydown', e => { if (e.key !== 'Escape') return; e.stopPropagation(); if (!ficha.hidden) esconder(); else fechar(); });
    const esconder = () => { ficha.hidden = true; tela.focus(); };
    ok.onclick = () => { tocar('clique'); esconder(); };
    tela.tabIndex = -1;

    (async () => {
      const T = await import(THREE_URL);
      if (!vivo) return;
      const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      visor.prepend(renderer.domElement); renderer.domElement.setAttribute('aria-hidden', 'true');
      const alvo = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType });
      const u = { t: { value: alvo.texture }, tempo: { value: 0 }, estatica: { value: 1 }, calmo: { value: calmo }, res: { value: new T.Vector2() } };
      const pos = new T.Scene(), orto = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      pos.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: VHS.vert, fragmentShader: VHS.frag, depthTest: false })));
      const camera = new T.PerspectiveCamera(55, 1, .1, 30);
      const cenario = montar(T), prontos = [];
      let i = 0, atual, alvos = [], giro = 0, arrasto = null, W = 1, H = 1, visitas = [], susto = { t: 1e9, feito: new Set() }, inicio = performance.now(), entrou = 0;

      const medir = () => {
        W = visor.clientWidth || 1; H = visor.clientHeight || 1;
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); alvo.setSize(Math.round(W * dpr), Math.round(H * dpr)); u.res.value.set(W, H);
        camera.aspect = W / H;
        camera.fov = Math.min(82, Math.max(50, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / camera.aspect) * 180 / Math.PI));
        camera.updateProjectionMatrix();
      };
      addEventListener('resize', medir); medir();

      trocar = n => {
        if (atual && n === i) return;
        i = n; const c = dados.cams[n];
        atual = prontos[n] || (prontos[n] = cenario(c.id));
        visitas[n] = (visitas[n] || 0) + 1;
        if (visitas[n] > 1 && visitas[n] < 5) { atual.cad.position.x = atual.pos0.x - .03 * (visitas[n] - 1); atual.alvos.cadeira.x -= .03; atual.cad.rotation.y += .22; }
        ficha.hidden = true; nome.textContent = 'CAM 0' + (n + 1) + '  ' + c.nome; giro = 0;
        botoes.forEach((b, k) => b.setAttribute('aria-pressed', String(k === n)));
        alvosBox.replaceChildren();
        alvos = Object.entries(c.objetos).filter(([id]) => atual.alvos[id]).map(([id, o]) => {
          const b = el('button', 'alvo'); b.type = 'button'; b.setAttribute('aria-label', o.titulo);
          b.onclick = () => { tocar('clique'); b.classList.add('visto'); titulo.textContent = o.titulo; corpo.textContent = o.texto; ficha.hidden = false; ok.focus({ preventScroll: true }); ficha.scrollTop = 0; };
          alvosBox.append(b); return { b, p: atual.alvos[id] };
        });
        u.estatica.value = 1; entrou = performance.now(); susto.t = 1e9;
        tocar('trocar'); tocar('ambiente', n);
      };

      visor.addEventListener('pointerdown', e => { if (e.target.tagName === 'CANVAS') arrasto = { x: e.clientX, g: giro }; });
      const mover = e => { if (arrasto) giro = Math.max(-.5, Math.min(.5, arrasto.g + (e.clientX - arrasto.x) / W * .9)); };
      const soltar = () => { arrasto = null; };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);

      const v = new T.Vector3();
      const quadro = agora => {
        if (!vivo) return;
        const t = (agora - inicio) / 1000, a = atual;
        const olhar = giro + Math.sin(t * .23) * .045 * calmo;
        camera.position.set(.8 - i * .6, 2.15, 3.2);
        camera.lookAt(Math.sin(olhar) * 3, .98, -.6);
        const parado = (agora - entrou) / 1000;
        if (parado > 14 && !susto.feito.has(i) && ficha.hidden) { susto.feito.add(i); susto.t = agora; tocar('susto'); }
        const s = (agora - susto.t) / 1000;
        let brilho = 1 - (calmo ? Math.max(0, ruido(t * 7, i) - .68) * 1.5 : 0);
        if (s >= 0 && s < 1.3) { brilho = s < .25 && calmo ? .3 : .02; if (s > .5) { a.cad.rotation.y = Math.atan2(camera.position.x - a.cad.position.x, camera.position.z - a.cad.position.z); a.cad.position.z = a.pos0.z + .35; } }
        a.luz.s.intensity = a.luz.forca * brilho; a.luz.f.intensity = a.luz.forca * .09 * brilho; a.luz.bulbo.visible = brilho > .3;
        a.po.rotation.y = t * .018; a.po.position.y = Math.sin(t * .35) * .04; a.animar(t);
        u.tempo.value = t; u.estatica.value *= .9; if (u.estatica.value < .005) u.estatica.value = 0;
        renderer.setRenderTarget(alvo); renderer.render(a.cena, camera); renderer.setRenderTarget(null); renderer.render(pos, orto);
        const seg = Math.floor(t), base = String(dados.cams[i].hora || '00:00');
        hora.textContent = base + ':' + String(seg % 60).padStart(2, '0');
        alvos.forEach(o => {
          v.copy(o.p).project(camera);
          // mesma curvatura de tubo aplicada no filtro
          let x = v.x / 2, y = v.y / 2; const k = 1.035 / (1 + .07 * (x * x + y * y)); x *= k; y *= k;
          o.b.hidden = v.z > 1 || Math.abs(x) > .47 || Math.abs(y) > .47;
          o.b.style.left = (x + .5) * W + 'px'; o.b.style.top = (.5 - y) * H + 'px';
        });
        requestAnimationFrame(quadro);
      };
      limpar = () => {
        removeEventListener('resize', medir); removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar);
        prontos.forEach(p => p && p.cena.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }));
        alvo.dispose(); renderer.dispose(); renderer.forceContextLoss();
      };
      aviso.hidden = true; trocar(0); requestAnimationFrame(quadro);
    })().catch(e => { console.error(e); if (vivo) { aviso.hidden = false; aviso.textContent = 'O monitor não ligou neste aparelho. Toque em Desligar e tente de novo.'; } });
    return { fechar };
  }
  window.CamerasKonrad = { abrir };
})();
