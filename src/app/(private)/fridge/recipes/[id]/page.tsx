import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { getRecipe } from "@/lib/food/recipe-data";
import { AI_PICTURE_CREDIT, signedImageUrls } from "@/lib/images";
import { imagesAvailable } from "@/lib/ai/gemini";
import { getToday } from "@/lib/today";
import { getSettings } from "@/lib/settings";
import { applianceLabel, appliancesNeeded, missingAppliances } from "@/lib/food/appliances";
import { ChangePhoto } from "@/components/recipes/change-photo";
import { RecipeView } from "./recipe-view";
import { SavedToast } from "./saved-toast";

export default async function RecipePage({ params, searchParams }: PageProps<"/fridge/recipes/[id]">) {
  const { id } = await params;
  const { saved } = await searchParams;
  const { supabase, userId } = await requireUser();
  const [recipe, items, today] = await Promise.all([getRecipe(supabase, id), listItems(supabase), getToday()]);
  if (!recipe) notFound();
  const [urls, settings] = await Promise.all([signedImageUrls(supabase, [recipe.image_path]), getSettings(supabase, userId)]);
  const lacking = missingAppliances(appliancesNeeded(recipe), settings.appliances ?? []);

  return (
    <PageTransition>
      <SectionHeader title="Recipe" pattern="green" back={recipe.is_new ? { href: "/fridge/ideas", label: "Ideas" } : { href: "/fridge/recipes", label: "Recipes" }} />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 pt-6">
        {saved && <SavedToast />}
        {lacking.length > 0 && (
          <p className="paper mx-auto mb-4 max-w-xl p-3 text-sm">
            🍳 Needs {lacking.map((a) => `a ${applianceLabel(a)}`).join(" and ")}, which isn&rsquo;t in your kitchen list.{" "}
            <Link href="/settings" className="underline">Change in Settings</Link>
          </p>
        )}
        {recipe.is_new && (
          <p className="paper mx-auto mb-4 max-w-xl p-3 text-sm">✨ A new idea. Cook it and it&rsquo;s saved to your recipes.</p>
        )}
        <RecipeView recipe={recipe} items={items} today={today} imageUrl={recipe.image_path ? urls[recipe.image_path] : null} />
        <div className="mx-auto mt-6 flex max-w-xl flex-wrap gap-3">
          <Link href={`/fridge/recipes/${id}/edit`} transitionTypes={["nav-forward"]} className="btn btn-outline">Edit recipe</Link>
          <ChangePhoto recipeId={id} recipeName={recipe.name} userId={userId} hasPhoto={!!recipe.image_path} aiPictures={imagesAvailable()} isAiPicture={recipe.image_credit === AI_PICTURE_CREDIT} />
        </div>
      </main>
    </PageTransition>
  );
}
