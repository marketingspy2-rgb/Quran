// Turns a story markdown file into the data and HTML the app shows.
// The markdown is the small format used in content/stories:
//   > مسودة...            (draft line, dropped: the app shows its own)
//   # Title               (title)
//   first paragraph       (subtitle)
//   paragraphs            (**verse of this surah**, *verse quoted from elsewhere*)
//   <details> ... - source lines ... </details>

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = s => s.replace(/[&<>"]/g, c => ESC[c]);

// Letters only, no tashkeel or punctuation, so "«ودّعك»" and "ودعك" compare equal.
export const norm = s =>
  s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
   .replace(/[^\p{L}\p{N}]/gu, '');

const ORDINAL = { 'الأولى': 1, 'الثانية': 2, 'الثالثة': 3 };

export function parseStory(md, file) {
  const m = file.match(/^(\d{3})-([a-z-]+?)(?:-(\d))?\.md$/);
  if (!m) throw new Error(`${file}: name must look like 093-ad-duha.md or 078-an-naba-1.md`);
  const num = +m[1], ep = m[3] ? +m[3] : 0;
  const slug = file.replace(/\.md$/, '').replace(/^\d{3}-/, '');

  const det = md.indexOf('<details>');
  const body = det < 0 ? md : md.slice(0, det);
  const tail = det < 0 ? '' : md.slice(det);

  const blocks = body.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
    .filter(b => !b.startsWith('>'));
  const h = blocks.shift();
  if (!h || !h.startsWith('# ')) throw new Error(`${file}: missing "# title"`);
  const title = h.slice(2).trim();
  const name = title.split(':')[0].trim();
  const sub = (blocks.shift() || '').trim();
  if (!sub || /\*/.test(sub)) throw new Error(`${file}: second block should be the one-line subtitle`);
  if (ep) {
    const word = title.split('الحلقة')[1]?.trim();
    if (ORDINAL[word] !== ep) throw new Error(`${file}: title episode "${word}" does not match file number ${ep}`);
  }

  const paras = blocks.map((b, i) => {
    if (/^(#|-|\d+\.|<)/.test(b)) throw new Error(`${file}: unexpected block ${i}: ${b.slice(0, 40)}`);
    return inline(b.replace(/\s*\n\s*/g, ' '), file);
  });

  const sources = [...tail.matchAll(/^- (.+)$/gm)].map(x => x[1].trim());
  if (det >= 0 && !sources.length) throw new Error(`${file}: sources block is empty`);

  const words = paras.flat().filter(s => s.t === 'text').reduce((n, s) => n + s.s.split(/\s+/).filter(Boolean).length, 0)
    + paras.flat().filter(s => s.t !== 'text').reduce((n, s) => n + s.s.split(/\s+/).length, 0);

  return { file, slug, num, ep, title, name, sub, paras, sources, words };
}

// Split one paragraph into text / verse (**) / quote (*) segments.
function inline(p, file) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*/g;
  let last = 0, x;
  while ((x = re.exec(p))) {
    if (x.index > last) out.push({ t: 'text', s: p.slice(last, x.index) });
    // A lone " * " inside a verse run separates two verses; show it the way the other stories do.
    out.push(x[1] != null ? { t: 'verse', s: x[1].trim().replace(/\s+\*\s+/g, '، ') } : { t: 'quote', s: x[2].trim() });
    last = re.lastIndex;
  }
  if (last < p.length) out.push({ t: 'text', s: p.slice(last) });
  if (out.some(s => s.t === 'text' && s.s.includes('*'))) throw new Error(`${file}: unbalanced * in: ${p.slice(0, 60)}`);
  return out;
}

// Longest common subsequence over normalized words. Returns map storyWordIndex -> narrationWordIndex.
function align(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  const L = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i * w + j] = a[i] && a[i] === b[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  const map = new Map();
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] && a[i] === b[j]) { map.set(i, j); i++; j++; }
    else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) i++;
    else j++;
  }
  return map;
}

// Render the story body. With narration, every narrated word gets data-w (its index in
// the narration timing) and every recited verse gets data-v, so the player can light them.
export function renderStory(story, narration) {
  let wmap = null, vmap = null, wi = 0;
  const report = { words: 0, matched: 0, verses: 0, versesMatched: 0 };
  if (narration) {
    const storyWords = [];
    for (const p of story.paras) for (const s of p) if (s.t === 'text') for (const tok of s.s.split(/\s+/).filter(Boolean)) storyWords.push(norm(tok));
    wmap = align(storyWords, narration.words.map(w => norm(w[3])));
    report.words = narration.words.length; report.matched = wmap.size;
    const used = new Set();
    vmap = s => {
      const k = narration.verses.findIndex((v, i) => !used.has(i) && norm(v) === norm(s));
      if (k >= 0) used.add(k);
      return k;
    };
  }
  const html = story.paras.map(p => {
    const inner = p.map(s => {
      if (s.t !== 'text') {
        const cls = s.t === 'verse' ? 'v' : 'v q';
        const k = vmap ? vmap(s.s) : -1;
        if (vmap) { report.verses++; if (k >= 0) report.versesMatched++; }
        return `<span class="${cls}"${k >= 0 ? ` data-v="${k}"` : ''}>${esc(s.s)}</span>`;
      }
      if (!wmap) return esc(s.s);
      return s.s.split(/(\s+)/).map(tok => {
        if (!tok || /^\s+$/.test(tok)) return tok;
        const j = wmap.get(wi++);
        return j == null ? esc(tok) : `<span class="w" data-w="${j}">${esc(tok)}</span>`;
      }).join('');
    }).join('');
    return `<p>${inner}</p>`;
  });
  // The closing reflective question (last paragraph ending in "؟") reads as the story's last beat.
  for (let i = html.length - 1; i >= Math.max(0, html.length - 3); i--) {
    if (/؟\s*<\/p>$|؟<\/span><\/p>$/.test(html[i])) { html[i] = html[i].replace(/^<p>/, '<p class="end">'); break; }
  }
  return { html: html.join('\n'), report };
}

export function renderSources(story) {
  if (!story.sources.length) return '';
  return `<details class="sources"><summary>المصادر</summary><ul>${story.sources.map(s => `<li>${esc(s)}</li>`).join('')}</ul></details>`;
}
