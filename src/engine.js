// محرك الثبات والإتقان لتطبيق «كلمة اليوم» (القسم ١٢ من وثيقة المشروع).
// دوال نقية بلا اعتماد على أي مكتبة ولا على ساعة الجهاز: التاريخ يُمرَّر دائمًا بصيغة YYYY-MM-DD.
// لا نقاط، ولا ترتيب، ولا سلسلة يومية. المتاح: ختم السورة، مستويات هادئة، عدّ أسبوعي، وإتقان الكلمة بعد مراجعتها.

export const DEFAULT_CONFIG = {
  /** أول يوم في الأسبوع: 0 الأحد ... 6 السبت. */
  weekStartsOn: 6,
  /** أيام الانتظار بعد أول مرور على الكلمة قبل مراجعتها (القسم ١٦). */
  reviewAfterDays: 3,
  /** إذا لم تنجح المراجعة، تُعاد بعد هذا العدد من الأيام. */
  reviewRetryDays: 3,
  /** مراجعة واحدة يوميًا كحد أقصى (القسم ١٦). */
  reviewsPerDay: 1,
  /** عتبات المستويات بعدد السور المكتملة. العتبة الأخيرة هي الجزء كاملًا، وتُحسب من الفهرس. */
  levelSurahCounts: [10, 20],
  /** عدد معرّفات الأحداث المحفوظة لمنع تكرار الاحتساب. */
  eventIdMemory: 300,
};

export function createInitialState(prefs = {}) {
  return {
    version: 1,
    prefs: { gamificationEnabled: true, showNumbers: true, ...prefs },
    /** cardId -> { firstDate, result, reviewDue, attempts, masteredDate } */
    words: {},
    reviewLog: { date: null, count: 0 },
    announced: { surahs: [], levels: [] },
    eventIds: [],
  };
}

// ---------- التواريخ ----------

const DAY_MS = 86400000;

function toUtc(date) {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date, days) {
  return fromUtc(toUtc(date) + days * DAY_MS);
}

export function weekStart(date, weekStartsOn) {
  const dow = new Date(toUtc(date)).getUTCDay();
  return addDays(date, -((dow - weekStartsOn + 7) % 7));
}

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// ---------- الفهرس ----------
// الفهرس يُبنى من ملف البطاقات ولا يُخزَّن في الحالة، فتنمو البطاقات دون ترحيل:
// catalog = { surahNames?: { "107": "الماعون" }, cards: [{ id, surah, w, hasReview }] }

function cardsBySurah(catalog) {
  const map = new Map();
  for (const card of catalog.cards) {
    if (!map.has(card.surah)) map.set(card.surah, []);
    map.get(card.surah).push(card);
  }
  return map;
}

function levelThresholds(catalog, cfg) {
  const total = cardsBySurah(catalog).size;
  const set = new Set(cfg.levelSurahCounts.filter((n) => n < total));
  set.add(total);
  return [...set].sort((a, b) => a - b);
}

export function completedSurahs(state, catalog) {
  const done = [];
  for (const [surah, cards] of cardsBySurah(catalog)) {
    if (cards.every((c) => state.words[c.id])) done.push(surah);
  }
  return done.sort((a, b) => a - b);
}

export function levelFor(completedCount, catalog, cfg = DEFAULT_CONFIG) {
  return levelThresholds(catalog, cfg).filter((n) => completedCount >= n).length;
}

// ---------- الأحداث ----------
//
// card_seen       { id, date, cardId, result? }   result: correct | wrong | unknown (غائب في بطاقات الشرح)
// review_answered { id, date, cardId, result }    result: correct | wrong | unknown
// prefs_set       { id, date, prefs }
//
// لا حماية من الضغط السريع لأن لا شيء يُكسب بالضغط: الإتقان لا يأتي إلا بنجاح المراجعة بعد أيام.

export function applyEvent(state, event, catalog, cfg = DEFAULT_CONFIG) {
  if (!event || typeof event.id !== "string") return reject(state, "bad_event");
  if (state.eventIds.includes(event.id)) return reject(state, "duplicate");
  if (!isDate(event.date)) return reject(state, "bad_date");

  const next = structuredClone(state);
  const outcomes = [];
  let reason = null;

  if (event.type === "card_seen") reason = onCardSeen(next, event, catalog, cfg);
  else if (event.type === "review_answered") reason = onReview(next, event, catalog, cfg, outcomes);
  else if (event.type === "prefs_set") next.prefs = { ...next.prefs, ...event.prefs };
  else reason = "unknown_type";

  if (reason) return reject(state, reason);

  announceProgress(next, catalog, cfg, outcomes);
  next.eventIds = [...next.eventIds, event.id].slice(-cfg.eventIdMemory);
  return {
    state: next,
    outcomes: next.prefs.gamificationEnabled ? outcomes : [],
    applied: true,
  };
}

function reject(state, reason) {
  return { state, outcomes: [], applied: false, reason };
}

function findCard(catalog, cardId) {
  return catalog.cards.find((c) => c.id === cardId);
}

function onCardSeen(next, event, catalog, cfg) {
  const card = findCard(catalog, event.cardId);
  if (!card) return "unknown_card";
  if (next.words[card.id]) return "already_seen";
  next.words[card.id] = {
    firstDate: event.date,
    result: event.result ?? null,
    reviewDue: card.hasReview ? addDays(event.date, cfg.reviewAfterDays) : null,
    attempts: 0,
    masteredDate: null,
  };
  return null;
}

function onReview(next, event, catalog, cfg, outcomes) {
  const card = findCard(catalog, event.cardId);
  const word = card && next.words[card.id];
  if (!card) return "unknown_card";
  if (!word || !card.hasReview) return "no_review";
  if (word.masteredDate) return "already_mastered";
  if (word.reviewDue > event.date) return "not_due";
  const log = next.reviewLog;
  if (log.date === event.date && log.count >= cfg.reviewsPerDay) return "daily_limit";

  next.reviewLog = log.date === event.date ? { date: log.date, count: log.count + 1 } : { date: event.date, count: 1 };
  word.attempts += 1;
  if (event.result === "correct") {
    word.masteredDate = event.date;
    word.reviewDue = null;
    outcomes.push({ kind: "word_mastered", cardId: card.id, message: messages.wordMastered(card) });
  } else {
    word.reviewDue = addDays(event.date, cfg.reviewRetryDays);
  }
  return null;
}

function announceProgress(next, catalog, cfg, outcomes) {
  const done = completedSurahs(next, catalog);
  for (const surah of done) {
    if (next.announced.surahs.includes(surah)) continue;
    next.announced.surahs.push(surah);
    outcomes.push({
      kind: "surah_completed",
      surah,
      shareable: true,
      message: messages.surahCompleted(surah, catalog),
    });
  }
  const thresholds = levelThresholds(catalog, cfg);
  const level = levelFor(done.length, catalog, cfg);
  for (let l = 1; l <= level; l++) {
    if (next.announced.levels.includes(l)) continue;
    next.announced.levels.push(l);
    const isPart = thresholds[l - 1] === thresholds[thresholds.length - 1];
    outcomes.push({
      kind: isPart ? "part_completed" : "level_reached",
      level: l,
      message: isPart ? messages.partCompleted : messages.levelReached(thresholds[l - 1]),
    });
  }
}

// ---------- المراجعة ----------

/** البطاقة التي حان وقت مراجعتها اليوم، أو null. الأقدم استحقاقًا أولًا، ومراجعة واحدة يوميًا. */
export function dueReview(state, catalog, today, cfg = DEFAULT_CONFIG) {
  if (state.reviewLog.date === today && state.reviewLog.count >= cfg.reviewsPerDay) return null;
  const due = catalog.cards
    .filter((c) => {
      const w = state.words[c.id];
      return c.hasReview && w && !w.masteredDate && w.reviewDue && w.reviewDue <= today;
    })
    .sort((a, b) => state.words[a.id].reviewDue.localeCompare(state.words[b.id].reviewDue) || (a.id < b.id ? -1 : 1));
  return due[0]?.id ?? null;
}

// ---------- الملخص للعرض ----------

export function summary(state, catalog, today, cfg = DEFAULT_CONFIG) {
  const done = completedSurahs(state, catalog);
  const thresholds = levelThresholds(catalog, cfg);
  const level = levelFor(done.length, catalog, cfg);
  const start = weekStart(today, cfg.weekStartsOn);
  const words = Object.values(state.words);
  return {
    total: catalog.cards.length,
    known: words.length,
    mastered: words.filter((w) => w.masteredDate).length,
    thisWeek: words.filter((w) => w.firstDate >= start && w.firstDate <= addDays(start, 6)).length,
    surahs: [...cardsBySurah(catalog)].map(([surah, cards]) => ({
      surah,
      done: cards.filter((c) => state.words[c.id]).length,
      total: cards.length,
      complete: done.includes(surah),
    })),
    completedSurahs: done.length,
    level,
    nextLevelAt: thresholds[level] ?? null,
  };
}

// ---------- الصياغة ----------
// سياسة المحتوى (القسم ٨): بلا تشجيع، ولا تعليق على إجابة القارئ، ولا وعود، ولا علامات تعجب، ولا رموز تعبيرية.

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function toArabicDigits(n) {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[d]);
}

/** كلمة واحدة / كلمتان / كلمات / كلمة، حسب العدد. */
export function wordCount(n) {
  if (n === 1) return "كلمة واحدة";
  if (n === 2) return "كلمتان";
  return `${toArabicDigits(n)} ${n >= 3 && n <= 10 ? "كلمات" : "كلمة"}`;
}

function surahCount(n) {
  return `${toArabicDigits(n)} ${n >= 3 && n <= 10 ? "سور" : "سورة"}`;
}

export const messages = {
  wordMastered: (card) => `ثبتت كلمة «${card.w}».`,
  surahCompleted: (surah, catalog) => `اكتملت كلمات سورة ${catalog.surahNames?.[surah] ?? toArabicDigits(surah)}.`,
  levelReached: (n) => `اكتملت كلمات ${surahCount(n)}.`,
  partCompleted: "اكتملت كلمات جزء عمّ.",
};

/** أسطر العرض. تحترم تفضيلات القارئ، وتُرجع مصفوفة فارغة إن أُوقف التحفيز. */
export function describe(state, catalog, today, cfg = DEFAULT_CONFIG) {
  if (!state.prefs.gamificationEnabled) return { lines: [], surahLines: {} };
  const s = summary(state, catalog, today, cfg);
  const lines = [];
  if (state.prefs.showNumbers) {
    lines.push(`عرفت ${wordCount(s.known)} من ${toArabicDigits(s.total)}`);
    // الأسبوع الفارغ لا يُذكر: الغياب لا يُعرض على القارئ رقمًا.
    if (s.thisWeek > 0) lines.push(`عرفت ${wordCount(s.thisWeek)} هذا الأسبوع`);
  }
  const surahLines = {};
  for (const x of s.surahs) {
    surahLines[x.surah] = x.complete ? "مكتملة" : `${toArabicDigits(x.done)} من ${toArabicDigits(x.total)}`;
  }
  return { lines, surahLines };
}
