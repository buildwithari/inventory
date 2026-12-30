// Loose name matching: case, spacing and simple plurals don't matter,
// and an item's aliases count as the same item (curd = yogurt).

function keys(name: string): Set<string> {
  const w = name.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const out = new Set([w]);
  if (w.endsWith("ies")) out.add(w.slice(0, -3) + "y").add(w.slice(0, -2));
  if (w.endsWith("es")) out.add(w.slice(0, -2));
  if (w.endsWith("s")) out.add(w.slice(0, -1));
  return out;
}

export function sameName(a: string, b: string): boolean {
  const ka = keys(a);
  for (const k of keys(b)) if (k && ka.has(k)) return true;
  return false;
}

export function findItem<T extends { name: string; aliases: string[] }>(items: T[], name: string): T | undefined {
  return items.find((i) => sameName(i.name, name) || i.aliases.some((a) => sameName(a, name)));
}
