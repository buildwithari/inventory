"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { findItem } from "@/lib/food/names";
import { hasAmount, parseLine, splitHaul } from "@/lib/food/parse-haul";
import { addToPantry, type HaulLine } from "@/lib/food/save-haul";
import { guessLocation } from "@/lib/food/shelf-life";
import { getToday } from "@/lib/today";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const done = () => revalidatePath("/fridge/shopping");

// Add one or more things by hand: "6 eggs, dish soap, 1 kg onions".
export async function addShopping(text: string): Promise<{ ok: boolean; message?: string }> {
  const { supabase } = await requireUser();
  const input = String(text ?? "").slice(0, 2000);
  const lines = splitHaul(input).flatMap((raw) => {
    const parsed = parseLine(raw);
    return parsed ? [{ ...parsed, typed: hasAmount(raw) && parsed.measure !== "level" }] : [];
  });
  if (!lines.length) return { ok: false, message: "Type what you need, like “eggs, 1 kg onions, soap”." };
  const items = await listItems(supabase);
  // "soap" alone stays without an amount, rather than becoming "1 piece".
  const rows = lines.map((l) => {
    const item = findItem(items, l.name);
    return { name: item?.name ?? l.name, item_id: item?.id ?? null, qty: l.typed ? l.qty : null, unit: l.typed ? l.unit : (item?.unit ?? null) };
  });
  const { error } = await supabase.from("shopping_items").insert(rows);
  if (error) return { ok: false, message: "Couldn't add that. Please try again." };
  done();
  return { ok: true };
}

export async function setChecked(id: string, checked: boolean): Promise<{ ok: boolean }> {
  const { supabase } = await requireUser();
  if (!UUID.test(id)) return { ok: false };
  const { error } = await supabase.from("shopping_items").update({ checked: !!checked }).eq("id", id);
  return { ok: !error };
}

// Manual entries are deleted. Automatic ones are hidden until the need goes away.
export async function removeShopping(id: string): Promise<{ ok: boolean }> {
  const { supabase } = await requireUser();
  if (!UUID.test(id)) return { ok: false };
  const { data } = await supabase.from("shopping_items").select("auto_key").eq("id", id).maybeSingle();
  const { error } = data?.auto_key
    ? await supabase.from("shopping_items").update({ dismissed: true, checked: false }).eq("id", id)
    : await supabase.from("shopping_items").delete().eq("id", id);
  done();
  return { ok: !error };
}

export type BoughtLine = { id: string; name: string; qty: number | null; unit: string | null; measure: "count" | "level"; toPantry: boolean };
export type RemovedRow = { name: string; qty: number | null; unit: string | null; item_id: string | null; auto_key: string | null; reason: string | null };

// Put what was bought into the pantry in one go, and take it off the list.
export async function finishShopping(
  lines: BoughtLine[],
): Promise<{ ok: true; message: string; group: string | null; removed: RemovedRow[] } | { ok: false; message: string }> {
  const { supabase } = await requireUser();
  const today = await getToday();
  const valid = (Array.isArray(lines) ? lines : []).filter((l) => UUID.test(String(l?.id)));
  if (!valid.length) return { ok: false, message: "Tick what you bought first." };

  const { data: rows } = await supabase
    .from("shopping_items")
    .select("id, name, qty, unit, item_id, auto_key, reason")
    .in("id", valid.map((l) => l.id));

  const pantry: HaulLine[] = valid
    .filter((l) => l.toPantry)
    .map((l) => {
      const measure = l.measure === "level" ? "level" : "count";
      const qty = measure === "level" ? 1 : Number(l.qty);
      return { name: String(l.name).trim().slice(0, 80), qty, unit: String(l.unit ?? ""), measure, location: guessLocation(l.name), useBy: null } as HaulLine;
    })
    .filter((l) => l.name && Number.isFinite(l.qty) && l.qty > 0 && l.qty < 100_000);

  let group: string | null = null;
  let failed: string[] = [];
  if (pantry.length) ({ group, failed } = await addToPantry(supabase, pantry, today));

  const keep = new Set(failed.map((n) => n.toLowerCase()));
  const removedRows = (rows ?? []).filter((r) => !keep.has(String(r.name).toLowerCase()));
  if (removedRows.length) await supabase.from("shopping_items").delete().in("id", removedRows.map((r) => r.id));

  revalidatePath("/fridge", "layout");
  const removed = removedRows.map(({ name, qty, unit, item_id, auto_key, reason }) => ({ name, qty, unit, item_id, auto_key, reason }));
  const added = pantry.length - failed.length;
  const message = failed.length
    ? `Couldn't add ${failed.join(", ")} to the pantry. ${failed.length === 1 ? "It stays" : "They stay"} on the list.`
    : added
      ? `${added} thing${added === 1 ? "" : "s"} put away in the pantry.`
      : "Ticked items cleared.";
  return { ok: true, message, group, removed };
}

// Undo "Put away": take the stock back and return the rows to the list, still ticked.
export async function undoFinish(group: string | null, removed: RemovedRow[]): Promise<void> {
  const { supabase } = await requireUser();
  if (group && UUID.test(group)) await supabase.rpc("undo_group", { p_group: group });
  const rows = (Array.isArray(removed) ? removed : []).slice(0, 200).map((r) => ({
    name: String(r.name).slice(0, 80), qty: r.qty, unit: r.unit, item_id: r.item_id && UUID.test(r.item_id) ? r.item_id : null,
    auto_key: r.auto_key, reason: r.reason, checked: true,
  }));
  if (rows.length) await supabase.from("shopping_items").upsert(rows, { onConflict: "user_id,auto_key", ignoreDuplicates: true });
  revalidatePath("/fridge", "layout");
}

// "Add to shopping list" from a dish card: missing ingredients, skipping ones already listed.
export async function addMissingToShopping(names: string[], dish: string): Promise<{ ok: boolean; added: number }> {
  const { supabase } = await requireUser();
  const wanted = (Array.isArray(names) ? names : []).map((n) => String(n).trim().slice(0, 80)).filter(Boolean).slice(0, 40);
  if (!wanted.length) return { ok: true, added: 0 };
  const [items, { data: existing }] = await Promise.all([
    listItems(supabase),
    supabase.from("shopping_items").select("name").eq("dismissed", false),
  ]);
  const listed = (existing ?? []).map((r) => ({ name: String(r.name), aliases: [] as string[] }));
  const rows = wanted
    .filter((n) => !findItem(listed, n))
    .map((n) => {
      const item = findItem(items, n);
      return { name: item?.name ?? n, item_id: item?.id ?? null, unit: item?.unit ?? null, reason: `for ${String(dish).slice(0, 80)}` };
    });
  if (rows.length) {
    const { error } = await supabase.from("shopping_items").insert(rows);
    if (error) return { ok: false, added: 0 };
  }
  revalidatePath("/fridge/shopping");
  return { ok: true, added: rows.length };
}
