"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { findItem } from "@/lib/food/names";
import { defaultUseBy, openedUseBy } from "@/lib/food/shelf-life";
import { LOCATIONS, type Location } from "@/lib/food/types";
import { normalizeUnit } from "@/lib/food/units";
import { date, num, oneOf, text, type ActionResult } from "@/lib/form";
import { getToday } from "@/lib/today";

function aliasesFrom(form: FormData): string[] {
  return text(form, "aliases").split(",").map((s) => s.trim()).filter(Boolean);
}

function qtyFrom(form: FormData, measure: "count" | "level"): number | null {
  const q = measure === "level" ? num(form, "level") : num(form, "qty");
  return q != null && q > 0 ? q : null;
}

// Add food. If the name (or an alias) matches an existing item, it adds a new batch to it.
export async function addItem(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const today = await getToday();

  const name = text(form, "name");
  if (!name) return { ok: false, message: "Please give it a name." };
  const location = oneOf<Location>(form, "location", LOCATIONS, "fridge");
  const measure = oneOf(form, "measure", ["count", "level"] as const, "count");
  const qty = qtyFrom(form, measure);
  if (qty == null) return { ok: false, message: "How much is there? Enter an amount above zero." };
  const boughtOn = date(form, "bought_on") ?? today;

  const existing = findItem(await listItems(supabase), name);
  let itemId = existing?.id;

  if (!itemId) {
    const { data, error } = await supabase
      .from("food_items")
      .insert({
        name,
        aliases: aliasesFrom(form),
        measure,
        unit: measure === "level" ? "level" : (normalizeUnit(text(form, "unit")) ?? (text(form, "unit") || "pieces")),
        location,
        min_qty: num(form, "min_qty"),
        always_have: form.get("always_have") === "on",
      })
      .select("id")
      .single();
    if (error) return { ok: false, message: "Couldn't save the item. Please try again." };
    itemId = data.id;
  }

  const useBy = date(form, "use_by") ?? defaultUseBy(name, existing?.location ?? location, boughtOn);
  const { error } = await supabase.rpc("add_stock", { p_item: itemId, p_qty: qty, p_bought_on: boughtOn, p_use_by: useBy });
  if (error) return { ok: false, message: "Couldn't save the amount. Please try again." };

  revalidatePath("/fridge");
  redirect(existing ? `/fridge/item/${itemId}?added=1` : "/fridge");
}

export async function updateItem(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const id = text(form, "id");
  const name = text(form, "name");
  if (!name) return { ok: false, message: "Please give it a name." };
  const location = oneOf<Location>(form, "location", LOCATIONS, "fridge");
  const previousLocation = text(form, "previous_location");
  const unitRaw = text(form, "unit");

  const { data, error } = await supabase
    .from("food_items")
    .update({
      name,
      aliases: aliasesFrom(form),
      location,
      unit: normalizeUnit(unitRaw) ?? (unitRaw || "pieces"),
      min_qty: num(form, "min_qty"),
      always_have: form.get("always_have") === "on",
    })
    .eq("id", id)
    .eq("updated_at", text(form, "updated_at"))
    .select("id");

  if (error?.code === "23505") return { ok: false, message: "Another item already has that name." };
  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  if (!data?.length) return { ok: false, message: "Changed on another device. Reload to see the latest, then try again." };

  // Moving it (say, fridge to freezer) changes how long it keeps. Recalculate unopened batches.
  if (previousLocation !== location) {
    const { data: batches } = await supabase
      .from("batches")
      .select("id, bought_on")
      .eq("item_id", id)
      .gt("qty", 0)
      .is("opened_on", null);
    for (const b of batches ?? []) {
      await supabase.from("batches").update({ use_by: defaultUseBy(name, location, b.bought_on) }).eq("id", b.id);
    }
  }

  revalidatePath("/fridge");
  revalidatePath(`/fridge/item/${id}`);
  return { ok: true, message: "Saved." };
}

export async function setUseBy(batchId: string, useBy: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(useBy)) return { ok: false, message: "That date doesn't look right." };
  const { error } = await supabase.from("batches").update({ use_by: useBy }).eq("id", batchId);
  if (error) return { ok: false, message: "Couldn't save the date." };
  revalidatePath("/fridge", "layout");
  return { ok: true, message: "Saved." };
}

// Opened: marks the batch opened and shortens its use-by date.
export async function markOpened(batchId: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const today = await getToday();
  const { data: batch, error } = await supabase
    .from("batches")
    .select("id, use_by, opened_on, food_items(name, location)")
    .eq("id", batchId)
    .single();
  if (error || !batch) return { ok: false, message: "Couldn't find that batch." };
  if (batch.opened_on) return { ok: true, message: "Already opened." };

  const item = batch.food_items as unknown as { name: string; location: Location };
  const useBy = openedUseBy(item.name, item.location, today, batch.use_by);
  await supabase.from("batches").update({ opened_on: today, use_by: useBy }).eq("id", batchId);
  revalidatePath("/fridge", "layout");
  return { ok: true, message: "Marked opened." };
}

export async function addBatch(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const today = await getToday();
  const id = text(form, "id");
  const measure = oneOf(form, "measure", ["count", "level"] as const, "count");
  const qty = qtyFrom(form, measure);
  if (qty == null) return { ok: false, message: "Enter an amount above zero." };
  const boughtOn = date(form, "bought_on") ?? today;
  const useBy = date(form, "use_by") ?? defaultUseBy(text(form, "name"), oneOf<Location>(form, "location", LOCATIONS, "fridge"), boughtOn);

  const { error } = await supabase.rpc("add_stock", { p_item: id, p_qty: qty, p_bought_on: boughtOn, p_use_by: useBy });
  if (error) return { ok: false, message: "Couldn't add it. Please try again." };
  revalidatePath("/fridge", "layout");
  return { ok: true, message: "Added." };
}

export async function deleteItem(form: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("food_items").delete().eq("id", text(form, "id"));
  revalidatePath("/fridge");
  redirect("/fridge");
}
