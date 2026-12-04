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
    <div class="mt-stage" id="mtStage" role="button" tabindex="0" aria-label="فيلم المثل: اضغط للإيقاف المؤقت">
      <svg viewBox="0 0 400 500" aria-hidden="true" id="mtSvg"></svg>
      <div class="mt-bars" id="mtBars"></div>
      <button class="mt-mute" id="mtMute" type="button" aria-label="الصوت" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w" d="M16 9a4 4 0 010 6"/></svg></button>
      <div class="mt-pause" aria-hidden="true"><span>${ic.play}</span></div>
      <div class="mt-cap" id="mtCap" aria-live="polite"></div>
      <div class="mt-start" id="mtStart"><button type="button" id="mtGo">${ic.play}شغّل الفيلم</button><p>${esc(f.len)}</p></div>
      <div class="mt-end" id="mtEnd"><p class="v">${esc(f.end[0])}</p><p class="r">${esc(f.end[1])}</p><button type="button" id="mtAgain">شاهد مرة ثانية</button></div>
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
    hum(fs = [196, 247, 294]) { if (!ac || muted) return; fs.forEach((fr, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fr; g.gain.value = 0; g.gain.linearRampToValueAtTime(.025, ac.currentTime + 1.5 + i * .3); g.gain.linearRampToValueAtTime(0, ac.currentTime + 6); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 6.2); }); },
  };
  const say = (t, small) => { cap.classList.remove('on'); setTimeout(() => { cap.innerHTML = `${t.startsWith('﴿') ? `<span class="ayah">${esc(t)}</span>` : esc(t)}${small ? `<small>${esc(small)}</small>` : ''}`; cap.classList.add('on'); }, 350); };
  const api = { svg, el, snd, say, st, timers: [], later(fn, ms) { api.timers.push(setTimeout(fn, ms)); } };
  const scene = f.build(api);
  const B = scene.beats;
  bars.innerHTML = B.map(() => '<i><b></b></i>').join('');
  let at = -1, timer = 0, paused = false, left = 0, t0 = 0;
  const prog = () => [...bars.children].forEach((x, i) => { x.classList.toggle('done', i < at); const b = x.firstChild;
    if (i === at) { b.style.transition = 'none'; b.style.width = '0'; requestAnimationFrame(() => { b.style.transition = `width ${B[at].ms}ms linear`; b.style.width = '100%'; }); }
    else if (i > at) { b.style.transition = 'none'; b.style.width = '0'; } });
  const step = () => { at++; if (at >= B.length) { st.classList.add('over'); cap.classList.remove('on'); return; } prog(); B[at].go(); left = B[at].ms; t0 = Date.now(); timer = setTimeout(step, left); };
  const stop = () => { clearTimeout(timer); api.timers.forEach(clearTimeout); api.timers = []; snd.noise(false); };
  const begin = () => { stop(); scene.reset(); st.classList.remove('over', 'paused'); paused = false; at = -1;
    if (still()) { at = B.length - 1; prog(); B.forEach(b => b.still && b.still()); say(scene.stillCap || f.end[0]); st.classList.add('over'); return; } step(); };
  $('mtGo').onclick = ev => { ev.stopPropagation(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {} $('mtStart').remove(); begin(); };
  $('mtAgain').onclick = ev => { ev.stopPropagation(); begin(); };
  const toggle = () => { if ($('mtStart') || st.classList.contains('over')) return; paused = !paused; st.classList.toggle('paused', paused);
    const cb = bars.children[at] && bars.children[at].firstChild;
    if (paused) { clearTimeout(timer); left -= Date.now() - t0; if (cb) { cb.style.width = getComputedStyle(cb).width; cb.style.transition = 'none'; } if (ac) ac.suspend(); }
    else { t0 = Date.now(); timer = setTimeout(step, Math.max(300, left)); if (cb) { cb.style.transition = `width ${left}ms linear`; cb.style.width = '100%'; } if (ac) ac.resume(); } };
  st.onclick = toggle; st.onkeydown = ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); toggle(); } };
  $('mtMute').onclick = ev => { ev.stopPropagation(); muted = !muted; $('mtMute').setAttribute('aria-pressed', String(muted)); if (muted) snd.noise(false); };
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

// The chip on a surah's story: «أمثال السورة · ٣» when the surah holds parables the section explains.
const hubRow = (EXTRA.hub || []).find(x => x.id === S_ID);
const chip = s => { const n = hubRow && hubRow.bys && hubRow.bys[s]; return n ? `<a class="pill mt-chip" href="#${S_ID}/s/${s}">${I.spark}أمثال السورة · ${AR(n)}</a>` : ''; };
return { chip, FILMS };
})();
