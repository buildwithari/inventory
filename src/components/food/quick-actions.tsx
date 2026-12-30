"use client";

import { useState, useTransition } from "react";
import { setAmount, takeSome, undoChange, type StockResult } from "@/app/(private)/fridge/actions";
import { formatNumber, formatQty, LEVELS } from "@/lib/food/quantity";
import { useToast } from "../toaster";
import { Jar } from "./jar";
import type { Measure } from "@/lib/food/types";
import { unitLabel } from "@/lib/food/units";

type Props = { itemId: string; name: string; measure: Measure; unit: string; total: number; onDone?: () => void };
type Mode = "set" | "used" | "wasted";

const small = "btn btn-outline min-h-[44px] px-3 py-1";

export function QuickActions({ itemId, name, measure, unit, total, onDone }: Props) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("set");
  const [value, setValue] = useState(measure === "level" ? total : Math.max(total, 0));
  const [amount, setAmountTaken] = useState(Math.min(1, total || 1));
  const [result, setResult] = useState<StockResult | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<StockResult>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setResult(r);
      setResult(null);
      const group = r.group;
      toast(r.message, group ? { undo: async () => void (await undoChange(group)) } : undefined);
      onDone?.();
    });

  const levelButtons = (onPick: (v: number) => void, below?: number) => (
    <div className="flex flex-wrap gap-2">
      {[...LEVELS, { key: "out", label: "Out", value: 0 }]
        .filter((l) => below === undefined || l.value < below)
        .map((l) => (
          <button key={l.key} type="button" className={`${small} gap-2`} disabled={pending} onClick={() => onPick(l.value)}>
            <Jar level={l.value} size={16} />
            {l.label}
          </button>
        ))}
    </div>
  );

  const stepper = (v: number, set: (n: number) => void, label: string) => (
    <div className="flex items-center gap-2">
      <button type="button" className={small} aria-label="Less" onClick={() => set(Math.max(0, v - (v > 1 ? 1 : 0.5)))}>−</button>
      <label className="flex items-center gap-2">
        <span className="sr-only">{label}</span>
        <input
          type="number" inputMode="decimal" step="any" min="0" value={v}
          onChange={(e) => set(Number(e.target.value))}
          className="w-20 rounded-lg border-2 border-sage bg-white px-2 py-2 text-center"
        />
      </label>
      <button type="button" className={small} aria-label="More" onClick={() => set(v + (v >= 1 ? 1 : 0.5))}>+</button>
      <span>{unitLabel(unit, v)}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <p>
        Now: <strong>{total > 0 ? formatQty(total, measure, unit) : "none"}</strong>
        {measure === "level" && <span className="ml-2 inline-block align-middle"><Jar level={total} size={18} /></span>}
      </p>

      <div className="flex gap-2" role="tablist">
        {([["set", "Fix amount"], ["used", "Used some"], ["wasted", "Threw it out"]] as [Mode, string][]).map(([m, label]) => (
          <button
            key={m} type="button" role="tab" aria-selected={mode === m}
            onClick={() => { setMode(m); setResult(null); }}
            className={`rounded-full border-2 border-olive px-3 py-1 text-sm font-semibold ${mode === m ? "bg-olive text-cream" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "set" &&
        (measure === "level" ? (
          <div className="space-y-2">
            <p className="font-semibold">How full is it really?</p>
            {levelButtons((v) => run(() => setAmount(itemId, v)))}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-semibold">How much is really there?</p>
            {stepper(value, setValue, "Amount")}
            <div className="flex gap-2">
              <button type="button" className="btn" disabled={pending} onClick={() => run(() => setAmount(itemId, value))}>Save</button>
              <button type="button" className={small} disabled={pending} onClick={() => run(() => setAmount(itemId, 0))}>None left</button>
            </div>
          </div>
        ))}

      {(mode === "used" || mode === "wasted") &&
        (total <= 0 ? (
          <p>There is none to take away.</p>
        ) : measure === "level" ? (
          <div className="space-y-2">
            <p className="font-semibold">How full is it now?</p>
            {levelButtons((v) => run(() => takeSome(itemId, v, mode, true)), total)}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-semibold">{mode === "used" ? "How much did you use?" : "How much went in the bin?"}</p>
            {stepper(amount, setAmountTaken, "Amount")}
            <div className="flex gap-2">
              <button type="button" className="btn" disabled={pending || amount <= 0} onClick={() => run(() => takeSome(itemId, amount, mode))}>
                Save
              </button>
              <button type="button" className={small} disabled={pending} onClick={() => run(() => takeSome(itemId, total, mode))}>
                All {formatNumber(total)}
              </button>
            </div>
          </div>
        ))}

      {result && !result.ok && (
        <p role="status" className="font-semibold text-cherry">{result.message}</p>
      )}
      <span className="sr-only">{name}</span>
    </div>
  );
}
