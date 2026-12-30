import { FridgeTabs } from "@/components/fridge-tabs";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { listRecipes } from "@/lib/food/recipe-data";
import { defaultMeal } from "@/lib/food/suggest";
import { getSettings } from "@/lib/settings";
import { signedImageUrls } from "@/lib/images";
import { getLocalTime, getToday } from "@/lib/today";
import { SwipeDeck } from "./swipe-deck";

export default async function SuggestPage() {
  const { supabase, userId } = await requireUser();
  const [items, recipes, settings, today, { hour }] = await Promise.all([
    listItems(supabase), listRecipes(supabase), getSettings(supabase, userId), getToday(), getLocalTime(),
  ]);

  const urls = await signedImageUrls(supabase, recipes.map((r) => r.image_path));
  const images = Object.fromEntries(recipes.flatMap((r) => (r.image_path && urls[r.image_path] ? [[r.id, urls[r.image_path]]] : [])));

  return (
    <PageTransition>
      <SectionHeader title="What to cook?" pattern="green" back={{ href: "/fridge/recipes", label: "Recipes" }} />
      <FridgeTabs current="recipes" />
      <main className="mx-auto w-full max-w-3xl flex-1 overflow-x-clip p-4">
        <SwipeDeck
          recipes={recipes}
          items={items}
          profile={{ never_foods: settings.never_foods, dislikes: settings.dislikes, cuisines: settings.cuisines, appliances: settings.appliances }}
          startMeal={defaultMeal(hour)}
          today={today}
          images={images}
        />
      </main>
    </PageTransition>
  );
}
