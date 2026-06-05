# Deploying LifeInLoop to Cloudflare

This app builds as a TanStack Start/Nitro Worker. The deployable Cloudflare
config is generated during the build at `.output/server/wrangler.json`.

## One-time setup

1. Install dependencies:

```bash
bun install
```

2. Log in to Cloudflare:

```bash
bunx wrangler login
```

3. Add runtime secrets to the Worker:

```bash
bunx wrangler secret put SUPABASE_URL --name tanstack-start-app
bunx wrangler secret put SUPABASE_PUBLISHABLE_KEY --name tanstack-start-app
bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name tanstack-start-app
```

Use the same Supabase values from your local `.env`. The service role key must
stay server-only.

4. Add the public Vite values in Cloudflare's build environment if you use Git
deployments:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

These are embedded into the browser bundle at build time.

## Deploy from your machine

```bash
bun run deploy
```

The script runs `vite build`, then deploys with the generated
`.output/server/wrangler.json` config so Wrangler serves static assets from
`.output/public`.

## Preview with Cloudflare's local runtime

```bash
bun run cf:preview
```

## Git deployment settings

If you connect the repo in Cloudflare Workers & Pages, use:

```text
Build command: bun run build
Deploy command: bunx wrangler deploy --config .output/server/wrangler.json
```

Set these secrets/variables in the Cloudflare dashboard:

```text
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

After deployment, update Supabase auth redirect/site URLs to include your
Cloudflare Worker domain or custom domain.
