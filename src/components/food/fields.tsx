"use client";

import { useEffect, type ReactNode } from "react";
import { useToast } from "../toaster";
import { Jar } from "./jar";
import { LEVELS } from "@/lib/food/quantity";
import { LOCATIONS, type Location } from "@/lib/food/types";
import { UNIT_CHOICES } from "@/lib/food/units";

export const inputClass = "mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm">{hint}</span>}
    </label>
  );
}

// A row of big radio buttons that look like pills.
export function Pills<T extends string | number>({
  name, options, value, onChange, legend,
}: {
  name: string;
  options: { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange?: (v: T) => void;
  legend: string;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={String(o.value)} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange?.(o.value)}
              className="peer sr-only"
            />
            <span className="pill inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-olive px-4 py-2 font-semibold peer-checked:bg-olive peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-cherry">
              {o.icon}
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const LOCATION_OPTIONS = LOCATIONS.map((l) => ({ value: l as Location, label: l[0].toUpperCase() + l.slice(1) }));
export const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l.value as number, label: l.label, icon: <Jar level={l.value} size={16} /> }));

export function UnitList() {
  return (
    <datalist id="units">
      {UNIT_CHOICES.map((u) => (
        <option key={u} value={u} />
      ))}
    </datalist>
  );
}

// Successes show as a toast; problems stay next to the form.
export function FormMessage({ state }: { state: { ok: boolean; message: string } | null }) {
  const toast = useToast();
  useEffect(() => {
    if (state?.ok) toast(state.message);
  }, [state, toast]);
  if (!state || state.ok) return null;
  return (
    <p role="status" className="font-semibold text-cherry">
      {state.message}
    </p>
  );
}
