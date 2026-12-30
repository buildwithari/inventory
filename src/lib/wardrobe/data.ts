import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CLOTHES_BUCKET, signedImageUrls } from "@/lib/images";
import { STUCK_AFTER_MS } from "./process";
import type { ClothingItem } from "./types";

const COLUMNS = "id, name, kind, colour, pattern, seasons, occasions, style, warmth, original_path, clean_path, use_original, status, updated_at";

// The image to show for an item: the clean one unless the user chose the original.
export const shownPath = (i: Pick<ClothingItem, "clean_path" | "original_path" | "use_original">) =>
  !i.use_original && i.clean_path ? i.clean_path : i.original_path;

export async function listClothes(supabase: SupabaseClient, which: "ready" | "tray"): Promise<ClothingItem[]> {
  if (which === "tray") {
    // Anything cut off mid-processing goes to Review with what it has.
    const cutoff = new Date(Date.now() - STUCK_AFTER_MS).toISOString();
    await supabase.from("clothing_items").update({ status: "review" }).eq("status", "processing").lt("updated_at", cutoff);
  }
  const q = supabase.from("clothing_items").select(COLUMNS);
  const { data, error } = await (which === "ready" ? q.eq("status", "ready") : q.neq("status", "ready")).order("created_at");
  if (error) throw error;
  return (data ?? []) as ClothingItem[];
}

export async function getClothingItem(supabase: SupabaseClient, id: string): Promise<ClothingItem | null> {
  const { data } = await supabase.from("clothing_items").select(COLUMNS).eq("id", id).maybeSingle();
  return (data as ClothingItem) ?? null;
}

export async function trayCount(supabase: SupabaseClient): Promise<number> {
  const { count } = await supabase.from("clothing_items").select("id", { count: "exact", head: true }).neq("status", "ready");
  return count ?? 0;
}

export function clothesUrls(supabase: SupabaseClient, paths: (string | null)[]) {
  return signedImageUrls(supabase, paths, CLOTHES_BUCKET);
}
