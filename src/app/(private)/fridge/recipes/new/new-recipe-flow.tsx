"use client";

import { useState, useTransition } from "react";
import { inputClass } from "@/components/food/fields";
import { RecipeForm } from "@/components/recipes/recipe-form";
import type { RecipeDraft } from "@/lib/food/recipe-input";
import { readRecipe } from "../actions";

// Paste a recipe to fill in the form, or skip straight to typing it in.
export function NewRecipeFlow({ blank, neverFoods }: { blank: RecipeDraft; neverFoods: string[] }) {
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();

  if (draft) {
    return (
      <div className="space-y-4">
        {note && <p className="paper mx-auto max-w-xl p-3 text-sm" role="status">{note}</p>}
        <RecipeForm key={round} initial={{ ...blank, ...draft, cuisine: draft.cuisine || blank.cuisine }} neverFoods={neverFoods} cancelHref="/fridge/recipes" />
        <p className="text-center">
          <button type="button" className="underline decoration-sage decoration-2 underline-offset-4" onClick={() => setDraft(null)}>
            ← Paste a different recipe
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="recipe-card mx-auto max-w-xl space-y-4">
      <p className="title-script pr-1 text-2xl text-cherry">Paste a recipe</p>
      <label className="block">
        <span className="font-semibold">From a website, a message or your notes</span>
        <textarea
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={inputClass}
          placeholder={"Dal tadka\nServes 2\n\nIngredients\n1/2 cup toor dal\n2 tomatoes\n…\n\nMethod\n1. Rinse the dal…"}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn"
          disabled={!text.trim() || pending}
          onClick={() =>
            start(async () => {
              const { draft, usedAI } = await readRecipe(text);
              setNote(usedAI ? "Filled in from your recipe. Check it over, then save." : "Filled in without AI, so check the amounts and steps carefully.");
              setRound((n) => n + 1);
              setDraft(draft);
            })
          }
        >
          {pending ? "Reading…" : "Fill in the card"}
        </button>
        <button type="button" className="btn btn-outline" disabled={pending} onClick={() => { setNote(null); setRound((n) => n + 1); setDraft(blank); }}>
          I&rsquo;ll type it myself
        </button>
      </div>
    </div>
  );
}
