/**
 * قواعد المحرك. كلها أرقام قابلة للتعديل دون تغيير المنطق،
 * ويمكن تحميلها من ملف إعدادات بعيد لاحقًا.
 */
export interface EngineConfig {
  /** يوم بداية الأسبوع: 0 = الأحد ... 6 = السبت. */
  weekStartsOn: number;
  /** أيام العذر التلقائية في كل أسبوع (5 من 7 تكفي). */
  weeklyGraceDays: number;
  /** نور يوم أتم فيه الورد. */
  noorForGoal: number;
  /** سقف النور اليومي كمضاعف لنور الورد (2 = ضعف الورد). */
  noorDailyCapMultiplier: number;
  /** حد أدنى من النور لأي يوم فيه قراءة ولو آية. */
  noorMinimumDay: number;
  /** نور كل آية تفسير، بحد يومي. */
  noorPerTafsir: number;
  tafsirDailyNoorCap: number;
  /** عدد أيام الانقطاع التي تُعد بعدها العودة "عودة". */
  returnGapDays: number;
  /** أقل مدة معقولة لقراءة آية (ثوانٍ). */
  minSecondsPerAyah: number;
  /** بعد كم تذكيرًا متتاليًا بلا استجابة يتحول التذكير إلى أسبوعي. */
  remindersBeforeWeekly: number;
  /** أيام متتالية من إتمام الورد قبل اقتراح الزيادة. */
  daysBeforeIncreaseSuggestion: number;
  /** نحتفظ بآخر N معرفات أحداث لمنع التكرار. */
  maxProcessedIds: number;
}

export const DEFAULT_CONFIG: EngineConfig = {
  weekStartsOn: 6,
  weeklyGraceDays: 2,
  noorForGoal: 10,
  noorDailyCapMultiplier: 2,
  noorMinimumDay: 2,
  noorPerTafsir: 1,
  tafsirDailyNoorCap: 5,
  returnGapDays: 3,
  minSecondsPerAyah: 1.5,
  remindersBeforeWeekly: 3,
  daysBeforeIncreaseSuggestion: 14,
  maxProcessedIds: 5000,
};
