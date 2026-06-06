# Running Lyfelon Locally

Run all commands from the repo root:

Use the local path where you cloned this repo.

## Quick Start

Install dependencies:

```bash
bun install
```

Start the local development server:

```bash
bun run dev
```

Open the local URL shown in the terminal, usually:

```text
http://localhost:8080
```

For a Cloudflare Worker-style local preview, run:

```bash
bun run cf:preview
```

This builds the app first, then runs it with Wrangler using the generated
Cloudflare config at `.output/server/wrangler.json`.

## Environment Variables

Your `.env` should include the public Supabase variables. For server functions
(login, profile, couple, etc.) you also need the service role key locally,
because the server runtime reads `process.env.*`.

Add these to `.env` and do not commit the file:

```env
VITE_SUPABASE_URL="https://cfnrhwvowscntyybtwba.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<anon key>"
VITE_SUPABASE_PROJECT_ID="cfnrhwvowscntyybtwba"
SUPABASE_URL="https://cfnrhwvowscntyybtwba.supabase.co"
SUPABASE_PUBLISHABLE_KEY="<anon key>"
SUPABASE_SERVICE_ROLE_KEY="eyJ...service-role..."
```

Get `SUPABASE_SERVICE_ROLE_KEY` from Lovable Cloud -> Settings -> Secrets.
Without it, server functions that use the admin client will throw:

```text
Missing Supabase environment variable(s): SUPABASE_SERVICE_ROLE_KEY
```

## Login Locally

- Use any phone number on the login page.
- When prompted for the OTP, enter `363747`. The dev-bypass OTP signs you in
  without needing a real SMS. See `src/lib/dev-auth.functions.ts`.
- Real OTPs sent via Supabase will redirect to the published domain, not
  localhost, so stick with the dev OTP for local work.

## Production Build

Generate a production build:

```bash
bun run build
```

The Cloudflare deployable output is generated in:

```text
.output/server
.output/public
```

## Native Mobile App

Capacitor must run on your machine. It cannot run inside Lovable's sandbox.

First-time setup:

```bash
bun install
npx cap add ios       # macOS + Xcode required
npx cap add android   # Android Studio required
```

Dev workflow with live reload from the Lovable preview:

```bash
bun run mobile:ios       # build web -> sync -> open/run in Xcode simulator
bun run mobile:android   # build web -> sync -> run on Android emulator/device
```

If you change `capacitor.config.ts` or add a Capacitor plugin:

```bash
bun run mobile           # reruns build + cap sync
```

Production build for App Store or Play Store:

1. Delete the `server` block in `capacitor.config.ts` so the app loads its
   bundled assets instead of the preview URL.
2. Run `bun run build && npx cap sync`.
3. Open the native project with `npx cap open ios` or `npx cap open android`
   and archive/release from Xcode or Android Studio.
