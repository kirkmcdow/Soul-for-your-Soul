(async () => {
const { chromium } = require('playwright');
const fs = require('fs');
const views = process.argv.slice(2);
const out = process.env.OUT || 'renders';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto('http://localhost:8765/index.html');
await page.waitForFunction('window.READY === true', null, { timeout: 300000 });
for (const v of views) {
  const t = Date.now();
  const url = await page.evaluate(n => window.render(n), v);
  fs.writeFileSync(`${out}/${v}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(v, (Date.now() - t) / 1000 + 's');
}
await browser.close();
})();
