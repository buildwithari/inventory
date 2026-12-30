import { describe, expect, it } from "vitest";
import type { RecipeIngredient } from "./recipe";
import { shoppingNeeds, syncPlan } from "./shopping";
import type { ItemWithBatches } from "./types";

const item = (id: string, qty: number, unit: string, extra: Partial<ItemWithBatches> = {}): ItemWithBatches => ({
  id, name: id, aliases: [], measure: "count", unit, location: "fridge", min_qty: null, always_have: false, updated_at: "",
  batches: qty ? [{ id: `b-${id}`, item_id: id, qty, bought_on: "2026-12-01", use_by: null, opened_on: null }] : [], ...extra,
});
const ing = (name: string, q: number | null, unit: string, optional = false): RecipeIngredient => ({ name, qty_per_serving: q, unit, optional });
const TODAY = "2026-12-30";

describe("shoppingNeeds", () => {
  it("adds items below minimum, and always-have items that are out or low", () => {
    const needs = shoppingNeeds(
      [
        item("Eggs", 2, "pieces", { min_qty: 6 }),
        item("Milk", 0, "litres", { always_have: true }),
        item("Ghee", 0.25, "level", { measure: "level", always_have: true }),
        item("Salt", 0.25, "level", { measure: "level" }),
        item("Rice", 3, "kg", { min_qty: 1 }),
      ],
      [], TODAY,
    );
    expect(needs).toEqual([
      { key: "item:Eggs", name: "Eggs", qty: 4, unit: "pieces", item_id: "Eggs", reason: "below your minimum" },
      { key: "item:Milk", name: "Milk", qty: null, unit: "litres", item_id: "Milk", reason: "always have, and it's out" },
      { key: "item:Ghee", name: "Ghee", qty: null, unit: null, item_id: "Ghee", reason: "always have, and it's low" },
    ]);
  });

  it("adds what usual recipes are short of, ignoring optional ones and old recipes", () => {
    const items = [item("Toor dal", 0.05, "kg"), item("Tomatoes", 5, "pieces")];
    const dal = { name: "Dal", base_servings: 2, last_cooked_at: "2026-12-20T10:00:00Z", recipe_ingredients: [ing("Toor dal", 60, "g"), ing("Tomatoes", 1, "pieces"), ing("Hing", 1, "pinches"), ing("Coriander", 0.1, "bunches", true)] };
    const old = { name: "Rajma", base_servings: 2, last_cooked_at: "2026-10-01T10:00:00Z", recipe_ingredients: [ing("Rajma", 80, "g")] };
    const never = { name: "Poha", base_servings: 2, last_cooked_at: null, recipe_ingredients: [ing("Poha", 1, "cups")] };
    expect(shoppingNeeds(items, [dal, old, never], TODAY)).toEqual([
      { key: "item:Toor dal", name: "Toor dal", qty: 0.07, unit: "kg", item_id: "Toor dal", reason: "for Dal" },
      { key: "name:hing", name: "Hing", qty: null, unit: null, item_id: null, reason: "for Dal" },
    ]);
  });
});

describe("syncPlan", () => {
  it("adds new needs and removes stale unticked automatic rows, never manual or dismissed-but-needed ones", () => {
    const rows = [
      { id: "1", auto_key: "item:Eggs", checked: false, dismissed: true },
      { id: "2", auto_key: "item:Old", checked: false, dismissed: false },
      { id: "3", auto_key: "item:Ticked", checked: true, dismissed: false },
      { id: "4", auto_key: null, checked: false, dismissed: false },
    ];
    const needs = [
      { key: "item:Eggs", name: "Eggs", qty: 4, unit: "pieces", item_id: "Eggs", reason: "" },
      { key: "item:Milk", name: "Milk", qty: null, unit: null, item_id: "Milk", reason: "" },
    ];
    const plan = syncPlan(rows, needs);
    expect(plan.add.map((n) => n.key)).toEqual(["item:Milk"]);
    expect(plan.remove).toEqual(["2"]);
  });
});
