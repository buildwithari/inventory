import Link from "next/link";

const TABS = [
  { key: "pantry", href: "/fridge", label: "Pantry" },
  { key: "recipes", href: "/fridge/recipes", label: "Recipes" },
  { key: "shopping", href: "/fridge/shopping", label: "Shopping" },
] as const;

// Ribbon-style tabs for the Fridge section.
export function FridgeTabs({ current }: { current: (typeof TABS)[number]["key"] }) {
  return (
    <nav className="mx-auto flex w-full max-w-3xl gap-2 px-4 pt-1" aria-label="Fridge sections">
      {TABS.map((t) => {
        const active = t.key === current;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`ribbon-tab ${active ? "ribbon-tab-active" : ""}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
