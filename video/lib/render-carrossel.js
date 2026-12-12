// Gera as imagens de um carrossel: node lib/render-carrossel.js <tema>
// Lê carrosseis/<tema>/slides.js e escreve out/carrosseis/<tema>/01.jpg, 02.jpg… (1080×1350, JPEG — o Instagram só aceita JPEG em carrosséis)
// e uma folha de contacto out/carrosseis/<tema>/_folha.jpg para revisão.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

(async () => {
  const tema = process.argv[2];
  if (!tema) { console.error('uso: node lib/render-carrossel.js <tema>'); process.exit(1); }
  const root = path.resolve(__dirname, '..');
  const outDir = path.join(root, 'out', 'carrosseis', tema);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (/^\d\d\.jpg$/.test(f)) fs.unlinkSync(path.join(outDir, f));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const url = (i) => 'file://' + path.join(root, 'carrosseis', 'modelo.html') + `?t=${encodeURIComponent(tema)}&i=${i}`;
  await page.goto(url(0)); await page.waitForFunction('window.READY === true');
  const n = await page.evaluate('window.N');
  const files = [];
  for (let i = 0; i < n; i++) {
    await page.goto(url(i)); await page.waitForFunction('window.READY === true');
    // Falha se algum texto sair da área do slide.
    const over = await page.evaluate(() => [...document.querySelectorAll('.s *')].filter((e) => { const r = e.getBoundingClientRect(); return e.children.length === 0 && e.textContent.trim() && (r.right > 1081 || r.bottom > 1351 || r.left < -1); }).map((e) => e.textContent.trim().slice(0, 40)));
    const f = path.join(outDir, String(i + 1).padStart(2, '0') + '.jpg');
    await page.screenshot({ path: f, type: 'jpeg', quality: 92 });
    files.push(f);
    if (over.length) console.warn(`AVISO slide ${i + 1}: texto fora do slide: ${over.join(' | ')}`);
  }
  await browser.close();
  // Folha de contacto (todas as imagens lado a lado, reduzidas) para revisão rápida.
  const cols = Math.min(n, 4), rows = Math.ceil(n / cols);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex',
    files.map((_, i) => `[${i}:v]scale=432:540[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') +
    `xstack=inputs=${n}:layout=${files.map((_, i) => `${(i % cols) * 432}_${Math.floor(i / cols) * 540}`).join('|')}:fill=white`,
    path.join(outDir, '_folha.jpg')].filter(Boolean));
  console.log(`${n} slides em ${outDir}`);
})();
