import type { LocalDate } from "./types.ts";

const DAY_MS = 86_400_000;

function toUtcMs(date: LocalDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): LocalDate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return fromUtcMs(toUtcMs(value)) === value;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return fromUtcMs(toUtcMs(date) + days * DAY_MS);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

/** 0 = الأحد ... 6 = السبت */
export function weekday(date: LocalDate): number {
  return new Date(toUtcMs(date)).getUTCDay();
}

export function weekStartOf(date: LocalDate, weekStartsOn: number): LocalDate {
  const diff = (weekday(date) - weekStartsOn + 7) % 7;
  return addDays(date, -diff);
}

/**
 * يحسب "اليوم المحلي" للمستخدم. إذا بدأ اليوم عند الفجر مثلًا (dayStartHour = 4)
 * فالقراءة الساعة 2 فجرًا تُحسب لليوم السابق.
 */
export function localDateFor(
  instant: Date,
  timeZone: string,
  dayStartHour = 0,
): LocalDate {
  const shifted = new Date(instant.getTime() - dayStartHour * 3_600_000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(shifted);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** الشهر والسنة الهجريان (تقويم أم القرى). يرجع null إذا لم يدعمه محرك JavaScript. */
export function hijriMonthYear(
  date: LocalDate,
): { month: number; year: number } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      timeZone: "UTC",
      month: "numeric",
      year: "numeric",
    }).formatToParts(new Date(toUtcMs(date) + DAY_MS / 2));
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const year = Number(parts.find((p) => p.type === "year")?.value);
    if (!Number.isFinite(month) || !Number.isFinite(year)) return null;
    return { month, year };
  } catch {
    return null;
  }
}
