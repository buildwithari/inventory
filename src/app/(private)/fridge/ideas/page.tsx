import { FridgeTabs } from "@/components/fridge-tabs";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { aiAvailable } from "@/lib/ai/claude";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { readiness } from "@/lib/food/recipe";
import { listIdeas } from "@/lib/food/recipe-data";
import { signedImageUrls } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { IdeasView } from "./ideas-view";

const COMMON = ["Indian", "South Indian", "Bengali", "Gujarati", "Punjabi", "Maharashtrian", "Indo-Chinese", "Thai", "Italian", "Mexican", "Middle Eastern", "Japanese"];

export default async function IdeasPage() {
  const { supabase, userId } = await requireUser();
  const [ideas, items, settings] = await Promise.all([listIdeas(supabase), listItems(supabase), getSettings(supabase, userId)]);
  const urls = await signedImageUrls(supabase, ideas.map((r) => r.image_path));
  const cuisines = [...new Map([...settings.cuisines, ...COMMON].map((c) => [c.toLowerCase(), c])).values()];

  const cards = ideas.map((r) => {
    const { ready, missing, short } = readiness(r, items, r.base_servings);
    return { id: r.id, name: r.name, cuisine: r.cuisine, minutes: r.minutes, imageUrl: r.image_path ? (urls[r.image_path] ?? null) : null, ready, needs: [...missing, ...short] };
  });

  return (
    <PageTransition>
      <SectionHeader title="Fridge" pattern="green" />
      <FridgeTabs current="ideas" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        <IdeasView cuisines={cuisines} ideas={cards} aiOn={aiAvailable()} />
      </main>
    </PageTransition>
  );
}
