// Share cards: anything in the app can become a ready picture for Stories, TikTok, Snapchat, Instagram or
// WhatsApp (1080×1920), a post (1080×1350) or a square (1080×1080). Cards are drawn on a canvas, so the reader
// gets real image files. A verse on a card is always the mushaf's own text (quran/N.json) with its surah and
// ayah number; every card carries its source, the app's name and a QR code that opens the same place.
// «مجموعتي» keeps several cards on this device to share in one go. Each story also has a ready series.
const SHARE = (() => {
'use strict';
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const FMT = { st: { w: 1080, h: 1920, n: 'ستوري', s: 'سناب · تيك توك · ستوري · واتساب' }, po: { w: 1080, h: 1350, n: 'بوست', s: 'انستغرام وإكس' }, sq: { w: 1080, h: 1080, n: 'مربع', s: 'أي مكان' } };
const APP_NAME = 'قصص السور';
const KEY = 'qisas-share';
const MAX = 20;
// No app name, link or QR code on the pictures for now (abdullah, 2026-11-30): the app's own identity comes later.
const BRAND = false;
let cfg = { name: n => 'سورة ' + n, toast: () => {} };
let st = { fmt: 'st', coll: [] };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const $ = id => document.getElementById(id);

// ---------- mushaf text ----------
const qcache = {};
const surah = n => qcache[n] || (qcache[n] = fetch(`quran/${n}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete qcache[n]; throw e; }));
// "S:A:i:A2:j" (from build) → the mushaf words, split by ayah, and the reference label.
async function verseOf(code) {
  const [s, a, i, b, j] = code.split(':').map(Number);
  const v = (await surah(s)).v;
  const lines = [];
  for (let k = a; k <= b; k++) {
    const w = v[k - 1].split(' ');
    const from = k === a ? i : 0, to = k === b ? j : w.length - 1;
    lines.push({ a: k, words: w, from, to });
  }
  return { s, lines };
}
// A quote from a section (lataif, tadabbur...) with its surah and ayah(s): find it as whole words in the mushaf.
const wkey = w => w.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء').replace(/[^\u0621-\u064A]/g, '');
async function locate(at) {
  const v = (await surah(at.s)).v, [f, t] = String(at.a).split('-').map(Number), to = t || f;
  const flat = [];
  for (let a = f; a <= to; a++) v[a - 1].split(' ').forEach((w, i) => flat.push([a, i, wkey(w)]));
  const ks = String(at.q || '').split(/\s+/).map(wkey).filter(Boolean);
  if (ks.length) for (let i = 0; i + ks.length <= flat.length; i++) if (ks.every((k, j) => flat[i + j][2] === k)) { const A = flat[i], B = flat[i + ks.length - 1]; return `${at.s}:${A[0]}:${A[1]}:${B[0]}:${B[1]}`; }
  return `${at.s}:${f}:0:${to}:${v[to - 1].split(' ').length - 1}`;
}
const refLabel = (s, a, b) => cfg.name(s) + ' ' + (a === b ? AR(a) : AR(a) + '–' + AR(b));
// Verse words for a card, honouring a chosen part [x, y] (flat word indexes inside the quote).
function verseText(V, part) {
  const flat = [];
  V.lines.forEach((l, li) => { for (let k = l.from; k <= l.to; k++) flat.push({ li, k, w: l.words[k] }); });
  const [x, y] = part || [0, flat.length - 1];
  const sel = flat.slice(x, y + 1);
  const out = [];
  for (const li of [...new Set(sel.map(z => z.li))]) {
    const l = V.lines[li], ws = sel.filter(z => z.li === li);
    out.push((ws[0].k > 0 ? '… ' : '') + ws.map(z => z.w).join(' ') + (ws[ws.length - 1].k < l.words.length - 1 ? ' …' : ''));
  }
  const ayat = sel.map(z => V.lines[z.li].a);
  return { lines: out, ref: refLabel(V.s, ayat[0], ayat[ayat.length - 1]), flat };
}

// ---------- images ----------
const imgs = {};
const loadImg = src => imgs[src] || (imgs[src] = new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; }));
const artImg = num => {
  if (typeof drawArtSVG !== 'function') return Promise.reject(new Error('no art'));
  const k = coverKey(num);
  if (k) return loadImg('covers/' + k + '.webp');
  const svg = drawArtSVG(num).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"');
  return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
};
const palette = num => ((typeof ART !== 'undefined' && ART[num]) || { p: ['#1C2541', '#E4572E', '#F6C177'] }).p;

// ---------- drawing ----------
function cover(x, im, X, Y, W, H) {
  const r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r;
  x.drawImage(im, X + (W - w) / 2, Y + (H - h) / 2, w, h);
}
function rrect(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function wrap(x, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let cur = '';
    for (const w of para.split(' ').filter(Boolean)) {
      const t = cur ? cur + ' ' + w : w;
      if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    out.push(cur);
  }
  return out;
}
function drawQR(x, url, X, Y, S) {
  if (typeof qrcode !== 'function') return false;
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), pad = S * 0.08, m = (S - pad * 2) / n;
  x.fillStyle = '#fff'; rrect(x, X, Y, S, S, S * 0.1); x.fill();
  x.fillStyle = '#111';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(X + pad + c * m, Y + pad + r * m, Math.ceil(m), Math.ceil(m));
  return true;
}
const linkOf = spec => location.origin + location.pathname + '#' + (spec.link || 'home');

// Lays text blocks out in a box, shrinking everything together until it fits.
function fit(x, blocks, W, H) {
  for (let k = 1; k >= 0.5; k -= 0.04) {
    let total = 0;
    const laid = blocks.map(b => {
      if (b.img) { const h = Math.min(b.h * k, W / b.ratio); total += h + b.gap * k; return { ...b, hh: h }; }
      const size = Math.round(b.size * k);
      x.font = `${b.w} ${size}px Vazirmatn, system-ui, sans-serif`;
      const lines = b.text ? wrap(x, b.text, W) : [];
      const h = lines.length * size * b.lh;
      total += h + b.gap * k;
      return { ...b, size, lines, hh: h };
    });
    if (total <= H || k <= 0.52) return { laid, total };
  }
}

async function render(spec, fmt = 'st', scale = 1) {
  const F = FMT[fmt], W = Math.round(F.w * scale), H = Math.round(F.h * scale), u = W / 1080;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const HW = typeof HAWIYA !== 'undefined';
  if (HW) await HAWIYA.ready();
  const [c1, c2, c3] = HW ? HAWIYA.pal(palette(spec.num)) : palette(spec.num);
  try { await Promise.all(['400', '600', '700', '800'].map(w => document.fonts.load(`${w} 40px Vazirmatn`, 'آب'))); } catch (e) {}
  // ground: the surah's own art, darkened so text always reads
  x.fillStyle = c1; x.fillRect(0, 0, W, H);
  try { const a = await artImg(spec.num || 1); x.globalAlpha = 0.9; cover(x, a, 0, 0, W, H); x.globalAlpha = 1; } catch (e) {}
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(8,8,14,.55)'); g.addColorStop(0.45, 'rgba(8,8,14,.62)'); g.addColorStop(1, 'rgba(8,8,14,.88)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  // safe margins: a story keeps text clear of the app's own bars at the top and bottom
  const side = 92 * u;
  let top = (fmt === 'st' ? 250 : 92) * u, foot = (fmt === 'st' ? 330 : 236) * u;
  // «هويتي»: the visitor's logo and name, above the label or above the source line, with room kept for them
  let mk = null;
  if (HW && HAWIYA.active()) { const h = HAWIYA.height(u); if (HAWIYA.pos[0] === 't') { mk = top - 62 * u; top += h + 24 * u; } else { mk = H - foot + 40 * u; foot += h + 60 * u; } }
  x.direction = 'rtl'; x.textBaseline = 'alphabetic';
  const R = W - side, inner = W - side * 2;

  // label + series counter
  x.font = `700 ${Math.round(34 * u)}px Vazirmatn, sans-serif`;
  const label = spec.label || '';
  if (label) {
    const lw = x.measureText(label).width + 44 * u, lh = 62 * u;
    x.fillStyle = c3; rrect(x, R - lw, top - lh, lw, lh, lh / 2); x.fill();
    x.fillStyle = '#141414'; x.textAlign = 'center'; x.fillText(label, R - lw / 2, top - lh / 2 + 12 * u);
  }
  if (spec.ser) { x.textAlign = 'left'; x.fillStyle = 'rgba(255,255,255,.8)'; x.font = `700 ${Math.round(34 * u)}px Vazirmatn, sans-serif`; x.fillText(AR(spec.ser[0]) + ' من ' + AR(spec.ser[1]), side, top - 20 * u); }

  // content blocks
  const sq = fmt === 'sq', blocks = [];
  let im = null;
  if (spec.img) { try { im = await loadImg(spec.img); } catch (e) {} }
  if (im) blocks.push({ img: im, ratio: sq ? 2.2 : fmt === 'po' ? 1.9 : 1.33, h: sq ? 360 * u : fmt === 'po' ? 470 * u : 720 * u, gap: 44 * u });
  const V = spec.verseLines ? spec : null;
  if (spec.word) blocks.push({ text: spec.word, size: (sq ? 150 : 190) * u, w: 800, lh: 1.35, color: c3, gap: 26 * u });
  if (spec.title) blocks.push({ text: spec.title, size: (spec.k === 'title' ? 96 : 66) * u, w: 800, lh: 1.42, color: '#fff', gap: 30 * u });
  if (spec.k === 'verse' && V) blocks.push({ text: V.verseLines.join('\n'), size: 78 * u, w: 700, lh: 1.85, color: c3, gap: 22 * u, center: true }, { text: V.ref, size: 34 * u, w: 600, lh: 1.5, color: 'rgba(255,255,255,.78)', gap: 40 * u, center: true });
  if (spec.cap) blocks.push({ text: spec.cap, size: (sq ? 50 : 58) * u, w: 700, lh: 1.5, color: '#fff', gap: 28 * u });
  if (spec.text) blocks.push({ text: spec.text, size: (sq ? 38 : 44) * u, w: 400, lh: 1.75, color: 'rgba(255,255,255,.9)', gap: 30 * u });
  if (spec.k !== 'verse' && V) blocks.push({ text: V.verseLines.join('\n'), size: 54 * u, w: 700, lh: 1.8, color: c3, gap: 10 * u }, { text: V.ref, size: 32 * u, w: 600, lh: 1.5, color: 'rgba(255,255,255,.72)', gap: 0 });
  const boxTop = top + 56 * u, boxH = H - foot - boxTop - 40 * u;
  const { laid, total } = fit(x, blocks, inner, boxH);
  let y = boxTop + Math.max(0, (boxH - total) / 2);
  for (const b of laid) {
    if (b.img) {
      x.save(); rrect(x, side, y, inner, b.hh, 34 * u); x.clip(); cover(x, b.img, side, y, inner, b.hh); x.restore();
      x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 2 * u; rrect(x, side, y, inner, b.hh, 34 * u); x.stroke();
      y += b.hh + b.gap; continue;
    }
    x.font = `${b.w} ${b.size}px Vazirmatn, system-ui, sans-serif`; x.fillStyle = b.color;
    x.textAlign = b.center ? 'center' : 'right';
    for (const l of b.lines) { y += b.size * b.lh; x.fillText(l, b.center ? W / 2 : R, y - b.size * (b.lh - 1) / 2 - b.size * 0.18); }
    y += b.gap;
  }

  // footer: source, app name, QR to the same place
  const qs = (fmt === 'st' ? 150 : 124) * u, fy = H - foot + 40 * u;
  const hasQR = BRAND && spec.qr !== false && drawQR(x, linkOf(spec), side, fy, qs);
  x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `800 ${Math.round(36 * u)}px Vazirmatn, sans-serif`;
  const ax = side + (hasQR ? qs + 26 * u : 0);
  if (BRAND) x.fillText(APP_NAME, ax, fy + 52 * u);
  x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `400 ${Math.round(25 * u)}px Vazirmatn, sans-serif`;
  x.direction = 'ltr'; if (BRAND) x.fillText(location.host || 'qisas-app', ax, fy + 92 * u); x.direction = 'rtl';
  if (hasQR) { x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `400 ${Math.round(25 * u)}px Vazirmatn, sans-serif`; x.fillText('صوّر الرمز وكمّل', ax, fy + 128 * u); }
  x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.82)'; x.font = `600 ${Math.round(28 * u)}px Vazirmatn, sans-serif`;
  let src = spec.src ? (spec.src.startsWith('المصدر') ? spec.src : 'المصدر: ' + spec.src) : (V ? 'نص الآية من المصحف' : '');
  // doubts, rulings and the Names of Allah: the card says it is a draft not yet reviewed by a scholar
  if (/^#(shubuhat|ahkam|asma|naskh)\b/.test(location.hash)) src += (src ? ' · ' : '') + 'مسودة لم يراجعها مختص شرعي';
  const srcLines = wrap(x, src, W / 2 - side);
  srcLines.slice(0, 3).forEach((l, i) => x.fillText(l, R, fy + 44 * u + i * 40 * u));
  if (mk != null) HAWIYA.mark(x, { W, y: mk, u, side, ground: 'dark' });
  // (other sections: no «draft» stamp on pictures; the source line is enough, and the app says what is under review)
  return c;
}

// ---------- specs ----------
// Resolves the verse of a spec (mushaf text, chosen part) before drawing.
async function prepare(spec) {
  const s = { ...spec };
  if (!s.a && s.at) { try { s.a = await locate(s.at); } catch (e) {} }
  if (s.a) {
    try {
      const V = await verseOf(s.a), t = verseText(V, s.part);
      s.verseLines = t.lines; s.ref = t.ref; s.num = s.num || V.s; s.words = t.flat.length;
    } catch (e) { delete s.a; }
  } else if (s.verse) { s.verseLines = [s.verse]; s.ref = s.ref || ''; }
  return s;
}
// JPEG: a painted card is a third of its PNG size, so several go out in one share without the app choking on them.
const toBlob = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
async function files(specs, fmt) {
  const out = [];
  let i = 0;
  for (const sp of specs) { i++; const c = await render(await prepare(sp), fmt); out.push(new File([await toBlob(c)], `qisas-${i}.jpg`, { type: 'image/jpeg' })); }
  return out;
}
async function deliver(specs, fmt, how) {
  const msg = specs.length > 1 ? `جهزنا ${AR(specs.length)} صور` : 'جهزنا الصورة';
  busy(true);
  try {
    const fs = await files(specs, fmt);
    if (how !== 'save' && navigator.canShare && navigator.canShare({ files: fs })) {
      busy(false);
      let ok = true;
      try { await navigator.share({ files: fs }); } catch (e) { ok = false; if (e && e.name !== 'AbortError') cfg.toast('ما انفتحت المشاركة. جرّب «احفظ بالصور».'); }
      if (ok && cfg.onShare) cfg.onShare();
      return;
    }
    for (const f of fs) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); await new Promise(r => setTimeout(r, 250)); }
    if (cfg.onShare) cfg.onShare();
    cfg.toast(how === 'save' ? msg + ' ونزلت عندك' : msg + ' ونزلت عندك، انشرها من الصور');
  } catch (e) { cfg.toast('ما قدرنا نجهز الصورة. جرّب مرة ثانية.'); }
  busy(false);
}

// ---------- sheet UI ----------
let host = null, cur = null, pend = null, series = null, renderTok = 0;
function ui() {
  if (host) return;
  host = document.createElement('div');
  host.innerHTML = `<div class="sh-scrim" id="shScrim" hidden></div>
  <div class="sh-sheet" id="shSheet" role="dialog" aria-modal="true" aria-labelledby="shH" hidden><div class="sh-grab"></div><div id="shBody"></div></div>
  <button class="sh-pill" id="shPill" type="button" hidden></button>
  <button class="sh-sel" id="shSel" type="button" hidden>${ICO}اعملها بطاقة</button>
  <div class="sh-busy" id="shBusy" hidden><i></i>نجهز الصور…</div>`;
  document.body.appendChild(host);
  $('shScrim').onclick = close;
  $('shPill').onclick = openColl;
  $('shBody').addEventListener('click', onClick);
  if (typeof HAWIYA !== 'undefined') HAWIYA.bind($('shBody'), () => { if (cur) draw(); else if (series) drawSeries(); else if (!$('shSheet').hidden) openColl(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('shSheet').hidden) close(); });
  pill();
}
// «هويتي» settings under the size chips of every sheet that makes pictures
function hawiya() {
  if (typeof HAWIYA === 'undefined') return;
  const ch = $('shBody').querySelectorAll('.sh-chips');
  if (ch.length) ch[ch.length - 1].insertAdjacentHTML('afterend', HAWIYA.html());
}
const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="12" height="18" rx="2.5"/><path d="M14 8h5v5M19 8l-7 7"/></svg>';
function busy(on) { if (host) $('shBusy').hidden = !on; }
function openSheet(html) { ui(); $('shBody').innerHTML = html; hawiya(); $('shSheet').hidden = false; $('shScrim').hidden = false; requestAnimationFrame(() => $('shSheet').classList.add('on')); $('shSel').hidden = true; }
function close() { if (!host) return; $('shSheet').classList.remove('on'); $('shScrim').hidden = true; setTimeout(() => { $('shSheet').hidden = true; }, 250); cur = null; series = null; }
const chips = (on, attr) => Object.entries(FMT).map(([k, f]) => `<button class="sh-chip" type="button" data-${attr}="${k}" aria-pressed="${on === k}">${f.n}<small>${f.s}</small></button>`).join('');
async function preview(el, spec, fmt, w) {
  const tok = ++renderTok;
  const c = await render(await prepare(spec), fmt, w / 1080 * 2);
  if (tok !== renderTok && el.id === 'shPrev') return;
  c.className = 'sh-canvas'; c.style.width = w + 'px';
  el.replaceChildren(c);
}

// One card.
// A verse in a story or a mushaf page (spec.el, its paragraph) opens with its explanation as a carousel first; the
// sheet's «الآية بس» tab comes back here for the one-picture card.
const VTABS = ['الآية مع شرحها', 'الآية بس'];
const withExplanation = spec => !!spec.el && typeof CAROUSEL !== 'undefined' && !!CAROUSEL.verse;
function open(spec) {
  if (withExplanation(spec) && !spec.single) { CAROUSEL.verse(spec.el, spec); return; }
  cur = { ...spec }; pend = null;
  draw();
}
async function draw() {
  const p = await prepare(cur);
  const words = p.a ? (await verseOf(p.a)) : null;
  let wordChips = '';
  if (words) {
    const flat = verseText(words).flat;
    if (flat.length > 1) {
      const [x, y] = cur.part || [-1, -1];
      wordChips = `<div class="sh-lbl"><span>تبي جزء من الآية بس؟</span>${cur.part ? '<button class="sh-link" type="button" data-act="whole">رجّع الآية كاملة</button>' : ''}</div>
      <div class="sh-words">${flat.map((z, i) => `${i && flat[i - 1].li !== z.li ? '<i class="sh-br"></i>' : ''}<button type="button" data-w="${i}" aria-pressed="${i >= x && i <= y}"${pend === i ? ' class="pend"' : ''}>${esc(z.w)}</button>`).join('')}</div>
      <p class="sh-help">${pend !== null ? 'اضغط آخر كلمة تبيها.' : 'اضغط أول كلمة، بعدين آخر كلمة. اسم السورة ورقم الآية يبقون معها.'}</p>`;
    }
  }
  const inColl = st.coll.some(s => s.id && s.id === cur.id);
  openSheet(`<h2 class="sh-h" id="shH">بطاقة جاهزة</h2>
    <div class="sh-prev" id="shPrev"><div class="sh-load"></div></div>
    ${wordChips}
    <div class="sh-lbl"><span>وين بتنشرها؟</span></div>
    <div class="sh-chips">${chips(st.fmt, 'fmt')}</div>
    <div class="sh-acts">
      <button class="btn primary" type="button" data-act="share">${ICO}شاركها</button>
      <button class="btn ghost" type="button" data-act="add"${inColl ? ' disabled' : ''}>${inColl ? 'في مجموعتك' : '＋ أضف لمجموعتي'}</button>
      <button class="btn ghost" type="button" data-act="save">احفظ بالصور</button>
      ${cur.plain ? '<button class="btn ghost" type="button" data-act="text">شاركها كنص</button>' : ''}
    </div>
    <p class="sh-note">نص الآية ورقمها والمصدر ثابتين في البطاقة.</p>`);
  if (withExplanation(cur)) $('shBody').insertAdjacentHTML('afterbegin', `<div class="sh-tabs" role="tablist">${VTABS.map((t, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 1}">${t}</button>`).join('')}</div>`);
  preview($('shPrev'), cur, st.fmt, st.fmt === 'st' ? 190 : st.fmt === 'po' ? 230 : 250);
}

// The collection.
function pill() {
  if (!host) return;
  const n = st.coll.length, b = $('shPill');
  b.hidden = !n;
  b.innerHTML = `${ICO}<span>مجموعتي (${AR(n)})</span>`;
}
function openColl() {
  series = null;
  const n = st.coll.length;
  openSheet(`<h2 class="sh-h" id="shH">مجموعتي</h2>
    ${n ? `<p class="sh-sub">${AR(n)} ${n > 10 || n < 3 ? 'بطاقة' : 'بطاقات'}. رتّبها مثل ما تبيها تطلع، وانشرها مرة وحدة.</p>
    <div class="sh-grid">${st.coll.map((s, i) => `<div class="sh-it"><span class="sh-ord">${AR(i + 1)}</span><div class="sh-th" data-th="${i}"></div>
      <div class="sh-ctl"><button type="button" data-mv="${i}" data-d="-1" aria-label="قدّمها">→</button><button type="button" data-rm="${i}">شيل</button><button type="button" data-mv="${i}" data-d="1" aria-label="أخّرها">←</button></div></div>`).join('')}</div>
    <div class="sh-lbl"><span>المقاس للكل</span></div>
    <div class="sh-chips">${chips(st.fmt, 'fmt')}</div>
    <div class="sh-acts">
      <button class="btn primary" type="button" data-act="share-all">${ICO}انشرها كلها (${AR(n)})</button>
      <button class="btn ghost" type="button" data-act="save-all">احفظها بالصور</button>
      <button class="btn ghost" type="button" data-act="clear">فضّ المجموعة</button>
    </div>
    <p class="sh-note">في الستوري تنزل وحدة ورا الثانية بنفس الترتيب. المجموعة محفوظة في جهازك بس.</p>`
    : `<p class="sh-empty">ما فيه بطاقات للحين. اضغط «بطاقة» جنب أي آية أو صورة أو لطيفة، أو ظلّل أي كلام وبيطلع لك زر «اعملها بطاقة».</p>`}`);
  thumbs(st.coll, 'th');
}
async function thumbs(list, attr, fmt = 'st') {
  for (let i = 0; i < list.length; i++) {
    const el = host.querySelector(`[data-${attr}="${i}"]`); if (!el) return;
    try { await preview(el, list[i], fmt, fmt === 'st' ? 118 : 140); } catch (e) {}
  }
}

// A ready series: the story's own moments, in order, ready to post as stories or a carousel.
function openSeries(s) {
  series = { ...s, off: new Set(), fmt: st.fmt === 'sq' ? 'st' : st.fmt };
  drawSeries();
}
function drawSeries() {
  const S = series, on = S.frames.filter((_, i) => !S.off.has(i)), n = S.frames.length;
  const title = S.fmt === 'po' ? S.title.replace(/ستوريات$/, 'صور كاروسيل') : S.title;
  openSheet(`<p class="sh-k">سلسلة جاهزة من القصة</p><h2 class="sh-h" id="shH">${esc(title)}</h2>
    <p class="sh-sub">${AR(n)} بطاقات بالترتيب، من القصة نفسها. شيل اللي ما تبيه، وانشر الباقي مرة وحدة.</p>
    <div class="sh-strip">${S.frames.map((f, i) => `<div class="sh-fr${S.off.has(i) ? ' off' : ''}"><span class="sh-ord">${AR(i + 1)}</span><div class="sh-th" data-sf="${i}"></div><button class="sh-inc" type="button" data-inc="${i}" aria-pressed="${!S.off.has(i)}">${S.off.has(i) ? 'رجّعها' : '✓ معها'}</button></div>`).join('')}</div>
    <div class="sh-lbl"><span>تنشرها وين؟</span></div>
    <div class="sh-chips"><button class="sh-chip" type="button" data-sfmt="st" aria-pressed="${S.fmt === 'st'}">ستوريات ورا بعض<small>سناب · تيك توك · انستغرام · واتساب</small></button><button class="sh-chip" type="button" data-sfmt="po" aria-pressed="${S.fmt === 'po'}">بوست كاروسيل<small>انستغرام، تسحب يمين</small></button></div>
    <div class="sh-acts">
      <button class="btn primary" type="button" data-act="share-series"${on.length ? '' : ' disabled'}>${ICO}انشر الـ${AR(on.length)} مرة وحدة</button>
      ${S.plain ? '<button class="btn ghost" type="button" data-act="link">انسخ رابط القصة</button>' : ''}
      <button class="btn ghost" type="button" data-act="save-series"${on.length ? '' : ' disabled'}>احفظها بالصور</button>
      <button class="btn ghost" type="button" data-act="add-series"${on.length ? '' : ' disabled'}>أضفها لمجموعتي</button>
    </div>`);
  thumbs(seriesSpecs(true), 'sf', S.fmt);
}
const seriesSpecs = all => { const S = series, list = all ? S.frames : S.frames.filter((_, i) => !S.off.has(i)); return list.map((f, i) => ({ ...f, ser: [i + 1, list.length] })); };

function add(spec) {
  if (spec.id && st.coll.some(s => s.id === spec.id)) return false;
  if (st.coll.length >= MAX) { cfg.toast(`المجموعة فيها ${AR(MAX)}، شارك أو شيل منها أول`); return false; }
  const { ser, el, single, ...rest } = spec;
  st.coll.push(rest); save(); ui(); pill();
  const b = $('shPill'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  return true;
}

async function onClick(e) {
  const t = e.target.closest('button'); if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.tab === '0' && cur && cur.el) { const sp = { ...cur, single: false }; close(); CAROUSEL.verse(sp.el, sp); return; }
  if (d.fmt) { st.fmt = d.fmt; save(); if (cur) draw(); else openColl(); return; }
  if (d.sfmt) { series.fmt = d.sfmt; drawSeries(); return; }
  if (d.inc !== undefined) { const i = +d.inc; series.off.has(i) ? series.off.delete(i) : series.off.add(i); drawSeries(); return; }
  if (d.w !== undefined) { const i = +d.w; if (pend === null) { pend = i; cur.part = [i, i]; } else { cur.part = [Math.min(pend, i), Math.max(pend, i)]; pend = null; } draw(); return; }
  if (d.rm !== undefined) { st.coll.splice(+d.rm, 1); save(); pill(); openColl(); return; }
  if (d.mv !== undefined) { const i = +d.mv, j = i + +d.d; if (j < 0 || j >= st.coll.length) return; [st.coll[i], st.coll[j]] = [st.coll[j], st.coll[i]]; save(); openColl(); return; }
  switch (d.act) {
    case 'whole': cur.part = null; pend = null; draw(); break;
    case 'share': deliver([cur], st.fmt, 'share'); break;
    case 'save': deliver([cur], st.fmt, 'save'); break;
    case 'text': { const p = cur.plain; try { if (navigator.share) await navigator.share(p); else { await navigator.clipboard.writeText(p.text + (p.url ? '\n' + p.url : '')); cfg.toast('نسخناه، الصقه وين ما تبي'); } } catch (err) {} break; }
    case 'add': if (add({ ...cur, id: cur.id || 'c' + Date.now() })) { cfg.toast('انضافت لمجموعتك. كمّل وجمّع غيرها'); close(); } break;
    case 'share-all': deliver(st.coll.map((s, i) => ({ ...s, ser: st.coll.length > 1 ? [i + 1, st.coll.length] : null })), st.fmt, 'share'); break;
    case 'save-all': deliver(st.coll, st.fmt, 'save'); break;
    case 'clear': if (t.dataset.sure) { st.coll = []; save(); pill(); openColl(); } else { t.dataset.sure = '1'; t.textContent = 'متأكد؟ اضغط مرة ثانية'; } break;
    case 'share-series': deliver(seriesSpecs(), series.fmt, 'share'); break;
    case 'save-series': deliver(seriesSpecs(), series.fmt, 'save'); break;
    case 'add-series': { let n = 0; for (const f of seriesSpecs()) if (add(f)) n++; cfg.toast(n ? `انضافت ${AR(n)} بطاقات لمجموعتك` : 'موجودة في مجموعتك'); break; }
    // the pictures carry no address, so the story's link goes with them: this one copies it, ready to paste under the pictures
    case 'link': { const p = series.plain; try { await navigator.clipboard.writeText(p.url); cfg.toast('انتسخ الرابط'); if (cfg.onLink) cfg.onLink(); } catch (err) { cfg.toast(p.url); } break; }
  }
}

// ---------- pick any text ----------
// Selecting words anywhere in the app shows «اعملها بطاقة» (not while editing: there selecting adds a note).
// Inside a verse, the card prints the mushaf text.
let selT = 0;
function onSel() {
  clearTimeout(selT);
  selT = setTimeout(() => {
    ui();
    const b = $('shSel'), sel = getSelection();
    const txt = sel && !sel.isCollapsed ? sel.toString().replace(/\s+/g, ' ').trim() : '';
    const node = sel && sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (txt.length < 6 || txt.length > 700 || !node || document.documentElement.classList.contains('editing') || node.closest('input,textarea,[contenteditable],.sh-sheet,.ed-sheet') || !$('shSheet').hidden) { b.hidden = true; return; }
    const r = sel.getRangeAt(0).getBoundingClientRect();
    b.hidden = false;
    const top = r.bottom + 12 + 44 > innerHeight ? r.top - 56 : r.bottom + 12;
    b.style.top = Math.max(8, top) + 'px';
    b.style.left = Math.min(innerWidth - b.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - b.offsetWidth / 2)) + 'px';
    b._spec = () => fromSelection(sel, txt, node);
  }, 220);
}
function fromSelection(sel, txt, node) {
  const v = node.closest('.v[data-a]');
  const ctx = cfg.context ? cfg.context(node) : {};
  if (v) {
    const all = v.textContent.split(/\s+/).filter(Boolean), pick = txt.split(/\s+/).filter(Boolean);
    const key = w => w.replace(/[^ء-ي]/g, '');
    let at = all.findIndex((w, i) => pick.every((p, k) => all[i + k] && key(all[i + k]) === key(p)));
    if (at < 0) at = all.findIndex(w => key(w) === key(pick[0]));
    const part = at >= 0 && pick.length < all.length ? [at, Math.min(all.length - 1, at + pick.length - 1)] : null;
    return { k: 'verse', a: v.dataset.a, part, label: 'آية', num: ctx.num, link: ctx.link, id: 'v' + v.dataset.a + (part ? '-' + part : '') };
  }
  return { k: 'quote', label: ctx.label || 'من التطبيق', text: txt.length > 420 ? txt.slice(0, 420).replace(/\s\S*$/, '') + '…' : txt, src: ctx.src || '', num: ctx.num, link: ctx.link || location.hash.slice(1) };
}
document.addEventListener('selectionchange', onSel);
document.addEventListener('click', e => {
  const b = e.target.closest('#shSel');
  if (b && b._spec) { const s = b._spec(); getSelection().removeAllRanges(); b.hidden = true; open(s); return; }
  const k = e.target.closest('[data-card]');
  if (k && k._card) { e.preventDefault(); e.stopPropagation(); open(k._card()); }
}, true);

// A small «بطاقة» button that opens a card (used under verses, on pictures, in sections).
function button(make, cls = '', what = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sh-mk ' + cls; b.dataset.card = '1'; b.setAttribute('aria-label', 'اصنع بطاقة للمشاركة');
  // many of these sit on one screen: the words they are for tell them apart for a screen reader
  if (what) b.setAttribute('aria-label', b.getAttribute('aria-label') + ': ' + what);
  b.innerHTML = ICO + '<span>بطاقة</span>'; b._card = make;
  return b;
}

// The first sentences of a long text, cut at a sentence end.
function excerpt(t, n = 300) {
  t = String(t || '').split(/\n+/)[0].trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('؟ '), cut.lastIndexOf('! '));
  return end > n * 0.45 ? cut.slice(0, end + 1) : cut.replace(/\s\S*$/, '') + '…';
}

return {
  excerpt,
  init(o) { Object.assign(cfg, o); ui(); },
  open, openSeries, openColl, button, add, render, prepare, close,
  FMT,
};
})();
