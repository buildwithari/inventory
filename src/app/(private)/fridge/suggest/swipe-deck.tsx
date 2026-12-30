"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type PointerEvent } from "react";
import { IngredientList } from "@/components/recipes/ingredient-list";
import { DishImage } from "@/components/recipes/dish-image";
import { useToast } from "@/components/toaster";
import { MEAL_TYPES, type MealType, type Recipe } from "@/lib/food/recipe";
import { suggest, type Profile, type Suggestion } from "@/lib/food/suggest";
import type { ItemWithBatches } from "@/lib/food/types";
import { addMissingToShopping } from "../shopping/actions";

const THRESHOLD = 90; // px of drag that counts as a swipe

type Props = { recipes: Recipe[]; items: ItemWithBatches[]; profile: Profile; startMeal: MealType; today: string; images: Record<string, string> };

export function SwipeDeck({ recipes, items, profile, startMeal, today, images }: Props) {
  const router = useRouter();
  const [meal, setMeal] = useState<MealType>(startMeal);
  const [under30, setUnder30] = useState(false);
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  const deck = useMemo(() => suggest(recipes, items, profile, { meal, under30, today }), [recipes, items, profile, meal, under30, today]);
  const card = deck[index];
  const next = deck[index + 1];

  const reduced = useRef(false);
  useEffect(() => { reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);

  // Left: not now (next dish). Right: open the full recipe.
  function go(dir: "left" | "right") {
    if (!card || leaving) return;
    const finish = () => {
      setLeaving(null);
      setDrag(0);
      if (dir === "left") setIndex((i) => i + 1);
      else router.push(`/fridge/recipes/${card.recipe.id}`, { transitionTypes: ["nav-forward"] });
    };
    if (reduced.current) return finish();
    setLeaving(dir);
    setTimeout(finish, 260);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, button, a")) return;
      if (e.key === "ArrowLeft") go("left");
      if (e.key === "ArrowRight") go("right");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function onDown(e: PointerEvent) {
    if ((e.target as HTMLElement).closest("button, a")) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  }
  function onMove(e: PointerEvent) {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    // Mostly vertical movement is a scroll of the card, not a swipe.
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - s.y)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag(dx);
  }
  function onUp(e: PointerEvent) {
    const s = start.current;
    if (!s) return;
    start.current = null;
    const moved = Math.hypot(e.clientX - s.x, e.clientY - s.y);
    if (drag === 0 && moved < 8) return go("right"); // a tap
    if (drag <= -THRESHOLD) go("left");
    else if (drag >= THRESHOLD) go("right");
    else setDrag(0);
  }

  const pick = (m: MealType) => { setMeal(m); setIndex(0); };
  const offset = leaving === "left" ? -600 : leaving === "right" ? 600 : drag;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Meal">
        {MEAL_TYPES.map((m) => (
          <button
            key={m} type="button" aria-pressed={meal === m} onClick={() => pick(m)}
            className={`pill rounded-full border-2 border-olive px-3 py-1 font-semibold capitalize ${meal === m ? "bg-olive text-cream" : ""}`}
          >
            {m}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={under30} onChange={(e) => { setUnder30(e.target.checked); setIndex(0); }} className="h-5 w-5 accent-olive" />
          Under 30 minutes
        </label>
      </div>

      {!card ? (
        <EndOfDeck empty={deck.length === 0} onAgain={() => setIndex(0)} />
      ) : (
        <>
          <div className="relative mx-auto max-w-md">
            {next && (
              <div className="swipe-card swipe-under absolute inset-0" aria-hidden>
                <DishImage name={next.recipe.name} url={images[next.recipe.id]} className="block aspect-[4/3] w-full" />
              </div>
            )}
            <div
              key={card.recipe.id}
              className={`swipe-card relative ${leaving || drag === 0 ? "swipe-settle" : ""}`}
              style={{ transform: `translateX(${offset}px) rotate(${offset / 18}deg)` }}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { start.current = null; setDrag(0); }}
              aria-roledescription="dish card" aria-label={card.recipe.name}
            >
              <span className="swipe-stamp swipe-stamp-no" style={{ opacity: Math.min(Math.max(-drag / THRESHOLD, 0), 1) }} aria-hidden>Not now</span>
              <span className="swipe-stamp swipe-stamp-yes" style={{ opacity: Math.min(Math.max(drag / THRESHOLD, 0), 1) }} aria-hidden>Ooh, yes</span>
              <DishCard s={card} today={today} imageUrl={images[card.recipe.id]} />
            </div>
          </div>
          {/* Hidden from view, but there for screen readers and keyboard users. */}
          <div className="sr-only">
            <button type="button" onClick={() => go("left")}>Not now, show the next dish</button>
            <button type="button" onClick={() => go("right")}>Open the {card.recipe.name} recipe</button>
          </div>
          <p className="text-center text-sm">{index + 1} of {deck.length} · swipe left for the next dish, tap to open</p>
        </>
      )}
    </div>
  );
}

function DishCard({ s, today, imageUrl }: { s: Suggestion; today: string; imageUrl?: string }) {
  const { recipe, readiness, useSoon } = s;
  const toast = useToast();
  const [pending, start] = useTransition();
  const [added, setAdded] = useState(false);
  const missing = [...readiness.missing, ...readiness.short];

  return (
    <div className="max-h-[70vh] overflow-y-auto overscroll-contain">
      <div className="relative">
        <DishImage name={recipe.name} url={imageUrl} credit={recipe.image_credit} className="pointer-events-none block aspect-[4/3] w-full select-none" />
        {useSoon.length > 0 && (
          <span className="nudge absolute left-3 top-3 rounded-full bg-cherry px-3 py-0.5 text-sm font-semibold text-cream">
            Uses up {useSoon.slice(0, 2).join(" & ")}
          </span>
        )}
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h2 className="title-script pr-2 text-3xl leading-snug text-cherry">{recipe.name}</h2>
          <p className="text-sm">
            {[recipe.cuisine, recipe.minutes ? `${recipe.minutes} min` : null, `serves ${recipe.base_servings}`, recipe.needs_soaking ? "soak first" : null].filter(Boolean).join(" · ")}
          </p>
          <p className={`font-semibold ${readiness.ready ? "" : "text-cherry"}`}>
            {readiness.ready ? "✓ Ready to cook" : `Missing ${missing.join(", ")}`}
          </p>
        </div>

        {!readiness.ready && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button" className="btn btn-outline min-h-0 px-3 py-1 text-sm" disabled={pending || added}
              onClick={() => start(async () => {
                const r = await addMissingToShopping(missing, recipe.name);
                setAdded(r.ok);
                toast(r.ok ? (r.added ? `Added ${r.added} to the shopping list.` : "Already on the shopping list.") : "Couldn't add to the list.", { stamp: r.ok ? "Noted!" : "Oops" });
              })}
            >
              {added ? "✓ On the list" : "Add to shopping list"}
            </button>
            <Link href={`/fridge/recipes/${recipe.id}/cook`} transitionTypes={["nav-forward"]} className="btn min-h-0 px-3 py-1 text-sm">Cook anyway</Link>
          </div>
        )}

        <p className="text-xs">Scroll down for ingredients ↓</p>
        <section>
          <h3 className="font-semibold">Ingredients</h3>
          <IngredientList lines={readiness.lines} servings={recipe.base_servings} today={today} />
        </section>
      </div>
    </div>
  );
}

function EndOfDeck({ empty, onAgain }: { empty: boolean; onAgain: () => void }) {
  return (
    <div className="recipe-card mx-auto max-w-md space-y-3 text-center">
      <p className="text-5xl" aria-hidden>🍽️</p>
      {empty ? (
        <>
          <p className="title-script pr-1 text-2xl text-cherry">No dishes for this one yet</p>
          <p>Try another meal, turn off Under 30 minutes, or add a recipe.</p>
          <Link href="/fridge/recipes/new" transitionTypes={["nav-forward"]} className="btn">+ Add recipe</Link>
        </>
      ) : (
        <>
          <p className="title-script pr-1 text-2xl text-cherry">That&rsquo;s every dish</p>
          <p>Nothing caught your eye? Have another look.</p>
          <button type="button" className="btn" onClick={onAgain}>Start again</button>
        </>
      )}
    </div>
  );
}
