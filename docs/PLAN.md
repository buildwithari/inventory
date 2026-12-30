# Plan and data model

Built from the app spec (kept outside this repo). Stages follow the spec's build order. Each stage ships as several small PRs, then pauses so it can be tried.

## Stack

- **Next.js 16 + TypeScript + Tailwind 4**, App Router, `src/` layout.
- **Supabase** for Postgres, Google sign-in and private image storage.
- **Vercel** for hosting and the evening cron job.
- **Claude API** (`@anthropic-ai/sdk`) for all text AI; **Gemini API** (`@google/genai`) only for dish images (user's choice, 2026-12-30). Model names live in env vars.
- **Web Push** with VAPID keys for notifications.
- Weather: Open-Meteo (free, no key). Stock dish photos: Pexels or Unsplash (decide in stage 5).

Simplest-option choices made so far:

- `cacheComponents` is turned off. Every page is private and per-user, so static shells buy little and add Suspense rules everywhere.
- Server Actions and Route Handlers talk to Supabase with the signed-in user's session. Row Level Security is the last line of defence.
- The allowed email is checked in `src/proxy.ts` on every request, and again in server code. Non-matching users are signed out.

## Data model (Postgres)

Every table has `id uuid`, `user_id uuid default auth.uid()`, `created_at`, `updated_at`. RLS on every table: `user_id = auth.uid()`. Tables are added in the stage that first needs them.

| Table | Key columns | Stage |
| --- | --- | --- |
| `settings` | one row per user: never_foods[], dislikes[], cuisines[], outfit_mode, city, reminder_time, reminder_enabled, daily_image_cap | 1 |
| `food_items` | name, aliases[], measure (`count` or `level`), unit, location (fridge/freezer/shelf), min_qty, always_have | 2 |
| `batches` | item_id, qty (numeric) or level (full/half/low), bought_on, use_by, opened_on | 2 |
| `inventory_events` | item_id, batch_id, kind (bought/cooked/used/wasted/corrected), delta, group_id, undone_at | 2 |
| `recipes` | name, image_path, cuisine, meal_types[], minutes, base_servings, steps[], needs_soaking, parent_id (for "my version"), is_ai_new | 3 |
| `recipe_ingredients` | recipe_id, item name, item_id, qty_per_serving, unit, optional | 3 |
| `cook_sessions` | recipe_id, servings, cooked_at, undone_at (links to events via group_id) | 3 |
| `shopping_items` | name, item_id, qty, unit, source (auto/manual), checked, bought_qty | 4 |
| `clothing_items` | kind, colour, seasons[], occasions[], tag (fem/masc/common), original_path, generated_path, status (review/approved), worn_count, last_worn | 6 |
| `outfits` | item_ids[], favourite | 6 |
| `wear_log` | worn_on, item_ids[] | 6 |
| `ai_calls` | kind, model, is_image, created_at (for the settings counter and daily cap) | 5 |
| `push_subscriptions` | endpoint, keys | 7 |

### Sync and conflicts

- Stock changes are written as relative deltas plus an event row, so two devices adding stock never overwrite each other.
- Edits to fields (name, recipe text) use optimistic concurrency: update `where updated_at = <seen value>`, and show "changed on another device" if no row matched.
- Undo reverses one event group.

### Images

Private Supabase Storage bucket. Images are resized in the browser before upload and served through short-lived signed URLs.

## Theme

- Fonts: Pacifico (script, titles only) and Lora (serif, everything else).
- Contrast checked: olive on cream 6.5, cherry on cream 5.6, olive on blush 4.8. Olive or cream on rose and sage is under 3, so rose and sage are used only for decoration and gingham, never behind text.
- Buttons are olive with cream text (6.5).

## Auth

- `src/proxy.ts` refreshes the Supabase session on every request, sends signed-out visitors to `/login` (401 for `/api/*`), and signs out any email that is not `ALLOWED_EMAIL`.
- `requireUser()` in `src/lib/auth.ts` checks again in server code. All private pages sit in the `src/app/(private)` route group, whose layout calls it.

## Food inventory (stage 2)

- Item names are unique, ignoring case. Aliases (curd / yogurt) are matched in app code.
- Level items (spices, oil) store Full / Half / Low as 1 / 0.5 / 0.25, so all stock math is the same.
- Batches are used oldest-bought first, as the spec says. Empty batches stay at 0 so Undo can refill them.
- Stock only changes through `add_stock`, `consume_stock`, `set_stock` and `undo_group` (SQL functions). They are atomic, use relative updates, and log every change in `inventory_events`.
- `npm run test:db` runs migrations and SQL tests against a throwaway local Postgres.
- Use-by defaults, home location and Full/Half/Low guesses come from keyword rules in `src/lib/food/shelf-life.ts`. They are rough rules of thumb and always editable. **Opened** sets use-by to the opened keep time, but never later than the current date. In the freezer, Opened changes nothing.
- Adding food whose name or alias matches an existing item adds a batch to that item instead of making a duplicate.
- Moving an item to another place recalculates use-by for its unopened batches.
- "Today" comes from the device's time zone, saved in a `tz` cookie, so use-by dates match the user's day.
- **Add to inventory** parses typed text with a rule-based parser (`src/lib/food/parse-haul.ts`), so it works without AI. AI parsing (Claude) is added on top and falls back to this. Dictation uses the phone keyboard's mic, the simplest option that works on Android and iPhone.
- A haul is saved as one event group, so Undo takes back the whole haul.

## AI

- `src/lib/ai/claude.ts` `generateJson` calls the Messages API with structured JSON output (`output_config.format`), effort `low` (simple extraction), a 20 s timeout and one retry, and server-side refusal fallbacks (`fallbacks: "default"`). It returns null when there is no key or a call fails, so every AI feature has a non-AI fallback.
- Default text model `claude-opus-5-5` ($4 / $20 per MTok, checked 2026-12-30). Override with `CLAUDE_TEXT_MODEL`.
- `src/lib/ai/gemini.ts` is for images only (stage 5).
- Every call is logged in `ai_calls` for the Settings count and, later, the daily image cap.
- AI output is validated line by line before use (`src/lib/food/validate-haul.ts`).

## Motion and whimsy

- Page slides use React's `<ViewTransition>` (`src/components/page-transition.tsx`). Every page is wrapped in it, and links set `transitionTypes` to `nav-forward` or `nav-back`.
- Shared motion lives in `globals.css`: spring easing, button squish, pill pop, `.rise` stagger (set `--i`), bottom-sheet spring.
- `prefers-reduced-motion` turns every animation into an instant change.

## Recipes and cooking (stage 3)

- Ingredients are stored by name, not linked to a food item. They are matched to stock at read time (with aliases), so items added later just work.
- `save_recipe` saves a recipe and its ingredients atomically, refusing a stale edit (`changed_elsewhere`).
- `cook_recipe` deducts each line in the item's own unit as one Undo group and logs a `cook_sessions` row. `undo_cook` reverses it. Inline amount changes are sent as lines and never touch the recipe.
- `touch_updated_at` uses `clock_timestamp()` so updates inside one transaction still change `updated_at`.
- Unit conversion works only within a family (g/kg; ml/litres/cups/tbsp/tsp; pieces/dozen). Cups of rice against kg of rice can't be converted safely, so the cook screen asks for that amount.
- Full/Half/Low items (spices, oil) aren't deducted when cooking by default. The user can lower the level on the cook screen.
- "Ready to cook" means every required ingredient is in stock in a big enough amount. Optional ones never block.
- The recipe form takes amounts for the whole recipe ("120 g for 2 servings") and stores them per serving.
- **Save as my version** saves a new recipe linked to the original (`parent_id`). If the name is unchanged, it adds "(my version)".
- A "never" food in a recipe's ingredients shows a warning on the form. AI suggestions (stage 5) will filter them out in code.
- **Cooking:** Cook this (with chosen servings) → tick off steps → Cooked it → "What did you use?" with editable amounts, Didn't use, and a level choice for Full/Half/Low items (default: leave as is). When the recipe unit can't convert to the pantry unit (1 onion vs kg), a second box asks how much to take, in the pantry's unit (default 0).
- Taking stock is one Undo group (`cook_recipe`); the toast's Undo calls `undo_cook`. Changed amounts prompt "Save these to the recipe too?", No by default.

## Shopping list (stage 4)

- `shopping_items` holds manual entries and automatic ones (`auto_key`, e.g. `item:<id>`). Opening the list syncs automatic entries with the pantry (`src/lib/food/shopping.ts`).
- Automatic reasons: below the item's minimum; an Always have item that is out (counted) or Low (Full/Half/Low); short for a "usual" recipe, meaning one cooked in the last 30 days (simplest reading of "usual recipes").
- A dismissed automatic entry stays hidden until its need goes away. Ticked entries are never removed by the sync.
- The list page is a notepad (`fridge/shopping`). Typing "eggs, 1 kg onions, soap" adds lines (rule-based parser; no amount is stored unless one was typed).
- Ticked lines show **Bought** (editable amount) and **Not for the pantry** (for non-food). **Put away** adds the food to the pantry as one Undo group (`addToPantry`, shared with the haul page) and clears the ticked lines; Undo restores both. Full/Half/Low items go in as Full.
- Offline use is stage 7.

## Swipe suggestions (stage 4)

- `src/lib/food/suggest.ts` ranks dishes for a meal: ingredients nearest their use-by first, then ready-to-cook, then preferred cuisine, then dishes not cooked for a while (never cooked counts as 60 days). Dislikes (matched as whole words in the dish name) go last. Never foods (in any ingredient) are left out entirely.
- A recipe with no meal types shows for every meal. **Under 30 minutes** leaves out recipes with no time set.
- The meal is preselected by local time: breakfast before 11, lunch before 4 pm, snack before 6 pm, then dinner.
- The swipe screen (`fridge/suggest`) ranks on the device, so changing the meal or **Under 30 minutes** is instant. Swipe left (or ←) shows the next dish; swipe right, tap the card (or →) opens the recipe. Visible buttons were removed at the user's request; the button pair stays for screen readers (`sr-only`), and mouse drag and arrow keys cover laptops. Nothing about a swipe is saved, so skipped dishes come back next time.
- A card missing required ingredients offers **Add to shopping list** (skips names already on the list) and **Cook anyway**.

## Dish images (stage 5)

- Photos live in the private Supabase Storage bucket `dish-images` (migration 0006), one folder per user, shown through 1-hour signed links (`src/lib/images.ts`).
- Uploads are shrunk on the device to 1400 px JPEG before upload. The old file is deleted when replaced, unless another recipe (a "my version" copy) still uses it.
- Order per the spec: the user's photo, then a stock photo, then an AI picture; the drawing (`RecipeArt`) shows whenever there is none. **Change photo** is on every recipe page.
- Stock photos come from Openverse (free, openly licensed, no key; simplest free option). The server looks the chosen photo up again by id, downloads it (JPEG/PNG/WebP, under 5 MB) into the user's storage, and stores a credit line ("Photo: name, CC BY 2.0") shown on the image.
- AI pictures use Gemini Nano Banana 2.1 (`gemini-nano-banana-2.1`, $0.0336 per 1K image, no free tier, checked 2026-12-30), 4:3 at 1K. Model in `GEMINI_IMAGE_MODEL`. The prompt names the dish and its main ingredients, home-cooked look, gingham cloth, no text.
- The daily cap (Settings, default 20) counts successful pictures in the last 24 hours (rolling, the simplest reading of "daily"). A recipe already showing an AI picture can't make another (the spec's "don't regenerate").

## AI recipe ideas (stage 5)

- `src/lib/food/ideas.ts`: Claude gets the in-stock list (with "use soon" marks), the chosen cuisines, never foods, dislikes and existing dish names, and returns 6 dishes as structured JSON. Code then drops any idea with a never food (in its name or any ingredient), a dislike in its name, a repeat of a saved dish, or a broken shape.
- Ideas are stored as recipes with `is_new = true`, kept out of the recipe list, swipe suggestions and shopping rules. Cooking one (`cook_recipe` sets `is_new = false`) saves it to the recipes automatically. Asking for new ideas replaces the uncooked ones.
- The **Ideas** tab asks for cuisines every time (nothing preselected; the profile's cuisines are listed first, plus common ones and a free-text box). **Get ideas** calls Claude at medium effort (about 30 s) and shows the ideas as **New** cards. An idea's recipe page says "Cook it and it's saved to your recipes".

## Kitchen appliances (user request, 2026-12-30)

- `settings.appliances` (migration 0007, default stove, pressure cooker, mixer grinder), chosen in Settings.
- What a recipe needs is read from its name and steps (`src/lib/food/appliances.ts`): "air fry", "bake"/"preheat"/"oven", "microwave", "pressure cook"/"whistles", "blend"/"grind"/"purée", and so on. Pan words like "toast the jeera" or "dry roast" don't count. A blender and a mixer grinder stand in for each other. No tagging needed, and pasted or AI recipes are covered too.
- Swipe suggestions and AI ideas leave out dishes needing an appliance the cook lacks (ideas: in the prompt and checked in code). The recipe page shows a note instead of hiding the dish.

## Wardrobe (stage 6)

- Tables (migration 0008): `clothing_items` (kind top/bottom/one-piece/layer, colour, pattern, seasons, occasions, style fem/masc/common, warmth light/medium/warm, original and clean image paths, status processing/review/ready), `outfits` (saved favourites, item id list), `wears` (date + item ids). Private storage bucket `clothes`.
- An outfit is a top and a bottom, or one one-piece, plus at most one layer (simplest rule that covers kurtas, sarees and dresses). Shoes and bags are out per the spec.
- `src/lib/wardrobe/rules.ts` checks every outfit in code: masc mode never uses a fem item, only reviewed items, nothing hidden by **Not today**.
- "Last worn" is read from `wears`, not stored on items.
- **Adding:** photos are shrunk on the phone and uploaded to the user's folder, then rows are made as `processing`. After the response (`after()`), Claude tags each photo (vision, low effort, a few seconds; the user chose Claude for all non-image AI) and Gemini makes a clean flat-lay picture, two items at a time. Either can fail alone; the item still reaches Review. Items stuck in `processing` for 3 minutes move to Review with what they have.
- **Review tray:** your photo beside the tidy picture. Choose either, **Try again** (keeps typed details), fix details, then **Add to closet**. Tidy pictures count toward the daily image cap.
- Deleting an item removes its pictures. Past wears keep their dates; outfits skip items that no longer exist.
