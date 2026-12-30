import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logCall } from "./log";

// Claude handles every text feature (reading hauls and recipes, later recipe ideas).
// The model is a setting, so it can be swapped without code changes.
export const TEXT_MODEL = process.env.CLAUDE_TEXT_MODEL || "claude-opus-5-5";

export function aiAvailable(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

let client: Anthropic | null = null;
function ai() {
  client ??= new Anthropic(); // reads ANTHROPIC_API_KEY
  return client;
}

// Structured outputs need every object to list its keys and allow no others.
function strict(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(strict);
  if (!schema || typeof schema !== "object") return schema;
  const s = Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, strict(v)])) as Record<string, unknown>;
  if (s.type === "object" && s.properties) s.additionalProperties = false;
  return s;
}

// Ask Claude for JSON matching `schema`. Returns null if AI is off or fails,
// so callers can fall back to working without it. The caller must validate the result.
export async function generateJson(
  supabase: SupabaseClient,
  kind: string,
  opts: {
    system: string;
    input: string;
    schema: object;
    timeoutMs?: number;
    effort?: "low" | "medium" | "high";
    image?: { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" }; // base64, shown before the text
  },
): Promise<unknown | null> {
  if (!aiAvailable()) return null;
  try {
    const response = await ai().beta.messages.create(
      {
        model: TEXT_MODEL,
        max_tokens: 16000,
        system: opts.system,
        messages: [
          {
            role: "user",
            content: opts.image
              ? [{ type: "image", source: { type: "base64", media_type: opts.image.mediaType, data: opts.image.data } }, { type: "text", text: opts.input }]
              : opts.input,
          },
        ],
        output_config: { effort: opts.effort ?? "low", format: { type: "json_schema", schema: strict(opts.schema) as Record<string, unknown> } },
        // If a request is declined, the API retries it on a suitable model in the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      },
      { timeout: opts.timeoutMs ?? 20_000, maxRetries: 1 },
    );
    if (response.stop_reason !== "end_turn") throw new Error(`stopped: ${response.stop_reason}`);
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const parsed: unknown = JSON.parse(text);
    await logCall(supabase, kind, TEXT_MODEL, true);
    return parsed;
  } catch (e) {
    console.error(`AI ${kind} failed:`, e instanceof Error ? e.message : e);
    await logCall(supabase, kind, TEXT_MODEL, false);
    return null;
  }
}
