import { describe, expect, it } from "vitest";
import { parseRecipeText } from "./parse-recipe";

const DAL = `Dal Tadka
Serves 2 · 30 minutes

Ingredients
- 1/2 cup toor dal
- 1 onion, finely chopped
- 2 tomatoes
- 1/2 tsp turmeric
- Salt to taste
- Coriander leaves (optional)

Method
1. Rinse the dal and pressure cook with turmeric for 3 whistles.
2. Heat ghee, add cumin, then onion and tomato.
3. Pour over the dal and simmer for 5 minutes.`;

describe("parseRecipeText", () => {
  it("reads a typical pasted recipe", () => {
    const d = parseRecipeText(DAL);
    expect(d.name).toBe("Dal Tadka");
    expect(d.servings).toBe(2);
    expect(d.minutes).toBe(30);
    expect(d.ingredients).toEqual([
      { name: "Toor dal", amount: 0.5, unit: "cups", optional: false },
      { name: "Onion", amount: 1, unit: "pieces", optional: false },
      { name: "Tomatoes", amount: 2, unit: "pieces", optional: false },
      { name: "Turmeric", amount: 0.5, unit: "tsp", optional: false },
      { name: "Salt", amount: "", unit: "", optional: false },
      { name: "Coriander leaves", amount: "", unit: "", optional: true },
    ]);
    expect(d.steps).toHaveLength(3);
    expect(d.steps[0]).toMatch(/^Rinse the dal/);
  });

  it("guesses sections when there are no headings, and spots soaking", () => {
    const d = parseRecipeText("Rajma\n1 cup rajma\n2 tomatoes\nSoak the rajma overnight and pressure cook.\nCook with masala until thick.");
    expect(d.name).toBe("Rajma");
    expect(d.ingredients.map((i) => i.name)).toEqual(["Rajma", "Tomatoes"]);
    expect(d.steps).toHaveLength(2);
    expect(d.needs_soaking).toBe(true);
  });
});
