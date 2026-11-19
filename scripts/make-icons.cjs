// Renders the app icons into public/icons with the bundled font. Run once: npm run icons
const { chromium } = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '..');
const font = 'file://' + path.join(root, 'public/fonts/vazirmatn-arabic-700.woff2');
const page = (size, scale) => `<!doctype html><html dir="rtl"><style>
@font-face{font-family:P;font-weight:700;src:url(${font})}
html,body{margin:0;width:${size}px;height:${size}px;background:#B4441F}
div{width:100%;height:100%;display:grid;place-items:center;color:#FAFAF8;font:700 ${Math.round(size * scale)}px/1 P;padding-bottom:${Math.round(size * .06)}px;box-sizing:border-box}
</style><div>قصص</div>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, size, scale] of [['icon-192', 192, .3], ['icon-512', 512, .3], ['icon-maskable-512', 512, .22], ['apple-touch-icon', 180, .3]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(page(size, scale));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(root, 'public/icons', name + '.png') });
  }
  await b.close();
})();
