import { PageTransition } from "@/components/page-transition";
import Link from "next/link";
import { FridgeTabs } from "@/components/fridge-tabs";
import { EmptyFridge } from "@/components/food/empty-fridge";
import { ItemRow } from "@/components/food/item-row";
import { LOCATION_LABEL, LocationFilter } from "@/components/food/location-filter";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { sortForList, totalQty } from "@/lib/food/stock";
import { LOCATIONS, type Location } from "@/lib/food/types";
import { getToday } from "@/lib/today";

export default async function FridgePage({ searchParams }: PageProps<"/fridge">) {
  const { where } = await searchParams;
  const current = LOCATIONS.includes(where as Location) ? (where as Location) : null;

  const { supabase } = await requireUser();
  const [items, today] = await Promise.all([listItems(supabase), getToday()]);

  const inStock = items.filter((i) => totalQty(i) > 0);
  const counts = Object.fromEntries(LOCATIONS.map((l) => [l, inStock.filter((i) => i.location === l).length])) as Record<Location, number>;
  const shown = sortForList(current ? items.filter((i) => i.location === current) : items, today);
  const groups = current ? [current] : LOCATIONS;

  return (
    <PageTransition>
      <SectionHeader title="Fridge" pattern="green" />
      <FridgeTabs current="pantry" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LocationFilter current={current} counts={counts} />
          <div className="flex gap-2">
            <Link href="/fridge/haul" transitionTypes={["nav-forward"]} className="btn">+ Add to inventory</Link>
            <Link href="/fridge/new" transitionTypes={["nav-forward"]} className="btn btn-outline">One item</Link>
            {items.length > 0 && <Link href="/fridge/suggest" transitionTypes={["nav-forward"]} className="btn btn-outline">What to cook?</Link>}
          </div>
        </div>

        {items.length === 0 && <EmptyFridge />}

        {groups.map((loc) => {
          const list = shown.filter((i) => i.location === loc);
          if (!list.length) return current && items.length ? <p key={loc} className="py-6 text-center">Nothing in the {loc} yet. ✿</p> : null;
          return (
            <section key={loc}>
              {!current && <h2 className="border-b-2 border-sage pb-1 text-lg font-semibold">{LOCATION_LABEL[loc]}</h2>}
              <ul className="divide-y divide-sage/50">
                {list.map((item, i) => (
                  <li key={item.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
                    <ItemRow item={item} today={today} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    </PageTransition>
  );
}
