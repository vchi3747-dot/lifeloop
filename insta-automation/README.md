# Insta Automation (lyfelon.in)

Instagram **message + comment automation** built on Meta's official APIs — runs as its own
Cloudflare Worker with a password-protected admin dashboard.

| What                          | How                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| 🔁 **Comment → DM funnel**    | Someone comments a keyword → private reply lands in their DMs (1 per comment, within 7 days) |
| 💬 **Auto-reply to comments** | Matching comments get a public reply via `POST /{comment-id}/replies`                        |
| 🤖 **Auto-reply to DMs**      | Matching DMs get an auto-answer within Meta's 24-hour window                                 |
| 🛡️ **Comment moderation**     | Spam keywords are hidden or deleted automatically                                            |

Everything defaults to **dry-run mode**: rules match and log, but nothing is sent to
Instagram until you flip the switch in Settings.

## Architecture

```
Meta webhook ──POST /webhook──▶ Worker (src/worker)
                                 ├─ X-Hub-Signature-256 verification (App Secret)
                                 ├─ parse comments + messages events
                                 ├─ rules engine (moderation → comment→DM → reply / DM reply)
                                 ├─ Graph API calls (graph.instagram.com or graph.facebook.com)
                                 └─ D1 event log (deduped by comment_id / mid)
Admin dashboard (src/app) ──▶ /api/*  (session cookie, HMAC-signed)
Static UI served from ./dist via the Worker's assets binding
```

- **Storage:** Cloudflare D1 (`rules`, `events`, `settings`, `users` — `migrations/0001_init.sql`
  + `0002_tenants.sql`)
- **Secrets:** `ADMIN_PASSWORD`, `SESSION_SECRET` (required); `META_APP_SECRET`,
  `META_ACCESS_TOKEN`, `META_APP_ID` (optional — Settings in the dashboard works too; Worker
  secrets win); `OAUTH_ORIGIN` (optional — canonical origin for the OAuth `redirect_uri`;
  local `wrangler dev` needs `http://127.0.0.1:8787` because the custom-domain route rewrites
  the request host, production defaults to the request origin `https://lyfelon.in`)
- **API surface:** `GET|POST /webhook`, `GET /auth/instagram`, `GET /auth/callback`,
  `POST /api/login`, `GET /api/me`, `GET /api/status`,
  `GET|PUT /api/settings`, `POST /api/settings/test`, `POST /api/settings/subscribe`,
  `GET|POST /api/rules`, `PUT|DELETE /api/rules/:id`, `GET|DELETE /api/events`, `POST /api/simulate`
- **Public login (Phase 1):** "Continue with Instagram" runs the Instagram Login OAuth flow —
  the account lands encrypted (AES-GCM, key from `SESSION_SECRET`) in the `users` table with a
  60-day token. A daily cron (`triggers.crons` in `wrangler.jsonc`) refreshes tokens expiring
  within a week. Connected users get their own session (`u<id>`) and a read-only view;
  settings/rules/events stay admin-only. Register `https://lyfelon.in/auth/callback` (and
  `http://127.0.0.1:8787/auth/callback` for local — set `OAUTH_ORIGIN=http://127.0.0.1:8787`
  in `.dev.vars`) as OAuth redirect URIs in the Meta app.
  Per-post media gallery + tenant-scoped rules are Phase 2/3.
  ⚠️ Rotating `SESSION_SECRET` invalidates stored tokens — users must reconnect.

## Local development

```bash
cd insta-automation
npm install
cp .dev.vars.example .dev.vars          # local admin password + secrets
npm run db:migrate:local                # create the local D1 database
npm run dev                             # builds UI, then serves everything on :8787
```

Open <http://127.0.0.1:8787> and log in with `ADMIN_PASSWORD` from `.dev.vars`
(default `change-me-admin`).

- UI-only iteration: `npm run dev:api` (worker on :8787) + `npm run dev:ui` (Vite on :5174,
  proxies `/api` + `/webhook` to the worker).
- Full end-to-end check (34 assertions): with the worker running, `bash scripts/smoke.sh`.

### The simulator

The **Events tab → Simulator** replays a fake comment or DM through the real rules engine.
It never calls the Graph API (simulated events always log as `dry_run`), so you can tune
keywords safely.

## Production deployment

```bash
cd insta-automation
npm run db:create          # one-time: prints a uuid → paste into wrangler.jsonc (database_id)
npm run db:migrate:remote  # apply schema to the production D1 database
npx wrangler secret put ADMIN_PASSWORD      # dashboard login password
npx wrangler secret put SESSION_SECRET      # any long random string (signs session cookies)
npm run deploy             # vite build + wrangler deploy
```

Optional Worker secrets (otherwise save values in the dashboard Settings tab):

```bash
npx wrangler secret put META_APP_SECRET     # Meta App Secret (webhook signature)
npx wrangler secret put META_ACCESS_TOKEN   # long-lived Instagram user token
```

### Domain swap plan (lyfelon.in ↔ couples app) — ✅ completed 2026-10-07

> The swap below has already been executed. Final state:

| Domain               | Worker             | App                        |
| -------------------- | ------------------ | -------------------------- |
| `couples.lyfelon.in` | `lyfelon`          | 💕 Couples app (repo root) |
| `lyfelon.in`         | `insta-automation` | 🤖 This tool               |

Two custom domains can't point at different workers while both are attached to the same
zone record name, so deploy in this order to keep downtime to seconds:

1. Root `wrangler.jsonc` lists **both** `lyfelon.in` and `couples.lyfelon.in` (already done) →
   `npm run deploy` (repo root). Couples app now answers on both URLs.
2. `npm run deploy` here **without** a custom domain; verify the tool on
   `https://insta-automation.<account>.workers.dev`.
3. Remove `{ "pattern": "lyfelon.in", "custom_domain": true }` from the root
   `wrangler.jsonc` → deploy root again. The apex is now free.
4. Uncomment the `routes` entry in this file's `wrangler.jsonc` → `npm run deploy`.
   Attach `lyfelon.in` in the Cloudflare dashboard (Workers → insta-automation →
   Settings → Domains & Routes) if you prefer the UI.
5. Point the Meta webhook callback at `https://lyfelon.in/webhook`.

Note: Cloudflare provisions TLS for a new custom domain automatically (usually < 5 min).
Also: a root-level `.wrangler/deploy/config.json` left over from a main-app build makes
`wrangler dev` in this folder fail — delete that file if you see the "found both a user
configuration file" error.

## Meta app walkthrough (full)

This tool talks to Meta's official **Instagram Platform** APIs only — no private/scraping
APIs, so your account stays safe. You need:

- An **Instagram Professional** (Business or Creator) account — personal accounts can't be automated
- A Meta developer account: <https://developers.facebook.com>

### 1. Create the app

1. <https://developers.facebook.com/apps> → **Create App** → type **Business** → name it → Create.
2. **Add products** → find **Instagram** / _Instagram Platform_ → **Set Up**.
3. Choose **Instagram API with Instagram Login** (no Facebook Page required).

### 2. Business login settings

In _App Dashboard → Instagram → API setup with Instagram login → Set up Instagram business login_:

1. **OAuth redirect URIs:** add `https://lyfelon.in/` (exact match matters — trailing slash too).
2. Note two values: **Instagram App ID** (client_id) and **Instagram App Secret**.
3. **Permissions to request:** `instagram_business_basic`,
   `instagram_business_manage_comments`, `instagram_business_manage_messages`.

### 3. Get a long-lived access token

Open this URL in your browser (fill in your values; line breaks removed):

```
https://www.instagram.com/oauth/authorize?client_id=YOUR_INSTAGRAM_APP_ID&redirect_uri=https%3A%2F%2Flyfelon.in%2F&response_type=code&scope=instagram_business_basic,instagram_business_manage_comments,instagram_business_manage_messages
```

Log in with the Instagram professional account and **Authorize**. You land on
`https://lyfelon.in/?code=XXXX…` (the page itself won't do anything with it — that's fine).
Copy the `code` (valid 1 hour, single use) and exchange it **server-side**:

```bash
# 1) short-lived token (≈1 hour)
curl -X POST https://api.instagram.com/oauth/access_token \
  -F client_id=YOUR_INSTAGRAM_APP_ID \
  -F client_secret=YOUR_INSTAGRAM_APP_SECRET \
  -F grant_type=authorization_code \
  -F redirect_uri=https://lyfelon.in/ \
  -F code=THE_CODE_FROM_THE_REDIRECT
# → { "data": [ { "access_token": "EAAC…", "user_id": "…" } ] }   (shape may be flat {access_token, user_id})

# 2) long-lived token (60 days)
curl "https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=YOUR_INSTAGRAM_APP_SECRET&access_token=EAAC..."

# 3) refresh before expiry (token must be ≥24h old, refresh keeps it alive 60 days at a time)
curl "https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=THE_LONG_LIVED_TOKEN"
```

Save the long-lived token in **Settings → Access token**, plus the **App secret**, and click
**Test connection** — it should greet you with `@your_username`. If the host/version combo is
wrong you'll see it immediately here (host: `graph.instagram.com`, version: `v25.0` default).

> Alternative without curl: the [Graph API Explorer](https://developers.facebook.com/tools/explorer)
> can mint a token by selecting your app and the three permissions above (short-lived — still
> exchange it for a long-lived one).

### 4. Webhooks

1. In the dashboard, copy the **webhook endpoint URL** (`https://lyfelon.in/webhook`) and your
   chosen **verify token** from Settings.
2. _App Dashboard → Webhooks_ → Callback URL = `https://lyfelon.in/webhook`,
   Verify token = the same value → Meta sends `GET /webhook` and expects the challenge echoed
   (our handshake verifies it before answering).
3. Subscribe to fields: **`comments`** and **`messages`** (dashboard _or_ the
   **Subscribe comments + messages** button in Settings, which calls
   `POST /{ig-user-id}/subscribed_apps` for you).
4. Use **Test** in the dashboard to push a sample event — you should see it land in the
   **Events tab** immediately.

### 5. Modes: development → live

- **Development mode works right away** for accounts with a role on the app (admin/developer/
  tester — you), _provided the app is published_ (Dashboard → App Review → switch off
  "app is private"). Webhooks only flow to app-role users while unapproved.
- **App Review** (→ _Advanced Access_) is only needed to serve **other** people's Instagram
  accounts. For running your own account, development mode + published app is enough, forever.

### 6. Go live

1. Everything green in the **Setup checklist** (Settings tab).
2. Keep mode = **dry-run**, post a test comment with your keyword, confirm the event log shows
   the right rule + action.
3. Flip **mode → live**. Done.

## Rules reference

For each incoming **comment**, at most one action runs, in precedence order:

1. **Moderation** — first matching rule hides or deletes the comment (never also replied to)
2. **Comment → DM** — private reply to the commenter (Meta allows **one per comment, within 7 days**)
3. **Comment reply** — public reply under the comment

For each incoming **DM**: the first matching **DM auto-reply** rule answers
(**24-hour window** from the user's message; ≤ 1000 bytes).

Match modes: `always`, `any` (contains), `all`, `exact`, `starts_with` — case-insensitive.
Reply templates support `{username}`, `{text}`, `{comment_id}`, `{media_id}`.
Lower `priority` numbers run first. Duplicate Meta deliveries (same comment_id / message id)
are ignored via a unique key in D1.

## Compliance notes (read once, save trouble later)

- **Only one private reply per comment**, sent within 7 days (Meta enforces this — the second
  attempt errors and is logged as `error`).
- DM replies only work **within 24 hours** of the user's last message.
- Automated conversations should **disclose they're automated** (e.g. start the DM with
  "🤖 Automated reply — reply STOP to reach a human"). This is a legal requirement in some
  regions (California, Germany) and Meta policy everywhere; add it to your rule templates.
- Keep rule frequency sane — spammy auto-behavior violates Instagram's
  [Platform Terms](https://www.facebook.com/platform/terms/) and can get your _account_ limited,
  regardless of using the official API.
- The account must be **public** for comment webhooks, and media must be published posts/reels.

## Troubleshooting

| Symptom                                             | Likely cause                                                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Meta dashboard: "callback verification failed"      | Verify token mismatch (Settings) or endpoint not `/webhook`                                     |
| `POST /webhook` → 403 `Invalid X-Hub-Signature-256` | Wrong/missing App Secret                                                                        |
| `POST /webhook` → 503                               | App secret not configured anywhere                                                              |
| No webhook events arriving                          | App not published, or account has no role on the app; fields not subscribed; account is private |
| `Test connection` fails                             | Wrong host/version, expired token (refresh it), or missing permissions                          |
| Actions log as `error`                              | Read the detail — token scope, 7-day/24h window, or rate limit                                  |
| Everything logs `dry_run` in live mode              | No access token set                                                                             |
| `wrangler dev` config conflict                      | Stale root `.wrangler/deploy/config.json` — delete it                                           |

## File map

```
insta-automation/
├── migrations/0001_init.sql     # D1 schema (rules, events, settings)
├── migrations/0002_tenants.sql   # users table (OAuth accounts) + tenant columns
├── scripts/smoke.sh             # 34-assertion end-to-end test (run against wrangler dev)
├── src/worker/
│   ├── index.ts                 # router: /auth/*, /webhook, /api/*, SPA fallback, cron
│   ├── webhook.ts               # Meta handshake, signature check, payload parsing
│   ├── engine.ts                # rules engine (matching, precedence, dry-run, logging)
│   ├── instagram.ts             # Graph API client (replies, DMs, hide/delete, subscribe)
│   ├── oauth.ts                 # Instagram Login OAuth + token refresh cron
│   ├── crypto.ts                # AES-GCM token encryption at rest
│   ├── users.ts                 # OAuth users data access
│   ├── admin.ts                 # admin REST API
│   ├── auth.ts                  # session cookies + HMAC signature helpers
│   ├── db.ts                    # D1 helpers
│   └── types.ts
├── src/app/                     # React admin dashboard (Vite + Tailwind)
├── wrangler.jsonc               # worker config (D1, assets, routes)
└── .dev.vars.example            # local secrets template
```
