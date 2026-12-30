import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { SupabaseClient } from "@supabase/supabase-js";

// Model names are settings, so they can be swapped without code changes.
export const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-3.8-flash";

export function aiAvailable(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

let client: GoogleGenAI | null = null;
function ai() {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

async function logCall(supabase: SupabaseClient, kind: string, model: string, ok: boolean, isImage = false) {
  await supabase.from("ai_calls").insert({ kind, model, ok, is_image: isImage });
}

// Ask the text model for JSON matching `schema`. Returns null if AI is off or fails,
// so callers can fall back to working without it. The caller must validate the result.
export async function generateJson(
  supabase: SupabaseClient,
  kind: string,
  opts: { system: string; input: string; schema: object; timeoutMs?: number },
): Promise<unknown | null> {
  if (!aiAvailable()) return null;
  try {
    const call = ai().interactions.create({
      model: TEXT_MODEL,
      system_instruction: opts.system,
      input: opts.input,
      store: false,
      response_format: { type: "text", mime_type: "application/json", schema: opts.schema },
    });
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("AI timed out")), opts.timeoutMs ?? 15_000));
    const result = await Promise.race([call, timeout]);
    const parsed = JSON.parse(result.output_text ?? "");
    await logCall(supabase, kind, TEXT_MODEL, true);
    return parsed;
  } catch (e) {
    console.error(`AI ${kind} failed:`, e instanceof Error ? e.message : e);
    await logCall(supabase, kind, TEXT_MODEL, false);
    return null;
  }
}
