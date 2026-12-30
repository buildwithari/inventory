import type { ParsedLine } from "./parse-haul";
import type { Measure } from "./types";
import { normalizeUnit } from "./units";

const LEVEL_VALUE: Record<string, number> = { full: 1, half: 0.5, low: 0.25 };

// Check AI output line by line. Anything malformed is dropped, never saved as-is.
export function validateHaulLines(raw: unknown): ParsedLine[] | null {
  const list = (raw as { items?: unknown })?.items;
  if (!Array.isArray(list)) return null;
  const out: ParsedLine[] = [];
  for (const entry of list.slice(0, 100)) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const name = typeof e.name === "string" ? e.name.trim().slice(0, 80) : "";
    if (!name) continue;
    const display = name.charAt(0).toUpperCase() + name.slice(1);
    const measure: Measure = e.measure === "level" ? "level" : "count";
    if (measure === "level") {
      const level = LEVEL_VALUE[String(e.level ?? "full").toLowerCase()] ?? 1;
      out.push({ name: display, qty: level, unit: "level", measure });
      continue;
    }
    const qty = typeof e.quantity === "number" && e.quantity > 0 && e.quantity < 10_000 ? e.quantity : 1;
    const unitRaw = typeof e.unit === "string" ? e.unit : "";
    out.push({ name: display, qty, unit: normalizeUnit(unitRaw) ?? (unitRaw.trim().slice(0, 20) || "pieces"), measure });
  }
  return out;
}
