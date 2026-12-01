// The site's basic pages: من نحن، المصادر والمنهج، تواصل معنا، سياسة الخصوصية، الشروط والأحكام.
// Every text comes from content/site.json (content-en/site.json in the English edition), so this file holds none.
// Routes: #about, #method, #contact, #privacy, #terms. Also adds the small footer to home, sections and journey,
// and a row of links to the settings sheet. The contact form posts to /api/contact (see worker/index.js).
const SITE = (() => {
  const D = SITE_DATA;
  const byId = Object.fromEntries(D.pages.map(p => [p.id, p]));
  const el = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const links = cls => `<nav class="${cls}" aria-label="${esc(D.foot)}">${D.order.map(id => `<a href="#${id}">${esc(byId[id].t)}</a>`).join('')}</nav>`;
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  let opened = 0, from = 'home';

  function footer() {
    for (const v of ['home', 'sections', 'journey']) {
      const host = el(v);
      if (!host || host.querySelector('.site-foot')) continue;
      host.insertAdjacentHTML('beforeend', `<footer class="site-foot">${links('site-links')}<p>${esc(D.brand)} · ${esc(D.foot_note)}</p></footer>`);
    }
    const sheet = el('sheet'), inst = el('install');
    if (sheet && !sheet.querySelector('.site-links')) (inst || sheet.lastElementChild).insertAdjacentHTML('beforebegin', links('site-links in-sheet'));
  }

  function form() {
    const F = D.form;
    return `<form class="site-form" id="siteForm" novalidate>
<fieldset class="sf-kinds"><legend>${esc(F.kind)}</legend>${Object.entries(F.kinds).map(([k, t], i) => `<label><input type="radio" name="kind" value="${k}"${i === 0 ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</fieldset>
<label class="sf-l" for="sfText">${esc(F.text)}</label>
<textarea class="sf-in" id="sfText" name="text" rows="6" maxlength="4000" placeholder="${esc(F.text_ph)}" required></textarea>
<div class="sf-two">
<div><label class="sf-l" for="sfName">${esc(F.name)} <span>${esc(F.opt)}</span></label><input class="sf-in" id="sfName" name="name" maxlength="80" autocomplete="name"></div>
<div><label class="sf-l" for="sfEmail">${esc(F.email)} <span>${esc(F.opt)}</span></label><input class="sf-in" id="sfEmail" name="email" type="email" maxlength="200" autocomplete="email" dir="ltr" aria-describedby="sfEh"><small class="sf-h" id="sfEh">${esc(F.email_hint)}</small></div>
</div>
<div class="sf-hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
<p class="sf-err" id="sfErr" role="alert"></p>
<button class="btn primary" id="sfSend">${esc(F.send)}</button>
<p class="sf-priv">${F.privacy}</p>
</form>
<div class="sf-ok" id="sfOk" hidden tabindex="-1"><div class="sf-tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>${esc(F.ok_t)}</h2><p>${esc(F.ok_s)}</p><button class="btn ghost small" type="button" id="sfAgain">${esc(F.again)}</button></div>`;
  }

  function wire(ctx) {
    const f = el('siteForm'); if (!f) return;
    const F = D.form, err = el('sfErr'), btn = el('sfSend');
    const fail = (msg, focus) => { err.textContent = msg; if (focus) focus.focus(); };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      err.textContent = '';
      const text = f.text.value.trim(), email = f.email.value.trim();
      if (text.length < 5) return fail(F.err_text, f.text);
      if (email && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email)) return fail(F.err_email, f.email);
      btn.disabled = true; btn.textContent = F.sending;
      try {
        const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          kind: f.kind.value, text, name: f.name.value.trim(), email, website: f.website.value,
          page: from, lang: document.documentElement.lang === 'en' ? 'en' : 'ar', ms: Date.now() - opened }) });
        if (r.ok) {
          f.hidden = true; el('sfOk').hidden = false; el('sfOk').focus();
          if (ctx && ctx.confetti) ctx.confetti();
          return;
        }
        const j = await r.json().catch(() => ({}));
        fail(j.error === 'wait' ? F.err_wait : j.error === 'email' ? F.err_email : j.error === 'text' ? F.err_text : F.err_net);
      } catch (x) { fail(F.err_net); }
      finally { btn.disabled = false; btn.textContent = F.send; }
    });
    el('sfAgain').onclick = () => { f.reset(); f.hidden = false; el('sfOk').hidden = true; opened = Date.now(); f.text.focus(); };
  }

  function show(h, ctx) {
    const p = byId[h]; if (!p) return;
    const root = el('site');
    const others = D.order.filter(id => id !== h).map(id => `<a href="#${id}"><b>${esc(byId[id].t)}</b><small>${esc(byId[id].s)}</small></a>`).join('');
    root.innerHTML = `<header class="top"><div><a class="sec-back" href="#${esc(from)}">${BACK}${esc(D.brand)}</a><h1 class="h-title">${esc(p.t)}</h1><p class="hello">${esc(p.s)}</p></div></header>
<div class="site-body">${p.body}${h === 'contact' ? form() : ''}</div>
<nav class="site-more" aria-label="${esc(D.foot)}">${others}</nav>`;
    document.title = p.t + ' · ' + D.brand;
    opened = Date.now();
    wire(ctx);
  }

  // Where the reader came from, so the back link returns there (not to another basic page).
  addEventListener('hashchange', e => {
    const old = decodeURIComponent((String(e.oldURL || '').split('#')[1]) || '');
    if (old && !byId[old] && !/^edit/.test(old)) from = old;
  });
  footer();
  return { owns: h => !!byId[h], show, footer };
})();
