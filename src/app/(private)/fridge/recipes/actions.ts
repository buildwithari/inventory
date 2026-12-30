"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateJson } from "@/lib/ai/claude";
import { dishPrompt, generateImage, imagesAvailable, imagesToday } from "@/lib/ai/gemini";
import { requireUser } from "@/lib/auth";
import { AI_PICTURE_CREDIT, DISH_BUCKET } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { fetchStockPhoto, searchStockPhotos, type StockPhoto } from "@/lib/stock-photos";
import type { CookLine } from "@/lib/food/cook";
import { parseRecipeText } from "@/lib/food/parse-recipe";
import { getRecipe } from "@/lib/food/recipe-data";
import { draftFromAI } from "@/lib/food/validate-recipe";
import { cleanRecipe, type RecipeDraft } from "@/lib/food/recipe-input";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SaveMode = "new" | "replace" | "version";

// Save from the recipe form. "version" keeps the original and saves a copy linked to it.
export async function saveRecipe(
  draft: RecipeDraft,
  opts: { mode: SaveMode; id?: string; seen?: string },
): Promise<{ ok: false; message: string } | never> {
  const { supabase } = await requireUser();
  const clean = cleanRecipe(draft);
  if ("error" in clean) return { ok: false, message: clean.error };

  let recipe: Record<string, unknown> = clean.recipe;
  if (opts.mode === "version") {
    if (!opts.id) return { ok: false, message: "Missing the original recipe." };
    const { data: original } = await supabase.from("recipes").select("name, image_path").eq("id", opts.id).single();
    const name = original && clean.recipe.name === original.name ? `${original.name} (my version)` : clean.recipe.name;
    recipe = { ...clean.recipe, name, parent_id: opts.id, image_path: original?.image_path ?? null };
  }

  const { data: id, error } = await supabase.rpc("save_recipe", {
    p_id: opts.mode === "replace" ? opts.id : null,
    p_recipe: recipe,
    p_ingredients: clean.ingredients,
    p_seen: opts.mode === "replace" ? (opts.seen ?? null) : null,
  });
  if (error?.message === "changed_elsewhere") {
    return { ok: false, message: "This recipe was changed on another device. Reload to see it, then edit again." };
  }
  if (error || !id) return { ok: false, message: "Couldn't save the recipe. Please try again." };

  revalidatePath("/fridge/recipes", "layout");
  redirect(`/fridge/recipes/${id}?saved=1`);
}

export async function deleteRecipe(form: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("recipes").delete().eq("id", String(form.get("id")));
  revalidatePath("/fridge/recipes", "layout");
  redirect("/fridge/recipes");
}

const RECIPE_SYSTEM = `You turn a pasted recipe into structured fields for a home cook in India.
Rules:
- Keep the cook's own dish and ingredient names (e.g. "jeera", "dhania", "atta").
- amount is the number for the whole recipe as written (for "servings" people). Leave amount out for "to taste" or when no amount is given.
- unit is one of: pieces, cups, tbsp, tsp, pinches, cloves, inches, handfuls, sprigs, bunches, packets, g, kg, ml, litres.
- optional is true only if the recipe says so (optional, for garnish, if available).
- steps are short, one action each, in order, without numbering.
- meal_types: any of breakfast, lunch, dinner, snack that suit the dish.
- needs_soaking is true if anything must be soaked ahead (rajma, chole, etc.).
- Do not invent ingredients or steps that are not in the text.`;

const RECIPE_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    cuisine: { type: "string" },
    meal_types: { type: "array", items: { type: "string", enum: ["breakfast", "lunch", "dinner", "snack"] } },
    minutes: { type: "number" },
    servings: { type: "number" },
    needs_soaking: { type: "boolean" },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, amount: { type: "number" }, unit: { type: "string" }, optional: { type: "boolean" } },
        required: ["name"],
      },
    },
    steps: { type: "array", items: { type: "string" } },
  },
  required: ["name", "ingredients", "steps"],
};

// Read a pasted recipe into form fields: AI when it's set up, the built-in reader otherwise.
export async function readRecipe(text: string): Promise<{ draft: RecipeDraft; usedAI: boolean }> {
  const { supabase } = await requireUser();
  const input = String(text ?? "").slice(0, 12_000);
  const raw = input.trim() ? await generateJson(supabase, "parse_recipe", { system: RECIPE_SYSTEM, input, schema: RECIPE_SCHEMA, timeoutMs: 25_000 }) : null;
  const draft = raw ? draftFromAI(raw) : null;
  if (draft && draft.ingredients.length) return { draft, usedAI: true };
  return { draft: parseRecipeText(input), usedAI: false };
}


// Take what was used from the pantry. Everything shares one Undo.
export async function cookRecipe(recipeId: string, servings: number, lines: CookLine[]): Promise<{ ok: true; session: string } | { ok: false; message: string }> {
  const { supabase } = await requireUser();
  if (!UUID.test(recipeId) || !(servings > 0 && servings <= 50)) return { ok: false, message: "Something looks off. Please reload." };
  const clean = (Array.isArray(lines) ? lines : [])
    .filter((l) => UUID.test(String(l?.item_id)) && Number.isFinite(l?.qty) && l.qty > 0 && l.qty < 100_000)
    .map((l) => ({ item_id: l.item_id, qty: l.qty }));
  const { data, error } = await supabase.rpc("cook_recipe", { p_recipe: recipeId, p_servings: servings, p_lines: clean });
  if (error || !data) return { ok: false, message: "Couldn't update the pantry. Please try again." };
  revalidatePath("/fridge", "layout");
  return { ok: true, session: data as string };
}

export async function undoCook(session: string): Promise<void> {
  const { supabase } = await requireUser();
  if (!UUID.test(session)) return;
  await supabase.rpc("undo_cook", { p_session: session });
  revalidatePath("/fridge", "layout");
}

// "Save these to the recipe too?": store the amounts used, per serving.
export async function saveCookAmounts(recipeId: string, changes: { index: number; qty_per_serving: number }[]): Promise<{ ok: boolean }> {
  const { supabase } = await requireUser();
  const recipe = await getRecipe(supabase, recipeId);
  if (!recipe) return { ok: false };
  const ingredients = recipe.recipe_ingredients.map((ing, i) => {
    const c = changes.find((x) => x.index === i && Number.isFinite(x.qty_per_serving) && x.qty_per_serving > 0);
    return { name: ing.name, unit: ing.unit, optional: ing.optional, qty_per_serving: c ? c.qty_per_serving : ing.qty_per_serving };
  });
  const { name, cuisine, meal_types, minutes, base_servings, steps, needs_soaking } = recipe;
  const { error } = await supabase.rpc("save_recipe", {
    p_id: recipeId,
    p_recipe: { name, cuisine, meal_types, minutes, base_servings, steps, needs_soaking },
    p_ingredients: ingredients,
    p_seen: recipe.updated_at,
  });
  revalidatePath("/fridge/recipes", "layout");
  return { ok: !error };
}

// Point a recipe at a new photo (or back to the drawing with null). The old file is
// deleted unless another recipe, such as "my version", still uses it.
export async function setRecipePhoto(recipeId: string, path: string | null, credit: string | null = null): Promise<{ ok: boolean }> {
  const { supabase, userId } = await requireUser();
  if (!UUID.test(recipeId)) return { ok: false };
  if (path !== null && !(path.startsWith(`${userId}/`) && /^[\w-]+\/[\w.-]+$/.test(path))) return { ok: false };

  const { data: current } = await supabase.from("recipes").select("image_path").eq("id", recipeId).maybeSingle();
  if (!current) return { ok: false };
  const { error } = await supabase
    .from("recipes")
    .update({ image_path: path, image_credit: path ? (credit ? String(credit).slice(0, 200) : null) : null })
    .eq("id", recipeId);
  if (error) return { ok: false };

  const old = current.image_path as string | null;
  if (old && old !== path) {
    const { count } = await supabase.from("recipes").select("id", { count: "exact", head: true }).eq("image_path", old);
    if (!count) await supabase.storage.from(DISH_BUCKET).remove([old]);
  }
  revalidatePath("/fridge", "layout");
  return { ok: true };
}

export async function findStockPhotos(query: string): Promise<StockPhoto[]> {
  await requireUser();
  try {
    return await searchStockPhotos(query);
  } catch {
    return [];
  }
}

// Copy a chosen stock photo into the user's storage, with its credit line.
export async function pickStockPhoto(recipeId: string, photoId: string): Promise<{ ok: boolean }> {
  const { supabase, userId } = await requireUser();
  if (!UUID.test(recipeId)) return { ok: false };
  const photo = await fetchStockPhoto(photoId).catch(() => null);
  if (!photo) return { ok: false };
  const ext = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${recipeId}-stock-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(DISH_BUCKET).upload(path, photo.bytes, { contentType: photo.type });
  if (error) return { ok: false };
  return setRecipePhoto(recipeId, path, photo.credit);
}

// Make an AI picture of the dish, within the daily cap. Never makes a second one for a
// recipe that already shows an AI picture.
export async function makeDishPicture(recipeId: string): Promise<{ ok: boolean; message: string }> {
  const { supabase, userId } = await requireUser();
  if (!UUID.test(recipeId)) return { ok: false, message: "Something looks off. Please reload." };
  if (!imagesAvailable()) return { ok: false, message: "AI pictures are off. Add a Gemini key to turn them on." };
  const recipe = await getRecipe(supabase, recipeId);
  if (!recipe) return { ok: false, message: "Recipe not found." };
  if (recipe.image_credit === AI_PICTURE_CREDIT) return { ok: false, message: "This dish already has an AI picture." };

  const [settings, made] = await Promise.all([getSettings(supabase, userId), imagesToday(supabase)]);
  if (made >= settings.daily_image_cap) {
    return { ok: false, message: `That's today's ${settings.daily_image_cap} AI pictures. Try again tomorrow, or raise the limit in Settings.` };
  }

  const prompt = dishPrompt(recipe.name, recipe.recipe_ingredients.filter((i) => !i.optional).map((i) => i.name), recipe.cuisine);
  const image = await generateImage(supabase, "dish_image", prompt);
  if (!image) return { ok: false, message: "Couldn't make a picture just now. Please try again later." };

  const ext = image.type === "image/jpeg" ? "jpg" : image.type === "image/webp" ? "webp" : "png";
  const path = `${userId}/${recipeId}-ai-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(DISH_BUCKET).upload(path, image.bytes, { contentType: image.type });
  if (error) return { ok: false, message: "Made the picture but couldn't save it." };
  const r = await setRecipePhoto(recipeId, path, AI_PICTURE_CREDIT);
  return r.ok ? { ok: true, message: "Picture made." } : { ok: false, message: "Couldn't save the picture." };
}
