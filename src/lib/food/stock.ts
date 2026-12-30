import { daysBetween } from "./dates";
import type { ItemWithBatches } from "./types";

export const USE_SOON_DAYS = 2;

export function totalQty(item: ItemWithBatches): number {
  return item.batches.reduce((sum, b) => sum + Number(b.qty), 0);
}

// Soonest use-by among batches that still have stock.
export function nextUseBy(item: ItemWithBatches): string | null {
  const dates = item.batches.filter((b) => b.qty > 0 && b.use_by).map((b) => b.use_by!);
  return dates.length ? dates.sort()[0] : null;
}

export type Flag = "out" | "expired" | "use-soon" | "low";

export function flags(item: ItemWithBatches, today: string): Flag[] {
  const total = totalQty(item);
  if (total <= 0) return ["out"];
  const out: Flag[] = [];
  const useBy = nextUseBy(item);
  if (useBy) {
    const days = daysBetween(today, useBy);
    if (days < 0) out.push("expired");
    else if (days <= USE_SOON_DAYS) out.push("use-soon");
  }
  const lowLevel = item.measure === "level" && total <= 0.3 && item.always_have;
  if ((item.min_qty != null && total < item.min_qty) || lowLevel) out.push("low");
  return out;
}

// Items that need attention first, then by soonest use-by, then by name.
export function sortForList(items: ItemWithBatches[], today: string): ItemWithBatches[] {
  const rank = (i: ItemWithBatches) => {
    const f = flags(i, today);
    if (f.includes("out")) return 3;
    if (f.includes("expired") || f.includes("use-soon")) return 0;
    return 1;
  };
  return [...items].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (nextUseBy(a) ?? "9999").localeCompare(nextUseBy(b) ?? "9999") ||
      a.name.localeCompare(b.name),
  );
}
