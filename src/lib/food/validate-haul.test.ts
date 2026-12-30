import { describe, expect, it } from "vitest";
import { validateHaulLines } from "./validate-haul";

describe("validateHaulLines", () => {
  it("keeps good lines and normalizes units", () => {
    expect(
      validateHaulLines({
        items: [
          { name: "eggs", quantity: 6, unit: "pcs", measure: "count" },
          { name: "Turmeric", measure: "level", level: "half" },
        ],
      }),
    ).toEqual([
      { name: "Eggs", qty: 6, unit: "pieces", measure: "count" },
      { name: "Turmeric", qty: 0.5, unit: "level", measure: "level" },
    ]);
  });
  it("drops or fixes bad lines", () => {
    expect(validateHaulLines({ items: [{ name: "" }, null, { name: "Milk", quantity: -3 }, { name: "Rice", quantity: 1e9 }] })).toEqual([
      { name: "Milk", qty: 1, unit: "pieces", measure: "count" },
      { name: "Rice", qty: 1, unit: "pieces", measure: "count" },
    ]);
  });
  it("rejects the wrong shape", () => {
    expect(validateHaulLines("nope")).toBeNull();
    expect(validateHaulLines({ items: "x" })).toBeNull();
  });
});
