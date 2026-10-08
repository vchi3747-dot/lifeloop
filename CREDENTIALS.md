# Supabase Credentials Reference

## Production Project

- **Project Ref:** `qtjtjrhokcsnjseaqiws`
- **Supabase URL:** `https://qtjtjrhokcsnjseaqiws.supabase.co`
- **Dashboard:** https://supabase.com/dashboard/project/qtjtjrhokcsnjseaqiws

## Cloudflare Worker

- **Worker Name:** `lyfelon`
- **Custom Domain:** https://couples.lyfelon.in (moved from https://lyfelon.in on 2026-10-07)
- **Workers Dev:** https://lyfelon.vchi3747.workers.dev

## Environment Variables

All secrets are stored in two places:

1. **`.env` file** (local build) — git-ignored
2. **Cloudflare Worker secrets** (runtime) — set via `wrangler secret put`

### Secrets on Cloudflare Worker

```
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_SUPABASE_PROJECT_ID
```

### Re-set secrets if needed

```bash
export CLOUDFLARE_API_TOKEN="<your-token>"
echo "<value>" | npx wrangler secret put <SECRET_NAME> --name lyfelon
```

## Key Locations

| Key                               | Where to find                                            |
| --------------------------------- | -------------------------------------------------------- |
| `SUPABASE_PUBLISHABLE_KEY` (anon) | Supabase Dashboard → Settings → API → `anon` key         |
| `SUPABASE_SERVICE_ROLE_KEY`       | Supabase Dashboard → Settings → API → `service_role` key |
| `CLOUDFLARE_API_TOKEN`            | https://dash.cloudflare.com/profile/api-tokens           |

## Instagram Automation Worker (`insta-automation/`)

- **Worker Name:** `insta-automation`
- **Custom Domain:** https://lyfelon.in (apex — admin dashboard at `/`)
- **Webhook endpoint:** https://lyfelon.in/webhook (Meta callback)
- **D1 Database:** `insta-automation-db` — id `6e9d3726-a372-4dc9-afda-ca2e0aa5f766`
- **Admin password:** `ADMIN_PASSWORD` Worker secret — rotate with
  `npx wrangler secret put ADMIN_PASSWORD --name insta-automation`
  (a value was generated and shown in chat on 2026-10-07)
- **Session signing:** `SESSION_SECRET` Worker secret (rotate similarly)
- **Meta credentials** (access token, app secret, verify token, IG user id):
  stored in the dashboard Settings tab, or override with Worker secrets
  `META_ACCESS_TOKEN` / `META_APP_SECRET`
- **Setup walkthrough:** `insta-automation/README.md`

### Domain map (after 2026-10-07 swap)

| Domain               | Worker             | App                       |
| -------------------- | ------------------ | ------------------------- |
| `lyfelon.in`         | `insta-automation` | Instagram automation tool |
| `couples.lyfelon.in` | `lyfelon`          | Couples app (this repo)   |
