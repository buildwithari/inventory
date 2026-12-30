import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";

export default function WardrobePage() {
  return (
    <PageTransition>
      <SectionHeader title="Wardrobe" pattern="pink" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <p>Your closet and outfits will live here.</p>
      </main>
    </PageTransition>
  );
}
