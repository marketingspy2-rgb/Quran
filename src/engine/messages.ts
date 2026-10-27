import type { BadgeId, MilestoneId, Outcome } from "./types.ts";

/**
 * نصوص المحرك. لا يوجد مراجع شرعي حاليًا، لذلك النصوص محافظة:
 * آيات بنصها مع مرجعها، وأدعية مشهورة، بلا أحكام ولا وعود بأجر محدد.
 */

export const BADGE_NAMES: Record<BadgeId, string> = {
  returner: "العائد",
  fajr_companion: "صاحب الفجر",
  contemplator: "المتدبر",
  steadfast: "الثابت",
  ramadani: "رمضاني",
};

export const BADGE_DESCRIPTIONS: Record<BadgeId, string> = {
  returner: "عدت إلى وردك بعد انقطاع.",
  fajr_companion: "قرأت وردك بعد الفجر في 7 أيام.",
  contemplator: "قرأت تفسير 10 آيات.",
  steadfast: "داومت على وردك 4 أسابيع متتالية.",
  ramadani: "أتممت وردك 20 يومًا في رمضان.",
};

export const MILESTONE_NAMES: Record<MilestoneId, string> = {
  surah_1: "أول سورة كاملة",
  surahs_10: "عشر سور كاملة",
  quarter: "ربع المصحف",
  half: "نصف المصحف",
  three_quarters: "ثلاثة أرباع المصحف",
  khatma: "الختمة",
};

export const REMINDER_VERSES: readonly string[] = [
  "﴿ألا بذكر الله تطمئن القلوب﴾ [الرعد: 28]",
  "﴿إن هذا القرآن يهدي للتي هي أقوم﴾ [الإسراء: 9]",
  "﴿كتاب أنزلناه إليك مبارك ليدبروا آياته﴾ [ص: 29]",
  "﴿ولقد يسرنا القرآن للذكر فهل من مدكر﴾ [القمر: 17]",
  "﴿فاقرءوا ما تيسر من القرآن﴾ [المزمل: 20]",
];

export function messageFor(outcome: Outcome): string | null {
  switch (outcome.kind) {
    case "goal_met":
      return "تم ورد اليوم. تقبل الله منك.";
    case "goal_exceeded":
      return "ما شاء الله. الدوام أحب من الإكثار.";
    case "welcome_back":
      return "أهلًا بعودتك. نكمل من حيث توقفت، خطوة خطوة.";
    case "week_completed":
      return "أتممت أسبوعك. بارك الله في وقتك.";
    case "badge":
      return `وسام جديد: ${BADGE_NAMES[outcome.badge]}`;
    case "milestone":
      return `بلغت مرحلة: ${MILESTONE_NAMES[outcome.milestone]}`;
    case "khatma":
      return "بلغت الختمة. اللهم اجعل القرآن ربيع قلبك.";
    case "noor":
      return null;
  }
}
