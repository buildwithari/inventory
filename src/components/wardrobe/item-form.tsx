"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteClothingItem, saveClothingItem } from "@/app/(private)/wardrobe/actions";
import { useToast } from "@/components/toaster";
import { KIND_LABEL, KINDS, OCCASIONS, SEASONS, STYLES, WARMTH, type ClothingItem } from "@/lib/wardrobe/types";

const STYLE_LABEL = { fem: "Fem", masc: "Masc", common: "Common" } as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// Edit an item's details. In Review, the main button also moves it into the closet.
export function ItemForm({ item, mode, onDone }: { item: ClothingItem; mode: "review" | "edit"; onDone?: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState(() => ({
    name: item.name, kind: item.kind, colour: item.colour, pattern: item.pattern,
    seasons: item.seasons, occasions: item.occasions, style: item.style, warmth: item.warmth,
  }));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((old) => ({ ...old, [k]: v }));
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const busy = pending || item.status === "processing";

  function save(approve: boolean) {
    setError(null);
    start(async () => {
      const r = await saveClothingItem(item.id, item.updated_at, f, approve);
      if (!r.ok) return setError(r.message);
      toast(r.message, { stamp: approve ? "Hung up!" : "Saved" });
      onDone?.();
      router.refresh();
    });
  }

  function remove() {
    if (!confirm(`Remove ${item.name} from your wardrobe?`)) return;
    start(async () => {
      const r = await deleteClothingItem(item.id);
      if (!r.ok) return setError(r.message);
      toast(r.message);
      if (mode === "edit") router.push("/wardrobe");
      else router.refresh();
    });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(mode === "review"); }} className="space-y-3">
      <label className="block">
        <span className="font-semibold">Name</span>
        <input value={f.name} onChange={(e) => set("name", e.target.value)} required maxLength={80}
          className="mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="font-semibold">Type</span>
          <select value={f.kind} onChange={(e) => set("kind", e.target.value as ClothingItem["kind"])}
            className="mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2">
            {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="font-semibold">Warmth</span>
          <select value={f.warmth} onChange={(e) => set("warmth", e.target.value as ClothingItem["warmth"])}
            className="mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2">
            {WARMTH.map((w) => <option key={w} value={w}>{cap(w)}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="font-semibold">Colour</span>
          <input value={f.colour} onChange={(e) => set("colour", e.target.value)} maxLength={40}
            className="mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2" />
        </label>
        <label className="block">
          <span className="font-semibold">Pattern</span>
          <input value={f.pattern} onChange={(e) => set("pattern", e.target.value)} maxLength={40}
            className="mt-1 block w-full rounded-lg border-2 border-sage bg-white px-3 py-2" />
        </label>
      </div>
      <Pills legend="Style" type="radio" options={STYLES.map((s) => [s, STYLE_LABEL[s]])} chosen={[f.style]}
        onPick={(v) => set("style", v as ClothingItem["style"])}
        hint="Masc outfits never use fem items. Common works in both." />
      <Pills legend="Seasons" options={SEASONS.map((s) => [s, s === "all" ? "All year" : cap(s)])} chosen={f.seasons}
        onPick={(v) => set("seasons", v === "all" ? ["all"] : toggle(f.seasons.filter((s) => s !== "all"), v as ClothingItem["seasons"][number]))} />
      <Pills legend="Occasions" options={OCCASIONS.map((o) => [o, cap(o)])} chosen={f.occasions}
        onPick={(v) => set("occasions", toggle(f.occasions, v as ClothingItem["occasions"][number]))} />
      {error && <p role="alert" className="font-semibold text-cherry">{error}</p>}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button className="btn" disabled={busy}>{pending ? "Saving…" : mode === "review" ? "✓ Add to closet" : "Save"}</button>
        {mode === "review" && (
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => save(false)}>Save for later</button>
        )}
        <button type="button" className="ml-auto text-sm font-semibold text-cherry underline" disabled={pending} onClick={remove}>
          Remove
        </button>
      </div>
    </form>
  );
}

function Pills({ legend, options, chosen, onPick, type = "checkbox", hint }: {
  legend: string; options: [string, string][]; chosen: string[]; onPick: (v: string) => void; type?: "checkbox" | "radio"; hint?: string;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      {hint && <p className="text-sm">{hint}</p>}
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label key={v} className="cursor-pointer">
            <input type={type} name={legend} checked={chosen.includes(v)} onChange={() => onPick(v)} className="peer sr-only" />
            <span className="pill inline-block rounded-full border-2 border-olive bg-cream px-3 py-1 font-semibold peer-checked:bg-olive peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-cherry">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
