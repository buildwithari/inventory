"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateJson } from "@/lib/ai/claude";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/food/data";
import { findItem } from "@/lib/food/names";
import { parseHaul, type ParsedLine } from "@/lib/food/parse-haul";
import { defaultUseBy, openedUseBy } from "@/lib/food/shelf-life";
import { LOCATIONS, type FoodItem, type Location } from "@/lib/food/types";
import { normalizeUnit } from "@/lib/food/units";
import { validateHaulLines } from "@/lib/food/validate-haul";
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

export type StockResult = { ok: boolean; message: string; group?: string };

async function itemInfo(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], itemId: string) {
  const { data } = await supabase
    .from("food_items")
    .select("name, location, measure, unit, batches(qty)")
    .eq("id", itemId)
    .single();
  if (!data) return null;
  const total = (data.batches as { qty: number }[]).reduce((s, b) => s + Number(b.qty), 0);
  return { ...data, total } as { name: string; location: Location; measure: "count" | "level"; unit: string; total: number };
}

// Correct the amount to what is really there.
export async function setAmount(itemId: string, total: number): Promise<StockResult> {
  const { supabase } = await requireUser();
  if (!Number.isFinite(total) || total < 0) return { ok: false, message: "Enter zero or more." };
  const item = await itemInfo(supabase, itemId);
  if (!item) return { ok: false, message: "Couldn't find that item." };
  if (Math.abs(item.total - total) < 1e-9) return { ok: true, message: "No change." };

  const group = crypto.randomUUID();
  const today = await getToday();
  const { error } = await supabase.rpc("set_stock", {
    p_item: itemId, p_total: total, p_use_by: defaultUseBy(item.name, item.location, today), p_group: group,
  });
  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  revalidatePath("/fridge", "layout");
  return { ok: true, message: `${item.name} updated.`, group };
}

// Used some (eaten without a recipe) or threw it out (waste). Oldest batch goes first.
// For Full/Half/Low items, `amount` is the new level and the difference is recorded.
export async function takeSome(itemId: string, amount: number, kind: "used" | "wasted", isNewLevel = false): Promise<StockResult> {
  const { supabase } = await requireUser();
  const item = await itemInfo(supabase, itemId);
  if (!item) return { ok: false, message: "Couldn't find that item." };
  const qty = isNewLevel ? item.total - amount : amount;
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, message: "Nothing to take away." };

  const group = crypto.randomUUID();
  const { error } = await supabase.rpc("consume_stock", { p_item: itemId, p_qty: qty, p_kind: kind, p_group: group });
  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  revalidatePath("/fridge", "layout");
  return { ok: true, message: kind === "wasted" ? `Noted: threw out some ${item.name}.` : `Noted: used some ${item.name}.`, group };
}

export async function undoChange(group: string): Promise<StockResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("undo_group", { p_group: group });
  if (error) return { ok: false, message: "Couldn't undo." };
  revalidatePath("/fridge", "layout");
  return { ok: true, message: "Undone." };
}

export type HaulLine = { name: string; qty: number; unit: string; measure: "count" | "level"; location: Location; useBy: string | null };

// Save a reviewed haul. Every batch shares one group, so Undo takes back the whole haul.
export async function saveHaul(lines: HaulLine[], boughtOn: string): Promise<StockResult & { saved?: number }> {
  const { supabase } = await requireUser();
  const today = await getToday();
  const bought = /^\d{4}-\d{2}-\d{2}$/.test(boughtOn) ? boughtOn : today;
  const clean = lines
    .map((l) => ({ ...l, name: String(l.name ?? "").trim(), qty: Number(l.qty) }))
    .filter((l) => l.name && Number.isFinite(l.qty) && l.qty > 0);
  if (!clean.length) return { ok: false, message: "Nothing to save. Add at least one item with an amount." };

  const items = await listItems(supabase);
  const group = crypto.randomUUID();
  const failed: string[] = [];

  for (const line of clean) {
    const measure = line.measure === "level" ? "level" : "count";
    const location = LOCATIONS.includes(line.location) ? line.location : "fridge";
    let item: { id: string; name: string; aliases: string[]; location: Location } | undefined = findItem(items, line.name);

    if (!item) {
      const { data, error } = await supabase
        .from("food_items")
        .insert({
          name: line.name,
          measure,
          unit: measure === "level" ? "level" : (normalizeUnit(line.unit) ?? (line.unit.trim() || "pieces")),
          location,
        })
        .select("id, name, aliases, location, measure, unit, min_qty, always_have, updated_at")
        .single();
      if (error || !data) { failed.push(line.name); continue; }
      const created = { ...(data as FoodItem), batches: [] };
      items.push(created); // so a repeat of the same name later in the haul adds to it
      item = created;
    }

    const useBy = line.useBy && /^\d{4}-\d{2}-\d{2}$/.test(line.useBy) ? line.useBy : defaultUseBy(item.name, item.location, bought);
    const { error } = await supabase.rpc("add_stock", { p_item: item.id, p_qty: line.qty, p_bought_on: bought, p_use_by: useBy, p_group: group });
    if (error) failed.push(line.name);
  }

  revalidatePath("/fridge", "layout");
  const saved = clean.length - failed.length;
  if (failed.length) return { ok: saved > 0, message: `Saved ${saved}. Couldn't save: ${failed.join(", ")}.`, group: saved ? group : undefined, saved };
  return { ok: true, message: `Saved ${saved} item${saved === 1 ? "" : "s"}.`, group, saved };
}

const HAUL_SYSTEM = `You turn a grocery list into structured items for a home kitchen inventory in India.
The text may be typed or dictated, in English, Hinglish or Hindi words written in English letters.
Rules:
- One entry per food. Keep the user's own food names (e.g. "paneer", "dhania"), in singular or plural as written.
- quantity is a number. "half" = 0.5, "a dozen" = 12 with unit "pieces".
- unit is one of: pieces, cups, packets, bunches, bottles, jars, boxes, cans, loaves, kg, g, litres, ml.
  If no unit is given, use "pieces".
- Spices, salt, sugar, oil, ghee, tea and coffee use measure "level" with level "full", "half" or "low"
  (default "full"). Everything else uses measure "count".
- Ignore words that are not food or kitchen items. Never invent items that are not in the text.`;

const HAUL_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          measure: { type: "string", enum: ["count", "level"] },
          quantity: { type: "number" },
          unit: { type: "string" },
          level: { type: "string", enum: ["full", "half", "low"] },
        },
        required: ["name", "measure"],
      },
    },
  },
  required: ["items"],
};

// Read a typed or dictated haul. Uses AI when it is set up, and the built-in reader otherwise.
export async function readHaul(text: string): Promise<{ lines: ParsedLine[]; usedAI: boolean }> {
  const { supabase } = await requireUser();
  const input = String(text ?? "").slice(0, 4000);
  if (!input.trim()) return { lines: [], usedAI: false };

  const raw = await generateJson(supabase, "parse_haul", { system: HAUL_SYSTEM, input, schema: HAUL_SCHEMA });
  const lines = raw ? validateHaulLines(raw) : null;
  if (lines && lines.length) return { lines, usedAI: true };
  return { lines: parseHaul(input), usedAI: false };
}
