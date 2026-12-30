"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass, LEVEL_OPTIONS, LOCATION_OPTIONS, Pills, UnitList } from "@/components/food/fields";
import { findItem } from "@/lib/food/names";
import { defaultUseBy, guessLocation, guessMeasure } from "@/lib/food/shelf-life";
import type { Location, Measure } from "@/lib/food/types";
import type { ActionResult } from "@/lib/form";
import { addItem } from "../actions";

export function AddItemForm({ today, existing }: { today: string; existing: { name: string; aliases: string[] }[] }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(addItem, null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState<Location | null>(null); // null = use the guess
  const [measure, setMeasure] = useState<Measure | null>(null);
  const [level, setLevel] = useState(1);
  const [boughtOn, setBoughtOn] = useState(today);
  const [useBy, setUseBy] = useState<string | null>(null); // null = automatic

  const loc = location ?? (name ? guessLocation(name) : "fridge");
  const meas = measure ?? (name ? guessMeasure(name) : "count");
  const autoUseBy = defaultUseBy(name || "food", loc, boughtOn || today);
  const matches = name.trim() ? findItem(existing, name)?.name : undefined;

  return (
    <form action={action} className="space-y-5">
      <Field label="What is it?" hint={matches ? `You already have ${matches}. This adds a new batch to it.` : undefined}>
        <input name="name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Paneer" />
      </Field>

      <Pills legend="Where does it go?" name="location" options={LOCATION_OPTIONS} value={loc} onChange={setLocation} />

      <Pills
        legend="How do you measure it?"
        name="measure"
        options={[{ value: "count" as Measure, label: "Amount" }, { value: "level" as Measure, label: "Full / Half / Low" }]}
        value={meas}
        onChange={setMeasure}
      />

      {meas === "level" ? (
        <Pills legend="How full?" name="level" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field label="How much?">
            <input name="qty" type="number" inputMode="decimal" step="any" min="0" defaultValue={1} required className={inputClass} />
          </Field>
          <Field label="Unit">
            <input name="unit" list="units" defaultValue="pieces" className={inputClass} />
            <UnitList />
          </Field>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Bought on">
          <input name="bought_on" type="date" value={boughtOn} onChange={(e) => setBoughtOn(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Use by" hint={useBy === null ? "Filled in for you" : undefined}>
          <input name="use_by" type="date" value={useBy ?? autoUseBy} onChange={(e) => setUseBy(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <details className="rounded-lg border-2 border-sage p-3">
        <summary className="cursor-pointer font-semibold">More options</summary>
        <div className="mt-3 space-y-4">
          <Field label="Other names" hint="Separate with commas, for example: yogurt, dahi">
            <input name="aliases" className={inputClass} />
          </Field>
          <Field label="Minimum to keep" hint="Goes on the shopping list when below this.">
            <input name="min_qty" type="number" inputMode="decimal" step="any" min="0" className={inputClass} />
          </Field>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="always_have" className="h-5 w-5 accent-olive" />
            <span className="font-semibold">Always have (a staple)</span>
          </label>
        </div>
      </details>

      <FormMessage state={state} />
      <div className="flex gap-3">
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <Link href="/fridge" transitionTypes={["nav-back"]} className="btn btn-outline">Cancel</Link>
      </div>
    </form>
  );
}
