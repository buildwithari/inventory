"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveRecipe, type SaveMode } from "@/app/(private)/fridge/recipes/actions";
import { inputClass } from "@/components/food/fields";
import { MEAL_TYPES } from "@/lib/food/recipe";
import { neverFoodsIn, type RecipeDraft } from "@/lib/food/recipe-input";
import { RECIPE_UNIT_CHOICES } from "@/lib/food/units";

type Ingredient = RecipeDraft["ingredients"][number] & { key: number };
let nextKey = 1;

const emptyIngredient = (): Ingredient => ({ key: nextKey++, name: "", amount: "", unit: "", optional: false });

type Props = {
  initial: RecipeDraft;
  neverFoods: string[];
  editing?: { id: string; seen: string };
  cancelHref: string;
};

export function RecipeForm({ initial, neverFoods, editing, cancelHref }: Props) {
  const [d, setD] = useState<Omit<RecipeDraft, "ingredients" | "steps"> & { steps: string }>({
    ...initial,
    steps: initial.steps.join("\n"),
  });
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    initial.ingredients.length ? initial.ingredients.map((i) => ({ ...i, key: nextKey++ })) : [emptyIngredient(), emptyIngredient()],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));
  const setIng = (key: number, patch: Partial<Ingredient>) => setIngredients((is) => is.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const never = neverFoodsIn(ingredients.map((i) => i.name), neverFoods);

  function submit(mode: SaveMode) {
    setError(null);
    const draft: RecipeDraft = { ...d, steps: d.steps.split("\n"), ingredients: ingredients.map((i) => ({ name: i.name, amount: i.amount, unit: i.unit, optional: i.optional })) };
    start(async () => {
      const r = await saveRecipe(draft, { mode, id: editing?.id, seen: editing?.seen });
      if (r && !r.ok) setError(r.message); // on success the action redirects
    });
  }

  return (
    <form className="recipe-card mx-auto max-w-xl space-y-5" onSubmit={(e) => { e.preventDefault(); submit(editing ? "replace" : "new"); }}>
      <label className="block">
        <span className="font-semibold">Dish name</span>
        <input required value={d.name} onChange={(e) => set("name", e.target.value)} className={inputClass} placeholder="Dal tadka" />
      </label>

      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-1 block">
          <span className="font-semibold">Cuisine</span>
          <input value={d.cuisine} onChange={(e) => set("cuisine", e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="font-semibold">Minutes</span>
          <input type="number" inputMode="numeric" min="1" value={d.minutes ?? ""} onChange={(e) => set("minutes", e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="font-semibold">Serves</span>
          <input type="number" inputMode="decimal" min="1" step="any" required value={d.servings} onChange={(e) => set("servings", e.target.value)} className={inputClass} />
        </label>
      </div>

      <fieldset>
        <legend className="font-semibold">Good for</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {MEAL_TYPES.map((m) => {
            const on = d.meal_types.includes(m);
            return (
              <button
                key={m} type="button" aria-pressed={on}
                onClick={() => set("meal_types", on ? d.meal_types.filter((x) => x !== m) : [...d.meal_types, m])}
                className={`pill rounded-full border-2 border-olive px-3 py-1 font-semibold capitalize ${on ? "bg-olive text-cream" : "bg-cream"}`}
              >
                {m}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={d.needs_soaking} onChange={(e) => set("needs_soaking", e.target.checked)} className="h-5 w-5 accent-olive" />
        <span className="font-semibold">Needs soaking the night before</span>
      </label>

      <fieldset className="space-y-2">
        <legend className="font-semibold">Ingredients, for {d.servings || "?"} servings</legend>
        <p className="text-sm">Leave the amount empty for &ldquo;to taste&rdquo;.</p>
        <datalist id="recipe-units">
          {RECIPE_UNIT_CHOICES.map((u) => <option key={u} value={u} />)}
        </datalist>
        <ul className="space-y-2">
          {ingredients.map((i) => (
            <li key={i.key} className="rise space-y-2 rounded-lg bg-white/70 p-2 ring-1 ring-sage/40">
              <div className="flex items-center gap-2">
                <input aria-label="Ingredient" value={i.name} onChange={(e) => setIng(i.key, { name: e.target.value })} className="min-w-0 flex-1 rounded-lg border-2 border-sage bg-white px-2 py-1 font-semibold" placeholder="Toor dal" />
                <button type="button" aria-label={`Remove ${i.name || "ingredient"}`} className="btn btn-outline min-h-0 px-2 py-0.5 text-sm" onClick={() => setIngredients(ingredients.filter((x) => x.key !== i.key))}>✕</button>
              </div>
              <div className="flex items-center gap-2">
                <input aria-label="Amount" type="number" inputMode="decimal" min="0" step="any" value={i.amount ?? ""} onChange={(e) => setIng(i.key, { amount: e.target.value })} className="w-20 rounded-lg border-2 border-sage bg-white px-2 py-1" placeholder="1" />
                <input aria-label="Unit" list="recipe-units" value={i.unit} onChange={(e) => setIng(i.key, { unit: e.target.value })} className="w-28 rounded-lg border-2 border-sage bg-white px-2 py-1" placeholder="cups" />
                <label className="ml-auto flex items-center gap-1 text-sm">
                  <input type="checkbox" checked={i.optional} onChange={(e) => setIng(i.key, { optional: e.target.checked })} className="h-4 w-4 accent-olive" />
                  Optional
                </label>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-outline min-h-0 px-3 py-1 text-sm" onClick={() => setIngredients([...ingredients, emptyIngredient()])}>
          + Ingredient
        </button>
        {never.length > 0 && (
          <p className="font-semibold text-cherry" role="alert">Heads up: {never.join(", ")} is on your never list.</p>
        )}
      </fieldset>

      <label className="block">
        <span className="font-semibold">Steps</span>
        <textarea rows={6} value={d.steps} onChange={(e) => set("steps", e.target.value)} className={inputClass} placeholder={"One step per line"} />
      </label>

      {error && <p className="font-semibold text-cherry" role="alert">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {editing ? (
          <>
            <button type="submit" className="btn" disabled={pending}>{pending ? "Saving…" : "Replace"}</button>
            <button type="button" className="btn btn-outline" disabled={pending} onClick={() => submit("version")}>Save as my version</button>
          </>
        ) : (
          <button type="submit" className="btn" disabled={pending}>{pending ? "Saving…" : "Save recipe"}</button>
        )}
        <Link href={cancelHref} transitionTypes={["nav-back"]} className="btn btn-outline">Cancel</Link>
      </div>
    </form>
  );
}
