// «هويتي»: a visitor can put their own logo, name and colours on every picture the app makes (the «احفظها صور»
// carousel and the share cards), so they can share the content under their own identity. Everything stays on this
// device: the logo is shrunk here and kept in localStorage, never sent anywhere. What a visitor can change is the
// look only: the verse text, its surah and ayah number and the source line stay as they are on every picture.
// Colours a visitor picks are darkened or lightened just enough to keep text and verses readable.
const HAWIYA = (() => {
'use strict';
const T = {
  title: 'هويتي',
  on: 'بهويتي',
  off: 'بدون هوية',
  sumOn: 'مفعّلة على الصور',
  sumOff: 'حط شعارك وألوانك على الصور',
  logo: 'الشعار',
  upload: 'ارفع شعارك',
  change: 'غيّر الشعار',
  remove: 'شيل الشعار',
  logoHelp: 'يفضّل PNG بخلفية شفافة. الشعار يبقى في جهازك وما يوصلنا.',
  handle: 'اسمك أو حسابك (اختياري)',
  handlePh: '@حسابك',
  pos: 'مكان الشعار',
  poss: { br: 'تحت يمين', bl: 'تحت يسار', tr: 'فوق يمين', tl: 'فوق يسار' },
  size: 'الحجم',
  sizes: { s: 'صغير', m: 'متوسط' },
  colours: 'الألوان',
  own: 'ألوان المحتوى',
  fromLogo: 'خذ الألوان من شعاري',
  noHue: 'ما لقينا ألوان واضحة في الشعار. اختر من المجموعات.',
  ground: 'الخلفية',
  main: 'اللون الأساسي',
  fixed: 'عدّلنا درجة الألوان شوي عشان يبقى الكلام والآيات واضحة.',
  locked: 'ثابت ما يتغير: نص الآية من المصحف، ورقمها واسم السورة، وسطر المصدر.',
  big: 'الشعار كبير، جرّب صورة أصغر.',
  full: 'ما قدرنا نحفظ الشعار في جهازك، بيبقى لين تسكّر الصفحة.',
  set: n => `مجموعة ألوان ${n}`,
};
const KEY = 'qisas-hawiya';
const FONT = 'Vazirmatn, system-ui, sans-serif';
const PAPER = '#FBF8F3';
// [dark ground, main colour, light highlight] like the stories' own palettes (ART[n].p)
const PALS = [
  ['#1F3A33', '#2F7A64', '#F3C982'], ['#1C2541', '#C2441F', '#F6C177'], ['#2A1B3D', '#7B4FB8', '#F2B5D4'], ['#12303F', '#1F7A9E', '#9FE3E0'],
  ['#3B1F16', '#B4532A', '#F7D08A'], ['#202124', '#3C4043', '#E8EAED'], ['#2E3A1F', '#6B8E23', '#E6E29A'], ['#3A1830', '#B23A6F', '#FFD3B5'],
];
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LTR = document.documentElement.dir === 'ltr';
const num = n => LTR ? String(n) : AR(n);

// ---------- state ----------
// on, logo (data URL), handle, pos (br|bl|tr|tl), size (s|m), pal (null = the content's own colours), dark (logo is dark)
let S = { on: false, logo: '', handle: '', pos: 'br', size: 's', pal: null, dark: false, hues: [] };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (!T.poss[S.pos]) S.pos = 'br';
if (!T.sizes[S.size]) S.size = 's';
let note = '', open = false, img = null, imgSrc = '';
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch (e) { try { const { logo, ...rest } = S; localStorage.setItem(KEY, JSON.stringify(rest)); } catch (er) {} return false; }
}
function logoImg() {
  if (!S.logo) return null;
  if (imgSrc !== S.logo) { imgSrc = S.logo; img = new Image(); img.decoding = 'async'; img.src = S.logo; }
  return img;
}
async function ready() {
  const im = logoImg();
  if (im && !im.complete) await new Promise(r => { im.onload = im.onerror = r; });
  return im && im.naturalWidth ? im : null;
}
const active = () => S.on && !!(S.logo || S.handle.trim());

// ---------- colour ----------
const hex2rgb = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0); };
const rgb2hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const lum = c => { const a = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
const contrast = (a, b) => { const x = lum(hex2rgb(a)), y = lum(hex2rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (h, t, k) => { const a = hex2rgb(h), b = hex2rgb(t); return rgb2hex(a.map((v, i) => v + (b[i] - v) * k)); };
function hsl(h, s, l) { s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return rgb2hex([f(0), f(8), f(4)]); }
// Text must read: white on the dark ground, the main colour on paper, the highlight (verses on cards) on the ground.
function guard(p) {
  let [d, a, l] = p.map(c => rgb2hex(hex2rgb(c))), changed = false;
  for (let k = 0; k < 24 && contrast(d, '#FFFFFF') < 7; k++) { d = mix(d, '#000000', 0.12); changed = true; }
  for (let k = 0; k < 24 && contrast(a, PAPER) < 4.5; k++) { a = mix(a, '#000000', 0.1); changed = true; }
  for (let k = 0; k < 24 && contrast(l, d) < 4.5; k++) { l = mix(l, '#FFFFFF', 0.15); changed = true; }
  return { pal: [d, a, l], changed };
}
// The palette for a picture: the visitor's (made readable) when they chose one, else the content's own.
function pal(own) { return active() && S.pal ? guard(S.pal).pal : own; }

// ---------- the logo ----------
// Shrinks the picture to at most 480px, reads whether it is dark (it then gets a light chip on dark pictures)
// and its two strongest colours (for «خذ الألوان من شعاري»).
function readLogo(im) {
  const r = Math.min(1, 480 / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * r)); c.height = Math.max(1, Math.round(im.height * r));
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
  const n = 64, s = document.createElement('canvas'); s.width = s.height = n; const y = s.getContext('2d');
  y.drawImage(im, 0, 0, n, n);
  const d = y.getImageData(0, 0, n, n).data;
  let L = 0, cnt = 0; const bins = Array.from({ length: 36 }, () => 0);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    L += lum([d[i], d[i + 1], d[i + 2]]); cnt++;
    const R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2;
    const sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
    if (sat < 0.25 || l < 0.12 || l > 0.9) continue;
    let h = mx === R ? ((G - B) / (mx - mn)) % 6 : mx === G ? (B - R) / (mx - mn) + 2 : (R - G) / (mx - mn) + 4;
    h = (h * 60 + 360) % 360; bins[Math.floor(h / 10) % 36] += sat;
  }
  const hues = bins.map((w, i) => [w, i * 10 + 5]).filter(b => b[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 2).map(b => b[1]);
  return { url: c.toDataURL('image/png'), dark: cnt ? L / cnt < 0.12 : false, hues };
}
function fromFile(f, done) {
  if (!f || !/^image\//.test(f.type)) return;
  if (f.size > 8e6) { note = T.big; done(); return; }
  const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => {
    URL.revokeObjectURL(u);
    try { const r = readLogo(im); S.logo = r.url; S.dark = r.dark; S.hues = r.hues; S.on = true; note = save() ? '' : T.full; }
    catch (e) { note = T.big; }
    done();
  };
  im.onerror = () => { URL.revokeObjectURL(u); note = T.big; done(); };
  im.src = u;
}
function logoColours() {
  if (!S.hues || !S.hues.length) { note = T.noHue; return; }
  const h = S.hues[0], h2 = S.hues[1] != null ? S.hues[1] : (h + 30) % 360;
  S.pal = [hsl(h, 45, 16), hsl(h, 62, 40), hsl(h2, 80, 72)];
}

// ---------- drawing ----------
// Height of the mark on a picture u times 1080 wide.
const height = u => (S.size === 'm' ? 120 : 84) * u;
function rrect(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
// Draws the logo and the name in one row, its top at y, against the right or left edge (side = margin).
// ground: 'dark' (white name, light chip behind a dark logo) or 'paper' (name in the main colour).
function mark(x, o) {
  if (!active()) return;
  const { W, y, u = 1, side = 88 * u, ground = 'dark', colour = '#1B1A1F' } = o;
  const right = o.right != null ? o.right : S.pos[1] === 'r';
  const h = height(u), im = img && img.naturalWidth ? img : null;
  const hd = S.handle.trim();
  x.save();
  x.font = `700 ${Math.round((S.size === 'm' ? 34 : 28) * u)}px ${FONT}`;
  const tw = hd ? x.measureText(hd).width : 0, gap = im && hd ? 16 * u : 0;
  const lw = im ? h * Math.min(2.6, Math.max(0.4, im.naturalWidth / im.naturalHeight)) : 0;
  const total = lw + gap + tw;
  const X0 = right ? W - side - total : side;
  // the logo sits at the outer edge, the name beside it towards the middle
  const LX = right ? W - side - lw : side, TX = right ? X0 : side + lw + gap;
  if (im) {
    if (ground === 'dark' && S.dark) { x.fillStyle = 'rgba(255,255,255,.94)'; rrect(x, LX - 12 * u, y - 12 * u, lw + 24 * u, h + 24 * u, 18 * u); x.fill(); }
    x.drawImage(im, LX, y, lw, h);
  }
  if (hd) {
    x.fillStyle = ground === 'dark' ? 'rgba(255,255,255,.94)' : colour;
    x.direction = 'ltr'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(hd, TX, y + h / 2);
  }
  x.restore();
}

// ---------- settings (inside the carousel and card sheets) ----------
const sw = (p, i, on) => `<button type="button" class="hw-sw" data-hw-pal="${i}" aria-pressed="${on}" aria-label="${esc(i < 0 ? T.own : T.set(num(i + 1)))}">${i < 0 ? `<span class="hw-own">${T.own}</span>` : p.map(c => `<span style="background:${c}"></span>`).join('')}</button>`;
function html() {
  const on = S.on, palKey = S.pal ? PALS.findIndex(p => p.join() === S.pal.join()) : -1;
  const g = S.pal ? guard(S.pal) : null;
  return `<details class="hw" ${open ? 'open' : ''}><summary><span class="hw-t">${T.title}</span><small>${active() ? T.sumOn : T.sumOff}</small></summary>
  <div class="hw-body">
    <div class="hw-on" role="group"><button type="button" class="sh-chip" data-hw-on="0" aria-pressed="${!on}">${T.off}</button><button type="button" class="sh-chip" data-hw-on="1" aria-pressed="${on}">${T.on}</button></div>
    <div class="hw-sec"><b>${T.logo}</b>
      <div class="hw-logo"><div class="hw-prev">${S.logo ? `<img src="${S.logo}" alt="">` : ''}</div>
      <div class="hw-row"><label class="sh-chip hw-file">${S.logo ? T.change : T.upload}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-hw-file="1"></label>${S.logo ? `<button type="button" class="sh-chip" data-hw-act="nologo">${T.remove}</button>` : ''}</div></div>
      <p class="hw-help">${T.logoHelp}</p></div>
    <div class="hw-sec"><label for="hwHandle"><b>${T.handle}</b></label><input type="text" id="hwHandle" dir="auto" maxlength="40" placeholder="${esc(T.handlePh)}" value="${esc(S.handle)}" data-hw-handle="1"></div>
    <div class="hw-sec"><b>${T.pos}</b><div class="hw-row">${Object.entries(T.poss).map(([k, v]) => `<button type="button" class="sh-chip" data-hw-pos="${k}" aria-pressed="${S.pos === k}">${v}</button>`).join('')}</div>
      <div class="hw-row">${Object.entries(T.sizes).map(([k, v]) => `<button type="button" class="sh-chip" data-hw-size="${k}" aria-pressed="${S.size === k}">${v}</button>`).join('')}</div></div>
    <div class="hw-sec"><b>${T.colours}</b>
      <div class="hw-sws">${sw(null, -1, !S.pal)}${PALS.map((p, i) => sw(p, i, palKey === i)).join('')}</div>
      <div class="hw-row">${S.logo ? `<button type="button" class="sh-chip" data-hw-act="fromlogo">${T.fromLogo}</button>` : ''}
        <label class="hw-col">${T.ground}<input type="color" value="${(S.pal || PALS[0])[0]}" data-hw-col="0"></label><label class="hw-col">${T.main}<input type="color" value="${(S.pal || PALS[0])[1]}" data-hw-col="1"></label></div>
      ${g && g.changed ? `<p class="hw-note">${T.fixed}</p>` : ''}${note ? `<p class="hw-note">${esc(note)}</p>` : ''}</div>
    <p class="hw-lock">${T.locked}</p>
  </div></details>`;
}
// Wires the settings inside a sheet; onChange redraws the pictures (and the settings with them).
function bind(root, onChange) {
  const changed = () => { save(); logoImg(); ready().then(() => onChange()); };
  root.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('hw')) open = e.target.open; }, true);
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-hw-on],[data-hw-pos],[data-hw-size],[data-hw-pal],[data-hw-act]');
    if (!b || !root.contains(b)) return;
    e.preventDefault(); e.stopPropagation(); note = '';
    const d = b.dataset;
    if (d.hwOn) S.on = d.hwOn === '1';
    else if (d.hwPos) { S.pos = d.hwPos; S.on = true; }
    else if (d.hwSize) { S.size = d.hwSize; S.on = true; }
    else if (d.hwPal) { const i = +d.hwPal; S.pal = i < 0 ? null : PALS[i].slice(); if (i >= 0) S.on = true; }
    else if (d.hwAct === 'nologo') { S.logo = ''; S.dark = false; S.hues = []; img = null; imgSrc = ''; }
    else if (d.hwAct === 'fromlogo') { logoColours(); S.on = true; }
    changed();
  }, true);
  root.addEventListener('change', e => {
    const t = e.target, d = t.dataset || {};
    if (d.hwFile) { note = ''; fromFile(t.files && t.files[0], changed); return; }
    if (d.hwHandle) { S.handle = t.value.slice(0, 40); if (S.handle.trim()) S.on = true; note = ''; changed(); return; }
    if (d.hwCol) { const p = (S.pal || PALS[0]).slice(); p[+d.hwCol] = t.value; S.pal = p; S.on = true; note = ''; changed(); }
  }, true);
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.hwHandle) { e.preventDefault(); e.target.blur(); } }, true);
}

logoImg();
return { html, bind, mark, pal, height, active, ready, get pos() { return S.pos; }, guard, contrast, _state: () => S };
})();
