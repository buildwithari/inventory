// Kitchen appliances, and which ones a recipe needs, read from its name and steps.

export const APPLIANCES = [
  { key: "stove", label: "Stove", icon: "🔥" },
  { key: "pressure cooker", label: "Pressure cooker", icon: "🫕" },
  { key: "mixer grinder", label: "Mixer grinder", icon: "🌀" },
  { key: "blender", label: "Blender", icon: "🥤" },
  { key: "microwave", label: "Microwave", icon: "📡" },
  { key: "oven", label: "Oven / OTG", icon: "🧁" },
  { key: "air fryer", label: "Air fryer", icon: "💨" },
  { key: "toaster", label: "Toaster", icon: "🍞" },
  { key: "sandwich maker", label: "Sandwich maker", icon: "🥪" },
  { key: "rice cooker", label: "Rice cooker", icon: "🍚" },
] as const;
export type Appliance = (typeof APPLIANCES)[number]["key"];
export const APPLIANCE_KEYS: string[] = APPLIANCES.map((a) => a.key);

// What each appliance looks like in a recipe. Words that usually mean a pan in Indian
// cooking ("toast the jeera", "dry roast") are left out on purpose.
const RULES: [Appliance, RegExp][] = [
  ["air fryer", /\bair[- ]?(fry|fryer|frier|fried|frying)\b/],
  ["microwave", /\bmicrowav/],
  ["oven", /\b(oven|otg|bake[ds]?|baking|preheat(ed)?|broil(ed)?)\b/],
  ["pressure cooker", /\b(pressure[- ]?cook(ed|er|ing)?|whistles?|instant pot)\b/],
  ["mixer grinder", /\b(blend(ed|er)?|mixer|grind(er)?|ground to a paste|pur[eé]e(d)?|smoothie)\b/],
  ["toaster", /\btoaster\b/],
  ["sandwich maker", /\b(sandwich (maker|toaster|press)|griller)\b/],
  ["rice cooker", /\brice cooker\b/],
  ["stove", /\b(pan|kadai|kadhai|tawa|pot|boil(ed|ing)?|simmer|fry|saut[eé]|heat|temper|tadka)\b/],
];

// Appliances a recipe needs. "Microwave oven" counts as a microwave, not an oven.
export function appliancesNeeded(recipe: { name: string; steps: string[] }): Appliance[] {
  const text = `${recipe.name}\n${recipe.steps.join("\n")}`.toLowerCase().replace(/microwave oven/g, "microwave");
  return RULES.filter(([, re]) => re.test(text)).map(([a]) => a);
}

// A blender and a mixer grinder can stand in for each other.
const STAND_INS: Partial<Record<Appliance, Appliance[]>> = { "mixer grinder": ["blender"], blender: ["mixer grinder"] };

export function missingAppliances(needed: Appliance[], have: string[]): Appliance[] {
  const owned = new Set(have.map((h) => h.toLowerCase()));
  return needed.filter((a) => !owned.has(a) && !(STAND_INS[a] ?? []).some((s) => owned.has(s)));
}

export const applianceLabel = (key: string) => APPLIANCES.find((a) => a.key === key)?.label.toLowerCase() ?? key;
