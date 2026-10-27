/** تاريخ محلي بصيغة YYYY-MM-DD حسب يوم المستخدم (قد يبدأ عند الفجر). */
export type LocalDate = string;

export type GoalUnit = "ayah" | "page";

export interface Goal {
  unit: GoalUnit;
  amount: number;
}

export interface Prefs {
  /** إيقاف التلعيب كليًا: يستمر حفظ التقدم لكن لا تصدر مكافآت أو رسائل. */
  gamificationEnabled: boolean;
  showNumbers: boolean;
  showBadges: boolean;
  remindersEnabled: boolean;
}

export interface AyahRange {
  surah: number;
  from: number;
  to: number;
}

interface BaseEvent {
  /** معرف فريد للحدث، يمنع احتساب المكافأة مرتين عند إعادة الإرسال أو المزامنة. */
  id: string;
  localDate: LocalDate;
}

export interface AyahReadEvent extends BaseEvent {
  type: "ayah_read";
  range: AyahRange;
  /** عدد الصفحات المقروءة، يرسله التطبيق إذا كان الورد بالصفحات. */
  pages?: number;
  /** مدة القراءة بالثواني، اختيارية، تُستخدم لحماية بسيطة من التمرير السريع. */
  durationSec?: number;
  /** هل القراءة بعد صلاة الفجر؟ التطبيق يعرف أوقات الصلاة، المحرك لا يعرفها. */
  afterFajr?: boolean;
}

export interface TafsirReadEvent extends BaseEvent {
  type: "tafsir_read";
  surah: number;
  ayah: number;
}

export interface GoalSetEvent extends BaseEvent {
  type: "goal_set";
  goal: Goal;
}

export interface ExcuseToggledEvent extends BaseEvent {
  type: "excuse_toggled";
  /** true = بدء فترة عذر من هذا اليوم، false = انتهاؤها. لا يُسجَّل أي سبب. */
  active: boolean;
}

export interface ReminderSentEvent extends BaseEvent {
  type: "reminder_sent";
}

export type EngineEvent =
  | AyahReadEvent
  | TafsirReadEvent
  | GoalSetEvent
  | ExcuseToggledEvent
  | ReminderSentEvent;

export interface DailyProgress {
  ayahs: number;
  pages: number;
  tafsir: number;
  goalMet: boolean;
  /** هل ظهرت رسالة تجاوز الورد اليوم (مرة واحدة فقط). */
  exceeded: boolean;
  afterFajr: boolean;
  /** النور المحتسب لهذا اليوم حتى الآن. */
  noor: number;
}

export interface ExcusePeriod {
  start: LocalDate;
  /** آخر يوم داخل العذر، null إذا ما زال قائمًا. */
  end: LocalDate | null;
}

export type BadgeId =
  | "returner"
  | "fajr_companion"
  | "contemplator"
  | "steadfast"
  | "ramadani";

export type MilestoneId =
  | "surah_1"
  | "surahs_10"
  | "quarter"
  | "half"
  | "three_quarters"
  | "khatma";

export interface EngineState {
  version: 1;
  goal: Goal | null;
  prefs: Prefs;
  daily: Record<LocalDate, DailyProgress>;
  excuses: ExcusePeriod[];
  noorTotal: number;
  badges: Partial<Record<BadgeId, LocalDate>>;
  /** المراحل في الختمة الحالية. */
  milestones: Partial<Record<MilestoneId, LocalDate>>;
  khatmaCount: number;
  /** بتات الآيات المقروءة في الختمة الحالية (6236 آية). */
  readBits: number[];
  /** عدد الآيات المختلفة المقروءة في الختمة الحالية. */
  readCount: number;
  totalAyahsRead: number;
  lastActiveDate: LocalDate | null;
  remindersSinceActivity: number;
  lastReminderDate: LocalDate | null;
  processedEventIds: string[];
}

export type Outcome =
  | { kind: "goal_met"; date: LocalDate }
  | { kind: "goal_exceeded"; date: LocalDate }
  | { kind: "noor"; amount: number }
  | { kind: "badge"; badge: BadgeId }
  | { kind: "milestone"; milestone: MilestoneId }
  | { kind: "khatma"; count: number }
  | { kind: "welcome_back"; daysAway: number; suggestedGoal: Goal | null }
  | { kind: "week_completed"; weekStart: LocalDate };

export interface ApplyResult {
  state: EngineState;
  outcomes: Outcome[];
  /** false إذا كان الحدث مكررًا أو غير صالح ولم يُطبق. */
  applied: boolean;
}
