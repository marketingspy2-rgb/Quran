// "كلمات": the Quran word explorer. Its own tab (#words) and pages under it:
//   #words/r/<root>[/<word>]  one root: its meaning, its family of words, where it comes in the mushaf, every verse
//   #words/f, #words/f/<id>   near-synonyms and the difference between them
//   #words/m, #words/m/<id>   theme maps
//   #words/all                every root, by letter
//   #words/s/<text>           search in the text of the mushaf
//   #words/quiz               the game
//   #words/about              sources and method
// Data is built by scripts/words.mjs into words/*.json and fetched when first needed.
const Words = (() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = t => t.replace(/[ً-ٰٟـ]/g, '');
const norm = t => strip(t).replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const bare = t => norm(t).replace(/^ال/, '');
const letters = r => [...r].map(c => c === 'أ' ? 'ء' : c).join(' ');
const times = n => n === 1 ? 'مرة وحدة' : n === 2 ? 'مرتين' : n <= 10 ? AR(n) + ' مرات' : AR(n) + ' مرة';
const surahs = n => n === 1 ? 'سورة وحدة' : n === 2 ? 'سورتين' : n <= 10 ? AR(n) + ' سور' : AR(n) + ' سورة';
const POS = { V: 'فعل', N: 'اسم', ADJ: 'صفة', ACT_PCPL: 'اسم فاعل', PASS_PCPL: 'اسم مفعول', VN: 'مصدر', PN: 'اسم علم' };
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) % 100003; return h; };
const art = key => artSVG(1 + hash(key) % 114);
const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.600-7 10-7 10z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
  vs: '<svg viewBox="0 0 24 24"><path d="M7 7h10M7 7l3-3M7 7l3 3M17 17H7m10 0l-3-3m3 3l-3 3"/></svg>',
  map: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M10 10.500L6.500 7.500M14 10.500l3.500-2.500M10 13.500L7.500 16.500M14 13.500l2.500 3"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  no: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

// ---------- saved on this device ----------
const KEY = 'qisas-words-v1';
const st = { seen: {}, fav: [], xp: 0, best: 0, rounds: 0 };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

// ---------- data ----------
const D = {}; // index, content, lex, occ, q (flat verses)
const got = {};
function get(name) {
  if (!got[name]) got[name] = fetch(`words/${name}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { D[name] = name === 'q' ? d.flat() : d; if (name === 'index') prepare(); return D[name]; })
    .catch(e => { delete got[name]; throw e; });
  return got[name];
}
const need = (...names) => Promise.all(names.map(get));
let rootIdx = {}, lemOf = [], curOf = {}, firstStory = {};
function prepare() {
  const X = D.index;
  X.roots.forEach((r, i) => { rootIdx[r[0] || 'علم:' + r[3]] = i; lemOf[i] = []; });
  X.lem.forEach((l, i) => lemOf[l[1]].push(i));
  X.cur.forEach(c => { curOf[c.root] = c; });
  for (const s of STORIES) if (!(s.num in firstStory)) firstStory[s.num] = s.slug;
}
const keyOf = i => D.index.roots[i][0] || 'علم:' + D.index.roots[i][3];
const labelOf = i => { const r = D.index.roots[i]; return r[0] ? letters(r[0]) : r[3]; };
const hrefRoot = (key, lemma) => '#words/r/' + encodeURIComponent(key) + (lemma ? '/' + encodeURIComponent(lemma) : '');
const surahOf = vi => { const s = D.index.starts; let lo = 0, hi = 113; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s[m] <= vi) lo = m; else hi = m - 1; } return lo; };
const refOf = vi => { const s = surahOf(vi); return { s, a: vi - D.index.starts[s] + 1 }; };
function refHTML(vi) {
  const { s, a } = refOf(vi), slug = firstStory[s + 1], t = `${D.index.names[s]} ${AR(a)}`;
  return slug ? `<a class="w-ref" href="#${slug}" title="اقرأ قصة السورة">${t}</a>` : `<span class="w-ref">${t}</span>`;
}
// A verse with some of its words lit. A long verse is cut to a window around them.
function verseHTML(vi, at, win = true) {
  const w = D.q[vi].split(' ');
  let a = 0, b = w.length;
  if (win && w.length > 24 && at.length) { a = Math.max(0, Math.min(...at) - 9); b = Math.min(w.length, Math.max(...at) + 10); }
  return (a ? '… ' : '') + w.slice(a, b).map((x, i) => at.includes(i + a) ? `<mark>${x}</mark>` : x).join(' ') + (b < w.length ? ' …' : '');
}
const exHTML = ex => `<p class="w-verse"><span class="v">${verseHTML(ex[0], ex.slice(1))}</span> ${refHTML(ex[0])}</p>`;

// ---------- shell ----------
let page = null, depth = 0, timer = 0;
const mem = {};
const el = () => $('wRoot');
function top(title, extra = '') {
  return `<div class="w-top"><button class="round" type="button" data-act="back" aria-label="رجوع">${I.back}</button><p class="w-top-t">${title}</p>${extra || '<span class="w-top-sp"></span>'}</div>`;
}
const skeleton = n => `<div class="w-skel">${Array.from({ length: n }, (_, i) => `<i style="width:${[92, 70, 86, 60, 80][i % 5]}%"></i>`).join('')}</div>`;
const fail = () => `<p class="empty">ما قدرنا نحمّل البيانات. تأكد من الاتصال وجرّب مرة ثانية.</p><p style="text-align:center"><button class="btn ghost small" type="button" data-act="retry">جرّب</button></p>`;
const draftNote = `<p class="draft-note">هذا القسم مسودة، ولسه ما راجعه مختص شرعي. العدّ من «المدونة القرآنية العربية»، والمعاني من المعاجم المذكورة. <a class="link" href="#words/about">المصادر والطريقة</a></p>`;

function show(h) {
  const parts = h.split('/').map(decodeURIComponent);
  const want = mem[h] || 0;
  page = h; depth++;
  clearTimeout(timer);
  const sub = parts.length > 1;
  $('tabs').classList.toggle('away', sub);
  $('words').classList.toggle('sub', sub);
  const render = async () => {
    try {
      const kind = parts[1];
      if (!sub) await home();
      else if (kind === 'r') await rootPage(parts[2], parts[3]);
      else if (kind === 'f') await (parts[2] ? furuqPage(parts[2]) : furuqList());
      else if (kind === 'm') await (parts[2] ? mapPage(parts[2]) : mapList());
      else if (kind === 'all') await allRoots(parts[2]);
      else if (kind === 's') await textSearch(parts.slice(2).join('/'));
      else if (kind === 'quiz') await quiz();
      else if (kind === 'about') await about();
      else { location.replace('#words'); return; }
      if (page === h && want) requestAnimationFrame(() => scrollTo(0, want));
    } catch (e) { if (page === h) el().innerHTML = (sub ? top('كلمات القرآن') : '') + fail(); }
  };
  render();
}
addEventListener('scroll', () => { if (page && !$('words').hidden) mem[page] = scrollY; }, { passive: true });
document.addEventListener('click', e => {
  const b = e.target.closest('#words [data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'back') { if (depth > 1 && history.length > 1) history.back(); else location.hash = 'words'; }
  else if (a === 'retry') show(page);
  else if (a === 'fav') toggleFav(b);
  else if (ACT[a]) ACT[a](b, e);
});
const ACT = {};

// ---------- home ----------
function wordCard(c) {
  const r = D.index.roots[rootIdx[c.root]];
  return `<a class="w-card${st.seen[c.root] ? ' seen' : ''}" href="${hrefRoot(c.root)}"><span class="w-card-art">${art(c.root)}<span class="w-card-root">${letters(c.root)}</span><span class="w-card-n">${AR(r[1])}</span>${st.seen[c.root] ? `<span class="w-card-ok">${I.ok}</span>` : ''}</span><span class="w-card-t">${c.title}</span><span class="w-card-s">${c.short}</span></a>`;
}
const furuqCard = f => `<a class="w-pair" href="#words/f/${f.id}"><span class="w-pair-w">${f.words.map(w => `<b>${w[0]}</b>`).join('<i>و</i>')}</span><span class="w-pair-h">${f.hook}</span></a>`;
const mapCard = m => `<a class="w-mapc" href="#words/m/${m.id}">${art('map' + m.id)}<span class="w-mapc-in"><b>${m.title}</b><span>${AR(m.n)} كلمة</span></span></a>`;
function today() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }

async function home() {
  if (!D.index) el().innerHTML = `<header class="top"><div><p class="hello">كل كلمة لها أصل وحكاية</p><h1 class="h-title">كلمات القرآن</h1></div></header>${skeleton(8)}`;
  await get('index');
  if (page !== 'words') return;
  const X = D.index, cur = X.cur;
  const seenN = cur.filter(c => st.seen[c.root]).length;
  const day = cur.length ? cur[today() % cur.length] : null;
  const dr = day && X.roots[rootIdx[day.root]];
  const fav = st.fav.filter(k => k in rootIdx);
  let html = `<header class="top"><div><p class="hello">كل كلمة لها أصل وحكاية</p><h1 class="h-title">كلمات القرآن</h1></div><a class="streak" href="#words/quiz">${I.play}${st.xp ? AR(st.xp) + ' نقطة' : 'العب'}</a></header>
  <label class="search w-search">${I.search}<input id="wq" type="search" placeholder="اكتب كلمة أو جذر: رحمة، صبر، نور…" autocomplete="off" enterkeyhint="search"></label>
  <div id="wResults" hidden></div><div id="wHome">`;
  if (day) html += `<a class="hero w-hero" href="${hrefRoot(day.root)}">${art(day.root)}<span class="hero-shade"></span><span class="hero-in"><span class="pill">كلمة اليوم</span><span class="w-hero-root">${letters(day.root)}</span><span class="hero-t">${day.title}</span><span class="hero-s">${day.hook}</span><span class="hero-row"><span class="hero-go">اكتشفها</span><span class="hero-meta">وردت ${times(dr[1])} في ${surahs(dr[2])}</span></span></span></a>`;
  html += `<div class="w-tiles">
    <a class="w-tile" href="#words/quiz"><span class="w-tile-i t1">${I.play}</span><b>العب</b><span>اختبر نفسك في ٨ أسئلة</span></a>
    <a class="w-tile" href="#words/f"><span class="w-tile-i t2">${I.vs}</span><b>وش الفرق؟</b><span>${AR(X.furuq.length)} من الكلمات المتقاربة</span></a>
    <a class="w-tile" href="#words/m"><span class="w-tile-i t3">${I.map}</span><b>خرائط المواضيع</b><span>${AR(X.maps.length)} خرائط</span></a>
    <a class="w-tile" href="#words/all"><span class="w-tile-i t4">${I.list}</span><b>كل الجذور</b><span>${AR(X.roots.filter(r => r[0]).length)} جذر</span></a></div>`;
  if (cur.length) html += `<a class="journey-mini" href="#words/all/cur"><span class="jm-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface2)" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--brand)" stroke-width="4" stroke-linecap="round" stroke-dasharray="97.4" stroke-dashoffset="${(97.4 * (1 - seenN / cur.length)).toFixed(1)}"/></svg><b>${AR(seenN)}</b></span><span class="jm-in"><span class="jm-t">كلماتك</span><span class="jm-s">${seenN ? `اكتشفت ${AR(seenN)} من ${AR(cur.length)} كلمة مشروحة` : `${AR(cur.length)} كلمة مشروحة تنتظرك`}</span></span>${I.chev}</a>`;
  if (fav.length) html += `<section class="shelf"><div class="shelf-h"><h2>المحفوظة</h2></div><p class="shelf-d">كلمات حفظتها عشان ترجع لها</p><div class="row">${fav.map(k => curOf[k] ? wordCard(curOf[k]) : plainCard(rootIdx[k])).join('')}</div></section>`;
  for (const g of X.groups) {
    const list = cur.filter(c => c.group === g.id);
    if (list.length) html += `<section class="shelf"><div class="shelf-h"><h2>${g.t}</h2></div><p class="shelf-d">${g.d}</p><div class="row">${list.map(wordCard).join('')}</div></section>`;
  }
  if (X.furuq.length) html += `<section class="shelf"><div class="shelf-h"><h2>وش الفرق؟</h2><a class="link" href="#words/f">الكل</a></div><p class="shelf-d">كلمات نحسبها بمعنى واحد، وبينها فرق</p><div class="row">${X.furuq.slice(0, 10).map(furuqCard).join('')}</div></section>`;
  if (X.maps.length) html += `<section class="shelf"><div class="shelf-h"><h2>خرائط المواضيع</h2><a class="link" href="#words/m">الكل</a></div><p class="shelf-d">موضوع واحد، وكل الكلمات اللي تدور حوله</p><div class="row">${X.maps.map(mapCard).join('')}</div></section>`;
  html += `<section class="shelf"><div class="shelf-h"><h2>الأكثر ورودًا</h2><a class="link" href="#words/all">كل الجذور</a></div><p class="shelf-d">أكثر الجذور تكرارًا في المصحف</p><div class="w-chips">${X.roots.filter(r => r[0]).slice(0, 24).map(r => `<a class="w-chip" href="${hrefRoot(r[0])}"><b>${letters(r[0])}</b><span>${AR(r[1])}</span></a>`).join('')}</div></section>`;
  html += `</div>${draftNote}`;
  el().innerHTML = html;
  const q = $('wq');
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => search(q.value), 140); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && q.value.trim()) location.hash = 'words/s/' + encodeURIComponent(q.value.trim()); });
}
function plainCard(i) {
  const r = D.index.roots[i], k = keyOf(i);
  return `<a class="w-card" href="${hrefRoot(k)}"><span class="w-card-art">${art(k)}<span class="w-card-root">${labelOf(i)}</span><span class="w-card-n">${AR(r[1])}</span></span><span class="w-card-t">${r[3]}</span></a>`;
}

// Typing in the box: roots and words that match. Enter searches the text of the mushaf itself.
function search(text) {
  const box = $('wResults'), homeEl = $('wHome');
  if (!box) return;
  const q = bare(text.trim());
  if (q.length < 2) { box.hidden = true; homeEl.hidden = false; return; }
  const X = D.index, out = [], used = new Set();
  const qr = q.replace(/\s/g, '');
  X.roots.forEach((r, i) => { if (r[0] && norm(r[0]).replace(/ا/g, 'ء') === qr.replace(/[اء]/g, 'ء')) { out.push({ i, s: 0 }); used.add(i); } });
  const hits = [];
  X.lem.forEach((l, li) => {
    const b = bare(l[0]);
    const s = b === q ? 1 : b.startsWith(q) ? 2 : b.includes(q) ? 3 : 0;
    if (s) hits.push({ li, s, n: l[2] });
  });
  hits.sort((a, b) => a.s - b.s || b.n - a.n);
  const rows = out.map(o => { const r = X.roots[o.i]; return `<a class="w-res" href="${hrefRoot(keyOf(o.i))}"><b>${labelOf(o.i)}</b><span>جذر · ${times(r[1])}</span>${I.chev}</a>`; });
  for (const h of hits.slice(0, 30)) {
    const l = X.lem[h.li], k = keyOf(l[1]);
    rows.push(`<a class="w-res" href="${hrefRoot(k, l[0])}"><b>${l[0]}</b><span>${POS[l[3]] || 'اسم'}${X.roots[l[1]][0] ? ' · من ' + labelOf(l[1]) : ''} · ${times(l[2])}</span>${I.chev}</a>`);
  }
  box.innerHTML = (rows.length ? rows.join('') : `<p class="empty">ما لقينا كلمة أو جذر بهالشكل.</p>`) +
    `<a class="w-res text" href="#words/s/${encodeURIComponent(text.trim())}"><b>دوّر عن «${esc(text.trim())}» في نص المصحف</b>${I.chev}</a>`;
  box.hidden = false; homeEl.hidden = true;
}

// ---------- one root ----------
function toggleFav(b) {
  const k = b.dataset.k, i = st.fav.indexOf(k);
  if (i >= 0) st.fav.splice(i, 1); else st.fav.unshift(k);
  save();
  b.classList.toggle('on', i < 0);
  b.setAttribute('aria-pressed', String(i < 0));
}
let R = null; // the open root page: { key, i, lems, rows, filter }
async function rootPage(key, lemma) {
  el().innerHTML = top('') + skeleton(10);
  await need('index', 'content', 'lex', 'occ', 'q');
  const h = page;
  if (!(key in rootIdx)) { el().innerHTML = top('كلمات القرآن') + `<p class="empty">ما لقينا هالجذر في المصحف.</p>`; return; }
  const X = D.index, i = rootIdx[key], r = X.roots[i];
  const cur = D.content.roots.find(c => c.root === key), lex = D.lex[key] || {};
  const lems = lemOf[i].map(li => ({ li, l: X.lem[li][0], n: X.lem[li][2], p: X.lem[li][3], f: X.lem[li][4] }));
  // every verse of the root, in mushaf order, with the words to light and which family member each is
  const by = new Map();
  for (const m of lems) { const o = D.occ[m.li]; for (let j = 0; j < o.length; j += 2) { let e = by.get(o[j]); if (!e) by.set(o[j], e = { vi: o[j], at: [], ls: new Set() }); e.at.push(o[j + 1]); e.ls.add(m.li); } }
  const rows = [...by.values()].sort((a, b) => a.vi - b.vi);
  const perS = new Array(114).fill(0);
  for (const m of lems) { const o = D.occ[m.li]; for (let j = 0; j < o.length; j += 2) perS[surahOf(o[j])]++; }
  const mad = perS.reduce((x, n, s) => x + (X.madani[s] ? n : 0), 0), mak = r[1] - mad, maxS = Math.max(...perS);
  R = { key, i, lems, rows, perS, lem: null, surah: null, shown: 0 };
  if (lemma) { const m = lems.find(x => x.l === lemma); if (m) R.lem = m.li; }
  if (cur && !st.seen[key]) { st.seen[key] = 1; save(); }
  const title = cur ? cur.title : r[0] ? 'الجذر ' + letters(r[0]) : r[3];
  const big = Math.max(...lems.map(m => m.n));
  const para = t => `<p>${t}</p>`;
  let html = top(title, `<button class="round w-fav${st.fav.includes(key) ? ' on' : ''}" type="button" data-act="fav" data-k="${esc(key)}" aria-label="احفظ الكلمة" aria-pressed="${st.fav.includes(key)}">${I.heart}</button>`);
  html += `<div class="w-cover">${art(key)}<span class="hero-shade"></span><div class="w-cover-in"><p class="w-cover-k">${r[0] ? 'جذر' : 'اسم علم'}${cur ? ' · ' + cur.short : ''}</p><h1>${r[0] ? letters(r[0]) : r[3]}</h1>${cur ? `<p class="w-cover-t">${cur.title}</p>` : ''}<div class="cover-chips"><span class="pill">${times(r[1])}</span><span class="pill">${surahs(r[2])}</span><span class="pill">${AR(lems.length)} ${lems.length > 10 ? 'صيغة' : lems.length > 2 ? 'صيغ' : lems.length === 2 ? 'صيغتين' : 'صيغة'}</span>${cur ? '' : ''}</div></div></div><div class="w-body">`;
  if (cur) {
    html += `<section class="w-sec"><p class="w-hook">${cur.hook}</p><div class="w-prose">${cur.core.map(para).join('')}</div></section>`;
    if (cur.senses.length) html += `<section class="w-sec"><h2>نفس الكلمة، والمعنى يتغير حسب السياق</h2><div class="w-senses">${cur.senses.map((s, n) => `<div class="w-sense"><span class="w-sense-n">${AR(n + 1)}</span><h3>${s.t}</h3><p>${s.d}</p>${exHTML(s.ex)}</div>`).join('')}</div></section>`;
    if (cur.note) html += `<section class="w-sec"><div class="w-note"><b>لفتة</b>${[].concat(cur.note).map(para).join('')}</div></section>`;
  }
  if (lex.maq || lex.muf) html += `<section class="w-sec"><h2>${cur ? 'نص المعاجم' : 'أصل المعنى في المعاجم'}</h2>${lex.maq ? `<blockquote class="w-quote"><p>«${esc(lex.maq)}»</p><cite>ابن فارس، مقاييس اللغة</cite></blockquote>` : ''}${lex.muf ? `<blockquote class="w-quote"><p>«${esc(lex.muf)}»</p><cite>الراغب الأصفهاني، المفردات في غريب القرآن</cite></blockquote>` : ''}<p class="w-fine">هذا أول كلام صاحب المعجم عن الجذر، منقول بنصه.</p></section>`;
  else if (!cur) html += `<section class="w-sec"><p class="w-fine">ما لقينا لهالجذر مدخل مطابق في المعجمين اللي نعتمد عليهم، فنعرض مواضعه بس.</p></section>`;
  html += `<section class="w-sec"><h2>عائلة ${r[0] ? 'الجذر' : 'الاسم'}</h2><p class="w-fine">كل صيغة جات منه في المصحف وكم مرة. اضغط على أي صيغة وتشوف آياتها.</p><div class="w-fam" id="wFam">${lems.map(m => `<button type="button" class="w-leaf" data-act="lem" data-li="${m.li}" style="--k:${(0.25 + 0.75 * Math.sqrt(m.n / big)).toFixed(2)}"><b>${m.l}</b><span>${POS[m.p] || 'اسم'} · ${AR(m.n)}</span></button>`).join('')}</div></section>`;
  html += `<section class="w-sec"><h2>وين جات في المصحف</h2><p class="w-fine">كل عمود سورة، من الفاتحة يمين لين الناس يسار. مرّر إصبعك عليها.</p>
    <div class="w-dist" id="wDist" role="img" aria-label="توزيع الورود على السور">${perS.map((n, s) => `<i class="${X.madani[s] ? 'md' : 'mk'}${n ? '' : ' z'}" style="height:${n ? Math.max(6, Math.round(n / maxS * 100)) : 3}%"></i>`).join('')}</div>
    <p class="w-dist-l" id="wDistL">أكثر سورة: ${X.names[perS.indexOf(maxS)]} (${times(maxS)})</p>
    <div class="w-mm"><span class="w-mm-bar"><i style="width:${(mak / r[1] * 100).toFixed(1)}%"></i></span><span class="w-mm-l"><b class="mk">في السور المكية ${AR(mak)}</b><b class="md">في المدنية ${AR(mad)}</b></span></div></section>`;
  html += `<section class="w-sec"><h2>المواضع</h2><div class="w-filter" id="wFilter"></div><div id="wOcc"></div><p class="w-more"><button class="btn ghost small" type="button" data-act="more" id="wMore">حمّل زيادة</button></p></section>`;
  html += `</div>${draftNote}`;
  if (page !== h) return;
  el().innerHTML = html;
  document.title = title + ' · كلمات القرآن';
  fillOcc(true);
  const dist = $('wDist');
  const pick = (e, set) => {
    const b = dist.getBoundingClientRect(), s = Math.max(0, Math.min(113, Math.floor((b.right - e.clientX) / b.width * 114)));
    dist.querySelectorAll('i.on').forEach(x => x.classList.remove('on'));
    dist.children[s].classList.add('on');
    $('wDistL').textContent = `${X.names[s]}: ${R.perS[s] ? times(R.perS[s]) : 'ما وردت'}`;
    if (set && R.perS[s]) { R.surah = s; fillOcc(true); }
  };
  let down = false;
  dist.addEventListener('pointerdown', e => { down = true; pick(e, false); });
  dist.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') pick(e, false); });
  dist.addEventListener('pointerup', e => { down = false; pick(e, true); });
  dist.addEventListener('pointerleave', () => { down = false; });
}
function fillOcc(reset) {
  const X = D.index;
  if (reset) { R.shown = 0; $('wOcc').innerHTML = ''; }
  const list = R.rows.filter(e => (R.lem == null || e.ls.has(R.lem)) && (R.surah == null || surahOf(e.vi) === R.surah));
  const next = list.slice(R.shown, R.shown + 25);
  $('wOcc').insertAdjacentHTML('beforeend', next.map(e => {
    let at = e.at;
    if (R.lem != null) { const o = D.occ[R.lem]; at = []; for (let j = 0; j < o.length; j += 2) if (o[j] === e.vi) at.push(o[j + 1]); }
    return exHTML([e.vi, ...at]);
  }).join(''));
  R.shown += next.length;
  $('wMore').parentNode.hidden = R.shown >= list.length;
  $('wMore').textContent = `حمّل زيادة (باقي ${AR(list.length - R.shown)})`;
  const chips = [];
  if (R.lem != null) chips.push(`<button type="button" class="w-fchip" data-act="clearLem">${X.lem[R.lem][0]} ✕</button>`);
  if (R.surah != null) chips.push(`<button type="button" class="w-fchip" data-act="clearSurah">سورة ${X.names[R.surah]} ✕</button>`);
  $('wFilter').innerHTML = `<span>${AR(list.length)} ${list.length > 10 ? 'آية' : list.length > 2 ? 'آيات' : list.length === 2 ? 'آيتين' : 'آية'}</span>${chips.join('')}`;
  document.querySelectorAll('#wFam .w-leaf').forEach(b => b.classList.toggle('on', +b.dataset.li === R.lem));
}
ACT.lem = b => { const li = +b.dataset.li; R.lem = R.lem === li ? null : li; fillOcc(true); $('wFilter').scrollIntoView({ block: 'center', behavior: 'smooth' }); };
ACT.clearLem = () => { R.lem = null; fillOcc(true); };
ACT.clearSurah = () => { R.surah = null; fillOcc(true); document.querySelectorAll('#wDist i.on').forEach(x => x.classList.remove('on')); };
ACT.more = () => fillOcc(false);

// ---------- near-synonyms ----------
async function furuqList() {
  el().innerHTML = top('وش الفرق؟') + skeleton(8);
  await get('index');
  if (page !== 'words/f') return;
  el().innerHTML = top('وش الفرق؟') + `<div class="w-body"><p class="w-lead">كلمات نحسبها بمعنى واحد، وأهل اللغة يفرّقون بينها. والفرق أحيانًا يغيّر فهمك للآية.</p><div class="w-pairs">${D.index.furuq.map(furuqCard).join('')}</div></div>${draftNote}`;
  document.title = 'وش الفرق؟ · كلمات القرآن';
}
async function furuqPage(id) {
  el().innerHTML = top('') + skeleton(10);
  await need('index', 'content', 'q');
  const h = page, f = D.content.furuq.find(x => x.id === id);
  if (!f) { location.replace('#words/f'); return; }
  const list = D.index.furuq, at = list.findIndex(x => x.id === id), nx = list[(at + 1) % list.length];
  const html = top(f.title) + `<div class="w-body"><div class="w-vs">${f.words.map((w, n) => `${n ? '<span class="w-vs-x">و</span>' : ''}<a class="w-vs-c c${n % 3}" href="${hrefRoot(w.root, w.lem && w.lem.length === 1 ? w.lem[0] : '')}"><b>${w.w}</b><span>${times(w.n)}</span></a>`).join('')}</div>
    <section class="w-sec"><p class="w-hook">${f.hook}</p><div class="w-prose">${f.body.map(t => `<p>${t}</p>`).join('')}</div></section>
    <section class="w-sec"><h2>كل كلمة في مكانها</h2><div class="w-senses">${f.words.map((w, n) => `<div class="w-sense c${n % 3}"><h3>${w.w}</h3><p>${w.d}</p>${exHTML(w.ex)}</div>`).join('')}</div></section>
    ${f.quote ? `<section class="w-sec"><h2>من كلام أهل اللغة</h2><blockquote class="w-quote"><p>«${esc(f.quote.text)}»</p><cite>${esc(f.quote.src)}</cite></blockquote></section>` : ''}
    ${f.caveat ? `<section class="w-sec"><div class="w-note"><b>تنبيه</b><p>${f.caveat}</p></div></section>` : ''}
    <a class="next-card" href="#words/f/${nx.id}"><div class="next-in"><span class="kicker">الفرق اللي بعده</span><span class="t">${nx.title}</span><span class="s">${nx.hook}</span></div>${I.chev}</a>
    </div>${draftNote}`;
  if (page !== h) return;
  el().innerHTML = html;
  document.title = f.title + ' · كلمات القرآن';
}

// ---------- theme maps ----------
async function mapList() {
  el().innerHTML = top('خرائط المواضيع') + skeleton(8);
  await get('index');
  if (page !== 'words/m') return;
  el().innerHTML = top('خرائط المواضيع') + `<div class="w-body"><p class="w-lead">موضوع واحد، وحوله كل الكلمات اللي القرآن يعبّر بها عنه. كل دائرة كلمة، وحجمها على قد ورودها.</p><div class="w-maps">${D.index.maps.map(mapCard).join('')}</div></div>${draftNote}`;
  document.title = 'خرائط المواضيع · كلمات القرآن';
}
const HUES = ['var(--w1)', 'var(--w2)', 'var(--w3)', 'var(--w4)', 'var(--w5)'];
let M = null;
async function mapPage(id) {
  el().innerHTML = top('') + skeleton(10);
  await need('index', 'content', 'q');
  const h = page, m = D.content.maps.find(x => x.id === id);
  if (!m) { location.replace('#words/m'); return; }
  const nodes = []; m.groups.forEach((g, gi) => g.nodes.forEach(n => nodes.push({ ...n, gi })));
  const big = Math.max(...nodes.map(n => n.n));
  // Two rings around the theme: the most frequent words closest in, each group kept together.
  const inner = Math.min(6, Math.ceil(nodes.length / 3)), order = [...nodes.keys()];
  const ringOf = new Array(nodes.length).fill(1);
  [...order].sort((a, b) => nodes[b].n - nodes[a].n).slice(0, inner).forEach(i => { ringOf[i] = 0; });
  const rings = [order.filter(i => ringOf[i] === 0), order.filter(i => ringOf[i] === 1)];
  const pos = {};
  rings.forEach((ring, ri) => ring.forEach((i, k) => {
    const a = (k / ring.length) * Math.PI * 2 + (ri ? Math.PI / ring.length : 0) - Math.PI / 2, rad = ri ? 42 : 26;
    pos[i] = { x: 50 + Math.cos(a) * rad, y: 50 + Math.sin(a) * rad };
  }));
  M = { m, nodes };
  const size = n => Math.round(44 + 26 * Math.sqrt(n / big));
  const html = top(m.title) + `<div class="w-body"><p class="w-hook">${m.hook}</p>
    <div class="w-map" id="wMap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${nodes.map((n, i) => `<line x1="50" y1="50" x2="${pos[i].x.toFixed(1)}" y2="${pos[i].y.toFixed(1)}" style="stroke:${HUES[n.gi % 5]}"/>`).join('')}</svg>
      <span class="w-map-c">${m.title}</span>
      ${nodes.map((n, i) => `<button type="button" class="w-node" data-act="node" data-i="${i}" style="left:${pos[i].x.toFixed(1)}%;top:${pos[i].y.toFixed(1)}%;--d:${size(n.n)}px;--c:${HUES[n.gi % 5]};animation-delay:${-(i * 0.7).toFixed(1)}s"><b>${n.w}</b><span>${AR(n.n)}</span></button>`).join('')}
    </div>
    <div class="w-legend">${m.groups.map((g, gi) => `<span><i style="background:${HUES[gi % 5]}"></i>${g.t}</span>`).join('')}</div>
    <section class="w-sec"><div class="w-prose">${m.intro.map(t => `<p>${t}</p>`).join('')}</div></section>
    ${m.groups.map((g, gi) => `<section class="w-sec"><h2><i class="w-dot" style="background:${HUES[gi % 5]}"></i>${g.t}</h2>${g.d ? `<p class="w-fine">${g.d}</p>` : ''}<div class="w-mlist">${g.nodes.map(n => `<a class="w-mrow" href="${hrefRoot(n.root, n.lem && n.lem.length === 1 ? n.lem[0] : '')}"><span class="w-mrow-h"><b>${n.w}</b><span>${times(n.n)}</span></span><span class="w-mrow-d">${n.d}</span>${n.ex ? `<span class="w-mrow-v v">${verseHTML(n.ex[0], n.ex.slice(1))}</span>` : ''}</a>`).join('')}</div></section>`).join('')}
    </div>
    <div class="scrim soft" id="wScrim" hidden data-act="closeNode"></div>
    <div class="sheet gsheet" id="wSheet" role="dialog" aria-modal="true" hidden><div class="grab"></div><button class="round g-x" type="button" data-act="closeNode" aria-label="سكّر">${I.no}</button><p class="g-ref" id="wsRef"></p><h2 class="g-word" id="wsWord"></h2><p class="g-text" id="wsText"></p><div id="wsEx"></div><a class="btn primary" id="wsGo" href="#">افتح الكلمة</a></div>${draftNote}`;
  if (page !== h) return;
  el().innerHTML = html;
  document.title = m.title + ' · كلمات القرآن';
}
ACT.node = b => {
  const n = M.nodes[+b.dataset.i];
  $('wsRef').textContent = `${M.m.groups[n.gi].t} · وردت ${times(n.n)}`;
  $('wsWord').textContent = n.w; $('wsText').textContent = n.d;
  $('wsEx').innerHTML = n.ex ? exHTML(n.ex) : '';
  $('wsGo').href = hrefRoot(n.root, n.lem && n.lem.length === 1 ? n.lem[0] : '');
  $('wSheet').hidden = false; $('wScrim').hidden = false;
};
ACT.closeNode = () => { if ($('wSheet')) { $('wSheet').hidden = true; $('wScrim').hidden = true; } };
addEventListener('keydown', e => { if (e.key === 'Escape') ACT.closeNode(); });

// ---------- every root ----------
const ABC = 'ءبتثجحخدذرزسشصضطظعغفقكلمنهوي';
async function allRoots(sel) {
  el().innerHTML = top('كل الجذور') + skeleton(10);
  await get('index');
  const h = page, X = D.index;
  sel = sel || 'top';
  const first = r => r[0][0] === 'أ' ? 'ء' : r[0][0];
  let list, lead;
  if (sel === 'top') { list = X.roots.map((r, i) => i).filter(i => X.roots[i][0]).slice(0, 120); lead = 'أكثر ١٢٠ جذر ورودًا في المصحف.'; }
  else if (sel === 'cur') { list = X.cur.map(c => rootIdx[c.root]); lead = 'الكلمات اللي كتبنا لها شرح. اللي عليها علامة صح فتحتها قبل.'; }
  else if (sel === 'names') { list = X.roots.map((r, i) => i).filter(i => !X.roots[i][0]); lead = 'أسماء أعلام ما لها جذر عربي في المدونة: أنبياء وأقوام وأماكن.'; }
  else { list = X.roots.map((r, i) => i).filter(i => X.roots[i][0] && first(X.roots[i]) === sel).sort((a, b) => X.roots[a][0].localeCompare(X.roots[b][0], 'ar')); lead = `${AR(list.length)} جذر يبدأ بحرف ${sel}.`; }
  const chip = (k, t) => `<a class="chip" href="#words/all/${encodeURIComponent(k)}" aria-selected="${k === sel}" data-replace>${t}</a>`;
  const html = top('كل الجذور') + `<div class="w-body"><div class="chips w-abc">${chip('top', 'الأكثر')}${chip('cur', 'المشروحة')}${[...ABC].map(c => chip(c, c)).join('')}${chip('names', 'أعلام')}</div>
    <p class="w-lead">${lead}</p><div class="w-roots">${list.map(i => { const r = X.roots[i], k = keyOf(i), c = curOf[k]; return `<a class="w-rootrow${c ? ' cur' : ''}" href="${hrefRoot(k)}"><b>${labelOf(i)}</b><span class="w-rootrow-t">${c ? c.title : r[3]}</span><span class="w-rootrow-n">${AR(r[1])}</span>${c && st.seen[k] ? `<span class="w-rootrow-ok">${I.ok}</span>` : ''}</a>`; }).join('')}</div></div>${draftNote}`;
  if (page !== h) return;
  el().innerHTML = html;
  document.title = 'كل الجذور · كلمات القرآن';
  const on = el().querySelector('.w-abc [aria-selected="true"]');
  if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
}
// The letter chips swap the list without piling up history.
document.addEventListener('click', e => { const a = e.target.closest('#words a[data-replace]'); if (a) { e.preventDefault(); location.replace(a.getAttribute('href')); } });

// ---------- search in the text ----------
async function textSearch(text) {
  el().innerHTML = top('بحث في المصحف') + skeleton(8);
  await need('index', 'q');
  const h = page, q = norm(text.trim());
  const words = q.split(/\s+/).filter(Boolean), found = [];
  if (q.length >= 2) D.q.forEach((t, vi) => {
    const w = t.split(' ').map(norm);
    // a phrase must appear as words in a row; one word may match inside a longer word
    const at = [];
    for (let i = 0; i + words.length <= w.length; i++) {
      if (words.every((x, k) => (k === 0 ? w[i + k].endsWith(x) || words.length === 1 && w[i].includes(x) : k === words.length - 1 ? w[i + k].startsWith(x) : w[i + k] === x))) for (let k = 0; k < words.length; k++) at.push(i + k);
    }
    if (at.length) found.push([vi, ...new Set(at)]);
  });
  const hits = found.reduce((x, f) => x + (f.length - 1) / words.length, 0);
  const html = top('بحث في المصحف') + `<div class="w-body"><p class="w-lead">«${esc(text)}»: ${found.length ? `${AR(Math.round(hits))} ${hits > 10 ? 'موضع' : 'مواضع'} في ${AR(found.length)} ${found.length > 10 ? 'آية' : 'آيات'}.` : 'ما لقينا لها موضع بهالكتابة. جرّب كلمة وحدة، أو بدون «ال».'}</p>
    <p class="w-fine">البحث في الرسم الإملائي بدون تشكيل، ويلقط الكلمة حتى لو قبلها حرف مثل الواو والباء.</p><div id="wOcc">${found.slice(0, 150).map(exHTML).join('')}</div>${found.length > 150 ? `<p class="w-fine">نعرض أول ١٥٠ آية.</p>` : ''}</div>${draftNote}`;
  if (page !== h) return;
  el().innerHTML = html;
  document.title = 'بحث في المصحف · كلمات القرآن';
}

// ---------- the game ----------
const LEVELS = [[0, 'مستكشف'], [60, 'قارئ منتبه'], [160, 'صاحب كلمات'], [320, 'متدبّر'], [600, 'خبير الجذور'], [1000, 'حافظ الكلمات']];
const levelOf = xp => { let l = 0; LEVELS.forEach((x, i) => { if (xp >= x[0]) l = i; }); return l; };
const rnd = n => Math.floor(Math.random() * n);
const pickN = (list, n, bad = () => false) => { const pool = list.filter(x => !bad(x)), out = []; while (out.length < n && pool.length) out.push(pool.splice(rnd(pool.length), 1)[0]); return out; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let G = null;
function makeQuestion(kind, deep = 0) {
  const X = D.index, cur = X.cur;
  if (deep > 3) kind = 'meaning';
  if (kind === 'meaning') {
    const c = cur[rnd(cur.length)];
    const opts = shuffle([c, ...pickN(cur, 3, x => x.short === c.short)]);
    return { k: 'أصل المعنى', q: `«${c.title}» من الجذر <b>${letters(c.root)}</b>. وش أصل معناه في اللغة؟`, opts: opts.map(o => o.short), ok: opts.indexOf(c), why: c.hook, link: hrefRoot(c.root) };
  }
  if (kind === 'more') {
    for (let t = 0; t < 40; t++) {
      const [a, b] = pickN(cur, 2), na = X.roots[rootIdx[a.root]][1], nb = X.roots[rootIdx[b.root]][1];
      if (Math.max(na, nb) / Math.min(na, nb) < 1.25) continue;
      return { k: 'أيهم أكثر؟', q: 'أي جذر ورد أكثر في القرآن؟', big: true, opts: [`<b>${a.title}</b><i>${letters(a.root)}</i>`, `<b>${b.title}</b><i>${letters(b.root)}</i>`], reveal: [times(na), times(nb)], ok: na > nb ? 0 : 1, why: `${a.title}: ${times(na)}. ${b.title}: ${times(nb)}.` };
    }
  }
  if (kind === 'root' || kind === 'fill') {
    for (let t = 0; t < 60; t++) {
      const c = cur[rnd(cur.length)], i = rootIdx[c.root], ls = lemOf[i], li = ls[rnd(ls.length)], o = D.occ[li];
      const j = rnd(o.length / 2) * 2, vi = o[j], w = D.q[vi].split(' ');
      if (w.length < 4 || w.length > 16) continue;
      const word = w[o[j + 1]];
      if (kind === 'root') {
        if (strip(word).length < 4) continue;
        const opts = shuffle([c, ...pickN(cur, 3, x => x.root === c.root)]);
        return { k: 'وش جذرها؟', q: `الكلمة <b class="v">${word}</b> في هالآية، وش جذرها؟`, verse: [vi, o[j + 1]], opts: opts.map(x => letters(x.root)), ok: opts.indexOf(c), why: `من الجذر ${letters(c.root)}: ${c.short}.`, link: hrefRoot(c.root) };
      }
      const others = [];
      for (let g = 0; g < 80 && others.length < 3; g++) {
        const c2 = cur[rnd(cur.length)]; if (c2.root === c.root) continue;
        const l2 = lemOf[rootIdx[c2.root]], o2 = D.occ[l2[rnd(l2.length)]], j2 = rnd(o2.length / 2) * 2, w2 = D.q[o2[j2]].split(' ')[o2[j2 + 1]];
        if (norm(w2) !== norm(word) && !others.some(x => norm(x) === norm(w2)) && Math.abs(strip(w2).length - strip(word).length) <= 3) others.push(w2);
      }
      if (others.length < 3) continue;
      const opts = shuffle([word, ...others]);
      return { k: 'كمّل الآية', q: 'أي كلمة مكانها في الآية؟', blank: [vi, o[j + 1]], verse: [vi, o[j + 1]], opts, ok: opts.indexOf(word), why: `الكلمة من الجذر ${letters(c.root)}: ${c.short}.`, link: hrefRoot(c.root) };
    }
  }
  if (kind === 'pair') {
    const fs = D.content.furuq.filter(f => f.words.every(w => w.clue));
    if (fs.length) {
      const f = fs[rnd(fs.length)], w = f.words[rnd(f.words.length)];
      const opts = shuffle(f.words.map(x => x.w));
      return { k: 'وش الفرق؟', q: `أي كلمة ينطبق عليها هالوصف؟<br><b>${w.clue}</b>`, opts, ok: opts.indexOf(w.w), why: f.hook, link: '#words/f/' + f.id };
    }
  }
  return makeQuestion('meaning', deep + 1);
}
async function quiz() {
  el().innerHTML = top('العب') + skeleton(8);
  await need('index', 'content', 'occ', 'q');
  if (page !== 'words/quiz') return;
  G = null;
  const lv = levelOf(st.xp), nextLv = LEVELS[lv + 1];
  el().innerHTML = top('العب') + `<div class="w-body w-quiz"><div class="w-qstart">${art('quiz')}<span class="hero-shade"></span><div class="w-qstart-in"><span class="pill">مستواك: ${LEVELS[lv][1]}</span><h1>٨ أسئلة عن كلمات القرآن</h1><p>معاني، جذور، وتكملة آيات. كل جولة غير عن اللي قبلها.</p><button class="btn primary" type="button" data-act="qGo">${st.rounds ? 'جولة جديدة' : 'يلا نبدأ'}</button></div></div>
    <div class="stats"><div class="stat"><b>${AR(st.xp)}</b><span>نقطة</span></div><div class="stat"><b>${AR(st.best)}/٨</b><span>أحسن جولة</span></div><div class="stat"><b>${AR(st.rounds)}</b><span>جولة لعبتها</span></div></div>
    ${nextLv ? `<p class="w-fine" style="text-align:center">باقي ${AR(nextLv[0] - st.xp)} نقطة وتوصل «${nextLv[1]}».</p>` : ''}</div>${draftNote}`;
  document.title = 'العب · كلمات القرآن';
}
ACT.qGo = () => {
  const kinds = shuffle(['meaning', 'meaning', 'fill', 'fill', 'root', 'root', 'more', 'pair']);
  G = { qs: kinds.map(makeQuestion), i: 0, score: 0, lock: false };
  askQ();
};
function askQ() {
  const q = G.qs[G.i];
  const verse = q.blank ? (() => { const w = D.q[q.blank[0]].split(' '); return w.map((x, i) => i === q.blank[1] ? '<mark class="w-blank">؟؟؟</mark>' : x).join(' '); })() : q.verse ? verseHTML(q.verse[0], q.verse.slice(1), false) : '';
  el().innerHTML = top(`سؤال ${AR(G.i + 1)} من ٨`) + `<div class="w-body w-quiz"><div class="w-qbar">${G.qs.map((x, i) => `<i class="${i < G.i ? (x.right ? 'ok' : 'no') : i === G.i ? 'on' : ''}"></i>`).join('')}</div>
    <p class="w-qk">${q.k}</p><h2 class="w-qq">${q.q}</h2>${verse ? `<p class="w-verse big"><span class="v">${verse}</span></p>` : ''}
    <div class="w-opts${q.big ? ' big' : ''}">${q.opts.map((o, i) => `<button type="button" class="w-opt" data-act="qPick" data-i="${i}"><span>${o}</span></button>`).join('')}</div>
    <div class="w-qfb" id="wFb" hidden></div></div>`;
  scrollTo(0, 0);
}
ACT.qPick = b => {
  if (G.lock) return;
  G.lock = true;
  const q = G.qs[G.i], pick = +b.dataset.i;
  q.right = pick === q.ok;
  if (q.right) G.score++;
  document.querySelectorAll('.w-opt').forEach((o, i) => {
    o.disabled = true;
    if (i === q.ok) o.classList.add('ok'); else if (i === pick) o.classList.add('no');
    if (q.reveal) o.insertAdjacentHTML('beforeend', `<em>${q.reveal[i]}</em>`);
  });
  if (q.blank) { const m = document.querySelector('.w-blank'); if (m) { m.textContent = q.opts[q.ok]; m.classList.add('done'); } }
  const fb = $('wFb');
  fb.className = 'w-qfb ' + (q.right ? 'ok' : 'no');
  fb.innerHTML = `<p class="w-qfb-t">${q.right ? I.ok + 'صح عليك' : I.no + 'مو هذي'}</p><p>${q.why}</p>${q.verse ? `<p class="w-fine">${refHTML(q.verse[0])}</p>` : ''}<div class="ed-acts"><button class="btn primary" type="button" data-act="qNext">${G.i === 7 ? 'النتيجة' : 'التالي'}</button>${q.link ? `<a class="btn ghost" href="${q.link}">اعرف أكثر</a>` : ''}</div>`;
  fb.hidden = false;
  if (navigator.vibrate) try { navigator.vibrate(q.right ? 12 : [20, 40, 20]); } catch (e) {}
  fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
ACT.qNext = () => {
  G.lock = false;
  if (++G.i < 8) { askQ(); return; }
  const gain = G.score * 10 + (G.score === 8 ? 20 : 0), before = levelOf(st.xp);
  st.xp += gain; st.rounds++; st.best = Math.max(st.best, G.score); save();
  const up = levelOf(st.xp) > before;
  const line = G.score === 8 ? 'جولة كاملة بدون ولا غلطة.' : G.score >= 6 ? 'ممتاز، باقي شوي وتقفلها.' : G.score >= 4 ? 'زين، والجولة الجاية أحسن.' : 'عادي، كل جولة تتعلم منها كلمة جديدة.';
  el().innerHTML = top('النتيجة') + `<div class="w-body w-quiz"><div class="w-qend"><p class="w-qend-n">${AR(G.score)}<span>/٨</span></p><h2>${line}</h2><p>أخذت ${AR(gain)} نقطة${up ? `، ووصلت مستوى «${LEVELS[levelOf(st.xp)][1]}»` : ''}.</p>
    <div class="w-qbar">${G.qs.map(x => `<i class="${x.right ? 'ok' : 'no'}"></i>`).join('')}</div>
    <div class="ed-acts"><button class="btn primary" type="button" data-act="qGo">جولة ثانية</button><a class="btn ghost" href="#words">الكلمات</a></div></div>
    ${G.qs.filter(x => !x.right && x.link).length ? `<section class="w-sec"><h2>راجع اللي فاتك</h2><div class="w-roots">${G.qs.filter(x => !x.right && x.link).map(x => `<a class="w-rootrow" href="${x.link}"><span class="w-rootrow-t">${x.why}</span>${I.chev}</a>`).join('')}</div></section>` : ''}</div>`;
  scrollTo(0, 0);
  if (G.score >= 6 && hooks.confetti) hooks.confetti(['#E4572E', '#F7B32B', '#2EC4B6', '#ffffff']);
};

// ---------- sources ----------
async function about() {
  await get('index');
  const X = D.index;
  el().innerHTML = top('المصادر والطريقة') + `<div class="w-body"><div class="w-prose">
    <p><b>هذا القسم مسودة.</b> لسه ما راجعه مختص شرعي ولا لغوي، وأي ملاحظة عليه نرحب بها.</p>
    <h2>من وين العدّ؟</h2>
    <p>جذور الكلمات وصيغها ومواضعها مأخوذة من «المدونة القرآنية العربية» (Quranic Arabic Corpus، الإصدار 0.4، corpus.quran.com) بنسختها المكتوبة بالحرف العربي (quran-morphology). فيها ${AR(X.roots.filter(r => r[0]).length)} جذر و${AR(X.lem.length)} صيغة.</p>
    <p>العدّ يحسب كل مرة تجي فيها الكلمة، حتى لو تكررت في نفس الآية. وبعض الكلمات يختلف أهل اللغة في جذرها، فقد تلقى عدد غير هذا في كتاب ثاني، وهذا طبيعي. والحروف والضمائر ما لها جذر، فما تدخل في العدّ.</p>
    <h2>من وين المعاني؟</h2>
    <p>«معجم مقاييس اللغة» لابن فارس (ت ٣٩٥هـ)، تحقيق عبد السلام هارون. ننقل أول كلامه عن الجذر بنصه.</p>
    <p>«المفردات في غريب القرآن» للراغب الأصفهاني (ت ٥٠٢هـ)، تحقيق صفوان الداودي. ننقل أول كلامه عن الجذر بنصه.</p>
    <p>«الفروق اللغوية» لأبي هلال العسكري (ت نحو ٣٩٥هـ)، في قسم «وش الفرق؟».</p>
    <p>ونرجع في معاني الآيات إلى «التفسير الميسر» و«تفسير السعدي». الشرح المكتوب بالعامية كلامنا حنا، نبسّط فيه كلام هالكتب، والنص المنقول بين علامتي «» كلام أصحابها.</p>
    <h2>نص الآيات</h2>
    <p>نص المصحف بالرسم الإملائي من مشروع تنزيل (tanzil.net)، بدون علامات الوقف. وأرقام الآيات على عدّ الكوفيين المعتمد في مصحف المدينة.</p>
    <h2>الفروق بين الكلمات</h2>
    <p>التفريق بين الكلمات المتقاربة اجتهاد من أهل اللغة، وبعضهم يخالف بعض فيه. نذكر القول ومن قاله، وما نجزم إن هذا مراد الله من اختيار الكلمة.</p></div></div>`;
  document.title = 'المصادر · كلمات القرآن';
}

const hooks = {};
return { show, init: h => Object.assign(hooks, h) };
})();
