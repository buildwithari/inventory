import { SectionHeader } from "@/components/section-header";

export default function FridgePage() {
  return (
    <>
      <SectionHeader title="Fridge" pattern="green" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <p>Your food inventory will live here.</p>
      </main>
    </>
  );
}
