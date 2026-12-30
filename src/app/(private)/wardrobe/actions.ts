"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireUser } from "@/lib/auth";
import { CLOTHES_BUCKET } from "@/lib/images";
import { processItem } from "@/lib/wardrobe/process";
import { cleanTags } from "@/lib/wardrobe/tagging";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Result = { ok: boolean; message: string };

// Photos are already uploaded to the user's folder. Make one item per photo, then tag
// and clean them after the response, so the user can carry on.
export async function addClothes(paths: string[]): Promise<Result> {
  const { supabase, userId } = await requireUser();
  const mine = paths.filter((p) => typeof p === "string" && p.startsWith(`${userId}/`) && /\.(jpg|jpeg|png|webp)$/.test(p)).slice(0, 20);
  if (!mine.length) return { ok: false, message: "No photos to add." };
  const { data, error } = await supabase.from("clothing_items")
    .insert(mine.map((original_path) => ({ original_path, name: "New item" }))).select("id");
  if (error || !data) return { ok: false, message: "Couldn't add those. Please try again." };
  after(async () => {
    // Two at a time keeps it quick without tripping rate limits.
    const ids = data.map((r) => r.id as string);
    for (let i = 0; i < ids.length; i += 2) {
      await Promise.all(ids.slice(i, i + 2).map((id) => processItem(supabase, userId, id, { tag: true })));
    }
  });
  revalidatePath("/wardrobe", "layout");
  return { ok: true, message: mine.length === 1 ? "Added. Tidying it up…" : `Added ${mine.length}. Tidying them up…` };
}

// Save details. Approving also moves it from Review into the closet.
export async function saveClothingItem(id: string, updatedAt: string, fields: unknown, approve: boolean): Promise<Result> {
  const { supabase } = await requireUser();
  if (!UUID.test(id)) return { ok: false, message: "Something looks off. Please reload." };
  const tags = cleanTags(fields);
  if (!tags) return { ok: false, message: "Give it a name first." };
  const { data, error } = await supabase.from("clothing_items")
    .update({ ...tags, ...(approve ? { status: "ready" } : {}) })
    .eq("id", id).eq("updated_at", updatedAt).neq("status", "processing").select("id");
  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  if (!data?.length) return { ok: false, message: "Changed somewhere else. Reload to see the latest." };
  revalidatePath("/wardrobe", "layout");
  return { ok: true, message: approve ? `${tags.name} is in the closet.` : "Saved." };
}

// Make the clean picture again. The details the user typed are kept.
export async function retryPicture(id: string): Promise<Result> {
  const { supabase, userId } = await requireUser();
  if (!UUID.test(id)) return { ok: false, message: "Something looks off. Please reload." };
  const { data } = await supabase.from("clothing_items").update({ status: "processing" }).eq("id", id).eq("status", "review").select("id");
  if (!data?.length) return { ok: false, message: "Couldn't retry just now." };
  after(() => processItem(supabase, userId, id, { tag: false }));
  revalidatePath("/wardrobe", "layout");
  return { ok: true, message: "Trying again…" };
}

export async function chooseOriginal(id: string, useOriginal: boolean): Promise<Result> {
  const { supabase } = await requireUser();
  if (!UUID.test(id)) return { ok: false, message: "Something looks off. Please reload." };
  const { error } = await supabase.from("clothing_items").update({ use_original: useOriginal }).eq("id", id);
  if (error) return { ok: false, message: "Couldn't change the picture." };
  revalidatePath("/wardrobe", "layout");
  return { ok: true, message: useOriginal ? "Using your photo." : "Using the tidy picture." };
}

// Donated or thrown away: remove the item and its pictures. Past wears keep their dates.
export async function deleteClothingItem(id: string): Promise<Result> {
  const { supabase } = await requireUser();
  if (!UUID.test(id)) return { ok: false, message: "Something looks off. Please reload." };
  const { data } = await supabase.from("clothing_items").delete().eq("id", id).select("name, original_path, clean_path");
  const row = data?.[0];
  if (!row) return { ok: false, message: "Couldn't remove it. Please try again." };
  await supabase.storage.from(CLOTHES_BUCKET).remove([row.original_path, row.clean_path].filter(Boolean) as string[]);
  revalidatePath("/wardrobe", "layout");
  return { ok: true, message: `${row.name} is gone. Bye!` };
}
