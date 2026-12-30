// Dates are plain YYYY-MM-DD strings in the user's own time zone.

export function todayIn(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86_400_000);
}

// "today", "tomorrow", "in 3 days", "2 days ago"
export function relativeDay(date: string, today: string): string {
  const n = daysBetween(today, date);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

// "15 Jan"
export function shortDate(date: string): string {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function describeUseBy(useBy: string, today: string): string {
  const n = daysBetween(today, useBy);
  if (n < -1) return `Use-by was ${-n} days ago`;
  if (n === -1) return "Use-by was yesterday";
  if (n === 0) return "Use today";
  if (n === 1) return "Use by tomorrow";
  if (n <= 7) return `Use within ${n} days`;
  return `Use by ${shortDate(useBy)}`;
}
