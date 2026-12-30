import { describe, expect, it } from "vitest";
import { cleanIdeas, ideasPrompt } from "./ideas";
import type { ItemWithBatches } from "./types";

const idea = (name: string, ingredients: string[], extra: object = {}) => ({
  name, cuisine: "Indian", meal_types: ["dinner"], minutes: 25, servings: 2,
  ingredients: ingredients.map((n) => ({ name: n, amount: 1, unit: "cups" })), steps: ["Cook it"], ...extra,
});
const PREFS = { neverFoods: ["beef", "pork"], dislikes: ["salads"], existing: ["Dal tadka"] };

describe("cleanIdeas", () => {
  it("keeps good ideas and drops never foods, dislikes, repeats and broken ones", () => {
    const out = cleanIdeas({ ideas: [
      idea("Paneer bhurji", ["Paneer", "Onion"]),
      idea("Keema matar", ["Minced pork", "Peas"]),
      idea("Beef curry", ["Onion"]),
      idea("Cucumber salads", ["Cucumber"]),
      idea("dal tadka", ["Toor dal"]),
      idea("Mystery", [], { steps: ["?"] }),
      idea("Paneer Bhurji", ["Paneer"]),
      { name: 42 },
    ] }, PREFS);
    expect(out.map((d) => d.name)).toEqual(["Paneer bhurji"]);
    expect(out[0].ingredients[0]).toEqual({ name: "Paneer", amount: 1, unit: "cups", optional: false });
  });
  it("drops ideas needing an appliance the cook doesn't have", () => {
    const out = cleanIdeas({ ideas: [
      idea("Air fried bhindi", ["Bhindi"], { steps: ["Air fry for 12 minutes."] }),
      idea("Bhindi masala", ["Bhindi"], { steps: ["Fry in a kadai."] }),
    ] }, { ...PREFS, appliances: ["stove"] });
    expect(out.map((d) => d.name)).toEqual(["Bhindi masala"]);
  });
  it("returns nothing for junk", () => {
    expect(cleanIdeas(null, PREFS)).toEqual([]);
    expect(cleanIdeas({ ideas: "no" }, PREFS)).toEqual([]);
  });
});

describe("ideasPrompt", () => {
  it("lists stock with use-soon marks and the cook's preferences", () => {
    const items: ItemWithBatches[] = [
      { id: "1", name: "Paneer", aliases: [], measure: "count", unit: "packets", location: "fridge", min_qty: null, always_have: false, updated_at: "",
        batches: [{ id: "b", item_id: "1", qty: 1, bought_on: "2026-12-28", use_by: "2026-12-31", opened_on: null }] },
      { id: "2", name: "Rice", aliases: [], measure: "count", unit: "kg", location: "shelf", min_qty: null, always_have: false, updated_at: "", batches: [] },
    ];
    const text = ideasPrompt({ items, today: "2026-12-30", cuisines: ["Indian", "Thai"], ...PREFS });
    expect(text).toContain("Cuisines: Indian, Thai");
    expect(text).toContain("Never: beef, pork");
    expect(text).toContain("- Paneer: 1 packet (use soon)");
    expect(text).not.toContain("Rice");
  });
});
