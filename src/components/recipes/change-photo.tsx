"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { setRecipePhoto } from "@/app/(private)/fridge/recipes/actions";
import { useToast } from "@/components/toaster";
import { resizeImage } from "@/lib/resize-image";
import { createClient } from "@/lib/supabase/client";

// "Change photo": upload your own, or go back to the drawing.
export function ChangePhoto({ recipeId, userId, hasPhoto }: { recipeId: string; userId: string; hasPhoto: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const close = () => ref.current?.close();
  const done = (message: string) => { close(); toast(message, { stamp: "Snap!" }); router.refresh(); };

  function upload(f: File) {
    setError(null);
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
            {pending ? "Adding photo…" : "📷 Take or choose a photo"}
          </button>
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
