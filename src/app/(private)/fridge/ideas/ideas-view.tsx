"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type CSSProperties } from "react";
import { Confetti } from "@/components/confetti";
import { DishImage } from "@/components/recipes/dish-image";
import { useToast } from "@/components/toaster";
import { generateIdeas } from "./actions";

type Idea = { id: string; name: string; cuisine: string; minutes: number | null; imageUrl: string | null; ready: boolean; needs: string[] };

const THINKING = ["Flipping through the recipe tin…", "Peeking in the fridge…", "Asking the spice box…", "Tasting as we go…"];
const TILTS = ["-1.5deg", "1deg", "-0.5deg", "1.5deg"];

export function IdeasView({ cuisines, ideas, aiOn }: { cuisines: string[]; ideas: Idea[]; aiOn: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [picked, setPicked] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [party, setParty] = useState(0);
  const [tick, setTick] = useState(0);
  const [pending, start] = useTransition();

  const options = [...cuisines, ...picked.filter((p) => !cuisines.includes(p))];
  const toggle = (c: string) => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  function go() {
    setError(null);
    const timer = setInterval(() => setTick((t) => t + 1), 2500);
    start(async () => {
      const r = await generateIdeas(picked);
      clearInterval(timer);
      if (!r.ok) { setError(r.message); return; }
      setParty((n) => n + 1);
      toast(r.message, { stamp: "Ooh!" });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {party > 0 && <Confetti key={party} />}
      <section className="recipe-card space-y-3">
        <h2 className="title-script pr-2 text-3xl text-cherry">What shall we try?</h2>
        <p className="text-sm">Pick one or more cuisines. Ideas are made mostly from what&rsquo;s in your pantry.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Cuisines">
          {options.map((c) => (
            <button
              key={c} type="button" aria-pressed={picked.includes(c)} onClick={() => toggle(c)}
              className={`pill rounded-full border-2 border-olive px-3 py-1 font-semibold ${picked.includes(c) ? "bg-olive text-cream" : "bg-cream"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => { e.preventDefault(); const c = extra.trim(); if (c && !picked.includes(c)) setPicked([...picked, c]); setExtra(""); }}
        >
          <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Another cuisine…" aria-label="Add another cuisine" className="min-w-0 flex-1 rounded-full border-2 border-sage bg-white px-4 py-1.5" />
          <button className="btn btn-outline min-h-0 px-3 py-1" disabled={!extra.trim()}>Add</button>
        </form>
        {aiOn ? (
          <button type="button" className="btn w-full" disabled={pending || !picked.length} onClick={go}>
            {pending ? THINKING[tick % THINKING.length] : ideas.length ? "✨ Get new ideas" : "✨ Get ideas"}
          </button>
        ) : (
          <p className="font-semibold">Recipe ideas need AI. Add a Claude key to turn them on (see the README).</p>
        )}
        {ideas.length > 0 && !pending && <p className="text-xs">New ideas replace the ones below that you haven&rsquo;t cooked.</p>}
        {error && <p className="font-semibold text-cherry" role="alert">{error}</p>}
      </section>

      {ideas.length > 0 && (
        <section className="space-y-2">
          <p className="text-sm">Cook one and it&rsquo;s saved to your recipes.</p>
          <ul className={`grid grid-cols-2 gap-4 sm:grid-cols-3 ${pending ? "opacity-50" : ""}`}>
            {ideas.map((r, i) => (
              <li key={r.id} className="rise" style={{ "--i": i } as CSSProperties}>
                <Link
                  href={`/fridge/recipes/${r.id}`} transitionTypes={["nav-forward"]}
                  className="mini-card block overflow-hidden rounded-xl bg-[#fffdf6] shadow-md ring-1 ring-olive/10"
                  style={{ "--tilt": TILTS[i % TILTS.length] } as CSSProperties}
                >
                  <div className="relative">
                    <DishImage name={r.name} url={r.imageUrl} className="block aspect-[4/3] w-full" />
                    <span className="absolute left-2 top-2 rounded-full bg-cherry px-2 text-xs font-semibold text-cream">New</span>
                  </div>
                  <div className="space-y-1 p-3">
                    <p className="font-semibold leading-snug">{r.name}</p>
                    <p className="text-xs">{[r.cuisine, r.minutes ? `${r.minutes} min` : null].filter(Boolean).join(" · ")}</p>
                    {r.ready ? <p className="text-sm font-semibold">✓ Ready to cook</p> : <p className="text-sm font-semibold text-cherry">Needs {r.needs.slice(0, 2).join(", ")}{r.needs.length > 2 ? ` +${r.needs.length - 2}` : ""}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
