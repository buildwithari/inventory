import { PageTransition } from "@/components/page-transition";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function NewRecipePage() {
  const { supabase, userId } = await requireUser();
  const settings = await getSettings(supabase, userId);

  return (
    <PageTransition>
      <SectionHeader title="New recipe" pattern="green" back={{ href: "/fridge/recipes", label: "Recipes" }} />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 pt-6">
        <RecipeForm
          initial={{ name: "", cuisine: settings.cuisines[0] ?? "Indian", meal_types: [], minutes: "", servings: 2, needs_soaking: false, steps: [], ingredients: [] }}
          neverFoods={settings.never_foods}
          cancelHref="/fridge/recipes"
        />
      </main>
    </PageTransition>
  );
}
