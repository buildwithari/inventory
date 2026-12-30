"use client";

import Link from "next/link";
import { useState, useTransition, type CSSProperties } from "react";
import { Confetti } from "@/components/confetti";
import { DishImage } from "@/components/recipes/dish-image";
import { useToast } from "@/components/toaster";
import { changedAmounts, cookLines, type CookEdit } from "@/lib/food/cook";
import { LEVELS, formatNumber, formatQty, levelLabel } from "@/lib/food/quantity";
import { readiness, scaledQty, type Recipe } from "@/lib/food/recipe";
import { totalQty } from "@/lib/food/stock";
import type { ItemWithBatches } from "@/lib/food/types";
import { unitLabel } from "@/lib/food/units";
import { cookRecipe, saveCookAmounts, undoCook } from "../../actions";

type Stage = "cooking" | "review" | "done";

export function CookFlow({ recipe, items, startServings, imageUrl }: { recipe: Recipe; items: ItemWithBatches[]; startServings: number; imageUrl?: string | null }) {
  const [servings, setServings] = useState(startServings);
  const [stage, setStage] = useState<Stage>("cooking");
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [edits, setEdits] = useState<Record<number, CookEdit>>({});
  const [error, setError] = useState<string | null>(null);
  const [askSave, setAskSave] = useState(false);
  const [party, setParty] = useState(0);
  const [pending, start] = useTransition();
  const toast = useToast();

  const { lines } = readiness(recipe, items, servings);
  const edit = (i: number, patch: CookEdit) => setEdits((e) => ({ ...e, [i]: { ...e[i], ...patch } }));
  const changes = changedAmounts(lines, servings, edits);

  function finish() {
    setError(null);
    start(async () => {
      const r = await cookRecipe(recipe.id, servings, cookLines(lines, servings, edits));
      if (!r.ok) { setError(r.message); return; }
      setParty((n) => n + 1);
      setStage("done");
      setAskSave(changes.length > 0);
      toast(`${recipe.name} is done. Pantry updated.`, { stamp: "Yum!", undo: () => undoCook(r.session) });
    });
  }

  if (stage === "done") {
    return (
      <div className="recipe-card mx-auto max-w-xl space-y-4 text-center">
        <Confetti key={party} />
        <div className="cooked-hop mx-auto w-40"><DishImage name={recipe.name} url={imageUrl} className="block aspect-[4/3] w-full rounded-lg" /></div>
        <p className="title-script pr-2 text-3xl text-cherry">Enjoy your {recipe.name}!</p>
        <p>The pantry has been updated. Changed your mind? Tap Undo on the note.</p>
        {askSave && (
          <div className="paper space-y-3 p-4" role="group" aria-label="Save amounts">
            <p className="font-semibold">You changed some amounts. Save these to the recipe too?</p>
            <div className="flex justify-center gap-3">
              <button type="button" className="btn" autoFocus onClick={() => setAskSave(false)}>No, just this time</button>
              <button
                type="button" className="btn btn-outline" disabled={pending}
                onClick={() => start(async () => {
                  const r = await saveCookAmounts(recipe.id, changes);
                  setAskSave(false);
                  toast(r.ok ? "Recipe amounts updated." : "Couldn't update the recipe.", { stamp: r.ok ? "Saved!" : "Oops" });
                })}
              >
                Yes, save them
              </button>
            </div>
          </div>
        )}
        <div className="flex justify-center gap-3">
          <Link href={`/fridge/recipes/${recipe.id}`} transitionTypes={["nav-back"]} className="btn btn-outline">Back to recipe</Link>
          <Link href="/fridge" transitionTypes={["nav-back"]} className="btn btn-outline">Pantry</Link>
        </div>
      </div>
    );
  }

  if (stage === "review") {
    return (
      <div className="recipe-card mx-auto max-w-xl space-y-4">
        <p className="title-script pr-2 text-3xl text-cherry">What did you use?</p>
        <p className="text-sm">Change anything that was different, then take it from the pantry.</p>
        <ul className="space-y-2">
          {lines.map((line, i) => {
            const e = edits[i] ?? {};
            const { ingredient: ing, item } = line;
            const have = item ? totalQty(item) : 0;
            const recipeQty = scaledQty(ing, servings);
            return (
              <li key={i} className={`rise rounded-lg bg-white/70 p-2 ring-1 ring-sage/40 ${e.skip ? "opacity-50" : ""}`} style={{ "--i": i } as CSSProperties}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold ${e.skip ? "line-through" : ""}`}>{ing.name}</span>
                  {item && have > 0 ? (
                    <label className="flex items-center gap-1 text-sm">
                      <input type="checkbox" checked={!!e.skip} onChange={(ev) => edit(i, { skip: ev.target.checked })} className="h-4 w-4 accent-olive" />
                      Didn&rsquo;t use
                    </label>
                  ) : (
                    <span className="text-sm">Not in the pantry</span>
                  )}
                </div>
                {item && have > 0 && !e.skip && (
                  item.measure === "level" ? (
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label={`${ing.name} level now`}>
                      <span>Now ({levelLabel(have)} before):</span>
                      {[{ label: "Same", value: null as number | null }, ...LEVELS.filter((l) => l.value < have).map((l) => ({ label: l.label, value: l.value as number | null })), { label: "Used up", value: 0 }].map((o) => (
                        <button
                          key={o.label} type="button" aria-pressed={(e.level ?? null) === o.value}
                          onClick={() => edit(i, { level: o.value })}
                          className={`pill rounded-full border-2 border-olive px-2 py-0.5 font-semibold ${(e.level ?? null) === o.value ? "bg-olive text-cream" : ""}`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <input
                        aria-label={`${ing.name} amount used`} type="number" inputMode="decimal" min="0" step="any"
                        value={e.amount === undefined ? (recipeQty ?? "") : (e.amount ?? "")}
                        onChange={(ev) => edit(i, { amount: ev.target.value === "" ? null : Number(ev.target.value) })}
                        className="w-20 rounded-lg border-2 border-sage bg-white px-2 py-1"
                        placeholder="to taste"
                      />
                      <span>{unitLabel(ing.unit, 2)}</span>
                      {line.take === null && (
                        <>
                          <span>· take from pantry:</span>
                          <input
                            aria-label={`${ing.name} amount in ${item.unit}`} type="number" inputMode="decimal" min="0" step="any"
                            value={e.take ?? ""} onChange={(ev) => edit(i, { take: ev.target.value === "" ? null : Number(ev.target.value) })}
                            className="w-20 rounded-lg border-2 border-sage bg-white px-2 py-1" placeholder="0"
                          />
                          <span>{unitLabel(item.unit, 2)}</span>
                        </>
                      )}
                      <span className="w-full text-xs">In the pantry: {formatQty(have, item.measure, item.unit)}</span>
                    </div>
                  )
                )}
              </li>
            );
          })}
        </ul>
        {error && <p className="font-semibold text-cherry" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn" disabled={pending} onClick={finish}>{pending ? "Updating…" : "Take from pantry"}</button>
          <button type="button" className="btn btn-outline" disabled={pending} onClick={() => setStage("cooking")}>Back to steps</button>
        </div>
      </div>
    );
  }

  const allDone = recipe.steps.length > 0 && doneSteps.size === recipe.steps.length;
  return (
    <div className="recipe-card mx-auto max-w-xl space-y-4">
      <h2 className="title-script pr-2 text-3xl text-cherry">{recipe.name}</h2>
      <div className="flex items-center gap-3">
        <span className="font-semibold">Cooking for</span>
        <button type="button" className="btn btn-outline h-9 min-h-0 w-9 p-0" aria-label="Fewer servings" onClick={() => setServings((s) => Math.max(1, s - 1))}>−</button>
        <span className="w-6 text-center text-lg font-semibold" aria-live="polite">{servings}</span>
        <button type="button" className="btn btn-outline h-9 min-h-0 w-9 p-0" aria-label="More servings" onClick={() => setServings((s) => Math.min(50, s + 1))}>+</button>
      </div>

      <section>
        <h3 className="text-lg font-semibold">You&rsquo;ll need</h3>
        <ul className="columns-2 gap-4 text-sm">
          {lines.map(({ ingredient: ing, status }, i) => {
            const q = scaledQty(ing, servings);
            return (
              <li key={i} className={status === "missing" ? "text-cherry" : ""}>
                {q != null ? `${formatNumber(q)} ${unitLabel(ing.unit, q)} ` : ""}{ing.name}{status === "missing" ? " (missing)" : ""}
              </li>
            );
          })}
        </ul>
      </section>

      {recipe.steps.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold">Steps <span className="text-sm font-normal">(tap each one as you go)</span></h3>
          <ol className="space-y-1">
            {recipe.steps.map((s, i) => {
              const done = doneSteps.has(i);
              return (
                <li key={i}>
                  <button
                    type="button" aria-pressed={done}
                    onClick={() => setDoneSteps((d) => { const n = new Set(d); if (done) n.delete(i); else n.add(i); return n; })}
                    className={`step flex w-full gap-2 rounded-lg px-2 py-1 text-left ${done ? "step-done" : ""}`}
                  >
                    <span className="step-dot" aria-hidden>{done ? "✓" : i + 1}</span>
                    <span className={done ? "line-through decoration-cherry/60 decoration-2" : ""}>{s}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <button type="button" className={`btn w-full ${allDone ? "nudge" : ""}`} onClick={() => setStage("review")}>Cooked it!</button>
    </div>
  );
}
