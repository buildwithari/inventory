import { guessMeasure } from "./shelf-life";
import type { Measure } from "./types";
import { normalizeUnit } from "./units";

export type ParsedLine = { name: string; qty: number; unit: string; measure: Measure };

const WORD_NUMBERS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, half: 0.5, quarter: 0.25, couple: 2, few: 3,
};
const UNICODE_FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const LEVEL_WORDS: Record<string, number> = { full: 1, half: 0.5, low: 0.25 };

// "1", "1.5", "1/2", "1 1/2", "1½", "½", "two", "half" at the start of the words.
function takeNumber(words: string[]): { value: number; used: number } | null {
  const w = words[0];
  if (!w) return null;
  const uni = w.match(/^(\d*)([½¼¾⅓⅔])$/);
  if (uni) return { value: (uni[1] ? Number(uni[1]) : 0) + UNICODE_FRACTIONS[uni[2]], used: 1 };
  const frac = w.match(/^(\d+)\/(\d+)$/);
  if (frac && Number(frac[2]) > 0) return { value: Number(frac[1]) / Number(frac[2]), used: 1 };
  if (/^\d+(\.\d+)?$/.test(w)) {
    const next = words[1]?.match(/^(\d+)\/(\d+)$/);
    if (next && Number(next[2]) > 0) return { value: Number(w) + Number(next[1]) / Number(next[2]), used: 2 };
    return { value: Number(w), used: 1 };
  }
  if (w in WORD_NUMBERS) {
    // "half a packet", "a couple of"
    let used = 1;
    if (words[1] === "a" || words[1] === "an" || words[1] === "of") used++;
    return { value: WORD_NUMBERS[w], used };
  }
  return null;
}

// "200g" -> ["200", "g"], "2kg" -> ["2", "kg"]
function splitGlued(word: string): string[] {
  const m = word.match(/^(\d+(?:\.\d+)?)([a-z]+)$/);
  return m && normalizeUnit(m[2]) ? [m[1], m[2]] : [word];
}

function cleanName(words: string[]): string {
  const name = words.join(" ").replace(/^(of|x)\s+/, "").replace(/[.\s]+$/, "").trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function parseLine(raw: string): ParsedLine | null {
  let words = raw
    .toLowerCase()
    .replace(/[()]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap(splitGlued);
  if (!words.length) return null;

  let qty: number | null = null;
  let unit: string | null = null;
  let level: number | null = null;

  // Level words for spices and oils: "half oil", "turmeric low". Only when the rest
  // of the name is a Full/Half/Low kind of food, so "half a packet butter" still means 0.5 packet.
  const levelAt = words.findIndex((w) => w in LEVEL_WORDS);
  if (levelAt >= 0) {
    const rest = words.filter((_, i) => i !== levelAt);
    const restName = cleanName(rest);
    if (restName && guessMeasure(restName) === "level" && !rest.some((w) => normalizeUnit(w) || /\d/.test(w))) {
      level = LEVEL_WORDS[words[levelAt]];
      words = rest;
    }
  }

  // Quantity at the start: "2 packets paneer", "half a packet butter".
  const lead = level === null ? takeNumber(words) : null;
  if (lead) {
    qty = lead.value;
    words = words.slice(lead.used);
    const u = words[0] && normalizeUnit(words[0]);
    if (u) { unit = u; words = words.slice(1); }
    if (words[0] === "of") words = words.slice(1);
  } else if (level === null) {
    // Quantity at the end: "paneer 2 packets", "milk x2", "eggs 6".
    const xMatch = words[words.length - 1].match(/^x(\d+(?:\.\d+)?)$/);
    if (xMatch) {
      qty = Number(xMatch[1]);
      words = words.slice(0, -1);
    } else {
      for (let i = 1; i < words.length; i++) {
        const n = takeNumber(words.slice(i));
        if (!n) continue;
        const after = words.slice(i + n.used);
        const u = after[0] && normalizeUnit(after[0]);
        if (after.length === (u ? 1 : 0)) {
          qty = n.value;
          unit = u || null;
          words = words.slice(0, i);
          break;
        }
      }
    }
  }

  if (unit === "dozen") { qty = (qty ?? 1) * 12; unit = "pieces"; }
  if (words[0] === "dozen") { qty = (qty ?? 1) * 12; unit = "pieces"; words = words.slice(1); }

  const name = cleanName(words);
  if (!name) return null;

  const measure: Measure = level !== null || (qty === null && guessMeasure(name) === "level") ? "level" : "count";
  if (measure === "level") return { name, qty: level ?? 1, unit: "level", measure };
  return { name, qty: qty && qty > 0 ? qty : 1, unit: unit ?? "pieces", measure };
}

// Whether a line says how much ("2 tomatoes", "half a cup"), rather than just "tomatoes".
export function hasAmount(raw: string): boolean {
  return /\d|[½¼¾⅓⅔]|\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|quarter|dozen|couple|few)\b/i.test(raw);
}

// Split a typed or dictated haul into its separate lines.
export function splitHaul(text: string): string[] {
  return text.split(/[,;\n]+|\s+and\s+|\s+plus\s+/i).map((s) => s.trim()).filter(Boolean);
}

// Split a typed or dictated haul into items.
export function parseHaul(text: string): ParsedLine[] {
  return splitHaul(text).map(parseLine).filter((l): l is ParsedLine => l !== null);
}
