/**
 * Staging Deploy Script
 *
 * Builds the staging SSR output and deploys it to the lyfelon-staging worker.
 * Replaces the inline node -e script that was previously in package.json.
 *
 * Usage:
 *   node scripts/deploy-staging.cjs
 *
 * Prerequisites:
 *   - .env.staging with staging Supabase credentials
 *   - Cloudflare secrets set on the lyfelon-staging worker
 *     (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY,
 *      VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID)
 */

const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const ROOT = path.resolve(__dirname, "..");

function run(cmd, cwd = ROOT) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { cwd, stdio: "inherit" });
}

function main() {
  console.log("\n═══ Staging Deploy ═══\n");

  // Step 1: Build SSR output
  console.log("── Step 1: Build staging SSR ──");
  run("bun run build:staging", ROOT);

  // Step 2: Rewrite wrangler.json to set worker name to lyfelon-staging
  console.log("\n── Step 2: Set worker name to lyfelon-staging ──");
  const wranglerPath = path.join(ROOT, ".output", "server", "wrangler.json");
  const config = JSON.parse(fs.readFileSync(wranglerPath, "utf-8"));
  config.name = "lyfelon-staging";
  config.routes = [];
  fs.writeFileSync(wranglerPath, JSON.stringify(config, null, 2));
  console.log(`  Worker name: ${config.name}`);
  console.log(`  Routes: none (workers.dev only)`);

  // Step 3: Deploy
  console.log("\n── Step 3: Deploy to Cloudflare ──");
  run("bunx wrangler deploy --config .output/server/wrangler.json", ROOT);

  console.log("\n✅ Staging deploy complete!");
  console.log("   URL: https://lyfelon-staging.<your-account>.workers.dev");
}

main();
