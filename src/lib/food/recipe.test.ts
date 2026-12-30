import { describe, expect, it } from "vitest";
import { convert, kitchenRound } from "./convert";
import { checkIngredient, readiness, scaledQty, type RecipeIngredient } from "./recipe";
import type { ItemWithBatches } from "./types";

let n = 0;
function item(name: string, qty: number, unit = "pieces", extra: Partial<ItemWithBatches> = {}): ItemWithBatches {
  n++;
  return {
    id: String(n), name, aliases: [], measure: "count", unit, location: "fridge", min_qty: null, always_have: false, updated_at: "",
    batches: [{ id: `b${n}`, item_id: String(n), qty, bought_on: "2026-12-01", use_by: null, opened_on: null }],
    ...extra,
  };
}
const ing = (name: string, qty_per_serving: number | null, unit = "pieces", optional = false): RecipeIngredient => ({ name, qty_per_serving, unit, optional });

describe("convert", () => {
  it("converts within a family", () => {
    expect(convert(500, "g", "kg")).toBe(0.5);
    expect(convert(1, "cup", "ml")).toBe(240);
    expect(convert(3, "tsp", "tbsp")).toBe(1);
    expect(convert(1, "dozen", "pieces")).toBe(12);
    expect(convert(2, "packets", "packet")).toBe(2);
  });
  it("refuses across families", () => {
    expect(convert(1, "cups", "kg")).toBeNull();
    expect(convert(1, "pieces", "g")).toBeNull();
  });
  it("rounds to kitchen amounts", () => {
    expect(kitchenRound(0.333)).toBe(0.25);
    expect(kitchenRound(1.4)).toBe(1.5);
    expect(kitchenRound(3.3)).toBe(3.5);
    expect(kitchenRound(123.4)).toBe(123);
  });
});

describe("recipes against stock", () => {
  const stock = [
    item("Rice", 2, "kg"),
    item("Tomatoes", 1),
    item("Curd", 1, "cups", { aliases: ["yogurt"] }),
    item("Turmeric", 0.5, "level", { measure: "level" }),
    item("Paneer", 0, "packets"),
  ];

  it("scales per serving", () => {
    expect(scaledQty(ing("Rice", 0.5, "cups"), 2)).toBe(1);
    expect(scaledQty(ing("Salt", null), 4)).toBeNull();
  });

  it("works out what to take, in the item's unit", () => {
    expect(checkIngredient(ing("Rice", 150, "g"), stock, 2)).toMatchObject({ status: "ok", take: 0.3 });
    expect(checkIngredient(ing("Yogurt", 120, "ml"), stock, 1)).toMatchObject({ status: "ok", take: 0.5 });
  });

  it("flags short and missing", () => {
    expect(checkIngredient(ing("Tomato", 1), stock, 2).status).toBe("short");
    expect(checkIngredient(ing("Paneer", 0.5, "packets"), stock, 2).status).toBe("missing");
    expect(checkIngredient(ing("Okra", 100, "g"), stock, 2).status).toBe("missing");
  });

  it("leaves spices and unconvertible amounts to the user", () => {
    expect(checkIngredient(ing("Turmeric", 0.5, "tsp"), stock, 2)).toMatchObject({ status: "ok", take: 0 });
    expect(checkIngredient(ing("Rice", 0.5, "cups"), stock, 2)).toMatchObject({ status: "ok", take: null });
  });

  it("is ready unless a required ingredient is missing or short", () => {
    const dal = { recipe_ingredients: [ing("Rice", 100, "g"), ing("Turmeric", 0.25, "tsp"), ing("Coriander", 0.1, "bunches", true)] };
    expect(readiness(dal, stock, 2)).toMatchObject({ ready: true, missing: [], short: [] });
    const paneer = { recipe_ingredients: [ing("Paneer", 0.5, "packets"), ing("Tomatoes", 1)] };
    expect(readiness(paneer, stock, 2)).toMatchObject({ ready: false, missing: ["Paneer"], short: ["Tomatoes"] });
  });
});
