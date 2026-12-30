import type { Measure } from "./types";
import { unitLabel } from "./units";

export const LEVELS = [
  { key: "full", label: "Full", value: 1 },
  { key: "half", label: "Half", value: 0.5 },
  { key: "low", label: "Low", value: 0.25 },
] as const;

export function levelLabel(qty: number): string {
  if (qty <= 0) return "Out";
  if (qty > 0.75) return "Full";
  if (qty > 0.3) return "Half";
  return "Low";
}

const FRACTIONS: [number, string][] = [
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];

// 1.5 -> "1½", 0.25 -> "¼", 2.4 -> "2.4"
export function formatNumber(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  if (frac < 0.01) return String(whole);
  const match = FRACTIONS.find(([v]) => Math.abs(v - frac) < 0.02);
  if (match) return (whole ? String(whole) : "") + match[1];
  return String(Math.round(n * 10) / 10);
}

export function formatQty(qty: number, measure: Measure, unit: string): string {
  if (measure === "level") return levelLabel(qty);
  return `${formatNumber(qty)} ${unitLabel(unit, qty)}`;
}
