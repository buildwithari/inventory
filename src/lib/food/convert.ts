import { normalizeUnit } from "./units";

// Rough kitchen conversions within a family. Across families (cups of rice vs kg
// of rice) there is no safe answer, so those return null and the user decides.
const FAMILIES: Record<string, Record<string, number>> = {
  mass: { g: 1, kg: 1000 },
  volume: { ml: 1, litres: 1000, cups: 240, tbsp: 15, tsp: 5 },
  count: { pieces: 1, dozen: 12 },
};

function family(unit: string): [string, number] | null {
  for (const [name, units] of Object.entries(FAMILIES)) if (unit in units) return [name, units[unit]];
  return null;
}

export function convert(qty: number, from: string, to: string): number | null {
  const f = normalizeUnit(from) ?? from.trim().toLowerCase();
  const t = normalizeUnit(to) ?? to.trim().toLowerCase();
  if (f === t) return qty;
  const a = family(f);
  const b = family(t);
  if (!a || !b || a[0] !== b[0]) return null;
  return (qty * a[1]) / b[1];
}

// Round to something you'd actually measure: quarters for small amounts, whole numbers for big ones.
export function kitchenRound(n: number): number {
  if (n >= 20) return Math.round(n);
  if (n >= 3) return Math.round(n * 2) / 2;
  return Math.round(n * 4) / 4 || Math.round(n * 100) / 100;
}
