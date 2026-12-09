// «احفظها صور»: any content screen in the app (a surah story, a prophet's story, a kids story, a lataif note, a day
// of tadabbur, an entry in any section) becomes an ordered carousel of ready pictures, with one tap.
// The screen's own content is read in order (title, headings, paragraphs, verses, pictures, lists, sources) and
// flowed onto slides of one size: a cover, then the content slides, then a sources slide. A verse is never cut in
// the middle of a slide break unless it is longer than a whole slide. Verses inside a story are printed from the
// mushaf text (quran/N.json), as on the share cards. No app name, link or QR code is printed on the pictures.
// The pictures are drawn as soon as the sheet opens, so «save» shares or downloads them at once (phones: the
// share sheet, where «save images» puts them all in the photos; computers: one zip file).
const CAROUSEL = (() => {
'use strict';
const T = {
  btn: 'احفظها صور',
  btnSub: 'كاروسيل جاهز للنشر',
  head: 'صور جاهزة للنشر',
  sub: n => `${AR(n)} ${n > 10 || n < 3 ? 'صورة' : 'صور'} بالترتيب، فيها المحتوى كامل. اسحب وشوفها قبل ما تحفظها.`,
  fmt: 'المقاس',
  fmts: { po: ['كاروسيل', 'انستغرام · لينكدإن · إكس'], st: ['ستوري', 'سناب · تيك توك · واتساب'], sq: ['مربع', 'أي مكان'] },
  part: 'الجزء',
  partHelp: 'انستغرام يقبل ٢٠ صورة بالمنشور، فقسمناها أجزاء.',
  save: n => `احفظها كلها (${AR(n)})`,
  share: 'شاركها',
  zip: 'نزّلها ملف مضغوط',
  making: (i, n) => `نجهز الصور… ${AR(i)} من ${AR(n)}`,
  ready: 'جاهزة',
  saved: 'نزلت عندك',
  failed: 'ما قدرنا نجهز الصور. جرّب مرة ثانية.',
  shareFail: 'ما انفتحت المشاركة، نزلناها لك ملف مضغوط.',
  swipe: 'اسحب',
  sources: 'المصادر',
  link: 'شارك الرابط',
  copied: 'انتسخ الرابط، أرسله لمن تحب.',
  verseSrc: 'نص الآيات من المصحف.',
  of: (i, n) => `${AR(i)} / ${AR(n)}`,
  partOf: (i, n) => `الجزء ${AR(i)} من ${AR(n)}`,
  note: 'نص الآيات من المصحف كما هو. تقدر تحط شعارك وألوانك من «هويتي».',
  close: 'سكّر',
};
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const RTL = document.documentElement.dir !== 'ltr';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const isAr = t => { const s = String(t || ''); return (s.match(/[؀-ۿ]/g) || []).length > (s.match(/[A-Za-z]/g) || []).length; };
const FONT = 'Vazirmatn, system-ui, sans-serif';
const FMT = { po: { w: 1080, h: 1350 }, st: { w: 1080, h: 1920 }, sq: { w: 1080, h: 1080 } };
const PART = 20; // Instagram takes up to 20 pictures in one post
const KEY = 'qisas-carousel';
let fmt = 'po';
try { fmt = JSON.parse(localStorage.getItem(KEY) || '{}').fmt || fmt; } catch (e) {}
if (!FMT[fmt]) fmt = 'po';

// ---------- reading a screen ----------
// Story reader: its own parts. Everything else: the visible view, around its <h1>.
const PROFILES = [{
  when: () => !!$('read') && !$('read').hidden && !!$('rBody') && $('rBody').children.length > 0 && !$('rBody').classList.contains('loading'),
  get: () => ({ root: $('rBody'), title: $('rTitle'), sub: $('rSub'), kicker: $('rKicker'), src: $('rSources'), art: $('coverArt'), slot: $('rChips') }),
}];
const SKIP = 'button,nav,script,style,svg,textarea,input,select,label,audio,video,canvas,dialog,[hidden],.round,.sh-mk,.sh-pill,.cr-btn,.toast-inline,'
  + '.x-top,.lt-top,.td-daytop,.x-after,.x-pager,.x-next,.td-acts,.td-finish,.td-pn,.td-saved,.td-full,.x-kind,.lt-kind,.finish,.next-card,.pgbar,.pg-hint,.recap,.dock,.topbar,.ed-note-tools,.gl-sw';
const BLOCKY = /^(P|DIV|SECTION|ARTICLE|ASIDE|HEADER|FOOTER|MAIN|FIGURE|UL|OL|LI|H[1-6]|BLOCKQUOTE|DETAILS|TABLE|TBODY|THEAD|TR|NAV|FORM|DL|DT|DD|HR|IMG|PICTURE)$/;
const tidy = s => String(s || '').replace(/\s+/g, ' ').trim();
// The words of an element as the reader sees them: hidden parts left out, a space between pieces laid out as
// blocks (a number badge before a line, a label above a word), none inside running text.
function textOf(el) {
  let out = '';
  const go = n => {
    for (const k of n.childNodes) {
      if (k.nodeType === 3) { out += k.textContent; continue; }
      if (k.nodeType !== 1 || k.matches(SKIP)) continue;
      const d = getComputedStyle(k).display;
      if (d === 'none') continue;
      const gap = d !== 'inline' && d !== 'contents';
      if (gap) out += ' ';
      if (k.tagName === 'BR') out += ' ';
      go(k);
      if (gap) out += ' ';
    }
  };
  go(el);
  return tidy(out);
}
// A source line: «book: quote» (the book's name is the line's bold part).
function srcText(p) {
  const b = p.querySelector(':scope > b, :scope > strong');
  if (!b) return textOf(p);
  const c = p.cloneNode(true); c.querySelector(':scope > b, :scope > strong').remove();
  const rest = tidy(c.textContent);
  return tidy(b.textContent).replace(/[،,:]\s*$/, '') + (rest ? ': ' + rest : '');
}
// A box of short pieces side by side (a word card: label, word, meaning): its pieces joined with « · ».
function piecesText(el) {
  const kids = [...el.children].filter(k => !hiddenEl(k));
  const loose = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  if (kids.length < 2 || loose) return textOf(el);
  return kids.map(textOf).filter(Boolean).join(' · ');
}
const hiddenEl = el => { if (el.matches(SKIP)) return true; const cs = getComputedStyle(el); return cs.display === 'none' || cs.visibility === 'hidden'; };
const isSrcDetails = el => el.tagName === 'DETAILS' && (/src|source/i.test(el.className) || /مصدر|مصادر|من وين|source/i.test(el.querySelector('summary') ? el.querySelector('summary').textContent : ''));
const VERSE_REF = /سورة|الآية|الآيتان|الآيات|Surah|\d+:\d+/;

// Mushaf text for a story verse (data-a "S:A:i:A2:j" codes), through the share cards' own reader.
// The English edition marks a verse with data-r ("93:3", "2:1-2") instead: there the card also gets its meaning.
async function mushaf(vs) {
  if (typeof SHARE === 'undefined' || !vs.length) return null;
  let spec;
  if (vs[0].dataset.a) {
    const f = vs[0].dataset.a.split(':'), l = vs[vs.length - 1].dataset.a.split(':');
    spec = { a: f[0] === l[0] && +l[1] >= +f[1] ? [f[0], f[1], f[2], l[3], l[4]].join(':') : vs[0].dataset.a };
  } else {
    const f = vs[0].dataset.r.split(',')[0].split(':'), l = vs[vs.length - 1].dataset.r.split(',').pop().split(':');
    const a1 = f[1].split('-')[0], a2 = l[1].split('-').pop();
    spec = { at: { s: +f[0], a: f[0] === l[0] && +a2 > +a1 ? a1 + '-' + a2 : f[1], q: '' } };
  }
  try { const p = await SHARE.prepare(spec); return p.verseLines ? { lines: p.verseLines, ref: p.ref, mean: p.mean || '' } : null; } catch (e) { return null; }
}

// The blocks of a screen, in reading order.
async function collect(P) {
  const out = [], src = [];
  const push = b => { if (b.text && !/[\p{L}\p{N}].*[\p{L}\p{N}]/u.test(b.text)) return; if (b.text || b.img || b.lines) out.push(b); };
  async function walk(el, inText) {
    for (const c of el.children) {
      if (hiddenEl(c)) continue;
      const tag = c.tagName;
      if (P.title && c === P.title) continue;
      if (tag === 'A' && !inText) continue; // links between screens
      if (isSrcDetails(c)) { c.querySelectorAll('p, li').forEach(p => { const t = srcText(p); if (t) src.push(t); }); continue; }
      if (tag === 'DETAILS') { const s = c.querySelector(':scope > summary'); if (s && textOf(s)) push({ t: 'h', text: textOf(s) }); for (const k of c.children) if (k.tagName !== 'SUMMARY' && !hiddenEl(k)) { if (BLOCKY.test(k.tagName) && k.children.length && [...k.children].some(z => BLOCKY.test(z.tagName))) await walk(k); else await one(k); } continue; }
      await one(c);
    }
  }
  async function one(c) {
    const tag = c.tagName;
    if (hiddenEl(c)) return;
    if (tag === 'A') return;
    if (/^H[1-6]$/.test(tag)) { const t = textOf(c); if (t) push({ t: tag === 'H1' ? 'h1' : 'h', text: t }); return; }
    const vs = [...c.querySelectorAll('.v[data-a], .v[data-r]')];
    if (tag === 'P' && (c.classList.contains('ayah') || (vs.length && tidy(vs.map(v => v.textContent).join(' ')).length > textOf(c).length * 0.7))) {
      const m = await mushaf(vs);
      push(m ? { t: 'verse', lines: m.lines, ref: m.ref, mean: m.mean } : { t: 'verse', lines: [textOf(c)], ref: '' });
      return;
    }
    if (tag === 'P' || tag === 'DD' || tag === 'DT') { const t = textOf(c); if (t) push({ t: c.classList.contains('end') ? 'end' : 'p', text: t }); return; }
    if (tag === 'LI') { const t = textOf(c); if (t) push({ t: 'li', text: t }); return; }
    if (tag === 'UL' || tag === 'OL' || tag === 'DL') { for (const k of c.children) await one(k); return; }
    if (tag === 'HR') return;
    if (tag === 'IMG' || tag === 'PICTURE') { const im = tag === 'IMG' ? c : c.querySelector('img'); if (im && (im.currentSrc || im.src)) push({ t: 'img', img: im.currentSrc || im.src }); return; }
    if (tag === 'BLOCKQUOTE') { const t = textOf(c); if (t) push({ t: 'quote', text: t }); return; }
    if (tag === 'FIGURE') {
      const q = c.querySelector('blockquote'), cap = c.querySelector('figcaption'), im = c.querySelector('img');
      let capT = '';
      if (cap) { const cc = cap.cloneNode(true); cc.querySelectorAll('blockquote, ' + SKIP).forEach(n => n.remove()); capT = tidy(cc.textContent); }
      if (q) {
        const qt = textOf(q);
        const verse = VERSE_REF.test(capT) && isAr(qt) || /verse|ayah|aya/.test(c.className);
        if (verse) push({ t: 'verse', lines: [qt], ref: capT.replace(/^[·\s]+|[·\s]+$/g, ''), mean: '' });
        else push({ t: 'quote', text: qt, ref: [...c.children].filter(k => k !== q && k.tagName !== 'FIGCAPTION').map(textOf).filter(Boolean).join(' · ') || capT });
        return;
      }
      if (im && (im.currentSrc || im.src)) { push({ t: 'img', img: im.currentSrc || im.src, cap: capT }); return; }
      await walk(c); return;
    }
    if (tag === 'TABLE' || tag === 'TBODY' || tag === 'THEAD') { c.querySelectorAll('tr').forEach(r => { const t = [...r.children].map(textOf).filter(Boolean).join(' · '); if (t) push({ t: 'li', text: t }); }); return; }
    // a container: walk it if it holds blocks, else it is one paragraph
    if ([...c.children].some(k => BLOCKY.test(k.tagName))) { await walk(c); return; }
    const t = piecesText(c);
    if (t) push({ t: 'p', text: t });
  }
  await walk(P.root);
  // a lone verse right before a paragraph that quotes the same text twice is fine; drop exact repeats in a row
  const clean = out.filter((b, i) => !(i && b.text && out[i - 1].text === b.text));
  return { blocks: clean, src: [...new Set(src)] };
}

// The screen now on show, if it holds readable content.
function current() {
  for (const p of PROFILES) if (p.when()) { const g = p.get(); return g.root ? { ...g, view: $('read') } : null; }
  const view = [...document.querySelectorAll('.view')].find(v => !v.hidden && v.offsetParent !== null);
  // The four tab screens are lists, not content: they never get the button.
  if (!view || /^(home|library|journey|sections|start|site|nujoom)$/.test(view.id)) return null;
  // A story still loading is not a content screen yet: a row put on its cover then taken away made the page jump (CLS ~0.4).
  if (view.id === 'read') return null;
  // ركن الصغار's own home is a list of tales for children (7-9), with its own draft note: no «كاروسيل جاهز للنشر» card on top.
  if (view.id === 'kids' && /^#kids\/?$/.test(location.hash)) return null;
  const h1 = [...view.querySelectorAll('h1')].find(h => !hiddenEl(h) && !h.closest('a'));
  if (!h1) return null;
  const textLen = el => [...el.querySelectorAll('p, li, blockquote')].filter(p => !p.closest('a, button, .x-src, details, nav')).reduce((n, p) => n + p.textContent.trim().length, 0);
  const all = textLen(view);
  if (all < 280) return null;
  let root = h1.parentElement;
  while (root !== view && textLen(root) < all * 0.8) root = root.parentElement;
  const kicker = root.querySelector('.x-kind, .lt-kind, [class*="kicker"], .td-daytop-t');
  const lead = h1.nextElementSibling && h1.nextElementSibling.tagName === 'P' && h1.nextElementSibling.textContent.trim().length < 260 ? h1.nextElementSibling : null;
  return { root, title: h1, sub: lead, kicker, view, slot: null };
}

// ---------- look ----------
const PAPER = '#FBF8F3', INK = '#1B1A1F', SOFT = '#6B6772';
function accentOf(P) {
  const num = P.num;
  if (num && typeof ART !== 'undefined' && ART[num]) return ART[num].p;
  const h = parseFloat(getComputedStyle(P.styleEl || P.root).getPropertyValue('--h'));
  if (!isNaN(h)) return [`hsl(${h} 45% 16%)`, `hsl(${h} 62% 40%)`, `hsl(${h} 80% 72%)`];
  return ['#1C2541', '#C2441F', '#F6C177'];
}
const imgs = {};
const loadImg = src => imgs[src] || (imgs[src] = new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => { delete imgs[src]; rej(new Error('img')); }; im.src = src; }));
async function artOf(P) {
  const el = P.art || P.view;
  if (!el) return null;
  const im = el.querySelector('img');
  if (im && (im.currentSrc || im.src) && (P.art || im.compareDocumentPosition(P.title) & Node.DOCUMENT_POSITION_FOLLOWING || im.closest('figure') && P.root.contains(im))) {
    try { return await loadImg(im.currentSrc || im.src); } catch (e) {}
  }
  const svg = P.art && P.art.querySelector('svg');
  if (svg) {
    const s = svg.outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"');
    try { return await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); } catch (e) {}
  }
  return null;
}

// ---------- layout ----------
function rrect(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function cover(x, im, X, Y, W, H) { const r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r; x.drawImage(im, X + (W - w) / 2, Y + (H - h) / 2, w, h); }
function wrap(x, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let cur = '';
    for (const w of para.split(' ').filter(Boolean)) {
      const t = cur ? cur + ' ' + w : w;
      if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    if (cur) out.push(cur);
  }
  return out;
}
// Sizes on a 1080-wide slide.
const ST = {
  h1: { size: 58, w: 800, lh: 1.4, gap: 26 },
  h: { size: 46, w: 800, lh: 1.45, gap: 18, before: 18 },
  p: { size: 38, w: 400, lh: 1.85, gap: 26 },
  end: { size: 42, w: 700, lh: 1.75, gap: 26 },
  li: { size: 37, w: 400, lh: 1.8, gap: 16, indent: 44 },
  verse: { size: 44, w: 700, lh: 1.9, gap: 28, pad: 38 },
  mean: { size: 32, w: 400, lh: 1.6 },
  quote: { size: 36, w: 500, lh: 1.85, gap: 30, pad: 36 },
  ref: { size: 27, w: 600, lh: 1.5 },
  cap: { size: 28, w: 500, lh: 1.5 },
};
const font = (s, k = 1) => `${s.w} ${Math.round(s.size * k)}px ${FONT}`;

// Turns blocks into slides: each slide is a list of [piece, y]. Pieces: lines of a paragraph, a whole verse card,
// a picture. A paragraph may continue on the next slide; a verse card or picture moves whole.
function paginate(x, blocks, F, box, opt = {}) {
  const inner = box.w;
  const pieces = [];
  for (const b of blocks) {
    if (b.t === 'img') {
      const h = Math.min(560, inner * 0.62);
      pieces.push({ t: 'img', img: b.img, h, cap: b.cap, keep: true, gap: 30 });
      if (b.cap) { x.font = font(ST.cap); const ls = wrap(x, b.cap, inner); pieces[pieces.length - 1].capLines = ls; pieces[pieces.length - 1].h += ls.length * ST.cap.size * ST.cap.lh + 10; }
      continue;
    }
    if (b.t === 'verse' || b.t === 'quote') {
      const S = ST[b.t], k = 1;
      const textW = inner - S.pad * 2;
      const rtl = isAr((b.lines || [b.text]).join(' '));
      x.font = font(S, k);
      const lines = wrap(x, (b.lines || [b.text]).join('\n'), textW);
      let meanLines = [];
      if (b.mean) { x.font = font(ST.mean); meanLines = wrap(x, b.mean, textW); }
      let refLines = [];
      if (b.ref) { x.font = font(ST.ref); refLines = wrap(x, b.ref, textW); }
      const hText = lines.length * S.size * S.lh, hMean = meanLines.length * ST.mean.size * ST.mean.lh, hRef = refLines.length * ST.ref.size * ST.ref.lh;
      const h = S.pad * 2 + hText + (hMean ? hMean + 12 : 0) + (hRef ? hRef + 10 : 0);
      if (h <= box.h) { pieces.push({ t: b.t, lines, meanLines, refLines, rtl, h, keep: true, gap: S.gap }); continue; }
      // longer than a slide: split its lines into cards that each fit
      const per = Math.max(1, Math.floor((box.h - S.pad * 2 - hRef - 10) / (S.size * S.lh)));
      for (let i = 0; i < lines.length; i += per) {
        const part = lines.slice(i, i + per), last = i + per >= lines.length;
        const ml = last ? meanLines : [], rl = last ? refLines : [];
        pieces.push({ t: b.t, lines: part, meanLines: ml, refLines: rl, rtl, h: S.pad * 2 + part.length * S.size * S.lh + (ml.length ? ml.length * ST.mean.size * ST.mean.lh + 12 : 0) + (rl.length ? rl.length * ST.ref.size * ST.ref.lh + 10 : 0), keep: true, gap: S.gap });
      }
      continue;
    }
    const S = ST[b.t === 'h1' ? 'h1' : b.t === 'h' ? 'h' : b.t === 'li' ? 'li' : b.t === 'end' ? 'end' : 'p'];
    x.font = font(S);
    const rtl = isAr(b.text);
    const lines = wrap(x, b.text, inner - (S.indent || 0));
    lines.forEach((l, i) => pieces.push({ t: 'line', kind: b.t, S, text: l, rtl, h: S.size * S.lh, first: i === 0, last: i === lines.length - 1, gap: i === lines.length - 1 ? S.gap : 0, before: i === 0 ? (S.before || 0) : 0, bullet: b.t === 'li' && i === 0 }));
  }
  const slides = [];
  let cur = [], y = 0;
  const flush = () => { if (cur.length) slides.push(cur); cur = []; y = 0; };
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    const before = cur.length ? p.before || 0 : 0;
    // a heading never ends a slide: it moves with the two lines after it
    let need = before + p.h;
    if (p.t === 'line' && (p.kind === 'h' || p.kind === 'h1') && p.last) { const nx = pieces.slice(i + 1, i + 3).reduce((n, q) => n + q.h, 0); need += Math.min(nx, box.h * 0.3); }
    // keep two lines of a paragraph together at the bottom of a slide
    if (p.t === 'line' && p.first && !p.last && pieces[i + 1]) need += pieces[i + 1].h;
    // a verse's explanation: a paragraph (or a heading with the paragraph under it) is never cut between two slides
    // when it fits on one, so each slide ends where a thought ends
    if (opt.whole && p.t === 'line' && p.first) {
      let j = i, h = 0;
      const step = () => { for (; j < pieces.length; j++) { h += pieces[j].h + (pieces[j].last ? pieces[j].gap : 0); if (pieces[j].last) { j++; break; } } };
      step();
      if ((p.kind === 'h' || p.kind === 'h1') && pieces[j] && pieces[j].t === 'line') step();
      if (h <= box.h) need = Math.max(need, h);
    }
    if (y + need > box.h && cur.length) flush();
    cur.push([p, y + (cur.length ? before : 0)]);
    y += (cur.length > 1 ? before : 0) + p.h + p.gap;
  }
  flush();
  return slides;
}

// ---------- drawing ----------
function frame(F) { const c = document.createElement('canvas'); c.width = F.w; c.height = F.h; return c; }
function box(fmtKey) {
  const F = FMT[fmtKey], side = 88;
  const top0 = fmtKey === 'st' ? 250 : 150, bottom0 = fmtKey === 'st' ? 300 : 140;
  let top = top0, bottom = bottom0, mark = null;
  // «هويتي»: the visitor's logo and name get their own band at the top or bottom, so nothing sits under them
  if (typeof HAWIYA !== 'undefined' && HAWIYA.active()) {
    const h = HAWIYA.height(1), up = HAWIYA.pos[0] === 't';
    if (up) { mark = { y: top0 - 100 }; top += h + 24; } else { mark = { y: F.h - bottom0 - h }; bottom += h + 24; }
  }
  return { F, side, top, w: F.w - side * 2, h: F.h - top - bottom, bottom, bottom0, mark };
}
function header(x, B, P, i, n, pal) {
  const { F, side } = B, R = F.w - side;
  const y = B.top - 62;
  x.fillStyle = pal[1]; x.fillRect(0, 0, F.w, 10);
  x.font = `700 28px ${FONT}`; x.fillStyle = SOFT;
  const t0 = P.headText || P.titleText;
  const t = t0.length > 46 ? t0.slice(0, 44).replace(/\s\S*$/, '') + '…' : t0;
  x.direction = RTL ? 'rtl' : 'ltr'; x.textAlign = RTL ? 'right' : 'left';
  x.fillText(t, RTL ? R : side, y);
  x.textAlign = RTL ? 'left' : 'right'; x.fillStyle = pal[1];
  x.fillText(T.of(i, n), RTL ? side : R, y);
  x.fillStyle = 'rgba(27,26,31,.08)'; x.fillRect(side, y + 22, B.w, 2);
}
function footer(x, B, i, n, pal) {
  const { F, side } = B;
  const y = F.h - B.bottom0 + 70;
  // progress: one dot per slide (a bar when there are many)
  if (n <= 24) {
    const r = 6, gap = 10, w = n * (r * 2) + (n - 1) * gap;
    let cx = F.w / 2 + (RTL ? w / 2 - r : -w / 2 + r);
    for (let k = 1; k <= n; k++) { x.beginPath(); x.arc(cx, y, k === i ? r + 2 : r, 0, Math.PI * 2); x.fillStyle = k === i ? pal[1] : 'rgba(27,26,31,.16)'; x.fill(); cx += (RTL ? -1 : 1) * (r * 2 + gap); }
  } else {
    const w = 300; x.fillStyle = 'rgba(27,26,31,.12)'; rrect(x, (F.w - w) / 2, y - 4, w, 8, 4); x.fill();
    x.fillStyle = pal[1]; const f = w * i / n; rrect(x, RTL ? (F.w + w) / 2 - f : (F.w - w) / 2, y - 4, f, 8, 4); x.fill();
  }
  if (i < n) { x.font = `700 26px ${FONT}`; x.fillStyle = SOFT; x.direction = RTL ? 'rtl' : 'ltr'; x.textAlign = RTL ? 'left' : 'right'; x.fillText(T.swipe + ' ←', RTL ? side : F.w - side, y + 9); }
}
function drawPiece(x, B, p, y0, pal) {
  const { side } = B, R = B.F.w - side, Y = B.top + y0;
  if (p.t === 'img') {
    const ih = p.h - (p.capLines ? p.capLines.length * ST.cap.size * ST.cap.lh + 10 : 0);
    x.save(); rrect(x, side, Y, B.w, ih, 28); x.clip();
    if (p.im) cover(x, p.im, side, Y, B.w, ih); else { x.fillStyle = pal[0]; x.fillRect(side, Y, B.w, ih); }
    x.restore();
    if (p.capLines) { x.font = font(ST.cap); x.fillStyle = SOFT; let yy = Y + ih + 10; for (const l of p.capLines) { const rtl = isAr(l); x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; yy += ST.cap.size * ST.cap.lh; x.fillText(l, rtl ? R : side, yy - ST.cap.size * 0.45); } }
    return;
  }
  if (p.t === 'verse' || p.t === 'quote') {
    const S = ST[p.t];
    x.save(); rrect(x, side, Y, B.w, p.h, 30);
    x.fillStyle = p.t === 'verse' ? 'rgba(255,255,255,1)' : 'rgba(27,26,31,.045)'; x.fill();
    if (p.t === 'verse') { x.lineWidth = 3; x.strokeStyle = pal[1]; x.globalAlpha = 0.35; x.stroke(); x.globalAlpha = 1; }
    x.restore();
    if (p.t === 'quote') { x.fillStyle = pal[1]; x.fillRect(RTL ? R - 8 : side, Y + 26, 8, p.h - 52); }
    let yy = Y + S.pad;
    x.font = font(S); x.fillStyle = p.t === 'verse' ? pal[1] : INK;
    x.direction = p.rtl ? 'rtl' : 'ltr';
    x.textAlign = p.t === 'verse' ? 'center' : p.rtl ? 'right' : 'left';
    const X = p.t === 'verse' ? B.F.w / 2 : p.rtl ? R - S.pad : side + S.pad;
    for (const l of p.lines) { yy += S.size * S.lh; x.fillText(l, X, yy - S.size * (S.lh - 1) / 2 - S.size * 0.2); }
    if (p.meanLines.length) { yy += 12; x.font = font(ST.mean); x.fillStyle = INK; x.direction = 'ltr'; x.textAlign = 'center'; for (const l of p.meanLines) { yy += ST.mean.size * ST.mean.lh; x.fillText(l, B.F.w / 2, yy - ST.mean.size * 0.45); } }
    if (p.refLines.length) { yy += 10; x.font = font(ST.ref); x.fillStyle = SOFT; x.textAlign = p.t === 'verse' ? 'center' : RTL ? 'right' : 'left'; for (const l of p.refLines) { const rtl = isAr(l); x.direction = rtl ? 'rtl' : 'ltr'; yy += ST.ref.size * ST.ref.lh; x.fillText(l, p.t === 'verse' ? B.F.w / 2 : RTL ? R - S.pad : side + S.pad, yy - ST.ref.size * 0.45); } }
    return;
  }
  const S = p.S;
  x.font = font(S);
  x.fillStyle = p.kind === 'h' || p.kind === 'h1' ? pal[1] : INK;
  x.direction = p.rtl ? 'rtl' : 'ltr'; x.textAlign = p.rtl ? 'right' : 'left';
  const ind = S.indent || 0;
  const X = p.rtl ? R - ind : side + ind;
  const base = Y + p.h - S.size * (S.lh - 1) / 2 - S.size * 0.2;
  if (p.bullet) { x.beginPath(); x.arc(p.rtl ? R - 12 : side + 12, base - S.size * 0.32, 8, 0, Math.PI * 2); x.fillStyle = pal[1]; x.fill(); x.fillStyle = INK; }
  if (p.kind === 'end') x.fillStyle = pal[1];
  x.fillText(p.text, X, base);
}

async function drawCover(P, B, n, pal, art, partLbl) {
  const { F, side } = B, R = F.w - side;
  const c = frame(F), x = c.getContext('2d');
  x.fillStyle = pal[0]; x.fillRect(0, 0, F.w, F.h);
  if (art) { x.globalAlpha = 0.95; cover(x, art, 0, 0, F.w, F.h); x.globalAlpha = 1; }
  else {
    // no picture: big soft circles in the content's own colours
    const blob = (cx, cy, r, col, a) => { const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = gr; x.fillRect(0, 0, F.w, F.h); x.globalAlpha = 1; };
    blob(F.w * 0.82, F.h * 0.18, F.w * 0.75, pal[1], 0.85);
    blob(F.w * 0.12, F.h * 0.42, F.w * 0.6, pal[2], 0.45);
    x.globalAlpha = 0.16; x.strokeStyle = '#fff'; x.lineWidth = 3;
    for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(F.w * 0.78, F.h * 0.2, 120 + k * 70, 0, Math.PI * 2); x.stroke(); }
    x.globalAlpha = 1;
  }
  const g = x.createLinearGradient(0, 0, 0, F.h);
  g.addColorStop(0, 'rgba(8,8,14,.25)'); g.addColorStop(0.42, 'rgba(8,8,14,.45)'); g.addColorStop(1, 'rgba(8,8,14,.9)');
  x.fillStyle = g; x.fillRect(0, 0, F.w, F.h);
  x.direction = RTL ? 'rtl' : 'ltr';
  // the words sit at the bottom, over the darker part of the picture
  const blocks = [];
  const lbl = [P.kickerText, partLbl].filter(Boolean).join(' · ');
  x.font = `800 ${F.h > 1500 ? 96 : 84}px ${FONT}`;
  const tl = wrap(x, P.titleText, B.w);
  const tsz = tl.length > 3 ? (F.h > 1500 ? 78 : 66) : (F.h > 1500 ? 96 : 84);
  x.font = `800 ${tsz}px ${FONT}`;
  const titleLines = wrap(x, P.titleText, B.w).slice(0, 5);
  x.font = `400 40px ${FONT}`;
  const subLines = P.subText ? wrap(x, P.subText, B.w).slice(0, 4) : [];
  const hTitle = titleLines.length * tsz * 1.3, hSub = subLines.length * 40 * 1.65;
  let y = F.h - B.bottom - 40 - hSub - (hSub ? 26 : 0) - hTitle;
  if (lbl) {
    x.font = `700 32px ${FONT}`;
    const lw = Math.min(B.w, x.measureText(lbl).width + 48), lh = 60;
    y -= lh + 30;
    x.fillStyle = pal[2]; rrect(x, RTL ? R - lw : side, y, lw, lh, lh / 2); x.fill();
    x.fillStyle = '#141414'; x.textAlign = 'center'; x.fillText(lbl, RTL ? R - lw / 2 : side + lw / 2, y + lh / 2 + 11, lw - 30);
    y += lh + 30;
  }
  const titleRtl = isAr(P.titleText);
  x.font = `800 ${tsz}px ${FONT}`; x.fillStyle = '#fff'; x.direction = titleRtl ? 'rtl' : 'ltr'; x.textAlign = titleRtl ? 'right' : 'left';
  for (const l of titleLines) { y += tsz * 1.3; x.fillText(l, titleRtl ? R : side, y - tsz * 0.25); }
  if (subLines.length) {
    y += 26; x.font = `400 40px ${FONT}`; x.fillStyle = 'rgba(255,255,255,.88)';
    const sr = isAr(P.subText); x.direction = sr ? 'rtl' : 'ltr'; x.textAlign = sr ? 'right' : 'left';
    for (const l of subLines) { y += 40 * 1.65; x.fillText(l, sr ? R : side, y - 40 * 0.4); }
  }
  // swipe hint and count at the very bottom
  x.font = `700 30px ${FONT}`; x.fillStyle = 'rgba(255,255,255,.85)';
  x.direction = RTL ? 'rtl' : 'ltr'; x.textAlign = RTL ? 'left' : 'right';
  if (n > 1) x.fillText(T.swipe + ' ←', RTL ? side : R, F.h - B.bottom0 + 70);
  x.textAlign = RTL ? 'right' : 'left'; x.fillStyle = 'rgba(255,255,255,.7)';
  x.fillText(T.of(1, n), RTL ? R : side, F.h - B.bottom0 + 70);
  if (B.mark) HAWIYA.mark(x, { W: F.w, y: B.mark.y, side, ground: 'dark' });
  return c;
}
function drawSlide(P, B, list, i, n, pal) {
  const c = frame(B.F), x = c.getContext('2d');
  x.fillStyle = PAPER; x.fillRect(0, 0, B.F.w, B.F.h);
  header(x, B, P, i, n, pal);
  // a short slide sits a little lower, not glued to the header
  for (const [p, y] of list) drawPiece(x, B, p, y, pal);
  footer(x, B, i, n, pal);
  if (B.mark) HAWIYA.mark(x, { W: B.F.w, y: B.mark.y, side: B.side, ground: 'paper', colour: pal[1] });
  return c;
}
// the short version names the books only, without the quoted words
const srcList = P => P.short ? [...new Set(P.src.map(x => x.split(/[:«]/)[0].trim()).filter(Boolean))] : P.src;
function sourcesPieces(x, B, P) {
  const blocks = [{ t: 'h', text: T.sources }];
  srcList(P).forEach(s => blocks.push({ t: 'li', text: s.length > 260 ? s.slice(0, 258).replace(/\s\S*$/, '') + '…' : s }));
  if (P.hasVerse) blocks.push({ t: 'li', text: T.verseSrc });
  // doubts, rulings and the Names of Allah: the pictures carry the review status too, since they travel without the app
  if (SENSITIVE.test(location.hash)) blocks.push({ t: 'li', text: STATUS.pic });
  return blocks;
}

function shortBlocks(bs) {
  const keep = new Set();
  const v = bs.findIndex(b => b.t === 'verse');
  if (v >= 0) keep.add(v);
  let words = 0;
  // a thought is a real paragraph: not the draft note, not a one-line label or a verse reference
  for (let i = 0; i < bs.length && words < 60; i++) {
    const b = bs[i], n = b.t === 'p' ? String(b.text).split(/\s+/).length : 0;
    if (n >= 10 && !String(b.text).startsWith(STATUS.t.slice(0, 12))) { keep.add(i); words += n; }
  }
  return bs.filter((_, i) => keep.has(i));
}

// Builds every slide of the screen, part by part. Returns { parts: [[canvas...]...], total }.
async function build(P, fmtKey, onEach) {
  const B = box(fmtKey);
  const HW = typeof HAWIYA !== 'undefined';
  const pal = HW ? HAWIYA.pal(accentOf(P)) : accentOf(P);
  if (HW) await HAWIYA.ready();
  const meas = frame({ w: 10, h: 10 }).getContext('2d');
  try { await Promise.all(['400', '500', '600', '700', '800'].map(w => document.fonts.load(`${w} 40px Vazirmatn`, 'آب'))); } catch (e) {}
  let body = P.blocks.filter(b => b.t !== 'h1' || b.text !== P.titleText);
  // «مختصر»: the cover (title and its opening line), the first verse, and the first thought (whole paragraphs, about
  // sixty words), then an end slide that says the rest is behind the link, with the sources. Four pictures at most,
  // which is what X takes. Nothing is reworded: every line is the text as written and reviewed.
  if (P.short) body = shortBlocks(body);
  let slides = paginate(meas, body, B.F, B, { whole: !!(P.verseMode || P.short) });
  const short = !!P.short;
  if (short) slides = slides.slice(0, 2);
  const tail = paginate(meas, [...(short ? [{ t: 'end', text: TV.more }] : []), ...sourcesPieces(meas, B, P)], B.F, B);
  // the sources go on the last slide if they fit, else on their own
  // (X: one end slide only, so a long list of the page's sources is cut where the slide ends)
  if (short) tail.length = 1;
  const last = short ? null : slides[slides.length - 1];
  if (last) {
    const used = last.reduce((m, [p, y]) => Math.max(m, y + p.h + p.gap), 0);
    const need = tail.length === 1 ? tail[0].reduce((m, [p, y]) => Math.max(m, y + p.h + p.gap), 0) : Infinity;
    if (used + 40 + need <= B.h) { tail[0].forEach(([p, y]) => last.push([p, used + 40 + y])); }
    else slides.push(...tail);
  } else slides.push(...tail);
  // load the pictures inside the content
  for (const s of slides) for (const [p] of s) if (p.t === 'img' && !p.im) { try { p.im = await loadImg(p.img); } catch (e) {} }
  const art = await artOf(P);
  // parts of up to 20 pictures: a cover + up to 19 slides each
  const per = PART - 1, nParts = Math.max(1, Math.ceil(slides.length / per));
  const parts = [];
  let done = 0;
  const total = slides.length + nParts;
  for (let k = 0; k < nParts; k++) {
    const chunk = slides.slice(k * per, (k + 1) * per), n = chunk.length + 1;
    const out = [await drawCover(P, B, n, pal, art, nParts > 1 ? T.partOf(k + 1, nParts) : '')];
    onEach && onEach(++done, total, out[0], k, 0);
    for (let i = 0; i < chunk.length; i++) {
      const c = drawSlide(P, B, chunk[i], i + 2, n, pal);
      out.push(c);
      onEach && onEach(++done, total, c, k, i + 1);
      await new Promise(r => setTimeout(r, 0));
    }
    parts.push(out);
  }
  return { parts, total };
}

// ---------- files ----------
const toBlob = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
// A plain zip (stored, no compression: the pictures are compressed already).
async function zip(files) {
  const enc = new TextEncoder(), chunks = [], central = [];
  let off = 0;
  for (const f of files) {
    const data = new Uint8Array(await f.arrayBuffer()), name = enc.encode(f.name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    chunks.push(h, name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(c, name);
    off += 30 + name.length + data.length;
  }
  const size = central.reduce((n, p) => n + (p.byteLength || p.length), 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...chunks, ...central, e], { type: 'application/zip' });
}
const slug = t => (String(t || 'slides').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 48) || 'slides');
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

// ---------- sheet ----------
let host = null, S = null, tok = 0, toast = m => {};
function ui() {
  if (host) return;
  host = document.createElement('div');
  host.innerHTML = `<div class="sh-scrim cr-scrim" id="crScrim" hidden></div>
  <div class="sh-sheet cr-sheet" id="crSheet" role="dialog" aria-modal="true" aria-labelledby="crH" hidden><div class="sh-grab"></div><div id="crBody"></div></div>`;
  document.body.appendChild(host);
  $('crScrim').onclick = close;
  $('crBody').addEventListener('click', onClick);
  if (typeof HAWIYA !== 'undefined') HAWIYA.bind($('crBody'), () => { if (S) { S.urls.forEach(l => (l || []).forEach(u => URL.revokeObjectURL(u))); run(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && host && !$('crSheet').hidden) close(); });
}
function close() {
  if (!host) return; tok++;
  $('crSheet').classList.remove('on'); $('crScrim').hidden = true;
  setTimeout(() => { $('crSheet').hidden = true; }, 250);
  if (S) S.urls.forEach(u => URL.revokeObjectURL(u));
  S = null;
}
const chips = () => Object.entries(T.fmts).map(([k, [n, s]]) => `<button class="sh-chip" type="button" data-cf="${k}" aria-pressed="${fmt === k}">${n}<small>${s}</small></button>`).join('');
function sheet() {
  const n = S.parts.length ? S.parts[S.part].length : 0, ready = S.ready;
  const V = S.P.verseMode;
  $('crBody').innerHTML = `${V ? `<div class="sh-tabs" role="tablist">${TV.tabs.map((t, i) => `<button type="button" role="tab" data-ct="${i}" aria-selected="${i === 0}">${t}</button>`).join('')}</div>` : ''}<p class="sh-k">${esc(S.P.kickerText || '')}</p><h2 class="sh-h" id="crH">${esc(S.P.titleText)}</h2>
    <p class="sh-sub" id="crSub">${ready ? T.sub(S.count) : T.making(S.done, S.total || 1)}</p>
    ${S.nParts > 1 ? `<div class="sh-lbl"><span>${T.part}</span><small>${T.partHelp}</small></div><div class="sh-chips">${Array.from({ length: S.nParts }, (_, k) => `<button class="sh-chip" type="button" data-cp="${k}" aria-pressed="${S.part === k}">${T.partOf(k + 1, S.nParts)}<small>${AR(S.parts[k] ? S.parts[k].length : 0)}</small></button>`).join('')}</div>` : ''}
    <div class="sh-chips cr-mode">${TV.modes.map(([m, t]) => `<button class="sh-chip" type="button" data-cm="${m}" aria-pressed="${S.mode === m}">${t}<small>${TV.modeSub[m](n)}</small></button>`).join('')}</div>
    <div class="cr-strip${S.mode === 'pick' && ready ? ' picking' : ''}" id="crStrip">${(S.parts[S.part] || []).map((c, i) => `<figure class="cr-fr${S.off.has(S.part + ':' + i) ? ' off' : ''}" style="aspect-ratio:${FMT[fmt].w}/${FMT[fmt].h}"><span class="sh-ord">${AR(i + 1)}</span>${S.urls[S.part] && S.urls[S.part][i] ? `<img src="${S.urls[S.part][i]}" alt="">` : ''}${S.mode === 'pick' && ready && i ? `<button type="button" class="cr-pick" data-ci="${i}" aria-pressed="${!S.off.has(S.part + ':' + i)}" aria-label="${TV.pickLbl(i + 1)}"></button>` : ''}</figure>`).join('')}${ready ? '' : '<figure class="cr-fr cr-wait" style="aspect-ratio:' + FMT[fmt].w + '/' + FMT[fmt].h + '"></figure>'}</div>
    <div class="sh-lbl"><span>${T.fmt}</span></div>
    <div class="sh-chips cr-fmt">${chips()}</div>
    ${typeof HAWIYA !== 'undefined' ? HAWIYA.html() : ''}
    <div class="sh-acts">
      <button class="btn primary" type="button" data-ca="save"${ready ? '' : ' disabled'}>${ICO}${ready ? T.save(picked(n)) : T.making(S.done, S.total || 1)}</button>
      <button class="btn ghost" type="button" data-ca="text">${TV.text}</button>
      <button class="btn ghost" type="button" data-ca="zip"${ready ? '' : ' disabled'}>${T.zip}</button>
      <button class="btn ghost" type="button" data-ca="link">${TV.link}</button>
      <button class="btn ghost" type="button" data-ca="close">${T.close}</button>
    </div>
    <p class="sh-note">${T.note}</p>`;
}
const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>';
function progress() {
  if (!S) return;
  const sub = $('crSub'); if (sub && !S.ready) sub.textContent = T.making(S.done, S.total || 1);
  const b = host.querySelector('[data-ca="save"]'); if (b && !S.ready) b.lastChild.textContent = T.making(S.done, S.total || 1);
}
async function run() {
  const my = ++tok;
  S.parts = []; S.blobs = []; S.urls = []; S.done = 0; S.total = 0; S.ready = false; S.part = 0;
  sheet();
  try {
    const res = await build(S.P, fmt, (done, total, c, k, i) => {
      if (my !== tok) return;
      S.done = done; S.total = total;
      (S.parts[k] ||= [])[i] = c;
      toBlob(c).then(b => {
        if (my !== tok) return;
        (S.blobs[k] ||= [])[i] = b; (S.urls[k] ||= [])[i] = URL.createObjectURL(b);
        if (k === S.part) { const st = $('crStrip'); const fr = st && st.children[i]; if (fr && !fr.querySelector('img') && !fr.classList.contains('cr-wait')) { const im = new Image(); im.src = S.urls[k][i]; im.alt = ''; fr.appendChild(im); } }
      });
      if (i === 0 || k === S.part) { if (!S.drawn || S.drawn < done) { S.drawn = done; if (k === S.part && i === 0) sheet(); else addFrame(k, i); } }
      progress();
    });
    if (my !== tok) return;
    S.nParts = res.parts.length; S.parts = res.parts; S.count = res.total;
    // wait for every picture file
    await new Promise(r => { const t = setInterval(() => { if (my !== tok) { clearInterval(t); return r(); } if (S.parts.every((p, k) => S.blobs[k] && p.every((_, i) => S.blobs[k][i]))) { clearInterval(t); r(); } }, 60); });
    if (my !== tok) return;
    S.ready = true; sheet();
  } catch (e) { if (my === tok) { toast(T.failed); close(); } }
}
function addFrame(k, i) {
  const st = $('crStrip'); if (!st) return;
  const w = st.querySelector('.cr-wait');
  const fr = document.createElement('figure'); fr.className = 'cr-fr'; fr.style.aspectRatio = `${FMT[fmt].w}/${FMT[fmt].h}`;
  fr.innerHTML = `<span class="sh-ord">${AR(i + 1)}</span>`;
  if (S.urls[k] && S.urls[k][i]) { const im = new Image(); im.src = S.urls[k][i]; im.alt = ''; fr.appendChild(im); }
  st.insertBefore(fr, w);
}
// «أختار بنفسي»: the pictures the reader took off stay out of what is saved or shared (the cover always stays)
const picked = n => S.mode === 'pick' ? n - [...S.off].filter(x => x.startsWith(S.part + ':')).length : n;
function filesOf(k) {
  const base = slug(S.P.titleText), pre = S.nParts > 1 ? `-${k + 1}` : '';
  const keep = S.blobs[k].map((b, i) => [b, i]).filter(([, i]) => S.mode !== 'pick' || !S.off.has(k + ':' + i));
  return keep.map(([b], j) => new File([b], `${base}${pre}-${String(j + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }));
}
// The same content as a text message (WhatsApp and the like): full or short, verses with their reference, the
// sources, and the page's link at the end.
function asText() {
  const P = S.P, out = [P.titleText];
  if (P.subText) out.push(P.subText);
  const bs = S.mode === 'short' ? shortBlocks(P.blocks) : P.blocks;
  for (const b of bs) {
    if (b.t === 'verse') out.push(`\uFD3F${(b.lines || []).join(' ')}\uFD3E${b.ref ? ' [' + b.ref + ']' : ''}${b.mean ? '\n' + b.mean : ''}`);
    else if (b.t === 'h' || b.t === 'h1') out.push('*' + b.text + '*');
    else if (b.t === 'li') out.push('• ' + b.text);
    else if (b.text) out.push(b.text);
  }
  if (S.mode === 'short') out.push(TV.more);
  if (P.src && P.src.length) out.push(T.sources + ': ' + srcList({ ...P, short: true }).join(RTL ? '\u061B ' : '; '));
  out.push(location.href);
  return out.join('\n\n');
}
async function saveZip() {
  const all = S.nParts > 1 ? S.blobs.flatMap((_, k) => filesOf(k).map(f => new File([f], `${T.part}-${k + 1}/${f.name}`.replace(/^[^/]*\//, `part-${k + 1}/`), { type: f.type }))) : filesOf(0);
  download(await zip(all), slug(S.P.titleText) + '.zip');
  toast(T.saved);
  if (cfg.onSave) cfg.onSave();
}
async function onClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.cf) { if (d.cf === fmt) return; fmt = d.cf; try { localStorage.setItem(KEY, JSON.stringify({ fmt })); } catch (er) {} S.urls.forEach(l => (l || []).forEach(u => URL.revokeObjectURL(u))); run(); return; }
  if (d.cp !== undefined) { S.part = +d.cp; sheet(); return; }
  if (d.ca === 'close') return close();
  if (d.ct === '1') { const sp = S.P.spec; close(); if (sp) SHARE.open({ ...sp, single: true }); return; }
  if (d.cm) {
    if (d.cm === S.mode) return;
    const was = S.mode; S.mode = d.cm;
    // «كامل» and «أختار بنفسي» share the same pictures; «مختصر» draws its own
    if ((was === 'short') !== (d.cm === 'short')) { S.P.short = d.cm === 'short'; S.off.clear(); S.urls.forEach(l => (l || []).forEach(u => URL.revokeObjectURL(u))); run(); }
    else sheet();
    return;
  }
  if (d.ci !== undefined) { const k = S.part + ':' + d.ci; S.off.has(k) ? S.off.delete(k) : S.off.add(k); sheet(); return; }
  if (d.ca === 'text') {
    const text = asText();
    if (navigator.share) { try { await navigator.share({ text }); if (cfg.onSave) cfg.onSave(); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast(TV.textDone); } catch (er) { toast(T.failed); }
    return;
  }
  if (d.ca === 'link') { try { await navigator.clipboard.writeText(location.href); toast(T.copied); } catch (er) { toast(location.href); } return; }
  if (d.ca === 'zip') return saveZip();
  if (d.ca === 'save') {
    const fs = filesOf(S.part);
    if (navigator.canShare && navigator.canShare({ files: fs })) {
      try { await navigator.share({ files: fs }); if (cfg.onSave) cfg.onSave(); return; }
      catch (er) { if (er && er.name === 'AbortError') return; toast(T.shareFail); }
    }
    return saveZip();
  }
}

// Opens the sheet for the screen on show (or a given profile).
async function open(given) {
  const P0 = given || current();
  if (!P0) return;
  ui();
  const P = { ...P0 };
  if (P.pre) return start1(P);
  P.titleText = textOf(P.title) || document.title;
  P.subText = P.sub ? textOf(P.sub) : '';
  P.kickerText = P.kicker ? textOf(P.kicker) : (P.label || '');
  P.num = P.num || (cfg.num ? cfg.num() : null);
  const got = await collect(P);
  P.blocks = got.blocks;
  if (P.sub && P.blocks[0] && P.blocks[0].text === P.subText) P.blocks.shift();
  P.src = [...got.src, ...(P.src && P.src !== P.root ? [...P.src.querySelectorAll('p, li')].map(srcText).filter(Boolean) : [])];
  P.src = [...new Set(P.src)];
  P.hasVerse = P.blocks.some(b => b.t === 'verse');
  start1(P);
}
function start1(P) {
  S = { mode: P.short ? 'short' : 'full', off: new Set(), P, parts: [], blobs: [], urls: [], part: 0, nParts: 1, done: 0, total: 0, ready: false };
  $('crSheet').hidden = false; $('crScrim').hidden = false;
  requestAnimationFrame(() => $('crSheet').classList.add('on'));
  run();
}

// ---------- a verse with its explanation ----------
// The «بطاقة» under a verse in a story or a mushaf page opens this: the verse (with the verses printed right beside it),
// the meanings of its marked hard words, its explanation (everything after it up to the next verse or heading), and the
// lataif written on those ayat, with their sources. Each slide's header names the surah and ayat, so a picture shared
// alone still says which verse it explains. «الآية بس» goes back to the one-picture card.
const TV = {
  kicker: 'الآية مع شرحها',
  tabs: ['الآية مع شرحها', 'الآية بس'],
  modes: [['full', 'كامل'], ['short', 'شارك المحتوى المختصر'], ['pick', 'أختار بنفسي']],
  modeSub: { full: n => `${AR(n)} ${n > 10 || n < 3 ? 'صورة' : 'صور'}`, short: () => '٤ صور، تناسب إكس', pick: () => 'اضغط الصورة تشيلها' },
  pickLbl: i => `الصورة ${AR(i)}: اضغط تشيلها أو ترجعها`,
  words: 'معاني الكلمات',
  lateefa: 'لطيفة',
  more: 'هذا أول الشرح، وتكملته في الصفحة نفسها.',
  link: 'انسخ رابط الصفحة',
  text: 'شاركها نص',
  textDone: 'نسخنا النص، الصقه في واتساب',
};
const lt = {};
const ltGet = f => lt[f] || (lt[f] = fetch(`lataif/${f}.json?v=${typeof VERSION !== 'undefined' ? VERSION : ''}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete lt[f]; return null; }));
async function verse(el, spec) {
  if (!el || !el.isConnected || typeof SHARE === 'undefined') return;
  const isV = n => !!n && n.matches('p.ayah');
  let first = el;
  while (isV(first.previousElementSibling)) first = first.previousElementSibling;
  const vs = [];
  let n = first;
  for (; isV(n); n = n.nextElementSibling) vs.push(n);
  const ex = [];
  for (; n && !isV(n) && !/^H[1-3]$/.test(n.tagName) && !isSrcDetails(n); n = n.nextElementSibling) ex.push(n);
  let srcEl = null;
  for (let m = n; m; m = m.nextElementSibling) if (isSrcDetails(m)) { srcEl = m; break; } else if (/^H[1-2]$/.test(m.tagName)) break;
  if (!srcEl) srcEl = $('rSources');
  const codes = vs.flatMap(p => [...p.querySelectorAll('.v[data-a]')]).map(v => v.dataset.a.split(':').map(Number));
  if (!codes.length) return;
  const s = codes[0][0], a1 = codes[0][1], a2 = Math.max(...codes.filter(c => c[0] === s).map(c => c[3] || c[1]));
  ui();
  const P = { pre: true, root: el, styleEl: el, view: $('read'), title: null, art: $('coverArt'), num: s, verseMode: true, spec };
  const got = await collect({ root: { children: [...vs, ...ex] }, title: null });
  const blocks = got.blocks, src = [...got.src];
  // the hard words of the verse, right after it
  const gl = [];
  vs.forEach(p => p.querySelectorAll('[data-g]').forEach(w => { const g = cfg.gloss && cfg.gloss(w.dataset.g); if (g && !gl.some(x => x.w === g.w)) gl.push(g); }));
  let at = 0;
  while (at < blocks.length && blocks[at].t === 'verse') at++;
  if (gl.length) blocks.splice(at, 0, { t: 'h', text: TV.words }, ...gl.map(g => ({ t: 'li', text: `${g.w}: ${g.g}` })));
  // the lataif on these ayat (two at most)
  const idx = await ltGet('index');
  const rows = (idx || []).filter(r => r[1] === s && +String(r[2]).split('-')[0] >= a1 && +String(r[2]).split('-')[0] <= a2).slice(0, 2);
  const notes = rows.length ? await ltGet('s/' + s) : null;
  let hook = '';
  for (const r of rows) {
    const x = notes && notes[r[0]];
    if (!x) continue;
    hook = hook || x.title;
    blocks.push({ t: 'h', text: `${TV.lateefa}: ${x.title}` });
    String(x.body).split(/\n\n+/).map(tidy).filter(Boolean).forEach(t => blocks.push({ t: 'p', text: t }));
    (x.src || []).forEach(z => z && z.n && src.push(z.n));
  }
  if (srcEl) srcEl.querySelectorAll('p, li').forEach(p => { const t = srcText(p); if (t) src.push(t); });
  let ref = '';
  try { ref = (await SHARE.prepare({ at: { s, a: a2 > a1 ? `${a1}-${a2}` : String(a1), q: '' } })).ref || ''; } catch (e) {}
  const v0 = blocks.find(b => b.t === 'verse');
  const opening = v0 ? v0.lines.join(' ').split(/\s+/) : [];
  P.blocks = blocks; P.src = [...new Set(src)]; P.hasVerse = true;
  // the cover asks the question a lateefa on these ayat asks, else it opens with the verse's own first words
  P.titleText = hook || (opening.length > 9 ? opening.slice(0, 8).join(' ') + ' …' : opening.join(' '));
  P.subText = ref; P.kickerText = TV.kicker; P.headText = ref ? `${ref} · ${TV.kicker}` : TV.kicker;
  open(P);
}

// ---------- the button ----------
// After each screen is drawn, a content screen gets a clear «احفظها صور» button under its title.
let cfg = {};
function button() {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'cr-btn';
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="15" rx="2.5"/><path d="M8 2.8h10.2A2.8 2.8 0 0121 5.6V17"/><path d="M6.5 16l3-3.5 2.5 2.5 1.5-1.5L16 16"/></svg><span><b>${T.btn}</b><small>${T.btnSub}</small></span>`;
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); open(); };
  return b;
}
// Beside it, on every content screen, the same «شارك الرابط» button: one place, one look, in every section.
function linkButton() {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'cr-link';
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6h14v-6"/></svg><span>${T.link}</span>`;
  b.onclick = async e => {
    e.preventDefault(); e.stopPropagation();
    const url = location.href, title = document.title;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast(T.copied); } catch (er) { toast(url); }
  };
  return b;
}
// Every content screen says, before the reading starts, that it is a draft no scholar has reviewed yet (a reader who
// arrives from a shared link has not seen the method page), with the way to the method and sources.
const STATUS = { t: 'مسودة: ما راجعها مختص شرعي بعد، والمصادر مذكورة تحتها.', a: 'كيف نكتب ومن وين نجيب', ok: (by, d) => `راجعها ${by} بتاريخ ${d}.` };
const STATUS_PIC = 'مسودة: ما راجعها مختص شرعي بعد.';
const SENSITIVE = /^#(shubuhat|ahkam|asma|naskh)\b/;
STATUS.pic = STATUS_PIC;
const esc0 = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function status(P) {
  const had = P.view.querySelector('.cr-status');
  // a story's note belongs right above its first line: one put elsewhere while the story was still loading moves there
  if (had && had.dataset.h === location.hash && (!P.slot || had.nextElementSibling === P.root)) return;
  if (had) had.remove();
  const s = document.createElement('p'); s.className = 'cr-status'; s.dataset.h = location.hash;
  // content/site.json «reviewed»: { "<route without #>": { "by": "<reviewer>", "d": "<date>" } }, filled only after a
  // scholar has reviewed that very screen (never a whole section from a sample)
  // a key ending in «*» covers every screen under it (abdullah's own decision for a whole section, e.g. «tadabbur*»)
  const RV = typeof SITE_DATA !== 'undefined' && SITE_DATA && SITE_DATA.reviewed || {}, h0 = location.hash.slice(1);
  const rv = RV[h0] || Object.entries(RV).filter(([k]) => k.endsWith('*') && h0.startsWith(k.slice(0, -1))).map(([, v]) => v)[0];
  if (rv && rv.by) s.classList.add('ok');
  s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg><span>${rv && rv.by ? esc0(STATUS.ok(rv.by, rv.d || '')) : STATUS.t} <a href="#method">${STATUS.a}</a></span>`;
  // a story: above its first line, under the cover; anything else: under the buttons below the title
  if (P.slot) P.root.insertAdjacentElement('beforebegin', s);
  else { const row = P.view.querySelector('.cr-row'); (row || P.title).insertAdjacentElement('afterend', s); }
}
function place() {
  const P = current();
  document.querySelectorAll('.cr-row').forEach(b => { if (!P || !P.view.contains(b)) b.remove(); });
  document.querySelectorAll('.cr-btn').forEach(b => { if (!P || !P.view.contains(b)) b.remove(); });
  document.querySelectorAll('.cr-status').forEach(b => { if (!P || !P.view.contains(b)) b.remove(); });
  if (!P) return;
  // A story keeps its cover for reading and listening; its «احفظها صور» button waits at the end, beside «شارك القصة».
  // (a row put on the cover while the story was still loading goes)
  if (P.slot) { P.view.querySelectorAll('.cr-row').forEach(r => r.remove()); status(P); return; }
  if (P.view.querySelector('.cr-btn')) { status(P); return; }
  const row = document.createElement('div'); row.className = 'cr-row';
  row.append(button(), linkButton());
  const after = P.sub && P.sub.previousElementSibling === P.title ? P.sub : P.title;
  after.insertAdjacentElement('afterend', row);
  status(P);
}
let t = 0;
const later = () => { clearTimeout(t); t = setTimeout(place, 160); };
const mo = new MutationObserver(muts => { if (muts.some(m => !(host && host.contains(m.target)) && !(m.target.closest && m.target.closest('.cr-btn, .cr-row, .cr-status, .sh-sheet')) && ![...m.addedNodes].some(n => n.classList && (n.classList.contains('cr-btn') || n.classList.contains('cr-row') || n.classList.contains('cr-status'))))) later(); });
function start() { mo.observe(document.body, { childList: true, subtree: true }); addEventListener('hashchange', later); later(); }
// the app's script is deferred: it runs before DOMContentLoaded, and start() waits for the whole of it (app.js comes last)
if (document.readyState === 'complete') start(); else document.addEventListener('DOMContentLoaded', start);

return { init(o) { Object.assign(cfg, o || {}); if (o && o.toast) toast = o.toast; }, open, close, current, collect, place, verse };
})();
