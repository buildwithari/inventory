import Link from "next/link";
import { LOCATIONS, type Location } from "@/lib/food/types";

export const LOCATION_LABEL: Record<Location, string> = { fridge: "Fridge", freezer: "Freezer", shelf: "Shelf" };

export function LocationFilter({ current, counts }: { current: Location | null; counts: Record<Location, number> }) {
  const chips: { href: string; label: string; active: boolean }[] = [
    { href: "/fridge", label: "All", active: current === null },
    ...LOCATIONS.map((l) => ({ href: `/fridge?where=${l}`, label: `${LOCATION_LABEL[l]} (${counts[l]})`, active: current === l })),
  ];
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Filter by place">
      {chips.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          aria-current={c.active ? "page" : undefined}
          className={`rounded-full border-2 border-olive px-3 py-1 text-sm font-semibold ${
            c.active ? "bg-olive text-cream" : "bg-cream"
          }`}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}
