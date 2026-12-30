import { appliancesNeeded, missingAppliances } from "./appliances";
import { daysBetween } from "./dates";
import { readiness, type MealType, type Readiness, type Recipe } from "./recipe";
import { neverFoodsIn } from "./recipe-input";
import { nextUseBy, totalQty } from "./stock";
import type { ItemWithBatches } from "./types";

// The meal to preselect, by the local hour.
export function defaultMeal(hour: number): MealType {
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 18) return "snack";
  return "dinner";
}

export type Profile = { never_foods: string[]; dislikes: string[]; cuisines: string[]; appliances?: string[] };
export type Suggestion = { recipe: Recipe; readiness: Readiness; useSoon: string[]; score: number };

// Matches a word as a whole word ("salad" in "Green salad", not in "Saladin").
const hasWord = (text: string, word: string) => {
  const w = word.trim().toLowerCase().replace(/s$/, "");
  if (!w) return false;
  return new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?([^a-z]|$)`).test(text.toLowerCase());
};

// Dishes for this meal, best first. Never foods and dishes needing an appliance the cook
// doesn't have are left out completely; dislikes go last.
// Favoured: dishes using ingredients close to their use-by, then dishes not cooked for a while.
// "Not now" swipes don't change any of this, so every dish keeps coming round.
export function suggest(
  recipes: Recipe[],
  items: ItemWithBatches[],
  profile: Profile,
  opts: { meal: MealType; under30: boolean; today: string },
): Suggestion[] {
  const out: Suggestion[] = [];
  for (const recipe of recipes) {
    if (recipe.meal_types.length && !recipe.meal_types.includes(opts.meal)) continue;
    if (opts.under30 && !(recipe.minutes != null && recipe.minutes <= 30)) continue;
    if (neverFoodsIn(recipe.recipe_ingredients.map((i) => i.name), profile.never_foods).length) continue;
    if (profile.appliances && missingAppliances(appliancesNeeded(recipe), profile.appliances).length) continue;

    const r = readiness(recipe, items, recipe.base_servings);
    let urgency = 0;
    const useSoon: string[] = [];
    for (const line of r.lines) {
      if (!line.item || totalQty(line.item) <= 0) continue;
      const useBy = nextUseBy(line.item);
      if (!useBy) continue;
      const days = daysBetween(opts.today, useBy);
      if (days <= 2) useSoon.push(line.item.name);
      urgency = Math.max(urgency, Math.min(Math.max(4 - days, 0), 4)); // 4 = today or past, 0 = 4+ days away
    }

    const disliked = profile.dislikes.some((d) => hasWord(recipe.name, d));
    const preferred = profile.cuisines.some((c) => c.trim().toLowerCase() === recipe.cuisine.trim().toLowerCase());
    const sinceCooked = recipe.last_cooked_at ? daysBetween(recipe.last_cooked_at.slice(0, 10), opts.today) : 60;

    const score =
      urgency * 100 +
      (r.ready ? 30 : 0) +
      (preferred ? 5 : 0) +
      Math.min(sinceCooked, 60) / 6 - // up to 10
      (disliked ? 1000 : 0);
    out.push({ recipe, readiness: r, useSoon, score });
  }
  return out.sort((a, b) => b.score - a.score || a.recipe.name.localeCompare(b.recipe.name));
}
