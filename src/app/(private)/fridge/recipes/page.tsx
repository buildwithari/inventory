import Link from "next/link";
import { FridgeTabs } from "@/components/fridge-tabs";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { readiness } from "@/lib/food/recipe";
import { listRecipes } from "@/lib/food/recipe-data";
import { signedImageUrls } from "@/lib/images";
import { RecipeList, type RecipeSummary } from "./recipe-list";

export default async function RecipesPage() {
  const { supabase } = await requireUser();
  const [recipes, items] = await Promise.all([listRecipes(supabase), listItems(supabase)]);

  const urls = await signedImageUrls(supabase, recipes.map((r) => r.image_path));
  const summaries: RecipeSummary[] = recipes.map((r) => {
    const { ready, missing, short } = readiness(r, items, r.base_servings);
    return {
      id: r.id, name: r.name, imageUrl: r.image_path ? (urls[r.image_path] ?? null) : null, cuisine: r.cuisine, minutes: r.minutes, meal_types: r.meal_types,
      needs_soaking: r.needs_soaking, is_new: r.is_new, ingredients: r.recipe_ingredients.map((i) => i.name),
      ready, missing, short,
    };
  });

  return (
    <PageTransition>
      <SectionHeader title="Fridge" pattern="green" />
      <FridgeTabs current="recipes" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        <div className="flex flex-wrap justify-end gap-2">
          {recipes.length > 0 && <Link href="/fridge/suggest" transitionTypes={["nav-forward"]} className="btn">What should I cook?</Link>}
          <Link href="/fridge/recipes/new" transitionTypes={["nav-forward"]} className="btn btn-outline">+ Add recipe</Link>
        </div>
        {recipes.length === 0 ? (
          <div className="recipe-card mx-auto max-w-md text-center">
            <p className="title-script pr-1 text-2xl text-cherry">Your recipe box is empty</p>
            <p>Add the dishes you make at home, and they&rsquo;ll show here with what you can cook right now.</p>
          </div>
        ) : (
          <RecipeList recipes={summaries} />
        )}
      </main>
    </PageTransition>
  );
}
