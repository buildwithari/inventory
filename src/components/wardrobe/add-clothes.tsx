"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { addClothes } from "@/app/(private)/wardrobe/actions";
import { useToast } from "@/components/toaster";
import { resizeImage } from "@/lib/resize-image";
import { createClient } from "@/lib/supabase/client";

// Add item: take or choose photos (several at once). They upload, then wait in Review.
export function AddClothes({ userId, label = "＋ Add item" }: { userId: string; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(files: File[]) {
    setError(null);
    start(async () => {
      const storage = createClient().storage.from("clothes");
      const paths: string[] = [];
      for (const [n, f] of files.slice(0, 20).entries()) {
        setProgress(files.length > 1 ? `Uploading ${n + 1} of ${Math.min(files.length, 20)}…` : "Uploading…");
        try {
          const blob = await resizeImage(f, 1600, 0.88);
          const path = `${userId}/${crypto.randomUUID()}.jpg`;
          const { error: e } = await storage.upload(path, blob, { contentType: "image/jpeg" });
          if (!e) paths.push(path);
        } catch {
          // Skip a photo that can't be read; the rest still go in.
        }
      }
      setProgress("");
      if (!paths.length) {
        setError("Couldn't upload those photos. Check your signal and try again.");
        return;
      }
      const r = await addClothes(paths);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      const skipped = Math.min(files.length, 20) - paths.length;
      toast(skipped ? `${r.message} (${skipped} couldn't upload.)` : r.message, { stamp: "Ooh!" });
      router.push("/wardrobe/review");
    });
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) add(files); }}
      />
      <button type="button" className="btn" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? progress || "Adding…" : label}
      </button>
      {error && <p role="alert" className="mt-2 font-semibold text-cherry">{error}</p>}
    </div>
  );
}
