# Lyfelon Deployment

## Architecture

The app has two deployment targets sharing the same codebase:

| Environment | Worker Name | Supabase Project | URL |
|---|---|---|---|
| **Production** | `lyfelon` | Production Supabase | `https://lyfelon.in` |
| **Staging** | `lyfelon-staging` | Staging Supabase | `https://lyfelon-staging.your-account.workers.dev` |

Both use SSR + Nitro deployed to Cloudflare Workers. Data is **not shared** between environments — each has its own Supabase project.

---

## Production

### Prerequisites
- Cloudflare secrets are already set (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, etc.)

### Deploy
```bash
bun run deploy          # Build + deploy to lyfelon worker
```

Or manually:
```bash
bun run build:web       # Build SSR output
bun run deploy:prod     # Deploy to lyfelon.in
```

---

## Staging

### 1. Create a Staging Supabase Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard)
2. Click **New project**
3. Name it `lyfelon-staging`
4. Note the database password
5. After creation, go to **Project Settings → API**
6. Copy:
   - **Project URL**
   - **anon/public key**
   - **service_role key**

### 2. Configure Local Env Vars

```bash
cp .env.staging.example .env.staging
```

Edit `.env.staging` and fill in the staging Supabase project credentials.

### 3. Run Staging Migrations

Apply the Supabase migrations to the staging database:

```bash
# Install Supabase CLI if needed
bunx supabase link --project-ref YOUR_STAGING_PROJECT_REF
bunx supabase db push
```

### 4. Set Cloudflare Secrets

Set secrets directly on the `lyfelon-staging` worker:

```bash
# Set runtime secrets for the staging worker
bunx wrangler secret put SUPABASE_URL --name lyfelon-staging
# → paste staging Supabase URL

bunx wrangler secret put SUPABASE_PUBLISHABLE_KEY --name lyfelon-staging
# → paste staging anon key

bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name lyfelon-staging
# → paste staging service role key

bunx wrangler secret put VITE_SUPABASE_URL --name lyfelon-staging
# → same as SUPABASE_URL

bunx wrangler secret put VITE_SUPABASE_PUBLISHABLE_KEY --name lyfelon-staging
# → same as SUPABASE_PUBLISHABLE_KEY

bunx wrangler secret put VITE_SUPABASE_PROJECT_ID --name lyfelon-staging
# → paste staging project ref
```

### 5. Deploy Staging

```bash
bun run deploy:staging
```

This builds with `.env.staging` (VITE_* vars for staging Supabase) and deploys to the `lyfelon-staging` worker.

---

## How It Works

### Build-Time vs Runtime Variables

| Variable Type | Examples | When Resolved | Per-Environment |
|---|---|---|---|
| **VITE_*** | `VITE_SUPABASE_URL` | Build time (inlined into JS bundle) | Need separate `.env` files |
| **process.env.*** | `SUPABASE_URL` | Runtime (Cloudflare Worker) | Use `wrangler secret` per env |

### File Structure

```
wrangler.jsonc          ← Base + production config
  └── env.staging       ← Staging-specific overrides

vite.config.web.ts      ← Production build (uses .env)
vite.config.staging.ts  ← Staging build (uses .env.staging)

.env                    ← Production Supabase credentials (git-ignored)
.env.staging            ← Staging Supabase credentials (git-ignored)
.env.staging.example    ← Template for staging vars
```

### Build Output

Both builds output to the same `.output/server/` directory. The last build wins — so run staging **or** production builds separately, not concurrently.

---

## Quick Reference

```bash
# Local dev (SPA mode for Capacitor)
bun run dev

# Local dev (SSR mode)
bun run dev:web

# Production build + deploy
bun run deploy

# Staging build + deploy (after setting up .env.staging + secrets)
bun run deploy:staging

# Mobile APK build
bun run mobile:android
```
