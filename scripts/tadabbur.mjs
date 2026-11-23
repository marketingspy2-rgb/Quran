// Daily tadabbur (تدبّر اليوم): 365 days in themed journeys.
// content/tadabbur/plan.json lists the journeys in year order; content/tadabbur/<id>.json holds that journey's days.
// Each day: ref ("13:28" or "94:5-6"), surah, verses (full text with tashkeel), optional quote (the part the day focuses on),
// title, tadabbur (paragraphs split by a blank line), optional word {w, m}, amal, sual, src, optional flag (reviewer note, never shipped).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const TASHKEEL = /[ً-ْٰ]/;
const SRC = { 'الميسر': 'التفسير الميسر', 'السعدي': 'تفسير السعدي', 'الميسر والسعدي': 'التفسير الميسر وتفسير السعدي' };

export function loadTadabbur(root) {
  const dir = path.join(root, 'content/tadabbur');
  const plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf8'));
  const seenRef = new Set();
  const journeys = [], files = {}, flags = [];
  const hash = crypto.createHash('sha256');
  for (const j of plan.journeys) {
    const days = JSON.parse(fs.readFileSync(path.join(dir, j.id + '.json'), 'utf8'));
    const fail = (i, m) => { throw new Error(`content/tadabbur/${j.id}.json day ${i + 1}: ${m}`); };
    if (days.length !== j.days) throw new Error(`content/tadabbur/${j.id}.json: expected ${j.days} days, found ${days.length}`);
    const titles = new Set();
    const index = [], full = [];
    days.forEach((d, i) => {
      const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(d.ref || '');
      if (!m) fail(i, `bad ref "${d.ref}"`);
      const sn = +m[1], from = +m[2], to = +(m[3] || m[2]);
      if (sn < 1 || sn > 114 || to < from) fail(i, `bad ref "${d.ref}"`);
      for (let a = from; a <= to; a++) { const k = sn + ':' + a; if (seenRef.has(k)) fail(i, `verse ${k} is used twice in the year`); seenRef.add(k); }
      if (!Array.isArray(d.verses) || d.verses.length !== to - from + 1) fail(i, 'verses must hold one text per verse of the ref');
      for (const v of d.verses) if (typeof v !== 'string' || !TASHKEEL.test(v)) fail(i, 'every verse needs its text with tashkeel');
      for (const k of ['surah', 'title', 'tadabbur', 'amal', 'sual', 'src']) if (typeof d[k] !== 'string' || !d[k].trim()) fail(i, `missing "${k}"`);
      if (!SRC[d.src]) fail(i, `unknown src "${d.src}"`);
      if (titles.has(d.title)) fail(i, `title "${d.title}" is repeated in this journey`);
      titles.add(d.title);
      const joined = d.verses.join(' ');
      if (d.quote !== undefined && !d.verses.some(v => v.includes(d.quote)) && !joined.includes(d.quote)) fail(i, 'quote is not an exact piece of the verse');
      if (d.word && !joined.includes(d.word.w)) fail(i, `word "${d.word.w}" is not in the verse`);
      // «…» with tashkeel is reserved for the words of the verse itself (or another verse listed in "also").
      const text = [d.title, d.tadabbur, d.amal, d.sual].join('\n');
      for (const q of text.matchAll(/«([^»]*)»/g)) {
        const t = q[1].trim();
        if (TASHKEEL.test(t) && !joined.includes(t) && !(d.also || []).some(x => x.includes(t))) fail(i, `«${t}» is written like a verse but is not a piece of this day's verse`);
      }
      hash.update(d.ref + '|' + d.verses.join('|') + '\n');
      if (d.flag) flags.push({ journey: j.name, day: i + 1, ref: d.ref, flag: d.flag });
      index.push({ t: d.title, s: d.surah, u: sn, a: from === to ? String(from) : from + '-' + to });
      const e = { v: d.verses, td: d.tadabbur.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean), am: d.amal.trim(), su: d.sual.trim(), src: SRC[d.src] };
      if (d.quote && d.quote !== joined) e.q = d.quote;
      if (d.word) e.w = [d.word.w, d.word.m];
      full.push(e);
    });
    journeys.push({ id: j.id, name: j.name, tag: j.tag, about: j.about, hue: j.hue, art: j.art, days: index });
    files[j.id] = full;
  }
  const total = journeys.reduce((n, j) => n + j.days.length, 0);
  if (total !== plan.total) throw new Error(`content/tadabbur: expected ${plan.total} days in the year, found ${total}`);
  // The verse texts were checked against the mushaf text (Tanzil, simple spelling) when the content was made.
  // This hash stops a later edit from changing a verse by accident; re-check against the mushaf before updating it.
  const versesHash = hash.digest('hex').slice(0, 16);
  if (plan.versesHash && plan.versesHash !== versesHash)
    throw new Error(`content/tadabbur: a verse text or ref changed (hash ${versesHash}, expected ${plan.versesHash}). Check it against the mushaf, then update versesHash in plan.json.`);
  return { index: { journeys, moods: plan.moods }, files, flags, total, versesHash };
}
