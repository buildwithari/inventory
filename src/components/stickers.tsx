// Vector placeholders until the Gemini-painted stickers are made.
// The thick white outline plus shadow gives the die-cut look.
// Parts with .door / .steam classes animate when the sticker is tapped (see globals.css).

const outline = { stroke: "white", strokeWidth: 10, strokeLinejoin: "round" as const, paintOrder: "stroke" as const };
const line = { stroke: "#4f5d3a", strokeWidth: 1.5 };

export function FridgeSticker() {
  return (
    <svg viewBox="0 0 120 160" className="h-full w-full drop-shadow-md" aria-hidden>
      <rect x="20" y="10" width="80" height="140" rx="22" fill="#b9dccb" {...outline} />
      {/* Inside, seen when the door swings open */}
      <rect x="26" y="66" width="68" height="78" rx="10" fill="#fbf5e9" />
      <line x1="28" y1="98" x2="92" y2="98" stroke="#d9cdb4" strokeWidth="2" />
      <line x1="28" y1="122" x2="92" y2="122" stroke="#d9cdb4" strokeWidth="2" />
      <rect x="34" y="74" width="10" height="22" rx="3" fill="white" stroke="#8fa98a" strokeWidth="1.5" />
      <circle cx="58" cy="90" r="7" fill="#a93f45" />
      <path d="M58 83 q2 -4 5 -4" stroke="#8fa98a" strokeWidth="2" fill="none" />
      <ellipse cx="78" cy="91" rx="6" ry="7.5" fill="#fff6dc" stroke="#d9cdb4" />
      <rect x="34" y="106" width="22" height="14" rx="3" fill="#f4c9ce" />
      <path d="M66 120 q6 -18 14 0 z" fill="#8fa98a" />
      <rect x="36" y="128" width="48" height="10" rx="3" fill="#f3e1a0" />
      {/* Freezer door */}
      <line x1="22" y1="62" x2="98" y2="62" stroke="#4f5d3a" strokeWidth="3" />
      <rect x="82" y="26" width="6" height="22" rx="3" fill="#4f5d3a" />
      <circle cx="40" cy="38" r="6" fill="#a93f45" />
      <path d="M40 32 q3 -6 7 -6" stroke="#4f5d3a" strokeWidth="1.5" fill="none" />
      {/* Main door, hinged on the left */}
      <g className="door door-left">
        <path d="M20 63 H100 V128 a22 22 0 0 1 -22 22 H42 a22 22 0 0 1 -22 -22 Z" fill="#b9dccb" {...line} />
        <rect x="82" y="76" width="6" height="30" rx="3" fill="#4f5d3a" />
        <path d="M34 120 l4 -6 l4 6 l-4 6 z" fill="#f4c9ce" />
      </g>
      <rect x="30" y="150" width="10" height="6" rx="2" fill="#4f5d3a" />
      <rect x="80" y="150" width="10" height="6" rx="2" fill="#4f5d3a" />
    </svg>
  );
}

export function WardrobeSticker() {
  return (
    <svg viewBox="0 0 120 160" className="h-full w-full drop-shadow-md" aria-hidden>
      <path d="M16 40 Q60 0 104 40 V146 H16 Z" fill="#f4c9ce" {...outline} />
      {/* Inside, seen when the doors part */}
      <rect x="20" y="40" width="80" height="102" fill="#e9b3bc" />
      <line x1="22" y1="50" x2="98" y2="50" stroke="#4f5d3a" strokeWidth="2.5" />
      <path d="M36 50 v4 l-9 22 h18 l-9 -22" fill="#8fa98a" stroke="#4f5d3a" strokeWidth="1" />
      <path d="M36 76 l-11 40 h22 z" fill="#8fa98a" />
      <path d="M60 50 v4 l-8 18 h16 l-8 -18" fill="#fbf5e9" stroke="#4f5d3a" strokeWidth="1" />
      <rect x="52" y="72" width="16" height="34" fill="#fbf5e9" />
      <path d="M84 50 v4 l-9 20 h18 l-9 -20" fill="#a93f45" stroke="#4f5d3a" strokeWidth="1" />
      <path d="M84 74 l-12 34 h24 z" fill="#a93f45" />
      {/* Doors */}
      <g className="door door-left">
        <rect x="18" y="38" width="42" height="107" fill="#f4c9ce" {...line} />
        <circle cx="54" cy="92" r="3.5" fill="#4f5d3a" />
        <path d="M28 74 L39 64 L50 74" fill="none" stroke="#4f5d3a" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M39 64 v-5 a3.5 3.5 0 1 1 3.5 -3.5" fill="none" stroke="#4f5d3a" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="door door-right">
        <rect x="60" y="38" width="42" height="107" fill="#f4c9ce" {...line} />
        <circle cx="66" cy="92" r="3.5" fill="#4f5d3a" />
        <path d="M84 76 C76 70 77 63 81 63 c2 0 3 1.5 3 3 c0 -1.5 1 -3 3 -3 c4 0 5 7 -3 13z" fill="#d98c9a" />
      </g>
      <path d="M48 22 l12 6 l12 -6 v12 l-12 -6 l-12 6 z" fill="#a93f45" />
      <circle cx="60" cy="28" r="3.5" fill="#a93f45" />
    </svg>
  );
}

export function BookshelfSticker() {
  return (
    <svg viewBox="0 0 140 140" className="h-full w-full drop-shadow-md" aria-hidden>
      <rect x="10" y="20" width="120" height="104" rx="8" fill="#b98a5e" {...outline} />
      <rect x="18" y="66" width="104" height="6" fill="#8a6440" />
      <rect x="24" y="34" width="10" height="32" fill="#8fa98a" />
      <rect x="36" y="30" width="9" height="36" fill="#d98c9a" />
      <rect x="47" y="38" width="11" height="28" fill="#f3e1a0" transform="rotate(8 52 66)" />
      <rect x="24" y="96" width="44" height="9" fill="#d98c9a" />
      <rect x="28" y="87" width="38" height="9" fill="#8fa98a" />
      <rect x="26" y="105" width="46" height="9" fill="#f3e1a0" />
      <g className="steam">
        <path d="M94 42 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M104 42 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="M86 48 h26 v8 a13 13 0 0 1 -26 0 z" fill="#fbf5e9" stroke="#4f5d3a" strokeWidth="2" />
      <path d="M112 52 a5 5 0 1 1 0 8" fill="none" stroke="#4f5d3a" strokeWidth="2" />
      <path d="M95 56 l3 -3 l3 3 l-3 3 z" fill="#d98c9a" />
    </svg>
  );
}
