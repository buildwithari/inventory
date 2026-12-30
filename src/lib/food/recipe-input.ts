import { MEAL_TYPES, type MealType } from "./recipe";
import { normalizeUnit } from "./units";

// What the recipe form (or the AI reader) hands over. Amounts are for `servings`
// servings, which is how people write recipes; they're stored per serving.
export type RecipeDraft = {
  name: string;
  cuisine: string;
  meal_types: string[];
  minutes: number | string | null;
  servings: number | string;
  needs_soaking: boolean;
  steps: string[];
  ingredients: { name: string; amount: number | string | null; unit: string; optional: boolean }[];
};

export type CleanRecipe = {
  recipe: { name: string; cuisine: string; meal_types: MealType[]; minutes: number | null; base_servings: number; steps: string[]; needs_soaking: boolean };
  ingredients: { name: string; qty_per_serving: number | null; unit: string; optional: boolean }[];
};

const toNumber = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).trim());
  return Number.isFinite(n) ? n : null;
};

// Check and tidy a draft. Returns a message instead when it can't be saved.
export function cleanRecipe(d: RecipeDraft): CleanRecipe | { error: string } {
  const name = String(d.name ?? "").trim().slice(0, 120);
  if (!name) return { error: "Please give the recipe a name." };

  const servings = toNumber(d.servings) ?? 2;
  if (servings <= 0 || servings > 50) return { error: "Servings should be between 1 and 50." };

  const minutesRaw = toNumber(d.minutes);
  const minutes = minutesRaw && minutesRaw > 0 ? Math.min(Math.round(minutesRaw), 1440) : null;

  const ingredients = (Array.isArray(d.ingredients) ? d.ingredients : [])
    .slice(0, 60)
    .map((i) => {
      const amount = toNumber(i?.amount);
      const unitRaw = String(i?.unit ?? "").trim().slice(0, 20);
      return {
        name: String(i?.name ?? "").trim().slice(0, 80),
        qty_per_serving: amount && amount > 0 ? Math.round((amount / servings) * 10000) / 10000 : null,
        unit: normalizeUnit(unitRaw) ?? (unitRaw || "pieces"),
        optional: !!i?.optional,
      };
    })
    .filter((i) => i.name);
  if (!ingredients.length) return { error: "Add at least one ingredient." };

  return {
    recipe: {
      name,
      cuisine: String(d.cuisine ?? "").trim().slice(0, 40) || "Indian",
      meal_types: MEAL_TYPES.filter((m) => (d.meal_types ?? []).includes(m)),
      minutes,
      base_servings: servings,
      steps: (Array.isArray(d.steps) ? d.steps : []).map((s) => String(s).trim().slice(0, 1000)).filter(Boolean).slice(0, 60),
      needs_soaking: !!d.needs_soaking,
    },
    ingredients,
  };
}

// Ingredients that are on the "never" list (e.g. beef, pork), matched as whole words.
export function neverFoodsIn(ingredientNames: string[], neverFoods: string[]): string[] {
  const hits = new Set<string>();
  for (const food of neverFoods) {
    const f = food.trim().toLowerCase();
    if (!f) continue;
    const re = new RegExp(`(^|[^a-z])${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?([^a-z]|$)`);
    if (ingredientNames.some((n) => re.test(n.toLowerCase()))) hits.add(food);
  }
  return [...hits];
}
