// بطاقات اصطناعية لاختبار الواجهة فقط (ليست محتوى). تُبنى فوق بطاقة الوثيقة.
const fs = require("fs");
const q = JSON.parse(fs.readFileSync(__dirname + "/../data/dev/quran-quranenc.json", "utf8")).surahs;
const base = JSON.parse(fs.readFileSync(__dirname + "/../data/fixture-cards.json", "utf8")).cards;
const strip = (s) => s.replace(/[ً-ٰٟۖ-ۭ]/g, "").replace(/ٱ/g, "ا");
// بطاقة الوثيقة بتشكيل Tanzil: نطابقها مع نص quranenc المستعمل في هذا الاختبار.
const align = (word, surah, ayah) => q[surah - 1].ayahs[ayah - 1].split(" ").find((tok) => strip(tok) === strip(word)) || word;
for (const c of base) { c.word = align(c.word, c.surah, c.ayah); if (c.review) c.review.word = align(c.review.word, c.review.surah, c.review.ayah); }
const mk = (surah, ayah, i, extra = {}) => {
  const word = q[surah - 1].ayahs[ayah - 1].split(" ")[0];
  return {
    id: `S${surah}-${String(i).padStart(2, "0")}`, surah, ayah, kind: "quiz", word, w: strip(word), neighbour: null,
    prompt: `وش معنى «${strip(word)}» هنا؟`,
    options: [{ id: "a", text: "خيار أول طويل نوعًا ما للتجربة" }, { id: "b", text: "خيار ثان" }, { id: "c", text: "خيار ثالث للتجربة" }],
    correct: "c", meaning: "معنى تجريبي", note: null,
    source: { scholar: "السعدي", book: "تيسير الكريم الرحمن" }, sabab: null, reflection: "سؤال تأمل تجريبي؟",
    review: { surah, ayah, word, prompt: `وش معنى «${strip(word)}» هنا؟`, options: ["معنى صحيح", "معنى خاطئ", "معنى آخر"], correct: "a", meaning: "معنى تجريبي" },
    editorial: { status: "synthetic_test" }, ...extra,
  };
};
const cards = [
  ...base,
  mk(107, 2, 2), mk(107, 3, 3, { review: undefined }),
  mk(108, 1, 1), mk(108, 2, 2), mk(108, 3, 3),
  mk(112, 1, 1, { kind: "explain", options: undefined, review: undefined, views: [{ who: "قول أول", text: "نص القول الأول" }, { who: "قول ثان", text: "نص القول الثاني" }], meaning: "المقصود في القولين قريب" }),
  mk(114, 1, 1),
];
fs.writeFileSync(process.argv[2], JSON.stringify({ cards }));
