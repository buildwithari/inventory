import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logCall } from "./log";

// Gemini is used only for pictures. Text features use Claude (./claude.ts).
// Nano Banana 2.1: $0.0336 per 1K image, no free tier (checked 2026-12-30).
export const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";

export function imagesAvailable(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

let client: GoogleGenAI | null = null;
function ai() {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

// Successful pictures made in the last 24 hours, for the daily cap.
export async function imagesToday(supabase: SupabaseClient): Promise<number> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await supabase.from("ai_calls").select("id", { count: "exact", head: true })
    .eq("is_image", true).eq("ok", true).gte("created_at", since);
  return count ?? 0;
}

// Make one picture. Returns null on any failure; callers keep the drawing.
export async function generateImage(
  supabase: SupabaseClient,
  kind: string,
  prompt: string,
  opts: { image?: { data: string; mimeType: string }; aspectRatio?: "1:1" | "3:4" | "4:3" } = {},
): Promise<{ bytes: Buffer; type: string } | null> {
  if (!imagesAvailable()) return null;
  try {
    const res = await ai().models.generateContent({
      model: IMAGE_MODEL,
      contents: opts.image ? [{ inlineData: opts.image }, { text: prompt }] : prompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: opts.aspectRatio ?? "4:3", imageSize: "1K" },
        abortSignal: AbortSignal.timeout(60_000),
      },
    });
    const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    const data = part?.inlineData?.data;
    const type = part?.inlineData?.mimeType ?? "image/png";
    if (!data || !["image/png", "image/jpeg", "image/webp"].includes(type)) throw new Error("no image in reply");
    await logCall(supabase, kind, IMAGE_MODEL, true, true);
    return { bytes: Buffer.from(data, "base64"), type };
  } catch (e) {
    console.error(`AI ${kind} failed:`, e instanceof Error ? e.message : e);
    await logCall(supabase, kind, IMAGE_MODEL, false, true);
    return null;
  }
}

// What to ask for: the dish, looking like home cooking, in the app's style. No text in the picture.
export function dishPrompt(name: string, ingredients: string[], cuisine: string): string {
  const main = ingredients.slice(0, 8).join(", ");
  return [
    `An appetising overhead photo of ${name}, ${cuisine} home cooking, as made at home on an ordinary weekday.`,
    main ? `It is made with ${main}. Show the dish as it really looks.` : "",
    "Served in a simple steel or ceramic dish on a cream and sage-green gingham tablecloth, soft daylight, warm vintage feel.",
    "No text, labels, hands or people.",
  ].filter(Boolean).join(" ");
}

// Clothing: the same item as a clean product photo. Exact colours and details matter more than looks.
export const CLEAN_CLOTHING_PROMPT = [
  "Turn this photo into a clean product photo of the single clothing item in it, laid flat and neatly smoothed, seen from straight above.",
  "Keep the exact colours, pattern, print, embroidery, fabric texture, neckline, sleeves and length. Don't add or remove details.",
  "Plain warm off-white background, soft even light, a faint natural shadow.",
  "No people, hands, hangers, mannequins, tags, text or other objects.",
].join(" ");
