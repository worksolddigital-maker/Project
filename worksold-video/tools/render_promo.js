// Render quadro a quadro da promo 9:16 (promo/index.html) no Chromium headless.
// Uso:
//   node tools/render_promo.js stills <pasta> t1 t2 ...           quadros isolados (1080×1920)
//   node tools/render_promo.js previa <pasta> <fps>               prévia em meia resolução (540×960), sem desfoque de movimento
//   node tools/render_promo.js final <pasta> <fps> <sub> [ini fim] 1080×1920 com <sub> subquadros por quadro,
//        espalhados em meio intervalo (obturador de 180°), com média feita pelo ffmpeg. Gera <pasta>/seg_<ini>.mkv.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };

(async () => {
  const [modo, pasta, ...args] = process.argv.slice(2);
  const srv = http.createServer((req, rsp) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
    rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(rsp);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const dpr = modo === 'previa' ? 0.5 : 1;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: dpr });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[pagina]', m.text()); });
  page.on('pageerror', (e) => console.error('[erro]', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/promo/index.html`);
  await page.evaluate(() => window.__ready);
  const dur = await page.evaluate(() => window.DURACAO);
  fs.mkdirSync(pasta, { recursive: true });
  const foto = async (t, arq) => { await page.evaluate((t) => window.renderFrame(t), t); await page.screenshot({ path: arq, type: 'png' }); };
  const t0 = Date.now();
  if (modo === 'stills') {
    for (const t of args.map(Number)) await foto(t, path.join(pasta, `still_${t.toFixed(2)}.png`));
  } else if (modo === 'previa') {
    const fps = Number(args[0]); const n = Math.round(dur * fps);
    for (let f = 0; f < n; f++) await foto(f / fps, path.join(pasta, `f_${String(f).padStart(5, '0')}.png`));
  } else if (modo === 'final') {
    // subquadros vão por pipe ao ffmpeg, que tira a média de cada grupo de <sub> (tmix) e guarda 1 quadro por grupo,
    // sem gravar os subquadros em disco. Saída intermediária sem perdas (FFV1), para o encode final.
    const fps = Number(args[0]), sub = Number(args[1]);
    const n = Math.round(dur * fps), ini = Number(args[2] || 0), fim = Number(args[3] || n);
    const saida = path.join(pasta, `seg_${String(ini).padStart(4, '0')}.mkv`);
    const pesos = Array(sub).fill(1).join(' ');
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps * sub), '-i', '-',
      '-vf', `tmix=frames=${sub}:weights='${pesos}',select='eq(mod(n\\,${sub})\\,${sub - 1})',setpts=N/(${fps}*TB)`,
      '-r', String(fps), '-c:v', 'ffv1', '-pix_fmt', 'rgb24', saida], { stdio: ['pipe', 'inherit', 'inherit'] });
    const escreve = (buf) => new Promise((r) => (ff.stdin.write(buf) ? r() : ff.stdin.once('drain', r)));
    for (let f = ini; f < fim; f++) {
      for (let k = 0; k < sub; k++) {
        await page.evaluate((t) => window.renderFrame(t), f / fps + (k / sub) * (0.5 / fps));
        await escreve(await page.screenshot({ type: 'png' }));
      }
      if ((f - ini) % 60 === 0) console.log(`[${ini}-${fim}] quadro ${f}, ${((Date.now() - t0) / ((f - ini + 1) * sub)).toFixed(0)} ms por subquadro`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log('segmento', saida);
  }
  console.log('pronto em', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
