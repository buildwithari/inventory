import { notFound } from "next/navigation";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { getRecipe } from "@/lib/food/recipe-data";
import { getToday } from "@/lib/today";
import { RecipeView } from "./recipe-view";

export default async function RecipePage({ params }: PageProps<"/fridge/recipes/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const [recipe, items, today] = await Promise.all([getRecipe(supabase, id), listItems(supabase), getToday()]);
  if (!recipe) notFound();

  return (
    <PageTransition>
      <SectionHeader title="Recipe" pattern="green" back={{ href: "/fridge/recipes", label: "Recipes" }} />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 pt-6">
        <RecipeView recipe={recipe} items={items} today={today} />
      </main>
    </PageTransition>
  );
}
