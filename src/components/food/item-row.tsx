import Link from "next/link";
import { describeUseBy } from "@/lib/food/dates";
import { formatQty } from "@/lib/food/quantity";
import { flags, nextUseBy, totalQty } from "@/lib/food/stock";
import type { ItemWithBatches } from "@/lib/food/types";
import { Jar } from "./jar";
import { QuickSheet } from "./quick-sheet";

const FLAG_TEXT = { expired: "Past use-by", "use-soon": "Use soon", low: "Running low", out: "Out" } as const;

export function ItemRow({ item, today }: { item: ItemWithBatches; today: string }) {
  const f = flags(item, today);
  const useBy = nextUseBy(item);
  const total = totalQty(item);
  const out = f.includes("out");

  return (
    <div className={`flex items-center justify-between gap-3 py-2 ${out ? "opacity-60" : ""}`}>
      <Link href={`/fridge/item/${item.id}`} transitionTypes={["nav-forward"]} className="min-w-0 flex-1 py-1">
        <p className="truncate font-semibold">
          {item.name}
          {item.always_have && <span className="ml-2 text-sm font-normal" title="Always have">★</span>}
        </p>
        <p className="text-sm">{useBy && !out ? describeUseBy(useBy, today) : "\u00a0"}</p>
      </Link>
      <QuickSheet itemId={item.id} name={item.name} measure={item.measure} unit={item.unit} total={total}>
        <span className="flex items-center gap-1.5">
          {item.measure === "level" && !out && <Jar level={total} size={14} />}
          <span className="underline decoration-sage decoration-2 underline-offset-4">
            {out ? "None" : formatQty(total, item.measure, item.unit)}
          </span>
        </span>
        <span className="flex gap-1">
          {f.map((flag) => (
            <span
              key={flag}
              className={`rounded-full px-2 text-xs font-semibold ${flag === "out" ? "border border-olive" : "bg-cherry text-cream"} ${flag === "use-soon" ? "nudge" : ""}`}
            >
              {FLAG_TEXT[flag]}
            </span>
          ))}
        </span>
      </QuickSheet>
    </div>
  );
}
