// Verificação do site com Playwright (Chromium). Uso: node tools/verificar.js [pasta-de-saida]
// Sobe um servidor local, tira capturas em 360, 768 e 1440 px e roda checagens por script.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const SAIDA = path.resolve(process.argv[2] || path.join(RAIZ, 'tools', 'capturas'));
fs.mkdirSync(SAIDA, { recursive: true });
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

const servidor = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let arq = path.join(RAIZ, url === '/' ? 'index.html' : url);
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
    res.writeHead(404, { 'Content-Type': TIPOS['.html'] });
    return fs.createReadStream(path.join(RAIZ, '404.html')).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
  fs.createReadStream(arq).pipe(res);
});

async function rolar(page) {
  await page.evaluate(async () => {
    const passo = Math.round(innerHeight * 0.6);
    for (let y = 0; y < document.body.scrollHeight; y += passo) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    await new Promise((r) => setTimeout(r, 1600));
    scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 300));
  });
}

(async () => {
  await new Promise((r) => servidor.listen(0, r));
  const BASE = `http://127.0.0.1:${servidor.address().port}/`;
  const browser = await chromium.launch();
  const relatorio = [];
  const falhas = [];
  const ok = (cond, msg) => { relatorio.push(`${cond ? 'OK   ' : 'FALHA'} ${msg}`); if (!cond) falhas.push(msg); };

  for (const largura of [360, 768, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: largura, height: largura < 800 ? 760 : 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const erros = [];
    page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    page.on('pageerror', (e) => erros.push(String(e)));
    page.on('requestfailed', (r) => erros.push('falhou: ' + r.url()));
    page.on('response', (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) erros.push(r.status() + ' ' + r.url()); });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SAIDA, `topo-${largura}.png`) });
    await rolar(page);
    const d = await page.evaluate(() => {
      const visivel = (el) => { const s = getComputedStyle(el); return s.opacity !== '0' && s.visibility !== 'hidden' && s.display !== 'none'; };
      const ids = new Set([...document.querySelectorAll('[id]')].map((e) => e.id));
      return {
        lateral: document.documentElement.scrollWidth - innerWidth,
        h1: document.querySelectorAll('h1').length,
        semAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.src),
        imgsQuebradas: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
        ancorasQuebradas: [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)).filter((h) => h && !ids.has(h)),
        semNoopener: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel)).length,
        ocultos: [...document.querySelectorAll('[data-revelar], .garrafa img, .garrafa p, [data-surgir], [data-escalonar]:not(table) > *, table[data-escalonar] tr, .titulo-anim .p, .hero__titulo .p')].filter((e) => !visivel(e) || getComputedStyle(e).opacity < 0.99).length,
        cortinas: [...document.querySelectorAll('[data-cortina]')].filter((e) => !e.classList.contains('is-in')).length,
        titulosSemNome: [...document.querySelectorAll('.titulo-anim')].filter((h) => h.getAttribute('aria-label') !== h.textContent.trim().replace(/\s+/g, ' ')).length,
        alvosPequenos: [...document.querySelectorAll('a, button, summary')].filter((e) => {
          const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
          return r.width > 0 && s.display !== 'none' && s.visibility !== 'hidden' && !e.closest('p') && (r.height < 40 || r.width < 40);
        }).map((e) => (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)),
        titulo: document.title.length,
        descricao: (document.querySelector('meta[name="description"]') || {}).content.length,
      };
    });
    ok(d.lateral <= 0, `${largura}px: sem rolagem lateral (excesso ${d.lateral}px)`);
    ok(erros.length === 0, `${largura}px: console e rede sem erros ${erros.length ? JSON.stringify(erros.slice(0, 4)) : ''}`);
    ok(d.imgsQuebradas.length === 0, `${largura}px: imagens carregadas ${d.imgsQuebradas.join(', ')}`);
    ok(d.ocultos === 0 && d.cortinas === 0, `${largura}px: nada ficou oculto depois da rolagem (${d.ocultos} textos, ${d.cortinas} fotos cobertas)`);
    ok(d.titulosSemNome === 0, `${largura}px: títulos animados mantêm o texto inteiro para leitores de tela (${d.titulosSemNome} divergentes)`);
    ok(d.alvosPequenos.length === 0, `${largura}px: alvos de toque com 40 px ou mais ${d.alvosPequenos.length ? JSON.stringify(d.alvosPequenos.slice(0, 6)) : ''}`);
    if (largura === 1440) {
      ok(d.h1 === 1, `um único h1 (${d.h1})`);
      ok(d.semAlt.length === 0, `todas as imagens com alt ${d.semAlt.join(', ')}`);
      ok(d.ancorasQuebradas.length === 0, `âncoras internas válidas ${d.ancorasQuebradas.join(', ')}`);
      ok(d.semNoopener === 0, `links externos com rel=noopener (${d.semNoopener} sem)`);
      ok(d.titulo <= 60 && d.descricao <= 160, `título ${d.titulo} e descrição ${d.descricao} caracteres`);
      const cab = await page.evaluate(async () => {
        const espera = (ms) => new Promise((r) => setTimeout(r, ms));
        const topo = document.querySelector('[data-topo]');
        scrollTo(0, innerHeight * 2); await espera(300);
        scrollTo(0, innerHeight * 2 + 400); await espera(400);
        const desceu = topo.classList.contains('is-oculto');
        scrollTo(0, innerHeight * 2 + 100); await espera(400);
        const subiu = !topo.classList.contains('is-oculto');
        scrollTo(0, 0); await espera(300);
        return { desceu, subiu };
      });
      ok(cab.desceu && cab.subiu, `cabeçalho sai ao descer (${cab.desceu}) e volta ao subir (${cab.subiu})`);
    }
    await page.screenshot({ path: path.join(SAIDA, `pagina-${largura}.png`), fullPage: true });
    if (largura === 360) {
      await page.click('[data-abrir-menu]');
      await page.waitForTimeout(400);
      const foco = await page.evaluate(() => !!document.activeElement.closest('#menu'));
      await page.screenshot({ path: path.join(SAIDA, 'menu-360.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      const fechou = await page.evaluate(() => !document.getElementById('menu').open && document.activeElement.matches('[data-abrir-menu]'));
      ok(foco && fechou, `menu móvel: foco entra ao abrir (${foco}), Esc fecha e devolve o foco (${fechou})`);
    }
    await ctx.close();
  }

  // Movimento reduzido: tudo visível sem rolar
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const n = await page.evaluate(() => [...document.querySelectorAll('[data-revelar], [data-revelar] > *, [data-revelar], .garrafa img, .garrafa p, [data-surgir], [data-escalonar]:not(table) > *, table[data-escalonar] tr, .titulo-anim .p, .hero__titulo .p, [data-cortina] img')]
      .filter((e) => { const s = getComputedStyle(e); return s.opacity < 0.99 || s.transform !== 'none' || s.scale !== 'none' || s.filter !== 'none'; }).length);
    const anims = await page.evaluate(() => document.getAnimations().length);
    ok(n === 0 && anims === 0, `movimento reduzido: nada oculto ou deslocado (${n}), nenhuma animação ativa (${anims})`);
    await ctx.close();
  }

  // Sem JavaScript: conteúdo e navegação visíveis
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => ({
      ocultos: [...document.querySelectorAll('[data-revelar], .garrafa img')].filter((e) => getComputedStyle(e).opacity < 0.99).length,
      nav: getComputedStyle(document.querySelector('.topo__nav')).display,
    }));
    ok(r.ocultos === 0 && r.nav !== 'none', `sem JS: conteúdo visível (${r.ocultos} ocultos) e navegação visível (${r.nav})`);
    await page.screenshot({ path: path.join(SAIDA, 'sem-js-360.png') });
    await ctx.close();
  }

  // Celular lento: CPU 4x, tarefas longas e CLS durante a rolagem
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.__cls = 0; window.__longas = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longas.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
    });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const lcp = await page.evaluate(() => new Promise((r) => new PerformanceObserver((l) => { const e = l.getEntries(); r(Math.round(e[e.length - 1].startTime)); }).observe({ type: 'largest-contentful-paint', buffered: true })));
    await rolar(page);
    const m = await page.evaluate(() => ({ cls: window.__cls, longas: window.__longas }));
    relatorio.push(`MEDIDA CPU 4x, 390px, servidor local: LCP ${lcp} ms, CLS ${m.cls.toFixed(4)}, tarefas longas ${m.longas.length} ${JSON.stringify(m.longas.slice(0, 8))}`);
    ok(m.cls <= 0.1, `CLS ${m.cls.toFixed(4)} dentro de 0,1`);
    await ctx.close();
  }

  // 404
  {
    const page = await browser.newPage();
    const resp = await page.goto(BASE + 'pagina-que-nao-existe');
    ok(resp.status() === 404 && (await page.title()).includes('não encontrada'), 'página 404 responde');
    await page.close();
  }

  await browser.close();
  servidor.close();
  console.log(relatorio.join('\n'));
  console.log(falhas.length ? `\n${falhas.length} falha(s).` : '\nTudo certo.');
  process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
