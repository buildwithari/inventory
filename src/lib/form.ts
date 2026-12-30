// Small helpers to read FormData safely on the server.

export function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

export function num(form: FormData, key: string): number | null {
  const raw = text(form, key);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function date(form: FormData, key: string): string | null {
  const raw = text(form, key);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
}

export function oneOf<T extends string>(form: FormData, key: string, allowed: readonly T[], fallback: T): T {
  const raw = text(form, key) as T;
  return allowed.includes(raw) ? raw : fallback;
}

export type ActionResult = { ok: boolean; message: string } | null;
