import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { signOut } from "./actions";

export default async function SettingsPage() {
  const { email } = await requireUser();

  return (
    <>
      <SectionHeader title="Settings" pattern="green" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        <section>
          <h2 className="text-lg font-semibold">Profile</h2>
          <p>Signed in as {email}</p>
        </section>
        <form action={signOut}>
          <button className="btn btn-outline">Sign out</button>
        </form>
      </main>
    </>
  );
}
