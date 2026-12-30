import "server-only";

// Free, openly licensed photos from Openverse (no key needed). Each needs a credit line.
const API = "https://api.openverse.org/v1/images/";
const HEADERS = { "User-Agent": "home-inventory-app/1.0", Accept: "application/json" };
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type StockPhoto = { id: string; thumb: string; credit: string };
type Result = { id: string; url: string; thumbnail: string; creator?: string; license: string; license_version?: string; width?: number };

export function creditLine(r: Pick<Result, "creator" | "license" | "license_version">): string {
  const license = r.license === "cc0" || r.license === "pdm" ? "public domain" : `CC ${r.license.toUpperCase()} ${r.license_version ?? ""}`.trim();
  return `Photo: ${r.creator?.trim() || "unknown"}, ${license}`;
}

export async function searchStockPhotos(query: string): Promise<StockPhoto[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const url = `${API}?${new URLSearchParams({ q, page_size: "9", category: "photograph", mature: "false" })}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: Result[] };
  return (data.results ?? [])
    .filter((r) => ID.test(r.id) && r.url && (r.width ?? 600) >= 300)
    .map((r) => ({ id: r.id, thumb: r.thumbnail, credit: creditLine(r) }));
}

// Look the photo up again by id (never trust a URL from the browser) and download it.
export async function fetchStockPhoto(id: string): Promise<{ bytes: ArrayBuffer; type: string; credit: string } | null> {
  if (!ID.test(id)) return null;
  const meta = await fetch(`${API}${id}/`, { headers: HEADERS, signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!meta.ok) return null;
  const r = (await meta.json()) as Result;
  if (!r.url?.startsWith("https://")) return null;
  const img = await fetch(r.url, { headers: { "User-Agent": HEADERS["User-Agent"] }, signal: AbortSignal.timeout(15_000) });
  const type = (img.headers.get("content-type") ?? "").split(";")[0];
  if (!img.ok || !["image/jpeg", "image/png", "image/webp"].includes(type)) return null;
  const bytes = await img.arrayBuffer();
  if (bytes.byteLength > 5 * 1024 * 1024) return null;
  return { bytes, type, credit: creditLine(r) };
}
