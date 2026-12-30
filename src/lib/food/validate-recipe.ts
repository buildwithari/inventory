import { MEAL_TYPES } from "./recipe";
import type { RecipeDraft } from "./recipe-input";

// Turn AI output into a form draft, keeping only well-formed fields. The form and
// cleanRecipe check it again before anything is saved.
export function draftFromAI(raw: unknown): RecipeDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

  const ingredients = (Array.isArray(r.ingredients) ? r.ingredients : [])
    .slice(0, 60)
    .flatMap((i) => {
      if (!i || typeof i !== "object") return [];
      const e = i as Record<string, unknown>;
      const name = str(e.name, 80);
      if (!name) return [];
      const amount = num(e.amount);
      return [{ name, amount: amount && amount < 10_000 ? amount : "", unit: amount ? str(e.unit, 20) : "", optional: e.optional === true }];
    });
  const name = str(r.name, 120);
  if (!name && !ingredients.length) return null;

  const servings = num(r.servings);
  const minutes = num(r.minutes);
  return {
    name,
    cuisine: str(r.cuisine, 40),
    meal_types: (Array.isArray(r.meal_types) ? r.meal_types : []).filter((m): m is string => MEAL_TYPES.includes(m as never)),
    minutes: minutes && minutes <= 1440 ? Math.round(minutes) : "",
    servings: servings && servings <= 50 ? servings : 2,
    needs_soaking: r.needs_soaking === true,
    steps: (Array.isArray(r.steps) ? r.steps : []).map((s) => str(s, 1000)).filter(Boolean).slice(0, 60),
    ingredients,
  };
}
