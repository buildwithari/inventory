import { SectionHeader } from "@/components/section-header";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { signOut } from "./actions";
import { FoodProfileForm } from "./food-profile-form";

export default async function SettingsPage() {
  const { supabase, userId, email } = await requireUser();
  const settings = await getSettings(supabase, userId);

  return (
    <>
      <SectionHeader title="Settings" pattern="green" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 p-4">
        <section className="space-y-1">
          <h2 className="text-xl font-semibold">Profile</h2>
          <p>Signed in as {email}</p>
          <form action={signOut} className="pt-2">
            <button className="btn btn-outline">Sign out</button>
          </form>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Food profile</h2>
          <FoodProfileForm
            neverFoods={settings.never_foods}
            dislikes={settings.dislikes}
            cuisines={settings.cuisines}
            updatedAt={settings.updated_at}
          />
        </section>
      </main>
    </>
  );
}
