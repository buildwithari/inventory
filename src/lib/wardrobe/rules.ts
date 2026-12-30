import type { ClothingItem, Mode } from "./types";

// Fem outfits can use anything. Masc outfits never use a fem item.
export function allowedInMode(item: Pick<ClothingItem, "style">, mode: Mode): boolean {
  return mode === "fem" || item.style !== "fem";
}

// A complete outfit: a top and a bottom, or one one-piece, plus at most one layer.
export function isComplete(items: Pick<ClothingItem, "kind">[]): boolean {
  const n = (k: string) => items.filter((i) => i.kind === k).length;
  const base = (n("top") === 1 && n("bottom") === 1 && n("one-piece") === 0) || (n("one-piece") === 1 && n("top") === 0 && n("bottom") === 0);
  return base && n("layer") <= 1;
}

// Check an outfit (a list of item ids, e.g. from the AI) in code before it's shown.
// Returns the items in a tidy order, or null if it breaks any rule.
export function checkOutfit(
  ids: unknown,
  byId: Map<string, ClothingItem>,
  opts: { mode: Mode; hidden?: Set<string>; mustInclude?: string },
): ClothingItem[] | null {
  if (!Array.isArray(ids)) return null;
  const unique = [...new Set(ids.filter((x): x is string => typeof x === "string"))];
  const items = unique.map((id) => byId.get(id));
  if (!items.length || items.some((i) => !i || i.status !== "ready")) return null;
  const list = items as ClothingItem[];
  if (list.some((i) => !allowedInMode(i, opts.mode) || opts.hidden?.has(i.id))) return null;
  if (opts.mustInclude && !list.some((i) => i.id === opts.mustInclude)) return null;
  if (!isComplete(list)) return null;
  const order = { "one-piece": 0, top: 1, bottom: 2, layer: 3 };
  return [...list].sort((a, b) => order[a.kind] - order[b.kind]);
}

export const outfitKey = (items: { id: string }[]) => items.map((i) => i.id).sort().join("+");
