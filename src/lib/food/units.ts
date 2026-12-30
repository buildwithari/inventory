// Eyeball units. Stored in plural form.
const UNITS: { plural: string; singular: string; also: string[] }[] = [
  { plural: "pieces", singular: "piece", also: ["pc", "pcs", "nos", "no", "x"] },
  { plural: "cups", singular: "cup", also: [] },
  { plural: "packets", singular: "packet", also: ["pkt", "pkts", "pack", "packs", "pk"] },
  { plural: "bunches", singular: "bunch", also: [] },
  { plural: "bottles", singular: "bottle", also: [] },
  { plural: "jars", singular: "jar", also: [] },
  { plural: "boxes", singular: "box", also: [] },
  { plural: "cans", singular: "can", also: ["tin", "tins"] },
  { plural: "loaves", singular: "loaf", also: [] },
  { plural: "dozen", singular: "dozen", also: ["dz"] },
  { plural: "kg", singular: "kg", also: ["kgs", "kilo", "kilos", "kilogram", "kilograms"] },
  { plural: "g", singular: "g", also: ["gm", "gms", "gram", "grams"] },
  { plural: "litres", singular: "litre", also: ["l", "ltr", "liter", "liters", "lt"] },
  { plural: "ml", singular: "ml", also: [] },
  // Recipe-only measures.
  { plural: "tbsp", singular: "tbsp", also: ["tablespoon", "tablespoons", "tbs", "tbl"] },
  { plural: "tsp", singular: "tsp", also: ["teaspoon", "teaspoons", "tsps"] },
  { plural: "pinches", singular: "pinch", also: [] },
  { plural: "cloves", singular: "clove", also: [] },
  { plural: "inches", singular: "inch", also: ["in", "\"", "inch piece"] },
  { plural: "handfuls", singular: "handful", also: [] },
  { plural: "sprigs", singular: "sprig", also: [] },
];

// Units offered for stock. Recipe-only measures (tsp, pinch…) are left out.
const RECIPE_ONLY = new Set(["tbsp", "tsp", "pinches", "cloves", "inches", "handfuls", "sprigs"]);
export const UNIT_CHOICES = UNITS.map((u) => u.plural).filter((u) => !RECIPE_ONLY.has(u));
export const RECIPE_UNIT_CHOICES = UNITS.map((u) => u.plural);

// "pkt" -> "packets". Unknown words return null.
export function normalizeUnit(word: string): string | null {
  const w = word.trim().toLowerCase().replace(/\.$/, "");
  const u = UNITS.find((u) => u.plural === w || u.singular === w || u.also.includes(w));
  return u ? u.plural : null;
}

export function unitLabel(unit: string, qty: number): string {
  const u = UNITS.find((u) => u.plural === unit);
  if (!u) return unit;
  return qty > 0 && qty <= 1 ? u.singular : u.plural;
}
