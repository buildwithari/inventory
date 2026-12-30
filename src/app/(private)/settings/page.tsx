import { PageTransition } from "@/components/page-transition";
import { SectionHeader } from "@/components/section-header";
import { aiAvailable, TEXT_MODEL } from "@/lib/ai/claude";
import { aiCallCounts } from "@/lib/ai/usage";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { signOut } from "./actions";
import { FoodProfileForm } from "./food-profile-form";

export default async function SettingsPage() {
  const { supabase, userId, email } = await requireUser();
  const settings = await getSettings(supabase, userId);
  const { day, month } = await aiCallCounts(supabase);

  return (
    <PageTransition>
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
          <h2 className="text-xl font-semibold">Food profile and kitchen</h2>
          <FoodProfileForm
            neverFoods={settings.never_foods}
            dislikes={settings.dislikes}
            cuisines={settings.cuisines}
            appliances={settings.appliances ?? []}
            updatedAt={settings.updated_at}
          />
        </section>
        <section className="space-y-1">
          <h2 className="text-xl font-semibold">AI</h2>
          {aiAvailable() ? (
            <p>On, using {TEXT_MODEL}.</p>
          ) : (
            <p>Off. Add a Claude API key to turn it on (see the README). Everything still works without it.</p>
          )}
          <p>AI calls: {day} in the last day, {month} in the last 30 days.</p>
        </section>
      </main>
    </PageTransition>
  );
}
