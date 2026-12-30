import { convert, kitchenRound } from "./convert";
import { findItem } from "./names";
import { totalQty } from "./stock";
import type { ItemWithBatches } from "./types";

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export type RecipeIngredient = {
  id?: string;
  name: string;
  qty_per_serving: number | null; // null = to taste
  unit: string;
  optional: boolean;
};

export type Recipe = {
  id: string;
  name: string;
  cuisine: string;
  meal_types: MealType[];
  minutes: number | null;
  base_servings: number;
  steps: string[];
  needs_soaking: boolean;
  image_path: string | null;
  image_credit?: string | null;
  parent_id: string | null;
  is_new: boolean;
  last_cooked_at: string | null;
  updated_at: string;
  recipe_ingredients: RecipeIngredient[];
};

export function scaledQty(ing: RecipeIngredient, servings: number): number | null {
  return ing.qty_per_serving == null ? null : kitchenRound(ing.qty_per_serving * servings);
}

export type Stock = "ok" | "short" | "missing";

export type IngredientStock = {
  ingredient: RecipeIngredient;
  item: ItemWithBatches | undefined;
  status: Stock;
  /** How much to take from the item, in the item's own unit. Null when it can't be worked out. */
  take: number | null;
};

// How an ingredient stands against what's in stock, for this many servings.
export function checkIngredient(ing: RecipeIngredient, items: ItemWithBatches[], servings: number): IngredientStock {
  const item = findItem(items, ing.name);
  const have = item ? totalQty(item) : 0;
  if (!item || have <= 0) return { ingredient: ing, item, status: "missing", take: null };

  // Spices and oils (Full/Half/Low) aren't measured out, so cooking leaves them alone by default.
  if (item.measure === "level") return { ingredient: ing, item, status: "ok", take: 0 };

  const need = scaledQty(ing, servings);
  if (need == null) return { ingredient: ing, item, status: "ok", take: 0 }; // to taste
  const take = convert(need, ing.unit, item.unit);
  if (take == null) return { ingredient: ing, item, status: "ok", take: null };
  const rounded = Math.round(take * 1000) / 1000;
  return { ingredient: ing, item, status: have + 1e-9 >= rounded ? "ok" : "short", take: rounded };
}

export type Readiness = { ready: boolean; missing: string[]; short: string[]; lines: IngredientStock[] };

// "Ready to cook" means every required ingredient is in stock in a big enough amount.
// Optional ingredients never block a dish.
export function readiness(recipe: Pick<Recipe, "recipe_ingredients">, items: ItemWithBatches[], servings: number): Readiness {
  const lines = recipe.recipe_ingredients.map((ing) => checkIngredient(ing, items, servings));
  const required = lines.filter((l) => !l.ingredient.optional);
  const missing = required.filter((l) => l.status === "missing").map((l) => l.ingredient.name);
  const short = required.filter((l) => l.status === "short").map((l) => l.ingredient.name);
  return { ready: missing.length === 0 && short.length === 0, missing, short, lines };
}
