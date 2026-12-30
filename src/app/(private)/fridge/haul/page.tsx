import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { getToday } from "@/lib/today";
import { HaulEntry } from "./haul-entry";

export default async function HaulPage() {
  const { supabase } = await requireUser();
  const [items, today] = await Promise.all([listItems(supabase), getToday()]);
  const existing = items.map(({ name, aliases, location, measure, unit }) => ({ name, aliases, location, measure, unit }));

  return (
    <PageTransition>
      <SectionHeader title="Add to inventory" pattern="green" back={{ href: "/fridge", label: "Fridge" }} />
      <main className="mx-auto w-full max-w-xl flex-1 p-4">
        <HaulEntry today={today} existing={existing} />
      </main>
    </PageTransition>
  );
}
