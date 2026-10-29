// يبني kalima_app.html: بطاقات + نص القرآن + المحرك في ملف واحد (القسم ١٦).
// الاستخدام: node scripts/build.js [--cards ملف.json] [--text quran_uthmani.json] [--out dist/kalima_app.html]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? resolve(process.argv[i + 1]) : fallback;
};
const has = (rel) => (existsSync(resolve(root, rel)) ? resolve(root, rel) : null);
const cardsPath = arg("cards", has("data/juz_amma_cards_v0.3.json") ?? resolve(root, "data/fixture-cards.json"));
const textPath = arg("text", has("data/quran_uthmani.json"));
const outPath = arg("out", resolve(root, "dist/index.html"));

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const raw = read(cardsPath);
const cards = Array.isArray(raw) ? raw : raw.cards;

// ---------- نص القرآن ----------
// المقبول: { "107": ["آية", ...] } أو { "107": { "1": "آية" } } أو [[آيات السورة]...] أو شكل quran-json القديم { surahs: [{ n, name, ayahs }] }
function normalizeText(data) {
  const out = {}; // out[surah][ayah] = text
  const put = (s, a, t) => ((out[s] ??= {})[a] = t);
  if (data.surahs) data.surahs.forEach((s) => s.ayahs.forEach((t, i) => put(s.n, i + 1, t)));
  else if (Array.isArray(data)) data.forEach((ayahs, si) => ayahs.forEach((t, i) => put(si + 1, i + 1, t)));
  else for (const [s, v] of Object.entries(data)) (Array.isArray(v) ? v.map((t, i) => [i + 1, t]) : Object.entries(v)).forEach(([a, t]) => put(Number(s), Number(a), t));
  return out;
}
const devText = !textPath;
const text = normalizeText(read(textPath ?? resolve(root, "data/dev/quran-quranenc.json")));
const surahNames = {};
for (const s of read(resolve(root, "data/dev/quran-quranenc.json")).surahs) surahNames[s.n] = s.name; // أسماء السور فقط

// ---------- الفحص الآلي (القسم ٨ و١٠) ----------
const errors = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const ayahOf = (s, a) => text[s]?.[a];
const BANNED = /(فقط|وحده|مطلقا|مطلقًا|حتما|حتمًا|أبدا|أبدًا|أصلا|أصلًا|دائما|دائمًا)/;
// في الوضع التجريبي (نص غير Tanzil) تختلف علامات التشكيل، فنطابق بلا تشكيل ونستبدل الكلمة بما في النص.
const strip = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g, "").replace(/ٱ/g, "ا");
function devAlign(word, ayah) {
  const target = strip(word).split(" ");
  const toks = ayah.split(" ");
  for (let i = 0; i + target.length <= toks.length; i++) {
    if (target.every((t, k) => strip(toks[i + k]) === t)) return toks.slice(i, i + target.length).join(" ");
  }
  return null;
}
if (devText) {
  for (const c of cards) {
    const a = ayahOf(c.surah, c.ayah);
    if (a && !a.includes(c.word)) c.word = devAlign(c.word, a) ?? c.word;
    if (c.review) {
      const r = ayahOf(c.review.surah, c.review.ayah);
      if (r && !r.includes(c.review.word)) c.review.word = devAlign(c.review.word, r) ?? c.review.word;
    }
  }
}
const seen = new Set();
const verses = {};
const need = (s, a) => (verses[`${s}:${a}`] = ayahOf(s, a));

for (const c of cards) {
  if (seen.has(c.id)) err(c.id, "معرّف مكرر");
  seen.add(c.id);
  if (c.id !== `S${c.surah}-${String(cards.filter((x) => x.surah === c.surah).indexOf(c) + 1).padStart(2, "0")}`) {
    // الترتيب في المعرّف لا يلزم أن يطابق ترتيب الملف؛ نكتفي بالصيغة.
    if (!/^S\d+-\d+$/.test(c.id)) err(c.id, "صيغة المعرّف");
  }
  if (!need(c.surah, c.ayah)) err(c.id, `الآية ${c.surah}:${c.ayah} غير موجودة في ملف النص`);
  else if (!ayahOf(c.surah, c.ayah).includes(c.word)) err(c.id, `الكلمة «${c.word}» ليست مقتطعة حرفيًا من نص الآية`);
  if (c.neighbour && !need(c.surah, c.neighbour)) err(c.id, "الآية المجاورة غير موجودة");
  if (c.kind === "quiz") {
    const ids = c.options.map((o) => o.id);
    if (ids.join() !== "a,b,c") err(c.id, "الخيارات يجب أن تكون أ/ب/ج");
    if (!ids.includes(c.correct)) err(c.id, "الإجابة الصحيحة ليست بين الخيارات");
    c.options.forEach((o) => BANNED.test(o.text) && err(c.id, `كلمة حصر في الخيار «${o.text}»`));
  } else if (c.kind !== "explain") err(c.id, `نوع غير معروف ${c.kind}`);
  if (c.review) {
    const r = c.review;
    if (!need(r.surah, r.ayah)) err(c.id, "آية المراجعة غير موجودة");
    else if (!ayahOf(r.surah, r.ayah).includes(r.word)) err(c.id, `كلمة المراجعة «${r.word}» ليست في نص الآية`);
    if (r.options.length !== 3) err(c.id, "خيارات المراجعة يجب أن تكون ثلاثة");
  }
}
if (errors.length) {
  console.error(`فشل الفحص (${errors.length}):\n` + errors.map((e) => " - " + e).join("\n"));
  process.exit(1);
}

// ---------- التجميع ----------
const engine = readFileSync(resolve(root, "src/engine.js"), "utf8").replace(/^export /gm, "");
const names = [...readFileSync(resolve(root, "src/engine.js"), "utf8").matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
const engineInline = `${engine}\nconst KalimaEngine = { ${names.join(", ")} };`;

const TANZIL = "Tanzil Quran Text © 2007–2021 Tanzil Project، بترخيص CC BY 3.0، النسخ الحرفي فقط (tanzil.net).";
const DEV = "نص تجريبي من موسوعة القرآن الكريم (quranenc.com) عبر حزمة quran-json، وليس نص Tanzil المعتمد. لا يُنشر.";
const statusSet = [...new Set(cards.map((c) => c.editorial?.status))].join("، ");
// اللطائف (اختيارية): مقاطع جزء عمّ، كل مقطع بنطاق آياته وأسئلته.
const lataifPath = arg("lataif", has("data/juz_amma_lataif.json"));
const lataifFile = lataifPath ? read(lataifPath) : null;
const lataif = lataifFile ? lataifFile.passages : [];
for (const p of lataif) {
  const n = Object.keys(text[p.surah] ?? {}).length;
  if (!n || p.from < 1 || p.to > n || p.from > p.to) err(`لطائف ${p.surah}:${p.from}-${p.to}`, "نطاق آيات غير صحيح");
  if (!p.items?.length) err(`لطائف ${p.surah}:${p.from}-${p.to}`, "مقطع بلا لطائف");
}
if (errors.length) {
  console.error(`فشل فحص اللطائف:\n` + errors.map((e) => " - " + e).join("\n"));
  process.exit(1);
}
const data = {
  cards,
  lataif,
  lataifStatus: lataifFile?.status ?? "",
  verses,
  surahNames,
  textNotice: devText ? DEV : TANZIL,
  contentStatus: `الحالة: ${statusSet}. المحتوى مسودة قيد المراجعة الشرعية.`,
};
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const html = readFileSync(resolve(root, "src/app.template.html"), "utf8")
  .replace("/*__ENGINE__*/", () => engineInline)
  .replace("/*__DATA__*/", () => json);

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html);
// لا فهرسة في محركات البحث ما دام المحتوى قيد المراجعة الشرعية.
writeFileSync(resolve(dirname(outPath), "_headers"), "/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n");
console.log(`${outPath}\n  بطاقات: ${cards.length}، مقاطع اللطائف: ${lataif.length}، آيات مضمّنة: ${Object.keys(verses).length}، الحجم: ${(html.length / 1024).toFixed(0)} ك.ب`);
if (devText) console.warn("تنبيه: بُني بنص تجريبي. مرّر --text quran_uthmani.json (Tanzil) للنسخة الحقيقية.");
