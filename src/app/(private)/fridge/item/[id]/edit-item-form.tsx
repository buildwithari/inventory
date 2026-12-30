"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass, LOCATION_OPTIONS, Pills, UnitList } from "@/components/food/fields";
import type { FoodItem, Location } from "@/lib/food/types";
import type { ActionResult } from "@/lib/form";
import { updateItem } from "../../actions";

export function EditItemForm({ item }: { item: FoodItem }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(updateItem, null);
  const [location, setLocation] = useState<Location>(item.location);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="updated_at" value={item.updated_at} />
      <input type="hidden" name="previous_location" value={item.location} />
      <Field label="Name">
        <input name="name" required defaultValue={item.name} className={inputClass} />
      </Field>
      <Field label="Other names" hint="Separate with commas.">
        <input name="aliases" defaultValue={item.aliases.join(", ")} className={inputClass} />
      </Field>
      <Pills legend="Where it's kept" name="location" options={LOCATION_OPTIONS} value={location} onChange={setLocation} />
      {location !== item.location && <p className="text-sm">Use-by dates of unopened batches will be recalculated.</p>}
      <div className="grid grid-cols-2 gap-3">
        {item.measure === "count" ? (
          <Field label="Unit">
            <input name="unit" list="units" defaultValue={item.unit} className={inputClass} />
            <UnitList />
          </Field>
        ) : (
          <input type="hidden" name="unit" value="level" />
        )}
        <Field label="Minimum to keep">
          <input name="min_qty" type="number" inputMode="decimal" step="any" min="0" defaultValue={item.min_qty ?? ""} className={inputClass} />
        </Field>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="always_have" defaultChecked={item.always_have} className="h-5 w-5 accent-olive" />
        <span className="font-semibold">Always have (a staple)</span>
      </label>
      <FormMessage state={state} />
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
