import { SectionHeader } from "@/components/section-header";

export default function SettingsPage() {
  return (
    <>
      <SectionHeader title="Settings" pattern="green" />
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">
        <p>Profile and settings will live here.</p>
      </main>
    </>
  );
}
