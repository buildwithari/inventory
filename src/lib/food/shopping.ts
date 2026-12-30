import { convert } from "./convert";
import { daysBetween } from "./dates";
import { findItem } from "./names";
import { scaledQty, type Recipe } from "./recipe";
import { totalQty } from "./stock";
import type { ItemWithBatches } from "./types";

// A recipe counts as "usual" if it was cooked in the last this-many days.
export const USUAL_RECIPE_DAYS = 30;

export type Need = { key: string; name: string; qty: number | null; unit: string | null; item_id: string | null; reason: string };

const round = (n: number) => Math.ceil(n * 100) / 100;

// What should be on the shopping list right now, and why.
export function shoppingNeeds(
  items: ItemWithBatches[],
  recipes: Pick<Recipe, "name" | "base_servings" | "last_cooked_at" | "recipe_ingredients">[],
  today: string,
): Need[] {
  const needs = new Map<string, Need>();

  for (const item of items) {
    const have = totalQty(item);
    const key = `item:${item.id}`;
    if (item.measure === "level") {
      if (item.always_have && have <= 0.3) {
        needs.set(key, { key, name: item.name, qty: null, unit: null, item_id: item.id, reason: have <= 0 ? "always have, and it's out" : "always have, and it's low" });
      }
    } else if (item.min_qty != null && have < item.min_qty) {
      needs.set(key, { key, name: item.name, qty: round(item.min_qty - have), unit: item.unit, item_id: item.id, reason: "below your minimum" });
    } else if (item.always_have && have <= 0) {
      needs.set(key, { key, name: item.name, qty: null, unit: item.unit, item_id: item.id, reason: "always have, and it's out" });
    }
  }

  const usual = recipes.filter((r) => r.last_cooked_at && daysBetween(r.last_cooked_at.slice(0, 10), today) <= USUAL_RECIPE_DAYS);
  for (const recipe of usual) {
    for (const ing of recipe.recipe_ingredients) {
      if (ing.optional) continue;
      const item = findItem(items, ing.name);
      const key = item ? `item:${item.id}` : `name:${ing.name.trim().toLowerCase()}`;
      if (needs.has(key)) continue;
      const have = item ? totalQty(item) : 0;
      const reason = `for ${recipe.name}`;
      if (!item || have <= 0) {
        needs.set(key, { key, name: item?.name ?? ing.name, qty: null, unit: item?.unit ?? null, item_id: item?.id ?? null, reason });
        continue;
      }
      if (item.measure === "level") continue;
      const want = scaledQty(ing, recipe.base_servings);
      const wantInItemUnit = want != null ? convert(want, ing.unit, item.unit) : null;
      if (wantInItemUnit != null && have + 1e-9 < wantInItemUnit) {
        needs.set(key, { key, name: item.name, qty: round(wantInItemUnit - have), unit: item.unit, item_id: item.id, reason });
      }
    }
  }
  return [...needs.values()];
}

export type ShoppingRow = { id: string; auto_key: string | null; checked: boolean; dismissed: boolean };

// How to bring stored automatic entries in line with current needs.
export function syncPlan(rows: ShoppingRow[], needs: Need[]): { add: Need[]; remove: string[] } {
  const wanted = new Set(needs.map((n) => n.key));
  const stored = new Set(rows.filter((r) => r.auto_key).map((r) => r.auto_key!));
  return {
    add: needs.filter((n) => !stored.has(n.key)),
    // Ticked rows stay: the user may be mid-shop.
    remove: rows.filter((r) => r.auto_key && !wanted.has(r.auto_key) && !r.checked).map((r) => r.id),
  };
}
