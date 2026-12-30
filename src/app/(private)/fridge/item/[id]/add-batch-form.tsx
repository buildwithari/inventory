"use client";

import { useActionState } from "react";
import { Field, FormMessage, inputClass, LEVEL_OPTIONS, Pills } from "@/components/food/fields";
import type { FoodItem } from "@/lib/food/types";
import { unitLabel } from "@/lib/food/units";
import type { ActionResult } from "@/lib/form";
import { addBatch } from "../../actions";

export function AddBatchForm({ item, today }: { item: FoodItem; today: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(addBatch, null);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="name" value={item.name} />
      <input type="hidden" name="location" value={item.location} />
      <input type="hidden" name="measure" value={item.measure} />
      {item.measure === "level" ? (
        <Pills legend="How full is the new one?" name="level" options={LEVEL_OPTIONS} value={1} />
      ) : (
        <Field label={`How many ${unitLabel(item.unit, 2)}?`}>
          <input name="qty" type="number" inputMode="decimal" step="any" min="0" defaultValue={1} required className={inputClass} />
        </Field>
      )}
      <Field label="Bought on" hint="Use-by is filled in for you.">
        <input name="bought_on" type="date" defaultValue={today} className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <button className="btn" disabled={pending}>{pending ? "Adding…" : "Add batch"}</button>
    </form>
  );
}
