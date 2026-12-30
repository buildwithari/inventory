"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { chooseOriginal, retryPicture } from "@/app/(private)/wardrobe/actions";
import type { ClothingItem } from "@/lib/wardrobe/types";
import { ClothingImage } from "./clothing-image";
import { ItemForm } from "./item-form";

// One item in the Review tray: your photo beside the tidy picture, then its details.
export function ReviewCard({ item, originalUrl, cleanUrl, aiPictures }: {
  item: ClothingItem; originalUrl?: string; cleanUrl?: string; aiPictures: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const processing = item.status === "processing";
  const usingOriginal = item.use_original || !item.clean_path;

  const act = (fn: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => { const r = await fn(); setNote(r.ok ? null : r.message); router.refresh(); });

  return (
    <article className="paper rise space-y-3 p-4">
      <div className="grid grid-cols-2 gap-3">
        <figure className={`rounded-xl border-2 p-1 ${usingOriginal ? "border-olive" : "border-transparent"}`}>
          <ClothingImage url={originalUrl} alt={`Your photo of ${item.name}`} />
          <figcaption className="mt-1 text-center text-sm font-semibold">Your photo</figcaption>
        </figure>
        <figure className={`rounded-xl border-2 p-1 ${!usingOriginal ? "border-olive" : "border-transparent"}`}>
          {processing ? (
            <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-[#fbf6ee] text-center text-sm">
              <span className="text-3xl motion-safe:animate-spin [animation-duration:2.4s]" aria-hidden>✨</span>
              Tidying up…
            </div>
          ) : (
            <ClothingImage url={cleanUrl} alt={`Tidy picture of ${item.name}`} />
          )}
          <figcaption className="mt-1 text-center text-sm font-semibold">
            {processing ? "\u00a0" : cleanUrl ? "Tidy picture" : aiPictures ? "No tidy picture" : "Tidy pictures are off"}
          </figcaption>
        </figure>
      </div>
      {!processing && (
        <div className="flex flex-wrap gap-2 text-sm">
          {item.clean_path && (
            <button type="button" className="btn btn-outline" disabled={pending} onClick={() => act(() => chooseOriginal(item.id, !usingOriginal))}>
              {usingOriginal ? "Use the tidy picture" : "Use my photo"}
            </button>
          )}
          {aiPictures && (
            <button type="button" className="btn btn-outline" disabled={pending} onClick={() => act(() => retryPicture(item.id))}>
              {item.clean_path ? "↻ Try again" : "✨ Make a tidy picture"}
            </button>
          )}
        </div>
      )}
      {note && <p role="alert" className="font-semibold text-cherry">{note}</p>}
      {processing ? (
        <p className="text-sm">Reading the details from your photo…</p>
      ) : (
        <ItemForm key={item.updated_at} item={item} mode="review" />
      )}
    </article>
  );
}

// While anything is processing, check back every few seconds.
export function RefreshWhile({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}
