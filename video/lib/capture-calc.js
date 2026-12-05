// Captura a calculadora real do site (largura de telemóvel) para usar dentro do mockup.
// Uso: node lib/capture-calc.js http://localhost:3000 src/<tema>/cap [areaDe] [areaAte] [passo] [tipo]
//   tipo: "Pintura Interior" | "Pintura Exterior" | "Comercial"  ·  material: Pintura360 fornece (por omissão)
// Arranque do site local (na pasta da app): NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy npx next dev -p 3000
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [url, outDir, de = 20, ate = 80, passo = 2, tipo] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.5 });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: 'nextjs-portal{display:none!important} .site-header{display:none!important}' });
  if (tipo) await p.click(`.type-btn:has-text("${tipo}")`);
  const card = await p.$('.calc-card'); await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  const setArea = async (v) => p.$eval('#calc-area', (el, v) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  for (let v = +de; v <= +ate; v += +passo) { await setArea(v); await p.waitForTimeout(30); await card.screenshot({ path: path.join(outDir, 'a' + String(v).padStart(3, '0') + '.png') }); }
  const rel = async (sel) => { const r = await (await p.$(sel)).boundingBox(); return { x: r.x - box.x, y: r.y - box.y, w: r.width, h: r.height }; };
  const pos = { tipos: await rel('.type-grid'), slider: await rel('#calc-area'), area: await rel('.area-display'), tiers: await rel('.tier-list'), essencial: await rel('.tier-card:nth-child(1)'), cta: await rel('.calc-card a.btn'), card: { w: box.width, h: box.height } };
  fs.writeFileSync(path.join(path.dirname(outDir), 'pos.js'), 'window.POSDATA=' + JSON.stringify(pos) + ';');
  console.log('preços', await p.$$eval('.tier-price', (e) => e.map((x) => x.textContent)));
  await b.close();
})();
