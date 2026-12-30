import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ItemWithBatches } from "./types";

const ITEM_FIELDS = "id, name, aliases, measure, unit, location, min_qty, always_have, updated_at, batches(id, item_id, qty, bought_on, use_by, opened_on)";

export async function listItems(supabase: SupabaseClient): Promise<ItemWithBatches[]> {
  const { data, error } = await supabase.from("food_items").select(ITEM_FIELDS).order("name");
  if (error) throw error;
  return (data ?? []) as unknown as ItemWithBatches[];
}

export async function getItem(supabase: SupabaseClient, id: string): Promise<ItemWithBatches | null> {
  const { data, error } = await supabase.from("food_items").select(ITEM_FIELDS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as ItemWithBatches | null;
}
