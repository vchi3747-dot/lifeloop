// Staging build config: builds with .env.staging for staging Supabase project.
// The resulting .output/server/ is then deployed as the "lyfelon-staging" worker.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Enable SSR + Nitro (same as web production build)
// The .env.staging file is loaded automatically by Vite for VITE_* vars
export default defineConfig({ nitro: true });
