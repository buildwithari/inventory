"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { APPLIANCE_KEYS } from "@/lib/food/appliances";
import { requireUser } from "@/lib/auth";
import { parseList } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export type SaveState = { message: string; ok: boolean } | null;

export async function saveFoodProfile(_prev: SaveState, form: FormData): Promise<SaveState> {
  const { supabase, userId } = await requireUser();
  const seen = String(form.get("updated_at"));

  // Only update if nobody else changed it since this page loaded.
  const { data, error } = await supabase
    .from("settings")
    .update({
      never_foods: parseList(form.get("never_foods")).map((s) => s.toLowerCase()),
      dislikes: parseList(form.get("dislikes")),
      cuisines: parseList(form.get("cuisines")),
      appliances: form.getAll("appliances").map(String).filter((a) => APPLIANCE_KEYS.includes(a)),
    })
    .eq("user_id", userId)
    .eq("updated_at", seen)
    .select("user_id");

  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  if (!data?.length) {
    return { ok: false, message: "Changed on another device. Reload to see the latest, then try again." };
  }
  revalidatePath("/settings");
  return { ok: true, message: "Saved." };
}
