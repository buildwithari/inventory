import { describe, expect, it } from "vitest";
import { appliancesNeeded, missingAppliances } from "./appliances";

const needs = (name: string, ...steps: string[]) => appliancesNeeded({ name, steps });

describe("appliancesNeeded", () => {
  it("reads appliances from the name and steps", () => {
    expect(needs("Air fryer samosa", "Brush with oil.")).toEqual(["air fryer"]);
    expect(needs("Dal", "Pressure cook for 3 whistles.", "Temper in a pan.")).toEqual(["pressure cooker", "stove"]);
    expect(needs("Banana cake", "Preheat to 180C and bake 30 minutes.")).toEqual(["oven"]);
    expect(needs("Mug cake", "Cook in a microwave oven for 90 seconds.")).toEqual(["microwave"]);
    expect(needs("Green chutney", "Blend everything until smooth.")).toEqual(["mixer grinder"]);
  });
  it("doesn't read pan words as appliances", () => {
    expect(needs("Jeera rice", "Toast the jeera in ghee.", "Dry roast the rice, then boil.")).toEqual(["stove"]);
  });
});

describe("missingAppliances", () => {
  it("lists what the cook doesn't have, with blender and mixer grinder interchangeable", () => {
    expect(missingAppliances(["air fryer", "stove"], ["stove", "pressure cooker"])).toEqual(["air fryer"]);
    expect(missingAppliances(["mixer grinder"], ["blender"])).toEqual([]);
    expect(missingAppliances(["blender"], ["Mixer Grinder"])).toEqual([]);
  });
});
