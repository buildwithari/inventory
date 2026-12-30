import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { getToday } from "@/lib/today";
import { AddItemForm } from "./add-item-form";

export default async function NewItemPage() {
  const { supabase } = await requireUser();
  const [items, today] = await Promise.all([listItems(supabase), getToday()]);

  return (
    <PageTransition>
      <SectionHeader title="Add food" pattern="green" back={{ href: "/fridge", label: "Fridge" }} />
      <main className="mx-auto w-full max-w-xl flex-1 p-4">
        <AddItemForm today={today} existing={items.map((i) => ({ name: i.name, aliases: i.aliases }))} />
      </main>
    </PageTransition>
  );
}
