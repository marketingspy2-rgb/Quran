// The second wave of sections (بين الجنة والنار، دعوات القرآن، ...): one content file each in content/extra/<id>.json,
// made and checked by the writing tools in the project files (sections2/). This script checks what the app needs
// (every verse quote is exact mushaf text, every entry has a source) and writes one data file per section.
// Reviewer flags stay in the content files and are never shipped.
import fs from 'node:fs';
import path from 'node:path';
import { NAMES } from './lataif.mjs';

// What the hub and each section's home show. groups: [key, title, hue, line].
export const EXTRA = [
  { id: 'akhira', t: 'بين الجنة والنار', s: 'كل ما وصف القرآن من الجنة والنار', art: 56, hue: 160,
    groups: [['bayn', 'بين الرجاء والخوف', 38, 'ابدأ من هنا'], ['jannah', 'الجنة', 158, 'دار الرجاء'], ['nar', 'النار', 12, 'دار الخوف']] },
];
const BOOK = {
  tanwir: 'ابن عاشور، التحرير والتنوير', kashshaf: 'الزمخشري، الكشاف', razi: 'الرازي، مفاتيح الغيب', abusuud: 'أبو السعود، إرشاد العقل السليم',
  biqai: 'البقاعي، نظم الدرر', alusi: 'الآلوسي، روح المعاني', bahr: 'أبو حيان، البحر المحيط', saadi: 'السعدي، تيسير الكريم الرحمن',
  ibnkathir: 'ابن كثير، تفسير القرآن العظيم', baghawi: 'البغوي، معالم التنزيل', qurtubi: 'القرطبي، الجامع لأحكام القرآن', muyassar: 'التفسير الميسر',
};
// Fields each section may ship besides the common ones.
const KEEP = { akhira: ['side', 'topic'], duas: ['who', 'when'], names: ['s', 'names'], people: ['known'], animals: ['animal'], places: ['lat', 'lon', 'cert', 'where'] };

// Mushaf text as the writing tools see it (Tanzil simple, waqf marks dropped, NFC).
let Q;
function quran(root) {
  if (Q) return Q;
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  Q = {};
  for (const s in raw) Q[s] = raw[s].map((t, i) => {
    if (i === 0 && s !== '1' && t.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ')) t = t.split(' ').slice(4).join(' ');
    return t.replace(/[ۖ-ۜ۞۩۝]/g, '').replace(/\s+/g, ' ').trim().normalize('NFC');
  });
  return Q;
}
export function parseRef(r) {
  const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(String(r || ''));
  return m ? { s: +m[1], a: +m[2], b: m[3] ? +m[3] : +m[2] } : null;
}
const TASH = /[ً-ْٰ]/;

// Returns { hub: [...], files: { id: data } } and throws on anything malformed.
export function loadExtra(root) {
  const q = quran(root);
  const all = Object.values(q).flat().join(' \n ');
  const hub = [], files = {};
  for (const sec of EXTRA) {
    const file = path.join(root, 'content/extra', sec.id + '.json');
    if (!fs.existsSync(file)) continue;
    const err = m => { throw new Error(`content/extra/${sec.id}.json: ${m}`); };
    const items = JSON.parse(fs.readFileSync(file, 'utf8'));
    const ids = new Set(), groups = new Set(sec.groups.map(g => g[0]));
    const out = items.map(e => {
      if (!/^[a-z0-9-]+$/.test(e.id || '') || ids.has(e.id)) err(`bad or duplicate id ${e.id}`); ids.add(e.id);
      if (!groups.has(e.group)) err(`${e.id}: unknown group ${e.group}`);
      for (const k of ['title', 'body']) if (typeof e[k] !== 'string' || !e[k].trim()) err(`${e.id}: missing ${k}`);
      const verses = (e.verses || []).map(v => {
        const r = parseRef(v.ref); if (!r || !q[r.s] || r.b > q[r.s].length) err(`${e.id}: bad ref ${v.ref}`);
        const text = q[r.s].slice(r.a - 1, r.b).join(' ');
        if (!text.includes(String(v.quote).normalize('NFC'))) err(`${e.id}: quote is not exact text of ${v.ref}: ${v.quote}`);
        return { s: r.s, a: r.a === r.b ? String(r.a) : `${r.a}-${r.b}`, q: v.quote };
      });
      for (const m of (e.body + ' ' + e.title).matchAll(/«([^»]*)»/g)) if (TASH.test(m[1]) && !all.includes(m[1].trim().normalize('NFC'))) err(`${e.id}: «${m[1].slice(0, 30)}» has tashkeel but is not mushaf text`);
      if (!Array.isArray(e.src) || !e.src.length || e.src.some(s => !BOOK[s.b] || !s.q)) err(`${e.id}: every entry needs a source with a quote`);
      const x = { id: e.id, g: e.group, t: e.title, h: e.hook || '', v: verses, b: e.body, src: e.src.map(s => ({ n: BOOK[s.b], q: s.q })) };
      for (const k of KEEP[sec.id] || []) if (e[k] !== undefined) x[k] = e[k];
      return x; // e.flag (for the reviewer) is left out on purpose
    });
    files[sec.id] = { names: NAMES, groups: sec.groups, items: out };
    hub.push({ id: sec.id, t: sec.t, s: sec.s, art: sec.art, hue: sec.hue, n: out.length });
  }
  return { hub, files };
}
