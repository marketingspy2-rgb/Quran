// «من كل مثل» (scripts/mathal.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI.
// A home with the count (the stated parables of the whole mushaf, the hidden ones, the sent ones), «من وين أخذ القرآن
// صوره؟» (the elements of the pictures: water, fire, light, plants... each opening its parables), and the shelves.
// Each entry may open with a short film (auto-playing scenes with captions inside the stage), then its verses, then
// «الصورة والمعنى» (the picture and what it stands for, row by row), the story, and «وأنت؟». A hidden parable shows the
// saying of the people first; a sent one ends with «متى تستشهد بها؟».
// #mathal/j[/<side>|/an-<element>] is the whole inventory, #mathal/s/<surah> the parables of one surah (the story of a
// surah links here from its chip «أمثال السورة»), #mathal/m how we counted. Motion stops under prefers-reduced-motion.
const MATHAL = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return { chip: () => '' };
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, fold, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const S_ID = 'mathal';
const ic = {
  eq: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h6M4 15h6M14 9h6M14 15h6"/><path d="M11 12h2"/></svg>',
  you: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.5L16.5 4 20 7.5 7.5 20z"/><path d="M8 12.5l1.5 1.5M10.5 10l1.5 1.5M13 7.5l1.5 1.5"/></svg>',
  quote: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17c0-4 1.5-7 5-9M14 17c0-4 1.5-7 5-9"/><circle cx="7" cy="15.5" r="2"/><circle cx="16" cy="15.5" r="2"/></svg>',
  hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v9M8.5 6v7.5M15.5 6v7.5M5.5 10v4.5a6.5 6.5 0 0013 0V9"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
};
// The elements of the pictures, each with a hue and a small drawing.
const EL = {
  ma: [200, '<path d="M12 4c3 4.5 5 7.4 5 10a5 5 0 01-10 0c0-2.6 2-5.5 5-10z"/>'],
  nar: [18, '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.6 3-5.6 3.6-9.3 2.4 1.3 3.4 3.6 3.4 5.3 1-.6 1.6-1.7 1.8-3 2.2 1.8 4.2 4.3 4.2 7 0 3.6-2.6 6.2-6.5 6.2z"/>'],
  nur: [45, '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>'],
  nabat: [120, '<path d="M12 21v-9M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 15c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z"/>'],
  hayawan: [30, '<ellipse cx="12" cy="16" rx="4.5" ry="3.6"/><circle cx="6" cy="10.5" r="1.8"/><circle cx="9.5" cy="6.5" r="1.8"/><circle cx="14.5" cy="6.5" r="1.8"/><circle cx="18" cy="10.5" r="1.8"/>'],
  tayr: [190, '<path d="M3 12c4-1 6 1 9 4 3-3 5-5 9-4M12 16V9"/>'],
  hashara: [80, '<ellipse cx="12" cy="13" rx="3" ry="4"/><circle cx="12" cy="7.5" r="2"/><path d="M9 11l-4-2M9 14l-4 1M15 11l4-2M15 14l4 1"/>'],
  bina: [25, '<path d="M4 20V10l8-6 8 6v10zM10 20v-5h4v5"/>'],
  ard: [95, '<path d="M3 19l6-10 4 6 3-4 5 8z"/>'],
  sama: [215, '<path d="M7 17a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 0117 17zM9 20l-1 2M13 20l-1 2"/>'],
  bahr: [205, '<path d="M3 9c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 14c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 19c3 0 3-2 6-2s3 2 6 2 3-2 6-2"/>'],
  insan: [330, '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>'],
  qarya: [40, '<path d="M3 20V11l4-3 4 3v9M11 20v-6l5-4 5 4v6M3 20h18"/>'],
  mal: [55, '<circle cx="12" cy="12" r="7.5"/><path d="M14.5 9.5c-.6-.9-1.5-1.3-2.5-1.3-1.5 0-2.5.8-2.5 1.9 0 2.6 5 1.4 5 4 0 1.2-1.1 2-2.6 2-1.1 0-2.1-.5-2.6-1.4M12 6.5v1.7M12 15.9v1.6"/>'],
  kitab: [262, '<path d="M5 4.5h5.5A2.5 2.5 0 0113 7v13a2 2 0 00-2-2H5zM19 4.5h-5.5A2.5 2.5 0 0011 7v13a2 2 0 012-2h6z"/>'],
  mawt: [280, '<path d="M12 21V9M12 9c-2-3-5-4-8-3 1 3 4 5 8 3zM12 9c2-3 5-4 8-3-1 3-4 5-8 3z"/>'],
};
const elIcon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${(EL[k] || EL.insan)[1]}</svg>`;
const passage = v => { const [f] = v.a.split('-').map(Number); return v.t.map((t, i) => `${esc(t)} <span class="anum" aria-label="آية ${AR(f + i)}">${AR(f + i)}</span>`).join(' '); };

function mcard(s, d, e, i) {
  const g = d.group[e.g], v = e.v[0];
  return `<a class="mt-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)};--i:${Math.min(i, 14)}">
    ${e.kamin ? `<span class="mt-card-k">«${esc(e.kamin.m)}»</span>` : ''}<b>${esc(e.t)}</b><small>${esc(e.h)}</small>
    ${v ? `<span class="mt-card-s">سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}${FILMS[e.film || e.id] ? ` <i class="mt-card-f">${ic.play}فيلم</i>` : ''}</span>` : ''}</a>`;
}

UI[S_ID] = {
  home(s, d) {
    const S = d.stats || { n: 0, side: {}, an: {} };
    const read = d.items.filter(e => isRead(s, e.id)).length;
    const ans = Object.entries(S.an || {}).sort((a, b) => b[1] - a[1]);
    let i = 0;
    const shelf = k => { const list = d.items.filter(e => e.g === k); if (!list.length) return ''; const g = d.group[k];
      return `<h2 class="x-h2 mt-shelf" id="xg-${k}" style="${hue(g.h)}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small>${S.side && S.side[k] ? `<a href="#${s}/j/${k}">${AR(S.side[k])} مثل${I.chev}</a>` : ''}</h2>
        <div class="mt-cards">${list.map(e => mcard(s, d, e, i++)).join('')}</div>`; };
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(d.items.length)} مدخل`}</span>`)}
      <p class="x-sub mt-intro">الله يقول: «وَلَقَدْ صَرَّفْنَا فِي هَٰذَا الْقُرْآنِ لِلنَّاسِ مِنْ كُلِّ مَثَلٍ». المثل صورة تشوفها بعينك، تفهم منها معنى ما تشوفه. هنا جمعنا كل مثل استخرجه العلماء من القرآن: الصورة، ووش تعني، ووين أنت منها.</p>
      ${S.n ? `<section class="mt-count" aria-label="الأمثال بالأرقام">
        <a class="mt-count-big" href="#${s}/j"><span class="mt-count-n" data-n="${S.n}">${AR(S.n)}</span><span class="mt-count-l">مثل مصرّح في القرآن<small>في ${AR(S.surahs)} سورة. وكلمة «مَثَل» بصيغها جت ${AR(d.words || 0)} مرة في ${AR(d.wordVerses || 0)} آية</small></span>${I.chev}</a>
        <div class="mt-count-row">
          ${S.kamina ? `<a href="#xg-kamina"><b>${AR(S.kamina)}</b>مثل كامن<small>مثل يقوله الناس، ومعناه في آية</small></a>` : ''}
          ${S.mursala ? `<a href="#xg-mursala"><b>${AR(S.mursala)}</b>آية صارت مثل<small>جمل من القرآن على ألسنة الناس</small></a>` : ''}
          ${S.khusum ? `<a href="#${s}/j/khusum"><b>${AR(S.khusum)}</b>أمثال الخصوم<small>مثل ضربوه، والقرآن رد عليه</small></a>` : ''}
        </div></section>` : ''}
      ${ans.length ? `<section class="mt-els" aria-label="من وين أخذ القرآن صوره؟"><h2 class="x-h2">من وين أخذ القرآن صوره؟<small>اختر عنصر، وشوف كل الأمثال اللي فيه</small></h2>
        <div class="mt-els-grid">${ans.map(([k, n], j) => `<a href="#${s}/j/an-${k}" style="--h:${(EL[k] || EL.insan)[0]};--j:${j}"><span class="mt-el-ic">${elIcon(k)}</span><b>${esc((d.an || {})[k] || k)}</b><small>${AR(n)}</small></a>`).join('')}</div></section>` : ''}
      ${searchBox()}<div id="xMain">
      ${d.groups.map(([k]) => shelf(k)).join('')}
      ${S.n ? `<div class="mt-go"><a class="btn primary" href="#${s}/j">${ic.list}كل أمثال القرآن بترتيب المصحف</a><a class="btn ghost" href="#${s}/m">${ic.ruler}كيف جمعناها؟</a></div>` : ''}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const n = K.root().querySelector('.mt-count-n');
    if (n && !still()) { const to = +n.dataset.n, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1200); n.textContent = AR(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  },
  route(s, d, kind, id) {
    if (kind === 'j') { jardScreen(s, d, id && id.startsWith('an-') ? { an: id.slice(3) } : { side: id || '' }); return true; }
    if (kind === 's') { jardScreen(s, d, { surah: +id }); return true; }
    if (kind === 'm') { methodScreen(s, d); return true; }
    return false;
  },
  head(s, d, e) {
    const f = FILMS[e.film || e.id];
    return `${f ? filmHTML(e, f) : ''}${e.kamin ? `<figure class="mt-kamin"><span class="mt-k">${ic.quote}مثل يقوله الناس</span><blockquote>«${esc(e.kamin.m)}»</blockquote>
      <figcaption>هذا من كلام الناس، مو من القرآن. والعلماء لقوا معناه في الآية اللي تحت. <small>${esc(e.kamin.n)}، ${esc(pageAr(e.kamin.p))}</small></figcaption></figure>` : ''}`;
  },
  mid(s, d, e) {
    if (!e.jadwal) return '';
    return `<section class="mt-tab" aria-label="الصورة والمعنى"><span class="mt-k">${ic.eq}الصورة والمعنى</span>
      <div class="mt-tab-h" aria-hidden="true"><span>${e.g === 'khusum' ? 'مثلهم' : 'في الصورة'}</span><span>${e.g === 'khusum' ? 'ورد القرآن' : 'في الحقيقة'}</span></div>
      <ol>${e.jadwal.map((r, k) => `<li style="--k:${k}"><span class="mt-tab-a">${esc(r[0])}</span><i aria-hidden="true"></i><span class="mt-tab-b">${esc(r[1])}</span></li>`).join('')}</ol></section>`;
  },
  after(s, d, e) {
    return `${e.adab ? `<div class="mt-adab"><span class="mt-k">${ic.hand}متى تستشهد بها؟</span><p>${prose(e.adab)}</p></div>` : ''}
      ${e.ant ? `<div class="mt-ant"><span class="mt-k">${ic.you}وأنت؟</span><p>${prose(e.ant)}</p></div>` : ''}
      ${e.jard ? `<a class="md-all" href="#${s}/s/${e.jard.split(':')[0]}">${ic.list}كل أمثال سورة ${d.names[+e.jard.split(':')[0] - 1]}${I.chev}</a>` : ''}
      ${e.g === 'fahm' && d.stats && d.stats.n ? `<a class="md-all" href="#${s}/j">${ic.list}كل أمثال القرآن (${AR(d.stats.n)})${I.chev}</a>` : ''}`;
  },
  wireEntry(s, d, e) {
    const f = FILMS[e.film || e.id]; if (f) wireFilm(e, f);
    const tab = K.root().querySelector('.mt-tab');
    if (tab && !still() && 'IntersectionObserver' in window) { tab.classList.add('wait'); const show = () => { tab.classList.remove('wait'); tab.classList.add('go'); io.disconnect(); }; const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) show(); }, { threshold: .12 }); io.observe(tab); }
  },
};
const pageAr = p => { const d = n => String(n).replace(/\d/g, c => '٠١٢٣٤٥٦٧٨٩'[c]); const [v, pg] = String(p).split('/'); return +v > 1 ? `ج${d(v)} ص${d(pg)}` : `ص${d(pg)}`; };

// ---------- the inventory ----------
let J = null;
async function jard() { return J ||= await fetch(`extra/${S_ID}-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { J = null; throw e; }); }
async function jardScreen(s, d, o) {
  const hash = decodeURIComponent(location.hash.slice(1));
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let all; try { all = await jard(); } catch (e) { K.root().innerHTML = '<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>'; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== hash) return;
  if (o.surah && !(o.surah >= 1 && o.surah <= 114)) return K.notFound(s);
  const f = { side: o.side && d.group[o.side] ? o.side : '', an: o.an && EL[o.an] ? o.an : '', q: '', b: false };
  const base = o.surah ? all.items.filter(v => v.s === o.surah) : all.items;
  const ents = o.surah ? d.items.filter(e => e.g !== 'fahm' && !e.jard && e.v.some(v => v.s === o.surah)) : [];
  const sides = d.groups.filter(([k]) => base.some(v => v.g === k));
  const g = f.side ? d.group[f.side] : { h: f.an ? EL[f.an][0] : K.SEC[s].hue };
  const title = o.surah ? `أمثال سورة ${all.names[o.surah - 1]}` : f.an ? `أمثال فيها ${(d.an || {})[f.an] || ''}` : 'كل أمثال القرآن، بترتيب المصحف';
  K.root().innerHTML = `<div class="mt-j" style="${hue(g.h)}"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${f.an ? elIcon(f.an) : ic.list}${o.surah ? 'من كل مثل' : 'جرد الأمثال'}</span><h1 class="x-h1">${esc(title)}</h1>
    <p class="x-sub">${o.surah ? 'كل مثل في هالسورة: الصورة، ولمين انضربت، ووش معناها. واللي له شرح كامل تقدر تفتحه.' : 'كل مثل مصرّح في القرآن: الآية سمّته مثل، أو نص مفسر إنه مثل مضروب. لكل مثل: لمين انضرب، والصورة، والمعنى، وكلام المفسر.'}</p>
    ${!o.surah && !f.an && sides.length > 1 ? `<div class="mt-tags" role="group" aria-label="الموضوع"><button type="button" data-side="" aria-pressed="${!f.side}">الكل <small>${AR(base.length)}</small></button>${sides.map(([k, t, h]) => `<button type="button" data-side="${k}" aria-pressed="${f.side === k}" style="--h:${h}"><i></i>${esc(t)} <small>${AR(base.filter(v => v.g === k).length)}</small></button>`).join('')}</div>` : ''}
    ${!o.surah ? `<label class="x-search">${I.search}<input id="mtQ" type="search" placeholder="دوّر: نار، شجرة، المنافقين..." autocomplete="off" enterkeyhint="search"></label>` : ''}
    <label class="mt-b"><input type="checkbox" id="mtB"> اعرض كمان الأمثال اللي قال بها بعض المفسرين بس</label>
    <p class="kh-countline mt-countline" id="mtCount" aria-live="polite"></p>
    <div class="mt-vs" id="mtVs"></div>
    ${ents.length ? `<h2 class="x-h2">ومن هالسورة كمان</h2><div class="mt-cards">${ents.map((e, k) => mcard(s, d, e, k)).join('')}</div>` : ''}
    ${draftNote}</div>`;
  window.scrollTo(0, 0);
  const one = v => { const gg = d.group[v.g], e = v.e && d.byId[v.e];
    return `<figure class="mt-v${v.r === 'B' ? ' b' : ''}" style="--h:${gg.h}"><span class="mt-v-tag"><i></i>${esc(gg.t)}${v.r === 'B' ? '<em>قول بعض المفسرين</em>' : v.k ? '<em>الآية سمّته مثل</em>' : ''}</span>
      <blockquote>${passage(v)}</blockquote><figcaption>سورة ${all.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption>
      <dl class="mt-v-dl"><div><dt>لمين انضرب؟</dt><dd>${esc(v.l)}</dd></div><div><dt>الصورة</dt><dd>${esc(v.p)}</dd></div><div><dt>المعنى</dt><dd>${esc(v.m)}</dd></div></dl>
      <div class="mt-v-an">${v.an.map(k => `<a href="#${s}/j/an-${k}" style="--h:${(EL[k] || EL.insan)[0]}">${elIcon(k)}${esc((d.an || {})[k] || k)}</a>`).join('')}</div>
      ${v.d ? `<p class="mt-v-d">«${esc(v.d.q)}» <small>${esc(v.d.n)}</small></p>` : ''}
      ${e ? `<a class="mt-v-go" href="#${s}/e/${e.id}">اقرأ القصة كاملة${I.chev}</a>` : ''}</figure>`; };
  const apply = () => {
    const w = fold(f.q.trim());
    const list = base.filter(v => (f.b || v.r === 'A' || o.surah) && (!f.side || v.g === f.side) && (!f.an || v.an.includes(f.an)) &&
      (!w || fold(v.t.join(' ') + ' ' + v.l + ' ' + v.p + ' ' + v.m + ' ' + all.names[v.s - 1]).includes(w)));
    const pool = base.filter(v => f.b || v.r === 'A' || o.surah);
    K.root().querySelectorAll('.mt-tags button small').forEach(x => { const k = x.parentNode.dataset.side; x.textContent = AR(pool.filter(v => !k || v.g === k).length); });
    $('mtVs').innerHTML = list.length ? list.map(one).join('') : '<div class="x-empty"><p>ما فيه أمثال بهالاختيار.</p></div>';
    $('mtCount').textContent = `${AR(list.length)} مثل`;
    if (!still()) [...$('mtVs').children].slice(0, 8).forEach((c, k) => c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: k * 30, fill: 'backwards' }));
  };
  if (o.surah) $('mtB').closest('label').hidden = true;
  $('mtB').onchange = ev => { f.b = ev.target.checked; apply(); };
  K.root().querySelectorAll('.mt-tags button').forEach(b => b.onclick = () => { f.side = b.dataset.side; K.root().querySelectorAll('.mt-tags button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  let qt = 0; if ($('mtQ')) $('mtQ').oninput = ev => { clearTimeout(qt); qt = setTimeout(() => { f.q = ev.target.value; apply(); }, 180); };
  apply();
}

// ---------- how we counted ----------
async function methodScreen(s, d) {
  const S = d.stats; if (!S || !S.n) return K.notFound(s);
  let all = { skip: [], kinds: {} }; try { all = await jard(); } catch (e) {}
  if (decodeURIComponent(location.hash.slice(1)) !== `${s}/m`) return;
  const kinds = {}; for (const o of all.skip) (kinds[o.k] ||= []).push(o);
  K.root().innerHTML = `<div class="mt-m"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.ruler}طريقتنا في الجمع</span><h1 class="x-h1">كيف جمعنا أمثال القرآن؟</h1>
    <p class="x-sub">العلماء يقسمون أمثال القرآن ثلاثة أنواع، وكل نوع جمعناه بطريقة.</p>
    <div class="kh-mbig"><span><b>${AR(S.A)}</b>مثل واضح</span><span><b>${AR(S.B)}</b>قال به بعضهم</span><span><b>${AR(S.kamina + S.mursala)}</b>كامن ومرسل</span></div>
    <h2 class="x-h2">الأمثال المصرّحة</h2>
    <p class="kh-mp">قرينا القرآن كله آية آية، ووقفنا عند كل كلمة «مثل» (جت ${AR(d.words || 0)} مرة في ${AR(d.wordVerses || 0)} آية). وبعضها مو مثل مضروب: مرة تعني الصفة، ومرة تعني الشبيه. وبعدين دورنا على الصور اللي ما فيها كلمة «مثل» بس شبّهت حال بحال (مثل السراب، وباسط كفيه إلى الماء)، وما أدخلناها إلا إذا نص مفسر معتبر إنها مثل. واللي قال بها مفسر واحد بس أو فيها خلاف، تلقاها في الجرد بعلامة «قول بعض المفسرين».</p>
    <h2 class="x-h2">الكامنة والمرسلة</h2>
    <p class="kh-mp">الكامنة: سأل رجل العالم الحسين بن الفضل: تطلّع أمثال العرب من القرآن؟ قال نعم، وذكر أمثال يقولها الناس ووين معناها في القرآن. والمرسلة: جمل من القرآن صارت الناس تقولها مثل الأمثال. القائمتين نقلها السيوطي في الإتقان، وأخذناها منه.</p>
    ${all.skip.length ? `<h2 class="x-h2">ووش ما حسبناه؟</h2><p class="kh-mp">هذي الآيات فيها كلمة «مثل» بس ما هي مثل مضروب، وقدام كل وحدة ليش.</p>
      ${Object.entries(kinds).map(([k, list]) => `<details class="x-more kh-mskip"><summary>${esc(all.kinds[k] || k)} (${AR(list.length)})</summary>${list.map(o => `<p><b>سورة ${all.names[o.s - 1]} · ${ayahLabel(o.a)}</b>${esc(o.d)}</p>`).join('')}</details>`).join('')}` : ''}
    <p class="kh-mp">الجمع اجتهاد بمنهج واضح، وممكن غيرنا يعدّها بطريقة ثانية. المهم إن كل مثل هنا تقدر تفتحه وتقرأ آيته وكلام المفسر فيه.</p>
    <a class="btn primary kh-mgo" href="#${s}/j">${ic.list}افتح كل الأمثال</a>${draftNote}</div>`;
  window.scrollTo(0, 0);
}

// ---------- the films ----------
// A film is a list of beats on an SVG stage: each beat says a short caption and moves the scene. It starts on a tap
// (sound needs one), pauses on a tap, and ends on the verse with «شاهد مرة ثانية». Sound is made here (Web Audio).
const NS = 'http://www.w3.org/2000/svg';
const FILMS = {};
function filmHTML(e, f) {
  return `<div class="mt-film" id="mtFilm" style="--bg:${f.bg[0]};--bg2:${f.bg[1]}">
    <div class="mt-stage" id="mtStage" role="button" tabindex="0" aria-label="فيلم المثل: اضغط يسار الصورة للقطة اللي بعدها، ويمينها للي قبلها، ووسطها للإيقاف">
      <svg viewBox="0 0 400 500" aria-hidden="true" id="mtSvg"></svg>
      <div class="mt-bars" id="mtBars"></div>
      <button class="mt-mute" id="mtMute" type="button" aria-label="الصوت" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w" d="M16 9a4 4 0 010 6"/></svg></button><button class="mt-mute sn-shr" id="mtShr" type="button" aria-label="شارك المشهد">${K.I.share}</button>
      <div class="mt-pause" aria-hidden="true"><span>${ic.play}</span></div>
      <div class="mt-cap" id="mtCap" aria-live="polite"></div>
      <div class="mt-start" id="mtStart"><button type="button" id="mtGo">${ic.play}شغّل الفيلم</button><p>${esc(f.len)}</p></div>
      <div class="mt-end" id="mtEnd"><p class="v">${esc(f.end[0])}</p><p class="r">${esc(f.end[1])}</p><button type="button" id="mtAgain">شاهد مرة ثانية</button><button type="button" id="mtShare" class="sn-end-shr">شارك</button></div>
    </div></div>`;
}
function wireFilm(e, f) {
  const st = $('mtStage'); if (!st) return;
  const svg = $('mtSvg'), cap = $('mtCap'), bars = $('mtBars');
  let ac = null, muted = false;
  const el = (t, at, p = svg) => { const x = document.createElementNS(NS, t); for (const k in at) x.setAttribute(k, at[k]); p.appendChild(x); return x; };
  const snd = {
    pluck(fr = 880, v = .05) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = fr; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + .5); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .55); },
    noise(on, freq = 500, vol = .16) { if (!ac) return; if (on && !snd.w && !muted) { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = .6; const g = ac.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(vol, ac.currentTime + 1.2); n.connect(fl).connect(g).connect(ac.destination); n.start(); snd.w = { n, g }; }
      if (!on && snd.w) { const w = snd.w; snd.w = null; w.g.gain.linearRampToValueAtTime(0, ac.currentTime + 1); setTimeout(() => w.n.stop(), 1200); } },
    boom() { if (!ac || muted) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; n.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 140; const g = ac.createGain(); g.gain.setValueAtTime(.5, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + 1.9); n.connect(fl).connect(g).connect(ac.destination); n.start(); n.stop(ac.currentTime + 2); },
    buzz(on) { if (!ac) return; if (on && !snd.z && !muted) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 190; l.frequency.value = 23; lg.gain.value = 18; l.connect(lg).connect(o.frequency); g.gain.value = 0; g.gain.linearRampToValueAtTime(.012, ac.currentTime + .4); o.connect(g).connect(ac.destination); o.start(); l.start(); snd.z = { o, l, g }; }
      if (!on && snd.z) { const z = snd.z; snd.z = null; z.g.gain.linearRampToValueAtTime(0, ac.currentTime + .5); setTimeout(() => { z.o.stop(); z.l.stop(); }, 600); } },
    hum(fs = [196, 247, 294]) { if (!ac || muted) return; fs.forEach((fr, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fr; g.gain.value = 0; g.gain.linearRampToValueAtTime(.025, ac.currentTime + 1.5 + i * .3); g.gain.linearRampToValueAtTime(0, ac.currentTime + 6); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 6.2); }); },
  };
  let hush = false, said = null;
  const say = (t, small) => { if (hush) { said = [t, small]; return; } cap.classList.remove('on'); setTimeout(() => { cap.innerHTML = `${t.startsWith('﴿') ? `<span class="ayah">${esc(t)}</span>` : esc(t)}${small ? `<small>${esc(small)}</small>` : ''}`; cap.classList.add('on'); }, 350); };
  const api = { svg, el, snd, say, st, timers: [], later(fn, ms) { if (api.q) return void api.q.push([ms || 0, fn]); api.timers.push(setTimeout(fn, ms)); } };
  const scene = f.build(api);
  const B = scene.beats;
  bars.innerHTML = B.map(() => '<i><b></b></i>').join('');
  let at = -1, timer = 0, paused = false, left = 0, t0 = 0;
  const prog = () => [...bars.children].forEach((x, i) => { x.classList.toggle('done', i < at); const b = x.firstChild;
    if (i === at) { const ms = B[at].ms; b.style.transition = 'none'; b.style.width = '0'; requestAnimationFrame(() => { b.style.transition = `width ${ms}ms linear`; b.style.width = '100%'; }); }
    else if (i > at) { b.style.transition = 'none'; b.style.width = '0'; } });
  const step = () => { at++; if (at >= B.length) { st.classList.add('over'); cap.classList.remove('on'); return; } prog(); B[at].go(); left = B[at].ms; t0 = Date.now(); timer = setTimeout(step, left); };
  const stop = () => { clearTimeout(timer); api.timers.forEach(clearTimeout); api.timers = []; snd.noise(false); snd.buzz(false); };
  const begin = () => { stop(); scene.reset(); st.classList.remove('over', 'paused'); paused = false; at = -1;
    if (still()) { at = B.length - 1; prog(); B.forEach(b => b.still && b.still()); say(scene.stillCap || f.end[0]); st.classList.add('over'); return; } step(); };
  $('mtGo').onclick = ev => { ev.stopPropagation(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {} $('mtStart').remove(); begin(); };
  $('mtAgain').onclick = ev => { ev.stopPropagation(); begin(); };
  const toggle = () => { if ($('mtStart') || st.classList.contains('over')) return; paused = !paused; st.classList.toggle('paused', paused);
    const cb = bars.children[at] && bars.children[at].firstChild;
    if (paused) { clearTimeout(timer); left -= Date.now() - t0; if (cb) { cb.style.width = getComputedStyle(cb).width; cb.style.transition = 'none'; } if (ac) ac.suspend(); }
    else { t0 = Date.now(); timer = setTimeout(step, Math.max(300, left)); if (cb) { cb.style.transition = `width ${left}ms linear`; cb.style.width = '100%'; } if (ac) ac.resume(); } };
  // Tap left / swipe left = next beat, right = the one before: reset and replay the earlier beats at once, then play.
  const jump = i => { if ($('mtStart') || i < 0 || i > B.length) return;
    stop(); paused = false; st.classList.remove('paused', 'over'); if (ac && ac.state === 'suspended') ac.resume();
    const m = muted; scene.reset(); said = null; cap.classList.remove('on');
    K.replayBeats(st, api, B, i, on => { hush = on; muted = on ? true : m; if (!on) { snd.noise(false); snd.buzz(false); } });
    if (i >= B.length) { at = B.length - 1; prog(); at = B.length; [...bars.children].forEach(x => x.classList.add('done')); st.classList.add('over'); cap.classList.remove('on'); return; }
    if (said) say(...said);
    at = i - 1; step(); if (still()) clearTimeout(timer); };
  const play = () => { if (!$('mtStart')) return false; $('mtGo').click(); return true; };
  K.stageNav(st, { next: () => play() || jump(st.classList.contains('over') ? B.length + 1 : at + 1),
    prev: () => play() || jump(st.classList.contains('over') ? B.length - 1 : at - 1),
    toggle: () => play() || (still() ? jump(st.classList.contains('over') ? 0 : at + 1) : toggle()) });
  const share = () => { K.stageShare({ k: 'note', label: K.SEC[S_ID] ? K.SEC[S_ID].t : '', title: e.t, text: `${f.end[0]}\n${f.end[1]}`, at: e.v && e.v[0] ? { s: e.v[0].s, a: e.v[0].a, q: e.v[0].q } : null, num: e.v && e.v[0] ? e.v[0].s : null, link: `${S_ID}/e/${e.id}`, src: [...new Set((e.src || []).map(x => x.n))].join('، '), id: 'mtf' + e.id }); };
  $('mtShr').onclick = ev => { ev.stopPropagation(); share(); };
  $('mtShare').onclick = ev => { ev.stopPropagation(); share(); };
  $('mtMute').onclick = ev => { ev.stopPropagation(); muted = !muted; $('mtMute').setAttribute('aria-pressed', String(muted)); if (muted) { snd.noise(false); snd.buzz(false); } };
  // Leaving the entry stops the film and its sound.
  const off = () => { stop(); if (ac) ac.close().catch(() => {}); window.removeEventListener('hashchange', off); };
  window.addEventListener('hashchange', off);
  scene.reset();
}

// بيت العنكبوت (العنكبوت ٤١): a spider weaves its house with care; a breath of wind takes it; those who take protectors
// besides Allah are left with nothing, and the believer holds a rope that does not break.
FILMS.ankabut = {
  bg: ['#1b2440', '#8a5a4a'], len: 'أقل من دقيقة · بصوت هادئ',
  end: ['﴿مَثَلُ الَّذِينَ اتَّخَذُوا مِنْ دُونِ اللَّهِ أَوْلِيَاءَ كَمَثَلِ الْعَنْكَبُوتِ اتَّخَذَتْ بَيْتًا ۖ وَإِنَّ أَوْهَنَ الْبُيُوتِ لَبَيْتُ الْعَنْكَبُوتِ ۖ لَوْ كَانُوا يَعْلَمُونَ﴾', 'العنكبوت ٤١'],
  build({ svg, el, snd, say, st, later }) {
    svg.innerHTML = `<defs><filter id="mtGl"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="mtLt" cx="50%" cy="0%" r="70%"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient></defs>
      <g class="stars"></g><g stroke="#2a2018" fill="none" stroke-linecap="round"><path d="M-10 70 C 60 60, 120 40, 190 52 C 250 62, 300 40, 420 30" stroke-width="10"/><path d="M190 52 C 200 30, 215 18, 232 10" stroke-width="5"/><path d="M330 38 C 350 80, 372 120, 410 150" stroke-width="6"/><path d="M-10 300 C 30 310, 50 330, 70 360" stroke-width="6"/></g>
      <rect class="ropeglow" x="120" y="0" width="160" height="500" fill="url(#mtLt)"/><g class="web"></g>
      <path class="rope" d="M200 -10 C 196 80, 204 160, 200 260 C 197 320, 203 380, 200 420"/><g class="ghosts"></g>
      <g class="sp" transform="translate(200,-40)"><line class="silk" x1="0" y1="-400" x2="0" y2="0" stroke="#f3eee6" stroke-width=".8"/><g fill="#16110d"><ellipse cx="0" cy="0" rx="6.5" ry="8"/><circle cx="0" cy="-9" r="4.2"/>
      <g stroke="#16110d" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M-5 -3 L-15 -12 L-20 -4"/><path d="M-5 0 L-17 -2 L-23 6"/><path d="M-5 3 L-15 8 L-18 17"/><path d="M-4 6 L-11 15 L-12 24"/><path d="M5 -3 L15 -12 L20 -4"/><path d="M5 0 L17 -2 L23 6"/><path d="M5 3 L15 8 L18 17"/><path d="M4 6 L11 15 L12 24"/></g></g></g>`;
    const q = c => svg.querySelector(c), web = q('.web'), spider = q('.sp'), silk = q('.silk'), rope = q('.rope'), glow = q('.ropeglow');
    const C = { x: 200, y: 200 }, N = 12, R = [150, 158, 140, 165, 150, 145, 160, 150, 142, 162, 148, 155];
    const frame = R.map((r, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N + (i % 2 ? .08 : -.05); return { x: C.x + r * Math.cos(a), y: C.y + r * Math.sin(a) * .98 }; });
    const line = (A, B, cls, d) => { const L = Math.hypot(A.x - B.x, A.y - B.y) + 2; const e = el('path', { class: 'th ' + cls, d: d || `M${A.x.toFixed(1)} ${A.y.toFixed(1)} L${B.x.toFixed(1)} ${B.y.toFixed(1)}`, 'stroke-dasharray': L, 'stroke-dashoffset': L }, web); e.L = L; return e; };
    const spokes = frame.map(p => line(C, p, 'spoke')), rim = frame.map((p, i) => line(p, frame[(i + 1) % N], 'spoke')), rings = [];
    for (let k = 0; k < 9; k++) { const t = .16 + k * .09; for (let i = 0; i < N; i++) { const a = frame[i], b = frame[(i + 1) % N], p = (f, s) => ({ x: C.x + (f.x - C.x) * s, y: C.y + (f.y - C.y) * s });
      const A = p(a, t + i * .0075), B = p(b, t + (i + 1) * .0075), mx = (A.x + B.x) / 2 + (C.x - (A.x + B.x) / 2) * .04, my = (A.y + B.y) / 2 + (C.y - (A.y + B.y) / 2) * .04;
      rings.push(line(A, B, 'ring', `M${A.x.toFixed(1)} ${A.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`)); if ((i + k) % 3 === 0) el('circle', { class: 'dew', cx: mx.toFixed(1), cy: my.toFixed(1), r: 1.3 }, web); } }
    const all = [...spokes, ...rim, ...rings];
    for (let i = 0; i < 40; i++) el('circle', { cx: Math.random() * 400, cy: Math.random() * 260, r: Math.random() * 1.1 + .2, fill: '#fff', opacity: (Math.random() * .6 + .2).toFixed(2) }, q('.stars'));
    const gh = [[110, 150], [290, 150], [95, 270], [305, 270], [200, 330]].map(([x, y]) => el('circle', { class: 'ghost', cx: x, cy: y, r: 20 }, q('.ghosts')));
    const gl = [['يرجون نصرهم', 110, 118], ['ورزقهم', 290, 118], ['ويتمسكون بهم', 95, 238], ['في الشدائد', 305, 238]].map(([t, x, y]) => { const e = el('text', { class: 'gl', x, y, 'text-anchor': 'middle' }, q('.ghosts')); e.textContent = t; return e; });
    const draw = (list, gap, first, f0) => list.forEach((e, i) => later(() => { e.style.strokeDashoffset = 0; if (f0 && i % 3 === 0) snd.pluck(f0 + Math.random() * 200, .025); }, first + i * gap));
    const move = (x, y, ms, extra = '') => { spider.style.transitionDuration = ms; spider.setAttribute('transform', `translate(${x},${y}) ${extra}`); };
    return {
      stillCap: '﴿وَإِنَّ أَوْهَنَ الْبُيُوتِ لَبَيْتُ الْعَنْكَبُوتِ﴾',
      reset() { all.forEach(e => { e.classList.remove('snap'); e.style.transition = 'none'; e.style.strokeDashoffset = e.L; e.style.transform = ''; });
        requestAnimationFrame(() => all.forEach(e => e.style.transition = '')); web.classList.remove('glow'); spider.style.transition = 'none'; spider.setAttribute('transform', 'translate(200,-40)');
        silk.setAttribute('y1', '-400'); silk.style.opacity = 1; requestAnimationFrame(() => spider.style.transition = ''); rope.classList.remove('on'); glow.classList.remove('on');
        gh.concat(gl).forEach(e => e.classList.remove('on', 'fade')); st.classList.remove('night', 'dawn'); },
      beats: [
        { ms: 3800, go() { say('في زاوية شجرة، وقت المغرب…'); } },
        { ms: 4200, go() { say('عنكبوت صغيرة تبي لها بيت'); move(C.x, C.y, '2.6s'); } },
        { ms: 5200, go() { say('تنسج خيط… وورا الخيط خيط'); draw(spokes, 260, 0, 700); draw(rim, 180, 2600, 900); } },
        { ms: 5600, go() { say('تلف وتلف، بصبر وتعب'); draw(rings, 38, 0, 1100); } },
        { ms: 4600, go() { st.classList.add('dawn'); web.classList.add('glow'); say('وطلع البيت جميل… يلمع مع الندى'); } },
        { ms: 4400, go() { say('وظنت إنه يحميها من الحر والبرد'); } },
        { ms: 5200, go() { st.classList.remove('dawn'); say('وجات نسمة… مو عاصفة، نسمة بس'); snd.noise(true);
          [...rings, ...rim, ...spokes].sort(() => Math.random() - .5).forEach((e, i) => later(() => { const dx = (Math.random() * 60 + 20) * (Math.random() < .5 ? -1 : 1), dy = Math.random() * 80 + 40;
            e.style.transform = `translate(${dx}px,${dy}px) rotate(${(Math.random() * 30 - 15).toFixed(0)}deg)`; e.style.transformOrigin = '200px 200px'; e.classList.add('snap'); if (i % 6 === 0) snd.pluck(300 + Math.random() * 120, .03); }, 1200 + i * 14));
          later(() => { move(C.x + 18, C.y + 120, '1.6s', 'rotate(18)'); silk.setAttribute('y1', '-320'); }, 2600); } },
        { ms: 5200, go() { snd.noise(false); say('﴿وَإِنَّ أَوْهَنَ الْبُيُوتِ لَبَيْتُ الْعَنْكَبُوتِ﴾'); } },
        { ms: 5600, go() { st.classList.add('night'); move(200, 560, '1.2s'); silk.style.opacity = 0; gh.concat(gl).forEach(e => e.classList.add('on')); say('وكذلك اللي يتخذ من دون الله أولياء', 'يرجو منهم النصر والرزق'); } },
        { ms: 5000, go() { gh.concat(gl).forEach(e => e.classList.add('fade')); say('ولما يحتاجهم… ما يلقى شي', '«فما ازدادت باتخاذه إلا ضعفا» · السعدي'); } },
        { ms: 6200, go() { glow.classList.add('on'); rope.classList.add('on'); snd.hum(); say('والمؤمن ماسك بحبل ما ينقطع', '«مستمسك بالعروة الوثقى لا انفصام لها» · ابن كثير'); } },
        { ms: 5200, go() { say('﴿لَوْ كَانُوا يَعْلَمُونَ﴾', 'هم يعرفون إن بيت العنكبوت ضعيف… بس ما شافوا نفسهم فيه'); } },
      ],
    };
  },
};

// The other films share one shape: an SVG scene, and beats that each add a class (the CSS in mathal.css moves the
// scene), say a caption, and maybe make a sound. Without motion every class is added at once and the last picture shows.
function film(id, o) {
  FILMS[id] = { bg: o.bg, len: o.len || 'أقل من دقيقة · بصوت هادئ', end: o.end,
    build(api) {
      const { svg, say, later } = api;
      svg.innerHTML = o.svg;
      const fx = { flash(n = 2, gap = 260) { const r = svg.querySelector('.flash'); if (!r) return; for (let i = 0; i < n; i++) { later(() => r.classList.add('on'), i * gap); later(() => r.classList.remove('on'), i * gap + 110); } } };
      const add = c => { if (c) svg.classList.add(...c.split(' ')); };
      return {
        stillCap: o.still,
        reset() { svg.setAttribute('class', `mf mf-${id} nt`); svg.querySelectorAll('.on').forEach(x => x.classList.remove('on')); requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.remove('nt'))); },
        beats: o.beats.map(([ms, c, cap, small, f]) => ({ ms, go() { add(c); if (cap) say(cap, small); if (f) f(api.snd, fx, api); }, still() { add(c); } })),
      };
    } };
}
const rnd = (a, b) => a + Math.random() * (b - a);
const stars = (n, h) => Array.from({ length: n }, () => `<circle cx="${rnd(0, 400).toFixed(0)}" cy="${rnd(0, h).toFixed(0)}" r="${rnd(.3, 1.3).toFixed(1)}" style="animation-delay:-${rnd(0, 3).toFixed(1)}s"/>`).join('');
const rain = (n, slant = 6) => Array.from({ length: n }, () => { const x = rnd(-20, 440).toFixed(0), y = rnd(-60, -10).toFixed(0); return `<line x1="${x}" y1="${y}" x2="${x - slant}" y2="${+y + 22}" style="animation-delay:-${rnd(0, 1).toFixed(2)}s;animation-duration:${rnd(.55, .85).toFixed(2)}s"/>`; }).join('');
const sky = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect class="sky" width="400" height="500" fill="url(#${id})"/>`;
// A person seen from far, a dark shape with no face.
const man = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><circle cy="-36" r="6.5"/><path d="M-7 -28 C -9 -18, -9 -8, -8 0 L 8 0 C 9 -8, 9 -18, 7 -28Z"/></g>`;

// الذي استوقد نارا (البقرة ١٧-١٨)
film('mustawqid-nar', {
  bg: ['#0b0f1c', '#1c1a24'],
  end: ['﴿مَثَلُهُمْ كَمَثَلِ الَّذِي اسْتَوْقَدَ نَارًا فَلَمَّا أَضَاءَتْ مَا حَوْلَهُ ذَهَبَ اللَّهُ بِنُورِهِمْ وَتَرَكَهُمْ فِي ظُلُمَاتٍ لَا يُبْصِرُونَ﴾', 'البقرة ١٧'],
  still: '﴿ذَهَبَ اللَّهُ بِنُورِهِمْ وَتَرَكَهُمْ فِي ظُلُمَاتٍ لَا يُبْصِرُونَ﴾',
  svg: `${sky('nS', '#0b0f1c', '#1a1a26')}<rect class="dark" width="400" height="500"/>
    <defs><radialGradient id="nG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb04a" stop-opacity=".8"/><stop offset=".45" stop-color="#ff8a2a" stop-opacity=".28"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs>
    <g class="stars">${stars(55, 240)}</g>
    <circle class="glow" cx="200" cy="296" r="240" fill="url(#nG)"/>
    <path class="dune" d="M0 302 C 80 288, 150 296, 220 302 C 290 308, 340 292, 400 298 L400 500 L0 500Z"/>
    <g class="seen"><path d="M52 304 L102 232 L152 304Z" fill="#7a4f2c"/><path d="M102 232 L102 304" stroke="#4a2e18" stroke-width="2"/><path d="M90 304 L102 272 L114 304Z" fill="#2a1a10"/>
      <path d="M326 304 C 322 262, 330 232, 324 198" stroke="#5a3a20" stroke-width="5" fill="none"/>
      <g fill="#46602e"><path d="M324 198 C 304 188, 288 193, 278 210 C 295 200, 309 200, 324 202Z"/><path d="M324 198 C 344 186, 360 191, 370 207 C 354 198, 340 198, 324 202Z"/><path d="M324 198 C 316 180, 304 174, 292 176 C 306 182, 316 190, 324 201Z"/><path d="M324 198 C 334 180, 347 174, 360 177 C 346 183, 334 190, 324 201Z"/></g>
      <g fill="#a07a50"><ellipse cx="172" cy="342" rx="8" ry="3"/><ellipse cx="150" cy="368" rx="9" ry="3.5"/><ellipse cx="126" cy="396" rx="10" ry="4"/></g></g>
    <g class="fig" fill="#07070c">${man(250, 304)}</g>
    <g class="wood" stroke="#6a4426" stroke-width="5" stroke-linecap="round"><path d="M178 308 L222 294"/><path d="M180 294 L222 308"/></g>
    <g class="fl"><path fill="#ff7a1a" d="M200 302 C 174 292, 178 262, 191 245 C 193 262, 200 266, 204 255 C 208 243, 204 231, 210 220 C 226 246, 230 290, 200 302Z"/><path fill="#ffc94a" d="M200 302 C 185 294, 187 277, 195 266 C 197 276, 204 277, 206 268 C 215 281, 215 296, 200 302Z"/></g>
    <g class="smoke"><circle cx="196" cy="292" r="6"/><circle cx="204" cy="292" r="8"/><circle cx="199" cy="292" r="7"/></g>
    <g class="emb"><circle cx="192" cy="302" r="1.8"/><circle cx="204" cy="299" r="1.5"/><circle cx="211" cy="303" r="1.6"/></g>
    <g class="lbl"><text x="86" y="160">ما يسمع</text><text x="200" y="128">ما ينطق</text><text x="314" y="160">ما يبصر</text></g>`,
  beats: [
    [3800, '', 'ليل في البر… ظلام ما تشوف فيه يدك'],
    [4000, 'b1', 'واحد جمع حطب، وطلب نار'],
    [3400, 'b2', 'وولّعها…', null, s => { s.pluck(1400, .03); s.pluck(1700, .02); }],
    [5200, 'b3', '﴿فَلَمَّا أَضَاءَتْ مَا حَوْلَهُ﴾', 'شاف الطريق والخيمة والنخلة… وارتاح', s => s.noise(true, 2600, .05)],
    [5400, '', 'هذا المنافق: قال كلمة الإسلام وصار محسوب مع المسلمين', 'وأمن على دمه وماله، وأخذ نصيبه معهم'],
    [4600, 'b4', '﴿ذَهَبَ اللَّهُ بِنُورِهِمْ﴾', null, s => s.noise(false)],
    [4800, '', 'راح الضوء… وبقي الدخان والحرارة', 'يروح النفع، ويبقى الخوف والهم'],
    [5200, 'b5', '﴿وَتَرَكَهُمْ فِي ظُلُمَاتٍ لَا يُبْصِرُونَ﴾', 'ظلمة الكفر والنفاق، ثم القبر، ثم النار'],
    [5600, 'b6', '﴿صُمٌّ بُكْمٌ عُمْيٌ فَهُمْ لَا يَرْجِعُونَ﴾', 'ما يسمع الحق، ولا ينطق به، ولا يبصره بقلبه'],
    [5600, '', 'نوره ما كان من قلبه… كان مستعار ممن حوله', 'والنور اللي ما ينبت في القلب، ما يبقى'],
  ],
});

// أو كصيب من السماء (البقرة ١٩-٢٠)
film('sayyib-matar', {
  bg: ['#10141f', '#232a33'],
  end: ['﴿أَوْ كَصَيِّبٍ مِنَ السَّمَاءِ فِيهِ ظُلُمَاتٌ وَرَعْدٌ وَبَرْقٌ يَجْعَلُونَ أَصَابِعَهُمْ فِي آذَانِهِمْ مِنَ الصَّوَاعِقِ حَذَرَ الْمَوْتِ وَاللَّهُ مُحِيطٌ بِالْكَافِرِينَ﴾', 'البقرة ١٩'],
  still: '﴿كُلَّمَا أَضَاءَ لَهُمْ مَشَوْا فِيهِ وَإِذَا أَظْلَمَ عَلَيْهِمْ قَامُوا﴾',
  svg: `${sky('sS', '#10141f', '#262c36')}<rect class="lit" width="400" height="500"/>
    <path class="gr" d="M0 330 C 100 322, 220 336, 400 326 L400 500 L0 500Z"/><path class="road" d="M40 352 C 140 340, 260 346, 380 336"/>
    <g class="clouds"><ellipse cx="80" cy="40" rx="120" ry="50"/><ellipse cx="230" cy="30" rx="140" ry="55"/><ellipse cx="360" cy="50" rx="110" ry="48"/><ellipse cx="160" cy="80" rx="110" ry="36"/><ellipse cx="310" cy="88" rx="100" ry="34"/></g>
    <path class="bolt" d="M250 70 L232 140 L252 140 L226 220 L268 128 L246 128 L262 70Z"/>
    <g class="rain">${rain(70)}</g>
    <g class="trv"><g class="t">${man(112, 346, 1.05)}${man(138, 343, 1)}${man(162, 340, .95)}</g><g class="arms"><path d="M106 318 L104 308"/><path d="M132 316 L130 306"/><path d="M156 314 L154 304"/></g></g>
    <circle class="ring" cx="200" cy="230" r="186"/>
    <rect class="flash" width="400" height="500"/>`,
  beats: [
    [4200, 'b1', 'سحابة سودا… ومطر غزير نازل من السما', null, s => s.noise(true, 1800, .12)],
    [5000, '', 'المطر حياة للأرض… والقرآن حياة للقلوب', 'بس فيه قلوب ضعيفة ما تتحمله'],
    [4200, 'b2', 'وفي هالمطر ظلمات، ورعد، وبرق', null, (s, f) => { f.flash(2); s.boom(); }],
    [4800, 'b3', 'وناس ماشين في الليل وسط المطر'],
    [5200, 'b4', '﴿كُلَّمَا أَضَاءَ لَهُمْ مَشَوْا فِيهِ﴾', 'يتبعون الحق إذا لاح لهم، أو جا معه نفع', (s, f) => f.flash(1)],
    [5000, 'b5', '﴿وَإِذَا أَظْلَمَ عَلَيْهِمْ قَامُوا﴾', 'ويوقفون حايرين إذا جات الشكوك أو المصايب'],
    [5400, 'b6', '﴿يَجْعَلُونَ أَصَابِعَهُمْ فِي آذَانِهِمْ مِنَ الصَّوَاعِقِ﴾', 'يهربون من سماع الوعيد', (s, f) => { f.flash(3, 200); s.boom(); }],
    [5000, 'b7', '﴿يَكَادُ الْبَرْقُ يَخْطَفُ أَبْصَارَهُمْ﴾', 'نور الحق قوي… وقلوبهم ما تتحمله', (s, f) => f.flash(2, 320)],
    [5800, 'b8', '﴿وَاللَّهُ مُحِيطٌ بِالْكَافِرِينَ﴾', 'سدّوا آذانهم… وهربهم ما ينجيهم من الله', s => s.noise(false)],
  ],
});

// كمثل حبة أنبتت سبع سنابل (البقرة ٢٦١-٢٦٢)
const EARS = [[118, 128, -52], [138, 98, -36], [166, 80, -18], [200, 72, 0], [234, 80, 18], [262, 98, 36], [282, 128, 52]];
const ear = ([x, y, a], i) => `<path class="br" d="M200 206 Q ${(200 + x) / 2} ${y + 50} ${x} ${y + 26}" style="--i:${i}"/><g transform="translate(${x},${y + 26}) rotate(${a})"><g class="ear" style="--i:${i}"><path d="M0 0 L0 -44" stroke="#b9892e" stroke-width="1.6"/>${Array.from({ length: 10 }, (_, k) => `<ellipse class="g" cx="${k % 2 ? 3.6 : -3.6}" cy="${-6 - k * 3.8}" rx="3.4" ry="5.2" transform="rotate(${k % 2 ? 22 : -22} ${k % 2 ? 3.6 : -3.6} ${-6 - k * 3.8})"/>`).join('')}</g></g>`;
film('habba-sanabil', {
  bg: ['#f2d9a6', '#cf9a5a'],
  end: ['﴿مَثَلُ الَّذِينَ يُنْفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنْبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنْبُلَةٍ مِائَةُ حَبَّةٍ وَاللَّهُ يُضَاعِفُ لِمَنْ يَشَاءُ وَاللَّهُ وَاسِعٌ عَلِيمٌ﴾', 'البقرة ٢٦١'],
  still: '﴿أَنْبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنْبُلَةٍ مِائَةُ حَبَّةٍ﴾',
  svg: `${sky('hS', '#f6e3b8', '#e8b977')}<circle class="sun" cx="330" cy="70" r="34"/>
    <defs><radialGradient id="hH" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient></defs>
    <circle class="halo" cx="200" cy="120" r="190" fill="url(#hH)"/>
    <path class="soil" d="M0 340 C 120 332, 280 348, 400 338 L400 500 L0 500Z"/>
    <g class="drops">${Array.from({ length: 18 }, () => { const x = rnd(120, 280).toFixed(0); return `<line x1="${x}" y1="-20" x2="${x}" y2="-8" style="animation-delay:-${rnd(0, 1).toFixed(2)}s"/>`; }).join('')}</g>
    <ellipse class="seed" cx="200" cy="60" rx="5" ry="7.5"/>
    <path class="stalk" d="M200 346 C 198 300, 203 250, 200 206"/>
    <g class="sp"><path d="M200 346 C 199 330, 201 322, 200 314" stroke="#6a9a3a" stroke-width="3" fill="none"/><path d="M200 322 C 192 316, 186 316, 182 320 C 190 322, 196 324, 200 324Z" fill="#7aae44"/></g>
    ${EARS.map(ear).join('')}
    <g class="cnt"><text class="c1" x="345" y="250">١</text><text class="c2" x="345" y="250">٧</text><text class="c3" x="345" y="250">٧٠٠</text></g>`,
  beats: [
    [4000, 'b1', 'حبة وحدة… صغيرة، ما تملى الكف'],
    [4400, 'b2', 'دفنتها في الأرض، وتركتها', null, s => s.pluck(220, .04)],
    [4600, 'b3', 'وجاها الماي… وطلعت نبتة'],
    [4400, 'b4', 'وكبرت… وتفرّعت'],
    [5000, 'b5', '﴿أَنْبَتَتْ سَبْعَ سَنَابِلَ﴾', null, (s, f, a) => EARS.forEach((_, i) => a.later(() => s.pluck(520 + i * 70, .03), 300 + i * 260))],
    [5400, 'b6', '﴿فِي كُلِّ سُنْبُلَةٍ مِائَةُ حَبَّةٍ﴾', 'الحبة الوحدة صارت سبع مية'],
    [5200, '', 'هذا المال اللي تنفقه في سبيل الله', 'مهما كان قليل'],
    [5400, 'b7', '﴿وَاللَّهُ يُضَاعِفُ لِمَنْ يَشَاءُ﴾', 'وتزيد فوق السبع مية، على قدر حال المنفق ونيته', s => s.hum([262, 330, 392])],
    [5800, '', 'بشرط: لا تنبش عليها بعدين', '﴿ثُمَّ لَا يُتْبِعُونَ مَا أَنْفَقُوا مَنًّا وَلَا أَذًى﴾'],
  ],
});

// كمثل صفوان عليه تراب (البقرة ٢٦٤)
const CHUNK = Array.from({ length: 14 }, (_, i) => { const x = 110 + i * 13; return `<path d="M${x} ${(258 - Math.sin(i / 13 * Math.PI) * 36).toFixed(0)} l12 -2 l2 9 l-13 2Z" style="--dx:${(i < 7 ? -1 : 1) * rnd(40, 110).toFixed(0)}px;--dy:${rnd(70, 140).toFixed(0)}px;animation-delay:${rnd(0, 1.2).toFixed(2)}s"/>`; }).join('');
film('safwan-turab', {
  bg: ['#5f6f80', '#a99b86'],
  end: ['﴿فَمَثَلُهُ كَمَثَلِ صَفْوَانٍ عَلَيْهِ تُرَابٌ فَأَصَابَهُ وَابِلٌ فَتَرَكَهُ صَلْدًا لَا يَقْدِرُونَ عَلَىٰ شَيْءٍ مِمَّا كَسَبُوا﴾', 'البقرة ٢٦٤'],
  still: '﴿فَأَصَابَهُ وَابِلٌ فَتَرَكَهُ صَلْدًا﴾',
  svg: `${sky('fS', '#8aa0b4', '#d8c8a8')}<rect class="dim" width="400" height="500"/>
    <path class="gr" d="M0 330 C 120 324, 280 336, 400 328 L400 500 L0 500Z"/>
    <path class="rock" d="M70 330 C 70 268, 130 236, 200 234 C 276 232, 334 268, 334 330Z"/>
    <path class="shine" d="M118 270 C 140 252, 176 244, 206 244"/>
    <g class="soil"><path d="M104 262 C 130 238, 170 226, 204 226 C 246 226, 280 240, 300 262 C 270 250, 240 244, 204 244 C 168 244, 132 250, 104 262Z"/>${CHUNK}</g>
    <g class="spr">${[130, 162, 200, 238, 270].map(x => `<path d="M${x} ${x < 150 || x > 250 ? 246 : 232} q-2 -10 -8 -12 q6 0 8 6 q2 -8 8 -9 q-6 4 -8 15" />`).join('')}</g>
    <g class="rain">${rain(110, 10)}</g>`,
  beats: [
    [4200, '', 'صخرة ملسا صلبة… يسمونها الصفوان'],
    [4200, 'b1', 'وفوقها طبقة تراب خفيفة'],
    [4800, 'b2', 'اللي يشوفها يحسبها أرض تنبت', 'فيبذر فيها، ويستنى'],
    [5600, '', 'كذا اللي ينفق ماله رياء الناس', 'الناس يشوفون صدقته ويمدحونه… وقلبه ما فيه إخلاص'],
    [4400, 'b3', 'وجا وابل: مطر شديد', null, s => s.noise(true, 1500, .16)],
    [4800, 'b4', 'وجرف التراب كله…'],
    [5000, 'b5', '﴿فَتَرَكَهُ صَلْدًا﴾', 'صخرة ملسا، ما عليها شي', s => s.noise(false)],
    [5400, '', '﴿لَا يَقْدِرُونَ عَلَىٰ شَيْءٍ مِمَّا كَسَبُوا﴾', 'يوم تنكشف الحقائق، يبان إن العمل ما له أصل'],
    [6000, '', '﴿لَا تُبْطِلُوا صَدَقَاتِكُمْ بِالْمَنِّ وَالْأَذَىٰ﴾', 'والمنّ والأذى يسوون بصدقة المؤمن نفس الشي'],
  ],
});

// كرماد اشتدت به الريح (إبراهيم ١٨)
const ASH = Array.from({ length: 70 }, () => `<circle cx="${rnd(140, 260).toFixed(0)}" cy="${rnd(276, 312).toFixed(0)}" r="${rnd(1.2, 3.4).toFixed(1)}" style="--dx:${rnd(180, 420).toFixed(0)}px;--dy:${rnd(-260, -20).toFixed(0)}px;transition-delay:${rnd(0, 2.4).toFixed(2)}s"/>`).join('');
film('ramad-asif', {
  bg: ['#2a2230', '#6a4a3a'],
  end: ['﴿مَثَلُ الَّذِينَ كَفَرُوا بِرَبِّهِمْ أَعْمَالُهُمْ كَرَمَادٍ اشْتَدَّتْ بِهِ الرِّيحُ فِي يَوْمٍ عَاصِفٍ لَا يَقْدِرُونَ مِمَّا كَسَبُوا عَلَىٰ شَيْءٍ ذَٰلِكَ هُوَ الضَّلَالُ الْبَعِيدُ﴾', 'إبراهيم ١٨'],
  still: '﴿كَرَمَادٍ اشْتَدَّتْ بِهِ الرِّيحُ فِي يَوْمٍ عَاصِفٍ﴾',
  svg: `${sky('rS', '#2a2230', '#6a4a3a')}<g class="stars">${stars(30, 200)}</g>
    <path class="gr" d="M0 312 C 120 304, 280 318, 400 308 L400 500 L0 500Z"/>
    <path class="heap" d="M118 314 C 148 282, 174 264, 200 262 C 228 264, 254 284, 284 314Z"/>
    <g class="ash">${ASH}</g>
    <g class="fl"><path fill="#ff7a1a" d="M200 300 C 172 290, 176 256, 190 238 C 192 256, 200 260, 204 248 C 208 236, 204 222, 211 210 C 228 238, 232 288, 200 300Z"/><path fill="#ffc94a" d="M200 300 C 184 292, 186 274, 195 262 C 197 273, 204 274, 206 265 C 216 278, 216 294, 200 300Z"/></g>
    <g class="wood" stroke="#4a2e1a" stroke-width="5" stroke-linecap="round"><path d="M176 306 L224 292"/><path d="M178 292 L224 306"/></g>
    <g class="lbl"><text x="96" y="210" style="--dx:300px;--dy:-120px">كرم</text><text x="200" y="168" style="--dx:260px;--dy:-160px">إطعام</text><text x="306" y="214" style="--dx:200px;--dy:-90px">فك أسرى</text></g>
    <g class="wind">${Array.from({ length: 9 }, (_, i) => `<path d="M-120 ${70 + i * 30} q 60 -12 120 0 t 120 0" style="animation-delay:-${(i * .37).toFixed(2)}s"/>`).join('')}</g>`,
  beats: [
    [4200, 'b1', 'نار توقد سنين… كل ليلة حطب جديد', null, s => s.noise(true, 2600, .05)],
    [4400, 'b2', 'والنار تخلّف وراها رماد', 'كوم يكبر مع الأيام'],
    [5600, 'b3', 'كذا أعمال الكافر: كرم، وإطعام، وفك أسرى', 'أعمال كثيرة… بس ما انبنت على الإيمان'],
    [4400, 'b4', 'وانطفت النار… وبقي الرماد', null, s => s.noise(false)],
    [5400, 'b5', '﴿اشْتَدَّتْ بِهِ الرِّيحُ فِي يَوْمٍ عَاصِفٍ﴾', null, (s, f, a) => a.later(() => s.noise(true, 420, .2), 200)],
    [4800, 'b6', 'وطار الرماد كله… ما بقي منه شي'],
    [5400, '', '﴿لَا يَقْدِرُونَ مِمَّا كَسَبُوا عَلَىٰ شَيْءٍ﴾', 'يطلبون ثوابها أحوج ما يكونون له… وما يلقونه'],
    [5000, 'b7', '﴿ذَٰلِكَ هُوَ الضَّلَالُ الْبَعِيدُ﴾', null, s => s.noise(false)],
  ],
});

// كسراب بقيعة (النور ٣٩)
film('sarab-qia', {
  bg: ['#f0c27a', '#d98a4a'],
  end: ['﴿وَالَّذِينَ كَفَرُوا أَعْمَالُهُمْ كَسَرَابٍ بِقِيعَةٍ يَحْسَبُهُ الظَّمْآنُ مَاءً حَتَّىٰ إِذَا جَاءَهُ لَمْ يَجِدْهُ شَيْئًا وَوَجَدَ اللَّهَ عِنْدَهُ فَوَفَّاهُ حِسَابَهُ وَاللَّهُ سَرِيعُ الْحِسَابِ﴾', 'النور ٣٩'],
  still: '﴿يَحْسَبُهُ الظَّمْآنُ مَاءً حَتَّىٰ إِذَا جَاءَهُ لَمْ يَجِدْهُ شَيْئًا﴾',
  svg: `${sky('qS', '#f7d79a', '#f0a860')}<circle class="sun" cx="300" cy="80" r="46"/><rect class="dim" width="400" height="500"/>
    <path class="gr" d="M0 262 L400 262 L400 500 L0 500Z"/><path class="hz" d="M0 262 L400 262"/>
    <g class="mir"><ellipse cx="110" cy="266" rx="90" ry="9"/><ellipse cx="150" cy="274" rx="64" ry="5"/><ellipse cx="80" cy="272" rx="44" ry="4"/><ellipse cx="120" cy="257" rx="50" ry="3"/></g>
    <g class="crk"><path d="M60 270 l18 6 l10 -4 l16 8 M96 280 l-6 10 M120 268 l14 10 l20 -2 l8 8 M150 286 l-8 6"/></g>
    <g class="trv" fill="#3a2414">${man(0, 0, .9)}</g>`,
  beats: [
    [4200, 'b1', 'أرض قفر… ما فيها شجر ولا ظل', '﴿بِقِيعَةٍ﴾'],
    [4200, 'b2', 'والشمس حامية، والعطش اشتد'],
    [4600, 'b3', 'ومن بعيد… يلمع شي كأنه ماي', null, s => { s.pluck(1500, .02); s.pluck(1900, .015); }],
    [5000, 'b4', '﴿يَحْسَبُهُ الظَّمْآنُ مَاءً﴾', 'ويمشي له بكل أمله'],
    [4600, 'b5', 'يمشي… ويمشي'],
    [5200, 'b6', '﴿حَتَّىٰ إِذَا جَاءَهُ لَمْ يَجِدْهُ شَيْئًا﴾'],
    [5600, '', 'كذا أعمال الكافر: يحسبها تنفعه', 'ويوم يكون أحوج ما يكون لها، يلقاها ما لها حقيقة'],
    [5800, 'b7', '﴿وَوَجَدَ اللَّهَ عِنْدَهُ فَوَفَّاهُ حِسَابَهُ﴾', 'بدل الماي اللي يرجوه… لقى الحساب'],
    [4600, '', '﴿وَاللَّهُ سَرِيعُ الْحِسَابِ﴾'],
  ],
});

// مثل نوره كمشكاة (النور ٣٥)
film('nur-mishkat', {
  bg: ['#14121c', '#2a2230'],
  end: ['﴿اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ مَثَلُ نُورِهِ كَمِشْكَاةٍ فِيهَا مِصْبَاحٌ الْمِصْبَاحُ فِي زُجَاجَةٍ الزُّجَاجَةُ كَأَنَّهَا كَوْكَبٌ دُرِّيٌّ … نُورٌ عَلَىٰ نُورٍ يَهْدِي اللَّهُ لِنُورِهِ مَنْ يَشَاءُ﴾', 'النور ٣٥'],
  still: '﴿نُورٌ عَلَىٰ نُورٍ﴾',
  svg: `${sky('mS', '#16131e', '#2c2433')}
    <defs><radialGradient id="mG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff1c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd27a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="mO" cx="50%" cy="60%" r="50%"><stop offset="0" stop-color="#f4d36a" stop-opacity=".9"/><stop offset="1" stop-color="#c79a2a" stop-opacity=".2"/></radialGradient></defs>
    <g class="niche"><rect x="0" y="0" width="400" height="340" class="wall"/><g class="bricks">${Array.from({ length: 9 }, (_, r) => `<path d="M0 ${r * 38 + 18} H400"/>${Array.from({ length: 6 }, (_, c) => `<path d="M${c * 72 + (r % 2) * 36} ${r * 38 + 18} v38"/>`).join('')}`).join('')}</g>
      <rect x="120" y="52" width="160" height="196" rx="6" class="hole"/>
      <circle class="g1" cx="200" cy="160" r="150" fill="url(#mG)"/><circle class="g2" cx="200" cy="160" r="230" fill="url(#mG)"/>
      <path class="lamp" d="M168 226 C 170 240, 230 240, 232 226 L 226 220 L 174 220Z"/>
      <ellipse class="oil" cx="200" cy="214" rx="20" ry="9" fill="url(#mO)"/>
      <circle class="glass" cx="200" cy="168" r="44"/><path class="glint" d="M176 150 C 180 136, 192 130, 204 130"/>
      <path class="wick" d="M200 214 L200 194"/>
      <g class="fl"><path fill="#ffb347" d="M200 196 C 190 190, 192 176, 199 164 C 202 174, 210 180, 200 196Z"/><path fill="#fff3c8" d="M200 196 C 196 192, 197 184, 200 178 C 203 184, 204 192, 200 196Z"/></g>
      <g class="spark"><path d="M200 112 v-14 M200 224 v14 M146 168 h-14 M254 168 h14 M162 130 l-10 -10 M238 130 l10 -10"/></g></g>
    <g class="olv"><path d="M0 330 C 120 290, 280 290, 400 330 L400 500 L0 500Z" fill="#4a5a34"/>
      <path d="M200 312 C 196 280, 206 262, 200 236" stroke="#5a4028" stroke-width="7" fill="none"/>
      <g fill="#7f9a58">${[[200, 214, 46], [170, 230, 30], [232, 228, 32], [186, 196, 28], [218, 198, 28]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <g fill="#2f3a22">${Array.from({ length: 14 }, () => `<circle cx="${rnd(160, 240).toFixed(0)}" cy="${rnd(190, 240).toFixed(0)}" r="2.6"/>`).join('')}</g>
      <g class="arc"><circle class="sun" cx="0" cy="0" r="16"/></g></g>`,
  beats: [
    [4400, 'b1', 'طاقة صغيرة في جدار… المشكاة', '﴿كَمِشْكَاةٍ فِيهَا مِصْبَاحٌ﴾'],
    [4400, 'b2', '﴿الْمِصْبَاحُ فِي زُجَاجَةٍ﴾', 'زجاجة صافية، ما فيها كدر'],
    [4800, 'b3', '﴿الزُّجَاجَةُ كَأَنَّهَا كَوْكَبٌ دُرِّيٌّ﴾', null, s => { s.pluck(1760, .02); s.pluck(2350, .015); }],
    [6000, 'b4', 'وزيته من زيتونة… ﴿لَا شَرْقِيَّةٍ وَلَا غَرْبِيَّةٍ﴾', 'مكشوفة للشمس من طلوعها لين غروبها'],
    [5000, 'b5', '﴿يَكَادُ زَيْتُهَا يُضِيءُ وَلَوْ لَمْ تَمْسَسْهُ نَارٌ﴾', 'زيت صافي، كأنه يضوي من نفسه'],
    [4400, 'b6', 'ولمسته النار…', null, s => s.pluck(880, .04)],
    [5400, 'b7', '﴿نُورٌ عَلَىٰ نُورٍ﴾', null, s => s.hum([220, 277, 330])],
    [6000, '', 'هذا قلب المؤمن: فطرة صافية، وجاها نور الوحي', 'اجتمع النوران في قلب واحد'],
    [5000, '', '﴿يَهْدِي اللَّهُ لِنُورِهِ مَنْ يَشَاءُ﴾'],
  ],
});

// كلمة طيبة كشجرة طيبة (إبراهيم ٢٤-٢٥)
const FROND = a => `<path d="M0 0 C 30 -10, 60 -4, 86 18 C 60 6, 30 2, 0 4Z" transform="rotate(${a})"/>`;
film('m14-24', {
  bg: ['#9fc6d9', '#e9d6a8'],
  end: ['﴿أَلَمْ تَرَ كَيْفَ ضَرَبَ اللَّهُ مَثَلًا كَلِمَةً طَيِّبَةً كَشَجَرَةٍ طَيِّبَةٍ أَصْلُهَا ثَابِتٌ وَفَرْعُهَا فِي السَّمَاءِ تُؤْتِي أُكُلَهَا كُلَّ حِينٍ بِإِذْنِ رَبِّهَا﴾', 'إبراهيم ٢٤-٢٥'],
  still: '﴿أَصْلُهَا ثَابِتٌ وَفَرْعُهَا فِي السَّمَاءِ﴾',
  svg: `${sky('pS', '#a9d0e2', '#f1e2b8')}<rect class="nite" width="400" height="500"/>
    <path class="gr" d="M0 300 L400 300 L400 500 L0 500Z"/><path class="grl" d="M0 300 H400"/>
    <g class="roots">${['M200 300 C 196 340, 180 370, 150 400', 'M200 300 C 204 350, 226 380, 260 410', 'M200 300 C 200 360, 196 410, 200 470', 'M200 300 C 190 330, 150 340, 110 352', 'M200 300 C 212 330, 252 336, 292 348', 'M150 400 C 140 420, 120 430, 100 440', 'M260 410 C 274 430, 296 440, 318 446'].map(d => `<path d="${d}"/>`).join('')}</g>
    <path class="trunk" d="M200 300 C 198 240, 204 170, 200 96"/>
    <g class="rings">${Array.from({ length: 12 }, (_, i) => `<path d="M193 ${290 - i * 16} q7 -5 14 0"/>`).join('')}</g>
    <g transform="translate(200,98)"><g class="crown"><g transform="scale(1,1)">${[-50, -20, 10, 40, 70, 110, 140, 170, 200, 230].map(FROND).join('')}</g></g></g>
    <g class="dates">${[[186, 112], [214, 112], [180, 118], [220, 118], [192, 118], [208, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
    <g class="wind">${Array.from({ length: 7 }, (_, i) => `<path d="M-120 ${60 + i * 34} q 60 -12 120 0 t 120 0" style="animation-delay:-${(i * .41).toFixed(2)}s"/>`).join('')}</g>`,
  beats: [
    [4600, 'b1', '﴿أَلَمْ تَرَ كَيْفَ ضَرَبَ اللَّهُ مَثَلًا﴾', 'كلمة طيبة… كأنها شجرة طيبة'],
    [5000, 'b2', '﴿أَصْلُهَا ثَابِتٌ﴾', 'عروقها ضاربة في الأرض'],
    [5000, 'b3', '﴿وَفَرْعُهَا فِي السَّمَاءِ﴾', null, s => s.pluck(660, .03)],
    [5400, 'b4', 'نخلة… وهي «لا إله إلا الله» في قلب المؤمن', 'راسخة فيه بعلم ويقين وإخلاص'],
    [5600, 'b5', '﴿تُؤْتِي أُكُلَهَا كُلَّ حِينٍ﴾', 'وعمله الصالح يصعد، وخيره ما ينقطع'],
    [4800, 'b6', 'وتجي الريح… وتهزها', null, s => s.noise(true, 500, .14)],
    [4800, 'b7', 'وتبقى واقفة', 'ثبات المؤمن في كل أحواله', s => s.noise(false)],
    [5600, '', '﴿وَيَضْرِبُ اللَّهُ الْأَمْثَالَ لِلنَّاسِ لَعَلَّهُمْ يَتَذَكَّرُونَ﴾', null, s => s.hum([196, 247, 294])],
  ],
});

// مثل الحياة الدنيا كماء (الكهف ٤٥-٤٦)
const BLADES = Array.from({ length: 46 }, (_, i) => { let r; const x = 20 + i * 8 + rnd(-3, 3), h = rnd(30, 70), c = rnd(-8, 8); return `<path d="M${x.toFixed(0)} 322 q ${c.toFixed(0)} ${(-h / 2).toFixed(0)} ${(c * 1.6).toFixed(0)} ${(-h).toFixed(0)}" style="--dx:${rnd(220, 480).toFixed(0)}px;--dy:${rnd(-220, -40).toFixed(0)}px;--r:${rnd(-200, 200).toFixed(0)}deg;transition-delay:${(i * .02).toFixed(2)}s,0s,${r = rnd(0, 1.4).toFixed(2)}s,${r}s"/>`; }).join('');
const FLOWERS = Array.from({ length: 12 }, () => `<circle cx="${rnd(30, 380).toFixed(0)}" cy="${rnd(262, 300).toFixed(0)}" r="${rnd(3, 5).toFixed(1)}" style="--dx:${rnd(220, 460).toFixed(0)}px;--dy:${rnd(-200, -40).toFixed(0)}px"/>`).join('');
film('m18-45', {
  bg: ['#a8c8d8', '#c9b98a'],
  end: ['﴿وَاضْرِبْ لَهُمْ مَثَلَ الْحَيَاةِ الدُّنْيَا كَمَاءٍ أَنْزَلْنَاهُ مِنَ السَّمَاءِ فَاخْتَلَطَ بِهِ نَبَاتُ الْأَرْضِ فَأَصْبَحَ هَشِيمًا تَذْرُوهُ الرِّيَاحُ وَكَانَ اللَّهُ عَلَىٰ كُلِّ شَيْءٍ مُقْتَدِرًا﴾', 'الكهف ٤٥'],
  still: '﴿فَأَصْبَحَ هَشِيمًا تَذْرُوهُ الرِّيَاحُ﴾',
  svg: `${sky('dS', '#b4d2e0', '#e9dcb4')}<rect class="dry" width="400" height="500"/>
    <g class="cloud"><ellipse cx="150" cy="50" rx="110" ry="36"/><ellipse cx="260" cy="40" rx="120" ry="40"/></g>
    <g class="rain">${rain(50, 4)}</g>
    <path class="gr" d="M0 320 C 120 314, 280 326, 400 318 L400 500 L0 500Z"/>
    <g class="pl">${BLADES}</g><g class="flw">${FLOWERS}</g>
    <g class="baq">${[[90, 300], [160, 290], [230, 304], [300, 292], [350, 306]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" style="--i:${i}"/>`).join('')}</g>
    <g class="wind">${Array.from({ length: 8 }, (_, i) => `<path d="M-120 ${90 + i * 28} q 60 -12 120 0 t 120 0" style="animation-delay:-${(i * .33).toFixed(2)}s"/>`).join('')}</g>`,
  beats: [
    [4200, 'b1', 'ماي ينزل من السما', null, s => s.noise(true, 1800, .09)],
    [4800, 'b2', '﴿فَاخْتَلَطَ بِهِ نَبَاتُ الْأَرْضِ﴾', 'ويخضرّ كل شي، ويلتف بعضه على بعض', s => s.noise(false)],
    [5000, 'b3', 'كذا الدنيا لما تقبل عليك', 'شباب، ومال، وأولاد'],
    [4800, 'b4', '﴿فَأَصْبَحَ هَشِيمًا﴾', 'يبس… وتكسّر'],
    [5000, 'b5', '﴿تَذْرُوهُ الرِّيَاحُ﴾', null, s => s.noise(true, 480, .18)],
    [5200, 'b6', 'وما بقي له أثر', 'وصاحب الجنتين كان يقول: ﴿مَا أَظُنُّ أَنْ تَبِيدَ هَٰذِهِ أَبَدًا﴾', s => s.noise(false)],
    [5000, 'b7', 'بس فيه شي ما تشيله الريح…'],
    [6000, 'b8', '﴿وَالْبَاقِيَاتُ الصَّالِحَاتُ خَيْرٌ عِنْدَ رَبِّكَ ثَوَابًا وَخَيْرٌ أَمَلًا﴾', null, s => s.hum([262, 330, 392])],
  ],
});

// لن يخلقوا ذبابا (الحج ٧٣-٧٤)
film('dhubab', {
  bg: ['#3a3446', '#8a7a6a'],
  end: ['﴿يَا أَيُّهَا النَّاسُ ضُرِبَ مَثَلٌ فَاسْتَمِعُوا لَهُ إِنَّ الَّذِينَ تَدْعُونَ مِنْ دُونِ اللَّهِ لَنْ يَخْلُقُوا ذُبَابًا وَلَوِ اجْتَمَعُوا لَهُ وَإِنْ يَسْلُبْهُمُ الذُّبَابُ شَيْئًا لَا يَسْتَنْقِذُوهُ مِنْهُ ضَعُفَ الطَّالِبُ وَالْمَطْلُوبُ﴾', 'الحج ٧٣'],
  still: '﴿ضَعُفَ الطَّالِبُ وَالْمَطْلُوبُ﴾',
  svg: `${sky('bS', '#3a3446', '#7a6c62')}<rect class="dim" width="400" height="500"/>
    <path class="gr" d="M0 318 L400 318 L400 500 L0 500Z"/>
    <g class="ido">${[[60, 60, 92], [118, 48, 120], [200, 56, 140], [282, 48, 116], [340, 58, 88]].map(([x, w, h], i) => `<g class="i" style="--x:${((200 - x) * .22).toFixed(0)}px;--i:${i}"><rect x="${x - w / 2}" y="${318 - h}" width="${w}" height="${h}" rx="${i % 2 ? 22 : 6}"/><rect x="${x - w / 2 - 6}" y="${318 - 12}" width="${w + 12}" height="12" rx="2"/></g>`).join('')}</g>
    <ellipse class="tib" cx="200" cy="214" rx="11" ry="7"/>
    <g class="out"><ellipse cx="200" cy="120" rx="10" ry="15"/><ellipse cx="186" cy="106" rx="12" ry="7"/><ellipse cx="214" cy="106" rx="12" ry="7"/><circle cx="200" cy="100" r="7"/></g>
    <g class="flyA"><g class="fly"><ellipse class="w" cx="-6" cy="-6" rx="7" ry="4"/><ellipse class="w" cx="6" cy="-6" rx="7" ry="4"/><ellipse cx="0" cy="0" rx="4" ry="6.5"/><circle cx="0" cy="-7" r="3"/></g></g>`,
  beats: [
    [4200, '', 'ذبابة… من أصغر وأحقر شي تشوفه حولك', null, s => s.buzz(true)],
    [4800, 'b1', '﴿يَا أَيُّهَا النَّاسُ ضُرِبَ مَثَلٌ فَاسْتَمِعُوا لَهُ﴾', null, s => s.buzz(false)],
    [5400, 'b2', 'كل ما يُعبد من دون الله… لو اجتمعوا كلهم', 'على خلق ذبابة وحدة'],
    [4800, 'b3', '﴿لَنْ يَخْلُقُوا ذُبَابًا وَلَوِ اجْتَمَعُوا لَهُ﴾'],
    [5200, 'b4', 'وأكثر من كذا: الذبابة تنزل على طيبهم وتاخذ منه', null, s => s.buzz(true)],
    [5000, 'b5', '﴿وَإِنْ يَسْلُبْهُمُ الذُّبَابُ شَيْئًا لَا يَسْتَنْقِذُوهُ مِنْهُ﴾'],
    [5400, 'b6', '﴿ضَعُفَ الطَّالِبُ وَالْمَطْلُوبُ﴾', 'العابد والمعبود، والسالب والمسلوب… كلهم ضعاف', s => s.buzz(false)],
    [5800, 'b7', '﴿مَا قَدَرُوا اللَّهَ حَقَّ قَدْرِهِ إِنَّ اللَّهَ لَقَوِيٌّ عَزِيزٌ﴾', null, s => s.hum([196, 247, 294])],
  ],
});

// كمثل الحمار يحمل أسفارا (الجمعة ٥)
film('himar-asfar', {
  bg: ['#e2c08e', '#8a6a4a'],
  end: ['﴿مَثَلُ الَّذِينَ حُمِّلُوا التَّوْرَاةَ ثُمَّ لَمْ يَحْمِلُوهَا كَمَثَلِ الْحِمَارِ يَحْمِلُ أَسْفَارًا بِئْسَ مَثَلُ الْقَوْمِ الَّذِينَ كَذَّبُوا بِآيَاتِ اللَّهِ وَاللَّهُ لَا يَهْدِي الْقَوْمَ الظَّالِمِينَ﴾', 'الجمعة ٥'],
  still: '﴿كَمَثَلِ الْحِمَارِ يَحْمِلُ أَسْفَارًا﴾',
  svg: `${sky('aS', '#f0d6a6', '#d9a56a')}<circle class="sun" cx="80" cy="90" r="30"/>
    <path class="gr" d="M0 320 L400 320 L400 500 L0 500Z"/><g class="road">${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 60} 352 h30"/>`).join('')}</g>
    <g class="don"><g class="bob">
      <g class="legs"><path class="l1" d="M162 268 L158 318"/><path class="l2" d="M176 270 L180 318"/><path class="l1" d="M232 270 L236 318"/><path class="l2" d="M246 268 L242 318"/></g>
      <path class="body" d="M150 250 C 150 226, 180 220, 210 222 C 238 222, 258 228, 258 252 C 258 272, 230 276, 204 276 C 176 276, 150 274, 150 250Z"/>
      <path class="body" d="M246 236 C 258 214, 268 196, 276 186 L 292 194 C 286 208, 276 228, 262 248Z"/>
      <path class="body" d="M276 186 C 284 178, 300 180, 314 194 C 318 202, 312 208, 304 206 L 288 200Z"/>
      <path class="body" d="M282 184 L 280 158 L 288 182Z M290 184 L 294 160 L 296 186Z"/>
      <path class="tail" d="M150 244 C 140 252, 138 266, 140 278"/>
      <g class="books">${[[0, '#7a3a2a'], [1, '#2a4a6a'], [2, '#5a6a2a'], [3, '#6a2a4a'], [4, '#8a6a2a']].map(([i, c]) => `<rect class="bk" x="${176 + (i % 2) * 6}" y="${208 - i * 13}" width="${66 - (i % 2) * 8}" height="12" rx="2" fill="${c}" style="--i:${i}"/>`).join('')}</g>
      <g class="open"><path d="M180 100 L208 106 L208 136 L180 130Z"/><path d="M236 100 L208 106 L208 136 L236 130Z"/>${[112, 118, 124].map(y => `<path class="ln" d="M184 ${y - 2} L204 ${y + 3} M212 ${y + 3} L232 ${y - 2}"/>`).join('')}</g>
    </g></g>`,
  beats: [
    [4200, 'b1', 'حمار يمشي في طريق طويل'],
    [5000, 'b2', 'وعلى ظهره كتب… كتاب فوق كتاب', '﴿يَحْمِلُ أَسْفَارًا﴾', (s, f, a) => [0, 1, 2, 3, 4].forEach(i => a.later(() => s.pluck(330 + i * 40, .03), 300 + i * 420))],
    [4600, 'b3', 'يتعب في حملها، ويقطع فيها المسافات'],
    [5400, 'b4', 'فيها علم ونور… وهو ما يدري وش فيها', null, s => s.pluck(1320, .025)],
    [5800, '', '﴿مَثَلُ الَّذِينَ حُمِّلُوا التَّوْرَاةَ ثُمَّ لَمْ يَحْمِلُوهَا﴾', 'حفظوها وقروها… وما عملوا بها'],
    [5600, 'b5', 'وكذا كل من عنده كتاب الله وما ينتفع فيه', 'يحفظ ويقرأ ويتعب… وما يتدبر ولا يعمل'],
    [5400, 'b6', '﴿بِئْسَ مَثَلُ الْقَوْمِ الَّذِينَ كَذَّبُوا بِآيَاتِ اللَّهِ﴾'],
  ],
});

// The chip on a surah's story: «أمثال السورة · ٣» when the surah holds parables the section explains.
const hubRow = (EXTRA.hub || []).find(x => x.id === S_ID);
const chip = s => { const n = hubRow && hubRow.bys && hubRow.bys[s]; return n ? `<a class="pill mt-chip" href="#${S_ID}/s/${s}">${I.spark}أمثال السورة · ${AR(n)}</a>` : ''; };
return { chip, FILMS };
})();
