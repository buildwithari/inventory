# Inventory

A private app to track food and clothes, and to pick what to cook and wear.

## Local setup

1. Install Node 22 or newer.
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill it in (see Supabase below).
4. `npm run dev` and open http://localhost:3000

## Supabase (database and Google sign-in)

1. Create a free project at https://supabase.com. Pick a region near you.
2. In **Project Settings → API Keys**, copy the project URL and the **publishable** key into `.env.local`.
3. Set `ALLOWED_EMAIL` in `.env.local` to your Google address.

### Google sign-in

1. Go to https://console.cloud.google.com, create a project, and open **APIs & Services → OAuth consent screen**. Choose **External**, fill in the app name and your email, and add yourself as a test user.
2. Open **Credentials → Create credentials → OAuth client ID**. Type: **Web application**.
3. Under **Authorized redirect URIs**, add the callback URL shown in Supabase at **Authentication → Sign In / Providers → Google** (it looks like `https://<project>.supabase.co/auth/v1/callback`).
4. Copy the Google client ID and secret into that Supabase Google provider page and enable it.
5. In Supabase **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` for now, and add `http://localhost:3000/auth/callback` to Redirect URLs. Add your production URL later.

Only `ALLOWED_EMAIL` gets past sign-in. Anyone else is signed straight back out.

### Database tables

The SQL files in `supabase/migrations/` create the tables. Run them in order:

1. In Supabase, open **SQL Editor → New query**.
2. Paste the contents of each file, oldest first, and click **Run**.

Each new stage adds a file. Run only the new ones.

## Deploy to Vercel

1. Sign in at https://vercel.com with GitHub and click **Add New → Project**. Import this repo.
2. Under **Environment Variables**, add the three values from `.env.local`.
3. Click **Deploy**. Note the URL, such as `https://inventory-xyz.vercel.app`.
4. In Supabase **Authentication → URL Configuration**, set the Site URL to that URL and add `https://<your-url>/auth/callback` to Redirect URLs.
5. In the Google OAuth consent screen, you can stay in **Testing** mode, since you are the only user.

Vercel redeploys on every push to `main`, and makes a preview for every PR.

## Install on your phone

- **Android (Chrome):** open the app URL, sign in, tap **⋮ → Add to Home screen → Install**.
- **iPhone (Safari):** open the app URL, sign in, tap **Share → Add to Home Screen**. Notifications on iPhone only work from the installed app (iOS 16.4 or newer).
- **Mac:** in Chrome, use the install icon in the address bar. In Safari, use **File → Add to Dock**.

## AI features

AI is optional: every feature works without it.

**Claude (text):** reads typed hauls and pasted recipes, and later suggests recipes.
1. Create an API key in the Claude Console (console.anthropic.com → API keys).
2. Put it in `.env.local` as `ANTHROPIC_API_KEY=...`, and add it in Vercel under **Settings → Environment Variables**. Redeploy.
3. The default model is `claude-opus-5-5` ($4 / $20 per million input / output tokens, checked 2026-12-30). Set `CLAUDE_TEXT_MODEL` to swap, e.g. `claude-haiku-5-5` ($0.10 / $0.50) for a much cheaper bill.

**Gemini (images only):** AI dish pictures. Create a key at aistudio.google.com (**Get API key**) and put it in `GEMINI_API_KEY`. The image model (`gemini-nano-banana-2.1`, about $0.03 a picture) has no free tier, so turn on billing for the key's Google Cloud project (AI Studio → **Billing**), and set a budget alert there. Settings has a daily picture cap, 20 by default.
