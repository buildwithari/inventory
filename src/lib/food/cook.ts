import { convert } from "./convert";
import { scaledQty, type IngredientStock } from "./recipe";
import { totalQty } from "./stock";

// What the cook changed on the "Cooked it" screen, per ingredient line.
export type CookEdit = {
  amount?: number | null;     // in the recipe's unit; undefined = as the recipe says
  skip?: boolean;             // didn't use it at all
  take?: number | null;       // amount in the item's own unit, when it can't be converted
  level?: number | null;      // new Full/Half/Low level for spice-type items; undefined = leave alone
};

export type CookLine = { item_id: string; qty: number };

// Turn the screen into stock deductions, in each item's own unit.
export function cookLines(lines: IngredientStock[], servings: number, edits: Record<number, CookEdit>): CookLine[] {
  const out: CookLine[] = [];
  lines.forEach((line, i) => {
    const e = edits[i] ?? {};
    const item = line.item;
    if (e.skip || !item) return;
    const have = totalQty(item);
    if (have <= 0) return;

    if (item.measure === "level") {
      if (e.level == null) return;
      const qty = Math.max(have - e.level, 0);
      if (qty > 0) out.push({ item_id: item.id, qty });
      return;
    }

    const amount = e.amount !== undefined ? e.amount : scaledQty(line.ingredient, servings);
    const converted = amount != null ? convert(amount, line.ingredient.unit, item.unit) : null;
    const qty = converted ?? e.take ?? 0;
    if (qty > 0) out.push({ item_id: item.id, qty: Math.round(qty * 1000) / 1000 });
  });
  return out;
}

// Amounts that differ from the recipe, as new per-serving values, for "Save these to the recipe too?".
export function changedAmounts(lines: IngredientStock[], servings: number, edits: Record<number, CookEdit>): { index: number; qty_per_serving: number }[] {
  const out: { index: number; qty_per_serving: number }[] = [];
  lines.forEach((line, i) => {
    const e = edits[i];
    if (!e || e.skip || e.amount == null || e.amount <= 0) return;
    const original = scaledQty(line.ingredient, servings);
    if (original != null && Math.abs(original - e.amount) < 1e-6) return;
    out.push({ index: i, qty_per_serving: Math.round((e.amount / servings) * 10000) / 10000 });
  });
  return out;
}
