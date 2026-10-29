import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays, applyEvent, completedSurahs, createInitialState, describe, dueReview, levelFor,
  messages, summary, weekStart, wordCount,
} from "../src/engine.js";

// فهرس صغير: ثلاث سور (الماعون ٢ بطاقتان، الكوثر ١، الإخلاص ٢).
const catalog = {
  surahNames: { 107: "الماعون", 108: "الكوثر", 112: "الإخلاص" },
  cards: [
    { id: "S107-01", surah: 107, w: "الدين", hasReview: true },
    { id: "S107-02", surah: 107, w: "يدعّ", hasReview: false },
    { id: "S108-01", surah: 108, w: "الكوثر", hasReview: true },
    { id: "S112-01", surah: 112, w: "الصمد", hasReview: false },
    { id: "S112-02", surah: 112, w: "كفوا", hasReview: true },
  ],
};
const cfg = { weekStartsOn: 6, reviewAfterDays: 3, reviewRetryDays: 3, reviewsPerDay: 1, levelSurahCounts: [2], eventIdMemory: 300 };

let n = 0;
const ev = (type, date, extra) => ({ id: `e${++n}`, type, date, ...extra });
const apply = (s, e) => applyEvent(s, e, catalog, cfg);
const seen = (s, date, cardId, result = "correct") => apply(s, ev("card_seen", date, { cardId, result })).state;

test("التواريخ: بداية الأسبوع السبت", () => {
  assert.equal(weekStart("2026-10-28", 6), "2026-10-24"); // الأربعاء
  assert.equal(weekStart("2026-10-24", 6), "2026-10-24"); // السبت نفسه
  assert.equal(weekStart("2026-10-30", 6), "2026-10-24"); // الجمعة
  assert.equal(addDays("2026-10-30", 3), "2026-11-02");
});

test("أول مرور يسجل الكلمة ويحدد موعد المراجعة بعد ٣ أيام", () => {
  const r = apply(createInitialState(), ev("card_seen", "2026-10-28", { cardId: "S107-01", result: "wrong" }));
  assert.equal(r.applied, true);
  assert.equal(r.state.words["S107-01"].reviewDue, "2026-10-31");
  assert.equal(r.state.words["S107-01"].result, "wrong");
});

test("البطاقة بلا سؤال مراجعة لا موعد لها، وبطاقة الشرح بلا نتيجة تُقبل", () => {
  const r = apply(createInitialState(), ev("card_seen", "2026-10-28", { cardId: "S107-02" }));
  assert.equal(r.state.words["S107-02"].reviewDue, null);
  assert.equal(r.state.words["S107-02"].result, null);
});

test("الحدث المكرر بالمعرّف نفسه لا يُحتسب مرتين", () => {
  const e = ev("card_seen", "2026-10-28", { cardId: "S107-01", result: "correct" });
  const first = apply(createInitialState(), e);
  const again = apply(first.state, e);
  assert.equal(again.applied, false);
  assert.equal(again.reason, "duplicate");
});

test("إعادة فتح بطاقة مرّت لا تغيّر أول نتيجة ولا موعد المراجعة", () => {
  let s = seen(createInitialState(), "2026-10-28", "S107-01", "wrong");
  const r = apply(s, ev("card_seen", "2026-10-30", { cardId: "S107-01", result: "correct" }));
  assert.equal(r.applied, false);
  assert.equal(r.reason, "already_seen");
  assert.equal(s.words["S107-01"].result, "wrong");
});

test("بطاقة غير موجودة في الفهرس تُرفض", () => {
  const r = apply(createInitialState(), ev("card_seen", "2026-10-28", { cardId: "S1-01" }));
  assert.equal(r.reason, "unknown_card");
});

test("الإتقان لا يأتي إلا بنجاح المراجعة بعد موعدها", () => {
  let s = seen(createInitialState(), "2026-10-28", "S107-01");
  assert.equal(summary(s, catalog, "2026-10-28", cfg).mastered, 0);

  const early = apply(s, ev("review_answered", "2026-10-29", { cardId: "S107-01", result: "correct" }));
  assert.equal(early.reason, "not_due");

  const ok = apply(s, ev("review_answered", "2026-10-31", { cardId: "S107-01", result: "correct" }));
  assert.equal(ok.applied, true);
  assert.equal(summary(ok.state, catalog, "2026-10-31", cfg).mastered, 1);
  assert.equal(ok.outcomes[0].kind, "word_mastered");
  assert.equal(ok.outcomes[0].message, "ثبتت كلمة «الدين».");
});

test("فشل المراجعة لا يعاقب: تُعاد بعد ٣ أيام ولا رسالة", () => {
  let s = seen(createInitialState(), "2026-10-28", "S107-01");
  const r = apply(s, ev("review_answered", "2026-10-31", { cardId: "S107-01", result: "wrong" }));
  assert.equal(r.applied, true);
  assert.deepEqual(r.outcomes, []);
  assert.equal(r.state.words["S107-01"].reviewDue, "2026-11-03");
  assert.equal(r.state.words["S107-01"].masteredDate, null);
  assert.equal(r.state.words["S107-01"].attempts, 1);
});

test("«ما أدري» في المراجعة لا تُتقَن بها الكلمة", () => {
  let s = seen(createInitialState(), "2026-10-28", "S107-01");
  const r = apply(s, ev("review_answered", "2026-10-31", { cardId: "S107-01", result: "unknown" }));
  assert.equal(r.state.words["S107-01"].masteredDate, null);
});

test("مراجعة واحدة يوميًا، والأقدم استحقاقًا أولًا", () => {
  let s = createInitialState();
  s = seen(s, "2026-10-27", "S108-01");
  s = seen(s, "2026-10-28", "S107-01");
  assert.equal(dueReview(s, catalog, "2026-10-30", cfg), "S108-01");
  assert.equal(dueReview(s, catalog, "2026-10-29", cfg), null); // لم يحن موعد أي منهما
  s = apply(s, ev("review_answered", "2026-10-31", { cardId: "S108-01", result: "wrong" })).state;
  assert.equal(dueReview(s, catalog, "2026-10-31", cfg), null); // استُهلكت مراجعة اليوم
  const second = apply(s, ev("review_answered", "2026-10-31", { cardId: "S107-01", result: "correct" }));
  assert.equal(second.reason, "daily_limit");
  assert.equal(dueReview(s, catalog, "2026-11-01", cfg), "S107-01");
});

test("ختم السورة: يعلَن مرة واحدة مع إمكان المشاركة", () => {
  let s = seen(createInitialState(), "2026-10-28", "S107-01");
  let r = apply(s, ev("card_seen", "2026-10-28", { cardId: "S107-02" }));
  const surah = r.outcomes.find((o) => o.kind === "surah_completed");
  assert.equal(surah.surah, 107);
  assert.equal(surah.shareable, true);
  assert.equal(surah.message, "اكتملت كلمات سورة الماعون.");
  assert.deepEqual(completedSurahs(r.state, catalog), [107]);

  // لا يعاد الإعلان عند أي حدث لاحق.
  r = apply(r.state, ev("card_seen", "2026-10-29", { cardId: "S108-01" }));
  assert.equal(r.outcomes.filter((o) => o.kind === "surah_completed" && o.surah === 107).length, 0);
});

test("المستويات بعدد السور المكتملة، والأخير هو الجزء كاملًا", () => {
  assert.equal(levelFor(0, catalog, cfg), 0);
  assert.equal(levelFor(2, catalog, cfg), 1);
  assert.equal(levelFor(3, catalog, cfg), 2);

  let s = createInitialState();
  let all = [];
  for (const c of catalog.cards) {
    const r = apply(s, ev("card_seen", "2026-10-28", { cardId: c.id, result: "correct" }));
    s = r.state;
    all = all.concat(r.outcomes);
  }
  const kinds = all.map((o) => o.kind);
  assert.equal(kinds.filter((k) => k === "level_reached").length, 1);
  assert.equal(kinds.filter((k) => k === "part_completed").length, 1);
  assert.equal(all.find((o) => o.kind === "level_reached").message, "اكتملت كلمات ٢ سورة.");
  assert.equal(all.find((o) => o.kind === "part_completed").message, "اكتملت كلمات جزء عمّ.");
});

test("إضافة بطاقات لسورة مكتملة لا تحذف شيئًا ولا تعيد الإعلان", () => {
  let s = createInitialState();
  for (const id of ["S107-01", "S107-02"]) s = seen(s, "2026-10-28", id);
  const bigger = { ...catalog, cards: [...catalog.cards, { id: "S107-03", surah: 107, w: "x", hasReview: false }] };
  assert.deepEqual(completedSurahs(s, bigger), []);
  const r = applyEvent(s, ev("card_seen", "2026-10-29", { cardId: "S107-03" }), bigger, cfg);
  assert.equal(r.outcomes.filter((o) => o.kind === "surah_completed").length, 0);
});

test("العد الأسبوعي: يحسب هذا الأسبوع فقط ولا يصفَّر شيء بالغياب", () => {
  let s = createInitialState();
  s = seen(s, "2026-10-24", "S107-01"); // السبت
  s = seen(s, "2026-10-26", "S108-01");
  s = seen(s, "2026-10-17", "S112-01"); // الأسبوع السابق
  assert.equal(summary(s, catalog, "2026-10-28", cfg).thisWeek, 2);
  // أسبوع جديد بلا أي كلمة: المجموع محفوظ، والعدّ الأسبوعي صفر ولا يظهر في الأسطر.
  const later = summary(s, catalog, "2026-11-10", cfg);
  assert.equal(later.thisWeek, 0);
  assert.equal(later.known, 3);
  assert.deepEqual(describe(s, catalog, "2026-11-10", cfg).lines, ["عرفت ٣ كلمات من ٥"]);
});

test("أسطر العرض بالصياغة المعتمدة", () => {
  let s = seen(createInitialState(), "2026-10-28", "S107-01");
  const d = describe(s, catalog, "2026-10-28", cfg);
  assert.deepEqual(d.lines, ["عرفت كلمة واحدة من ٥", "عرفت كلمة واحدة هذا الأسبوع"]);
  assert.equal(d.surahLines[107], "١ من ٢");
  assert.equal(wordCount(1), "كلمة واحدة");
  assert.equal(wordCount(2), "كلمتان");
  assert.equal(wordCount(5), "٥ كلمات");
  assert.equal(wordCount(12), "١٢ كلمة");
});

test("إيقاف التحفيز يخفي كل شيء ويبقي المراجعة تعمل", () => {
  let s = createInitialState({ gamificationEnabled: false });
  s = seen(s, "2026-10-28", "S107-01");
  const r = apply(s, ev("card_seen", "2026-10-28", { cardId: "S107-02" }));
  assert.deepEqual(r.outcomes, []);
  assert.deepEqual(describe(r.state, catalog, "2026-10-28", cfg), { lines: [], surahLines: {} });
  assert.equal(dueReview(r.state, catalog, "2026-10-31", cfg), "S107-01");
});

test("إخفاء الأرقام يبقي علامة السور فقط", () => {
  let s = seen(createInitialState({ showNumbers: false }), "2026-10-28", "S107-01");
  assert.deepEqual(describe(s, catalog, "2026-10-28", cfg).lines, []);
});

test("لا تغيير في الحالة الأصلية (نقاء الدالة) والحالة قابلة للتسلسل", () => {
  const s = createInitialState();
  const frozen = JSON.stringify(s);
  apply(s, ev("card_seen", "2026-10-28", { cardId: "S107-01", result: "correct" }));
  assert.equal(JSON.stringify(s), frozen);
  const after = seen(s, "2026-10-28", "S107-01");
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after);
});

test("سياسة الصياغة: لا علامات تعجب ولا رموز تعبيرية ولا تشجيع", () => {
  const sample = [
    messages.wordMastered(catalog.cards[0]),
    messages.surahCompleted(107, catalog),
    messages.levelReached(10),
    messages.levelReached(20),
    messages.partCompleted,
  ];
  for (const m of sample) {
    assert.doesNotMatch(m, /[!！]/);
    assert.doesNotMatch(m, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(m, /(ممتاز|رائع|أحسنت|بارك|ما شاء|استمر|واصل)/);
  }
  assert.equal(messages.levelReached(10), "اكتملت كلمات ١٠ سور.");
});
