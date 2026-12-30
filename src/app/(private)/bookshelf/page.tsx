import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";

export default function BookshelfPage() {
  return (
    <PageTransition>
      <SectionHeader title="Bookshelf" pattern="butter" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <p>Coming soon.</p>
      </main>
    </PageTransition>
  );
}
