/**
 * نص المصحف (الرسم العثماني) مضمّن في التطبيق ليعمل بلا إنترنت.
 * المصدر: quran-json@3.1.2 عن موسوعة القرآن الكريم (quranenc.com)، رخصة CC BY-SA 4.0.
 */
interface QuranData {
  source: string;
  surahs: { n: number; name: string; type: string; ayahs: string[] }[];
}

// require بدل import حتى لا يحاول TypeScript استنتاج نوع ملف حجمه 1.3MB.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const data = require("../../assets/quran/quran.json") as QuranData;

export interface SurahInfo {
  number: number;
  name: string;
  type: string;
  ayahCount: number;
}

export const SURAHS: SurahInfo[] = data.surahs.map((s) => ({
  number: s.n,
  name: s.name,
  type: s.type,
  ayahCount: s.ayahs.length,
}));

export function getAyahs(surah: number): string[] {
  return data.surahs[surah - 1]?.ayahs ?? [];
}

export const QURAN_SOURCE = data.source;

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/** "آية واحدة"، "آيتان"، "٣ آيات"، "١١ آية" حسب قواعد العدد في العربية. */
export function ayahCount(n: number): string {
  if (n === 1) return "آية واحدة";
  if (n === 2) return "آيتان";
  const mod = n % 100;
  return `${toArabicDigits(n)} ${mod >= 3 && mod <= 10 ? "آيات" : "آية"}`;
}
