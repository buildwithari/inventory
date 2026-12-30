import Link from "next/link";
import { describeUseBy } from "@/lib/food/dates";
import { formatQty } from "@/lib/food/quantity";
import { flags, nextUseBy, totalQty } from "@/lib/food/stock";
import type { ItemWithBatches } from "@/lib/food/types";

const FLAG_TEXT = { expired: "Past use-by", "use-soon": "Use soon", low: "Running low", out: "Out" } as const;

export function ItemRow({ item, today }: { item: ItemWithBatches; today: string }) {
  const f = flags(item, today);
  const useBy = nextUseBy(item);
  const out = f.includes("out");

  return (
    <Link href={`/fridge/item/${item.id}`} className={`flex items-center justify-between gap-3 py-3 ${out ? "opacity-60" : ""}`}>
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {item.name}
          {item.always_have && <span className="ml-2 text-sm font-normal" title="Always have">★</span>}
        </p>
        <p className="text-sm">
          {useBy && !out ? describeUseBy(useBy, today) : "\u00a0"}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span>{out ? "—" : formatQty(totalQty(item), item.measure, item.unit)}</span>
        <span className="flex gap-1">
          {f.map((flag) => (
            <span
              key={flag}
              className={`rounded-full px-2 text-xs font-semibold ${
                flag === "out" ? "border border-olive" : "bg-cherry text-cream"
              }`}
            >
              {FLAG_TEXT[flag]}
            </span>
          ))}
        </span>
      </div>
    </Link>
  );
}
