// A hand-drawn style picture for a recipe, picked from its name. Used until a
// photo is added (stage 5), so every recipe card always has an image.

type Dish = "bowl" | "flat" | "rice" | "cup" | "sweet" | "pot" | "eggs";

const DISH_WORDS: [Dish, string[]][] = [
  ["cup", ["chai", "tea", "coffee", "lassi", "smoothie", "shake", "juice", "soup", "rasam"]],
  ["sweet", ["kheer", "halwa", "cake", "ladoo", "laddu", "payasam", "pudding", "dessert", "barfi", "sheera"]],
  ["flat", ["roti", "paratha", "dosa", "chilla", "cheela", "uttapam", "thepla", "puri", "naan", "pancake", "toast", "sandwich", "omelette"]],
  ["rice", ["rice", "pulao", "biryani", "khichdi", "poha", "upma", "fried rice", "pongal"]],
  ["eggs", ["egg", "anda", "bhurji"]],
  ["bowl", ["dal", "curry", "sabzi", "sabji", "rajma", "chole", "chana", "korma", "masala", "kadhi", "sambar", "paneer", "palak", "bhaji", "stew"]],
];

// Colour of the food, from what's in the name.
const FOOD_COLOURS: [string, string[]][] = [
  ["#7fa65a", ["palak", "spinach", "saag", "methi", "green", "pudina", "mint", "peas", "matar"]],
  ["#b5562e", ["rajma", "chole", "chana", "tomato", "rasam", "makhani", "butter"]],
  ["#e3b23c", ["dal", "khichdi", "kadhi", "poha", "upma", "turmeric", "pongal", "sambar", "egg", "anda"]],
  ["#c97b3d", ["chai", "tea", "coffee", "paratha", "roti", "dosa", "halwa", "biryani"]],
  ["#f6efe0", ["kheer", "rice", "curd", "lassi", "raita", "idli", "milk", "payasam"]],
  ["#e07a5f", ["paneer", "korma", "tikka", "masala"]],
];

const CARD_COLOURS = ["#f4c9ce", "#b9dccb", "#f3e1a0", "#e7d3c1", "#d9e7d4"];

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

function pick<T>(name: string, table: [T, string[]][], fallback: T): T {
  const n = name.toLowerCase();
  return table.find(([, words]) => words.some((w) => n.includes(w)))?.[0] ?? fallback;
}

export function RecipeArt({ name, className = "" }: { name: string; className?: string }) {
  const dish = pick<Dish>(name, DISH_WORDS, "pot");
  const food = pick(name, FOOD_COLOURS, "#d98c9a");
  const bg = CARD_COLOURS[hash(name) % CARD_COLOURS.length];

  return (
    <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={`Drawing of ${name}`}>
      <rect width="160" height="120" fill={bg} />
      <g opacity="0.35" stroke="white" strokeWidth="6">
        {[20, 50, 80, 110, 140].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="120" />)}
        {[15, 45, 75, 105].map((y) => <line key={y} x1="0" y1={y} x2="160" y2={y} />)}
      </g>
      <g className="art-steam" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.9">
        <path d="M66 40 q-5 -7 0 -14 q5 -7 0 -14" />
        <path d="M80 38 q-5 -7 0 -14 q5 -7 0 -14" />
        <path d="M94 40 q-5 -7 0 -14 q5 -7 0 -14" />
      </g>
      <Dish kind={dish} food={food} />
    </svg>
  );
}

function Dish({ kind, food }: { kind: Dish; food: string }) {
  const ink = "#4f5d3a";
  switch (kind) {
    case "cup":
      return (
        <g stroke={ink} strokeWidth="2">
          <ellipse cx="80" cy="104" rx="38" ry="7" fill="#fbf5e9" />
          <path d="M56 56 h48 l-5 40 a8 8 0 0 1 -8 6 h-22 a8 8 0 0 1 -8 -6 z" fill="#fbf5e9" />
          <path d="M104 64 a10 10 0 0 1 0 20 h-3" fill="none" />
          <ellipse cx="80" cy="57" rx="23" ry="4" fill={food} />
          <path d="M70 76 l4 -4 l4 4 l-4 4 z" fill="#d98c9a" stroke="none" />
        </g>
      );
    case "flat":
      return (
        <g stroke={ink} strokeWidth="2">
          <ellipse cx="80" cy="88" rx="58" ry="18" fill="#fbf5e9" />
          <ellipse cx="80" cy="84" rx="40" ry="11" fill={food} />
          <ellipse cx="74" cy="80" rx="38" ry="10" fill={food} />
          <path d="M60 78 q8 -3 14 0 M84 82 q6 -3 12 0" fill="none" stroke="#fff6dc" strokeWidth="2" />
          <circle cx="118" cy="74" r="7" fill="#a93f45" />
        </g>
      );
    case "rice":
      return (
        <g stroke={ink} strokeWidth="2">
          <ellipse cx="80" cy="92" rx="58" ry="16" fill="#fbf5e9" />
          <path d="M42 90 q38 -50 76 0 z" fill={food} />
          <g fill="white" stroke="none" opacity="0.8">
            <ellipse cx="66" cy="76" rx="3" ry="1.5" /><ellipse cx="80" cy="68" rx="3" ry="1.5" /><ellipse cx="92" cy="80" rx="3" ry="1.5" />
            <ellipse cx="74" cy="84" rx="3" ry="1.5" /><ellipse cx="100" cy="86" rx="3" ry="1.5" />
          </g>
          <path d="M88 62 q6 -8 12 -6 q-2 7 -12 6" fill="#8fa98a" />
        </g>
      );
    case "eggs":
      return (
        <g stroke={ink} strokeWidth="2">
          <ellipse cx="80" cy="90" rx="56" ry="17" fill="#fbf5e9" />
          <path d="M50 86 q6 -18 22 -10 q14 -12 22 2 q16 -4 16 10 q-10 10 -30 8 q-24 4 -30 -10z" fill="white" />
          <circle cx="70" cy="84" r="8" fill={food} />
          <circle cx="94" cy="86" r="7" fill={food} />
        </g>
      );
    case "sweet":
      return (
        <g stroke={ink} strokeWidth="2">
          <path d="M44 72 h72 a36 30 0 0 1 -72 0 z" fill="#fbf5e9" />
          <ellipse cx="80" cy="72" rx="36" ry="7" fill={food} />
          <circle cx="70" cy="70" r="2.5" fill="#8fa98a" stroke="none" />
          <circle cx="86" cy="68" r="2.5" fill="#a93f45" stroke="none" />
          <circle cx="94" cy="72" r="2" fill="#e6c65c" stroke="none" />
          <path d="M60 88 l4 -4 l4 4 l-4 4 z" fill="#d98c9a" stroke="none" />
        </g>
      );
    case "bowl":
      return (
        <g stroke={ink} strokeWidth="2">
          <ellipse cx="80" cy="104" rx="30" ry="5" fill="#e7d3c1" />
          <path d="M38 64 h84 a42 38 0 0 1 -84 0 z" fill="#fbf5e9" />
          <ellipse cx="80" cy="64" rx="42" ry="9" fill={food} />
          <path d="M60 62 q4 -3 8 0 M84 66 q4 -3 8 0" fill="none" stroke="white" strokeWidth="2" opacity="0.7" />
          <path d="M96 58 q6 -8 12 -6 q-2 7 -12 6" fill="#8fa98a" />
          <path d="M52 82 h56" stroke="#d98c9a" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g stroke={ink} strokeWidth="2">
          <rect x="44" y="56" width="72" height="46" rx="10" fill="#8fa98a" />
          <rect x="38" y="52" width="84" height="8" rx="4" fill="#4f5d3a" />
          <path d="M70 50 a10 6 0 0 1 20 0" fill="#4f5d3a" />
          <path d="M44 66 h-8 M116 66 h8" strokeWidth="4" strokeLinecap="round" />
          <path d="M56 80 l5 -5 l5 5 l-5 5 z M94 80 l5 -5 l5 5 l-5 5 z" fill="#f4c9ce" stroke="none" />
        </g>
      );
  }
}
