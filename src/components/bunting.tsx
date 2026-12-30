import type { CSSProperties } from "react";

// A string of little pennant flags that sway, hung under section headers.
const PALETTES = {
  green: ["#8fa98a", "#f4c9ce", "#f3e1a0", "#d98c9a", "#b9dccb"],
  pink: ["#d98c9a", "#fbf5e9", "#f4c9ce", "#8fa98a", "#a93f45"],
  butter: ["#e6c65c", "#f4c9ce", "#8fa98a", "#fbf5e9", "#d98c9a"],
};
const FLAGS = 14;

export function Bunting({ pattern }: { pattern: keyof typeof PALETTES }) {
  const colors = PALETTES[pattern];
  return (
    <div className="pointer-events-none relative mx-auto -mt-1 h-7 max-w-3xl" aria-hidden>
      <svg viewBox="0 0 280 10" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-2.5 w-full">
        <path d="M0 2 Q140 12 280 2" fill="none" stroke="#4f5d3a" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-x-0 top-0 flex justify-between px-1">
        {Array.from({ length: FLAGS }, (_, i) => {
          // Follow the string's sag so flags hang from it.
          const t = (i + 0.5) / FLAGS;
          const sag = 4 * t * (1 - t) * 8;
          return (
            <span
              key={i}
              className="flag block"
              style={{ marginTop: `${sag}px`, "--flag-delay": `${-(i * 0.37) % 3}s` } as CSSProperties}
            >
              <svg viewBox="0 0 14 18" width="14" height="18">
                <path d="M0 0 H14 L7 18 Z" fill={colors[i % colors.length]} stroke="white" strokeWidth="1.2" />
              </svg>
            </span>
          );
        })}
      </div>
    </div>
  );
}
