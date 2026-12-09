// «عجائب القرآن»: its own section of the app. Everything for it lives here and in wonders.css;
// app.js only sends #wonders… addresses to Wonders.show(). The light index (titles and teasers) is in the page,
// the full texts are fetched once from wonders.json.
const Wonders = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = WONDERS;
  const byId = {}, catOf = {};
  W.items.forEach((x, i) => { x.i = i; byId[x.id] = x; });
  W.cats.forEach((c, i) => { catOf[c.id] = c; c.items = W.items.filter(x => x.cat === c.id); ART[900 + i] = { m: c.m, p: c.c }; c.art = 900 + i; });
  const QUIZ_LEN = 7;

  // ---------- saved on this device ----------
  const KEY = 'qisas-wonders-v1';
  const st = { seen: {}, saved: {}, best: 0, right: {} };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const seenN = list => list.filter(x => st.seen[x.id]).length;

  // ---------- full texts ----------
  let full = null, loading = null;
  function load() {
    if (full) return Promise.resolve(full);
    return loading || (loading = fetch('wonders.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => (full = d)).catch(e => { loading = null; throw e; }));
  }

  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
    mark: '<svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-4-5 4z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>',
    dice: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="12" cy="12" r="1.2"/></svg>',
    quiz: '<svg viewBox="0 0 24 24"><path d="M9.5 9a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 4"/><circle cx="12" cy="17" r=".6"/><circle cx="12" cy="12" r="9"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M5 5h6a2 2 0 012 2v12a2 2 0 00-2-2H5zM19 5h-4a2 2 0 00-2 2"/><path d="M13 19a2 2 0 012-2h4V5"/></svg>',
  };
  const LEVEL_D = {
    thabit: 'معنى منصوص عليه في كتب التفسير المعتمدة أو في حديث صحيح.',
    istinbat: 'لفتة استنبطها أهل البلاغة والتفسير من النص. وجيهة ومقبولة، بس هي اجتهاد في الفهم.',
    khilaf: 'فيها أكثر من قول عند أهل العلم. اقرأ التنبيه تحت.',
  };

  // The day's entry: the same for everyone on the same date.
  function today() {
    const d = new Date();
    const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    return W.items[(n * 37) % W.items.length];
  }

  const rowHtml = x => `<a class="wn-row${st.seen[x.id] ? ' seen' : ''}" href="#wonders/${x.id}">
    <span class="wn-dot" style="--wnc:${catOf[x.cat].c[1]}">${st.seen[x.id] ? ICON.check : ''}</span>
    <span class="wn-row-in"><span class="wn-row-t">${esc(x.title)}</span><span class="wn-row-h">${esc(x.hook)}</span></span>${ICON.chev}</a>`;

  // ---------- screens ----------
  function home() {
    const t = today(), c = catOf[t.cat];
    const done = seenN(W.items), frac = done / W.items.length;
    const savedN = Object.keys(st.saved).filter(id => byId[id]).length;
    $('wonders').innerHTML = `<div class="tabbed wn-home">
      <header class="top"><div><a class="sec-back" href="#sections/asrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>الأقسام</a><p class="hello">${AR(W.items.length)} عجيبة في ${AR(W.cats.length)} أبواب</p><h1 class="h-title">عجائب القرآن</h1></div>
        <span class="wn-ring" aria-label="اكتشفت ${AR(done)} من ${AR(W.items.length)}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface2)" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--brand)" stroke-width="4" stroke-linecap="round" stroke-dasharray="97.4" stroke-dashoffset="${(97.4 * (1 - frac)).toFixed(1)}"/></svg><b>${done ? AR(done) : '<small>جديد</small>'}</b></span></header>
      <a class="hero wn-hero" href="#wonders/${t.id}">${artSVG(c.art)}<span class="hero-shade"></span><span class="hero-in">
        <span class="pill">عجيبة اليوم · ${esc(c.short)}</span>
        <span class="hero-t">${esc(t.title)}</span><span class="hero-s">${esc(t.hook)}</span>
        <span class="hero-row"><span class="hero-go">${st.seen[t.id] ? 'اقرأها مرة ثانية' : 'وش السر؟'}</span></span></span></a>
      <div class="wn-acts">
        <button class="wn-act" id="wnWRandom" type="button">${ICON.dice}<b>فاجئني</b><span>عجيبة ما قريتها</span></button>
        <a class="wn-act" href="#wonders/quiz">${ICON.quiz}<b>اختبر نفسك</b><span>${st.best ? 'أحسن نتيجة ' + AR(st.best) + ' من ' + AR(QUIZ_LEN) : AR(QUIZ_LEN) + ' أسئلة سريعة'}</span></a>
        <a class="wn-act" href="#wonders/saved">${ICON.mark}<b>المحفوظات</b><span>${savedN ? AR(savedN) + ' محفوظة' : 'احفظ اللي يعجبك'}</span></a>
      </div>
      ${W.film ? `<a class="wn-fcard" href="#wonders/${W.film.id}"><span class="wn-fcard-art" aria-hidden="true"><i>${esc(W.film.open.a)}</i><i>${esc(W.film.open.b)}</i></span><span class="wn-fcard-in"><span class="wn-fcard-k">فيلم قصير</span><b>${esc(W.film.title)}</b><span>${esc(W.film.hook)}</span></span><span class="wn-fcard-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 6v12l9-6z"/></svg></span></a>` : ''}
      <label class="search wn-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="wnWq" type="search" placeholder="دوّر: مطر، يوسف، الفاتحة" autocomplete="off"></label>
      <div id="wnWFound" hidden></div>
      <div id="wnWCats"><h2 class="wn-h2">الأبواب</h2><div class="wn-grid">${W.cats.map(k => {
        const n = seenN(k.items);
        return `<a class="wn-cat" href="#wonders/c/${k.id}"><span class="wn-cat-art">${artSVG(k.art)}</span><span class="wn-cat-in"><span class="wn-cat-n">${AR(k.items.length)} عجيبة</span><span class="wn-cat-t">${esc(k.name)}</span><span class="wn-cat-s">${esc(k.short)}</span><span class="bar"><i style="width:${Math.round(n / k.items.length * 100)}%"></i></span></span></a>`;
      }).join('')}</div></div>
      <p class="draft-note">هذا القسم مسودة، ولسه ما راجعه مختص شرعي. كل عجيبة مكتوب تحتها مصدرها ودرجتها: ثابتة عند المفسرين، أو استنباط بلاغي، أو فيها أكثر من قول.</p></div>`;
    $('wnWRandom').onclick = () => {
      const pool = W.items.filter(x => !st.seen[x.id]);
      const pick = (pool.length ? pool : W.items)[Math.floor(Math.random() * (pool.length || W.items.length))];
      location.hash = 'wonders/' + pick.id;
    };
    const q = $('wnWq');
    q.oninput = () => {
      const s = plain(q.value);
      const box = $('wnWFound');
      if (s.length < 2) { box.hidden = true; $('wnWCats').hidden = false; return; }
      const hits = W.items.filter(x => plain(x.title + ' ' + x.hook + ' ' + (x.k || '')).includes(s)).slice(0, 40);
      box.innerHTML = hits.length ? hits.map(rowHtml).join('') : '<p class="empty">ما لقينا شي بهالكلمة.</p>';
      box.hidden = false; $('wnWCats').hidden = true;
    };
  }
  // Search ignores tashkeel and hamza forms.
  const plain = s => s.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();

  function listPage(title, sub, list, art, emptyText) {
    $('wonders').innerHTML = `<div class="wn-page">
      <div class="wn-cover">${art ? artSVG(art) : ''}<span class="hero-shade"></span>
        <a class="round wn-back" href="#wonders" aria-label="رجوع">${ICON.back}</a>
        <div class="wn-cover-in"><h1>${esc(title)}</h1><p>${esc(sub)}</p>${list.length ? `<span class="pill">${AR(seenN(list))} من ${AR(list.length)}</span>` : ''}</div></div>
      <div class="wn-list">${list.length ? list.map(rowHtml).join('') : `<p class="empty">${emptyText}</p>`}</div></div>`;
  }

  let seq = [];           // the list the open entry belongs to, for next/previous
  function entry(x) {
    const c = catOf[x.cat];
    const fromSaved = prev === 'wonders/saved';
    seq = fromSaved ? W.items.filter(y => st.saved[y.id]) : c.items;
    if (!seq.includes(x)) seq = c.items;
    const at = seq.indexOf(x);
    const el = $('wonders');
    el.style.setProperty('--wnc', c.c[1]);
    el.innerHTML = `<article class="wn-entry">
      <div class="wn-top"><a class="round" href="#wonders/${fromSaved ? 'saved' : 'c/' + c.id}" aria-label="رجوع">${ICON.back}</a>
        <span class="wn-count">${AR(at + 1)} / ${AR(seq.length)}</span>
        <span class="wn-top-acts"><button class="round${st.saved[x.id] ? ' on' : ''}" id="wnWSave" type="button" aria-label="احفظ" aria-pressed="${!!st.saved[x.id]}">${ICON.mark}</button><button class="round" id="wnWShare" type="button" aria-label="شارك">${ICON.share}</button></span></div>
      <a class="wn-kicker" href="#wonders/c/${c.id}">${esc(c.short)}</a>
      <h1 class="wn-title">${esc(x.title)}</h1>
      <p class="wn-hook">${esc(x.hook)}</p>
      ${picHTML('w-' + x.id, x.title, 'w-pic')}
      <div id="wnWBody"><div class="wn-skel"><i></i><i></i><i></i></div></div>
      <p class="toast-inline" id="wnWToast" aria-live="polite"></p>
      <nav class="wn-nav">${at > 0 ? `<a href="#wonders/${seq[at - 1].id}" class="wn-nav-a"><span>اللي قبلها</span><b>${esc(seq[at - 1].title)}</b></a>` : '<span></span>'}
        ${at < seq.length - 1 ? `<a href="#wonders/${seq[at + 1].id}" class="wn-nav-a next"><span>اللي بعدها</span><b>${esc(seq[at + 1].title)}</b></a>` : `<a href="#wonders" class="wn-nav-a next"><span>خلصت هالباب</span><b>ارجع للأبواب</b></a>`}</nav></article>`;
    $('wnWSave').onclick = () => {
      if (st.saved[x.id]) delete st.saved[x.id]; else st.saved[x.id] = 1;
      save();
      $('wnWSave').classList.toggle('on', !!st.saved[x.id]); $('wnWSave').setAttribute('aria-pressed', !!st.saved[x.id]);
      toast(st.saved[x.id] ? 'انحفظت في المحفوظات.' : 'انشالت من المحفوظات.');
    };
    $('wnWShare').onclick = () => {
      const url = location.href.split('#')[0] + '#wonders/' + x.id;
      const text = `${x.title}\n${x.hook}`;
      if (typeof SHARE !== 'undefined') return SHARE.open({ k: 'note', label: 'عجائب الإعجاز · ' + c.short, title: x.title, text: x.hook, link: 'wonders/' + x.id, src: 'عجائب الإعجاز، قصص السور', id: 'w' + x.id, plain: { title: x.title, text, url } });
      if (navigator.share) navigator.share({ title: x.title, text, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url).then(() => toast('انسخ الرابط.'), () => toast('ما قدرنا ننسخ الرابط.'));
    };
    load().then(d => { if (cur === 'wonders/' + x.id) fill(x, d.items[x.id]); })
      .catch(() => { if (cur === 'wonders/' + x.id) $('wnWBody').innerHTML = '<p class="empty">ما قدرنا نحمّل النص. تأكد من النت وحاول مرة ثانية.</p>'; });
  }
  function toast(t) { const el = $('wnWToast'); if (!el) return; el.textContent = t; clearTimeout(toast.t); toast.t = setTimeout(() => { el.textContent = ''; }, 2600); }

  function fill(x, f) {
    const open = !!st.seen[x.id];
    const verses = f.v.map((v, i) => `${i && f.v.length === 2 ? '<span class="wn-vs" aria-hidden="true">و</span>' : ''}<figure class="wn-verse"><blockquote>${v.h}</blockquote>
      <figcaption><span>${v.ref} · صفحة ${AR(v.pg)}</span>${v.story && typeof STORIES !== 'undefined' && STORIES.some(s => s.slug === v.story) ? `<a href="#${v.story}">${ICON.book}قصة السورة</a>` : ''}</figcaption></figure>`).join('');
    const quiz = f.quiz ? `<section class="wn-quiz" id="wnWQuiz"><p class="wn-quiz-k">جرّب نفسك</p><p class="wn-quiz-q">${esc(f.quiz.q)}</p><div class="wn-opts">${shuffle(f.quiz.o.map((o, i) => ({ o, i }))).map(({ o, i }) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="wn-quiz-r" id="wnWQuizR" aria-live="polite"></p></section>` : '';
    $('wnWBody').innerHTML = `<div class="wn-verses${f.v.length === 2 ? ' two' : ''}">${verses}</div>
      <button class="btn primary wn-reveal" id="wnWReveal" type="button"${open ? ' hidden' : ''}>وش السر؟</button>
      <div class="wn-answer" id="wnWAnswer"${open ? '' : ' hidden'}>
        <div class="prose wn-prose">${f.html}</div>
        ${f.note ? `<aside class="wn-note"><b>تنبيه</b><p>${f.note}</p></aside>` : ''}
        ${quiz}
        <div class="wn-meta"><p class="wn-level ${x.level}"><b>${W.levels[x.level]}</b>${LEVEL_D[x.level]}</p>
          <p class="wn-src"><b>المصدر</b>${esc(f.src)}</p>
          <p class="wn-draft">مسودة، لسه ما راجعها مختص شرعي.</p></div></div>`;
    $('wnWReveal').onclick = () => {
      $('wnWReveal').hidden = true; const a = $('wnWAnswer'); a.hidden = false; a.classList.add('in');
      st.seen[x.id] = 1; save();
    };
    const qz = $('wnWQuiz');
    if (qz) qz.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        if (qz.classList.contains('done')) return;
        const ok = +b.dataset.i === f.quiz.r;
        qz.classList.add('done'); b.classList.add(ok ? 'ok' : 'no');
        qz.querySelector(`button[data-i="${f.quiz.r}"]`).classList.add('ok');
        $('wnWQuizR').textContent = ok ? 'صح عليك.' : 'مو هذي. الجواب الصح باللون الأخضر.';
        if (ok) { st.right[x.id] = 1; save(); }
      };
    });
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- quiz game ----------
  let game = null;
  function quiz() {
    $('wonders').innerHTML = `<div class="wn-game"><div class="wn-top"><a class="round" href="#wonders" aria-label="سكّر">${ICON.x}</a><span class="wn-count" id="wnGCount"></span><span class="wn-top-acts"></span></div><div id="wnGBody"><div class="wn-skel"><i></i><i></i><i></i></div></div></div>`;
    load().then(d => {
      if (cur !== 'wonders/quiz') return;
      const pool = shuffle(W.items.filter(x => d.items[x.id].quiz)).slice(0, QUIZ_LEN);
      game = { d, pool, at: 0, score: 0 };
      ask();
    }).catch(() => { if (cur === 'wonders/quiz') $('wnGBody').innerHTML = '<p class="empty">ما قدرنا نحمّل الأسئلة. تأكد من النت وحاول مرة ثانية.</p>'; });
  }
  function ask() {
    const g = game, x = g.pool[g.at], f = g.d.items[x.id], c = catOf[x.cat];
    $('wonders').style.setProperty('--wnc', c.c[1]);
    $('wnGCount').textContent = `${AR(g.at + 1)} / ${AR(g.pool.length)}`;
    $('wnGBody').innerHTML = `<div class="wn-gbar"><i style="width:${g.at / g.pool.length * 100}%"></i></div>
      <p class="wn-kicker">${esc(c.short)}</p>
      <p class="wn-gq">${esc(f.quiz.q)}</p>
      <div class="wn-opts big" id="wnGOpts">${shuffle(f.quiz.o.map((o, i) => ({ o, i }))).map(({ o, i }) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="wn-gafter" id="wnGAfter" hidden><p id="wnGSay"></p><a class="link" href="#wonders/${x.id}">اقرأ العجيبة: ${esc(x.title)}</a><button class="btn primary" id="wnGNext" type="button">${g.at === g.pool.length - 1 ? 'شوف النتيجة' : 'السؤال اللي بعده'}</button></div>`;
    const box = $('wnGOpts');
    box.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        if (box.classList.contains('done')) return;
        const ok = +b.dataset.i === f.quiz.r;
        box.classList.add('done'); b.classList.add(ok ? 'ok' : 'no');
        box.querySelector(`button[data-i="${f.quiz.r}"]`).classList.add('ok');
        if (ok) { g.score++; st.right[x.id] = 1; }
        $('wnGSay').textContent = ok ? 'صح عليك.' : 'مو هذي. الجواب الصح باللون الأخضر.';
        $('wnGAfter').hidden = false;
        $('wnGNext').onclick = () => { g.at++; if (g.at < g.pool.length) ask(); else result(); };
      };
    });
  }
  function result() {
    const g = game, n = g.pool.length;
    if (g.score > st.best) st.best = g.score;
    save();
    const say = g.score === n ? 'ما شاء الله، ولا غلطة.' : g.score >= n - 2 ? 'ممتاز، قريب من الكمال.' : g.score >= n / 2 ? 'زين. كل عجيبة تقراها تزيد نتيجتك.' : 'بداية. اقرأ كم عجيبة وارجع جرّب.';
    $('wnGCount').textContent = '';
    $('wnGBody').innerHTML = `<div class="wn-result"><p class="wn-score"><b>${AR(g.score)}</b><span>من ${AR(n)}</span></p><p class="wn-say">${say}</p>
      <div class="acts"><button class="btn primary" id="wnGAgain" type="button">جولة ثانية</button><a class="btn ghost" href="#wonders">ارجع للعجائب</a></div>
      <h2 class="wn-h2">أسئلة هالجولة</h2><div class="wn-list flat">${g.pool.map(rowHtml).join('')}</div></div>`;
    $('wnGAgain').onclick = quiz;
  }

  // ---------- the film «كل شيء زوجين» ----------
  // Plays by itself: two halves meet, the verse that pairs them shows inside the picture, then the next pair.
  // At the end the halves become one turning circle with الذاريات ٤٩. Tap the picture to pause; that is the only control needed.
  const film = { timer: 0, at: 0, paused: false };
  function filmStop() { clearTimeout(film.timer); film.timer = 0; }
  function filmScreen() {
    const F = W.film, beats = [F.open, ...F.scenes, { end: 1 }];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('wonders').innerHTML = `<div class="wn-film"><div class="wn-top"><a class="round" href="#wonders" aria-label="سكّر">${ICON.x}</a><span class="wn-count">${esc(F.title)}</span><span class="wn-top-acts"><button class="round" id="wnFTopShare" type="button" aria-label="شارك المشهد">${ICON.share}</button></span></div>
      <div class="wn-fstage" id="wnFStage" role="button" tabindex="0" aria-label="المشهد: اضغط يسار للي بعده، ويمين للي قبله، والوسط للإيقاف">
        <div class="wn-fhalf r" id="wnFA"></div><div class="wn-fhalf l" id="wnFB"></div>
        <div class="wn-forb" id="wnFOrb"></div>
        <div class="wn-fcap" id="wnFCap" aria-live="polite"></div>
        <span class="wn-fpause" id="wnFPause" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></span>
      </div>
      <div class="wn-fbar" aria-hidden="true">${beats.map(() => '<i></i>').join('')}</div></div>`;
    const st = $('wnFStage'), bars = [...document.querySelectorAll('.wn-fbar i')];
    const cap = v => v.map(x => `﴿${esc(x.t)}﴾`).join(' … ') + `<small>${v.map(x => esc(x.ref)).join(' · ')}</small>`;
    const gone = () => !st.isConnected || $('wonders').hidden;   // the reader left the film
    function beat() {
      if (gone()) return filmStop();
      const b = beats[film.at];
      bars.forEach((x, i) => x.classList.toggle('on', i <= film.at));
      if (b.end) {
        st.classList.add('merge'); $('wnFCap').classList.remove('in');
        $('wnFOrb').innerHTML = `<div><span class="wn-fring" aria-hidden="true"></span><p class="wn-fv">﴿${esc(F.end.v[0].t)}﴾</p><small>${esc(F.end.v[0].ref)}</small>
          <p class="wn-fv s">﴿${esc(F.end.v[1].t)}﴾</p><p class="wn-fsay">${esc(F.end.say)}</p>
          <div class="wn-facts"><button class="btn primary" id="wnFAgain" type="button">شغّله مرة ثانية</button><button class="btn ghost" id="wnFShare" type="button">شارك</button><a class="btn ghost" href="#wonders">ارجع للعجائب</a></div>
          <details class="wn-fsrc"><summary>المصدر</summary><p>${esc(F.src)}</p></details></div>`;
        $('wnFAgain').onclick = e => { e.stopPropagation(); film.at = 0; st.classList.remove('merge'); beat(); };
        $('wnFShare').onclick = e => { e.stopPropagation(); share(); };
        filmStop(); return;
      }
      st.classList.remove('merge'); st.classList.add('out'); $('wnFCap').classList.remove('in');
      setTimeout(() => {
        if (gone()) return;
        $('wnFA').textContent = b.a; $('wnFB').textContent = b.b; $('wnFCap').innerHTML = cap(b.v);
        st.classList.remove('out'); $('wnFCap').classList.add('in');
      }, reduce ? 0 : 500);
      next(film.at === 0 ? 4200 : 3800);
    }
    function next(ms) { filmStop(); if (!film.paused) film.timer = setTimeout(() => { film.at++; beat(); }, ms); }
    // Jump to a beat (the last one is the end): it shows at once, and its timer starts again unless the film is paused.
    const go = i => { if (gone() || i < 0 || i >= beats.length || i === film.at) return; filmStop(); film.at = i; $('wnFOrb').innerHTML = ''; beat(); };
    const toggle = () => {
      if (beats[film.at].end) return;
      if (reduce) return go(film.at + 1);
      film.paused = !film.paused; st.classList.toggle('paused', film.paused);
      if (film.paused) filmStop(); else next(1200);
    };
    const share = () => EXTRA.kit.stageShare({ k: 'note', label: 'عجائب القرآن', title: F.title, text: `${F.scenes.map(b => `${b.a} و${b.b}`).join('، ')}.\n\n﴿${F.end.v[0].t}﴾ ${F.end.v[0].ref}\n${F.end.say}`, link: 'wonders/' + F.id, src: F.src || 'عجائب القرآن، قصص السور', id: 'wf' + F.id });
    EXTRA.kit.stageNav(st, { next: () => go(film.at + 1), prev: () => go(film.at - 1), toggle });
    $('wnFTopShare').onclick = e => { e.stopPropagation(); share(); };
    film.at = 0; film.paused = false; beat();
  }

  // ---------- routing inside the section ----------
  let cur = '', prev = '';
  const mem = {};          // scroll position of the list screens
  // true for the screens that keep the tab bar
  const isHome = h => h === 'wonders';
  function show(h) {
    if (cur && !byId[cur.slice(8)] && cur !== 'wonders/quiz') mem[cur] = scrollY;
    prev = cur; cur = h; filmStop();
    const rest = h.slice(8);       // after "wonders/"
    document.title = 'عجائب القرآن';
    if (h === 'wonders') home();
    else if (rest === 'quiz') quiz();
    else if (W.film && rest === W.film.id) { filmScreen(); document.title = W.film.title + ' · عجائب القرآن'; }
    else if (rest === 'saved') listPage('المحفوظات', 'العجائب اللي حفظتها على هالجهاز.', W.items.filter(x => st.saved[x.id]), 0, 'ما حفظت شي لسه. افتح أي عجيبة واضغط علامة الحفظ فوق.');
    else if (rest.startsWith('c/')) { const c = catOf[rest.slice(2)]; listPage(c.name, c.d, c.items, c.art, ''); }
    else if (byId[rest]) { entry(byId[rest]); document.title = byId[rest].title + ' · عجائب القرآن'; }
    requestAnimationFrame(() => scrollTo(0, byId[rest] || rest === 'quiz' || (W.film && rest === W.film.id) ? 0 : mem[h] || 0));
  }
  // An address this section doesn't know opens the app's home, like any other unknown address.
  const handles = h => {
    if (h === 'wonders') return true;
    if (!h.startsWith('wonders/')) return false;
    const rest = h.slice(8);
    return rest === 'quiz' || rest === 'saved' || (!!W.film && rest === W.film.id) || !!byId[rest] || (rest.startsWith('c/') && !!catOf[rest.slice(2)]);
  };

  // Swipe between entries: like the story pages, swiping right goes to the next one.
  let tx = 0, ty = 0;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    const x = byId[cur.slice(8)];
    if (!x || $('wonders').hidden) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return;
    const at = seq.indexOf(x), to = seq[at + (dx > 0 ? 1 : -1)];
    if (to) location.hash = 'wonders/' + to.id;
  }, { passive: true });
  addEventListener('keydown', e => {
    const x = byId[cur.slice(8)];
    if (!x || $('wonders').hidden || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const at = seq.indexOf(x), to = e.key === 'ArrowLeft' ? seq[at + 1] : e.key === 'ArrowRight' ? seq[at - 1] : null;
    if (to) location.hash = 'wonders/' + to.id;
  });

  // The card on the app's home screen.
  function homeCard() {
    const el = $('wnWHomeCard');
    if (!el) return;
    const t = today(), c = catOf[t.cat];
    el.innerHTML = `<span class="wnh-art">${artSVG(c.art)}</span><span class="jm-in"><span class="wnh-k">عجيبة اليوم</span><span class="jm-t">${esc(t.title)}</span><span class="jm-s">${esc(t.hook)}</span></span>${ICON.chev}`;
    el.href = '#wonders/' + t.id;
  }

  return { show, handles, isHome, homeCard };
})();
