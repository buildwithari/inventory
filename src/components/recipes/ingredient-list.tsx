import { formatNumber } from "@/lib/food/quantity";
import { scaledQty, type IngredientStock } from "@/lib/food/recipe";
import { flags } from "@/lib/food/stock";
import { unitLabel } from "@/lib/food/units";

// Ingredients with their amounts and Use soon / Running low / Missing / Optional tags.
export function IngredientList({ lines, servings, today }: { lines: IngredientStock[]; servings: number; today: string }) {
  return (
    <ul>
      {lines.map(({ ingredient: ing, item, status }, i) => {
        const qty = scaledQty(ing, servings);
        const soon = item && flags(item, today).some((f) => f === "use-soon" || f === "expired");
        return (
          <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span>
              {qty != null ? `${formatNumber(qty)} ${unitLabel(ing.unit, qty)} ` : ""}
              <span className="font-semibold">{ing.name}</span>
              {qty == null && <span className="text-sm"> (to taste)</span>}
            </span>
            <span className="flex gap-1 text-xs font-semibold">
              {ing.optional && <span className="rounded-full border border-olive px-2">Optional</span>}
              {status === "missing" && !ing.optional && <span className="rounded-full bg-cherry px-2 text-cream">Missing</span>}
              {status === "missing" && ing.optional && <span className="rounded-full border border-dashed border-olive px-2">Not in stock</span>}
              {status === "short" && <span className="rounded-full bg-cherry px-2 text-cream">Running low</span>}
              {status === "ok" && soon && <span className="nudge rounded-full bg-cherry px-2 text-cream">Use soon</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
