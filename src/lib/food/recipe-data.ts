import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Recipe } from "./recipe";

const RECIPE_FIELDS =
  "id, name, cuisine, meal_types, minutes, base_servings, steps, needs_soaking, image_path, image_credit, parent_id, is_new, last_cooked_at, updated_at, recipe_ingredients(id, name, qty_per_serving, unit, optional, position)";

type Row = Recipe & { recipe_ingredients: (Recipe["recipe_ingredients"][number] & { position: number })[] };

function sortIngredients(r: Row): Recipe {
  return { ...r, recipe_ingredients: [...r.recipe_ingredients].sort((a, b) => a.position - b.position) };
}

export async function listRecipes(supabase: SupabaseClient): Promise<Recipe[]> {
  const { data, error } = await supabase.from("recipes").select(RECIPE_FIELDS).order("name");
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(sortIngredients);
}

export async function getRecipe(supabase: SupabaseClient, id: string): Promise<Recipe | null> {
  const { data, error } = await supabase.from("recipes").select(RECIPE_FIELDS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? sortIngredients(data as unknown as Row) : null;
}
