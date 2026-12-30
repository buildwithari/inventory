import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Settings = {
  user_id: string;
  never_foods: string[];
  dislikes: string[];
  cuisines: string[];
  appliances: string[];
  outfit_mode: "fem" | "masc";
  city: string | null;
  reminder_time: string;
  reminder_enabled: boolean;
  daily_image_cap: number;
  updated_at: string;
};

// Returns the settings row, creating it with defaults on first use.
export async function getSettings(supabase: SupabaseClient, userId: string): Promise<Settings> {
  const existing = await supabase.from("settings").select("*").maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return existing.data as Settings;

  const created = await supabase.from("settings").insert({ user_id: userId }).select("*").single();
  if (!created.error) return created.data as Settings;
  // Another device created it at the same moment: read that one.
  if (created.error.code === "23505") {
    const again = await supabase.from("settings").select("*").single();
    if (again.error) throw again.error;
    return again.data as Settings;
  }
  throw created.error;
}

// "Beef, pork ,  " -> ["beef", "pork"]
export function parseList(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s, i, all) => all.findIndex((t) => t.toLowerCase() === s.toLowerCase()) === i);
}
