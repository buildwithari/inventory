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
