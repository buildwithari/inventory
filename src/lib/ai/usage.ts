import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// AI calls in the last day and the last 30 days.
export async function aiCallCounts(supabase: SupabaseClient): Promise<{ day: number; month: number }> {
  const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const count = async (days: number) =>
    (await supabase.from("ai_calls").select("id", { count: "exact", head: true }).gte("created_at", since(days))).count ?? 0;
  const [day, month] = await Promise.all([count(1), count(30)]);
  return { day, month };
}
