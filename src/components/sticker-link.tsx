"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";

// A home-screen sticker. Tapping it plays its little animation (doors open,
// steam rises) with a burst of hearts, then opens the section.
const BURST = ["♥", "✿", "★", "♥", "✿", "●"];
const OPEN_DELAY_MS = 420;

export function StickerLink({
  href, label, tilt, bobDelay, children,
}: { href: string; label: string; tilt: string; bobDelay: string; children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const busy = useRef(false);

  function go(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let new-tab clicks through
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setOpen(true);
    router.prefetch(href);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(href, { transitionTypes: ["nav-forward"] }), reduce ? 0 : OPEN_DELAY_MS);
  }

  return (
    <a
      href={href}
      onClick={go}
      data-open={open || undefined}
      className="sticker sticker-idle relative flex flex-col items-center outline-none focus-visible:[&>span:first-child]:ring-4 focus-visible:[&>span:first-child]:ring-cherry"
      style={{ "--tilt": tilt, "--bob-delay": bobDelay } as CSSProperties}
    >
      <span className="relative rounded-2xl">
        {children}
        {open && (
          <span className="pointer-events-none absolute inset-0" aria-hidden>
            {BURST.map((c, i) => (
              <span key={i} className="burst" style={{ "--a": `${i * 60 + 15}deg` } as CSSProperties}>
                {c}
              </span>
            ))}
          </span>
        )}
      </span>
      <span className="paper mt-2 px-3 py-1 font-semibold">{label}</span>
    </a>
  );
}
