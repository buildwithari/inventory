// Simple vector placeholders. Replaced later by Gemini-painted stickers.
// The thick white outline plus shadow gives the die-cut look.

const outline = { stroke: "white", strokeWidth: 10, strokeLinejoin: "round" as const, paintOrder: "stroke" as const };

export function FridgeSticker() {
  return (
    <svg viewBox="0 0 120 160" className="h-full w-full drop-shadow-md" aria-hidden>
      <rect x="20" y="10" width="80" height="140" rx="22" fill="#b9dccb" {...outline} />
      <line x1="22" y1="62" x2="98" y2="62" stroke="#4f5d3a" strokeWidth="3" />
      <rect x="82" y="26" width="6" height="22" rx="3" fill="#4f5d3a" />
      <rect x="82" y="76" width="6" height="30" rx="3" fill="#4f5d3a" />
      <circle cx="40" cy="40" r="6" fill="#a93f45" />
      <rect x="30" y="150" width="10" height="6" rx="2" fill="#4f5d3a" />
      <rect x="80" y="150" width="10" height="6" rx="2" fill="#4f5d3a" />
    </svg>
  );
}

export function WardrobeSticker() {
  return (
    <svg viewBox="0 0 120 160" className="h-full w-full drop-shadow-md" aria-hidden>
      <path d="M16 40 Q60 0 104 40 V146 H16 Z" fill="#f4c9ce" {...outline} />
      <line x1="60" y1="34" x2="60" y2="146" stroke="#d98c9a" strokeWidth="3" />
      <circle cx="54" cy="92" r="3.5" fill="#4f5d3a" />
      <circle cx="66" cy="92" r="3.5" fill="#4f5d3a" />
      <path d="M30 70 L44 58 L58 70" fill="none" stroke="#4f5d3a" strokeWidth="3" strokeLinecap="round" />
      <path d="M44 58 v-6 a4 4 0 1 1 4 -4" fill="none" stroke="#4f5d3a" strokeWidth="3" strokeLinecap="round" />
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
      <rect x="47" y="38" width="11" height="28" fill="#f3e1a0" />
      <rect x="24" y="96" width="44" height="9" fill="#d98c9a" />
      <rect x="28" y="87" width="38" height="9" fill="#8fa98a" />
      <rect x="26" y="105" width="46" height="9" fill="#f3e1a0" />
      <path d="M86 48 h26 v8 a13 13 0 0 1 -26 0 z" fill="#fbf5e9" stroke="#4f5d3a" strokeWidth="2" />
      <path d="M112 52 a5 5 0 1 1 0 8" fill="none" stroke="#4f5d3a" strokeWidth="2" />
    </svg>
  );
}
