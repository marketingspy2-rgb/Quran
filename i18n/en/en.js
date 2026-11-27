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
    const t = []; for (let k = x; k <= (y || x); k++) if (v[k - 1]) t.push((y && y > x ? '(' + k + ') ' : '') + v[k - 1]);
    el.textContent = t.join(' ');
    el.title = 'Saheeh International, ' + s + ':' + a;
  }
  // Fallback: a verse token {{S:A|Saheeh words}} left as plain text (a title or label the module escapes) is shown as a quoted verse.
  const TOK = /\{\{([0-9:,\-]+)\|([^{}]+)\}\}/g;
  function tokens(root) {
    if (root.nodeType === 3) { if (root.nodeValue.includes('{{') && root.parentNode) swap(root); return; }
    if (root.nodeType !== 1 || !root.textContent.includes('{{')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hits = [];
    for (let n; (n = w.nextNode());) if (n.nodeValue.includes('{{')) hits.push(n);
    hits.forEach(swap);
  }
  function swap(n) {
    const t = n.nodeValue; if (!TOK.test(t)) return; TOK.lastIndex = 0;
    const f = document.createDocumentFragment(); let i = 0;
    for (const m of t.matchAll(TOK)) {
      f.append(t.slice(i, m.index));
      const sp = document.createElement('span'); sp.className = 'v'; sp.dataset.r = m[1]; sp.textContent = '\u201C' + m[2] + '\u201D';
      f.append(sp); i = m.index + m[0].length;
    }
    f.append(t.slice(i)); n.parentNode.replaceChild(f, n);
  }
  const scan = root => { tokens(root); root.querySelectorAll && root.querySelectorAll('[data-saheeh]').forEach(fill); };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 3) tokens(n); else if (n.nodeType === 1) { if (n.dataset && n.dataset.saheeh) fill(n); scan(n); } } })
    .observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', () => scan(document.body));
  window.SAHEEH = { surah, fill: scan };
})();
