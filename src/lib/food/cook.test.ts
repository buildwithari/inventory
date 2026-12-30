import { describe, expect, it } from "vitest";
import { changedAmounts, cookLines } from "./cook";
import { readiness, type RecipeIngredient } from "./recipe";
import type { ItemWithBatches } from "./types";

const item = (id: string, qty: number, unit: string, extra: Partial<ItemWithBatches> = {}): ItemWithBatches => ({
  id, name: id, aliases: [], measure: "count", unit, location: "fridge", min_qty: null, always_have: false, updated_at: "",
  batches: [{ id: `b-${id}`, item_id: id, qty, bought_on: "2026-12-01", use_by: null, opened_on: null }], ...extra,
});
const ing = (name: string, q: number | null, unit: string, optional = false): RecipeIngredient => ({ name, qty_per_serving: q, unit, optional });

const items = [item("Rice", 2, "kg"), item("Tomato", 5, "pieces"), item("Turmeric", 1, "level", { measure: "level" }), item("Ghee", 1, "jars")];
const recipe = { recipe_ingredients: [ing("Rice", 75, "g"), ing("Tomato", 1, "pieces"), ing("Turmeric", 0.25, "tsp"), ing("Ghee", 1, "tsp"), ing("Coriander", 0.1, "bunches", true)] };
const lines = readiness(recipe, items, 2).lines;

describe("cookLines", () => {
  it("cooking for 2 deducts the scaled amounts in each item's unit", () => {
    expect(cookLines(lines, 2, {})).toEqual([
      { item_id: "Rice", qty: 0.15 },
      { item_id: "Tomato", qty: 2 },
    ]);
  });
  it("applies inline changes: 1 large tomato, skipped rice, lower turmeric, manual ghee", () => {
    expect(cookLines(lines, 2, { 0: { skip: true }, 1: { amount: 1 }, 2: { level: 0.5 }, 3: { take: 0.25 } })).toEqual([
      { item_id: "Tomato", qty: 1 },
      { item_id: "Turmeric", qty: 0.5 },
      { item_id: "Ghee", qty: 0.25 },
    ]);
  });
});

describe("changedAmounts", () => {
  it("lists only real changes, per serving", () => {
    expect(changedAmounts(lines, 2, { 0: { skip: true }, 1: { amount: 1 }, 3: { take: 0.25 } })).toEqual([{ index: 1, qty_per_serving: 0.5 }]);
    expect(changedAmounts(lines, 2, { 1: { amount: 2 } })).toEqual([]);
  });
});
