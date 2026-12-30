import "server-only";
import { cookies } from "next/headers";
import { todayIn } from "./food/dates";

export const TZ_COOKIE = "tz";

// Today's date in the user's time zone, which the browser saves in a cookie.
export async function getToday(): Promise<string> {
  const tz = (await cookies()).get(TZ_COOKIE)?.value;
  return todayIn(tz ? decodeURIComponent(tz) : "UTC");
}

// The hour (0-23) and a friendly date in the user's time zone.
export async function getLocalTime(): Promise<{ hour: number; dateLabel: string }> {
  const raw = (await cookies()).get(TZ_COOKIE)?.value;
  const timeZone = raw ? decodeURIComponent(raw) : "UTC";
  const now = new Date();
  try {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now));
    const dateLabel = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "long", day: "numeric", month: "long" }).format(now);
    return { hour, dateLabel };
  } catch {
    return { hour: now.getUTCHours(), dateLabel: "" };
  }
}
