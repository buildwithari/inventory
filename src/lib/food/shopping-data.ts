import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Recipe } from "./recipe";
import { shoppingNeeds, syncPlan } from "./shopping";
import type { ItemWithBatches } from "./types";

export type ShoppingItem = {
  id: string;
  name: string;
  qty: number | null;
  unit: string | null;
  item_id: string | null;
  auto_key: string | null;
  reason: string | null;
  checked: boolean;
  dismissed: boolean;
  updated_at: string;
};

const FIELDS = "id, name, qty, unit, item_id, auto_key, reason, checked, dismissed, updated_at";

// Bring automatic entries up to date with the pantry, then return the list.
export async function syncAndListShopping(
  supabase: SupabaseClient,
  items: ItemWithBatches[],
  recipes: Recipe[],
  today: string,
): Promise<ShoppingItem[]> {
  const { data, error } = await supabase.from("shopping_items").select(FIELDS).order("created_at");
  if (error) throw error;
  const rows = (data ?? []) as ShoppingItem[];
  const { add, remove } = syncPlan(rows, shoppingNeeds(items, recipes, today));

  if (remove.length) await supabase.from("shopping_items").delete().in("id", remove);
  if (add.length) {
    // ignoreDuplicates: another device may have added the same need a moment ago.
    await supabase.from("shopping_items").upsert(
      add.map((n) => ({ name: n.name, qty: n.qty, unit: n.unit, item_id: n.item_id, auto_key: n.key, reason: n.reason })),
      { onConflict: "user_id,auto_key", ignoreDuplicates: true },
    );
  }
  if (!remove.length && !add.length) return rows.filter((r) => !r.dismissed);

  const { data: fresh, error: e2 } = await supabase.from("shopping_items").select(FIELDS).order("created_at");
  if (e2) throw e2;
  return ((fresh ?? []) as ShoppingItem[]).filter((r) => !r.dismissed);
}
