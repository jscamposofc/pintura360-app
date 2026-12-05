// Uso: node lib/snap.js src/<tema>/index.html 1.5 4 9.2 …  → PNGs em out/stills/
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const [page, ...ts] = process.argv.slice(2);
  const dir = path.resolve('out/stills'); fs.mkdirSync(dir, { recursive: true });
  const name = path.basename(path.dirname(page));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['warning', 'error'].includes(m.type()) && console.log(m.type(), m.text()));
  await p.goto('file://' + path.resolve(page));
  await p.waitForFunction('window.READY === true', null, { timeout: 60000 });
  for (const t of ts) { await p.evaluate((x) => window.renderAt(x), +t); await p.screenshot({ path: path.join(dir, `${name}-${t}.png`) }); }
  await b.close();
})();
