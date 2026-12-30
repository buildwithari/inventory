export const KINDS = ["top", "bottom", "one-piece", "layer"] as const;
export type Kind = (typeof KINDS)[number];
export const SEASONS = ["summer", "monsoon", "winter", "all"] as const;
export type Season = (typeof SEASONS)[number];
export const OCCASIONS = ["home", "work", "going out", "festive"] as const;
export type Occasion = (typeof OCCASIONS)[number];
export const STYLES = ["fem", "masc", "common"] as const;
export type Style = (typeof STYLES)[number];
export const WARMTH = ["light", "medium", "warm"] as const;
export type Warmth = (typeof WARMTH)[number];
export type Mode = "fem" | "masc";

export type ClothingItem = {
  id: string;
  name: string;
  kind: Kind;
  colour: string;
  pattern: string;
  seasons: Season[];
  occasions: Occasion[];
  style: Style;
  warmth: Warmth;
  original_path: string;
  clean_path: string | null;
  use_original: boolean;
  status: "processing" | "review" | "ready";
  updated_at: string;
};

export const KIND_LABEL: Record<Kind, string> = { top: "Top", bottom: "Bottom", "one-piece": "One-piece", layer: "Layer" };
