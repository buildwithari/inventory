"use server";

import { revalidatePath } from "next/cache";
import { aiAvailable, generateJson } from "@/lib/ai/claude";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { cleanIdeas, IDEAS_SCHEMA, IDEAS_SYSTEM, ideasPrompt } from "@/lib/food/ideas";
import { cleanRecipe } from "@/lib/food/recipe-input";
import { DISH_BUCKET } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { getToday } from "@/lib/today";

// Ask for a fresh set of ideas in the chosen cuisines. They replace the uncooked ones.
export async function generateIdeas(cuisines: string[]): Promise<{ ok: boolean; message: string }> {
  const { supabase, userId } = await requireUser();
  const chosen = (Array.isArray(cuisines) ? cuisines : []).map((c) => String(c).trim().slice(0, 40)).filter(Boolean).slice(0, 8);
  if (!chosen.length) return { ok: false, message: "Pick at least one cuisine." };
  if (!aiAvailable()) return { ok: false, message: "Recipe ideas need AI. Add a Claude key to turn them on (see the README)." };

  const [settings, items, today, { data: all }] = await Promise.all([
    getSettings(supabase, userId), listItems(supabase), getToday(),
    supabase.from("recipes").select("id, name, is_new, image_path"),
  ]);
  const saved = (all ?? []).filter((r) => !r.is_new);
  const prefs = { neverFoods: settings.never_foods, dislikes: settings.dislikes, existing: saved.map((r) => String(r.name)), appliances: settings.appliances };

  const raw = await generateJson(supabase, "recipe_ideas", {
    system: IDEAS_SYSTEM,
    input: ideasPrompt({ items, today, cuisines: chosen, ...prefs }),
    schema: IDEAS_SCHEMA,
    timeoutMs: 90_000,
    effort: "medium",
  });
  const ideas = cleanIdeas(raw, prefs);
  if (!ideas.length) return { ok: false, message: "Couldn't come up with ideas just now. Please try again." };

  // Out with the old uncooked ideas (and any pictures only they used).
  const old = (all ?? []).filter((r) => r.is_new);
  if (old.length) {
    await supabase.from("recipes").delete().in("id", old.map((r) => r.id));
    const usedElsewhere = new Set(saved.map((r) => r.image_path).filter(Boolean));
    const orphans = old.map((r) => r.image_path as string | null).filter((p): p is string => !!p && !usedElsewhere.has(p));
    if (orphans.length) await supabase.storage.from(DISH_BUCKET).remove(orphans);
  }

  let made = 0;
  for (const idea of ideas) {
    const clean = cleanRecipe(idea);
    if ("error" in clean) continue;
    const { error } = await supabase.rpc("save_recipe", { p_id: null, p_recipe: { ...clean.recipe, is_new: true }, p_ingredients: clean.ingredients });
    if (!error) made++;
  }
  revalidatePath("/fridge", "layout");
  return made ? { ok: true, message: `${made} new idea${made === 1 ? "" : "s"} ready.` } : { ok: false, message: "Couldn't save the ideas. Please try again." };
}
