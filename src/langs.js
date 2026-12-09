// The language switch. Every .lang-sw link is a plain link to the other edition while only Arabic and English are
// live; once more languages are live (i18n/langs.json, content-<lang>/stories), a tap opens a short list of all of
// them instead, each in its own name. The build fills in LANGS: [{ id, name, dir, href, cur }].
(() => {
  const LANGS = /*LANGS*/[];
  if (LANGS.filter(l => !l.cur).length < 2) return;
  const cur = LANGS.find(l => l.cur) || LANGS[0];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const globe = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
  let sheet;
  function open() {
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'lang-sheet';
      sheet.hidden = true;
      sheet.innerHTML = `<div class="lang-box" role="dialog" aria-modal="true" aria-label="${esc(cur.name)}"><ul>${LANGS.map(l =>
        `<li><a class="lang-pick${l.cur ? ' on' : ''}" href="${esc(l.href)}" lang="${esc(l.id)}" hreflang="${esc(l.id)}" dir="${esc(l.dir)}" data-lang="${esc(l.id)}"${l.cur ? ' aria-current="true"' : ''}>${esc(l.name)}</a></li>`).join('')}</ul></div>`;
      sheet.addEventListener('click', e => {
        const a = e.target.closest('.lang-pick');
        if (a) { try { localStorage.setItem('qisas-lang', a.dataset.lang); } catch (x) {} if (a.classList.contains('on')) { e.preventDefault(); close(); } return; }
        if (!e.target.closest('.lang-box')) close();
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && !sheet.hidden) close(); });
      document.body.appendChild(sheet);
    }
    sheet.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('in'); const a = sheet.querySelector('.lang-pick.on') || sheet.querySelector('.lang-pick'); if (a) a.focus(); });
  }
  function close() { sheet.classList.remove('in'); setTimeout(() => { sheet.hidden = true; }, 180); }
  const dress = () => document.querySelectorAll('.lang-sw:not([data-ls])').forEach(a => {
    a.dataset.ls = '1';
    a.setAttribute('aria-haspopup', 'dialog');
    a.lang = cur.id; a.dir = cur.dir;
    a.innerHTML = globe + `<span>${esc(cur.name)}</span>`;
  });
  document.addEventListener('click', e => { const a = e.target.closest('.lang-sw'); if (a) { e.preventDefault(); e.stopImmediatePropagation(); open(); } }, true);
  if (document.readyState === 'complete') dress(); else document.addEventListener('DOMContentLoaded', dress); // deferred script: after the whole of it
})();
