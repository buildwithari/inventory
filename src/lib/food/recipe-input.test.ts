import { describe, expect, it } from "vitest";
import { cleanRecipe, neverFoodsIn, type RecipeDraft } from "./recipe-input";

const draft = (extra: Partial<RecipeDraft> = {}): RecipeDraft => ({
  name: "  Dal tadka ", cuisine: "", meal_types: ["lunch", "brunch"], minutes: "30", servings: "2", needs_soaking: false,
  steps: ["Boil dal", " ", "Temper"],
  ingredients: [
    { name: "Toor dal", amount: "120", unit: "grams", optional: false },
    { name: "Salt", amount: "", unit: "pinch", optional: false },
    { name: "", amount: 1, unit: "", optional: false },
    { name: "Coriander", amount: 0.25, unit: "bunch", optional: true },
  ],
  ...extra,
});

describe("cleanRecipe", () => {
  it("tidies a draft and stores amounts per serving", () => {
    const r = cleanRecipe(draft());
    expect(r).toEqual({
      recipe: { name: "Dal tadka", cuisine: "Indian", meal_types: ["lunch"], minutes: 30, base_servings: 2, steps: ["Boil dal", "Temper"], needs_soaking: false },
      ingredients: [
        { name: "Toor dal", qty_per_serving: 60, unit: "g", optional: false },
        { name: "Salt", qty_per_serving: null, unit: "pinches", optional: false },
        { name: "Coriander", qty_per_serving: 0.125, unit: "bunches", optional: true },
      ],
    });
  });
  it("needs a name, sane servings and an ingredient", () => {
    expect(cleanRecipe(draft({ name: " " }))).toEqual({ error: "Please give the recipe a name." });
    expect(cleanRecipe(draft({ servings: 0 }))).toHaveProperty("error");
    expect(cleanRecipe(draft({ ingredients: [] }))).toEqual({ error: "Add at least one ingredient." });
  });
});

describe("neverFoodsIn", () => {
  it("finds never foods as whole words", () => {
    expect(neverFoodsIn(["Pork belly", "Rice"], ["beef", "pork"])).toEqual(["pork"]);
    expect(neverFoodsIn(["Minced beef"], ["beef", "pork"])).toEqual(["beef"]);
    expect(neverFoodsIn(["Beefsteak tomato", "Porkless sausage"], ["beef", "pork"])).toEqual([]);
    expect(neverFoodsIn(["Paneer"], ["beef", "pork"])).toEqual([]);
  });
});
