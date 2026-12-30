"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { DishImage } from "@/components/recipes/dish-image";
import { MEAL_TYPES, type MealType } from "@/lib/food/recipe";

export type RecipeSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  cuisine: string;
  minutes: number | null;
  meal_types: MealType[];
  needs_soaking: boolean;
  is_new: boolean;
  ingredients: string[];
  ready: boolean;
  missing: string[];
  short: string[];
};

const TILTS = ["-1.5deg", "1deg", "-0.5deg", "1.5deg"];

export function RecipeList({ recipes }: { recipes: RecipeSummary[] }) {
  const [query, setQuery] = useState("");
  const [meal, setMeal] = useState<MealType | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter(
      (r) =>
        (!meal || r.meal_types.includes(meal)) &&
        (!q || r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q) || r.ingredients.some((i) => i.toLowerCase().includes(q))),
    );
  }, [recipes, query, meal]);

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by dish, cuisine or ingredient"
        aria-label="Search recipes"
        className="block w-full rounded-full border-2 border-sage bg-white px-4 py-2"
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Meal">
        {[null, ...MEAL_TYPES].map((m) => (
          <button
            key={m ?? "all"}
            type="button"
            aria-pressed={meal === m}
            onClick={() => setMeal(m)}
            className={`rounded-full border-2 border-olive px-3 py-1 text-sm font-semibold capitalize ${meal === m ? "bg-olive text-cream" : ""}`}
          >
            {m ?? "Any meal"}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="py-6 text-center">No recipes match that. ✿</p>}

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {shown.map((r, i) => (
          <li key={r.id} className="rise" style={{ "--i": i } as CSSProperties}>
            <Link
              href={`/fridge/recipes/${r.id}`}
              transitionTypes={["nav-forward"]}
              className="mini-card block overflow-hidden rounded-xl bg-[#fffdf6] shadow-md ring-1 ring-olive/10"
              style={{ "--tilt": TILTS[i % TILTS.length] } as CSSProperties}
            >
              <div className="relative">
                <DishImage name={r.name} url={r.imageUrl} className="block aspect-[4/3] w-full" />
                {r.is_new && <span className="absolute left-2 top-2 rounded-full bg-cherry px-2 text-xs font-semibold text-cream">New</span>}
              </div>
              <div className="space-y-1 p-3">
                <p className="font-semibold leading-snug">{r.name}</p>
                <p className="text-xs">
                  {[r.cuisine, r.minutes ? `${r.minutes} min` : null, r.needs_soaking ? "soak first" : null].filter(Boolean).join(" · ")}
                </p>
                {r.ready ? (
                  <p className="text-sm font-semibold">✓ Ready to cook</p>
                ) : (
                  <p className="text-sm font-semibold text-cherry">
                    Needs {[...r.missing, ...r.short].slice(0, 2).join(", ")}
                    {r.missing.length + r.short.length > 2 ? ` +${r.missing.length + r.short.length - 2}` : ""}
                  </p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
