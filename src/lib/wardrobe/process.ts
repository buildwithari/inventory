import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateJson } from "@/lib/ai/claude";
import { CLEAN_CLOTHING_PROMPT, generateImage, imagesAvailable, imagesToday } from "@/lib/ai/gemini";
import { CLOTHES_BUCKET } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { cleanTags, TAG_SCHEMA, TAG_SYSTEM } from "./tagging";

// Items still "processing" after this long are moved to Review with what they have,
// in case the background work was cut off.
export const STUCK_AFTER_MS = 3 * 60_000;

async function original(supabase: SupabaseClient, path: string) {
  const { data, error } = await supabase.storage.from(CLOTHES_BUCKET).download(path);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer()).toString("base64");
}

async function cleanImage(supabase: SupabaseClient, userId: string, id: string, photo: string): Promise<string | null> {
  if (!imagesAvailable()) return null;
  const [settings, made] = await Promise.all([getSettings(supabase, userId), imagesToday(supabase)]);
  if (made >= settings.daily_image_cap) return null;
  const image = await generateImage(supabase, "clothing_image", CLEAN_CLOTHING_PROMPT, {
    image: { data: photo, mimeType: "image/jpeg" },
    aspectRatio: "1:1",
  });
  if (!image) return null;
  const ext = image.type === "image/jpeg" ? "jpg" : image.type === "image/webp" ? "webp" : "png";
  const path = `${userId}/${id}-clean-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(CLOTHES_BUCKET).upload(path, image.bytes, { contentType: image.type });
  return error ? null : path;
}

// Tag a new item with Claude and make its clean picture with Gemini, then move it to Review.
// Each part can fail on its own: the item still reaches Review, with the original photo.
export async function processItem(supabase: SupabaseClient, userId: string, id: string, opts: { tag: boolean }) {
  const { data: item } = await supabase.from("clothing_items").select("original_path, clean_path").eq("id", id).maybeSingle();
  if (!item) return;
  const photo = await original(supabase, item.original_path);
  if (!photo) {
    await supabase.from("clothing_items").update({ status: "review" }).eq("id", id);
    return;
  }
  const [raw, cleanPath] = await Promise.all([
    opts.tag
      ? generateJson(supabase, "clothing_tags", {
          system: TAG_SYSTEM,
          input: "Describe this clothing item.",
          schema: TAG_SCHEMA,
          image: { data: photo, mediaType: "image/jpeg" },
          effort: "low",
          timeoutMs: 45_000,
        })
      : null,
    cleanImage(supabase, userId, id, photo),
  ]);
  const tags = opts.tag ? cleanTags(raw) : null;
  const update: Record<string, unknown> = { status: "review", ...(tags ?? {}) };
  if (opts.tag && !tags) update.name = "New item";
  if (cleanPath) {
    update.clean_path = cleanPath;
    update.use_original = false;
  }
  await supabase.from("clothing_items").update(update).eq("id", id).eq("status", "processing");
  if (cleanPath && item.clean_path) await supabase.storage.from(CLOTHES_BUCKET).remove([item.clean_path]);
}
