import Link from "next/link";
import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { AddClothes } from "@/components/wardrobe/add-clothes";
import { Hanger } from "@/components/wardrobe/clothing-image";
import { RefreshWhile, ReviewCard } from "@/components/wardrobe/review-card";
import { imagesAvailable } from "@/lib/ai/gemini";
import { requireUser } from "@/lib/auth";
import { clothesUrls, listClothes } from "@/lib/wardrobe/data";

export default async function ReviewPage() {
  const { supabase, userId } = await requireUser();
  const tray = await listClothes(supabase, "tray");
  const urls = await clothesUrls(supabase, tray.flatMap((i) => [i.original_path, i.clean_path]));
  const processing = tray.some((i) => i.status === "processing");

  return (
    <PageTransition>
      <SectionHeader title="Review" pattern="pink" back={{ href: "/wardrobe", label: "Closet" }} />
      <RefreshWhile active={processing} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        {tray.length ? (
          <>
            <p>Check each one, fix anything that&rsquo;s off, then add it to your closet.</p>
            {tray.map((i, n) => (
              <div key={i.id} style={{ "--i": n } as React.CSSProperties}>
                <ReviewCard item={i} originalUrl={urls[i.original_path]} cleanUrl={i.clean_path ? urls[i.clean_path] : undefined} aiPictures={imagesAvailable()} />
              </div>
            ))}
          </>
        ) : (
          <div className="paper flex flex-col items-center gap-3 p-8 text-center">
            <Hanger className="swing h-16 w-24 text-olive" />
            <p className="text-lg font-semibold">All reviewed!</p>
            <div className="flex flex-wrap justify-center gap-2">
              <AddClothes userId={userId} label="＋ Add more" />
              <Link href="/wardrobe" className="btn btn-outline">To the closet</Link>
            </div>
          </div>
        )}
      </main>
    </PageTransition>
  );
}
