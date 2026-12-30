"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { inputClass, LEVEL_OPTIONS, LOCATION_OPTIONS, Pills, UnitList } from "@/components/food/fields";
import { findItem } from "@/lib/food/names";
import type { ParsedLine } from "@/lib/food/parse-haul";
import { defaultUseBy, guessLocation } from "@/lib/food/shelf-life";
import type { Location } from "@/lib/food/types";
import { readHaul, saveHaul, undoChange, type HaulLine, type StockResult } from "../actions";

type Existing = { name: string; aliases: string[]; location: Location; measure: "count" | "level"; unit: string };
type Row = ParsedLine & { key: number; location: Location; useBy: string | null };
type Place = Location | "auto";

let nextKey = 1;

export function HaulEntry({ today, existing }: { today: string; existing: Existing[] }) {
  const [text, setText] = useState("");
  const [place, setPlace] = useState<Place>("auto");
  const [boughtOn, setBoughtOn] = useState(today);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [result, setResult] = useState<StockResult | null>(null);
  const [usedAI, setUsedAI] = useState(false);
  const [pending, start] = useTransition();

  // An existing item keeps its own place, measure and unit.
  function toRow(line: ParsedLine): Row {
    const match = findItem(existing, line.name);
    const location = match?.location ?? (place === "auto" ? guessLocation(line.name) : place);
    const base = match ? { ...line, measure: match.measure, unit: match.measure === "level" ? "level" : line.unit } : line;
    return { ...base, key: nextKey++, location, useBy: null };
  }

  function read() {
    setResult(null);
    start(async () => {
      const { lines, usedAI } = await readHaul(text);
      setUsedAI(usedAI);
      setRows(lines.map(toRow));
    });
  }

  function update(key: number, patch: Partial<Row>) {
    setRows((rs) => rs?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? null);
  }

  function save() {
    if (!rows) return;
    const lines: HaulLine[] = rows.map(({ name, qty, unit, measure, location, useBy }) => ({ name, qty, unit, measure, location, useBy }));
    start(async () => {
      const r = await saveHaul(lines, boughtOn);
      setResult(r);
      if (r.ok) { setRows(null); setText(""); }
    });
  }

  if (rows === null) {
    return (
      <div className="space-y-5">
        <label className="block">
          <span className="font-semibold">What did you get?</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            autoFocus
            className={inputClass}
            placeholder="6 eggs, 1 kg onions, 2 packets paneer"
          />
          <span className="mt-1 block text-sm">Type, or tap the mic on your keyboard to speak. Commas or new lines between items.</span>
        </label>

        <Pills
          legend="Putting it away in"
          name="place"
          options={[{ value: "auto" as Place, label: "Wherever it goes" }, ...LOCATION_OPTIONS]}
          value={place}
          onChange={setPlace}
        />
        <p className="text-sm">Doing a first stocktake? Pick one place, save it, then do the next.</p>

        <label className="block max-w-xs">
          <span className="font-semibold">Bought on</span>
          <input type="date" value={boughtOn} onChange={(e) => setBoughtOn(e.target.value)} className={inputClass} />
        </label>

        {result && <SaveResult result={result} pending={pending} onUndo={(g) => start(async () => setResult(await undoChange(g)))} />}

        <div className="flex gap-3">
          <button type="button" className="btn" disabled={!text.trim() || pending} onClick={read}>
            {pending ? "Reading…" : "Check the list"}
          </button>
          <Link href="/fridge" transitionTypes={["nav-back"]} className="btn btn-outline">Done</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p>Check each item, fix anything that&rsquo;s wrong, then save.</p>
      {!usedAI && <p className="text-sm">Read without AI, so double-check the amounts.</p>}
      <UnitList />
      <ul className="space-y-3">
        {rows.map((r) => {
          const match = findItem(existing, r.name);
          const auto = defaultUseBy(r.name || "food", r.location, boughtOn || today);
          return (
            <li key={r.key} className="space-y-2 rounded-xl border-2 border-sage bg-white/60 p-3">
              <div className="flex items-center gap-2">
                <input
                  aria-label="Name" value={r.name} onChange={(e) => update(r.key, { name: e.target.value })}
                  className="block w-full rounded-lg border-2 border-sage bg-white px-3 py-2 font-semibold"
                />
                <button type="button" aria-label={`Remove ${r.name}`} className="btn btn-outline min-h-0 px-3 py-1" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}>
                  ✕
                </button>
              </div>
              <p className="text-sm">{match ? `Adds to your ${match.name} (${match.location})` : "New item"}</p>
              {r.measure === "level" ? (
                <Pills legend="How full?" name={`level-${r.key}`} options={LEVEL_OPTIONS} value={r.qty} onChange={(v) => update(r.key, { qty: v })} />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    aria-label="Amount" type="number" inputMode="decimal" step="any" min="0" value={r.qty}
                    onChange={(e) => update(r.key, { qty: Number(e.target.value) })}
                    className="rounded-lg border-2 border-sage bg-white px-3 py-2"
                  />
                  <input
                    aria-label="Unit" list="units" value={r.unit} onChange={(e) => update(r.key, { unit: e.target.value })}
                    className="rounded-lg border-2 border-sage bg-white px-3 py-2"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Place" value={r.location} disabled={!!match}
                  onChange={(e) => update(r.key, { location: e.target.value as Location, useBy: null })}
                  className="rounded-lg border-2 border-sage bg-white px-3 py-2"
                >
                  {LOCATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <input
                  aria-label="Use by" type="date" value={r.useBy ?? auto}
                  onChange={(e) => update(r.key, { useBy: e.target.value })}
                  className="rounded-lg border-2 border-sage bg-white px-3 py-2"
                />
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button" className="btn btn-outline"
        onClick={() => setRows([...rows, { key: nextKey++, name: "", qty: 1, unit: "pieces", measure: "count", location: place === "auto" ? "fridge" : place, useBy: null }])}
      >
        + Add a line
      </button>

      {result && !result.ok && <p role="status" className="font-semibold text-cherry">{result.message}</p>}

      <div className="flex gap-3 border-t-2 border-sage pt-4">
        <button type="button" className="btn" disabled={pending || rows.length === 0} onClick={save}>
          {pending ? "Saving…" : `Save ${rows.length} item${rows.length === 1 ? "" : "s"}`}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => setRows(null)}>Back to the list</button>
      </div>
    </div>
  );
}

function SaveResult({ result, pending, onUndo }: { result: StockResult; pending: boolean; onUndo: (group: string) => void }) {
  return (
    <div role="status" className="paper flex flex-wrap items-center gap-3 p-3">
      <span className={result.ok ? "font-semibold" : "font-semibold text-cherry"}>{result.message}</span>
      {result.ok && result.group && (
        <button type="button" className="btn btn-outline min-h-0 px-3 py-1" disabled={pending} onClick={() => onUndo(result.group!)}>
          Undo
        </button>
      )}
    </div>
  );
}
