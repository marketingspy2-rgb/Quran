// ---------- wide screens (a computer, a big tablet on its side) ----------
// On a phone every page is one column, and it stays exactly so. From 1100px up, a page that would otherwise be a
// narrow strip in the middle of a big screen is laid out across it: an entry of a section gets its title across the
// top, the text on one side and its picture, details, sharing and sources on the other (they stay in view while the
// text scrolls); the story being read gets the progress ring and the way to the next page beside it.
// The page's own elements are only moved into wrappers (.dk-head / .dk-main / .dk-side); going back to a narrow
// window puts each one back where it was, in the same order. Nothing is rendered twice and no listener is lost.
const DESK = (() => {
  const mq = matchMedia('(min-width:1100px)');
  const HEAD = '.x-top,.lt-top,.x-kind,.lt-kind,.md-k,.x-title,.lt-title,.x-h1,.x-lead,.x-sub,.td-verse,.td-title,.tq-q-mark,.k-cover,.wn-top,.wn-kicker,.wn-title,.wn-hook';
  const SIDE = '.cr-row,.cr-status,.x-pic,.x-meta,.as-head,.x-src,.lt-src,.x-after,.lt-after,.td-word,.td-acts,.td-pn,.td-src,.k-pic,.md-go,.md-all,.draft-note,.w-pic,.wn-nav';
  // the pages that read as an entry: the section engine's entries, a لطيفة, a day of تدبّر اليوم, a topic or a question, a children's story
  const ENTRY = '.x-entry,.lt-note-v,.td-day,.md-topic,.tq-q,.k-story,.wn-entry';
  let busy = false, queued = false;

  function split(el) {
    const kids = [...el.children];
    kids.forEach((c, i) => { c.dataset.dkI = i; });
    const head = document.createElement('div'), main = document.createElement('div'), side = document.createElement('div');
    head.className = 'dk-head'; main.className = 'dk-main'; side.className = 'dk-side';
    let top = true;
    for (const c of kids) {
      if (top && c.matches(HEAD)) { head.append(c); continue; }
      top = false;
      (c.matches(SIDE) ? side : main).append(c);
    }
    if (!side.children.length) { unwrap(el, [head, main, side]); return; }
    el.append(head, main, side);
    el.classList.add('dk-split');
    tidy(el);
  }
  function unwrap(el, wraps) {
    const kids = wraps.flatMap(w => [...w.children]).sort((a, b) => a.dataset.dkI - b.dataset.dkI);
    wraps.forEach(w => w.remove());
    for (const c of kids) { el.append(c); delete c.dataset.dkI; }
    el.classList.remove('dk-split');
  }
  // A page that adds something to an entry after it was laid out (a «next» card, a found answer): it joins the text side.
  function tidy(el) {
    const main = el.querySelector(':scope > .dk-main');
    if (!main) { el.classList.remove('dk-split'); return false; }
    for (const c of [...el.children]) if (!c.classList.contains('dk-head') && !c.classList.contains('dk-main') && !c.classList.contains('dk-side')) {
      c.dataset.dkI = 1e4 + main.children.length;
      (c.matches(SIDE) ? el.querySelector(':scope > .dk-side') : main).append(c);
    }
    // something placed next to a heading later (the share row is added after the title) goes to its own side
    const head = el.querySelector(':scope > .dk-head'), side = el.querySelector(':scope > .dk-side');
    const stray = head ? [...head.children].filter(c => !c.matches(HEAD)) : [];
    const after = Math.max(-1, ...[...head.children].filter(c => c.matches(HEAD)).map(c => +c.dataset.dkI || 0));
    stray.forEach((c, i) => { if (c.dataset.dkI === undefined) c.dataset.dkI = after + (i + 1) / 100; });
    for (const c of stray.reverse()) (c.matches(SIDE) ? side : main).prepend(c);
    for (const c of [...main.children]) if (c.matches(SIDE)) { if (c.dataset.dkI === undefined) c.dataset.dkI = 1e4; side.append(c); }
    return true;
  }

  // The story being read: its progress ring sits with the page links beside the text, not over the text.
  function reading(wide) {
    const dock = document.getElementById('dock'), end = document.getElementById('rEnd'), read = document.getElementById('read');
    if (!dock || !end || !read) return;
    if (wide && dock.parentNode !== end) end.prepend(dock);
    else if (!wide && dock.parentNode === end) read.append(dock);
  }
  // A prophet's chapter reads the same way: its parts listed on one side, its ring on the other.
  const IN_STORY = document.documentElement.lang === 'ar' ? 'في هالفصل' : 'In this chapter';
  function chapter(wide) {
    const view = document.getElementById('pread'), body = document.getElementById('prBody'), dock = document.getElementById('prDock');
    if (!view || !body) return;
    const sheet = body.parentNode;
    let side = document.getElementById('dkPrSide'), end = document.getElementById('dkPrEnd');
    if (!wide) {
      if (dock && end && dock.parentNode === end) view.append(dock);
      if (side) side.remove(); if (end) end.remove();
      return;
    }
    if (!side) { side = document.createElement('nav'); side.id = 'dkPrSide'; side.className = 'r-side'; sheet.prepend(side); }
    if (!end) { end = document.createElement('aside'); end.id = 'dkPrEnd'; end.className = 'r-end'; sheet.append(end); }
    if (dock && dock.parentNode !== end) end.prepend(dock);
    const hs = [...body.querySelectorAll('h2, h3')].filter(h => h.textContent.trim());
    const sig = hs.map(h => h.textContent.trim()).join('|');
    if (side.dataset.sig === sig) return;
    side.dataset.sig = sig;
    if (hs.length < 3) { side.innerHTML = ''; return; }
    hs.forEach((h, i) => { if (!h.id) h.id = 'dk-h-' + i; });
    side.innerHTML = '<div class="toc"><p>' + IN_STORY + '</p>' + hs.map(h => '<a href="#' + location.hash.slice(1) + '" data-to="' + h.id + '"></a>').join('') + '</div>';
    side.querySelectorAll('a').forEach((a, i) => { a.textContent = hs[i].textContent.trim(); });
    side.onclick = e => { const a = e.target.closest('a[data-to]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.to).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }

  function run() {
    queued = false; busy = true;
    const wide = mq.matches;
    reading(wide);
    chapter(wide);
    if (wide) {
      for (const el of document.querySelectorAll(ENTRY)) {
        if (el.classList.contains('dk-split') && tidy(el)) continue;
        if (el.offsetParent || el.getClientRects().length) split(el);
      }
    } else {
      for (const el of document.querySelectorAll('.dk-split')) unwrap(el, [...el.querySelectorAll(':scope > .dk-head, :scope > .dk-main, :scope > .dk-side')]);
    }
    busy = false;
  }
  const soon = () => { if (!busy && !queued) { queued = true; requestAnimationFrame(run); } };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
  mq.addEventListener('change', soon);
  soon();
  return { run };
})();
