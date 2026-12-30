import { notFound } from "next/navigation";
import { PageTransition } from "@/components/page-transition";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { getRecipe } from "@/lib/food/recipe-data";
import { getSettings } from "@/lib/settings";
import { deleteRecipe } from "../../actions";

export default async function EditRecipePage({ params }: PageProps<"/fridge/recipes/[id]/edit">) {
  const { id } = await params;
  const { supabase, userId } = await requireUser();
  const [recipe, settings] = await Promise.all([getRecipe(supabase, id), getSettings(supabase, userId)]);
  if (!recipe) notFound();

  const s = recipe.base_servings;
  return (
    <PageTransition>
      <SectionHeader title="Edit recipe" pattern="green" back={{ href: `/fridge/recipes/${id}`, label: "Recipe" }} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-4 pt-6">
        <RecipeForm
          initial={{
            name: recipe.name, cuisine: recipe.cuisine, meal_types: recipe.meal_types, minutes: recipe.minutes ?? "",
            servings: s, needs_soaking: recipe.needs_soaking, steps: recipe.steps,
            ingredients: recipe.recipe_ingredients.map((i) => ({
              name: i.name, unit: i.unit, optional: i.optional,
              amount: i.qty_per_serving == null ? "" : Math.round(i.qty_per_serving * s * 1000) / 1000,
            })),
          }}
          neverFoods={settings.never_foods}
          editing={{ id, seen: recipe.updated_at }}
          cancelHref={`/fridge/recipes/${id}`}
        />
        <form action={deleteRecipe} className="mx-auto max-w-xl">
          <input type="hidden" name="id" value={id} />
          <button className="btn btn-outline">Delete this recipe</button>
        </form>
      </main>
    </PageTransition>
  );
}
