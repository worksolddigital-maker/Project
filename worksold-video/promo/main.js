// Work Sold, promo 9:16 (1080×1920). Toda a animação é função do tempo t (segundos),
// para o render quadro a quadro ser determinístico. Grade musical: 100 BPM (1 batida = 0,6 s).
// Batidas-chave: 3,0 s mergulho no anel; 4,8 s blocos ganham forma; 7,2 s clique; 8,4 s varredura de luz;
// 12,6 s estrela; 13,8 s pouso do monograma.
(() => {
  const DUR = 17.4;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;

  // cubic-bezier como no CSS
  const bez = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (u) => ((ax * u + bx) * u + cx) * u;
    const sy = (u) => ((ay * u + by) * u + cy) * u;
    const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let u = x;
      for (let i = 0; i < 8; i++) { const e = sx(u) - x; const d = dx(u); if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break; u -= e / d; }
      let lo = 0, hi = 1;
      for (let i = 0; i < 20 && Math.abs(sx(u) - x) > 1e-6; i++) { if (sx(u) < x) lo = u; else hi = u; u = (lo + hi) / 2; }
      return sy(u);
    };
  };
  const CHEGA = bez(0.16, 1, 0.3, 1);
  const SAI = bez(0.7, 0, 0.84, 0);
  const IDAV = bez(0.83, 0, 0.17, 1);
  const SUAVE = bez(0.45, 0, 0.55, 1);
  const MOLA = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(9.5 * p));

  // Geometria da logo oficial (px no arquivo de 1254 px), medida em tools/logo2027_camadas.py
  const ANEL = { cx: 649, cy: 497.5, r: 236.1 };
  const ESTRELA = { x: 888, y: 491 };
  const ANG0 = 90 + (Math.atan2(ESTRELA.y - ANEL.cy, ESTRELA.x - ANEL.cx) * 180) / Math.PI; // ângulo CSS (0 = topo)

  // Títulos: palavras em spans. "|" quebra linha, "*" marca a palavra de destaque.
  const montar = (el) => {
    const palavras = [];
    el.setAttribute('aria-label', el.dataset.texto.replace(/\|/g, ' ').replace(/\*/g, ''));
    el.dataset.texto.split('|').forEach((linha) => {
      const l = document.createElement('span'); l.style.display = 'block';
      linha.split(' ').forEach((w, j, arr) => {
        const s = document.createElement('span'); s.className = 'p';
        if (w.startsWith('*')) { s.classList.add('destaque'); w = w.slice(1); }
        s.textContent = w + (j < arr.length - 1 ? ' ' : '');
        l.appendChild(s); palavras.push(s);
      });
      el.appendChild(l);
    });
    return palavras;
  };
  const palManchete = montar($('#manchete'));
  const palFrase = montar($('#frase'));

  // entrada palavra a palavra (desfocado → nítido) e saída mais rápida
  const animarPalavras = (pal, t, t0, passo, dur, tSai) => {
    pal.forEach((s, i) => {
      const p = CHEGA(seg(t, t0 + i * passo, t0 + i * passo + dur));
      const q = SAI(seg(t, tSai + i * 0.025, tSai + i * 0.025 + 0.32));
      const op = clamp(seg(t, t0 + i * passo, t0 + i * passo + dur * 0.7)) * (1 - q);
      s.style.opacity = op.toFixed(3);
      s.style.filter = `blur(${((1 - p) * 12 + q * 10).toFixed(2)}px)`;
      s.style.transform = `translateY(${((1 - p) * 0.3 - q * 0.14).toFixed(3)}em)`;
    });
  };

  const posLogo = (el, px, py, sx, sy, escala) => {
    el.style.transform = `translate(${(sx - px * escala).toFixed(2)}px, ${(sy - py * escala).toFixed(2)}px) scale(${escala.toFixed(5)})`;
  };

  // anel desenhado a partir da estrela, no sentido horário, com uma cabeça de luz
  const desenharAnel = (logo, a, brilhoCabeca) => {
    const anel = $('.anel', logo);
    const m = a >= 359.9 ? 'none' : `conic-gradient(from ${ANG0.toFixed(2)}deg at ${ANEL.cx}px ${ANEL.cy}px, #000 0deg, #000 ${Math.max(0, a - 4).toFixed(2)}deg, transparent ${a.toFixed(2)}deg)`;
    anel.style.webkitMaskImage = m; anel.style.maskImage = m;
    const th = ((ANG0 + a) * Math.PI) / 180;
    const cab = $('.cabeca', logo);
    cab.style.left = (ANEL.cx + ANEL.r * Math.sin(th)).toFixed(2) + 'px';
    cab.style.top = (ANEL.cy - ANEL.r * Math.cos(th)).toFixed(2) + 'px';
    cab.style.opacity = brilhoCabeca.toFixed(3);
  };

  const letras = (logo, p, blurExtra, opMul) => {
    const el = $('.letras', logo);
    el.style.opacity = (clamp(p * 1.3) * opMul).toFixed(3);
    el.style.filter = `blur(${((1 - p) * 14 + blurExtra).toFixed(2)}px)`;
    el.style.transformOrigin = `${ANEL.cx}px ${ANEL.cy}px`;
    el.style.transform = `scale(${(1.05 - 0.05 * p).toFixed(4)})`;
  };

  const brilho = (logo, p, forca) => {
    const b = $('.brilho', logo);
    const x = lerp(-30, 130, p);
    b.style.opacity = (forca * (p > 0 && p < 1 ? 1 : 0)).toFixed(3);
    b.style.background = `linear-gradient(105deg, rgba(0,0,0,0) ${x - 14}%, rgba(255,248,236,0.9) ${x}%, rgba(0,0,0,0) ${x + 14}%)`;
  };

  const estrela = (logo, p, halo) => {
    const e = $('.estrela', logo);
    const s = 0.2 + 0.8 * MOLA(p);
    e.style.opacity = clamp(p * 3).toFixed(3);
    e.style.transformOrigin = `${ESTRELA.x}px ${ESTRELA.y}px`;
    e.style.transform = `rotate(${((1 - clamp(p * 1.4)) * 60).toFixed(2)}deg) scale(${s.toFixed(4)})`;
    const h = $('.halo', logo);
    h.style.left = ESTRELA.x + 'px'; h.style.top = ESTRELA.y + 'px';
    h.style.opacity = halo.toFixed(3);
    h.style.transform = `scale(${(0.6 + halo * 0.6).toFixed(3)})`;
  };

  const fundo = $('#fundo'), abertura = $('#abertura'), logoA = $('#logoA');
  const cena2 = $('#cena2'), palco = $('#palco'), aparelho = $('#aparelho'), legendas = $$('.legenda');
  const conteudo = $('#conteudo'), guias = $('#guias'), vidro = $('.vidro', aparelho), cursor = $('.cursor', aparelho);
  const gHero = $('#gHero');

  // Cena 2: wireframe genérico de um site (barras e blocos, sem texto nem marca), montado por código.
  // [x, y, largura, altura, raio, tipo] em coordenadas da tela do aparelho (480×923), em ordem de leitura.
  const SVGNS = 'http://www.w3.org/2000/svg';
  const BLOCOS = [
    [24, 74, 28, 28, 14, 'clara'], [330, 85, 52, 7, 3.5, 'media'], [394, 85, 62, 7, 3.5, 'media'],
    [24, 124, 432, 300, 28, 'hero'],
    [24, 452, 360, 26, 13, 'clara'], [24, 490, 250, 26, 13, 'clara'],
    [24, 540, 410, 10, 5, 'media'], [24, 560, 380, 10, 5, 'media'], [24, 580, 290, 10, 5, 'media'],
    [24, 620, 190, 56, 28, 'botao'], [228, 620, 150, 56, 28, 'contorno'],
    [24, 712, 210, 180, 22, 'card'], [246, 712, 210, 180, 22, 'card'],
    [38, 726, 182, 104, 14, 'cardimg'], [260, 726, 182, 104, 14, 'cardimg'],
    [38, 848, 120, 10, 5, 'media'], [260, 848, 120, 10, 5, 'media'],
    [24, 908, 210, 180, 22, 'card'], [246, 908, 210, 180, 22, 'card'],
    [38, 922, 182, 104, 14, 'cardimg'], [260, 922, 182, 104, 14, 'cardimg'],
    [24, 1110, 300, 12, 6, 'media'], [24, 1134, 220, 10, 5, 'media'],
  ];
  const COR = { clara: '#eee6dc', media: '#6f655b', hero: 'url(#gHero)', botao: 'url(#gBotao)', card: 'url(#gCard)', cardimg: 'url(#gCardImg)' };
  const rect = (pai, x, y, w, h, r, cls) => {
    const e = document.createElementNS(SVGNS, 'rect');
    e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('width', w); e.setAttribute('height', h); e.setAttribute('rx', r);
    if (cls) e.setAttribute('class', cls);
    pai.appendChild(e); return e;
  };
  const blocos = BLOCOS.map(([x, y, w, h, r, tipo]) => {
    const preenche = tipo === 'contorno' ? null : rect(conteudo, x, y, w, h, r, 'preenche');
    if (preenche) { preenche.setAttribute('fill', COR[tipo]); preenche.style.opacity = '0'; }
    const contorno = rect(conteudo, x, y, w, h, r, 'contorno');
    contorno.setAttribute('pathLength', '1');
    return { preenche, contorno, tipo };
  });
  const botao = blocos.find((b) => b.tipo === 'botao');
  const anelClique = rect(conteudo, 18, 614, 202, 68, 34, 'anel-clique');
  anelClique.setAttribute('fill', 'none'); anelClique.setAttribute('stroke', '#f4ece2'); anelClique.setAttribute('stroke-width', '2');
  const linhasGuia = [38, 254, 470].map((x) => {
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', 14); l.setAttribute('y2', 937);
    l.setAttribute('stroke', '#a39686'); l.setAttribute('stroke-width', '1'); l.setAttribute('pathLength', '1'); l.setAttribute('stroke-dasharray', '1 1');
    guias.appendChild(l); return l;
  });
  // caminho do cursor (px do aparelho): entra pela direita e para sobre o botão
  const CUR = { p0: [560, 1010], c: [430, 760], p1: [150, 668] };
  const cena3 = $('#cena3'), frase = $('#frase');
  const final = $('#final'), logoF = $('#logoF'), cta = $('#cta');
  const varredura = $('#varredura'), grao = $('#grao');
  const destaque = $('.destaque', frase);

  window.renderFrame = (t) => {
    // Fundo: luz quente e baixa que respira devagar
    fundo.style.background = `radial-gradient(ellipse ${(80 + 6 * Math.sin(t * 0.35)).toFixed(2)}% 55% at ${(50 + 3 * Math.sin(t * 0.21)).toFixed(2)}% ${(46 + 2 * Math.cos(t * 0.27)).toFixed(2)}%, #17130f 0%, #0b0a08 45%, #000 100%)`;

    // ===== 1. Abertura (0 – 3,0 s): estrela, anel, monograma, mergulho no anel =====
    const mergulho = SAI(seg(t, 2.5, 3.0));
    if (t < 3.05) {
      abertura.style.display = '';
      const cam = 0.96 + 0.04 * CHEGA(seg(t, 0, 2.6));
      const escA = 1.4 * cam * (1 + 3.8 * mergulho);
      posLogo(logoA, ANEL.cx, ANEL.cy, 540, 900, escA);
      const a = 360 * IDAV(seg(t, 0.15, 1.6));
      desenharAnel(logoA, a, a > 0 && a < 359.9 ? clamp(Math.min(a / 20, (360 - a) / 30)) : 0);
      letras(logoA, CHEGA(seg(t, 0.55, 1.95)), mergulho * 26, 1 - seg(t, 2.55, 2.85));
      brilho(logoA, SUAVE(seg(t, 1.85, 2.55)), 0.75);
      const haloA = 0.9 * (1 - seg(t, 0, 0.9)) + 0.6 * Math.max(0, 1 - Math.abs(t - 1.62) / 0.35);
      estrela(logoA, seg(t, 0, 0.55), haloA * (1 - mergulho));
      abertura.style.opacity = (1 - seg(t, 2.92, 3.02)).toFixed(3);
    } else abertura.style.display = 'none';

    // ===== 2. Site sendo construído (2,55 – 8,7 s): Estratégia → Inovação → Tecnologia =====
    if (t >= 2.55 && t < 12.7) {
      cena2.style.display = '';
      if (t < 3.0) {
        const raio = ANEL.r * 1.4 * (1 + 3.8 * mergulho);
        cena2.style.clipPath = `circle(${raio.toFixed(1)}px at 540px 900px)`;
      } else cena2.style.clipPath = 'none';
      const entra = CHEGA(seg(t, 2.6, 3.8));
      const depois = CHEGA(seg(t, 8.3, 8.95));            // vai para o fundo, desfocado, atrás da frase
      const some = seg(t, 12.2, 12.65);
      const empurra = IDAV(seg(t, 6.55, 7.15)) * (1 - CHEGA(seg(t, 7.45, 8.25)));  // câmera vai ao botão e recua
      const giro = SUAVE(seg(t, 2.8, 8.4));
      const ry = lerp(-18, -7, giro) * (1 - 0.6 * empurra), rx = lerp(9, 4, giro);
      const esc = lerp(1.18, 1, entra) * (1 + 0.14 * empurra) * lerp(1, 1.06, depois);
      aparelho.style.transform = `translate(${(empurra * 72).toFixed(2)}px, ${(-empurra * 120 + Math.sin(t * 0.9) * 5).toFixed(2)}px) scale(${esc.toFixed(4)}) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      palco.style.filter = `blur(${(lerp(10, 0, entra) + depois * 22).toFixed(2)}px) saturate(${lerp(1, 0.55, depois).toFixed(3)})`;
      cena2.style.opacity = (SUAVE(seg(t, 2.7, 2.95)) * lerp(1, 0.22, depois) * (1 - some)).toFixed(3);   // surge quando as letras já se desfizeram

      // Estratégia: guias e contornos desenhados (planta do site)
      linhasGuia.forEach((l, k) => {
        l.style.strokeDashoffset = (1 - CHEGA(seg(t, 3.15 + k * 0.08, 3.9 + k * 0.08))).toFixed(4);
        l.style.opacity = (0.45 * (1 - seg(t, 5.3, 6.2))).toFixed(3);
      });
      blocos.forEach((b, i) => {
        b.contorno.style.strokeDashoffset = (1 - CHEGA(seg(t, 3.3 + i * 0.045, 3.85 + i * 0.045))).toFixed(4);
        // Inovação: os blocos ganham forma e cor, em mola, na ordem de leitura
        const t0 = 4.8 + i * 0.05, pf = seg(t, t0, t0 + 0.55), op = clamp(pf * 2.2);
        if (b.preenche) {
          b.preenche.style.opacity = op.toFixed(3);
          b.contorno.style.opacity = (1 - op).toFixed(3);
          let s = 0.9 + 0.1 * MOLA(pf);
          if (b === botao) {
            const aperto = t < 7.28 ? seg(t, 7.2, 7.28) : 1 - MOLA(seg(t, 7.28, 7.7));
            s *= 1 - 0.04 * aperto;
          }
          b.preenche.style.transform = `scale(${s.toFixed(4)})`;
        }
      });
      gHero.setAttribute('cx', lerp(0.22, 0.5, SUAVE(seg(t, 4.8, 8.4))).toFixed(4));

      // Tecnologia: cursor clica no botão (7,2 s) e a página rola até a próxima seção
      const pc = CHEGA(seg(t, 6.6, 7.15)), u = pc;
      const cx = (1 - u) ** 2 * CUR.p0[0] + 2 * (1 - u) * u * CUR.c[0] + u * u * CUR.p1[0];
      const cy = (1 - u) ** 2 * CUR.p0[1] + 2 * (1 - u) * u * CUR.c[1] + u * u * CUR.p1[1];
      const aperto = t < 7.2 ? 0 : t < 7.28 ? seg(t, 7.2, 7.28) : 1 - MOLA(seg(t, 7.28, 7.7));
      cursor.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) scale(${(1 - 0.12 * aperto).toFixed(4)})`;
      cursor.style.opacity = (clamp(seg(t, 6.6, 6.8)) * (1 - seg(t, 7.7, 8.0))).toFixed(3);
      const pg = seg(t, 7.22, 7.85);
      anelClique.style.opacity = (pg > 0 && pg < 1 ? (1 - pg) * 0.85 : 0).toFixed(3);
      anelClique.style.transform = `scale(${(1 + 0.22 * CHEGA(pg)).toFixed(4)})`;
      const rolagem = 250 * CHEGA(seg(t, 7.4, 8.25));
      conteudo.setAttribute('transform', `translate(14 ${(14 - rolagem).toFixed(2)})`);

      const gx = lerp(-40, 140, SUAVE(seg(t, 3.0, 8.2)));
      vidro.style.background = `linear-gradient(118deg, rgba(255,255,255,0) ${gx - 18}%, rgba(255,250,240,0.09) ${gx}%, rgba(255,255,255,0) ${gx + 18}%), linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0) 30%)`;

      animarPalavras(palManchete, t, 3.2, 0.07, 0.75, 6.3);   // sai antes de a câmera ir ao botão
      [[3.55, 4.75], [4.85, 6.55], [6.65, 8.1]].forEach(([a, b], i) => {
        const w = CHEGA(seg(t, a, a + 0.45)) * (1 - SAI(seg(t, b - 0.3, b)));
        const l = legendas[i];
        l.style.opacity = w.toFixed(3);
        l.style.filter = `blur(${((1 - w) * 8).toFixed(2)}px)`;
        l.style.transform = `translateY(${((1 - w) * 10).toFixed(2)}px)`;
      });
    } else cena2.style.display = 'none';

    // ===== Varredura de luz (8,15 – 8,75 s), no tempo forte de 8,4 s =====
    const pv = seg(t, 8.12, 8.72);
    if (pv > 0 && pv < 1) {
      varredura.style.display = '';
      varredura.style.transform = `translateX(${lerp(-62, 62, SUAVE(pv)).toFixed(2)}%)`;
      varredura.style.opacity = '1';
    } else varredura.style.display = 'none';

    // ===== 3. Frase oficial (8,4 – 12,8 s) =====
    if (t >= 8.2 && t < 12.9) {
      cena3.style.display = '';
      const x = lerp(-15, 115, SUAVE(pv));               // a cena aparece atrás da faixa de luz
      const m = pv >= 1 ? 'none' : `linear-gradient(100deg, #000 ${x - 8}%, transparent ${x + 2}%)`;
      cena3.style.webkitMaskImage = m; cena3.style.maskImage = m;
      animarPalavras(palFrase, t, 8.45, 0.07, 0.8, 12.45);
      frase.style.transform = `scale(${(1.03 - 0.03 * CHEGA(seg(t, 8.4, 12.4))).toFixed(4)})`;
      destaque.style.backgroundPosition = `${lerp(100, 0, SUAVE(seg(t, 9.9, 11.3))).toFixed(2)}% 0`;
    } else cena3.style.display = 'none';

    // ===== 4. Assinatura (12,6 – 17,4 s): estrela, anel, monograma, nome, linhas, contato =====
    if (t >= 12.55) {
      final.style.display = '';
      const escF = 0.9 * (1.045 - 0.045 * CHEGA(seg(t, 12.6, DUR)));
      posLogo(logoF, 627, 600, 540, 860, escF);
      estrela(logoF, seg(t, 12.6, 13.15), 0.85 * (1 - seg(t, 12.6, 13.4)) + 0.55 * Math.max(0, 1 - Math.abs(t - 13.8) / 0.45));
      const a = 360 * IDAV(seg(t, 12.7, 13.8));
      desenharAnel(logoF, a, a > 0 && a < 359.9 ? clamp(Math.min(a / 20, (360 - a) / 30)) : 0);
      letras(logoF, CHEGA(seg(t, 13.0, 13.8)), 0, 1);
      brilho(logoF, SUAVE(seg(t, 13.85, 14.65)), 0.7);
      const pn = CHEGA(seg(t, 13.95, 14.8));
      const nome = $('.nome', logoF);
      nome.style.opacity = clamp(pn * 1.4).toFixed(3);
      nome.style.filter = `blur(${((1 - pn) * 10).toFixed(2)}px)`;
      nome.style.transformOrigin = '628px 837px';
      nome.style.transform = `scaleX(${(1.08 - 0.08 * pn).toFixed(4)})`;
      const pl = CHEGA(seg(t, 14.3, 15.1));
      const le = $('.linha-esq', logoF), ld = $('.linha-dir', logoF);
      le.style.transformOrigin = '261px 925px'; ld.style.transformOrigin = '997px 925px';
      le.style.transform = ld.style.transform = `scaleX(${pl.toFixed(4)})`;
      le.style.opacity = ld.style.opacity = clamp(pl * 3).toFixed(3);
      const pa = CHEGA(seg(t, 14.25, 14.95));
      const as = $('.assinatura', logoF);
      as.style.opacity = pa.toFixed(3);
      as.style.filter = `blur(${((1 - pa) * 6).toFixed(2)}px)`;
      as.style.transform = `translateY(${((1 - pa) * 8).toFixed(2)}px)`;
      [$('.l1', cta), $('.l2', cta)].forEach((el, i) => {
        const p = CHEGA(seg(t, 14.85 + i * 0.15, 15.6 + i * 0.15));
        el.style.opacity = clamp(p * 1.3).toFixed(3);
        el.style.filter = `blur(${((1 - p) * 10).toFixed(2)}px)`;
        el.style.transform = `translateY(${((1 - p) * 14).toFixed(2)}px)`;
      });
    } else final.style.display = 'none';

    // Grão fino, trocado a cada quadro de 30 fps
    const q = Math.floor(t * 30);
    grao.style.backgroundImage = `url(img/grao-${q % 6}.png)`;
    grao.style.backgroundPosition = `${(q * 97) % 256}px ${(q * 61) % 256}px`;
  };

  const imgs = $$('img').map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = r; i.onerror = r; })));
  const graos = [0, 1, 2, 3, 4, 5].map((k) => new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = r; i.src = `img/grao-${k}.png`; }));
  window.DURACAO = DUR;
  window.__ready = Promise.all([document.fonts.ready, ...imgs, ...graos]).then(() => { window.renderFrame(0); return true; });
})();
