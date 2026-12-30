import { describe, expect, it } from "vitest";
import type { Recipe, RecipeIngredient } from "./recipe";
import { defaultMeal, suggest } from "./suggest";
import type { ItemWithBatches } from "./types";

const item = (id: string, qty: number, unit: string, use_by: string | null = null): ItemWithBatches => ({
  id, name: id, aliases: [], measure: "count", unit, location: "fridge", min_qty: null, always_have: false, updated_at: "",
  batches: [{ id: `b-${id}`, item_id: id, qty, bought_on: "2026-12-01", use_by, opened_on: null }],
});
const ing = (name: string, q: number | null, unit: string): RecipeIngredient => ({ name, qty_per_serving: q, unit, optional: false });
const recipe = (id: string, ings: RecipeIngredient[], extra: Partial<Recipe> = {}): Recipe => ({
  id, name: id, cuisine: "Indian", meal_types: ["dinner"], minutes: 30, base_servings: 2, steps: [], needs_soaking: false,
  image_path: null, parent_id: null, is_new: false, last_cooked_at: "2026-12-29T10:00:00Z", updated_at: "", recipe_ingredients: ings, ...extra,
});
const PROFILE = { never_foods: ["beef", "pork"], dislikes: ["salads"], cuisines: ["Indian"] };
const TODAY = "2026-12-30";

const items = [item("Paneer", 2, "packets", "2026-12-31"), item("Rice", 2, "kg"), item("Spinach", 1, "bunches", "2027-01-10")];
const names = (s: ReturnType<typeof suggest>) => s.map((x) => x.recipe.name);

describe("defaultMeal", () => {
  it("follows the time of day", () => {
    expect([7, 13, 17, 20].map(defaultMeal)).toEqual(["breakfast", "lunch", "snack", "dinner"]);
  });
});

describe("suggest", () => {
  const recipes = [
    recipe("Jeera rice", [ing("Rice", 75, "g")]),
    recipe("Palak paneer", [ing("Paneer", 0.5, "packets"), ing("Spinach", 0.5, "bunches")]),
    recipe("Pork vindaloo", [ing("Pork", 150, "g")]),
    recipe("Green salads", [ing("Spinach", 0.2, "bunches")]),
    recipe("Rajma", [ing("Rajma", 80, "g")], { last_cooked_at: null }),
    recipe("Poha", [ing("Rice", 50, "g")], { meal_types: ["breakfast"] }),
    recipe("Dal makhani", [ing("Rice", 50, "g")], { minutes: 90 }),
  ];

  it("puts dishes using soon-to-expire food first, drops never foods, and puts dislikes last", () => {
    const s = suggest(recipes, items, PROFILE, { meal: "dinner", under30: false, today: TODAY });
    expect(names(s)).toEqual(["Palak paneer", "Dal makhani", "Jeera rice", "Rajma", "Green salads"]);
    expect(s[0].useSoon).toEqual(["Paneer"]);
    expect(names(s)).not.toContain("Pork vindaloo");
  });

  it("filters by meal and by Under 30 minutes", () => {
    expect(names(suggest(recipes, items, PROFILE, { meal: "breakfast", under30: false, today: TODAY }))).toEqual(["Poha"]);
    expect(names(suggest(recipes, items, PROFILE, { meal: "dinner", under30: true, today: TODAY }))).not.toContain("Dal makhani");
  });

  it("leaves out dishes needing an appliance the cook doesn't have", () => {
    const airFried = recipe("Air fryer paneer tikka", [ing("Paneer", 0.5, "packets")], { steps: ["Air fry at 180C for 12 minutes."] });
    const pan = recipe("Paneer tikka", [ing("Paneer", 0.5, "packets")], { steps: ["Cook on a tawa."] });
    const kitchen = { ...PROFILE, appliances: ["stove", "pressure cooker"] };
    expect(names(suggest([airFried, pan], items, kitchen, { meal: "dinner", under30: false, today: TODAY }))).toEqual(["Paneer tikka"]);
  });

  it("never suggests anything with a never food, in any ingredient", () => {
    const sneaky = recipe("Mixed fried rice", [ing("Rice", 75, "g"), ing("Minced beef", 100, "g")]);
    expect(names(suggest([sneaky], items, PROFILE, { meal: "dinner", under30: false, today: TODAY }))).toEqual([]);
  });
});
