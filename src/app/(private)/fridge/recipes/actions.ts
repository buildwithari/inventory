"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateJson } from "@/lib/ai/gemini";
import { requireUser } from "@/lib/auth";
import { parseRecipeText } from "@/lib/food/parse-recipe";
import { draftFromAI } from "@/lib/food/validate-recipe";
import { cleanRecipe, type RecipeDraft } from "@/lib/food/recipe-input";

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
