import { FridgeTabs } from "@/components/fridge-tabs";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { listRecipes } from "@/lib/food/recipe-data";
import { syncAndListShopping } from "@/lib/food/shopping-data";
import { guessMeasure } from "@/lib/food/shelf-life";
import { getToday } from "@/lib/today";
import { Notepad } from "./notepad";

export default async function ShoppingPage() {
  const { supabase } = await requireUser();
  const [items, recipes, today] = await Promise.all([listItems(supabase), listRecipes(supabase), getToday()]);
  const list = await syncAndListShopping(supabase, items, recipes, today);
  const byId = new Map(items.map((i) => [i.id, i]));
  const rows = list.map((r) => ({ ...r, measure: (r.item_id && byId.get(r.item_id)?.measure) || guessMeasure(r.name) }));

  return (
    <PageTransition>
      <SectionHeader title="Fridge" pattern="green" />
      <FridgeTabs current="shopping" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <Notepad initial={rows} />
      </main>
    </PageTransition>
  );
}
