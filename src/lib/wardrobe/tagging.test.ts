import { describe, expect, it } from "vitest";
import { cleanTags } from "./tagging";

describe("cleanTags", () => {
  it("keeps good tags and fixes bad ones", () => {
    expect(cleanTags({ name: " Blue kurta ", kind: "top", colour: "blue", pattern: "embroidered", seasons: ["summer", "rainy"], occasions: ["work", "gym", "work"], style: "fem", warmth: "light" }))
      .toEqual({ name: "Blue kurta", kind: "top", colour: "blue", pattern: "embroidered", seasons: ["summer"], occasions: ["work"], style: "fem", warmth: "light" });
    expect(cleanTags({ name: "Thing", kind: "hat", style: "unisex", seasons: ["all", "winter"] }))
      .toEqual({ name: "Thing", kind: "top", colour: "", pattern: "", seasons: ["all"], occasions: [], style: "common", warmth: "medium" });
  });
  it("returns null when there's no clothing", () => {
    expect(cleanTags({ name: "" })).toBeNull();
    expect(cleanTags("nope")).toBeNull();
  });
});
