/** Whole months from `start` to `end` (both yyyy-MM-dd text), without going through Date so no time zone can shift them. */
export function monthsBetween(start: string, end: string): number {
  const [y1, m1, d1] = start.split("-").map(Number) as [number, number, number];
  const [y2, m2, d2] = end.split("-").map(Number) as [number, number, number];
  const months = (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
  return Math.max(0, months);
}

/** Months as years with two decimals (42 months = 3.5). */
export const yearsFromMonths = (months: number) => Math.round((months / 12) * 100) / 100;

/** "3 yrs 6 mo" for 3.5 (the list and preview show experience this way). */
export function formatExperience(years: number | null | undefined): string {
  if (years === null || years === undefined) return "";
  const months = Math.round(years * 12);
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} yr${y === 1 ? "" : "s"}` : "", m ? `${m} mo` : ""].filter(Boolean).join(" ") || "0 yrs";
}
