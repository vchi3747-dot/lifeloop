# Running LifeInLoop locally

## 1. Install deps
```bash
bun install   # or: npm install
```

## 2. Configure environment variables

Your `.env` already has the public Supabase vars. For **server functions**
(login, profile, couple, etc.) you also need the **service role key** locally,
since the server runtime reads `process.env.*`.

Add these to `.env` (do NOT commit this file):

```
# Already present
VITE_SUPABASE_URL="https://cfnrhwvowscntyybtwba.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<anon key>"
VITE_SUPABASE_PROJECT_ID="cfnrhwvowscntyybtwba"
SUPABASE_URL="https://cfnrhwvowscntyybtwba.supabase.co"
SUPABASE_PUBLISHABLE_KEY="<anon key>"

# ⚠️ ADD THIS — get it from Lovable Cloud → Settings → Secrets → SUPABASE_SERVICE_ROLE_KEY
SUPABASE_SERVICE_ROLE_KEY="eyJ...service-role..."
```

Without `SUPABASE_SERVICE_ROLE_KEY`, server functions that use the admin
client (profile reads, couple updates, dev-auth OTP bypass) will throw
"Missing Supabase environment variable(s): SUPABASE_SERVICE_ROLE_KEY".

## 3. Start the dev server
```bash
bun dev   # http://localhost:8080
```

## 4. Login locally
- Use any phone number on the login page.
- When prompted for the OTP, enter **`363747`** — the dev-bypass OTP signs you
  in without needing a real SMS. (See `src/lib/dev-auth.functions.ts`.)
- Real OTPs sent via Supabase will redirect to the published domain, not
  localhost — stick with the dev OTP for local work.

---

# Building as a native mobile app (Capacitor)

Capacitor must run on **your machine** — it cannot run inside Lovable's
sandbox. Pull the repo locally, then:

## First-time setup

```bash
bun install
npx cap add ios       # macOS + Xcode required
npx cap add android   # Android Studio required
```

## Dev workflow (live-reload from the Lovable preview)

`capacitor.config.ts` already points `server.url` at your Lovable preview
URL, so the app on your phone reloads as you edit code in Lovable.

```bash
bun run mobile:ios       # build web → sync → open/run in Xcode simulator
bun run mobile:android   # build web → sync → run on Android emulator/device
```

If you change anything in `capacitor.config.ts` or add a Capacitor plugin:
```bash
bun run mobile           # re-runs build + cap sync
```

## Production build (App Store / Play Store)

1. **Delete the `server` block** in `capacitor.config.ts` so the app loads
   its bundled `dist/` assets instead of the preview URL.
2. `bun run build && npx cap sync`
3. Open the native project (`npx cap open ios` / `npx cap open android`)
   and archive/release from Xcode or Android Studio.
