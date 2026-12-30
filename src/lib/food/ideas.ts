import { applianceLabel, appliancesNeeded, missingAppliances } from "./appliances";
import { neverFoodsIn, type RecipeDraft } from "./recipe-input";
import { draftFromAI } from "./validate-recipe";
import { formatQty } from "./quantity";
import { flags, totalQty } from "./stock";
import type { ItemWithBatches } from "./types";

export const IDEA_COUNT = 6;

export const IDEAS_SYSTEM = `You suggest new dishes for a home cook in India, cooking for one or two.
Rules:
- Build each dish mainly from the ingredients in stock. A few common staples beyond the list are fine; keep extras few.
- Prefer ingredients marked "use soon".
- Only cuisines from the list given. Everyday home food, not restaurant or party dishes.
- Never use any ingredient on the "never" list, in any form (no stock, broth, mince or fat from it).
- Avoid the dislikes.
- Only use the kitchen appliances listed. If an appliance isn't listed, don't use it or mention it.
- Do not suggest any dish in "already has".
- amount is the number for the whole recipe for "servings" people (use 2). Leave amount out for "to taste".
- unit is one of: pieces, cups, tbsp, tsp, pinches, cloves, inches, handfuls, sprigs, bunches, packets, g, kg, ml, litres.
- steps are short, one action each, in order, without numbering.
- meal_types: any of breakfast, lunch, dinner, snack that suit the dish. needs_soaking is true if anything must be soaked ahead.`;

const INGREDIENT = {
  type: "object",
  properties: { name: { type: "string" }, amount: { type: "number" }, unit: { type: "string" }, optional: { type: "boolean" } },
  required: ["name"],
};
export const IDEAS_SCHEMA = {
  type: "object",
  properties: {
    ideas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          cuisine: { type: "string" },
          meal_types: { type: "array", items: { type: "string", enum: ["breakfast", "lunch", "dinner", "snack"] } },
          minutes: { type: "number" },
          servings: { type: "number" },
          needs_soaking: { type: "boolean" },
          ingredients: { type: "array", items: INGREDIENT },
          steps: { type: "array", items: { type: "string" } },
        },
        required: ["name", "cuisine", "ingredients", "steps"],
      },
    },
  },
  required: ["ideas"],
};

export type IdeaInput = { items: ItemWithBatches[]; today: string; cuisines: string[]; neverFoods: string[]; dislikes: string[]; existing: string[]; appliances?: string[] };

// The user message: what's in stock and the cook's preferences.
export function ideasPrompt(p: IdeaInput): string {
  const stock = p.items
    .filter((i) => totalQty(i) > 0)
    .map((i) => {
      const soon = flags(i, p.today).some((f) => f === "use-soon" || f === "expired");
      return `- ${i.name}: ${formatQty(totalQty(i), i.measure, i.unit)}${soon ? " (use soon)" : ""}`;
    });
  return [
    `Suggest ${IDEA_COUNT} new dishes.`,
    `Cuisines: ${p.cuisines.join(", ")}`,
    `Never: ${p.neverFoods.join(", ") || "none"}`,
    `Dislikes: ${p.dislikes.join(", ") || "none"}`,
    ...(p.appliances ? [`Kitchen appliances: ${p.appliances.map(applianceLabel).join(", ") || "none"}`] : []),
    `Already has: ${p.existing.join(", ") || "none"}`,
    "In stock:",
    ...(stock.length ? stock : ["- (nothing yet)"]),
  ].join("\n");
}

const word = (text: string, w: string) => {
  const t = w.trim().toLowerCase().replace(/s$/, "");
  return !!t && new RegExp(`(^|[^a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?([^a-z]|$)`).test(text.toLowerCase());
};

// Check the AI's ideas in code: valid shape, no never foods, no dislikes, nothing already
// saved, and no appliance the cook doesn't have.
export function cleanIdeas(raw: unknown, p: Pick<IdeaInput, "neverFoods" | "dislikes" | "existing" | "appliances">): RecipeDraft[] {
  const list = raw && typeof raw === "object" && Array.isArray((raw as { ideas?: unknown }).ideas) ? (raw as { ideas: unknown[] }).ideas : [];
  const seen = new Set(p.existing.map((n) => n.trim().toLowerCase()));
  const out: RecipeDraft[] = [];
  for (const item of list.slice(0, IDEA_COUNT * 2)) {
    const d = draftFromAI(item);
    if (!d || !d.name || !d.ingredients.length || !d.steps.length) continue;
    const key = d.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    if (neverFoodsIn([d.name, ...d.ingredients.map((i) => i.name)], p.neverFoods).length) continue;
    if (p.dislikes.some((x) => word(d.name, x))) continue;
    if (p.appliances && missingAppliances(appliancesNeeded(d), p.appliances).length) continue;
    seen.add(key);
    out.push(d);
  }
  return out.slice(0, IDEA_COUNT);
}
