import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  applyEvent,
  createInitialState,
  getStreak,
  getWeekStatus,
  goalSuggestion,
  messageFor,
  planReminder,
  SURAH_AYAH_COUNTS,
  TOTAL_AYAHS,
  weeklySummary,
  type EngineEvent,
  type EngineState,
  type Outcome,
} from "../src/engine/index.ts";

// 2026-10-24 يوم سبت، وهو بداية الأسبوع افتراضيًا.
const SAT = "2026-10-24";
let seq = 0;
const id = () => `e${++seq}`;

function run(state: EngineState, ...events: EngineEvent[]) {
  let outcomes: Outcome[] = [];
  for (const e of events) {
    const r = applyEvent(state, e);
    state = r.state;
    outcomes = outcomes.concat(r.outcomes);
  }
  return { state, outcomes };
}

const goal = (amount: number, localDate = SAT): EngineEvent => ({
  id: id(),
  type: "goal_set",
  localDate,
  goal: { unit: "ayah", amount },
});

const read = (localDate: string, surah: number, from: number, to: number, extra = {}): EngineEvent => ({
  id: id(),
  type: "ayah_read",
  localDate,
  range: { surah, from, to },
  ...extra,
});

/** يقرأ آيات من البقرة لا تكمل أي سورة. */
const readN = (localDate: string, n: number, extra = {}) => read(localDate, 2, 1, n, extra);

test("بيانات المصحف: مجموع الآيات 6236", () => {
  assert.equal(SURAH_AYAH_COUNTS.length, 114);
  assert.equal(SURAH_AYAH_COUNTS.reduce((a, b) => a + b, 0), TOTAL_AYAHS);
});

test("إتمام الورد يعطي نتيجة ونورًا مرة واحدة", () => {
  const { state, outcomes } = run(createInitialState(), goal(5), readN(SAT, 5));
  assert.ok(outcomes.some((o) => o.kind === "goal_met"));
  assert.equal(state.noorTotal, 10);
  assert.equal(state.daily[SAT].goalMet, true);
});

test("الحدث المكرر لا يُحتسب مرتين", () => {
  const e = readN(SAT, 5);
  let { state } = run(createInitialState(), goal(5), e);
  const again = applyEvent(state, e);
  assert.equal(again.applied, false);
  assert.equal(again.state.noorTotal, state.noorTotal);
  assert.equal(again.state.totalAyahsRead, 5);
});

test("الحالة الأصلية لا تتغير", () => {
  const s0 = createInitialState();
  applyEvent(s0, readN(SAT, 3));
  assert.equal(s0.totalAyahsRead, 0);
});

test("سقف النور اليومي ضعف الورد، ورسالة التجاوز مرة واحدة", () => {
  const { state, outcomes } = run(
    createInitialState(),
    goal(5),
    read(SAT, 2, 1, 5),
    read(SAT, 2, 6, 10),
    read(SAT, 2, 11, 100),
  );
  assert.equal(state.noorTotal, 20);
  assert.equal(outcomes.filter((o) => o.kind === "goal_exceeded").length, 1);
});

test("آية واحدة تحفظ اليوم بحد أدنى من النور", () => {
  const { state } = run(createInitialState(), goal(20), readN(SAT, 1));
  assert.equal(state.noorTotal, 2);
  assert.equal(state.daily[SAT].goalMet, false);
});

test("التمرير السريع لا يُحتسب كله", () => {
  const { state } = run(createInitialState(), readN(SAT, 50, { durationSec: 15 }));
  assert.equal(state.totalAyahsRead, 10);
});

test("الأسبوع يكتمل بخمسة أيام من سبعة", () => {
  let s = run(createInitialState(), goal(1)).state;
  let completed = 0;
  for (let i = 0; i < 5; i++) {
    const r = run(s, readN(addDays(SAT, i), 1));
    s = r.state;
    completed += r.outcomes.filter((o) => o.kind === "week_completed").length;
  }
  assert.equal(completed, 1);
  assert.equal(getWeekStatus(s, SAT).completed, true);
});

test("أيام العذر تخفض المطلوب ولا يُسأل عن السبب", () => {
  let s = run(
    createInitialState(),
    goal(1),
    { id: id(), type: "excuse_toggled", localDate: SAT, active: true },
    { id: id(), type: "excuse_toggled", localDate: addDays(SAT, 3), active: false },
  ).state;
  // 3 أيام عذر => 4 أيام نشطة => المطلوب يومان.
  s = run(s, readN(addDays(SAT, 3), 1), readN(addDays(SAT, 4), 1)).state;
  const week = getWeekStatus(s, SAT);
  assert.equal(week.excusedDays, 3);
  assert.equal(week.required, 2);
  assert.equal(week.completed, true);
});

test("السلسلة: الأسبوع الجاري لا يقطعها، والأسبوع الناقص يعيدها للصفر دون حذف المجاميع", () => {
  let s = run(createInitialState(), goal(1)).state;
  for (let w = 0; w < 2; w++) {
    for (let i = 0; i < 5; i++) s = run(s, readN(addDays(SAT, w * 7 + i), 1)).state;
  }
  // الأسبوع الثالث بدأ للتو بيوم واحد: السلسلة ما زالت 2.
  s = run(s, readN(addDays(SAT, 14), 1)).state;
  assert.deepEqual(getStreak(s, addDays(SAT, 14)), { currentWeeks: 2, bestWeeks: 2 });
  // بعد انتهاء الأسبوع الثالث ناقصًا تبدأ السلسلة من جديد، والأفضل محفوظ.
  assert.deepEqual(getStreak(s, addDays(SAT, 22)), { currentWeeks: 0, bestWeeks: 2 });
  assert.equal(s.totalAyahsRead, 11);
});

test("العودة بعد انقطاع: ترحيب واقتراح ورد أصغر ووسام العائد", () => {
  const { outcomes } = run(createInitialState(), goal(10), readN(SAT, 10), readN(addDays(SAT, 6), 1));
  const welcome = outcomes.find((o) => o.kind === "welcome_back");
  assert.ok(welcome && welcome.kind === "welcome_back");
  assert.equal(welcome.daysAway, 5);
  assert.deepEqual(welcome.suggestedGoal, { unit: "ayah", amount: 5 });
  assert.ok(outcomes.some((o) => o.kind === "badge" && o.badge === "returner"));
});

test("مراحل المصحف: أول سورة ثم الختمة تبدأ خريطة جديدة", () => {
  let r = run(createInitialState(), read(SAT, 1, 1, 7));
  assert.ok(r.outcomes.some((o) => o.kind === "milestone" && o.milestone === "surah_1"));
  let s = r.state;
  let all: Outcome[] = [];
  for (let surah = 2; surah <= 114; surah++) {
    const x = run(s, read(SAT, surah, 1, SURAH_AYAH_COUNTS[surah - 1]));
    s = x.state;
    all = all.concat(x.outcomes);
  }
  assert.ok(all.some((o) => o.kind === "khatma" && o.count === 1));
  assert.equal(s.khatmaCount, 1);
  assert.equal(s.readCount, 0);
  assert.deepEqual(s.milestones, {});
  for (const m of ["surahs_10", "quarter", "half", "three_quarters", "khatma"]) {
    assert.ok(all.some((o) => o.kind === "milestone" && o.milestone === m), m);
  }
});

test("وسام صاحب الفجر بعد 7 أيام والمتدبر بعد 10 آيات تفسير", () => {
  let s = createInitialState();
  let out: Outcome[] = [];
  for (let i = 0; i < 7; i++) {
    const r = run(s, readN(addDays(SAT, i), 1, { afterFajr: true }));
    s = r.state;
    out = out.concat(r.outcomes);
  }
  for (let a = 1; a <= 10; a++) {
    const r = run(s, { id: id(), type: "tafsir_read", localDate: SAT, surah: 2, ayah: a });
    s = r.state;
    out = out.concat(r.outcomes);
  }
  assert.ok(out.some((o) => o.kind === "badge" && o.badge === "fajr_companion"));
  assert.ok(out.some((o) => o.kind === "badge" && o.badge === "contemplator"));
  // نور التفسير له سقف يومي 5.
  assert.equal(s.daily[SAT].noor, 2 + 5);
});

test("إيقاف التلعيب: التقدم يُحفظ ولا تصدر نتائج", () => {
  const { state, outcomes } = run(createInitialState({ gamificationEnabled: false }), goal(1), readN(SAT, 3));
  assert.deepEqual(outcomes, []);
  assert.equal(state.totalAyahsRead, 3);
});

test("التذكير: لا يُرسل بعد الإتمام، ويصبح أسبوعيًا بعد 3 تجاهلات", () => {
  let s = run(createInitialState(), goal(1), readN(SAT, 1)).state;
  assert.equal(planReminder(s, SAT).send, false);

  let day = addDays(SAT, 1);
  for (let i = 0; i < 3; i++) {
    assert.equal(planReminder(s, day).send, true);
    s = run(s, { id: id(), type: "reminder_sent", localDate: day }).state;
    assert.equal(planReminder(s, day).send, false);
    day = addDays(day, 1);
  }
  assert.equal(planReminder(s, day).send, false);
  assert.equal(planReminder(s, addDays(SAT, 10)).send, true);
  // أي قراءة تعيد التذكير اليومي.
  s = run(s, readN(day, 1)).state;
  assert.equal(planReminder(s, addDays(day, 1)).send, true);
});

test("اقتراح زيادة الورد بعد 14 يومًا متتاليًا", () => {
  let s = run(createInitialState(), goal(4)).state;
  for (let i = 0; i < 14; i++) s = run(s, readN(addDays(SAT, i), 4)).state;
  assert.deepEqual(goalSuggestion(s, addDays(SAT, 14)), {
    kind: "increase",
    goal: { unit: "ayah", amount: 5 },
  });
});

test("اقتراح تخفيف الورد إذا تعثر أسبوعًا", () => {
  let s = run(createInitialState(), goal(10)).state;
  s = run(s, readN(addDays(SAT, -3), 10)).state;
  s = run(s, readN(addDays(SAT, 1), 2)).state;
  assert.deepEqual(goalSuggestion(s, addDays(SAT, 7)), {
    kind: "decrease",
    goal: { unit: "ayah", amount: 5 },
  });
});

test("الملخص الأسبوعي يذكر المنجز فقط", () => {
  const s = run(createInitialState(), readN(SAT, 30), readN(addDays(SAT, 2), 12)).state;
  const sum = weeklySummary(s, addDays(SAT, 3));
  assert.equal(sum.ayahs, 42);
  assert.equal(sum.text, "هذا الأسبوع قرأت 42 آية في يومين.");
});

test("الأحداث غير الصالحة تُرفض", () => {
  const s = createInitialState();
  assert.equal(applyEvent(s, read(SAT, 1, 1, 8)).applied, false);
  assert.equal(applyEvent(s, read("2026-02-30", 1, 1, 7)).applied, false);
  assert.equal(applyEvent(s, goal(0)).applied, false);
});

test("كل نتيجة لها نص عربي ما عدا النور", () => {
  assert.equal(messageFor({ kind: "noor", amount: 3 }), null);
  assert.equal(messageFor({ kind: "badge", badge: "steadfast" }), "وسام جديد: الثابت");
});

test("وسام رمضاني بعد 20 يومًا من الورد في رمضان", () => {
  // رمضان 1447 هـ يبدأ تقريبًا 2026-02-18 حسب أم القرى.
  let s = run(createInitialState(), goal(1, "2026-02-18")).state;
  let out: Outcome[] = [];
  for (let i = 1; i <= 20; i++) {
    const r = run(s, readN(addDays("2026-02-18", i), 1));
    s = r.state;
    out = out.concat(r.outcomes);
  }
  assert.ok(out.some((o) => o.kind === "badge" && o.badge === "ramadani"));
});
