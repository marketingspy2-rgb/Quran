// The few hundred bytes of the page that change with its address: the title and the link preview (what WhatsApp and
// the others show when the link is sent), the platform settings, and the story the page opens on. That story's cover,
// title and first lines sit in the page itself, so a new visitor reads them while the megabyte of script still loads.
// Used by the Worker for a story's own address (/s/<slug>) and a section's (/kids), and by the build for the app's
// address (the first story).
// No I/O here: plain text in, plain text out.

export const PAGE_OPEN = '<!--page-->', PAGE_CLOSE = '<!--/page-->';

const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const text = html => String(html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// JSON that is safe inside a <script>: no "<" (so nothing closes the script) and no raw line separators.
export const inScript = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16));

// The story's first plain paragraphs, enough to fill a phone screen under the cover. It stops at the first heading,
// picture, list or verse passage, and leaves out the paragraph written for readers coming from the story before
// (p.cond, see scripts/story.mjs). heads: how many headings the story has (three or more get a contents list).
export function openingOf(html, want = 480, max = 4) {
  const body = String(html || '').split('<details')[0];
  const out = [];
  let len = 0;
  for (const line of body.split('\n')) {
    const l = line.trim();
    if (!l || l.startsWith('<p class="cond"')) continue;
    if (!l.startsWith('<p>') || !l.endsWith('</p>')) break;
    out.push(l); len += text(l).length;
    if (out.length >= max || len >= want) break;
  }
  return { html: out.join('\n'), text: text(out.join(' ')), heads: (body.match(/<h[23][ >]/g) || []).length };
}

// One line for the link preview: the story's own tagline, then how it begins.
export function previewLine(sub, opening, max = 150) {
  let s = String(sub || '').trim();
  if (s && !/[.!؟?…:]$/.test(s)) s += '.';
  let t = String(opening || '').trim();
  const room = max - s.length - 1;
  if (room < 40 || !t) return s || t.slice(0, max);
  if (t.length > room) {
    const cut = t.slice(0, room), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('؟ '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
    t = end > room * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s\S*$/, '') + '…';
  }
  return (s ? s + ' ' : '') + t;
}

// What the page needs to show a story before the script arrives. info: the edition's og.json (see scripts/build.mjs);
// e: that story's entry in it; storyHtml: the story's own file.
export function bootOf(info, slug, storyHtml) {
  const e = info && info.stories && info.stories[slug];
  if (!e) return null;
  const o = openingOf(storyHtml);
  return { slug, first: info.first, num: e.n, h: e.h, s: e.s, ...(e.pg ? { pg: 1 } : {}), img: info.covers && info.covers.includes(e.n) ? info.art + e.n + '.webp' : '', html: o.html, ...(o.heads >= 3 ? { toc: o.heads } : {}) };
}

// The whole block. p: { base, title, desc, site, ogTitle, image, url, type, cfg, boot }.
// cfg is the settings script text exactly as the Worker swaps it in ("null" from the build).
export function pageBlock(p) {
  const m = (k, v, a = 'property') => v ? `<meta ${a}="${k}" content="${esc(v)}">\n` : '';
  return PAGE_OPEN + '\n'
    + (p.base ? `<base href="${esc(p.base)}">\n` : '')
    + `<title>${esc(p.title)}</title>\n`
    + m('description', p.desc, 'name')
    + m('og:type', p.type || 'website') + m('og:site_name', p.site) + m('og:title', p.ogTitle || p.title) + m('og:description', p.desc)
    + m('og:image', p.image) + (p.image ? m('og:image:width', '1200') + m('og:image:height', '630') : '') + m('og:url', p.url)
    + m('twitter:card', p.image ? 'summary_large_image' : 'summary', 'name')
    + (p.boot && p.boot.img ? `<link rel="preload" as="image" href="${esc(p.boot.img)}" fetchpriority="high">\n` : '')
    + `<script>/* platform settings from the control panel, put here by the Worker as the page is served; BOOT: the story this page opens on */var SITE_CFG=${p.cfg || 'null'};var BOOT=${p.boot ? inScript(p.boot) : 'null'};</script>\n`
    + PAGE_CLOSE;
}

// The block for one story's own address.
export function storyBlock(info, slug, storyHtml, { origin = '', lang = '', cfg = 'null' } = {}) {
  const e = info.stories[slug], boot = bootOf(info, slug, storyHtml);
  const root = '/' + (lang ? lang + '/' : '');
  return pageBlock({
    base: root, title: e.t + ' · ' + info.site, ogTitle: info.storyOf.replace('%s', e.t), desc: previewLine(e.s, openingOf(storyHtml, 200, 2).text),
    site: info.site, type: 'article', image: origin + '/og/' + e.n + '.jpg', url: origin + root + 's/' + slug, cfg, boot,
  });
}

// The block for a section's own address (/kids): info.pages[id] is { t: title, d: line, img: picture name in /og/ }.
export function sectionBlock(info, id, { origin = '', lang = '', cfg = 'null' } = {}) {
  const pg = info.pages[id], root = '/' + (lang ? lang + '/' : '');
  return pageBlock({ base: root, title: pg.t + ' · ' + info.site, ogTitle: pg.t, desc: pg.d, site: info.site, image: origin + '/og/' + pg.img + '.jpg', url: origin + root + id, cfg });
}

// Bytes: where the block sits in the shell (it is near the top, so only the first part is searched).
export function findBlock(u8, limit = 65536) {
  const find = (pat, from) => {
    const n = Math.min(u8.length, limit) - pat.length;
    for (let i = u8.indexOf(pat.charCodeAt(0), from); i >= 0 && i <= n; i = u8.indexOf(pat.charCodeAt(0), i + 1)) {
      let k = 1; while (k < pat.length && u8[i + k] === pat.charCodeAt(k)) k++;
      if (k === pat.length) return i;
    }
    return -1;
  };
  const a = find(PAGE_OPEN, 0), b = a < 0 ? -1 : find(PAGE_CLOSE, a);
  return a < 0 || b < 0 ? null : { a, b: b + PAGE_CLOSE.length };
}
