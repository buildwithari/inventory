"use client";

import { useActionState } from "react";
import { APPLIANCES } from "@/lib/food/appliances";
import { saveFoodProfile, type SaveState } from "./actions";

type Props = { neverFoods: string[]; dislikes: string[]; cuisines: string[]; appliances: string[]; updatedAt: string };

export function FoodProfileForm({ neverFoods, dislikes, cuisines, appliances, updatedAt }: Props) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveFoodProfile, null);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="updated_at" value={updatedAt} />
      <Field name="never_foods" label="Never eat (ingredients)" value={neverFoods} />
      <Field name="dislikes" label="Dislikes" value={dislikes} />
      <Field name="cuisines" label="Preferred cuisines" value={cuisines} />
      <p className="text-sm">Separate with commas. Cuisines are preferences, not limits.</p>
      <fieldset>
        <legend className="font-semibold">Kitchen: what do you have?</legend>
        <p className="text-sm">Dishes that need something you don&rsquo;t have won&rsquo;t be suggested.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {APPLIANCES.map((a) => (
            <label key={a.key} className="cursor-pointer">
              <input type="checkbox" name="appliances" value={a.key} defaultChecked={appliances.includes(a.key)} className="peer sr-only" />
              <span className="pill inline-flex items-center gap-1 rounded-full border-2 border-olive bg-cream px-3 py-1 font-semibold peer-checked:bg-olive peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-cherry">
                <span aria-hidden>{a.icon}</span> {a.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        {state && (
          <span role="status" className={state.ok ? "" : "font-semibold text-cherry"}>{state.message}</span>
        )}
      </div>
    </form>
  );
}

function Field({ name, label, value }: { name: string; label: string; value: string[] }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      <input
        name={name}
        defaultValue={value.join(", ")}
        className="mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2"
      />
    </label>
  );
}
