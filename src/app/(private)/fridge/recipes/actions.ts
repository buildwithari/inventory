"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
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
