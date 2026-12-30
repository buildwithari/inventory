import "server-only";
import { cookies } from "next/headers";
import { todayIn } from "./food/dates";

export const TZ_COOKIE = "tz";

// Today's date in the user's time zone, which the browser saves in a cookie.
export async function getToday(): Promise<string> {
  const tz = (await cookies()).get(TZ_COOKIE)?.value;
  return todayIn(tz ? decodeURIComponent(tz) : "UTC");
}
