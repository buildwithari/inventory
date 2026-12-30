import type { CSSProperties } from "react";

// Little hand-drawn bits that drift on the home screen's gingham. Decoration only.
const DOODLES: { kind: "cherry" | "daisy" | "heart" | "star"; top: string; left: string; size: number; delay: string }[] = [
  { kind: "cherry", top: "12%", left: "6%", size: 34, delay: "0s" },
  { kind: "daisy", top: "30%", left: "86%", size: 30, delay: "-3s" },
  { kind: "heart", top: "58%", left: "4%", size: 24, delay: "-6s" },
  { kind: "star", top: "72%", left: "88%", size: 22, delay: "-2s" },
  { kind: "daisy", top: "88%", left: "14%", size: 26, delay: "-8s" },
  { kind: "heart", top: "8%", left: "80%", size: 20, delay: "-5s" },
];

function Shape({ kind }: { kind: string }) {
  switch (kind) {
    case "cherry":
      return (
        <g>
          <path d="M10 6 q4 8 -2 18 M10 6 q2 10 12 16" stroke="#4f5d3a" strokeWidth="2" fill="none" />
          <path d="M10 6 q8 -4 12 2 q-6 2 -12 -2" fill="#8fa98a" />
          <circle cx="8" cy="26" r="6" fill="#a93f45" stroke="white" strokeWidth="2" />
          <circle cx="22" cy="24" r="6" fill="#a93f45" stroke="white" strokeWidth="2" />
        </g>
      );
    case "daisy":
      return (
        <g>
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="16" cy="8" rx="4.5" ry="7" fill="white" stroke="#f4c9ce" transform={`rotate(${r} 16 16)`} />
          ))}
          <circle cx="16" cy="16" r="4.5" fill="#f3e1a0" stroke="#e6c65c" />
        </g>
      );
    case "heart":
      return <path d="M16 28 C2 18 4 6 11 6 c3 0 5 2 5 5 c0 -3 2 -5 5 -5 c7 0 9 12 -5 22z" fill="#d98c9a" stroke="white" strokeWidth="2" />;
    default:
      return <path d="M16 3 l3.5 8.5 l9 0.7 l-7 5.8 l2.2 8.8 l-7.7 -4.8 l-7.7 4.8 l2.2 -8.8 l-7 -5.8 l9 -0.7 z" fill="#f3e1a0" stroke="white" strokeWidth="2" />;
  }
}

export function Doodles() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {DOODLES.map((d, i) => (
        <svg
          key={i}
          viewBox="0 0 32 32"
          width={d.size}
          height={d.size}
          className="doodle absolute drop-shadow-sm"
          style={{ top: d.top, left: d.left, "--drift-delay": d.delay } as CSSProperties}
        >
          <Shape kind={d.kind} />
        </svg>
      ))}
    </div>
  );
}
