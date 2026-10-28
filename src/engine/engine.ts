import { DEFAULT_CONFIG, type EngineConfig } from "./config.ts";
import {
  addDays,
  daysBetween,
  hijriMonthYear,
  isLocalDate,
  weekStartOf,
} from "./dates.ts";
import { REMINDER_VERSES } from "./messages.ts";
import {
  globalAyahIndex,
  isValidAyah,
  surahRange,
  TOTAL_AYAHS,
} from "./quran.ts";
import type {
  ApplyResult,
  BadgeId,
  DailyProgress,
  EngineEvent,
  EngineState,
  Goal,
  LocalDate,
  MilestoneId,
  Outcome,
  Prefs,
} from "./types.ts";

const BITS_LENGTH = Math.ceil(TOTAL_AYAHS / 8);

export const DEFAULT_PREFS: Prefs = {
  gamificationEnabled: true,
  showNumbers: true,
  showBadges: true,
  remindersEnabled: true,
};

export function createInitialState(prefs: Partial<Prefs> = {}): EngineState {
  return {
    version: 1,
    goal: null,
    prefs: { ...DEFAULT_PREFS, ...prefs },
    daily: {},
    excuses: [],
    noorTotal: 0,
    badges: {},
    milestones: {},
    khatmaCount: 0,
    readBits: new Array(BITS_LENGTH).fill(0),
    readCount: 0,
    totalAyahsRead: 0,
    lastActiveDate: null,
    remindersSinceActivity: 0,
    lastReminderDate: null,
    processedEventIds: [],
  };
}

function emptyDay(): DailyProgress {
  return { ayahs: 0, pages: 0, tafsir: 0, goalMet: false, exceeded: false, afterFajr: false, noor: 0 };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// ---------- الأعذار ----------

export function isExcused(state: EngineState, date: LocalDate): boolean {
  return state.excuses.some(
    (p) => date >= p.start && (p.end === null || date <= p.end),
  );
}

// ---------- الورد اليومي والنور ----------

function progressFor(day: DailyProgress, goal: Goal | null): number {
  if (!goal) return day.ayahs;
  return goal.unit === "page" ? day.pages : day.ayahs;
}

function hasReading(day: DailyProgress): boolean {
  return day.ayahs > 0 || day.pages > 0;
}

function computeDayNoor(day: DailyProgress, goal: Goal | null, cfg: EngineConfig): number {
  let noor = 0;
  if (hasReading(day)) {
    if (goal && goal.amount > 0) {
      const ratio = Math.min(progressFor(day, goal) / goal.amount, cfg.noorDailyCapMultiplier);
      noor = Math.max(cfg.noorMinimumDay, Math.round(ratio * cfg.noorForGoal));
    } else {
      noor = cfg.noorMinimumDay;
    }
  }
  noor += Math.min(day.tafsir * cfg.noorPerTafsir, cfg.tafsirDailyNoorCap);
  return noor;
}

/** يعيد حساب الورد والنور ليوم واحد، ويضيف النتائج الناتجة. */
function refreshDay(
  state: EngineState,
  date: LocalDate,
  cfg: EngineConfig,
  outcomes: Outcome[],
): void {
  const day = state.daily[date];
  if (!day) return;
  const goal = state.goal;
  const wasMet = day.goalMet;
  const progress = progressFor(day, goal);

  day.goalMet = !!goal && goal.amount > 0 && progress >= goal.amount;
  if (day.goalMet && !wasMet) outcomes.push({ kind: "goal_met", date });
  if (goal && wasMet && !day.exceeded && progress > goal.amount) {
    day.exceeded = true;
    outcomes.push({ kind: "goal_exceeded", date });
  }

  const noor = computeDayNoor(day, goal, cfg);
  const delta = noor - day.noor;
  if (delta !== 0) {
    day.noor = noor;
    state.noorTotal += delta;
    if (delta > 0) outcomes.push({ kind: "noor", amount: delta });
  }

  if (day.goalMet && !wasMet) {
    const week = getWeekStatus(state, date, cfg);
    if (week.completed && week.daysMet === week.required) {
      outcomes.push({ kind: "week_completed", weekStart: week.weekStart });
    }
  }
}

// ---------- الأسبوع والسلسلة المرنة ----------

export interface WeekStatus {
  weekStart: LocalDate;
  daysMet: number;
  excusedDays: number;
  /** أيام الإتمام المطلوبة بعد خصم الأعذار وأيام السماح. */
  required: number;
  completed: boolean;
  /** أسبوع كله تقريبًا أعذار: لا يُحسب للسلسلة ولا يقطعها. */
  neutral: boolean;
}

export function getWeekStatus(
  state: EngineState,
  date: LocalDate,
  cfg: EngineConfig = DEFAULT_CONFIG,
): WeekStatus {
  const weekStart = weekStartOf(date, cfg.weekStartsOn);
  let daysMet = 0;
  let excusedDays = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    if (isExcused(state, d)) excusedDays++;
    else if (state.daily[d]?.goalMet) daysMet++;
  }
  const activeDays = 7 - excusedDays;
  const neutral = activeDays <= cfg.weeklyGraceDays;
  const required = Math.max(0, activeDays - cfg.weeklyGraceDays);
  return {
    weekStart,
    daysMet,
    excusedDays,
    required,
    completed: !neutral && daysMet >= required,
    neutral,
  };
}

export interface StreakInfo {
  /** عدد الأسابيع المكتملة المتتالية حتى الآن. */
  currentWeeks: number;
  bestWeeks: number;
}

/**
 * الأسبوع الحالي لا يقطع السلسلة ما دام لم ينتهِ؛ يُضاف لها فقط إذا اكتمل.
 * لا يُحذف أي تقدم عند الانقطاع: المجاميع تبقى، والسلسلة وحدها تبدأ من جديد.
 */
export function getStreak(
  state: EngineState,
  today: LocalDate,
  cfg: EngineConfig = DEFAULT_CONFIG,
): StreakInfo {
  const dates = Object.keys(state.daily).sort();
  if (dates.length === 0) return { currentWeeks: 0, bestWeeks: 0 };

  const firstWeek = weekStartOf(dates[0], cfg.weekStartsOn);
  const thisWeek = weekStartOf(today, cfg.weekStartsOn);
  let run = 0;
  let best = 0;
  for (let w = firstWeek; w <= thisWeek; w = addDays(w, 7)) {
    const status = getWeekStatus(state, w, cfg);
    if (status.neutral) continue;
    if (status.completed) {
      run++;
      best = Math.max(best, run);
    } else if (w !== thisWeek) {
      run = 0;
    }
  }
  return { currentWeeks: run, bestWeeks: best };
}

// ---------- خريطة المصحف والمراحل ----------

function markRead(state: EngineState, index: number): boolean {
  const byte = index >> 3;
  const mask = 1 << (index & 7);
  if (state.readBits[byte] & mask) return false;
  state.readBits[byte] |= mask;
  state.readCount++;
  return true;
}

export function isAyahRead(state: EngineState, surah: number, ayah: number): boolean {
  const index = globalAyahIndex(surah, ayah);
  return (state.readBits[index >> 3] & (1 << (index & 7))) !== 0;
}

export function completedSurahs(state: EngineState): number[] {
  const done: number[] = [];
  for (let s = 1; s <= 114; s++) {
    const { start, end } = surahRange(s);
    let all = true;
    for (let i = start; i <= end && all; i++) {
      all = (state.readBits[i >> 3] & (1 << (i & 7))) !== 0;
    }
    if (all) done.push(s);
  }
  return done;
}

function checkMilestones(state: EngineState, date: LocalDate, outcomes: Outcome[]): void {
  const reach = (id: MilestoneId, reached: boolean) => {
    if (reached && !state.milestones[id]) {
      state.milestones[id] = date;
      outcomes.push({ kind: "milestone", milestone: id });
    }
  };
  const surahs = completedSurahs(state).length;
  reach("surah_1", surahs >= 1);
  reach("surahs_10", surahs >= 10);
  reach("quarter", state.readCount >= Math.ceil(TOTAL_AYAHS / 4));
  reach("half", state.readCount >= Math.ceil(TOTAL_AYAHS / 2));
  reach("three_quarters", state.readCount >= Math.ceil((TOTAL_AYAHS * 3) / 4));

  if (state.readCount >= TOTAL_AYAHS) {
    reach("khatma", true);
    state.khatmaCount++;
    outcomes.push({ kind: "khatma", count: state.khatmaCount });
    // ختمة جديدة تبدأ بخريطة فارغة، والمجاميع والأوسمة تبقى.
    state.readBits = new Array(BITS_LENGTH).fill(0);
    state.readCount = 0;
    state.milestones = {};
  }
}

// ---------- الأوسمة ----------

function award(state: EngineState, badge: BadgeId, date: LocalDate, outcomes: Outcome[]): void {
  if (state.badges[badge]) return;
  state.badges[badge] = date;
  outcomes.push({ kind: "badge", badge });
}

function checkBadges(
  state: EngineState,
  date: LocalDate,
  cfg: EngineConfig,
  outcomes: Outcome[],
): void {
  const days = Object.entries(state.daily);

  const fajrDays = days.filter(([, d]) => d.afterFajr && hasReading(d)).length;
  if (fajrDays >= 7) award(state, "fajr_companion", date, outcomes);

  const tafsirTotal = days.reduce((sum, [, d]) => sum + d.tafsir, 0);
  if (tafsirTotal >= 10) award(state, "contemplator", date, outcomes);

  if (getStreak(state, date, cfg).bestWeeks >= 4) award(state, "steadfast", date, outcomes);

  const hijri = hijriMonthYear(date);
  if (hijri && hijri.month === 9) {
    const ramadanDaysMet = days.filter(([d, p]) => {
      if (!p.goalMet) return false;
      const h = hijriMonthYear(d);
      return !!h && h.month === 9 && h.year === hijri.year;
    }).length;
    if (ramadanDaysMet >= 20) award(state, "ramadani", date, outcomes);
  }
}

// ---------- تطبيق الأحداث ----------

function isValidEvent(e: EngineEvent): boolean {
  if (!e || typeof e.id !== "string" || e.id === "" || !isLocalDate(e.localDate)) return false;
  switch (e.type) {
    case "ayah_read":
      return (
        isValidAyah(e.range.surah, e.range.from) &&
        isValidAyah(e.range.surah, e.range.to) &&
        e.range.from <= e.range.to &&
        (e.pages === undefined || (Number.isFinite(e.pages) && e.pages >= 0))
      );
    case "tafsir_read":
      return isValidAyah(e.surah, e.ayah);
    case "goal_set":
      return (
        (e.goal.unit === "ayah" || e.goal.unit === "page") &&
        Number.isFinite(e.goal.amount) &&
        e.goal.amount > 0
      );
    case "excuse_toggled":
    case "reminder_sent":
      return true;
    default:
      return false;
  }
}

function noteActivity(
  state: EngineState,
  date: LocalDate,
  cfg: EngineConfig,
  outcomes: Outcome[],
): void {
  const last = state.lastActiveDate;
  if (last && date > last) {
    const daysAway = daysBetween(last, date) - 1;
    if (daysAway >= cfg.returnGapDays) {
      const suggestedGoal = state.goal
        ? { unit: state.goal.unit, amount: Math.max(1, Math.ceil(state.goal.amount / 2)) }
        : null;
      outcomes.push({ kind: "welcome_back", daysAway, suggestedGoal });
      award(state, "returner", date, outcomes);
    }
  }
  if (!last || date > last) state.lastActiveDate = date;
  state.remindersSinceActivity = 0;
}

/**
 * الدالة الرئيسية: تأخذ الحالة وحدثًا وترجع حالة جديدة ونتائج للعرض.
 * لا تعدّل الحالة الأصلية، ولا تحتسب الحدث نفسه مرتين.
 */
export function applyEvent(
  state: EngineState,
  event: EngineEvent,
  cfg: EngineConfig = DEFAULT_CONFIG,
): ApplyResult {
  if (!isValidEvent(event) || state.processedEventIds.includes(event.id)) {
    return { state, outcomes: [], applied: false };
  }

  const next = clone(state);
  const outcomes: Outcome[] = [];
  const date = event.localDate;

  switch (event.type) {
    case "ayah_read": {
      const { surah, from, to } = event.range;
      let count = to - from + 1;
      if (event.durationSec !== undefined) {
        count = Math.min(count, Math.floor(event.durationSec / cfg.minSecondsPerAyah));
      }
      if (count <= 0) break;
      noteActivity(next, date, cfg, outcomes);
      const day = (next.daily[date] ??= emptyDay());
      day.ayahs += count;
      day.pages += event.pages ?? 0;
      if (event.afterFajr) day.afterFajr = true;
      next.totalAyahsRead += count;
      for (let a = from; a < from + count; a++) markRead(next, globalAyahIndex(surah, a));
      refreshDay(next, date, cfg, outcomes);
      checkMilestones(next, date, outcomes);
      checkBadges(next, date, cfg, outcomes);
      break;
    }
    case "tafsir_read": {
      noteActivity(next, date, cfg, outcomes);
      const day = (next.daily[date] ??= emptyDay());
      day.tafsir += 1;
      refreshDay(next, date, cfg, outcomes);
      checkBadges(next, date, cfg, outcomes);
      break;
    }
    case "goal_set": {
      next.goal = { ...event.goal };
      if (next.daily[date]) refreshDay(next, date, cfg, outcomes);
      break;
    }
    case "excuse_toggled": {
      const open = next.excuses.find((p) => p.end === null);
      if (event.active && !open) {
        next.excuses.push({ start: date, end: null });
      } else if (!event.active && open) {
        const end = addDays(date, -1);
        if (end < open.start) next.excuses = next.excuses.filter((p) => p !== open);
        else open.end = end;
      }
      break;
    }
    case "reminder_sent": {
      next.remindersSinceActivity++;
      next.lastReminderDate = date;
      break;
    }
  }

  next.processedEventIds.push(event.id);
  if (next.processedEventIds.length > cfg.maxProcessedIds) {
    next.processedEventIds = next.processedEventIds.slice(-cfg.maxProcessedIds);
  }

  return {
    state: next,
    outcomes: next.prefs.gamificationEnabled ? outcomes : [],
    applied: true,
  };
}

export function setPrefs(state: EngineState, prefs: Partial<Prefs>): EngineState {
  return { ...clone(state), prefs: { ...state.prefs, ...prefs } };
}

// ---------- التذكير ----------

export interface ReminderPlan {
  send: boolean;
  text?: string;
}

/** تذكير واحد في اليوم كحد أقصى، يتحول إلى أسبوعي إذا تُجوهل عدة مرات. */
export function planReminder(
  state: EngineState,
  today: LocalDate,
  cfg: EngineConfig = DEFAULT_CONFIG,
): ReminderPlan {
  if (!state.prefs.remindersEnabled) return { send: false };
  if (state.daily[today]?.goalMet) return { send: false };
  if (isExcused(state, today)) return { send: false };
  if (state.lastReminderDate === today) return { send: false };
  if (
    state.remindersSinceActivity >= cfg.remindersBeforeWeekly &&
    state.lastReminderDate &&
    daysBetween(state.lastReminderDate, today) < 7
  ) {
    return { send: false };
  }
  const seed = Math.abs(daysBetween("2000-01-01", today));
  const verse = REMINDER_VERSES[seed % REMINDER_VERSES.length];
  return { send: true, text: `وردك ينتظرك، ولو آية واحدة.\n${verse}` };
}

// ---------- اقتراح تعديل الورد ----------

export type GoalSuggestion =
  | { kind: "increase"; goal: Goal }
  | { kind: "decrease"; goal: Goal }
  | null;

export function goalSuggestion(
  state: EngineState,
  today: LocalDate,
  cfg: EngineConfig = DEFAULT_CONFIG,
): GoalSuggestion {
  const goal = state.goal;
  if (!goal) return null;

  let consecutive = 0;
  for (let d = addDays(today, -1); ; d = addDays(d, -1)) {
    if (isExcused(state, d)) continue;
    if (!state.daily[d]?.goalMet) break;
    consecutive++;
    if (consecutive >= cfg.daysBeforeIncreaseSuggestion) {
      const step = goal.unit === "page" ? 1 : Math.max(1, Math.round(goal.amount * 0.25));
      return { kind: "increase", goal: { unit: goal.unit, amount: goal.amount + step } };
    }
  }

  let metLastWeek = 0;
  let activeLastWeek = 0;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i);
    if (isExcused(state, d)) continue;
    activeLastWeek++;
    if (state.daily[d]?.goalMet) metLastWeek++;
  }
  const hasHistory = Object.keys(state.daily).some((d) => d <= addDays(today, -7));
  if (hasHistory && activeLastWeek >= 5 && metLastWeek < 3 && goal.amount > 1) {
    return {
      kind: "decrease",
      goal: { unit: goal.unit, amount: Math.max(1, Math.floor(goal.amount / 2)) },
    };
  }
  return null;
}

// ---------- الملخص الأسبوعي ----------

export interface WeeklySummary {
  weekStart: LocalDate;
  ayahs: number;
  pages: number;
  activeDays: number;
  text: string;
}

/** ملخص هادئ يركز على المنجز فقط، ولا يذكر ما فات. */
export function weeklySummary(
  state: EngineState,
  date: LocalDate,
  cfg: EngineConfig = DEFAULT_CONFIG,
): WeeklySummary {
  const weekStart = weekStartOf(date, cfg.weekStartsOn);
  let ayahs = 0;
  let pages = 0;
  let activeDays = 0;
  for (let i = 0; i < 7; i++) {
    const day = state.daily[addDays(weekStart, i)];
    if (!day || !hasReading(day)) continue;
    ayahs += day.ayahs;
    pages += day.pages;
    activeDays++;
  }
  const daysWord =
    activeDays === 1 ? "يوم واحد" : activeDays === 2 ? "يومين" : `${activeDays} أيام`;
  const text =
    activeDays === 0
      ? "أسبوع جديد، ووردك ينتظرك."
      : `هذا الأسبوع قرأت ${ayahs} ${ayahs % 100 >= 3 && ayahs % 100 <= 10 ? "آيات" : "آية"} في ${daysWord}.`;
  return { weekStart, ayahs, pages, activeDays, text };
}
