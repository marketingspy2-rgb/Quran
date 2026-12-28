// What the library holds besides its lists and entries: كلمات القرآن (a word's root, two words close in meaning, a theme's
// words), دفتر تدبّري, the lists of every ayah of a section, the short films, the narrated story, the meaning of a word
// inside a story, the contact form, the control panel's line, and keeping the app on the phone.
'use strict';

// ---------- كلمات القرآن ----------
// words/index.json: roots [root, how many times, in how many surahs, its commonest word], the words of each root, the
// ones written about; words/content.json: what is written; words/lex.json: the two old dictionaries; words/occ.json:
// where each word is [ayah counted from the start of the mushaf, word in it, …]; words/q.json: the ayat's text
const W = {};
const wGet = async (...L) => {
  await Promise.all(L.map(async n => {
    if (W[n]) return;
    const d = await getJSON(`words/${n}.json`);
    if (n === 'index') { W.key = d.roots.map(r => r[0] || 'علم:' + r[3]); W.at = Object.assign(Object.create(null), Object.fromEntries(W.key.map((k, i) => [k, i]))); W.lems = d.roots.map(() => []); d.lem.forEach((l, i) => W.lems[l[1]].push(i)); }
    W[n] = n === 'q' ? d.flat() : d;
  }));
  return W;
};
const wLetters = r => r.split('').join(' ');
const wTimes = n => n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n % 100 >= 3 && n % 100 <= 10 ? AR(n) + ' مرات' : AR(n) + ' مرة';
const wHref = k => 'wr--' + encodeURIComponent(k);
const wRef = vi => { const S = W.index.starts; let s = 113; while (S[s] > vi) s--; return [s + 1, vi - S[s] + 1]; };
// an ayah with some of its words lit; a long one is cut to the part around them
function wVerse(vi, at) {
  const w = W.q[vi].split(' '); let a = 0, b = w.length;
  if (w.length > 24 && at.length) { a = Math.max(0, Math.min(...at) - 9); b = Math.min(w.length, Math.max(...at) + 10); }
  return (a ? '… ' : '') + w.slice(a, b).map((x, i) => at.includes(i + a) ? `<mark>${esc(x)}</mark>` : esc(x)).join(' ') + (b < w.length ? ' …' : '');
}
const wEx = ex => { const [s, a] = wRef(ex[0]); return verseBlock(s, a, '', wVerse(ex[0], ex.slice(1))); };
const wParas = L => [].concat(L || []).map(t => `<p>${inline(t)}</p>`).join('');
async function wordsModel() {
  const { index: X, key } = await wGet('index'), cur = new Set(X.cur.map(c => c.root));
  return {
    groups: X.groups.map(g => [g.id, g.t]).concat([['furuq', 'الفرق بين كلمتين'], ['maps', 'كلمات الموضوع الواحد'], ['all', 'كل الجذور']]),
    items: X.cur.map(c => ({ h: wHref(c.root), t: c.title, m: c.short, g: c.group }))
      .concat(X.furuq.map(f => ({ h: 'wf--' + f.id, t: f.title, m: f.hook, g: 'furuq' })), X.maps.map(m => ({ h: 'wm--' + m.id, t: m.title, m: m.hook, g: 'maps' })),
        X.roots.map((r, i) => ({ h: wHref(key[i]), t: r[0] ? wLetters(r[0]) : r[3], m: `${r[0] ? r[3] + '، ' : ''}${wTimes(r[1])}`, g: 'all', dup: 1 }))),
  };
}
const wTop = (t, h) => topbar(t, 'sec-words', saveBtn(h, t, secTitle('words')) + aaBtn());
const wKick = (g, t) => `<a class="k" href="#sec-words--${g}">${esc(secTitle('words'))}، ${esc(t)}</a>`;
const WORD_SRC = [['المدونة القرآنية العربية', 'عدد الكلمات وجذورها ومواضعها، الإصدار ٠٫٤'], ['ابن فارس، معجم مقاييس اللغة', 'تحقيق عبد السلام هارون'], ['الراغب الأصفهاني، المفردات في غريب القرآن', 'تحقيق صفوان الداودي']];
async function viewRoot(key) {
  const T = token(), par = 'sec-words', S = secTitle('words');
  paint(topbar(S, par) + loading());
  try { await wGet('index', 'content', 'lex', 'occ', 'q'); } catch (e) { if (T()) fail(S, par); return; }
  if (!T()) return;
  const X = W.index, i = W.at[key]; if (i == null) return go(par, true);
  const r = X.roots[i], c = W.content.roots.find(x => x.root === key), lex = W.lex[key] || {}, h = 'wr--' + key;
  const title = c ? c.title : r[0] ? wLetters(r[0]) : r[3], grp = c && X.groups.find(g => g.id === c.group);
  const lems = W.lems[i], by = new Map();
  for (const li of lems) { const o = W.occ[li]; for (let j = 0; j < o.length; j += 2) { if (!by.has(o[j])) by.set(o[j], []); by.get(o[j]).push([o[j + 1], li]); } }
  const rows = [...by].sort((a, b) => a[0] - b[0]);
  let mak = 0; for (const [vi, L] of rows) if (!X.madani[wRef(vi)[0] - 1]) mak += L.length;
  const place = mak === r[1] ? 'كلها في السور المكية' : !mak ? 'كلها في السور المدنية' : `${AR(mak)} في السور المكية و${AR(r[1] - mak)} في المدنية`;
  document.title = title;
  const L = c ? X.cur : null, at = c ? L.findIndex(x => x.root === key) : -1, pv = c && L[at - 1], nx = c && L[at + 1];
  paint(wTop(title, h) + `<article class="doc">${grp ? wKick(grp.id, grp.t) : wKick('all', 'كل الجذور')}<h1>${esc(title)}</h1>
    ${c ? `<p class="hook">${esc(c.hook)}</p>` : ''}<p class="meta">${r[0] ? (c ? `الجذر ${wLetters(r[0])}، ورد ` : `وردت كلماته، ومنها «${esc(r[3])}»، `) : 'ورد '}${wTimes(r[1])}${r[1] > 1 ? `: ${place}` : ''}</p>
    ${c ? `<div class="prose">${wParas(c.core)}${(c.senses || []).map(s => `<h3>${esc(s.t)}</h3><p>${inline(s.d)}</p>${s.ex ? wEx(s.ex) : ''}`).join('')}</div>${field('لفتة', [].concat(c.note || []))}` : ''}
    ${lex.maq || lex.muf ? `<div class="box"><h3>في معاجم العربية</h3>${lex.maq ? `<p>«${esc(lex.maq)}»<br><small class="rf2">ابن فارس، مقاييس اللغة</small></p>` : ''}${lex.muf ? `<p>«${esc(lex.muf)}»<br><small class="rf2">الراغب الأصفهاني، المفردات</small></p>` : ''}</div>` : ''}
    <h2 class="grp">مواضعها في المصحف</h2>
    <div class="list flat occ">${lems.length > 1 ? `<div class="chips in" role="group" aria-label="تصفية">${[['*', 'الكل', r[1]]].concat(lems.map(li => [li, X.lem[li][0], X.lem[li][2]])).map(([k, t, n]) => `<button class="chip" type="button" data-l="${k}" aria-pressed="${k === '*'}">${esc(t)}<small>${AR(n)}</small></button>`).join('')}</div>` : ''}<div id="occ"></div></div>
    <details class="src"><summary>المصادر</summary><ol>${WORD_SRC.map(([a, b]) => `<li><b>${a}</b>: ${b}.</li>`).join('')}</ol></details>${endShare(h, title)}
    ${pn(pv && [wHref(pv.root), pv.title, 'السابق'], nx && [wHref(nx.root), nx.title, 'التالي'])}</article>`);
  const v = view(), box = v.querySelector('#occ'); let pick = '*', shown = 25;
  const draw = () => {
    const M1 = rows.map(([vi, L]) => [vi, L.filter(x => pick === '*' || x[1] === pick).map(x => x[0])]).filter(x => x[1].length);
    box.innerHTML = M1.slice(0, shown).map(([vi, at]) => { const [s, a] = wRef(vi); return `<a class="it" href="${ayahHref(s, a)}"><span class="tx"><b class="vq">${wVerse(vi, at)}</b><span class="rf">${refText(s, a)}</span></span></a>`; }).join('') + (M1.length > shown ? '<button class="more" type="button">المزيد</button>' : '');
    quranMarks(box);
    const b = box.querySelector('.more'); if (b) b.onclick = () => { shown += 50; draw(); };
  };
  v.querySelectorAll('.occ .chip').forEach(b => (b.onclick = () => { pick = b.dataset.l === '*' ? '*' : +b.dataset.l; shown = 25; v.querySelectorAll('.occ .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); }));
  draw();
  seen(h, title, S, secImg(IX.sec.words));
}
async function viewFuruq(id) {
  const T = token(), par = 'sec-words', S = secTitle('words');
  paint(topbar(S, par) + loading());
  try { await wGet('index', 'content', 'q'); } catch (e) { if (T()) fail(S, par); return; }
  if (!T()) return;
  const L = W.content.furuq, i = L.findIndex(x => x.id === id), f = L[i], h = 'wf--' + id; if (!f) return go(par + '--furuq', true);
  document.title = f.title;
  paint(wTop(f.title, h) + `<article class="doc">${wKick('furuq', 'الفرق بين كلمتين')}<h1>${esc(f.title)}</h1><p class="hook">${esc(f.hook)}</p>
    <div class="prose">${wParas(f.body)}${f.words.map(w => `<h3>${esc(w.w)}</h3><p>${inline(w.d)}</p>${w.ex ? wEx(w.ex) : ''}`).join('')}</div>
    ${f.quote ? `<div class="box"><h3>من كلام أهل اللغة</h3><p>«${esc(f.quote.text)}»<br><small class="rf2">${esc(f.quote.src)}</small></p></div>` : ''}${field('تنبيه', f.caveat)}${endShare(h, f.title)}
    <h2 class="grp">اقرأ أيضًا</h2><div class="list flat">${f.words.filter(w => w.root in W.at).map(w => relLink(wHref(w.root), w.w, `الجذر ${wLetters(w.root)}، ${wTimes(W.index.roots[W.at[w.root]][1])}`)).join('')}</div>
    ${pn(L[i - 1] && ['wf--' + L[i - 1].id, L[i - 1].title, 'السابق'], L[i + 1] && ['wf--' + L[i + 1].id, L[i + 1].title, 'التالي'])}</article>`);
  seen(h, f.title, S, secImg(IX.sec.words));
}
async function viewWMap(id) {
  const T = token(), par = 'sec-words', S = secTitle('words');
  paint(topbar(S, par) + loading());
  try { await wGet('index', 'content', 'q'); } catch (e) { if (T()) fail(S, par); return; }
  if (!T()) return;
  const L = W.content.maps, i = L.findIndex(x => x.id === id), m = L[i], h = 'wm--' + id; if (!m) return go(par + '--maps', true);
  document.title = m.title;
  paint(wTop(m.title, h) + `<article class="doc">${wKick('maps', 'كلمات الموضوع الواحد')}<h1>${esc(m.title)}</h1><p class="hook">${esc(m.hook)}</p>
    <div class="prose">${wParas(m.intro)}</div>${m.groups.map(g => `<h2 class="grp">${esc(g.t)}</h2>${g.d ? `<div class="prose"><p>${inline(g.d)}</p></div>` : ''}${g.nodes.map(n => `<div class="box"><h3>${esc(n.w)}</h3><p>${inline(n.d)}</p>${n.ex ? wEx(n.ex) : ''}${n.root in W.at ? `<p class="wl"><a href="#${wHref(n.root)}">كل مواضعها في المصحف</a></p>` : ''}</div>`).join('')}`).join('')}${endShare(h, m.title)}
    ${pn(L[i - 1] && ['wm--' + L[i - 1].id, L[i - 1].title, 'السابق'], L[i + 1] && ['wm--' + L[i + 1].id, L[i + 1].title, 'التالي'])}</article>`);
  seen(h, m.title, S, secImg(IX.sec.words));
}

// ---------- every ayah of a section, in the order of the mushaf ----------
async function viewAll(id, g) {
  const S = IX.sec[id], par = 'sec-' + id; if (!S || !M.all[id]) return go(S ? par : 'lib', true);
  const T = token(), title = S.t + '، كل المواضع';
  paint(topbar(title, par) + loading());
  let d, x; try { [d, x] = await Promise.all([secList(id), getJSON(`extra/${id}-${M.all[id]}.json`)]); } catch (e) { if (T()) fail(title, par); return; }
  if (!T()) return;
  const E = Object.fromEntries(d.items.map(i => [String(i.id), i])), G = Object.fromEntries((d.groups || []).map(q => [q[0], q[1]]));
  const gOf = v => G[v.g] ? v.g : v.e && E[v.e] ? E[v.e].g : v.g, gs = (d.groups || []).filter(q => x.items.some(v => gOf(v) === q[0])).map(q => [q[0], q[1]]);
  const line = (l, t) => t ? `<p><b>${l}</b> ${inline(t)}</p>` : '';
  const one = v => {
    const q = Array.isArray(v.t) ? v.t.join(' ') : v.t || '', e = v.e && E[v.e], to = e ? `e-${id}--${v.e}` : v.x && IX.sec[v.x] ? `e-${v.x}--${v.xid}` : '';
    const tag = [G[gOf(v)], v.tg || v.tag, id === 'insan' ? ((d.lb || {}).trait || {})[v.tr] : '', id === 'insan' ? ((d.lb || {}).kind || {})[v.k] : '', v.r === 'B' && id === 'mathal' ? 'قول بعض المفسرين' : ''].filter((x, i, a) => x && a.indexOf(x) === i).join('، ');
    return `<section class="al"><small class="al-t">${esc(tag)}</small>${q ? verseBlock(v.s, v.a, q) : `<p class="al-w">«${esc(v.w)}» <a href="${ayahHref(v.s, v.a)}">${refText(v.s, v.a)}</a></p>`}
      ${id === 'mathal' ? line('لمن ضُرب:', v.l) + line('الصورة:', v.p) + line('المعنى:', v.m) : id === 'wuud' ? line('الموعود:', v.w) + line('الشرط:', v.sh) + line('الوعد:', v.wd) : ''}
      ${typeof v.d === 'string' ? `<p>${inline(v.d)}</p>` : v.d && v.d.q ? `<p>«${esc(v.d.q)}» <small class="rf2">${esc(v.d.n)}</small></p>` : ''}${v.src && v.src.q ? `<p>«${esc(v.src.q)}» <small class="rf2">${esc(v.src.n)}</small></p>` : ''}
      ${to ? `<a class="al-go" href="#${to}"><span>${esc(e ? titleOf(e) : v.xt || secTitle(v.x))}</span>${I.chev}</a>` : ''}</section>`;
  };
  let cur = gs.some(q => q[0] === g) ? g : '*', shown = lastNavBack ? +SS.get('p2-sh-all-' + id) || 30 : 30;
  // the ayat that were looked at and left out, each with its reason
  const SK = {}; for (const o of x.skip || []) (SK[o.k || ''] = SK[o.k || ''] || []).push(o);
  const left = Object.keys(SK).length ? `<div class="doc">${Object.entries(SK).sort((a, b) => (a[0] === 'other') - (b[0] === 'other')).map(([k, L]) => `<details class="src tell"><summary>${esc((x.kinds || {})[k] || 'آيات لم تُحسب هنا، وسبب ذلك')}</summary><ul>${L.map(o => `<li><a href="${ayahHref(o.s, o.a)}">${refText(o.s, o.a)}</a><br>${inline(o.d)}</li>`).join('')}</ul></details>`).join('')}</div>` : '';
  const body = () => { const L = cur === '*' ? x.items : x.items.filter(v => gOf(v) === cur); return `<div id="lst" class="als">${L.slice(0, shown).map(one).join('')}${L.length > shown ? moreBtn() : ''}</div>`; };
  const put = first => { if (!first) $('lst').outerHTML = body(); fixLinks($('lst')); quranMarks($('lst')); const b = $('more'); if (b) b.onclick = () => { shown += 40; SS.set('p2-sh-all-' + id, shown); put(); }; };
  document.title = title;
  paint(topbar(title, par, aaBtn()) + `<div class="pg-h fr"><h1>${esc(title)}</h1></div>` + (gs.length > 1 ? chipsHTML([['*', 'الكل']].concat(gs), cur) : '') + body() + '<p class="empty">الجمع جهد بشري، وقد يفوت منه موضع.</p>' + (left ? (x.kinds ? '<h2 class="grp pad">آيات لم تُحسب هنا، وسبب ذلك</h2>' : '') + left : ''));
  wireChips('all-' + id, k => { cur = k; shown = 30; SS.del('p2-sh-all-' + id); put(); const c = view().querySelector('.chips'); if (scrollY > c.offsetTop) window.scrollTo(0, c.offsetTop); });
  put(true);
}

// ---------- a short film: the app before this one draws it; it plays here in a frame of its own ----------
const filmLink = (sec, id) => { const f = (M.films[sec] || []).find(x => x[2] === id); return f ? `<a class="film-b" href="#f-${sec}--${f[0]}">${I.play}<span><small>شاهد المشهد</small><b>${esc(f[1])}</b></span></a>` : ''; };
function viewFilm(sec, id) {
  const f = filmOf(sec, id), S = IX.sec[sec]; if (!f || !S) return go(S ? 'sec-' + sec : 'lib', true);
  const L = M.films[sec], i = L.indexOf(f), par = 'sec-' + sec, dark = document.documentElement.dataset.theme === 'dark';
  document.title = f[1];
  paint(topbar(f[1], par) + `<article class="doc"><a class="k" href="#${par}--films">${esc(S.t)}، المشاهد</a><h1>${esc(f[1])}</h1>
    <iframe class="film" title="${esc(f[1])}" src="/classic.html?film=1&theme=${dark ? 'dark' : 'light'}#${f[3]}" allow="web-share; clipboard-write; fullscreen"></iframe>
    ${endShare(`f-${sec}--${id}`, f[1])}
    ${f[2] ? `<h2 class="grp">اقرأ شرحه</h2><div class="list flat">${relLink(`e-${sec}--${f[2]}`, f[1], S.t)}</div>` : ''}
    ${pn(L[i - 1] && [`f-${sec}--${L[i - 1][0]}`, L[i - 1][1], 'المشهد السابق'], L[i + 1] && [`f-${sec}--${L[i + 1][0]}`, L[i + 1][1], 'المشهد التالي'])}</article>`);
}
// the frame says how tall its film is
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || typeof e.data.film !== 'number') return;
  const f = [...document.querySelectorAll('iframe.film')].find(x => x.contentWindow === e.source); if (f) f.style.height = Math.min(1600, Math.max(150, e.data.film)) + 'px';
});

// ---------- the story told aloud (the ayat in a reciter's voice), the word being said lit ----------
let AU = null;
const audioBox = () => `<button class="au" type="button" id="auB" aria-pressed="false">${I.play}<span>استمع إلى القصة</span></button>`;
function stopAudio() { if (AU) { AU.end(); AU = null; } }
async function wireAudio(slug) {
  stopAudio();
  const v = view(), btn = v.querySelector('#auB'); if (!btn) return;
  let d = null; const nar = new Audio(), rec = new Audio(); nar.preload = 'none';
  const wE = [], vE = []; v.querySelectorAll('.w[data-w]').forEach(e => (wE[e.dataset.w] = e)); v.querySelectorAll('.v[data-v]').forEach(e => (vE[e.dataset.v] = e));
  let i = -1, on = false, act = null, wi = 0, lit = null, raf = 0, dead = false;
  const light = e => { if (e === lit) return; if (lit) lit.classList.remove('now'); lit = e; if (e) { e.classList.add('now'); const r = e.getBoundingClientRect(); if (r.height && (r.top < 90 || r.bottom > innerHeight * .75) && Date.now() - hand > 4000) e.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); } };
  let hand = 0; const mark = () => { hand = Date.now(); };
  addEventListener('touchmove', mark, { passive: true }); addEventListener('wheel', mark, { passive: true });
  const face = () => { btn.setAttribute('aria-pressed', String(on)); btn.innerHTML = (on ? I.pause : I.play) + `<span>${on ? 'إيقاف' : i >= 0 ? 'متابعة' : 'استمع إلى القصة'}</span>`; };
  const tick = () => { raf = requestAnimationFrame(tick); const s = d.steps[i]; if (act !== nar || !s || !s.n) return; const t = nar.currentTime; if (s.to != null && t >= s.to) { nar.pause(); return next(); } while (d.words[wi + 1] && d.words[wi + 1][0] === s.n && d.words[wi + 1][1] <= t + .05) wi++; if (d.words[wi] && d.words[wi][0] === s.n && d.words[wi][1] <= t + .05) light(wE[wi]); };
  const step = () => {
    const s = d.steps[i]; if (!s) { i = -1; act = null; on = false; light(null); cancelAnimationFrame(raf); return face(); }
    if (s.n) { act = nar; wi = Math.max(0, d.words.findIndex(w => w[0] === s.n && w[1] >= s.from - .01)); if (!nar.src.endsWith('/' + s.n)) nar.src = 'audio/' + s.n; if (Math.abs(nar.currentTime - s.from) > .3) nar.currentTime = s.from; nar.play().catch(() => {}); }
    else { act = rec; light(vE[s.v]); rec.src = d.ayah[s.v]; rec.play().catch(() => {}); }
  };
  const next = () => { if (dead) return; i++; step(); };
  nar.onended = () => act === nar && next(); rec.onended = () => act === rec && setTimeout(() => on && next(), 350); rec.onerror = () => act === rec && setTimeout(next, 1200);
  btn.onclick = async () => {
    if (on) { on = false; act && act.pause(); cancelAnimationFrame(raf); return face(); }
    // a story read as a chat arrives in parts: the voice needs all of it on the page
    const all = document.querySelector('.sw-re .al'); if (all) all.click();
    if (!d) try { d = await getJSON(`stories/${slug}.audio.json`); } catch (e) { return toast('تعذّر تشغيل الصوت الآن.'); }
    if (dead) return;
    on = true; face(); raf = requestAnimationFrame(tick);
    if (i < 0) { i = 0; step(); } else act.play().catch(() => {});
  };
  AU = { end() { dead = true; on = false; nar.pause(); rec.pause(); nar.removeAttribute('src'); rec.removeAttribute('src'); cancelAnimationFrame(raf); light(null); removeEventListener('touchmove', mark); removeEventListener('wheel', mark); } };
}
// leaving the story stops it
addEventListener('hashchange', stopAudio); addEventListener('popstate', () => { if (AU && !document.querySelector('#auB')) stopAudio(); });

// ---------- the anonymous count: a story begun (a little way in) and read to its end ----------
function countStory(slug) {
  const v = view(), box = HOST || window, T = token(); let began = false;
  const f = () => {
    if (!T()) return box.removeEventListener('scroll', f);
    const y = HOST ? HOST.scrollTop : scrollY, end = v.querySelector('.share-b');
    if (!began && y > 300) { began = true; COUNT.ev('read', slug); }
    if (began && end && end.offsetParent && end.getBoundingClientRect().top < innerHeight) { COUNT.ev('done', slug); box.removeEventListener('scroll', f); }
  };
  box.addEventListener('scroll', f, { passive: true });
}
const endShare = (h, t) => `<button class="share-b" type="button" data-share-h="${esc(h)}" data-t="${esc(t)}">${I.share}<span>شارك</span></button>`;

// ---------- دفتر تدبّري: what the reader writes, on this device alone ----------
const NKEY = 'p2-notes';
const notes = () => jget(NKEY, []).filter(n => n && typeof n.t === 'string');
const noteBox = (h, w) => { const n = notes().find(x => x.h === h); return `<div class="box bt nb"><h3>دفتري</h3><textarea data-note="${esc(h)}" data-w="${esc(w)}" rows="3" maxlength="4000" aria-label="اكتب في دفتر تدبّري" placeholder="اكتب هنا">${esc(n ? n.t : '')}</textarea></div>`; };
function saveNote(h, w, t) {
  const l = notes(), i = l.findIndex(x => x.h === h); t = t.trim();
  if (!t) { if (i >= 0) l.splice(i, 1); } else if (i >= 0) Object.assign(l[i], { t, at: Date.now() }); else l.unshift({ id: 'n' + Date.now().toString(36), t, at: Date.now(), h, w });
  jset(NKEY, l);
}
let noteT = 0;
document.addEventListener('input', e => { const a = e.target.closest('[data-note]'); if (!a) return; grow1(a); clearTimeout(noteT); noteT = setTimeout(() => saveNote(a.dataset.note, a.dataset.w, a.value), 350); });
document.addEventListener('focusout', e => { const a = e.target.closest && e.target.closest('[data-note]'); if (a) { clearTimeout(noteT); saveNote(a.dataset.note, a.dataset.w, a.value); } });
const grow1 = a => { a.style.height = 'auto'; a.style.height = a.scrollHeight + 2 + 'px'; };
const dateAR = t => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(t)); } catch (e) { return ''; } };
function viewDaftar() {
  const L = notes().sort((a, b) => b.at - a.at);
  document.title = 'دفتر تدبّري';
  paint(topbar('دفتر تدبّري', 'me') + `<div class="pg-h fr"><h1>دفتر تدبّري</h1></div>
    <form class="nb-f" id="nbF"><textarea id="nbT" rows="3" maxlength="4000" aria-label="اكتب في دفتر تدبّري" placeholder="اكتب هنا"></textarea><button class="btn" type="submit">احفظ</button></form>
    ${L.map(n => `<div class="sv nt"><div><span class="kk">${esc([n.w, n.at && dateAR(n.at)].filter(Boolean).join('، '))}</span><p>${esc(n.t).replace(/\n/g, '<br>')}</p>${n.h && isRoute(n.h) && !isOff(n.h) ? `<a class="nt-go" href="#${esc(n.h)}">افتح موضعها${I.chev}</a>` : ''}</div><button type="button" data-n="${esc(n.id)}" aria-label="احذفها من دفتري">${I.x}</button></div>`).join('')}
    ${L.length ? '<button class="more" type="button" id="nbD">نزّل دفتري</button>' : ''}`);
  const v = view(), ta = $('nbT'); ta.oninput = () => grow1(ta);
  $('nbF').onsubmit = e => { e.preventDefault(); const t = ta.value.trim(); if (!t) return ta.focus(); jset(NKEY, [{ id: 'n' + Date.now().toString(36), t, at: Date.now() }].concat(notes())); toast('حُفظت في دفترك.'); viewDaftar(); };
  v.querySelectorAll('[data-n]').forEach(b => { let armed = 0; b.onclick = () => { if (!armed) { armed = 1; b.classList.add('arm'); b.textContent = 'احذف'; setTimeout(() => { if (b.isConnected) { armed = 0; b.classList.remove('arm'); b.innerHTML = I.x; } }, 3000); return; } jset(NKEY, notes().filter(n => n.id !== b.dataset.n)); toast('حُذفت من دفترك.'); viewDaftar(); }; });
  if ($('nbD')) $('nbD').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + 'دفتر تدبّري\n\n' + L.map(n => [n.w, n.at && dateAR(n.at)].filter(Boolean).join('، ') + '\n' + n.t).join('\n\n')], { type: 'text/plain;charset=utf-8' }));
    a.download = 'دفتر-تدبري.txt'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
}

// ---------- «تواصل معنا» ----------
const KINDS = [['note', 'ملاحظة على المحتوى'], ['error', 'خطأ في آية أو معلومة'], ['idea', 'فكرة أو اقتراح'], ['other', 'شيء آخر']];
function contactForm(doc) {
  const t0 = Date.now(), f = document.createElement('form'); f.className = 'cf'; f.noValidate = true;
  f.innerHTML = `<fieldset><legend>نوع الرسالة</legend><div class="cf-k">${KINDS.map(([k, t], i) => `<label class="chip"><input type="radio" name="kind" value="${k}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div></fieldset>
    <label>رسالتك<textarea name="text" rows="6" maxlength="4000" required></textarea></label>
    <label>اسمك (اختياري)<input name="name" maxlength="80" autocomplete="name"></label>
    <label>بريدك (اختياري)<input name="email" type="email" dir="ltr" maxlength="200" autocomplete="email" inputmode="email"></label>
    <input name="website" class="cf-h" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="cf-e" role="alert" hidden></p><button class="btn" type="submit">أرسل</button><p class="meta">بإرسالك توافق على <a href="#site-privacy">سياسة الخصوصية</a>.</p>`;
  doc.append(f);
  const err = t => { const e = f.querySelector('.cf-e'); e.textContent = t; e.hidden = !t; };
  f.onsubmit = async e => {
    e.preventDefault(); err('');
    const D = new FormData(f), b = f.querySelector('.btn'), text = String(D.get('text')).trim();
    if (text.length < 5) { err('الرسالة قصيرة، اكتب لنا أكثر قليلًا.'); return f.elements.text.focus(); }
    b.disabled = true; b.textContent = 'لحظة…';
    let r = null; try { const q = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: D.get('kind'), text, name: D.get('name'), email: String(D.get('email')).trim(), website: D.get('website'), page: 'contact', lang: 'ar', ms: Math.max(2500, Date.now() - t0) }) }); r = await q.json(); } catch (x) {}
    if (!f.isConnected) return;
    if (r && r.ok) { f.outerHTML = '<div class="go-m" role="status"><span><b>وصلتنا رسالتك، شكرًا لك.</b></span></div>'; return; }
    b.disabled = false; b.textContent = 'أرسل';
    err({ wait: 'أرسلت رسائل كثيرة، حاول بعد ساعة.', email: 'تأكد من كتابة البريد.', text: 'الرسالة قصيرة، اكتب لنا أكثر قليلًا.' }[r && r.error] || 'تعذّر الإرسال الآن. تحقّق من الاتصال وحاول مرة أخرى.');
  };
}

// ---------- the control panel's one line, on the library's first screen and in the mushaf's index (never on the page) ----------
function bannerHTML() {
  const b = CFG.banner, text = b && b.on && String(b.text || '').trim(); if (!text || LS.get('qisas-banner-off') === String(b.id || '')) return '';
  const raw = String(b.link || ''), to = /^#/.test(raw) ? mapLive(raw.slice(1)) : '', url = /^https:\/\/[^\s"]+$/i.test(raw) ? raw : to && !isOff(to) ? '#' + to : '', lt = String(b.linkText || '').trim();
  return `<div class="site-b ${['calm', 'warn'].includes(b.tone) ? b.tone : 'news'}"><p>${esc(text)}${url && lt ? ` <a href="${esc(url)}"${url[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${esc(lt)}</a>` : ''}</p><button type="button" class="ib" data-ban="${esc(b.id || '')}" aria-label="إغلاق">${I.x}</button></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ban]'); if (b) { LS.set('qisas-banner-off', b.dataset.ban); b.parentNode.remove(); } });

// ---------- the explanations the editor adds to a story from inside the app (the server's /api/notes) ----------
// each finds its words again by what comes before and after them; a copy stays on the device for reading offline
let NOTES = arr((jget('qisas-notes', null) || {}).notes), notesAt = 0;
async function storyNotes(slug) {
  if (Date.now() - notesAt > 60000) {
    notesAt = Date.now();
    try { const r = await fetch('/api/notes', { cache: 'no-store' }), d = r.ok ? await r.json() : null; if (d && Array.isArray(d.notes)) { NOTES = arr(d.notes); jset('qisas-notes', { v: d.v || 0, notes: d.notes }); } } catch (e) { /* offline */ }
  }
  const body = curH === 's-' + slug && view().querySelector('.doc>.prose'); if (!body || body.querySelector('.g.n')) return;
  for (const n of NOTES) if (n.slug === slug && !n.gid && n.quote) {
    const T = [], tw = document.createTreeWalker(body, NodeFilter.SHOW_TEXT); let all = '', best = -1, top = -1;
    for (let t; (t = tw.nextNode());) { T.push([t, all.length]); all += t.data; }
    const pre = n.prefix || '', suf = n.suffix || '';
    for (let i = all.indexOf(n.quote); i >= 0; i = all.indexOf(n.quote, i + 1)) {
      let k = 0, j = 0; while (k < pre.length && all[i - 1 - k] === pre[pre.length - 1 - k]) k++; while (j < suf.length && all[i + n.quote.length + j] === suf[j]) j++;
      if (k + j > top) { top = k + j; best = i; }
    }
    if (best < 0) continue;
    const end = best + n.quote.length; let first = true;
    for (const [t0, s] of T) {
      const e = s + t0.data.length; if (e <= best || s >= end || t0.parentNode === body || !t0.data.trim()) continue;
      let t = t0; if (best > s) t = t.splitText(best - s); if (end < e) t.splitText(end - Math.max(best, s));
      const sp = document.createElement('span'); sp.className = 'g n'; sp.dataset.n = n.id; if (first) { sp.tabIndex = 0; sp.setAttribute('role', 'button'); first = false; }
      t.replaceWith(sp); sp.append(t);
    }
  }
}

// ---------- the meaning of a word marked inside a story ----------
let glO = null, glAt = 0;
function closeGl(back) { const g = $('gl'); if (g.hidden) return; g.hidden = true; if (back && glO && glO.isConnected) glO.focus({ preventScroll: true }); glO = null; }
function openGl(el) {
  const N = el.dataset.n && NOTES.find(n => n.id === el.dataset.n), own = !N && NOTES.find(n => n.gid === el.dataset.g), m0 = M.gloss[el.dataset.g];
  const m = N ? { w: N.quote, g: N.text, q: '', from: N.src } : own ? { w: own.quote || (m0 || {}).w || '', g: own.text, q: '', from: own.src } : m0; if (!m) return;
  const g = $('gl'); glO = el; glAt = performance.now();
  g.innerHTML = `<b>${esc(m.w)}</b><p>${inline(m.g)}</p>${m.q ? `<p class="q">${esc(m.s || '')}: «${esc(m.q)}»</p>` : m.from ? `<p class="q">${esc(m.from)}</p>` : ''}`;
  g.hidden = false;
  const r = el.getBoundingClientRect(), w = g.offsetWidth, h = g.offsetHeight;
  g.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
  g.style.top = (r.bottom + h + 16 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - h - 8)) + 'px';
  g.focus({ preventScroll: true });
}
document.addEventListener('click', e => { const g = e.target.closest('.g[data-g],.g[data-n]'); if (g) { e.preventDefault(); if (glO === g) closeGl(true); else openGl(g); } else if (!e.target.closest('#gl')) closeGl(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('gl').hidden) { e.stopPropagation(); closeGl(true); } } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.g[data-g],.g[data-n]')) { e.preventDefault(); openGl(e.target); } }, true);
// (the end of a scroll already under way when the word was touched does not close it)
addEventListener('scroll', () => { if (performance.now() - glAt > 300) closeGl(); }, { passive: true, capture: true });
addEventListener('hashchange', () => closeGl());

// ---------- keeping the app on the phone ----------
let askIn = null;
const iOS = /iP(?:hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const canInstall = () => !(matchMedia('(display-mode: standalone)').matches || navigator.standalone) && !!(askIn || iOS);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); askIn = e; });
addEventListener('appinstalled', () => { askIn = null; COUNT.ev('install', 'app'); });
async function install() {
  if (askIn) { const p = askIn; askIn = null; try { await p.prompt(); } catch (e) {} return; }
  const s = openSheet(`<div class="sh-h"><h2>أضف التطبيق إلى الشاشة الرئيسية</h2><button class="ib" type="button" data-x aria-label="إغلاق">${I.x}</button></div><div class="sh-b"><ol class="ins"><li>اضغط زر المشاركة في المتصفح ${I.share}</li><li>اختر «إضافة إلى الشاشة الرئيسية»</li></ol></div>`, { label: 'أضف التطبيق إلى الشاشة الرئيسية' });
  s.querySelector('[data-x]').onclick = () => closeSheet();
}

on(/^wr--(.+)$/, m => viewRoot(m[1]));
on(/^wf--([a-z0-9-]+)$/, m => viewFuruq(m[1]));
on(/^wm--([a-z0-9-]+)$/, m => viewWMap(m[1]));
on(/^all-([a-z]+)(?:--([a-z0-9-]+))?$/, m => viewAll(m[1], m[2]));
on(/^f-([a-z]+)--([a-z0-9-]+)$/, m => viewFilm(m[1], m[2]));
on(/^daftar$/, viewDaftar);
on(/^today$/, async () => { paint(topbar('تدبّر يومي', 'sec-tadabbur') + loading()); const T = token(); try { const x = await todayItem(); if (T()) go(x.h, true); } catch (e) { if (T()) go('sec-tadabbur', true); } });
