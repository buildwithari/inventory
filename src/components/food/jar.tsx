import { useId } from "react";

// A little spice jar with a gingham lid. `level` is 0 to 1 (Full 1, Half 0.5, Low 0.25).
export function Jar({ level, size = 22, label }: { level: number; size?: number; label?: string }) {
  const clip = useId();
  const fill = Math.max(0, Math.min(1, level));
  const top = 9, bottom = 29; // inside of the jar, in viewBox units
  const height = (bottom - top) * fill;

  return (
    <svg viewBox="0 0 24 32" width={size} height={(size * 32) / 24} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <clipPath id={clip}>
          <rect x="4" y="8" width="16" height="22" rx="4" />
        </clipPath>
      </defs>
      <rect x="4" y="8" width="16" height="22" rx="4" fill="white" />
      <rect
        className="jar-fill"
        x="3" y={bottom - height} width="18" height={height + 2}
        fill="#e6c65c" clipPath={`url(#${clip})`}
      />
      <rect x="4" y="8" width="16" height="22" rx="4" fill="none" stroke="#4f5d3a" strokeWidth="1.6" />
      <path d="M7 12 v8" stroke="white" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      <rect x="5" y="2.5" width="14" height="6" rx="1.5" fill="#d98c9a" stroke="#4f5d3a" strokeWidth="1.4" />
      <path d="M9.5 3 v5 M14.5 3 v5" stroke="white" strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}
