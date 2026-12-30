import { describe, expect, it } from "vitest";
import { flags, nextUseBy, sortForList, totalQty } from "./stock";
import type { Batch, ItemWithBatches } from "./types";

const today = "2026-12-30";
let n = 0;
function item(name: string, batches: Partial<Batch>[], extra: Partial<ItemWithBatches> = {}): ItemWithBatches {
  return {
    id: String(++n), name, aliases: [], measure: "count", unit: "pieces", location: "fridge",
    min_qty: null, always_have: false, updated_at: "",
    batches: batches.map((b, i) => ({ id: `${n}-${i}`, item_id: String(n), qty: 1, bought_on: today, use_by: null, opened_on: null, ...b })),
    ...extra,
  };
}

describe("stock", () => {
  it("sums batches and ignores empty ones for use-by", () => {
    const eggs = item("Eggs", [{ qty: 0, use_by: "2026-12-29" }, { qty: 6, use_by: "2027-01-10" }]);
    expect(totalQty(eggs)).toBe(6);
    expect(nextUseBy(eggs)).toBe("2027-01-10");
  });
  it("flags out, expired, use soon and low", () => {
    expect(flags(item("A", [{ qty: 0 }]), today)).toEqual(["out"]);
    expect(flags(item("B", [{ use_by: "2026-12-29" }]), today)).toEqual(["expired"]);
    expect(flags(item("C", [{ use_by: "2027-01-01" }]), today)).toEqual(["use-soon"]);
    expect(flags(item("D", [{ qty: 1 }], { min_qty: 2 }), today)).toEqual(["low"]);
    expect(flags(item("Oil", [{ qty: 0.25 }], { measure: "level", always_have: true }), today)).toEqual(["low"]);
    expect(flags(item("E", [{ use_by: "2027-02-01" }]), today)).toEqual([]);
  });
  it("puts use-soon first and out of stock last", () => {
    const list = sortForList(
      [item("Out", [{ qty: 0 }]), item("Later", [{ use_by: "2027-02-01" }]), item("Soon", [{ use_by: "2026-12-31" }])],
      today,
    );
    expect(list.map((i) => i.name)).toEqual(["Soon", "Later", "Out"]);
  });
});
