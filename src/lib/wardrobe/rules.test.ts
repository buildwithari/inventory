import { describe, expect, it } from "vitest";
import { allowedInMode, checkOutfit, isComplete } from "./rules";
import type { ClothingItem } from "./types";

const item = (id: string, kind: ClothingItem["kind"], style: ClothingItem["style"] = "common", status: ClothingItem["status"] = "ready"): ClothingItem => ({
  id, name: id, kind, colour: "", pattern: "", seasons: ["all"], occasions: [], style, warmth: "medium",
  original_path: "", clean_path: null, use_original: false, status, updated_at: "",
});
const all = [item("tee", "top"), item("blouse", "top", "fem"), item("shirt", "top", "masc"), item("jeans", "bottom"), item("skirt", "bottom", "fem"),
  item("dress", "one-piece", "fem"), item("jacket", "layer"), item("shrug", "layer", "fem"), item("new", "top", "common", "review")];
const byId = new Map(all.map((i) => [i.id, i]));

describe("allowedInMode", () => {
  it("lets fem use everything and keeps fem items out of masc", () => {
    expect(all.filter((i) => allowedInMode(i, "fem")).length).toBe(all.length);
    expect(all.filter((i) => !allowedInMode(i, "masc")).map((i) => i.id)).toEqual(["blouse", "skirt", "dress", "shrug"]);
  });
});

describe("isComplete", () => {
  it("needs a top and bottom, or one one-piece, plus at most one layer", () => {
    expect(isComplete([item("a", "top"), item("b", "bottom")])).toBe(true);
    expect(isComplete([item("a", "one-piece"), item("b", "layer")])).toBe(true);
    expect(isComplete([item("a", "top")])).toBe(false);
    expect(isComplete([item("a", "one-piece"), item("b", "bottom")])).toBe(false);
    expect(isComplete([item("a", "top"), item("b", "bottom"), item("c", "layer"), item("d", "layer")])).toBe(false);
  });
});

describe("checkOutfit", () => {
  it("never lets a masc outfit include a fem item", () => {
    expect(checkOutfit(["shirt", "jeans", "jacket"], byId, { mode: "masc" })?.map((i) => i.id)).toEqual(["shirt", "jeans", "jacket"]);
    expect(checkOutfit(["shirt", "skirt"], byId, { mode: "masc" })).toBeNull();
    expect(checkOutfit(["tee", "jeans", "shrug"], byId, { mode: "masc" })).toBeNull();
    expect(checkOutfit(["dress"], byId, { mode: "masc" })).toBeNull();
    expect(checkOutfit(["shirt", "skirt"], byId, { mode: "fem" })).not.toBeNull();
  });
  it("drops unknown, unreviewed or hidden items, and can require one item", () => {
    expect(checkOutfit(["tee", "ghost"], byId, { mode: "fem" })).toBeNull();
    expect(checkOutfit(["new", "jeans"], byId, { mode: "fem" })).toBeNull();
    expect(checkOutfit(["tee", "jeans"], byId, { mode: "fem", hidden: new Set(["jeans"]) })).toBeNull();
    expect(checkOutfit(["tee", "jeans"], byId, { mode: "fem", mustInclude: "skirt" })).toBeNull();
    expect(checkOutfit(["jeans", "tee", "tee"], byId, { mode: "fem" })?.map((i) => i.id)).toEqual(["tee", "jeans"]);
  });
});
