// Everything written besides the page's own explanation: the topics and their lists, the entries, the stories, the
// settings, the search. Each is one screen, drawn in the mushaf's window (mushaf.js, the layer).
'use strict';
const SHELVES = [
  { k: 'qisas', t: 'قصص', ids: ['stories', 'prophets', 'sira', 'people', 'animals', 'places', 'names', 'kids'] },
  { k: 'qalb', t: 'لقلبك', ids: ['tadabbur', 'mawqif', 'duas', 'khatma'] },
  { k: 'rabb', t: 'اعرف ربك', ids: ['asma', 'wuud', 'fadl', 'qadfaalt', 'akhira'] },
  { k: 'maani', t: 'معاني وأسرار', ids: ['lataif', 'wonders', 'mathal', 'sawa', 'khawatim', 'ijaz', 'words', 'gharib'] },
  { k: 'asila', t: 'أسئلة ومواضيع', ids: ['asila', 'limadha', 'shubuhat', 'mawdui', 'insan', 'khutuwat', 'akhlaq', 'teacher'] },
  { k: 'ulum', t: 'علوم القرآن', ids: null },
];
const shelfIds = sh => (sh.ids || M.secs.filter(s => s.ulum).map(s => s.id)).filter(id => IX.sec[id]);
// the control panel's order, when it has set one: its doors are the app before this one's (يومك, أسرار…), each the group that
// holds the same things now; a group left with nothing open goes
function arrangeShelves() {
  const at = (L, k) => { const i = L.indexOf(k); return i < 0 ? 1e6 : i; };
  const D = (Array.isArray(CFG.doors) ? CFG.doors : []).map(d => OLD_DOOR[d] || d), O = Array.isArray(CFG.order) ? CFG.order : [];
  if (D.length) SHELVES.sort((a, b) => at(D, a.k) - at(D, b.k));
  if (O.length) SHELVES.forEach(s => { if (s.ids) s.ids.sort((a, b) => at(O, a) - at(O, b)); });
  for (let i = SHELVES.length - 1; i >= 0; i--) if (!shelfIds(SHELVES[i]).length) SHELVES.splice(i, 1);
}
// two places still open in the app before this one, when the control panel has them on
const LIVE_SEC = { kids: '/classic.html#kids', teacher: '/classic.html#teacher' };
const secHref = id => LIVE_SEC[id] || '#sec-' + id;
const loading = () => `<p class="empty" role="status">لحظة…</p>`;
const HARAKAT = /[\u064B-\u0652]/g;
const inline = t => esc(String(t || '').trim()).replace(/«([^«»]{2,500})»/g, (m, x) => (x.match(HARAKAT) || []).length >= 3 ? `<span class="qv">«${x}»</span>` : m).replace(/\n/g, '<br>');
const richText = b => String(b || '').split(/\n{2,}/).map(p => p.trim() ? `<p>${inline(p)}</p>` : '').join('');
const firstHead = html => { const m = /<h[23][^>]*>([\s\S]*?)<\/h[23]>/.exec(html || ''); return m ? m[1].replace(/<[^>]+>/g, '').trim() : ''; };

// «السابق / التالي» at the end of anything read in order
const pn = (p, n) => p || n ? `<nav class="pn" aria-label="التنقل">${p ? `<a class="p" href="#${p[0]}">${I.back}<span><small>${p[2]}</small><b>${esc(p[1])}</b></span></a>` : '<span></span>'}${n ? `<a class="n" href="#${n[0]}"><span><small>${n[2]}</small><b>${esc(n[1])}</b></span>${I.chev}</a>` : '<span></span>'}</nav>` : '';
const fail = title => { paint(topbar(title) + failHTML()); };
const titleOf = it => it.t || (it.w ? `«${it.w}»` : '') || it.id;
const ref1 = it => { const v = (Array.isArray(it.v) ? it.v : []).find(x => x && typeof x === 'object' && x.s); return v ? refText(v.s, v.a) : it.s && it.a ? refText(it.s, it.a) : ''; };
// a row of a list
const row = (h, t, o = {}) => `<a class="it" href="#${h}">${o.img ? `<img class="th" src="${o.img}" alt="" loading="lazy">` : ''}<span class="tx"><b>${esc(t)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ''}${o.rf ? `<span class="rf">${esc(o.rf)}</span>` : ''}</span>${I.chev}</a>`;
// chips that filter a list in place; the entry keeps the choice, so «back» comes back to the same list
const chipsHTML = (list, cur) => `<div class="chips" role="group" aria-label="تصفية">${list.map(([k, t]) => `<button class="chip" type="button" data-c="${esc(k)}" aria-pressed="${k === cur}">${esc(t)}</button>`).join('')}</div>`;
function wireChips(base, onPick) {
  const bs = [...view().querySelectorAll('.chips [data-c]')];
  bs.forEach(b => (b.onclick = () => {
    bs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const k = b.dataset.c;
    replaceH(k === '*' || !/^[a-z0-9-]+$/.test(k) ? base : `${base}--${k}`);
    onPick(k);
  }));
  const on = bs.find(b => b.getAttribute('aria-pressed') === 'true');
  if (on && on.dataset.c !== '*') { const c = on.parentNode; c.scrollLeft = on.offsetLeft - c.clientWidth / 2 + on.offsetWidth / 2; }
}
// ---------- a section's list ----------
// opened before on this device
const wasSeen = h => jget('p2-seen', []).some(x => x.h === h);
const SPARTS = [['a', 'الفاتحة إلى التوبة', 1, 9], ['b', 'يونس إلى الفرقان', 10, 25], ['c', 'الشعراء إلى الحجرات', 26, 49], ['d', 'ق إلى الناس', 50, 114]];
const FROM_META = {
  stories: () => ({ groups: SPARTS.map(p => [p[0], p[1]]), items: M.surahs.filter(s => IX.storiesOf[s.n]).map(s => {
    const st = IX.storiesOf[s.n], ks = st.map(x => 's-' + x.slug), last = jget('p2-seen', []).find(x => ks.includes(x.h));
    // a story of several episodes opens at the one read last
    return { h: last ? last.h : ks[0], t: s.name, m: st.length > 1 ? nn(st.length, 'halqa') : nn(st[0].min, 'daqiqa'), img: cover(s.n), g: SPARTS.find(p => s.n >= p[2] && s.n <= p[3])[0] };
  }) }),
  prophets: () => ({ groups: [], items: M.prophets.slice().sort((a, b) => a.order - b.order).map(p => ({ h: 'p--' + p.id, t: p.name, m: nn(p.parts, 'halqa'), img: cover('p-' + p.id) })) }),
  tadabbur: () => ({ groups: M.journeys.map(j => [j.id, j.name]), items: M.journeys.flatMap(j => j.days.map((d, i) => ({ h: `t--${j.id}--${i + 1}`, t: d[0], m: refText(d[1], d[2]), g: j.id, img: i ? null : cover('j-' + j.id) }))) }),
  wonders: () => ({ groups: M.wonderCats.map(c => [c.id, c.short || c.name]), items: M.wonders.map(w => ({ h: 'w--' + w[0], t: w[2], m: (M.wonderCats.find(c => c.id === w[1]) || {}).short || '', g: w[1] })) }),
};
async function model(id) {
  let o;
  if (FROM_META[id]) o = FROM_META[id]();
  else if (id === 'lataif') {
    const rows = await getJSON('lataif/index.json'), ty = M.lataifTypes;
    o = { groups: ty.map(t => [t.k, t.t]), items: rows.map(r => ({ h: 'l--' + r[0], t: r[5], m: refText(r[1], r[2]), g: ty[r[4]] && ty[r[4]].k })) };
  } else if (id === 'words') o = await wordsModel();
  else {
    const d = await secList(id), G = {}; (d.groups || []).forEach(g => (G[g[0]] = g[1]));
    o = { groups: (d.groups || []).map(g => [g[0], g[1]]), items: d.items.map(it => ({ h: `e-${id}--${it.id}`, t: titleOf(it), m: ref1(it) || G[it.g] || '', g: it.g })) };
  }
  // its short films, a group of their own
  if (M.films[id]) { o.groups.push(['films', 'المشاهد']); o.items = o.items.concat(M.films[id].map(f => ({ h: `f-${id}--${f[0]}`, t: f[1], g: 'films', film: 1 }))); }
  o.groups = o.groups.filter(g => o.items.some(it => it.g === g[0]));
  return o;
}
// today's one of the year's days of tadabbur
async function todayItem() {
  const days = await getJSON('front/days.json'), now = new Date(), doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5), d = days[(doy - 1 + days.length) % days.length];
  return `t--${d[0]}--${d[1] + 1}`;
}
const moreBtn = () => '<button class="more" type="button" id="more">المزيد</button>';
async function viewSec(id, g) {
  const S = IX.sec[id]; if (!S || id === 'ulum') return go(S ? 'shelf-ulum' : 'lib', true);
  if (LIVE_SEC[id]) return location.replace(LIVE_SEC[id]);
  const T = token(); document.title = S.t;
  if (S.soon) return paint(topbar(S.t) + `<p class="empty">${esc(soonText(id))}</p>`);
  if (!FROM_META[id]) paint(topbar(S.t) + loading());
  let o; try { o = await model(id); } catch (e) { if (T()) fail(S.t); return; }
  if (!T()) return;
  let cur = o.groups.some(x => x[0] === g) ? g : '*', shown = lastNavBack ? +SS.get('p2-sh-' + id) || 40 : 40;
  const body = () => { const L = o.items.filter(it => cur === '*' ? !it.dup : it.g === cur); return `<div id="lst" class="list">${L.slice(0, shown).map(it => row(it.h, it.t, { rf: it.m, img: it.img })).join('')}${L.length > shown ? moreBtn() : ''}</div>`; };
  const wire = () => { const b = $('more'); if (b) b.onclick = () => { shown += 60; SS.set('p2-sh-' + id, shown); $('lst').outerHTML = body(); wire(); }; };
  const more = [id === 'prophets' && ['pduas', 'أدعية الأنبياء'], id === 'tadabbur' && ['today', 'تدبّر اليوم'], M.all[id] && ['all-' + id, 'كل المواضع في المصحف']].filter(Boolean);
  paint(topbar(S.t) + (o.groups.length > 1 ? chipsHTML([['*', 'الكل']].concat(o.groups), cur) : '') + more.map(([h, t]) => `<a class="sec-all" href="#${h}"><span>${t}</span>${I.chev}</a>`).join('') + body() + (id === 'prophets' ? '<p class="empty">الترتيب تقريبي، على المشهور عند أهل العلم.</p>' : ''));
  if (!lastNavBack) SS.del('p2-sh-' + id);
  wireChips('sec-' + id, k => { cur = k; shown = 40; SS.del('p2-sh-' + id); $('lst').outerHTML = body(); wire(); toChips(); });
  wire();
}
// ---------- an entry ----------
const verseBlock = (s, a, q, html) => `<div class="vs" data-s="${s}" data-a="${esc(a)}"><q>${html || esc(q)}</q><div class="vr"><a href="${ayahHref(s, a)}">${refText(s, a)}</a></div></div>`;
const verses = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object' && x.s && x.q).map(x => verseBlock(x.s, x.a, x.q)).join('');
// an entry opened from an ayah: its verse is marked and brought into view
const inRange = (ra, a) => { const m = /^(\d+)(?:-(\d+))?/.exec(String(ra)); return !!m && a >= +m[1] && a <= +(m[2] || m[1]); };
function markAt(s, a) {
  if (!s || !a || lastNavBack) return;
  const v = view();
  let el = [...v.querySelectorAll('.vs[data-s]')].find(x => +x.dataset.s === s && inRange(x.dataset.a, a));
  if (!el) { const r = [...v.querySelectorAll('[data-r]')].find(x => { const [ss, aa] = String(x.dataset.r).split(':'); return +ss === s && inRange(aa, a); }); if (r) el = r.closest('p') || r; }
  if (!el) return;
  el.classList.add('at');
  requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }));
}
const TOP = [['wd', 'الكلمة'], ['names', 'من أسمائها'], ['tr', 'الصفة'], ['feel', 'الشعور'], ['qawl', 'السؤال كما يُقال'], ['scene', 'المشهد'], ['who', 'من دعا به'], ['when', 'متى'], ['known', 'كيف ذكرهم القرآن'], ['where', 'المكان'], ['animal', 'الحيوان'], ['role', 'الدور'], ['nm', 'الاسم'], ['mean', 'المعنى'], ['shart', 'الشرط'], ['wad', 'الوعد'], ['amal', 'العمل'], ['ajr', 'الأجر'], ['trait', 'الصفة'], ['dhidd', 'وضدها'], ['mir', 'متى تشعر بها؟'], ['book', 'الكتاب'], ['kind', 'نوع الكتاب'], ['died', 'الوفاة']];
const BOTTOM = [['athar', 'أثره عليك'], ['do', 'كيف تطبّقها'], ['ilaj', 'العلاج'], ['alan', 'اليوم'], ['mawqif', 'موقف'], ['imsak', 'أمسك نفسك'], ['ghayrak', 'وغيرك'], ['sual', 'سؤال لك'], ['think', 'فكّر'], ['you', 'وأنت؟'], ['fakkir', 'فكّر'], ['jawab', 'الجواب باختصار'], ['ant', 'وأنت تقرأ'], ['ulama', 'قال العلماء'], ['adab', 'متى تستعمله'], ['tard', 'الفرق'], ['words', 'الكلمات'], ['qarn', 'الشيطان والنفس'], ['swap', 'لو بدّلت الكلمة'], ['jadwal', 'الصورة ومعناها'], ['kamin', 'مثل كامن'], ['miqyas', 'بالأرقام'], ['takhayyal', 'تخيّل'], ['qr', 'القراءات'], ['faces', 'وجوه الكلمة'], ['steps', 'الخطوات'], ['rasm', 'في الرسم'], ['cut', 'أين تقف؟'], ['end', 'الخاتمة'], ['kan', 'كان'], ['sar', 'صار'], ['scale', 'من الأدنى إلى الأعلى'], ['tip', 'نصيحة'], ['pair', 'الآيتان'], ['ask', 'السؤال'], ['dua', 'دعاء'], ['phrase', 'العبارة'], ['lens', 'كلام كل تفسير']];
// the same key means something else in a few sections
const LBL = { 'duas.when': 'متى تدعو به', 'wuud.who': 'لمن هذا الوعد', 'asma.pair': 'يأتي في القرآن كثيرًا مع', 'qadfaalt.amal': 'وأنت؟', 'wuud.amal': 'جرّب اليوم', 'awla.scale': 'المنطوق والمسكوت عنه' };
const labelOf = (sec, k, l, it) => k === 'role' && it.g === 'khuluq' ? 'الخُلُق' : LBL[sec + '.' + k] || l;
// how sure a point is, in its section's own words: it stands under the title, where the reader sees it before the point itself
const CERT = { thabit: 'موقعه معروف', taqribi: 'موقعه تقريبي', khilaf: 'مختلف في موقعه' };
const sure = (sec, it, lb) => sec === 'sawa' ? (lb.daraja || {})[it.daraja] : sec === 'limadha' ? (lb.grade || {})[it.grade] : sec === 'places' ? CERT[it.cert]
  : sec === 'shubuhat' && Array.isArray(it.who) ? 'يطرحها غالبًا: ' + it.who.map(w => (lb.who || {})[w]).filter(Boolean).join('، ') : '';
// an entry's codes put into words, and the few things a section says by leaving a field empty
function worded(sec, it, lb) {
  const o = { ...it };
  if (sec === 'shubuhat') delete o.who;
  if (sec === 'wuud' && !o.shart) o.shart = 'من فضل الله، بلا شرط';
  if (o.trait) o.trait = (lb.trait || {})[o.trait] || '';
  if (sec === 'sira' && (lb.place || {})[o.place]) o.where = lb.place[o.place];
  if (sec === 'qadfaalt' && typeof o.amal === 'string') o.amal = o.amal.replace(/^وأنت؟\s*/, ''); // (the box says it)
  for (const k of ['kan', 'sar']) if (o[k] && o[k].tag) o[k] = { ...o[k], tag: (lb.tag || {})[o[k].tag] || '' };
  return o;
}
// two ayat that differ in a word or two (المتشابه): the words that differ are marked in both
const bareW = t => String(t).replace(/[ً-ْٰۡ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
function diffMarks(a, b, da = '', db = '') {
  const A = a.split(' '), B = b.split(' '), x = A.map(bareW), y = B.map(bareW), L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const okA = new Set(), okB = new Set(); let i = 0, j = 0;
  while (i < A.length && j < B.length) { if (x[i] === y[j]) { okA.add(i++); okB.add(j++); } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  // a quote cut shorter is not a difference: only between the first and the last word they share, and what the entry itself names
  const out = (W, ok, s) => { const t = W.join(' '), at = s ? t.indexOf(s) : -1, f = at < 0 ? -1 : t.slice(0, at).split(' ').length - 1, l = at < 0 ? -1 : f + s.split(' ').length - 1, m = [...ok], lo = Math.min(...m), hi = Math.max(...m);
    return W.map((w, k) => (!ok.has(k) && k > lo && k < hi) || (k >= f && k <= l && f >= 0) ? `<mark>${esc(w)}</mark>` : esc(w)).join(' '); };
  return [out(A, okA, da), out(B, okB, db)];
}
// an ayah, a word or a saying with everything written about it: nothing in the entry is left out
const srcLine = x => x && (x.n || x.q) ? `<br><small class="rf2">${esc(x.n || '')}${x.k ? '، ' + esc(x.k) : ''}${x.q ? `: «${esc(x.q)}»` : ''}</small>` : '';
function objLine(o) {
  const used = new Set(['s', 'a', 'q', 'src']), take = k => { if (!o[k] || typeof o[k] !== 'string' || used.has(k)) return ''; used.add(k); return o[k]; };
  const more = () => Object.keys(o).filter(k => !used.has(k)).flatMap(k => Array.isArray(o[k]) ? o[k] : [o[k]]).filter(x => typeof x === 'string' && /[\u0621-\u064A]/.test(x)).map(inline).join('<br>');
  if (o.q && o.s) { const h = take('t') || take('w'), m = take('m'), dd = take('d'), b = [m && (dd ? `<b>${inline(m)}</b>` : inline(m)), dd && inline(dd)].filter(Boolean).join('<br>'), r = more(); return `${h ? `<b>${inline(h)}</b><br>` : ''}<span class="qv">${esc(o.q)}</span> <small class="rf2">(${refText(o.s, o.a)})</small>${b ? '<br>' + b : ''}${r ? '<br>' + r : ''}${srcLine(o.src)}`; }
  const k = ['w', 'who', 'at', 'n', 'ref', 'from'].map(take).find(Boolean) || (o.t && (o.m || o.d) ? take('t') : ''), v = ['m', 'd', 'im', 'to'].map(take).filter(Boolean).concat(take('t') || []), r = more();
  return `${k ? `<b>${inline(k)}</b>` : ''}${k && v.length ? '<br>' : ''}${v.map(inline).join('<br>')}${r ? (k || v.length ? '<br>' : '') + r : ''}${o.q && typeof o.q === 'string' ? `<br>«${inline(o.q)}»` : ''}${srcLine(o.src)}`;
}
// the shapes a few sections have of their own
const SCALE = { awla: ['المذكور في الآية', 'المسكوت عنه، وهو أولى بالحكم', 'من باب أولى'], musawi: ['المذكور في الآية', 'المسكوت عنه، وهو مثله تمامًا', 'بالمساواة'], qayd: ['قيد في الآية', 'ما لا يُخرجه القيد من الحكم', 'ليس للقيد مفهوم'] };
const side = o => o && o.t ? `<p class="c"><b>${inline(o.t)}</b></p><p>${inline(o.d)}</p>${o.tag ? `<p class="c"><small class="rf2">${esc(o.tag)}</small></p>` : ''}` : '';
const OWN = {
  qarn: L => `<table class="t3"><tr><th></th><th>الشيطان</th><th>النفس</th></tr>${L.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table>`,
  swap: o => `<p class="qv c">${esc(o.q).replace(esc(o.w), `<mark>${esc(o.w)}</mark>`)}</p><p class="c"><small class="rf2">${refText(o.s, o.a)}</small></p><p class="c"><b>${esc(o.w)}</b> ← <b>${esc(o.to)}</b></p><p>${inline(o.why)}</p>`,
  qr: L => `<ul>${L.map(r => `<li><b class="qv">${esc(r.t)}</b><br><small class="rf2">${esc(r.who)}</small><br>${inline(r.m)}${r.rt ? `<br><span class="qv qf">${esc(r.rt)}</span>${r.rn ? ` <small class="rf2">(${esc(r.rn)})</small>` : ''}` : ''}</li>`).join('')}</ul>`,
  end: o => o.lead ? `<p class="qv c">${esc(o.lead)} <mark>${esc(o.end)}</mark></p><p class="c"><small class="rf2">${refText(o.s, o.a)}</small></p>` : '',
  pair: o => o.t && o.m && o.m.q ? `<p class="c"><b>آية تحتاج إلى تأمل</b></p>${verseBlock(o.t.s, o.t.a, o.t.q)}<p class="c"><b>الآية الواضحة التي تبيّنها</b></p>${verseBlock(o.m.s, o.m.a, o.m.q)}` : '',
  // the Quran names one thing: another is more entitled to its ruling, or equal to it, or the wording does not let it out
  scale: o => { const [a, b, k] = SCALE[o.k] || SCALE.awla; return `<table class="t3 two"><tr><th>${a}</th><th>${b}</th></tr><tr><td>${inline(o.from)}</td><td>${inline(o.to)}</td></tr></table><p class="c"><b>${k}</b></p>`; },
  miqyas: L => `<ul>${L.map(m => `<li><b>${esc(m.n)}</b><br>${esc(m.t)}</li>`).join('')}</ul><p><small class="rf2">هذه أرقام الشيء الدنيوي الذي جاء في الحديث. أما الأجر نفسه فغيب، نؤمن به كما أخبر النبي صلى الله عليه وسلم، ولا نعطيه رقمًا.</small></p>`,
  kan: o => side(o), sar: o => side(o),
  lens: L => `<ul>${L.map(x => `<li><b>${esc(x.n)}</b><br>«${esc(x.q)}»<br>${inline(x.say)}</li>`).join('')}</ul>`,
  kamin: o => `<p class="c"><b>«${esc(o.m)}»</b></p><p>${esc(o.n)}${o.p ? '، ' + AR(o.p) : ''}: «${esc(o.q)}»</p>`,
};
function field(label, v, cls = '', key = '') {
  if (v && OWN[key]) { const b = OWN[key](v); if (b) return `<div class="box${cls}"><h3>${label}</h3>${b}</div>`; }
  if (Array.isArray(v)) v = v.filter(x => !(typeof x === 'string' && /^[a-z0-9-]+$/.test(x))); // codes the live app keeps for itself
  if (v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'string' && /^[a-z0-9-]*[a-z][a-z0-9-]*$/.test(v))) return '';
  let body;
  if (typeof v === 'string' || typeof v === 'number') body = `<p${String(v).length < 36 ? ' class="c"' : ''}>${inline(String(v))}</p>`; // a few words sit in the middle of their box
  else if (Array.isArray(v)) {
    if (v.every(x => typeof x === 'string')) body = v.length === 1 ? `<p>${inline(v[0])}</p>` : `<ul>${v.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`;
    else if (v.every(Array.isArray)) body = `<table>${v.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    else if (v.every(x => x && typeof x === 'object' && x.q && x.s && !x.m && !x.d && !x.t)) return `<div class="box${cls}"><h3>${label}</h3>${verses(v)}</div>`;
    else body = `<ul>${v.filter(x => x && typeof x === 'object').map(o => `<li>${objLine(o)}</li>`).join('')}</ul>`;
  } else if (typeof v === 'object') {
    if (v.t && v.m && v.t.q) body = `<ul><li>${objLine(v.t)}</li><li>${objLine(v.m)}</li></ul>`;
    else if (v.stops) body = `<p>${objLine(v)}</p><ul>${v.stops.map(x => `<li><b>${inline(x.at)}</b> ${x.ok ? '✓' : '✗'}<br>${inline(x.m)}</li>`).join('')}</ul>`;
    else body = `<p>${objLine(v)}</p>`;
  }
  return body ? `<div class="box${cls}"><h3>${label}</h3>${body}</div>` : '';
}
function sources(src, hd) {
  const a = (src || []).filter(x => x && (x.n || x.q)), b = (hd || []).filter(x => x && (x.n || x.q));
  if (!a.length && !b.length) return '';
  return `<details class="src"><summary>المصادر</summary><ol>${a.concat(b).map(x => `<li><b>${esc(x.n || '')}${x.k ? '، ' + esc(x.k) : ''}${x.g ? '، ' + esc(x.g) : ''}</b>${x.q ? `: «${esc(x.q)}»` : ''}</li>`).join('')}</ol></details>`;
}
const meaning = it => `<div class="box"><h3>معنى «${esc(it.w)}»</h3><p class="c">${esc(it.r || '')}</p></div><div class="prose">${richText(it.d)}</div>`;
async function viewEntry(sec, id, s, a) {
  const S = IX.sec[sec]; if (!S) return go('lib', true);
  const T = token(), par = 'sec-' + sec;
  paint(topbar(S.t) + loading());
  let d, it;
  try {
    d = await secList(sec);
    const li = d.items.find(x => String(x.id) === id);
    if (!li) { if (T()) go(par, true); return; }
    it = await secItem(sec, li);
    if (!it) throw new Error('missing ' + id);
  } catch (e) { if (T()) fail(S.t); return; }
  if (!T()) return;
  const i = d.items.findIndex(x => String(x.id) === id), pv = d.items[i - 1], nx = d.items[i + 1];
  const grp = (d.groups || []).find(g => g[0] === it.g), title = titleOf(it), h = `e-${sec}--${id}`;
  if (it.t && it.w && typeof it.w === 'string' && sec === 'wujuh') it.wd = it.w;
  const lb = d.lb || {}, w = worded(sec, it, lb), box = cls => ([k, l]) => field(labelOf(sec, k, l, it), w[k], cls, k);
  const top = TOP.map(box('')).join(''), bottom = BOTTOM.map(box(' bt')).join(''), how = sure(sec, it, lb);
  const pair = sec === 'mutashabih' && Array.isArray(it.v) && it.v.length === 2 ? diffMarks(it.v[0].q, it.v[1].q, it.da, it.db) : null;
  const relL = (it.rel || []).map(r => {
    if (typeof r === 'string') { const x = d.items.find(y => String(y.id) === r); return x ? row(`e-${sec}--${x.id}`, titleOf(x), { rf: S.t }) : ''; }
    return r && r.x && r.id && IX.sec[r.x] ? row(`e-${r.x}--${r.id}`, r.t, { rf: secTitle(r.x) }) : '';
  }).concat((IX.sec.wonders ? it.sh || [] : []).map(w => row('w--' + w.id, w.t, { rf: w.c })), it.kalimat && IX.sec.words ? row('wf--' + it.kalimat.id, it.kalimat.t, { rf: secTitle('words') }) : '', (it.go || []).map(g => { const raw = String(g.h || '').replace(/^#/, ''), to = isRoute(raw) ? raw : mapLive(raw); return to && !isOff(to) ? row(to, g.t, { rf: g.w }) : ''; })).join('');
  document.title = title;
  paint(topbar(title, saveBtn(h, title, S.t)) + `<article class="doc">
    <a class="k" href="#${grp && /^[a-z0-9-]+$/.test(grp[0]) ? `${par}--${grp[0]}` : par}">${esc(S.t)}${grp ? '، ' + esc(grp[1]) : ''}</a>
    <h1>${esc(title)}</h1>
    ${it.h ? `<p class="hook">${esc(it.h)}</p>` : ''}${how ? `<p class="meta">${esc(how)}</p>` : ''}
    ${pair ? it.v.map((x, i) => verseBlock(x.s, x.a, '', pair[i])).join('') : verses(it.v)}${!Array.isArray(it.v) && it.q && it.s ? verseBlock(it.s, it.a, it.q) : ''}
    ${sec === 'gharib' ? meaning(it) : top + `<div class="prose">${richText(it.b)}</div>` + bottom}
    ${filmLink(sec, id)}${sec === 'asila' ? noteBox(h, title) : ''}
    ${sources(it.src, it.hd)}${endShare(h, title)}
    ${relL ? `<h2 class="grp">اقرأ أيضًا</h2><div class="list flat">${relL}</div>` : ''}
    ${pn(pv && [`e-${sec}--${pv.id}`, titleOf(pv), 'السابق'], nx && [`e-${sec}--${nx.id}`, titleOf(nx), 'التالي'])}
  </article>`);
  markAt(s, a);
  seen(h, title, S.t, secImg(S));
}
async function viewLataif(id) {
  const S = IX.sec.lataif, T = token();
  paint(topbar(S.t) + loading());
  let rows, d;
  try { rows = await getJSON('lataif/index.json'); } catch (e) { if (T()) fail(S.t); return; }
  if (!T()) return;
  const r = rows.find(x => x[0] === id); if (!r) return go('sec-lataif', true);
  try { d = await getJSON(`lataif/s/${r[1]}.json`); } catch (e) { if (T()) fail(S.t); return; }
  if (!T()) return;
  const it = d[id] || { title: r[5], quote: r[6], body: '' }, ty = M.lataifTypes[r[4]], h = 'l--' + id;
  const i = rows.indexOf(r), pv = rows[i - 1], nx = rows[i + 1];
  document.title = it.title;
  paint(topbar(it.title, saveBtn(h, it.title, S.t)) + `<article class="doc"><a class="k" href="#sec-lataif${ty ? '--' + ty.k : ''}">${esc(S.t)}${ty ? '، ' + esc(ty.t) : ''}</a><h1>${esc(it.title)}</h1>
    ${verseBlock(r[1], r[2], it.quote || r[6])}<div class="prose">${richText(it.body)}</div>${sources(it.src)}${endShare(h, it.title)}
    ${pn(pv && ['l--' + pv[0], pv[5], 'اللطيفة السابقة'], nx && ['l--' + nx[0], nx[5], 'اللطيفة التالية'])}</article>`);
  seen(h, it.title, S.t, secImg(S));
}
async function viewWonder(id, s, a) {
  const S = IX.sec.wonders, w = IX.wonder[id], T = token(); if (!w) return go('sec-wonders', true);
  paint(topbar(w[2]) + loading());
  let d; try { d = await getJSON('wonders.json'); } catch (e) { if (T()) fail(w[2]); return; }
  if (!T()) return;
  const it = d.items[id] || { v: [], html: '' }, cat = M.wonderCats.find(c => c.id === w[1]), h = 'w--' + id;
  const i = M.wonders.indexOf(w), pv = M.wonders[i - 1], nx = M.wonders[i + 1];
  document.title = w[2];
  paint(topbar(w[2], saveBtn(h, w[2], S.t)) + `<article class="doc"><a class="k" href="#sec-wonders${cat ? '--' + cat.id : ''}">${esc(S.t)}${cat ? '، ' + esc(cat.short || cat.name) : ''}</a><h1>${esc(w[2])}</h1><p class="hook">${esc(w[3])}</p>${M.wonderLv[w[4]] ? `<p class="meta">${esc(M.wonderLv[w[4]])}</p>` : ''}
    ${(it.v || []).filter(v => v.s).map(v => verseBlock(v.s, v.b && v.b !== v.a ? `${v.a}-${v.b}` : v.a, '', v.h)).join('')}
    <div class="prose">${it.html || ''}</div>${it.note ? `<div class="box"><h3>تنبيه</h3><p>${it.note}</p></div>` : ''}${it.src ? `<details class="src"><summary>المصادر</summary><ol><li>${inline(it.src)}</li></ol></details>` : ''}${endShare(h, w[2])}
    ${pn(pv && ['w--' + pv[0], pv[2], 'السابق'], nx && ['w--' + nx[0], nx[2], 'التالي'])}</article>`);
  markAt(s, a);
  seen(h, w[2], S.t, secImg(S));
}
// after the last episode: where it happened, the same scene in two wordings, and every place the Quran tells the story
const TELL = { main: 'قصة كاملة', scene: 'مشهد', mention: 'ذكر' };
const aboutProphet = X => `${(X.pl || []).length || X.pn ? `<div class="box"><h3>المكان</h3>${(X.pl || []).length ? `<p class="c"><b>${X.pl.map(p => esc(p[0])).join('، ')}</b></p>` : ''}<p>${inline(X.pn || X.pl.map(p => p[1]).join('\n'))}</p></div>` : ''}
  ${(X.cmp || []).length ? `<h2 class="grp">المشهد نفسه بكلمات مختلفة</h2>${X.cmp.map(c => `<div class="box"><h3>${esc(c.t)}</h3>${c.v.map(([r, t]) => { const [s, a] = r.split(':'); return verseBlock(+s, a, t); }).join('')}<p>${inline(c.m)}</p></div>`).join('')}` : ''}
  ${(X.apps || []).length ? `<details class="src tell"><summary>مواضع القصة في القرآن</summary><ul>${X.apps.map(([s, a, w, t]) => `<li><a href="${ayahHref(s, a)}">${refText(s, a)}</a> <small class="rf2">${TELL[w] || ''}</small><br>${inline(t)}</li>`).join('')}</ul></details>` : ''}`;
// أدعية الأنبياء
async function viewProDuas(g) {
  const par = 'sec-prophets', title = 'أدعية الأنبياء', T = token(); if (!IX.sec.prophets) return go('lib', true);
  paint(topbar(title) + loading());
  let L; try { L = await getJSON('front/pro/duas.json'); } catch (e) { if (T()) fail(title); return; }
  if (!T()) return;
  const who = [...new Set(L.map(d => d.who))].filter(w => IX.prophet[w]); let cur = who.includes(g) ? g : '*';
  const body = () => `<div id="lst" class="als">${who.filter(w => cur === '*' || w === cur).map(w => `<h2 class="grp"><a href="#p--${w}">${esc(IX.prophet[w].name)}</a></h2>${L.filter(d => d.who === w).map(d => { const [s, a] = d.r.split(':'); return `<section class="al"><p>${inline(d.when)}</p>${verseBlock(+s, a, d.text)}${d.note ? `<p>${inline(d.note)}</p>` : ''}</section>`; }).join('')}`).join('')}</div>`;
  document.title = title;
  paint(topbar(title) + chipsHTML([['*', 'الكل']].concat(who.map(w => [w, IX.prophet[w].name])), cur) + body());
  wireChips('pduas', k => { cur = k; $('lst').outerHTML = body(); fixLinks($('lst')); toChips(); });
}
async function viewProphet(id, n, s, a) {
  const p = IX.prophet[id], T = token(); if (!p) return go('sec-prophets', true);
  paint(topbar(p.title) + loading());
  const N = p.parts || 1, n0 = n; n = Math.min(Math.max(1, n || 1), N);
  // the episode, and its neighbours for their titles
  const part = k => getText(`prophets/${id}-${k}.html`), parts = []; let X;
  try { [parts[n - 1], parts[n - 2], parts[n], X] = await Promise.all([part(n), n > 1 && part(n - 1).catch(() => ''), n < N && part(n + 1).catch(() => ''), getJSON(`front/pro/${p.c}.json`)]); X = X[id] || {}; } catch (e) { if (T()) fail(p.title); return; }
  if (!T()) return;
  if (n !== n0) replaceH(`p--${id}--${n}`);
  const img = cover('p-' + id), h = 'p--' + id, main = (p.apps || []).find(x => x[3] === 'main');
  const partT = k => firstHead(parts[k - 1]) || `الحلقة ${AR(k)}`;
  document.title = p.title;
  paint(topbar(p.title, saveBtn(N > 1 ? `${h}--${n}` : h, p.title + (N > 1 ? '، الحلقة ' + AR(n) : ''), 'قصص الأنبياء')) + (n === 1 && img ? `<div class="cover"><img src="${img}" alt=""></div>` : '') + `<article class="doc"><a class="k" href="#sec-prophets">قصص الأنبياء</a><h1>${esc(p.title)}</h1>${n === 1 && p.tagline ? `<p class="hook">${esc(p.tagline)}</p>` : ''}${N > 1 ? `<p class="meta">الحلقة ${AR(n)} من ${AR(N)}</p>` : ''}
    <div class="prose">${parts[n - 1] || ''}</div>${n === N ? aboutProphet(X) : ''}${sources((X.src || []).map(x => ({ n: x })))}${endShare(`p--${id}--${n}`, p.title)}
    ${n === N && (X.rel || []).some(r => IX.prophet[r[0]]) ? `<h2 class="grp">قصص مرتبطة بها</h2><div class="list flat">${X.rel.filter(r => IX.prophet[r[0]]).map(r => row('p--' + r[0], IX.prophet[r[0]].name, { s: r[1] })).join('')}</div>` : ''}
    ${main && n === N ? `<a class="go-m" href="${ayahHref(main[0], main[1])}"><span class="pg">${AR(pageOf(main[0], main[1]))}</span><span><b>اقرأ قصته في المصحف</b><small>${refText(main[0], main[1] + (main[2] > main[1] ? '-' + main[2] : ''))}</small></span>${I.chev}</a>` : ''}
    ${pn(n > 1 && [`p--${id}--${n - 1}`, partT(n - 1), 'الحلقة السابقة'], n < N && [`p--${id}--${n + 1}`, partT(n + 1), 'الحلقة التالية'])}</article>`);
  markAt(s, a);
  seen(`p--${id}--${n}`, p.title, 'قصص الأنبياء' + (N > 1 ? '، الحلقة ' + AR(n) : ''), img);
}
async function viewDay(id, n) {
  const j = IX.journey[id], T = token(); if (!j) return go('sec-tadabbur', true);
  const N = j.days.length, n0 = n; n = Math.min(Math.max(1, n || 1), N);
  const meta = j.days[n - 1], h = `t--${id}--${n}`;
  if (n !== n0) replaceH(h);
  paint(topbar(meta[0]) + loading());
  let days; try { days = await getJSON(`tadabbur/${id}.json`); } catch (e) { if (T()) fail(meta[0]); return; }
  if (!T()) return;
  const d = days[n - 1] || {};
  document.title = meta[0];
  paint(topbar(meta[0], saveBtn(h, meta[0], 'تدبّر يومي')) + `<article class="doc"><a class="k" href="#j--${id}">${esc(j.name)}، اليوم ${AR(n)} من ${AR(N)}</a><h1>${esc(meta[0])}</h1>
    ${d.v && d.v.length ? verseBlock(meta[1], meta[2], '', d.v.map((v, i) => esc(v) + (d.v.length > 1 ? ` <span class="anum">﴿${AR((parseInt(meta[2], 10) || 1) + i)}﴾</span>` : '')).join(' ')) : ''}
    <div class="prose">${(d.td || []).map(p => `<p>${inline(p)}</p>`).join('')}</div>
    ${d.w && d.w.length > 1 ? field('كلمة اليوم', [[d.w[0], d.w[1]]]) : ''}${field('عمل اليوم', d.am, ' bt')}${field('سؤال اليوم', d.su, ' bt')}${noteBox(h, meta[0])}
    ${d.src ? `<p class="meta">المصدر: ${esc(d.src)}</p>` : ''}${endShare(h, meta[0])}
    ${pn(n > 1 && [`t--${id}--${n - 1}`, j.days[n - 2][0], 'اليوم السابق'], n < N && [`t--${id}--${n + 1}`, j.days[n][0], 'اليوم التالي'])}</article>`);
  seen(h, meta[0], 'تدبّر يومي، ' + j.name, cover('j-' + id));
}

// ---------- a surah story ----------
async function viewStory(slug) {
  const st = IX.story[slug], T = token(); if (!st) return go('sec-stories', true);
  paint(topbar(st.title) + loading());
  let html; try { html = await getText(`stories/${slug}.html`); } catch (e) { if (T()) fail(st.title); return; }
  if (!T()) return;
  const eps = IX.storiesOf[st.num], i = eps.indexOf(st), N = eps.length, s = IX.surah[st.num], img = cover(st.num), h = 's-' + slug;
  const nextS = IX.storyList[IX.storyList.indexOf(st) + 1];
  document.title = st.title;
  paint(topbar(st.title, saveBtn(h, st.title, 'قصص السور')) + (img && i === 0 ? `<div class="cover"><img src="${img}" alt=""></div>` : '') + `<article class="doc"><a class="k" href="#sec-stories">قصص السور</a><h1>${esc(st.title)}</h1><p class="hook">${esc(st.sub)}</p><p class="meta">${N > 1 ? `الحلقة ${AR(i + 1)} من ${AR(N)}، ` : ''}${nn(st.min, 'daqiqa')} قراءة</p>
    ${st.audio ? audioBox(slug) : ''}<div class="prose">${html}</div>${endShare(h, st.title)}
    <a class="go-m" href="#m${s.pg}" data-sur="${st.num}"><span class="pg">${AR(s.pg)}</span><span><b>اقرأ سورة ${esc(s.name)} في المصحف</b><small>من صفحة ${AR(s.pg)}</small></span>${I.chev}</a>
    ${pn(i > 0 && ['s-' + eps[i - 1].slug, eps[i - 1].title, 'الحلقة السابقة'], i < N - 1 ? ['s-' + eps[i + 1].slug, eps[i + 1].title, 'الحلقة التالية'] : nextS && ['s-' + nextS.slug, nextS.title, 'القصة التالية'])}</article>`);
  seen(h, st.title, 'قصص السور', img);
  countStory(slug); storyNotes(slug); if (st.audio) wireAudio(slug);
}
// ---------- everything about a surah ----------
const group = (id, title, rows) => { const img = secImg(IX.sec[id]), n = rows.length > 8 ? 6 : 8; rows = rows.slice(0, n).join('') + (rows.length > n ? `<div hidden>${rows.slice(n).join('')}</div><button class="mp-all" type="button" data-rest>المزيد</button>` : ''); return `<section class="gp"><h2>${img ? `<img src="${img}" alt="" loading="lazy">` : ''}<span>${esc(title)}</span></h2>${rows}</section>`; };
async function viewSurahLib(n) {
  const s = IX.surah[n], T = token(); if (!s) return go('lib', true);
  const t = 'سورة ' + s.name;
  SS.set('p2-sur', n);
  paint(topbar(t) + loading());
  let list, why; try { [list, why] = await Promise.all([MUSHAF.surahRel(n), IX.sec.prophets ? getJSON('front/pro/surahs.json').catch(() => ({})) : {}]); why = why[n]; } catch (e) { if (T()) fail(t); return; }
  if (!T()) return;
  const st = IX.storiesOf[n] || [], nm = M.names['s' + n], g = {};
  list.forEach(it => (g[it[4]] = g[it[4]] || []).push(it));
  document.title = t;
  paint(topbar(t) + `<div class="list">${st.length ? group('stories', 'قصة السورة', st.map((x, i) => row('s-' + x.slug, st.length > 1 ? x.sub : x.title, { rf: st.length > 1 ? 'الحلقة ' + AR(i + 1) : '' }))) : ''}
    ${nm && IX.sec.names ? group('names', 'اسمها', [row('e-names--s' + n, nm[0])]) : ''}
    ${SHELVES.flatMap(shelfIds).filter(k => g[k]).map(k => group(k, secTitle(k), g[k].map(it => { const h = MUSHAF.relHref(it, n + ':' + it[5]), m = /^p--[a-z0-9-]+?--(\d+)/.exec(h); return row(h, it[3], { rf: (m ? `الحلقة ${AR(m[1])}، ` : '') + 'الآية ' + AR(it[5]) }); }))).join('')}</div>${why ? `<details class="src"><summary>قصص الأنبياء في هذه السورة</summary><p>${inline(why.note)}</p>${why.src ? `<p><small class="rf2">${esc(why.src)}</small></p>` : ''}</details>` : ''}`);
}

// ---------- the settings ----------
function viewMe() {
  document.title = 'الإعدادات';
  paint(topbar('الإعدادات') + `<div class="menu"><div class="set"><span>حجم الخط</span><div class="seg" role="group" aria-label="حجم الخط">${SIZES.map(([k, t]) => `<button type="button" data-size="${k}" aria-pressed="${k === (LS.get('p2-size') || 'm')}">${t}</button>`).join('')}</div><p class="set-x">«وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِنْ مُدَّكِرٍ»</p></div></div>
    <div class="menu"><a href="/en/index.html" data-lang="en"><span lang="en">English</span>${I.chev}</a>${canInstall() ? `<button class="mi" type="button" id="inst"><span>أضف التطبيق إلى الشاشة الرئيسية</span></button>` : ''}</div>
    <div class="menu">${M.site.pages.map(p => `<a href="#site-${p.id}"><span>${esc(p.t)}</span>${I.chev}</a>`).join('')}</div>
    <div class="menu"><button class="mi wipe" type="button" id="wipe"><span>امسح بياناتي من هذا الجهاز</span></button></div>`);
  const B = view().querySelectorAll('[data-size]');
  B.forEach(b => (b.onclick = () => { LS.set('p2-size', b.dataset.size); applyPrefs(); B.forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  if ($('inst')) $('inst').onclick = install;
  view().querySelector('[data-lang]').onclick = () => LS.set('qisas-lang', 'en');
  const w = $('wipe'); let armed = false;
  w.onclick = () => {
    if (!armed) { armed = true; w.querySelector('span').textContent = 'اضغط مرة أخرى للتأكيد'; return; }
    Object.keys(localStorage).filter(k => /^(?:p2|qisas)-/.test(k) && k !== 'qisas-nocount').forEach(LS.del);
    try { sessionStorage.clear(); } catch (e) {} applyPrefs();
    location.replace(location.pathname + location.search + '#'); location.reload();
  };
}
function viewSite(id) {
  const p = M.site.pages.find(x => x.id === id); if (!p) return go('lib', true);
  document.title = p.t;
  paint(topbar(p.t) + `<article class="doc"><div class="prose">${p.body || ''}</div></article>`);
  if (id === 'contact') contactForm(view().querySelector('.doc'));
}

// ---------- one search for everything ----------
const norm = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .toLowerCase().replace(/[^\u0621-\u064A0-9a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
// a word without its «ال» (and «وال»، «بال»، «لل»), so «الحسد» finds «حسد» and «حاسد إذا حسد»
function AL(w) {
  if (/^(?:[وفبك]?ال|ل)له$/.test(w)) return 'الله';
  if (w.length > 4 && /^[وفبك]ال/.test(w)) return w.slice(3);
  if (w.length > 3 && /^(?:ال|لل)/.test(w)) return w.slice(2);
  return w;
}
const alAll = t => t.split(' ').map(AL).join(' ');
// the words of a text, each also without a leading «و» or «ف», with a space before each: a word matches from its start
function idxWords(t) { const o = []; for (const w of norm(t).split(' ')) { if (!w) continue; o.push(AL(w)); if (w.length > 3 && /^[وف]/.test(w)) o.push(AL(w.slice(1))); } return ' ' + o.join(' ') + ' '; }
const VAR = (() => { const o = {}; [['دعاء', 'دعا', 'دعوات', 'ادعيه', 'دعوه'], ['قصه', 'قصص'], ['نبي', 'انبياء', 'رسول', 'رسل'], ['مثل', 'امثال'], ['اسم', 'اسماء'], ['سوال', 'اسيله'], ['ذو', 'ذي', 'ذا']].forEach(l => l.forEach(w => (o[w] = l))); return o; })();
// a word of three letters or more matches the start of a word; a shorter one («ق»، «عم») only the whole word
const hasW = (idx, w) => (VAR[w] || [w]).some(v => idx.includes(v.length > 2 ? ' ' + v : ' ' + v + ' '));
const STOP = new Set(['سوره', 'في', 'عن', 'من', 'هو', 'هي']);
const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر', 'التاسع عشر', 'العشرين', 'الحادي والعشرين', 'الثاني والعشرين', 'الثالث والعشرين', 'الرابع والعشرين', 'الخامس والعشرين', 'السادس والعشرين', 'السابع والعشرين', 'الثامن والعشرين', 'التاسع والعشرين', 'الثلاثين'].map(x => alAll(norm(x)));
const ORD2 = ORD.map(x => x.replace(/(عشر|ثلاث)ين/g, '$1ون'));
const juzOrd = w => (ORD.indexOf(w) + 1) || (ORD2.indexOf(w) + 1);
const JUZN = [['عم', 30], ['تبارك', 29], ['قد سمع', 28], ['الذاريات', 27], ['الاحقاف', 26], ['الم', 1], ['سيقول', 2], ['تلك الرسل', 3], ['لن تنالوا', 4], ['المحصنات', 5], ['قد افلح', 18], ['اقترب', 17], ['سبحان', 15]].map(([w, j]) => [alAll(w), j]);
const SURAH_ALIAS = [['يس', 36], ['ياسين', 36], ['يسن', 36], ['تبارك', 67], ['عم', 78], ['براءه', 9], ['بني اسرائيل', 17], ['المومن', 40], ['حم السجده', 41], ['القتال', 47], ['الدهر', 76], ['تبت', 111], ['اللهب', 111], ['ام الكتاب', 1], ['ن', 68], ['نون', 68], ['القلم', 68]];
const SGROUP = [[['معوذات'], [112, 113, 114]], [['معوذتين', 'معوذتان'], [113, 114]], [['زهراوين', 'زهراوان'], [2, 3]]];
const NAMED = [[['ايه الكرسي', 'الكرسي'], 'آية الكرسي', 2, 255, 255], [['ايه النور'], 'آية النور', 24, 35, 35], [['ايه الدين'], 'آية الدَّين', 2, 282, 282],
  [['خواتيم البقره', 'اخر البقره', 'اواخر البقره', 'امن الرسول'], 'خواتيم سورة البقرة', 2, 285, 286], [['خواتيم الكهف', 'اخر الكهف', 'اواخر الكهف'], 'خواتيم سورة الكهف', 18, 107, 110]];
let SIDX = null;
function surahIdx() {
  if (SIDX) return SIDX;
  SIDX = new Map();
  const put = (k, n) => { if (!SIDX.has(k)) SIDX.set(k, n); const a = alAll(k); if (!SIDX.has(a)) SIDX.set(a, n); };
  M.surahs.forEach(s => put(norm(s.name), s.n));
  SURAH_ALIAS.forEach(([k, n]) => put(k, n));
  return SIDX;
}
const surahExact = q => surahIdx().get(q) || surahIdx().get(alAll(q)) || 0;
function surahPrefix(q) {
  const qa = alAll(q);
  if (q.length < 2 || qa.length < 2 || /^(ال|ا|ل)$/.test(qa)) return [];
  return M.surahs.filter(s => { const k = norm(s.name); return k.startsWith(q) || alAll(k).startsWith(qa); }).map(s => s.n);
}
// the mushaf's own places: a surah, a page, a juz, an ayah by number or by its name
function mushafHits(raw) {
  const n = norm(raw); if (!n) return [];
  const out = [], push = (h, t, s, sur) => { if (!out.some(x => x[0] === h && x[1] === t)) out.push([h, t, s, sur]); };
  const pageRow = pg => { const p = IX.page[pg]; push('m' + pg, 'صفحة ' + AR(pg), MUSHAF.numsOf(p).map(x => 'سورة ' + IX.surah[x].name).join('، ') + '، الجزء ' + AR(p.juz)); };
  const surahRow = sn => { const s = IX.surah[sn]; push('m' + s.pg, 'سورة ' + s.name, `${s.mk ? 'مكية' : 'مدنية'}، ${nn(s.ayat, 'aya')}، صفحة ${AR(s.pg)}`, sn); };
  const ayahRow = (s, a, t, b) => { if (IX.surah[s] && a >= 1 && a <= IX.surah[s].ayat) push(`m${pageOf(s, a)}-${s}-${a}`, t || refText(s, a), t ? refText(s, b && b > a ? `${a}-${b}` : a) : ''); };
  const juzRow = j => { if (j >= 1 && j <= 30) push('m' + juzStart(j), 'الجزء ' + AR(j), 'يبدأ من صفحة ' + AR(juzStart(j))); };
  const wa = n.split(' ').map(AL);
  if (wa[0] === 'جزء' && wa.length > 1) {
    const rest = wa.slice(1).join(' ');
    juzRow(/^\d+$/.test(rest) ? +rest : juzOrd(rest) || (JUZN.find(([w]) => w === rest) || [])[1] || 0);
  }
  let m = /^(?:صفحه|ص)?\s*(\d{1,3})$/.exec(n);
  if (m && +m[1] >= 1 && +m[1] <= 604) pageRow(+m[1]);
  for (const [keys, t, s, a, b] of NAMED) if (keys.some(k => n.includes(k))) ayahRow(s, a, t, b);
  m = /^(\d{1,3})\s*[:/ ]\s*(\d{1,3})$/.exec(n);
  if (m) ayahRow(+m[1], +m[2]);
  const bare = n.replace(/^سوره\s+/, '');
  m = /^(.+?)\s*(?:ايه|الايه)?\s*(\d{1,3})$/.exec(bare);
  if (m && !/^(?:صفحه|ص|جزء|الجزء)$/.test(m[1].trim())) { const sn = surahExact(m[1].trim()); if (sn) ayahRow(sn, +m[2]); }
  if (!/\d/.test(bare) && !(wa[0] === 'جزء' && wa.length > 1)) {
    const ex = surahExact(bare);
    if (ex) surahRow(ex);
    const grp = SGROUP.find(([ks]) => ks.includes(alAll(bare)));
    if (grp) grp[1].forEach(surahRow);
    if (bare === 'عم') juzRow(30);
    if (bare === 'تبارك') juzRow(29);
    surahPrefix(bare).filter(x => x !== ex).slice(0, ex ? 2 : 4).forEach(surahRow);
  }
  return out;
}
let QN = null, SN = null;
const quranIdx = () => QN || (QN = getJSON('words/q.json').then(q => { const o = []; q.forEach((L, s) => L.forEach((t, i) => o.push([s + 1, i + 1, t, idxWords(t)]))); return o; }).catch(e => { QN = null; throw e; }));
const searchIdx = () => SN || (SN = getJSON('front/search.json').then(rows => rows.map((r, i) => ({ r, i, t: alAll(norm(r[0])), T: idxWords(r[0]), A: idxWords(r[0] + ' ' + (r[1] || '') + ' ' + (r[4] || '')) }))).catch(e => { SN = null; throw e; }));
const KIND = { story: 'قصص السور', lataif: 'لطائف القرآن', wonders: 'عجائب القرآن', prophets: 'قصص الأنبياء', dakhil: 'الرد على الشبهات' };
const GROUPISH = new Set(['sec', 'grp', 'journey']);
const SOFT = new Set(['قصه', 'قصص', 'سيدنا', 'نبي', 'عليه', 'سلام']);
function score(x, lq, ws, hard) {
  if (x.t === lq) return 100;
  if (ws.every(w => hasW(x.T, w))) return x.T.startsWith(' ' + ws[0]) ? 70 : 60;
  if (ws.every(w => hasW(x.A, w))) return 30;
  if (hard.length && hard.length < ws.length) {
    if (hard.every(w => hasW(x.T, w))) return x.T.startsWith(' ' + hard[0]) ? 55 : 50;
    if (hard.every(w => hasW(x.A, w))) return 25;
  }
  return 0;
}
const rank = (x, wantP) => x.r[3] === 'prophets' ? (wantP ? 0 : 1) : x.r[3] === 'story' ? (wantP ? 1 : 0) : 2;
const ordOf = x => { if (x.r[3] === 'story') { const st = IX.story[x.r[2].slice(1)]; if (st) return st.num * 100 + st.ep; } return 100000 + x.i; };
const resRow = (h, t, s, kind, vq, s2, sur) => `<a class="it" href="#${h}"${sur ? ` data-sur="${sur}"` : ''}><span class="rk ${kind}">${kind === 'm' ? I.mushaf : kind === 'g' ? I.list : I.book}</span><span class="tx"><b${vq ? ' class="vq"' : ''}>${esc(t)}</b>${s ? `<span class="rf">${esc(s)}</span>` : ''}${s2 ? `<small class="cl2">${esc(s2)}</small>` : ''}</span></a>`;
const SUGG = ['الكهف', 'آية الكرسي', 'جزء عم', 'يوسف', 'الصبر', 'الحسد', 'دعاء الكرب', 'صفحة ٥٤٥'];
let findQ = false; // an old link that brings its own words to look for
function viewFind() {
  document.title = 'ابحث';
  if (!lastNavBack && !findQ) SS.del('p2-q');
  findQ = false;
  const q0 = SS.get('p2-q') || '';
  paint(topbar('ابحث في المصحف') + `<div class="find-bar"><div class="fq"><input id="q" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="سورة، آية، صفحة، أو موضوع" aria-label="ابحث في المصحف" value="${esc(q0)}"><button class="qx" id="qx" type="button" aria-label="امسح البحث"${q0 ? '' : ' hidden'}>${I.x}</button></div></div><div id="res" class="res" aria-live="polite"></div>`);
  const inp = $('q'), res = $('res'); let t = 0, runN = 0;
  const sugg = () => `<div class="sugg">${SUGG.map(x => `<button class="chip" type="button" data-s="${x}">${x}</button>`).join('')}</div>`;
  async function run() {
    if (!inp.isConnected) return;
    const raw = inp.value.trim(), me = ++runN; SS.set('p2-q', raw); $('qx').hidden = !raw;
    if (!raw) { res.innerHTML = sugg(); res.querySelectorAll('[data-s]').forEach(b => (b.onclick = () => { inp.value = b.dataset.s; run(); })); return; }
    const n = norm(raw), mh = mushafHits(raw).map(x => resRow(x[0], x[1], x[2], 'm', 0, '', x[3]));
    const lq = alAll(n.split(' ').filter(w => w && w !== 'سوره').join(' ')), ws = lq.split(' ').filter(w => w && !STOP.has(w));
    // «قصة يوسف»، «سيدنا يونس»، «إبراهيم عليه السلام»: the prophet's story first; «قصة سورة يوسف»: the surah's story first
    const hard = ws.filter(w => !SOFT.has(w)), soft = hard.length > 0 && hard.length < ws.length, hasSura = /(^| )سوره( |$)/.test(n);
    let wantP = soft && !hasSura, exactS = false;
    const paintRes = (secs, ayat, lib, done) => {
      const Mh = mh.concat(ayat), S = secs.length ? `<h2>المواضيع</h2>${secs.join('')}` : '', MM = Mh.length ? `<h2>في المصحف</h2>${Mh.join('')}` : '';
      const L = lib.length ? `<h2>قصص وفوائد</h2>${lib.join('')}` : '';
      res.innerHTML = (exactS ? S + MM + L : wantP ? L + S + MM : (mh.length ? MM + S : S + MM) + L) || (done ? '<p class="empty">لا توجد نتائج. جرّب كلمة أخرى.</p>' : loading());
    };
    paintRes([], [], [], false);
    // a juz, a page or an ayah by its number is a place in the mushaf, not words to look for
    const placeQ = /^(?:ال)?جزء\s/.test(n) || /^(?:صفحه|ص)?\s*\d{1,3}$/.test(n) || /^\d{1,3}\s*[:/ ]\s*\d{1,3}$/.test(n) || (/\d$/.test(n) && mh.length > 0);
    const needQ = !placeQ && ws.length && n.replace(/[\s\d]/g, '').length >= 3;
    const bare = n.replace(/^سوره\s+/, ''), sx = !/\d/.test(bare) ? surahExact(bare) || (soft && hasSura ? surahExact(hard.join(' ')) : 0) : 0;
    let qn = [], sn = [];
    try { [qn, sn] = await Promise.all([needQ ? quranIdx() : [], ws.length && !placeQ ? searchIdx() : []]); }
    catch (e) { if (me !== runN || !res.isConnected) return; res.innerHTML = (mh.length ? `<h2>في المصحف</h2>${mh.join('')}` : '') + `<div class="fail"><p>تعذّر البحث الآن. تحقّق من الاتصال.</p><button class="more" type="button" id="qr">حاول مرة أخرى</button></div>`; $('qr').onclick = run; return; }
    if (me !== runN || !res.isConnected) return;
    // only when a prophet's story answers to the other words («قصص الأنبياء» is a section, not a prophet)
    wantP = wantP && sn.some(x => x.r[3] === 'prophets' && hard.every(w => hasW(x.T, w)));
    const ayat = needQ && !wantP ? qn.filter(x => ws.every(w => hasW(x[3], w))).slice(0, 8).map(x => resRow(`m${pageOf(x[0], x[1])}-${x[0]}-${x[1]}`, x[2].length > 140 ? x[2].slice(0, 140) + '…' : x[2], refText(x[0], x[1]), 'm', 1)) : [];
    // a surah asked for by any of its names brings its own story's episodes, in order
    const ownStory = x => sx && x.r[3] === 'story' && IX.story[x.r[2].slice(1)] && IX.story[x.r[2].slice(1)].num === sx ? 90 : 0;
    // «قصة إبراهيم»: his story in قصص الأنبياء, then the story of the surah of that name, before entries that only mention both words
    const hs = wantP ? surahExact(hard.join(' ')) : 0;
    const boost = x => !wantP ? 0 : x.r[3] === 'prophets' && hard.every(w => hasW(x.T, w)) ? 80 : hs && x.r[3] === 'story' && (IX.story[x.r[2].slice(1)] || {}).num === hs ? 75 : 0;
    const hits = ws.length ? sn.map(x => [x, Math.max(score(x, lq, ws, hard), ownStory(x), boost(x))]).filter(y => y[1] > 0) : [];
    hits.sort((p, q) => q[1] - p[1] || rank(p[0], wantP) - rank(q[0], wantP) || ordOf(p[0]) - ordOf(q[0]));
    const gl = [], lib = [], used = new Set(), KO = { sec: 0, journey: 1, grp: 2 };
    for (const [x] of hits) {
      const r = x.r, h0 = r[2].slice(1), to = isRoute(h0) ? h0 : mapLive(h0);
      if (!to || used.has(to) || isOff(to) || (isSoon(secOfRoute(to)) && !/^sec-/.test(to)) || (to[0] === 's' && to[1] === '-' && !IX.story[to.slice(2)])) continue;
      used.add(to);
      if (GROUPISH.has(r[3])) gl.push([KO[r[3]], resRow(to, r[0], r[3] === 'sec' ? '' : r[3] === 'journey' ? 'رحلة في تدبّر يومي' : r[1], 'g')]);
      else if (lib.length < 40) lib.push(resRow(to, r[0], KIND[r[3]] || secTitle(r[3]), 'b'));
    }
    const secs = gl.slice(0, 12).sort((p, q) => p[0] - q[0]).slice(0, 6).map(g => g[1]);
    exactS = !sx && hits.some(([x, sc]) => sc === 100 && GROUPISH.has(x.r[3]));
    paintRes(secs, ayat, lib, true);
    quranMarks(res);
  }
  inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 160); };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); clearTimeout(t); run(); } };
  $('qx').onclick = () => { inp.value = ''; run(); inp.focus(); };
  run();
  if (!q0) setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 60);
}

on(/^sec-([a-z]+)(?:--([a-z0-9-]+))?$/, m => viewSec(m[1], m[2]));
on(/^j--([a-z0-9-]+)$/, m => viewSec('tadabbur', m[1]));
on(/^e-([a-z]+)--([a-z0-9-]+?)(?:--at-(\d{1,3})-(\d{1,3}))?$/, m => viewEntry(m[1], m[2], +m[3] || 0, +m[4] || 0));
on(/^l--([a-z0-9-]+)$/, m => viewLataif(m[1]));
on(/^w--([a-z0-9-]+?)(?:--at-(\d{1,3})-(\d{1,3}))?$/, m => viewWonder(m[1], +m[2] || 0, +m[3] || 0));
on(/^p--([a-z0-9-]+?)(?:--(\d{1,2}))?(?:--at-(\d{1,3})-(\d{1,3}))?$/, m => viewProphet(m[1], +m[2] || 1, +m[3] || 0, +m[4] || 0));
on(/^t--([a-z0-9-]+)--(\d{1,3})$/, m => viewDay(m[1], +m[2]));
on(/^s-([a-z0-9-]+)$/, m => viewStory(m[1]));
on(/^rs-(\d{1,3})$/, m => viewSurahLib(+m[1]));
on(/^me$/, viewMe);
on(/^site-([a-z]+)$/, m => viewSite(m[1]));
on(/^find$/, viewFind);
on(/^find--(.+)$/, m => { SS.set('p2-q', m[1]); findQ = true; go('find', true); });
on(/^pduas(?:--([a-z0-9-]+))?$/, m => viewProDuas(m[1]));

