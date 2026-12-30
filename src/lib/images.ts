import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const DISH_BUCKET = "dish-images";
export const CLOTHES_BUCKET = "clothes";
// The credit stored with an AI-made picture, so the same dish is never drawn twice.
export const AI_PICTURE_CREDIT = "AI picture";

// Short-lived links for private photos, keyed by path. Missing files are left out.
export async function signedImageUrls(supabase: SupabaseClient, paths: (string | null)[], bucket = DISH_BUCKET): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  if (!unique.length) return {};
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 60 * 60);
  return Object.fromEntries((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
}
