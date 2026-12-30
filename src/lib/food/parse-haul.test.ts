import { describe, expect, it } from "vitest";
import { hasAmount, parseHaul, parseLine } from "./parse-haul";

describe("parseHaul", () => {
  it("reads the example from the spec", () => {
    expect(parseHaul("6 eggs, 1 kg onions, 2 packets paneer")).toEqual([
      { name: "Eggs", qty: 6, unit: "pieces", measure: "count" },
      { name: "Onions", qty: 1, unit: "kg", measure: "count" },
      { name: "Paneer", qty: 2, unit: "packets", measure: "count" },
    ]);
  });

  it("splits on new lines, 'and' and semicolons", () => {
    expect(parseHaul("milk\ncurd and bread; tomatoes").map((l) => l.name)).toEqual(["Milk", "Curd", "Bread", "Tomatoes"]);
  });

  it("handles fractions and words", () => {
    expect(parseLine("half a packet butter")).toMatchObject({ name: "Butter", qty: 0.5, unit: "packets" });
    expect(parseLine("1/2 cup rice")).toMatchObject({ name: "Rice", qty: 0.5, unit: "cups" });
    expect(parseLine("1 1/2 kg atta")).toMatchObject({ name: "Atta", qty: 1.5, unit: "kg" });
    expect(parseLine("½ packet paneer")).toMatchObject({ qty: 0.5, unit: "packets" });
    expect(parseLine("two bunches coriander")).toMatchObject({ name: "Coriander", qty: 2, unit: "bunches" });
    expect(parseLine("a dozen eggs")).toMatchObject({ name: "Eggs", qty: 12, unit: "pieces" });
  });

  it("reads amounts written after the name", () => {
    expect(parseLine("paneer 2 packets")).toMatchObject({ name: "Paneer", qty: 2, unit: "packets" });
    expect(parseLine("milk x2")).toMatchObject({ name: "Milk", qty: 2 });
    expect(parseLine("eggs 6")).toMatchObject({ name: "Eggs", qty: 6 });
    expect(parseLine("chicken 500g")).toMatchObject({ name: "Chicken", qty: 500, unit: "g" });
  });

  it("uses Full/Half/Low for spices and oils", () => {
    expect(parseLine("turmeric")).toEqual({ name: "Turmeric", qty: 1, unit: "level", measure: "level" });
    expect(parseLine("mustard oil half")).toEqual({ name: "Mustard oil", qty: 0.5, unit: "level", measure: "level" });
    expect(parseLine("low garam masala")).toMatchObject({ name: "Garam masala", qty: 0.25, measure: "level" });
  });

  it("defaults to one piece and keeps multi-word names", () => {
    expect(parseLine("green chillies")).toEqual({ name: "Green chillies", qty: 1, unit: "pieces", measure: "count" });
    expect(parseLine("3 sweet potatoes")).toMatchObject({ name: "Sweet potatoes", qty: 3 });
    expect(parseLine("1 packet of frozen peas")).toMatchObject({ name: "Frozen peas", qty: 1, unit: "packets" });
  });

  it("ignores empty bits", () => {
    expect(parseHaul(" , ,\n")).toEqual([]);
  });
});

describe("hasAmount", () => {
  it("spots typed amounts", () => {
    expect(hasAmount("6 eggs")).toBe(true);
    expect(hasAmount("half a cabbage")).toBe(true);
    expect(hasAmount("dish soap")).toBe(false);
    expect(hasAmount("onions")).toBe(false);
  });
});
