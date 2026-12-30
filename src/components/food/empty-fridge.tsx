import Link from "next/link";

// Shown when nothing has been added yet: an open, empty fridge with one lonely cherry.
export function EmptyFridge() {
  return (
    <div className="paper flex flex-col items-center gap-4 p-6 text-center">
      <svg viewBox="0 0 160 150" className="h-36 w-40" aria-hidden>
        <rect x="40" y="8" width="72" height="132" rx="18" fill="#b9dccb" stroke="white" strokeWidth="8" paintOrder="stroke" />
        <rect x="46" y="54" width="60" height="78" rx="8" fill="#fbf5e9" />
        <line x1="48" y1="80" x2="104" y2="80" stroke="#d9cdb4" strokeWidth="2" />
        <line x1="48" y1="106" x2="104" y2="106" stroke="#d9cdb4" strokeWidth="2" />
        <line x1="42" y1="50" x2="110" y2="50" stroke="#4f5d3a" strokeWidth="3" />
        <g className="lonely-cherry">
          <path d="M76 92 q2 -8 8 -10" stroke="#4f5d3a" strokeWidth="1.5" fill="none" />
          <circle cx="76" cy="99" r="6" fill="#a93f45" />
          <circle cx="74" cy="97" r="1.5" fill="white" opacity="0.7" />
        </g>
        {/* Door swung wide open */}
        <path d="M112 50 L150 40 V132 L112 140 Z" fill="#b9dccb" stroke="#4f5d3a" strokeWidth="1.5" />
        <rect x="140" y="70" width="4" height="24" rx="2" fill="#4f5d3a" />
        <text x="22" y="30" fontSize="14" fill="#d98c9a">♥</text>
      </svg>
      <div>
        <p className="title-script pr-1 text-2xl text-cherry">A little empty in here!</p>
        <p className="mt-1">Add what you have, all at once or shelf by shelf.</p>
      </div>
      <Link href="/fridge/haul" transitionTypes={["nav-forward"]} className="btn">+ Add to inventory</Link>
    </div>
  );
}
