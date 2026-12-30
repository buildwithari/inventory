export const LOCATIONS = ["fridge", "freezer", "shelf"] as const;
export type Location = (typeof LOCATIONS)[number];
export type Measure = "count" | "level";

export type FoodItem = {
  id: string;
  name: string;
  aliases: string[];
  measure: Measure;
  unit: string;
  location: Location;
  min_qty: number | null;
  always_have: boolean;
  updated_at: string;
};

export type Batch = {
  id: string;
  item_id: string;
  qty: number;
  bought_on: string; // YYYY-MM-DD
  use_by: string | null;
  opened_on: string | null;
};

export type ItemWithBatches = FoodItem & { batches: Batch[] };
