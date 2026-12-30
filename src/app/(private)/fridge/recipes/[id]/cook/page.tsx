import { notFound } from "next/navigation";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { getRecipe } from "@/lib/food/recipe-data";
import { signedImageUrls } from "@/lib/images";
import { CookFlow } from "./cook-flow";

export default async function CookPage({ params, searchParams }: PageProps<"/fridge/recipes/[id]/cook">) {
  const { id } = await params;
  const { servings } = await searchParams;
  const { supabase } = await requireUser();
  const [recipe, items] = await Promise.all([getRecipe(supabase, id), listItems(supabase)]);
  if (!recipe) notFound();
  const start = Number(servings);
  const urls = await signedImageUrls(supabase, [recipe.image_path]);

  return (
    <PageTransition>
      <SectionHeader title="Let's cook" pattern="green" back={{ href: `/fridge/recipes/${id}`, label: "Recipe" }} />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 pt-6">
        <CookFlow recipe={recipe} items={items} imageUrl={recipe.image_path ? urls[recipe.image_path] : null} startServings={start > 0 && start <= 50 ? start : recipe.base_servings} />
      </main>
    </PageTransition>
  );
}
