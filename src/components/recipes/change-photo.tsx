"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { findStockPhotos, makeDishPicture, pickStockPhoto, setRecipePhoto } from "@/app/(private)/fridge/recipes/actions";
import type { StockPhoto } from "@/lib/stock-photos";
import { useToast } from "@/components/toaster";
import { resizeImage } from "@/lib/resize-image";
import { createClient } from "@/lib/supabase/client";

// "Change photo": upload your own, pick a free stock photo, make an AI picture, or go back to the drawing.
type Props = { recipeId: string; recipeName: string; userId: string; hasPhoto: boolean; aiPictures: boolean; isAiPicture: boolean };

export function ChangePhoto({ recipeId, recipeName, userId, hasPhoto, aiPictures, isAiPicture }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [doing, setDoing] = useState<"upload" | "ai" | null>(null);
  const [query, setQuery] = useState(recipeName);
  const [photos, setPhotos] = useState<StockPhoto[] | null>(null);

  function search(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    start(async () => {
      const found = await findStockPhotos(query);
      setPhotos(found);
      if (!found.length) setError("No photos found. Try a simpler name, like “dal”.");
    });
  }

  const close = () => ref.current?.close();
  const done = (message: string) => { close(); toast(message, { stamp: "Snap!" }); router.refresh(); };

  function upload(f: File) {
    setError(null);
    setDoing("upload");
    start(async () => {
      try {
        const blob = await resizeImage(f);
        const path = `${userId}/${recipeId}-${Date.now()}.jpg`;
        const { error: e } = await createClient().storage.from("dish-images").upload(path, blob, { contentType: "image/jpeg" });
        if (e) throw e;
        const r = await setRecipePhoto(recipeId, path);
        if (!r.ok) throw new Error("save failed");
        done("Photo added.");
      } catch {
        setError("Couldn't add that photo. Try another one, or check your signal.");
      }
    });
  }

  return (
    <>
      <button type="button" className="btn btn-outline" onClick={() => { setError(null); ref.current?.showModal(); }}>
        Change photo
      </button>
      <dialog
        ref={ref}
        className="sheet m-auto mb-0 w-full max-w-lg rounded-t-2xl bg-cream p-0 text-olive backdrop:bg-olive/40 sm:mb-auto sm:rounded-2xl"
        onClick={(e) => e.target === ref.current && close()}
      >
        <div className="gingham gingham-green h-3" />
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="title-script pr-2 text-2xl text-cherry">Change photo</h2>
            <button type="button" className="btn btn-outline min-h-0 px-3 py-1 text-sm" onClick={close}>Close</button>
          </div>
          <input
            ref={file} type="file" accept="image/*" className="sr-only" aria-label="Choose a photo"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }}
          />
          <button type="button" className="btn w-full" disabled={pending} onClick={() => file.current?.click()}>
            {pending && doing === "upload" ? "Adding photo…" : "📷 Take or choose a photo"}
          </button>
          {photos === null ? (
            <button type="button" className="btn btn-outline w-full" disabled={pending} onClick={() => search()}>
              🔎 Find a free stock photo
            </button>
          ) : (
            <div className="space-y-2">
              <form onSubmit={search} className="flex gap-2">
                <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search stock photos" className="min-w-0 flex-1 rounded-full border-2 border-sage bg-white px-4 py-1.5" />
                <button className="btn btn-outline min-h-0 px-3 py-1" disabled={pending}>Search</button>
              </form>
              <ul className="grid grid-cols-3 gap-2">
                {photos.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button" disabled={pending} aria-label={`Use this photo (${p.credit})`}
                      className="relative block aspect-square w-full overflow-hidden rounded-lg ring-2 ring-transparent transition hover:ring-cherry focus-visible:ring-cherry"
                      onClick={() => start(async () => { const r = await pickStockPhoto(recipeId, p.id); if (r.ok) done("Photo added."); else setError("Couldn't use that one. Try another."); })}
                    >
                      <Image src={p.thumb} alt="" fill unoptimized sizes="33vw" className="object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-xs">Free photos from Openverse. Each keeps a small credit to its photographer.</p>
            </div>
          )}
          {aiPictures && !isAiPicture && (
            <button
              type="button" className="btn btn-outline w-full" disabled={pending}
              onClick={() => { setError(null); setDoing("ai"); start(async () => { const r = await makeDishPicture(recipeId); if (r.ok) done(r.message); else setError(r.message); }); }}
            >
              {pending && doing === "ai" ? "Painting your dish… (about 20 seconds)" : "✨ Make an AI picture"}
            </button>
          )}
          {hasPhoto && (
            <button
              type="button" className="btn btn-outline w-full" disabled={pending}
              onClick={() => start(async () => { const r = await setRecipePhoto(recipeId, null); if (r.ok) done("Back to the drawing."); else setError("Couldn't change it."); })}
            >
              Use the drawing instead
            </button>
          )}
          {error && <p className="font-semibold text-cherry" role="alert">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
