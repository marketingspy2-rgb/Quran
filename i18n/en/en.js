// English edition only (runs before the section scripts).
// Under any Arabic verse the sections draw, an element <span class="v-en" data-saheeh="S:A"> (A may be "3-5")
// gets the Saheeh International meaning of that ayah or ayahs, loaded from saheeh/S.json the first time.
(() => {
  const files = {};
  const surah = s => files[s] || (files[s] = fetch(`saheeh/${s}.json`).then(r => r.json()).catch(() => { delete files[s]; return null; }));
  async function fill(el) {
    if (el.dataset.saheehDone) return;
    el.dataset.saheehDone = '1';
    const [s, a] = el.dataset.saheeh.split(':'), [x, y] = String(a).split('-').map(Number);
    const v = await surah(+s);
    if (!v) { delete el.dataset.saheehDone; return; }
    const t = []; for (let k = x; k <= (y || x); k++) if (v[k - 1]) t.push(v[k - 1]);
    el.textContent = t.join(' ');
    el.title = 'Saheeh International, ' + s + ':' + a;
  }
  const scan = root => root.querySelectorAll && root.querySelectorAll('[data-saheeh]').forEach(fill);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.dataset && n.dataset.saheeh) fill(n); scan(n); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', () => scan(document));
  window.SAHEEH = { surah, fill: scan };
})();
