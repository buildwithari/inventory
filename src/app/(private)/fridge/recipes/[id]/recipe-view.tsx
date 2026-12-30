"use client";

import Link from "next/link";
import { useState } from "react";
import { DishImage } from "@/components/recipes/dish-image";
import { IngredientList } from "@/components/recipes/ingredient-list";
import { readiness, type Recipe } from "@/lib/food/recipe";
import type { ItemWithBatches } from "@/lib/food/types";

export function RecipeView({ recipe, items, today, imageUrl }: { recipe: Recipe; items: ItemWithBatches[]; today: string; imageUrl?: string | null }) {
  const [servings, setServings] = useState(recipe.base_servings);
  const { ready, lines } = readiness(recipe, items, servings);

  return (
    <article className="recipe-card mx-auto max-w-xl space-y-4">
      <DishImage name={recipe.name} url={imageUrl} credit={recipe.image_credit} className="-ml-1 block aspect-[16/9] w-full rounded-lg" />

      <header>
        <h2 className="title-script pr-2 text-3xl leading-snug text-cherry">{recipe.name}</h2>
        <p className="text-sm">
          {[recipe.cuisine, recipe.minutes ? `${recipe.minutes} min` : null, ...recipe.meal_types].filter(Boolean).join(" · ")}
        </p>
        {recipe.needs_soaking && <p className="text-sm font-semibold">Needs soaking ahead</p>}
        <p className={`mt-1 font-semibold ${ready ? "" : "text-cherry"}`}>{ready ? "✓ Ready to cook" : "Missing something (see below)"}</p>
      </header>

      <div className="flex items-center gap-3">
        <span className="font-semibold">Servings</span>
        <button type="button" className="btn btn-outline min-h-0 h-9 w-9 p-0" aria-label="Fewer servings" onClick={() => setServings((s) => Math.max(1, s - 1))}>−</button>
        <span className="w-6 text-center text-lg font-semibold" aria-live="polite">{servings}</span>
        <button type="button" className="btn btn-outline min-h-0 h-9 w-9 p-0" aria-label="More servings" onClick={() => setServings((s) => s + 1)}>+</button>
      </div>

      <section>
        <h3 className="text-lg font-semibold">Ingredients</h3>
        <IngredientList lines={lines} servings={servings} today={today} />
      </section>

      <Link href={`/fridge/recipes/${recipe.id}/cook?servings=${servings}`} transitionTypes={["nav-forward"]} className="btn w-full">
        Cook this for {servings}
      </Link>

      {recipe.steps.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold">Steps</h3>
          <ol className="list-decimal pl-5">
            {recipe.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>
      )}
    </article>
  );
}
