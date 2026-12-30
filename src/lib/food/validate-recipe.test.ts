import { describe, expect, it } from "vitest";
import { draftFromAI } from "./validate-recipe";

describe("draftFromAI", () => {
  it("keeps good fields and drops bad ones", () => {
    expect(
      draftFromAI({
        name: "Poha", cuisine: "Indian", meal_types: ["breakfast", "brunch"], minutes: 20, servings: 2, needs_soaking: false,
        steps: ["Rinse poha", "", 5], ingredients: [{ name: "Poha", amount: 1, unit: "cups" }, { name: "Salt" }, { amount: 2 }, { name: "Peanuts", amount: -1, unit: "tbsp", optional: true }],
      }),
    ).toEqual({
      name: "Poha", cuisine: "Indian", meal_types: ["breakfast"], minutes: 20, servings: 2, needs_soaking: false,
      steps: ["Rinse poha"],
      ingredients: [
        { name: "Poha", amount: 1, unit: "cups", optional: false },
        { name: "Salt", amount: "", unit: "", optional: false },
        { name: "Peanuts", amount: "", unit: "", optional: true },
      ],
    });
  });
  it("rejects junk", () => {
    expect(draftFromAI("nope")).toBeNull();
    expect(draftFromAI({ steps: ["x"] })).toBeNull();
  });
});
