import { parseLine } from "./parse-haul";
import type { RecipeDraft } from "./recipe-input";

const INGREDIENT_HEAD = /^(ingredients?|you will need|what you need)\s*:?\s*$/i;
const STEPS_HEAD = /^(method|steps|instructions|directions|preparation|how to make( it)?)\s*:?\s*$/i;
const BULLET = /^\s*(?:[-*•·▢□✓]|\d+[.)]|step\s*\d+\s*[:.)-]?)\s*/i;
const TO_TASTE = /\b(to taste|as needed|as required|a pinch|pinch of)\b/i;
const OPTIONAL = /\(?\boptional\b\)?/i;

function ingredientFrom(line: string): RecipeDraft["ingredients"][number] | null {
  let text = line.replace(BULLET, "").trim();
  if (!text) return null;
  const optional = OPTIONAL.test(text);
  const toTaste = TO_TASTE.test(text);
  text = text.replace(OPTIONAL, "").replace(TO_TASTE, "").replace(/[,;]\s*$/, "").replace(/\s+/g, " ").trim();
  // Drop notes after a comma: "onion, finely chopped" -> "onion"
  const [main] = text.split(/,\s*(?=[a-z])/i);
  const parsed = parseLine(main);
  if (!parsed) return null;
  const hasAmount = /\d|[½¼¾⅓⅔]|\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|quarter|dozen)\b/i.test(main);
  if (toTaste || !hasAmount || parsed.measure === "level") return { name: parsed.name, amount: "", unit: "", optional };
  return { name: parsed.name, amount: parsed.qty, unit: parsed.unit, optional };
}

// Looks like an ingredient if it starts with an amount, or is short and has no full stop.
function looksLikeIngredient(line: string): boolean {
  const t = line.replace(BULLET, "").trim();
  return /^(\d|½|¼|¾|a |an |one |two |half )/i.test(t) || (t.split(" ").length <= 5 && !/[.!?]$/.test(t));
}

// A best-effort reader for pasted recipes, used when AI is off or fails.
export function parseRecipeText(text: string): RecipeDraft {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const draft: RecipeDraft = { name: "", cuisine: "", meal_types: [], minutes: "", servings: 2, needs_soaking: /\bsoak/i.test(text), steps: [], ingredients: [] };

  const serves = text.match(/\bserves\s*:?\s*(\d+)|(\d+)\s*(?:servings|people|portions)\b/i);
  if (serves) draft.servings = Number(serves[1] ?? serves[2]);
  const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/i);
  const mins = text.match(/(\d+)\s*(?:minutes?|mins?)\b/i);
  const total = (hours ? Number(hours[1]) * 60 : 0) + (mins ? Number(mins[1]) : 0);
  if (total) draft.minutes = Math.round(total);

  let section: "none" | "ingredients" | "steps" = "none";
  for (const [i, line] of lines.entries()) {
    if (INGREDIENT_HEAD.test(line)) { section = "ingredients"; continue; }
    if (STEPS_HEAD.test(line)) { section = "steps"; continue; }
    if (i === 0 && !draft.name) { draft.name = line.replace(/^recipe\s*:\s*/i, "").replace(/[:.]$/, ""); continue; }
    if (/^(serves|servings|prep|cook|total)\b.*\d/i.test(line)) continue; // meta lines

    const kind = section === "none" ? (looksLikeIngredient(line) ? "ingredients" : "steps") : section;
    if (kind === "ingredients") {
      const ing = ingredientFrom(line);
      if (ing) draft.ingredients.push(ing);
    } else {
      draft.steps.push(line.replace(BULLET, "").trim());
    }
  }
  return draft;
}
