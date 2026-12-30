import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listItems } from "./data";
import { findItem } from "./names";
import { defaultUseBy } from "./shelf-life";
import { LOCATIONS, type FoodItem, type Location } from "./types";
import { normalizeUnit } from "./units";

export type HaulLine = { name: string; qty: number; unit: string; measure: "count" | "level"; location: Location; useBy: string | null };

// Add bought food to the pantry as one Undo group, creating items that don't exist yet.
export async function addToPantry(
  supabase: SupabaseClient,
  lines: HaulLine[],
  bought: string,
): Promise<{ group: string; saved: number; failed: string[] }> {
  const items = await listItems(supabase);
  const group = crypto.randomUUID();
  const failed: string[] = [];

  for (const line of lines) {
    const measure = line.measure === "level" ? "level" : "count";
    const location = LOCATIONS.includes(line.location) ? line.location : "fridge";
    let item: { id: string; name: string; aliases: string[]; location: Location } | undefined = findItem(items, line.name);

    if (!item) {
      const { data, error } = await supabase
        .from("food_items")
        .insert({
          name: line.name,
          measure,
          unit: measure === "level" ? "level" : (normalizeUnit(line.unit) ?? (line.unit.trim() || "pieces")),
          location,
        })
        .select("id, name, aliases, location, measure, unit, min_qty, always_have, updated_at")
        .single();
      if (error || !data) { failed.push(line.name); continue; }
      const created = { ...(data as FoodItem), batches: [] };
      items.push(created); // so a repeat of the same name later adds to it
      item = created;
    }

    const useBy = line.useBy && /^\d{4}-\d{2}-\d{2}$/.test(line.useBy) ? line.useBy : defaultUseBy(item.name, item.location, bought);
    const { error } = await supabase.rpc("add_stock", { p_item: item.id, p_qty: line.qty, p_bought_on: bought, p_use_by: useBy, p_group: group });
    if (error) failed.push(line.name);
  }
  return { group, saved: lines.length - failed.length, failed };
}
