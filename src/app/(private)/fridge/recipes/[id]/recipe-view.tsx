"use client";

import Link from "next/link";
import { useState } from "react";
import { RecipeArt } from "@/components/recipes/recipe-art";
import { formatNumber } from "@/lib/food/quantity";
import { readiness, scaledQty, type Recipe } from "@/lib/food/recipe";
import { flags } from "@/lib/food/stock";
import type { ItemWithBatches } from "@/lib/food/types";
import { unitLabel } from "@/lib/food/units";

export function RecipeView({ recipe, items, today }: { recipe: Recipe; items: ItemWithBatches[]; today: string }) {
  const [servings, setServings] = useState(recipe.base_servings);
  const { ready, lines } = readiness(recipe, items, servings);

  return (
    <article className="recipe-card mx-auto max-w-xl space-y-4">
      <RecipeArt name={recipe.name} className="-ml-1 block aspect-[16/9] w-full rounded-lg" />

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
        <ul>
          {lines.map(({ ingredient: ing, item, status }, i) => {
            const qty = scaledQty(ing, servings);
            const soon = item && flags(item, today).some((f) => f === "use-soon" || f === "expired");
            return (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span>
                  {qty != null ? `${formatNumber(qty)} ${unitLabel(ing.unit, qty)} ` : ""}
                  <span className="font-semibold">{ing.name}</span>
                  {qty == null && <span className="text-sm"> (to taste)</span>}
                </span>
                <span className="flex gap-1 text-xs font-semibold">
                  {ing.optional && <span className="rounded-full border border-olive px-2">Optional</span>}
                  {status === "missing" && !ing.optional && <span className="rounded-full bg-cherry px-2 text-cream">Missing</span>}
                  {status === "missing" && ing.optional && <span className="rounded-full border border-dashed border-olive px-2">Not in stock</span>}
                  {status === "short" && <span className="rounded-full bg-cherry px-2 text-cream">Running low</span>}
                  {status === "ok" && soon && <span className="nudge rounded-full bg-cherry px-2 text-cream">Use soon</span>}
                </span>
              </li>
            );
          })}
        </ul>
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
