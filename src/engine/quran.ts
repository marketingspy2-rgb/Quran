/** عدد آيات كل سورة (رواية حفص، العد الكوفي). الفهرس 0 = الفاتحة. */
export const SURAH_AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111,
  110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83,
  182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96,
  29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31,
  50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5,
  8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

export const TOTAL_AYAHS = 6236;

const SURAH_OFFSETS: number[] = (() => {
  const offsets: number[] = [];
  let sum = 0;
  for (const n of SURAH_AYAH_COUNTS) {
    offsets.push(sum);
    sum += n;
  }
  return offsets;
})();

export function isValidAyah(surah: number, ayah: number): boolean {
  return (
    Number.isInteger(surah) &&
    Number.isInteger(ayah) &&
    surah >= 1 &&
    surah <= 114 &&
    ayah >= 1 &&
    ayah <= SURAH_AYAH_COUNTS[surah - 1]
  );
}

/** الفهرس العام للآية من 0 إلى 6235. */
export function globalAyahIndex(surah: number, ayah: number): number {
  return SURAH_OFFSETS[surah - 1] + ayah - 1;
}

export function surahRange(surah: number): { start: number; end: number } {
  const start = SURAH_OFFSETS[surah - 1];
  return { start, end: start + SURAH_AYAH_COUNTS[surah - 1] - 1 };
}
