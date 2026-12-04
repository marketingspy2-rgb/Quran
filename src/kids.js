// «ركن الصغار»: the surah stories for children of 7 to 9 (content/kids, built by scripts/kids.mjs).
// Self-contained like the other sections: it owns the links #kids and #kids/<slug>, loads kids/index.json and one
// file per story on demand, and keeps its own progress on this device (read, memorised, mission done).
// A story screen: the story with its verse cards (listen, repeat three times, the key word and a hand movement),
// «فكّر» bubbles, the game «وش الكلمة الجاية؟», the whole part recited verse by verse (with «خبّي الكلمات» to test
// yourself), and the ending: the big idea, a question, today's mission, «حفظتها» that grows the memorising tree,
// and «للأهل» folded at the end. No points, no ranking, no telling off: a wrong answer just says try again.
// Activities after the story: «رتّب الآيات» (tap the verses, or the pieces of one long verse, in order) and
// «طابق الكلمة بصورتها» (key word ↔ its picture). The home has «راجع حفظك» (#kids/review): a verse from a surah the
// child memorised, recited, and three beginnings to pick the verse that comes after it.
// Shelves: the surahs (الفاتحة, جزء عمّ, جزء تبارك), «آيات كل يوم» (g: daily, memorised like a surah),
// the prophets' stories (p) and «حكايات من القرآن» (g: qisas). A story without "s" gathers verses from anywhere.
const Kids = (() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => E[c]);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'qisas-kids-v1';
let st = {};
try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
for (const k of ['read', 'mem', 'mission']) if (!st[k] || typeof st[k] !== 'object') st[k] = {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

const ic = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>',
  rep: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3.5l3 3-3 3"/><path d="M20 6.5H8a4 4 0 00-4 4v1"/><path d="M7 20.5l-3-3 3-3"/><path d="M4 17.5h12a4 4 0 004-4v-1"/></svg>',
  move: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="2.6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/></svg>',
};

let index = null, loading = null;
const cache = {};
const loadIndex = () => index ? Promise.resolve(index) : (loading ||= fetch('kids/index.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (index = d)));
const loadStory = slug => cache[slug] ? Promise.resolve(cache[slug]) : fetch(`kids/${slug}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (cache[slug] = d));
// A prophet's story (k.p) or a shelf story (k.g) gathers verses from several places; a surah story covers one passage.
const isP = k => k.s == null;
// The surahs and «آيات كل يوم» are memorised (the tree, «حفظتها», the review game); the stories are not.
const canMem = k => !isP(k) || k.g === 'daily';
const shelfOf = k => k.p != null ? 'p' : k.g ? k.g : k.s === 1 ? 'f' : k.s >= 78 ? 'amma' : k.s >= 67 ? 'tabarak' : 'other';
const SHELF = { amma: 'جزء عمّ، من الناس طالعين', tabarak: 'جزء تبارك', other: 'سور ثانية', daily: 'آيات كل يوم', p: 'قصص الأنبياء عليهم السلام', qisas: 'حكايات من القرآن' };
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// The first words of a verse, to name it on a button.
const short = (t, n = 4) => { const w = t.split(' '); return w.length > n + 1 ? w.slice(0, n).join(' ') + ' …' : t; };
// The pieces of one long verse between its stop marks (آية الكرسي has nine): b.st = words before each mark.
const pieces = b => { const w = b.text.split(' '), cut = [0, ...(b.st || []), w.length]; return cut.slice(1).map((e, i) => w.slice(cut[i], e).join(' ')).filter(x => x.split(' ').length >= 2); };
const sub = k => isP(k) ? (k.parts > 1 ? `${k.name} · الحلقة ${AR(k.part)} من ${AR(k.parts)}` : k.name)
  : k.parts > 1 ? `${k.name} · الجزء ${AR(k.part)} من ${AR(k.parts)}` : `سورة ${k.name}`;
const ayat = k => isP(k) ? `${AR(k.cards)} آيات من القرآن` : k.parts > 1 ? `الآيات ${AR(k.a)} إلى ${AR(k.b)}` : `${AR(k.b - k.a + 1)} آيات`;

// ---------- audio: one player for the whole section ----------
const audio = new Audio();
audio.preload = 'none';
let queue = [], qi = 0, onStep = null, onEnd = null;
function stopAudio() { audio.pause(); queue = []; qi = 0; const s = onEnd; onStep = onEnd = null; if (s) s(); }
function playQueue(list, step, end) {
  stopAudio();
  queue = list; qi = 0; onStep = step; onEnd = end;
  next();
}
function next() {
  if (qi >= queue.length) { const s = onEnd; queue = []; onStep = onEnd = null; if (s) s(); return; }
  const it = queue[qi];
  if (onStep) onStep(it, qi);
  audio.src = it.src;
  audio.play().catch(() => { stopAudio(); toast('ما قدرنا نشغّل الصوت. تأكد من الاتصال.'); });
}
audio.addEventListener('ended', () => { qi++; setTimeout(next, queue[qi - 1] && queue[qi - 1].gap || 350); });
audio.addEventListener('error', () => { if (queue.length) { stopAudio(); toast('ما قدرنا نشغّل الصوت. تأكد من الاتصال.'); } });
let toastFn = null;
const toast = m => toastFn && toastFn(m);

// ---------- the home: the memorising tree and the list ----------
function tree(done, total) {
  // A small tree that grows a leaf for every memorised part, and blossoms when all are done.
  const leaves = [];
  const spots = [[60, 38], [44, 48], [76, 48], [34, 62], [86, 62], [52, 58], [68, 58], [42, 34], [78, 34], [60, 24], [28, 50], [92, 50], [50, 70], [70, 70], [60, 48], [36, 40], [84, 40], [60, 64]];
  for (let i = 0; i < done; i++) {
    const [x, y] = spots[i % spots.length], r = 6 + (i % 3);
    leaves.push(`<circle class="kt-leaf" style="--d:${i * 60}ms" cx="${x + (i >= spots.length ? (i % 5) - 2 : 0)}" cy="${y}" r="${r}"/>`);
  }
  const flowers = done && done === total ? spots.slice(0, 6).map(([x, y], i) => `<circle class="kt-flower" style="--d:${i * 90 + 300}ms" cx="${x}" cy="${y - 3}" r="3.2"/>`).join('') : '';
  return `<svg class="kt" viewBox="0 0 120 110" aria-hidden="true"><ellipse class="kt-ground" cx="60" cy="100" rx="46" ry="7"/>
    <path class="kt-trunk" d="M57 100c1-14 1-26-1-38-6-4-12-10-14-16m15 16c6-5 12-12 13-20M58 72c4-2 9-6 11-11"/>
    <ellipse class="kt-bud" cx="49" cy="44" rx="7" ry="4" transform="rotate(-30 49 44)"/><ellipse class="kt-bud" cx="71" cy="40" rx="7" ry="4" transform="rotate(25 71 40)"/>${leaves.join('')}${flowers}</svg>`;
}
function renderHome(el) {
  const surahs = index.filter(canMem), total = surahs.length, mem = surahs.filter(k => st.mem[k.slug]).length;
  const nextUp = index.find(k => !st.read[k.slug]) || index[0];
  let lastS = 0;
  el.innerHTML = `<div class="k-home">
    <header class="k-top">
      <div class="k-top-in"><a class="sec-back k-back" href="#sections/sighar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>الأقسام</a><p class="k-hi">أهلًا يا بطل</p><h1 class="k-h1">ركن الصغار</h1>
        <p class="k-lead">حكايات السور وقصص الأنبياء، نسمعها ونفهمها ونحفظها مع بعض.</p></div>
      <div class="k-tree">${tree(mem, total)}<span>${mem ? `حفظت ${AR(mem)} من ${AR(total)}` : 'شجرتك تكبر مع كل سورة تحفظها'}</span></div>
    </header>
    ${mem ? `<a class="k-rev" href="#kids/review"><span class="k-rev-i" aria-hidden="true">🌱</span><span><b>راجع حفظك</b><small>نسمع آية من اللي حفظتها، وانت تختار الآية اللي بعدها</small></span></a>` : ''}
    <a class="k-next" href="#kids/${nextUp.slug}" style="--h:${nextUp.hue}"><small>${st.read[nextUp.slug] ? 'ارجع لها' : 'الحكاية الجاية'}</small><b>${esc(nextUp.title)}</b><span>${esc(sub(nextUp))}</span><i>${ic.play}</i></a>
    <ol class="k-path">${index.map((k, i) => {
      const sh = shelfOf(k), head = sh !== lastS && SHELF[sh] ? `<li class="k-sep">${SHELF[sh]}</li>` : '';
      lastS = sh;
      return `${head}<li><a class="k-card${st.mem[k.slug] ? ' mem' : st.read[k.slug] ? ' read' : ''}" href="#kids/${k.slug}" style="--h:${k.hue};--i:${i}">
        <span class="k-num">${AR(i + 1)}</span><span class="k-card-in"><b>${esc(k.title)}</b><span>${esc(sub(k))} · ${ayat(k)}</span></span>
        ${st.mem[k.slug] ? `<span class="k-badge">${ic.star}حفظتها</span>` : st.read[k.slug] ? '<span class="k-badge soft">قريتها</span>' : ''}</a></li>`;
    }).join('')}</ol>
    <p class="k-note">كل الحكايات مسودة، ما راجعها مختص شرعي للحين. يا أهلنا: كل حكاية في آخرها قسم «للأهل» فيه سؤال للعشا والمصادر.</p>
  </div>`;
}

// ---------- a story ----------
function card(k, b, i) {
  const words = b.text.split(' ').map((w, j) => {
    const key = j >= b.k[0] && j < b.k[0] + b.k[1];
    return `<span class="kv-w${key ? ' key' : ''}" style="--j:${j}">${esc(w)}</span>`;
  }).join(' ');
  return `<figure class="kv" data-n="${i}" style="--h:${k.hue}">
    <div class="kv-top"><span class="kv-n">${isP(k) ? `${esc(b.sn || '')} · الآية ${AR(b.n)}` : `الآية ${AR(b.n)}`}</span>${b.i ? `<span class="kv-pic" aria-hidden="true">${b.i}</span>` : ''}</div>
    <p class="kv-t" lang="ar">${words}</p>
    <div class="kv-tools"><button type="button" class="kv-btn" data-play="${i}">${ic.play}<span>اسمعها</span></button>
      <button type="button" class="kv-btn" data-rep="${i}">${ic.rep}<span>كرّرها ٣ مرات</span></button></div>
    <figcaption class="kv-move">${ic.move}<span><b>الحركة:</b> ${esc(b.move)}</span></figcaption></figure>`;
}
const lastWord = t => t.split(' ').slice(-1)[0];
function game(k) {
  const verses = k.blocks.filter(b => b.t === 'v');
  const ends = [...new Set(verses.map(v => lastWord(v.text)))];
  return verses.map((v, i) => {
    const w = v.text.split(' '), ans = w[w.length - 1];
    let others = ends.filter(e => e !== ans);
    // a short surah has few different endings: borrow from the verses around it in the same story, never invent words
    if (others.length < 2) others = [...new Set(verses.flatMap(x => x.text.split(' ')))].filter(e => e !== ans && e.length > 2);
    const pick = others.sort((a, b) => ((a.length * 7 + i) % 5) - ((b.length * 7 + i) % 5)).slice(0, 2);
    const opts = [ans, ...pick].sort((a, b) => (a + i).localeCompare(b + i));
    return `<div class="kg-q" data-ans="${esc(ans)}"><p class="kg-v">${esc(w.slice(0, -1).join(' '))} <span class="kg-gap">؟</span></p>
      <div class="kg-opts">${opts.map(o => `<button type="button" class="kg-o">${esc(o)}</button>`).join('')}</div></div>`;
  }).join('');
}
// «رتّب الآيات»: the verses (up to six in a row), or the pieces of a story's one or two long verses.
function orderSet(k) {
  const vs = k.blocks.filter(b => b.t === 'v');
  if (vs.length >= 3) {
    const at = vs.length > 6 ? Math.floor(Math.random() * (vs.length - 5)) : 0;
    return { what: isP(k) && k.g !== 'daily' ? 'آيات الحكاية' : 'الآيات', items: vs.slice(at, at + 6).map(v => short(v.text)) };
  }
  const ps = vs.flatMap(pieces);
  return ps.length >= 3 ? { what: 'أجزاء الآية', items: ps.slice(0, 9).map(t => short(t, 5)) } : null;
}
function orderHTML(o) {
  return `<div class="ko"><ol class="ko-done" aria-live="polite"></ol>
    <div class="ko-pool">${shuffle(o.items.map((t, i) => [t, i])).map(([t]) => `<button type="button" class="ko-o">${esc(t)}</button>`).join('')}</div>
    <button type="button" class="k-chip ko-again" hidden>${ic.rep}<span>مرة ثانية</span></button></div>`;
}
// «طابق الكلمة بصورتها»: the key words that have a picture (three to five, each picture once).
function matchSet(k) {
  const seen = new Set(), pairs = [];
  for (const b of k.blocks) {
    if (b.t !== 'v' || !b.i) continue;
    const w = b.text.split(' ').slice(b.k[0], b.k[0] + b.k[1]).join(' ');
    if (seen.has(b.i) || seen.has(w)) continue;
    seen.add(b.i); seen.add(w); pairs.push([w, b.i]);
  }
  return pairs.length >= 3 ? shuffle(pairs).slice(0, 5) : null;
}
function matchHTML(pairs) {
  return `<div class="km"><div class="km-col">${shuffle(pairs.map((p, i) => [p[0], i])).map(([w, i]) => `<button type="button" class="km-o km-w" data-m="${i}">${esc(w)}</button>`).join('')}</div>
    <div class="km-col">${shuffle(pairs.map((p, i) => [p[1], i])).map(([e, i]) => `<button type="button" class="km-o km-e" data-m="${i}" aria-label="صورة">${e}</button>`).join('')}</div></div>`;
}
function renderStory(el, k) {
  const pos = index.findIndex(x => x.slug === k.slug), nx = index[pos + 1];
  let vi = 0;
  const body = k.blocks.map(b => b.t === 'p' ? `<p class="k-p">${b.h}</p>`
    : b.t === 'q' ? `<button type="button" class="k-think"><span class="k-think-q"><span class="k-think-k">فكّر</span>${b.q}</span><span class="k-think-a">${b.ans}</span></button>`
    : card(k, b, vi++)).join('');
  const verses = k.blocks.filter(b => b.t === 'v'), ord = orderSet(k), mt = matchSet(k);
  el.innerHTML = `<div class="k-story" style="--h:${k.hue}">
    <header class="k-cover"><a class="k-back" href="#kids" aria-label="رجوع لركن الصغار">${ic.back}</a>
      <span class="k-cover-pic" aria-hidden="true">${verses.map(v => v.i).filter(Boolean).slice(0, 3).join('')}</span>
      <p class="k-cover-s">${esc(sub(k))}</p><h1 class="k-cover-t">${esc(k.title)}</h1></header>
    ${picHTML('k-' + k.slug, k.title, 'k-pic')}
    <div class="k-body">${body}</div>
    <section class="k-sec"><h2 class="k-h2">لعبة: وش الكلمة الجاية؟</h2><p class="k-sec-s">اقرأ أول الآية، واختر الكلمة اللي تكمّلها.</p><div class="kg">${game(k)}</div></section>
    ${ord ? `<section class="k-sec" id="kOrd"><h2 class="k-h2">لعبة: رتّب ${ord.what}</h2><p class="k-sec-s">المس ${ord.what === 'أجزاء الآية' ? 'أجزاء الآية' : 'بدايات الآيات'} بالترتيب، من الأول للآخر.</p>${orderHTML(ord)}</section>` : ''}
    ${mt ? `<section class="k-sec" id="kMatch"><h2 class="k-h2">لعبة: طابق الكلمة بصورتها</h2><p class="k-sec-s">المس كلمة، وبعدها المس الصورة اللي تناسبها.</p>${matchHTML(mt)}</section>` : ''}
    <section class="k-sec"><h2 class="k-h2">اسمع ${isP(k) ? (verses.length > 1 ? 'آيات الحكاية' : 'الآية') : k.parts > 1 ? 'المقطع' : 'السورة'} ${verses.length > 1 ? 'كاملة' : ''}</h2><p class="k-sec-s">بصوت القارئ مشاري العفاسي، آية آية. ردّد وراه.</p>
      <div class="kl-tools"><button type="button" class="k-big" id="kAll">${ic.play}<span>شغّل</span></button>
        <button type="button" class="k-chip" id="kTimes" aria-pressed="false">${ic.rep}<span>كل آية ٣ مرات</span></button>
        <button type="button" class="k-chip" id="kHide" aria-pressed="false">${ic.eye}<span>خبّي الكلمات</span></button></div>
      <ol class="kl" id="kList">${verses.map((v, i) => `<li data-n="${i}"><span class="kl-n">${AR(v.n)}</span><span class="kl-t">${v.text.split(' ').map(w => `<span class="kl-w">${esc(w)}</span>`).join(' ')}</span></li>`).join('')}</ol></section>
    <section class="k-end"><span class="k-end-k">الفكرة الكبيرة</span><p class="k-idea">${esc(k.idea)}</p>
      <div class="k-ask"><b>سؤال لك</b><p>${esc(k.ask)}</p></div>
      <div class="k-mission"><b>مهمة اليوم</b><p>${esc(k.mission)}</p><button type="button" class="k-chip${st.mission[k.slug] ? ' on' : ''}" id="kMission">${st.mission[k.slug] ? 'سوّيتها، ما شاء الله' : 'سوّيتها!'}</button></div>
      ${!canMem(k) ? '' : `<button type="button" class="k-mem${st.mem[k.slug] ? ' on' : ''}" id="kMem">${ic.star}<span>${st.mem[k.slug] ? 'حفظتها! شجرتك كبرت' : 'حفظتها'}</span></button>`}
      ${nx ? `<a class="k-nx" href="#kids/${nx.slug}" style="--h:${nx.hue}"><small>الحكاية الجاية</small><b>${esc(nx.title)}</b><span>${esc(sub(nx))}</span></a>` : ''}
    </section>
    <details class="k-parents"><summary>للأهل</summary>
      <p><b>سؤال العشا:</b> ${esc(k.dinner)}</p>${k.parents ? `<p>${esc(k.parents)}</p>` : ''}
      <p class="k-src-h">المصادر</p><ul>${k.sources.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      <p class="k-draft">مسودة، ما راجعها مختص شرعي للحين.</p></details>
  </div>`;
  if (!st.read[k.slug]) { st.read[k.slug] = Date.now(); save(); }
  wire(el, k, verses, ord);
}
const cheer = m => { toast(m); if (window.qisasConfetti) window.qisasConfetti(['#FFC94A', '#5EC8A8', '#FF7A8A', '#6FA8FF']); };
const nope = t => { t.classList.remove('no'); void t.offsetWidth; t.classList.add('no'); };
function wire(el, k, verses, ord) {
  let pos = 0, pick = null;
  const src = i => k.audio[i];
  const cardOf = n => el.querySelector(`.kv[data-n="${n}"]`);
  const lit = n => { el.querySelectorAll('.kv.on,.kl li.on').forEach(x => x.classList.remove('on')); if (n >= 0) { const c = cardOf(n); if (c) c.classList.add('on'); const li = el.querySelector(`.kl li[data-n="${n}"]`); if (li) li.classList.add('on'); } };
  const setBtn = (b, on) => {
    if (!b) return;
    b.classList.toggle('on', on);
    b.firstElementChild.outerHTML = on ? ic.pause : b.dataset.rep != null ? ic.rep : ic.play;
    if (b.id === 'kAll') b.lastElementChild.textContent = on ? 'وقّف' : 'شغّل';
  };
  let active = null;
  const end = () => { setBtn(active, false); active = null; lit(-1); };
  // onclick, not addEventListener: #kids stays the same element from story to story, so one handler at a time
  el.onclick = e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('k-think')) { t.classList.toggle('open'); return; }
    if (t.classList.contains('ko-o')) {
      // the right one is the next in order; two buttons with the same words are both right
      if (t.textContent !== ord.items[pos]) { nope(t); return; }
      pos++;
      const box = t.closest('.ko'), li = document.createElement('li');
      li.innerHTML = `<span class="ko-n">${AR(pos)}</span>${esc(t.textContent)}`;
      box.querySelector('.ko-done').append(li); t.remove();
      if (pos === ord.items.length) { box.querySelector('.ko-again').hidden = false; cheer('رتّبتها كلها، ما شاء الله!'); }
      return;
    }
    if (t.classList.contains('ko-again')) {
      const box = t.closest('.ko'), o = orderSet(k);
      ord.items = o.items; pos = 0;
      box.outerHTML = orderHTML(o);
      return;
    }
    if (t.classList.contains('km-o')) {
      if (t.classList.contains('done')) return;
      if (!pick || pick.classList.contains('km-w') === t.classList.contains('km-w')) {
        if (pick) pick.classList.remove('sel');
        pick = t; t.classList.add('sel'); return;
      }
      if (pick.dataset.m === t.dataset.m) {
        const hue = 40 + (+t.dataset.m) * 67;
        for (const x of [pick, t]) { x.classList.remove('sel'); x.classList.add('done'); x.style.setProperty('--mh', hue); }
        pick = null;
        if (!el.querySelector('.km-o:not(.done)')) cheer('طابقتها كلها!');
      } else { nope(t); }
      return;
    }
    if (t.classList.contains('kg-o')) {
      const q = t.closest('.kg-q');
      if (q.classList.contains('done')) return;
      if (t.textContent === q.dataset.ans) {
        q.classList.add('done'); t.classList.add('yes');
        q.querySelector('.kg-gap').textContent = q.dataset.ans;
        if (!el.querySelector('.kg-q:not(.done)')) cheer('ممتاز! كمّلت كل الآيات');
      } else nope(t);
      return;
    }
    if (t.dataset.play != null || t.dataset.rep != null) {
      const vi = +(t.dataset.play ?? t.dataset.rep);
      if (active === t) { stopAudio(); return; }
      const times = t.dataset.rep != null ? 3 : 1;
      playQueue(Array.from({ length: times }, () => ({ src: src(vi), n: vi, gap: 900 })), it => lit(it.n), end);
      setBtn(active, false); active = t; setBtn(t, true);
      return;
    }
    if (t.id === 'kAll') {
      if (active === t) { stopAudio(); return; }
      const times = $('kTimes').getAttribute('aria-pressed') === 'true' ? 3 : 1;
      playQueue(verses.flatMap((v, vi) => Array.from({ length: times }, (_, r) => ({ src: src(vi), n: vi, gap: r < times - 1 ? 1200 : 600 }))), it => {
        lit(it.n);
        const li = el.querySelector(`.kl li[data-n="${it.n}"]`);
        if (li && li.getBoundingClientRect().top > innerHeight - 140) li.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
      }, end);
      setBtn(active, false); active = t; setBtn(t, true);
      return;
    }
    if (t.id === 'kTimes' || t.id === 'kHide') {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', on); t.classList.toggle('on', on);
      if (t.id === 'kHide') { $('kList').classList.toggle('hide', on); $('kList').querySelectorAll('.kl-w.show').forEach(w => w.classList.remove('show')); }
      return;
    }
    if (t.id === 'kMission') {
      st.mission[k.slug] = st.mission[k.slug] ? 0 : Date.now(); if (!st.mission[k.slug]) delete st.mission[k.slug]; save();
      t.classList.toggle('on', !!st.mission[k.slug]); t.textContent = st.mission[k.slug] ? 'سوّيتها، ما شاء الله' : 'سوّيتها!';
      return;
    }
    if (t.id === 'kMem') {
      const on = !st.mem[k.slug];
      if (on) st.mem[k.slug] = Date.now(); else delete st.mem[k.slug];
      save();
      t.classList.toggle('on', on); t.lastElementChild.textContent = on ? 'حفظتها! شجرتك كبرت' : 'حفظتها';
      if (on) { if (window.qisasConfetti) window.qisasConfetti(['#5EC8A8', '#FFC94A', '#8BD86B']); toast('ورقة جديدة في شجرتك'); }
    }
  };
  // In «خبّي الكلمات» a tap on a hidden word shows it.
  $('kList').addEventListener('click', e => { const w = e.target.closest('.kl-w'); if (w && $('kList').classList.contains('hide')) w.classList.add('show'); });
}

// ---------- «راجع حفظك»: a verse from what the child memorised, and three beginnings to pick the one after it ----------
function reviewPool() {
  const m = index.filter(k => canMem(k) && st.mem[k.slug]);
  return m.length ? m : index.filter(k => canMem(k) && st.read[k.slug]);
}
function reviewRound(el, mine) {
  const pool = reviewPool();
  if (!pool.length) {
    el.innerHTML = `<div class="k-home"><a class="k-back k-back-in" href="#kids" aria-label="رجوع لركن الصغار">${ic.back}</a>
      <p class="k-wait">اقرأ حكاية سورة واحفظها، وبعدها تعال نراجع مع بعض.</p></div>`;
    return;
  }
  const k0 = pool[Math.floor(Math.random() * pool.length)];
  loadStory(k0.slug).then(k => {
    if (decodeURIComponent(location.hash.slice(1)) !== mine) return;
    const vs = k.blocks.filter(b => b.t === 'v');
    // one long verse: its pieces (no recitation for a piece); otherwise the verses with their recitation
    const byVerse = vs.length >= 2;
    const units = byVerse ? vs.map((v, i) => ({ t: v.text, a: k.audio[i] })) : vs.flatMap(pieces).map(t => ({ t }));
    if (units.length < 3) { reviewRound(el, mine); return; }
    const i = Math.floor(Math.random() * (units.length - 1)), ans = short(units[i + 1].t);
    const others = shuffle([...new Set(units.map(u => short(u.t)).filter(x => x !== ans))]).slice(0, 2);
    el.innerHTML = `<div class="k-story k-review" style="--h:${k.hue}">
      <header class="k-cover k-cover-sm"><a class="k-back" href="#kids" aria-label="رجوع لركن الصغار">${ic.back}</a>
        <p class="k-cover-s">راجع حفظك · ${esc(sub(k))}</p><h1 class="k-cover-t">وش ${byVerse ? 'الآية' : 'اللي'} بعدها؟</h1></header>
      <div class="k-sec"><figure class="kv on"><div class="kv-top"><span class="kv-n">${esc(k.title)}</span></div>
        <p class="kv-t" lang="ar">${esc(units[i].t)}</p>
        ${units[i].a ? `<div class="kv-tools"><button type="button" class="kv-btn" id="krPlay">${ic.play}<span>اسمعها</span></button></div>` : ''}</figure>
      <p class="k-sec-s">وش ${units[i].a ? 'الآية' : 'الجزء'} اللي بعدها؟ اختر بدايتها.</p>
      <div class="kr-opts">${shuffle([ans, ...others]).map(o => `<button type="button" class="kg-o kr-o">${esc(o)}</button>`).join('')}</div>
      <div class="kr-next" hidden><p class="kr-full" lang="ar">${esc(units[i + 1].t)}</p>
        <button type="button" class="k-big" id="krMore">${ic.rep}<span>وحدة ثانية</span></button></div></div></div>`;
    const play = (u, b) => { if (!u.a) return; playQueue([{ src: u.a, n: 0 }], null, () => b && b.classList.remove('on')); if (b) b.classList.add('on'); };
    el.onclick = e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.id === 'krPlay') { play(units[i], t); return; }
      if (t.id === 'krMore') { stopAudio(); reviewRound(el, mine); return; }
      if (t.classList.contains('kr-o')) {
        const box = el.querySelector('.kr-opts');
        if (box.classList.contains('done')) return;
        if (t.textContent !== ans) { nope(t); toast('قريب! جرّب مرة ثانية'); return; }
        box.classList.add('done'); t.classList.add('yes');
        el.querySelector('.kr-next').hidden = false;
        play(units[i + 1]);
        cheer('صح! الله يحفظك');
      }
    };
    if (units[i].a && !still()) setTimeout(() => { if (decodeURIComponent(location.hash.slice(1)) === mine) play(units[i], el.querySelector('#krPlay')); }, 400);
  }).catch(() => { el.innerHTML = '<p class="k-wait">ما قدرنا نفتح المراجعة. تأكد من الاتصال وجرّب مرة ثانية.</p>'; });
}

// ---------- routing ----------
const VIEWS = ['kids'];
const route = h => (h === 'kids' || /^kids\/[a-z0-9-]+$/.test(h)) && 'kids';
const deep = (v, h) => v === 'kids' && h.startsWith('kids/');
function show(v, h, kit) {
  if (v !== 'kids') { stopAudio(); return; }
  if (kit && kit.toast) toastFn = kit.toast;
  stopAudio();
  const el = $('kids'), mine = h;
  document.title = 'ركن الصغار · قصص السور';
  el.innerHTML = '<p class="k-wait">لحظة...</p>';
  const fail = () => { el.innerHTML = '<p class="k-wait">ما قدرنا نفتح ركن الصغار. تأكد من الاتصال وجرّب مرة ثانية.</p>'; };
  loadIndex().then(() => {
    if (decodeURIComponent(location.hash.slice(1)) !== mine) return;
    el.onclick = null;
    if (h === 'kids') { renderHome(el); return; }
    const slug = h.slice(5);
    if (slug === 'review') { reviewRound(el, mine); return; }
    if (!index.some(k => k.slug === slug)) { location.hash = 'kids'; return; }
    return loadStory(slug).then(k => { if (decodeURIComponent(location.hash.slice(1)) === mine) renderStory(el, k); });
  }).catch(fail);
}
return { views: VIEWS, route, show, deep };
})();
