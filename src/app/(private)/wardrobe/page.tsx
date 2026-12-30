import Link from "next/link";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { AddClothes } from "@/components/wardrobe/add-clothes";
import { ClothingImage, Hanger } from "@/components/wardrobe/clothing-image";
import { requireUser } from "@/lib/auth";
import { clothesUrls, listClothes, shownPath, trayCount } from "@/lib/wardrobe/data";
import { KIND_LABEL, KINDS } from "@/lib/wardrobe/types";

const GROUP: Record<(typeof KINDS)[number], string> = { top: "Tops", bottom: "Bottoms", "one-piece": "One-pieces", layer: "Layers" };

export default async function WardrobePage() {
  const { supabase, userId } = await requireUser();
  const [clothes, waiting] = await Promise.all([listClothes(supabase, "ready"), trayCount(supabase)]);
  const urls = await clothesUrls(supabase, clothes.map(shownPath));

  return (
    <PageTransition>
      <SectionHeader title="Wardrobe" pattern="pink" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <AddClothes userId={userId} />
          {waiting > 0 && (
            <Link href="/wardrobe/review" className="btn btn-outline">
              Review <span className="ml-1 rounded-full bg-cherry px-2 text-sm text-cream">{waiting}</span>
            </Link>
          )}
        </div>

        {!clothes.length ? (
          <div className="paper flex flex-col items-center gap-3 p-8 text-center">
            <div className="rail w-48" aria-hidden>
              {[0, 1, 2].map((n) => <Hanger key={n} className="swing h-10 w-14 text-olive" />)}
            </div>
            <p className="text-lg font-semibold">The closet is empty.</p>
            <p>Add photos of your clothes. Several at once is fine.</p>
          </div>
        ) : (
          KINDS.map((kind) => {
            const group = clothes.filter((c) => c.kind === kind);
            if (!group.length) return null;
            return (
              <section key={kind} className="space-y-2">
                <h2 className="text-xl font-semibold">{GROUP[kind]} <span className="text-base font-normal">({group.length})</span></h2>
                <ul className="rail grid grid-cols-2 gap-x-3 gap-y-5 pt-3 sm:grid-cols-3">
                  {group.map((c, n) => (
                    <li key={c.id} className="rise" style={{ "--i": n } as React.CSSProperties}>
                      <Link href={`/wardrobe/items/${c.id}`} className="hang block">
                        <Hanger className="mx-auto -mb-1 h-6 w-10 text-olive" />
                        <div className="paper p-1.5">
                          <ClothingImage url={urls[shownPath(c)]} alt="" sizes="(min-width: 640px) 30vw, 45vw" />
                          <p className="truncate px-1 pt-1 font-semibold">{c.name}</p>
                          <p className="truncate px-1 text-sm">{[c.colour, KIND_LABEL[c.kind].toLowerCase()].filter(Boolean).join(" ")}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </main>
    </PageTransition>
  );
}
