import { KINDS, OCCASIONS, SEASONS, STYLES, WARMTH, type ClothingItem } from "./types";

export const TAG_SYSTEM = `You look at a photo of one clothing item and describe it for a personal wardrobe app in India.
Rules:
- name: short and plain, like "Blue cotton kurta" or "Black straight jeans".
- kind: top (shirts, t-shirts, kurtas, blouses, sweaters), bottom (jeans, trousers, skirts, salwar, leggings), one-piece (dresses, sarees, jumpsuits, kaftans) or layer (jackets, shrugs, cardigans, blazers, dupattas, shawls).
- colour: the main colour or two, in plain words. pattern: solid, striped, checked, floral, printed, embroidered and so on.
- seasons: the seasons it suits (summer, monsoon, winter), or ["all"].
- occasions: any of home, work, going out, festive that it suits.
- style: fem for items usually worn as womenswear (dresses, skirts, blouses, sarees, kurtis with feminine cuts), masc for menswear cuts, common for anything that works either way (plain t-shirts, jeans, hoodies, most jackets). When unsure, choose common.
- warmth: light (thin cotton, linen), medium, or warm (wool, fleece, thick knits).
- If the photo shows no clothing, set name to "" and describe nothing else.`;

export const TAG_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    kind: { type: "string", enum: [...KINDS] },
    colour: { type: "string" },
    pattern: { type: "string" },
    seasons: { type: "array", items: { type: "string", enum: [...SEASONS] } },
    occasions: { type: "array", items: { type: "string", enum: [...OCCASIONS] } },
    style: { type: "string", enum: [...STYLES] },
    warmth: { type: "string", enum: [...WARMTH] },
  },
  required: ["name", "kind", "colour", "pattern", "seasons", "occasions", "style", "warmth"],
};

export type Tags = Pick<ClothingItem, "name" | "kind" | "colour" | "pattern" | "seasons" | "occasions" | "style" | "warmth">;

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const someOf = <T extends string>(v: unknown, list: readonly T[]): T[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is T => list.includes(x as T)))] : [];
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Check the AI's tags (or a form's) and fill gaps with safe defaults.
export function cleanTags(raw: unknown): Tags | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = text(r.name, 80);
  if (!name) return null;
  const seasons = someOf(r.seasons, SEASONS);
  return {
    name,
    kind: oneOf(r.kind, KINDS, "top"),
    colour: text(r.colour, 40),
    pattern: text(r.pattern, 40),
    seasons: seasons.includes("all") || !seasons.length ? ["all"] : seasons,
    occasions: someOf(r.occasions, OCCASIONS),
    style: oneOf(r.style, STYLES, "common"),
    warmth: oneOf(r.warmth, WARMTH, "medium"),
  };
}
