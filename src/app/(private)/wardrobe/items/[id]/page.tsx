import { notFound } from "next/navigation";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { ClothingImage } from "@/components/wardrobe/clothing-image";
import { ItemForm } from "@/components/wardrobe/item-form";
import { requireUser } from "@/lib/auth";
import { clothesUrls, getClothingItem, shownPath } from "@/lib/wardrobe/data";

export default async function ClothingItemPage({ params }: PageProps<"/wardrobe/items/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const item = /^[0-9a-f-]{36}$/i.test(id) ? await getClothingItem(supabase, id) : null;
  if (!item) notFound();
  const urls = await clothesUrls(supabase, [shownPath(item)]);

  return (
    <PageTransition>
      <SectionHeader title={item.name} pattern="pink" back={{ href: "/wardrobe", label: "Closet" }} />
      <main className="mx-auto grid w-full max-w-3xl flex-1 gap-4 p-4 sm:grid-cols-2">
        <div className="paper p-2"><ClothingImage url={urls[shownPath(item)]} alt={item.name} sizes="(min-width: 640px) 45vw, 90vw" /></div>
        <div className="paper p-4"><ItemForm key={item.updated_at} item={item} mode="edit" /></div>
      </main>
    </PageTransition>
  );
}
