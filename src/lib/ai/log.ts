import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Every AI call is logged for the Settings counter and the daily image cap.
export async function logCall(supabase: SupabaseClient, kind: string, model: string, ok: boolean, isImage = false) {
  await supabase.from("ai_calls").insert({ kind, model, ok, is_image: isImage });
}
