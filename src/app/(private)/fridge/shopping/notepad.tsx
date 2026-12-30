"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type CSSProperties } from "react";
import { Confetti } from "@/components/confetti";
import { useToast } from "@/components/toaster";
import { formatNumber } from "@/lib/food/quantity";
import type { ShoppingItem } from "@/lib/food/shopping-data";
import type { Measure } from "@/lib/food/types";
import { unitLabel } from "@/lib/food/units";
import { addShopping, finishShopping, removeShopping, setChecked, undoFinish } from "./actions";

type Row = ShoppingItem & { measure: Measure };

export function Notepad({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [bought, setBought] = useState<Record<string, string>>({});
  const [skip, setSkip] = useState<Record<string, boolean>>({});
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [party, setParty] = useState(0);
  const [pending, start] = useTransition();

  const rows = initial.filter((r) => !gone.has(r.id));
  const isChecked = (r: Row) => ticks[r.id] ?? r.checked;
  const ordered = [...rows.filter((r) => !isChecked(r)), ...rows.filter(isChecked)];
  const ticked = rows.filter(isChecked);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setError(null);
    start(async () => {
      const r = await addShopping(text);
      if (!r.ok) { setError(r.message ?? "Couldn't add that."); return; }
      setText("");
      router.refresh();
    });
  }

  function tick(r: Row, value: boolean) {
    setTicks((t) => ({ ...t, [r.id]: value }));
    void setChecked(r.id, value).then((res) => { if (!res.ok) setError("Couldn't save that tick. Check your signal."); });
  }

  function finish() {
    setError(null);
    start(async () => {
      const lines = ticked.map((r) => {
        const typed = bought[r.id];
        return { id: r.id, name: r.name, qty: typed !== undefined ? Number(typed) : (r.qty ?? 1), unit: r.unit, measure: r.measure, toPantry: !skip[r.id] };
      });
      const res = await finishShopping(lines);
      if (!res.ok) { setError(res.message); return; }
      setGone((g) => new Set([...g, ...ticked.map((r) => r.id)]));
      if (ticked.length === rows.length) setParty((n) => n + 1);
      toast(res.message, {
        stamp: "Put away!",
        undo: async () => { await undoFinish(res.group, res.removed); setGone(new Set()); router.refresh(); },
      });
      router.refresh();
    });
  }

  return (
    <div className="notepad mx-auto max-w-xl">
      {party > 0 && <Confetti key={party} />}
      <div className="notepad-top gingham gingham-pink" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="notepad-ring" />)}
      </div>
      <div className="notepad-page space-y-3">
        <h2 className="title-script pr-2 text-3xl text-cherry">To buy</h2>

        <form onSubmit={add} className="flex gap-2">
          <input
            value={text} onChange={(e) => setText(e.target.value)} aria-label="Add to the list"
            placeholder="eggs, 1 kg onions, dish soap"
            className="min-w-0 flex-1 rounded-full border-2 border-sage bg-white px-4 py-2"
          />
          <button className="btn" disabled={pending || !text.trim()}>Add</button>
        </form>
        {error && <p className="font-semibold text-cherry" role="alert">{error}</p>}

        {ordered.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-4xl" aria-hidden>🧺</p>
            <p className="title-script pr-1 text-2xl text-cherry">All stocked up!</p>
            <p className="text-sm">Things you run low on will show up here by themselves.</p>
          </div>
        ) : (
          <ul>
            {ordered.map((r, i) => {
              const on = isChecked(r);
              const amount = r.qty != null ? `${formatNumber(r.qty)} ${r.unit ? unitLabel(r.unit, r.qty) : ""}`.trim() : null;
              return (
                <li key={r.id} className={`notepad-line rise ${on ? "is-ticked" : ""}`} style={{ "--i": i } as CSSProperties}>
                  <div className="flex items-start gap-3">
                    <button
                      type="button" role="checkbox" aria-checked={on} aria-label={`${on ? "Untick" : "Tick"} ${r.name}`}
                      onClick={() => tick(r, !on)} className="tickbox mt-1"
                    >
                      {on && <span aria-hidden>✓</span>}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug">
                        <span className="strike font-semibold">{r.name}</span>
                        {amount && <span className="text-sm"> · {amount}</span>}
                      </p>
                      {r.reason && !on && <p className="text-xs italic">{r.reason}</p>}
                      {on && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                          {r.measure === "level" ? (
                            <span>Goes in as Full</span>
                          ) : (
                            <label className="flex items-center gap-1">
                              Bought
                              <input
                                type="number" inputMode="decimal" min="0" step="any" aria-label={`How much ${r.name} you bought`}
                                value={bought[r.id] ?? String(r.qty ?? 1)} onChange={(e) => setBought((b) => ({ ...b, [r.id]: e.target.value }))}
                                className="w-16 rounded-lg border-2 border-sage bg-white px-2 py-0.5"
                              />
                              {r.unit ? unitLabel(r.unit, 2) : "pieces"}
                            </label>
                          )}
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={!!skip[r.id]} onChange={(e) => setSkip((s) => ({ ...s, [r.id]: e.target.checked }))} className="h-4 w-4 accent-olive" />
                            Not for the pantry
                          </label>
                        </div>
                      )}
                    </div>
                    <button
                      type="button" aria-label={`Remove ${r.name}`} className="px-1 text-lg leading-none opacity-60 hover:opacity-100"
                      onClick={() => { setGone((g) => new Set([...g, r.id])); void removeShopping(r.id); }}
                    >
                      ✕
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {ticked.length > 0 && (
          <button type="button" className="btn w-full" disabled={pending} onClick={finish}>
            {pending ? "Putting away…" : `Put away ${ticked.length} ticked`}
          </button>
        )}
      </div>
    </div>
  );
}
