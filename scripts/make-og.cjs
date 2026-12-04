// Link-preview pictures (what WhatsApp and the others show when a link is sent): public/og/<surah>.jpg for every painted
// cover, cut to 1200x630, public/og/app.jpg for the app's own link (a strip of six covers) and public/og/kids.jpg for
// ركن الصغار (a strip of its own pictures). No text on them: the title comes from the page.
// Run after adding or repainting covers: npm run og
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const covers = path.join(root, 'public/covers'), out = path.join(root, 'public/og');
const W = 1200, H = 630, Q = 72;
// [picture, which part of its width to keep in the slice (percent)]
const KIDS = [['k-105-al-fil', 40], ['k-p16-yunus', 66], ['k-093-ad-duha', 36], ['k-q05-an-nahl', 44]];
const src = n => 'data:image/webp;base64,' + fs.readFileSync(/^\d+$/.test(String(n)) ? path.join(covers, n + '.webp') : path.join(root, 'public/pictures', n + '.webp')).toString('base64');
const one = n => `<!doctype html><style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#111}img{width:100%;height:100%;object-fit:cover;object-position:50% 42%;display:block}</style><img src="${src(n)}">`;
const strip = list => `<!doctype html><style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#0C0C0F}div{display:flex;gap:6px;height:100%}img{flex:1;min-width:0;height:100%;object-fit:cover;display:block}</style><div>${list.map(n => Array.isArray(n) ? `<img src="${src(n[0])}" style="object-position:${n[1]}% 50%">` : `<img src="${src(n)}">`).join('')}</div>`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const nums = fs.readdirSync(covers).map(f => /^(\d+)\.webp$/.exec(f)).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const shot = async (html, name) => {
    await p.setContent(html);
    await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    await p.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: Q });
  };
  for (const n of nums) await shot(one(n), String(n));
  // the app's own link: the first stories a new reader meets, and the two the mushaf opens with
  await shot(strip([114, 93, 105, 12, 18, 1].filter(n => nums.includes(n))), 'app');
  // ركن الصغار: pictures from its own stories
  await shot(strip(KIDS.filter(k => fs.existsSync(path.join(root, 'public/pictures', k[0] + '.webp')))), 'kids');
  await b.close();
  const kb = fs.readdirSync(out).reduce((s, f) => s + fs.statSync(path.join(out, f)).size, 0) / 1024;
  console.log(`og: ${nums.length + 2} pictures, ${Math.round(kb)} KB`);
})();
