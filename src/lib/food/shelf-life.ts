import { addDays } from "./dates";
import type { Location, Measure } from "./types";

// Rough keep times in days, by where the food is kept. These are kitchen
// rules of thumb, not food-safety advice, and every date stays editable.
type Rule = {
  words: string[];
  home: Location; // where it usually goes
  days: Partial<Record<Location, number>>;
  opened?: number; // days left once opened
  measure?: Measure;
};

// Order matters: the first rule with a matching word wins, so specific
// phrases ("coriander powder", "frozen peas") come before general ones.
const RULES: Rule[] = [
  { words: ["peanut butter"], home: "shelf", days: { shelf: 180 }, opened: 90 },
  { words: ["bell pepper"], home: "fridge", days: { fridge: 7, freezer: 90, shelf: 2 } },
  { words: ["corn flakes"], home: "shelf", days: { shelf: 60 }, opened: 14 },
  { words: ["frozen"], home: "freezer", days: { freezer: 180, fridge: 2 } },
  { words: ["ice cream"], home: "freezer", days: { freezer: 60 } },
  {
    words: ["powder", "masala", "haldi", "turmeric", "jeera", "cumin", "mustard seed", "rai", "hing", "asafoetida",
      "ajwain", "methi seed", "fennel", "saunf", "cardamom", "elaichi", "clove", "cinnamon", "pepper", "kasuri", "bay leaf", "spice"],
    home: "shelf", days: { shelf: 365 }, opened: 365, measure: "level",
  },
  { words: ["salt", "sugar", "jaggery", "gur"], home: "shelf", days: { shelf: 730 }, opened: 730, measure: "level" },
  { words: ["oil"], home: "shelf", days: { shelf: 180 }, opened: 120, measure: "level" },
  { words: ["ghee"], home: "shelf", days: { shelf: 180, fridge: 270 }, opened: 90, measure: "level" },
  { words: ["tea", "coffee"], home: "shelf", days: { shelf: 365 }, opened: 180, measure: "level" },
  { words: ["vinegar", "honey", "soy sauce"], home: "shelf", days: { shelf: 365 }, opened: 365, measure: "level" },
  { words: ["milk"], home: "fridge", days: { fridge: 5, freezer: 30, shelf: 1 }, opened: 3 },
  { words: ["curd", "yogurt", "yoghurt", "dahi", "buttermilk", "chaas"], home: "fridge", days: { fridge: 7 }, opened: 4 },
  { words: ["paneer", "tofu"], home: "fridge", days: { fridge: 5, freezer: 60 }, opened: 2 },
  { words: ["cream", "malai"], home: "fridge", days: { fridge: 7 }, opened: 3 },
  { words: ["butter"], home: "fridge", days: { fridge: 30, freezer: 180 }, opened: 21 },
  { words: ["cheese"], home: "fridge", days: { fridge: 21, freezer: 90 }, opened: 7 },
  { words: ["egg"], home: "fridge", days: { fridge: 21, shelf: 10 } },
  { words: ["bread", "pav", "bun", "roti", "paratha", "naan", "tortilla"], home: "shelf", days: { shelf: 4, fridge: 7, freezer: 60 }, opened: 3 },
  { words: ["chicken", "mutton", "lamb", "fish", "prawn", "shrimp", "meat", "keema"], home: "fridge", days: { fridge: 2, freezer: 90 } },
  {
    words: ["spinach", "palak", "methi", "coriander", "dhania", "cilantro", "mint", "pudina", "lettuce", "curry leaves", "spring onion", "greens", "saag"],
    home: "fridge", days: { fridge: 4, freezer: 60, shelf: 1 },
  },
  { words: ["chutney"], home: "fridge", days: { fridge: 7, freezer: 60 } },
  { words: ["jam", "pickle", "achar", "ketchup", "sauce"], home: "shelf", days: { shelf: 365, fridge: 180 }, opened: 60 },
  { words: ["tomato"], home: "shelf", days: { shelf: 5, fridge: 10 } },
  { words: ["onion", "potato", "aloo", "pyaz", "sweet potato"], home: "shelf", days: { shelf: 30, fridge: 30 } },
  { words: ["garlic", "ginger", "lahsun", "adrak"], home: "shelf", days: { shelf: 21, fridge: 30, freezer: 90 } },
  { words: ["banana"], home: "shelf", days: { shelf: 4 } },
  { words: ["lemon", "lime", "nimbu"], home: "fridge", days: { fridge: 21, shelf: 7 } },
  { words: ["apple", "orange", "pomegranate"], home: "fridge", days: { fridge: 30, shelf: 7 } },
  { words: ["mango", "papaya", "grape", "berry", "berries", "guava", "chikoo", "pear"], home: "fridge", days: { fridge: 5, shelf: 3 } },
  { words: ["chilli", "chili", "mirchi"], home: "fridge", days: { fridge: 10, shelf: 4 } },
  {
    words: ["rice", "atta", "flour", "maida", "dal", "lentil", "besan", "sooji", "rava", "semolina", "poha", "oats",
      "pasta", "noodle", "chana", "rajma", "moong", "urad", "masoor", "toor", "chickpea", "millet", "ragi", "quinoa"],
    home: "shelf", days: { shelf: 180 }, opened: 120,
  },
  { words: ["almond", "cashew", "raisin", "walnut", "peanut", "nut", "dry fruit", "makhana"], home: "shelf", days: { shelf: 120, fridge: 180 }, opened: 60 },
  { words: ["biscuit", "cookie", "namkeen", "chips", "snack", "rusk", "cereal", "cornflakes"], home: "shelf", days: { shelf: 60 }, opened: 14 },
  {
    words: ["capsicum", "carrot", "beans", "cauliflower", "gobi", "cabbage", "okra", "bhindi", "brinjal", "baingan",
      "cucumber", "peas", "matar", "gourd", "lauki", "tinda", "beetroot", "radish", "mooli", "pumpkin", "corn", "mushroom", "zucchini", "broccoli"],
    home: "fridge", days: { fridge: 7, freezer: 90, shelf: 2 },
  },
];

const DEFAULT_DAYS: Record<Location, number> = { fridge: 7, freezer: 90, shelf: 30 };
const DEFAULT_OPENED: Record<Location, number | null> = { fridge: 4, freezer: null, shelf: 30 };

function findRule(name: string): Rule | undefined {
  const n = " " + name.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim() + " ";
  // Match whole words, allowing a plural "s" or "es" on the end.
  return RULES.find((r) => r.words.some((w) => new RegExp(`\\s${w}(s|es)?\\s`).test(n)));
}

export function guessLocation(name: string): Location {
  return findRule(name)?.home ?? "fridge";
}

export function guessMeasure(name: string): Measure {
  return findRule(name)?.measure ?? "count";
}

export function shelfDays(name: string, location: Location): number {
  return findRule(name)?.days[location] ?? DEFAULT_DAYS[location];
}

export function defaultUseBy(name: string, location: Location, boughtOn: string): string {
  return addDays(boughtOn, shelfDays(name, location));
}

// The use-by date after tapping Opened. Never later than the current one.
export function openedUseBy(name: string, location: Location, today: string, current: string | null): string | null {
  const rule = findRule(name);
  const days = location === "freezer" ? null : (rule?.opened ?? DEFAULT_OPENED[location]);
  if (days == null) return current;
  const opened = addDays(today, days);
  return current && current < opened ? current : opened;
}
