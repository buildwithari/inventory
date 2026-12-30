import { PageTransition } from "@/components/page-transition";
import { notFound } from "next/navigation";
import { QuickActions } from "@/components/food/quick-actions";
import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { getItem } from "@/lib/food/data";
import { formatQty } from "@/lib/food/quantity";
import { totalQty } from "@/lib/food/stock";
import { getToday } from "@/lib/today";
import { deleteItem } from "../../actions";
import { AddBatchForm } from "./add-batch-form";
import { BatchRow } from "./batch-row";
import { EditItemForm } from "./edit-item-form";

export default async function ItemPage({ params, searchParams }: PageProps<"/fridge/item/[id]">) {
  const { id } = await params;
  const { added } = await searchParams;
  const { supabase } = await requireUser();
  const [item, today] = await Promise.all([getItem(supabase, id), getToday()]);
  if (!item) notFound();

  const batches = item.batches.filter((b) => b.qty > 0).sort((a, b) => a.bought_on.localeCompare(b.bought_on));
  const total = totalQty(item);

  return (
    <PageTransition>
      <SectionHeader title={item.name} pattern="green" back={{ href: "/fridge", label: "Fridge" }} />
      <main className="mx-auto w-full max-w-xl flex-1 space-y-8 p-4">
        {added && <p className="paper p-3 font-semibold" role="status">Added a new batch to {item.name}.</p>}

        <section>
          <h2 className="text-xl font-semibold">In stock: {total > 0 ? formatQty(total, item.measure, item.unit) : "none"}</h2>
          {batches.length > 0 && (
            <>
              <p className="text-sm">Oldest batch is used first.</p>
              <ul className="divide-y divide-sage/50">
                {batches.map((b) => (
                  <BatchRow key={b.id} batch={b} measure={item.measure} unit={item.unit} today={today} />
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Fix, use or throw out</h2>
          <QuickActions itemId={item.id} name={item.name} measure={item.measure} unit={item.unit} total={total} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Bought more</h2>
          <AddBatchForm item={item} today={today} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Details</h2>
          <EditItemForm key={item.updated_at} item={item} />
        </section>

        <form action={deleteItem} className="border-t-2 border-sage pt-4">
          <input type="hidden" name="id" value={item.id} />
          <button className="btn btn-outline">Delete {item.name} and its history</button>
        </form>
      </main>
    </PageTransition>
  );
}
