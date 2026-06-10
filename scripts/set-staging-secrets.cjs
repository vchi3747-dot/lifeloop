/**
 * Set Staging Secrets on Cloudflare
 *
 * Reads .env.staging and pipes each secret to wrangler.
 * Prompts before overwriting existing secrets.
 *
 * Usage:
 *   node scripts/set-staging-secrets.cjs
 *
 * Prerequisites:
 *   - .env.staging file with staging Supabase credentials
 *   - Logged into wrangler: bunx wrangler login
 */

const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const readline = require("readline");

const ROOT = path.resolve(__dirname, "..");
const ENV_FILE = path.join(ROOT, ".env.staging");

const SECRETS = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_PROJECT_ID",
];

const WORKER = "lyfelon-staging";

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (a) => { rl.close(); resolve(a); }));
}

function parseEnv(content) {
  const vars = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    // Strip surrounding quotes
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

async function main() {
  if (!fs.existsSync(ENV_FILE)) {
    console.error(`❌ .env.staging not found at ${ENV_FILE}`);
    console.error("   Create it first (see .env.staging.example for reference).");
    process.exit(1);
  }

  const envContent = fs.readFileSync(ENV_FILE, "utf-8");
  const env = parseEnv(envContent);

  console.log(`\n═══ Set Staging Secrets on ${WORKER} ═══\n`);
  console.log(`Reading from: .env.staging\n`);

  const missing = SECRETS.filter((s) => !env[s]);
  if (missing.length > 0) {
    console.warn(`⚠️  Missing in .env.staging: ${missing.join(", ")}`);
    console.warn("   These will be skipped.\n");
  }

  const answer = await ask(`Set ${SECRETS.length - missing.length} secrets on '${WORKER}'? [y/N] `);
  if (answer.toLowerCase() !== "y") {
    console.log("Aborted.");
    process.exit(0);
  }

  for (const key of SECRETS) {
    if (!env[key]) {
      console.warn(`  ⏭️  ${key}: missing, skipping`);
      continue;
    }
    try {
      const escaped = env[key].replace(/"/g, '\\"');
      execSync(`echo "${escaped}" | bunx wrangler secret put ${key} --name ${WORKER}`, {
        cwd: ROOT,
        stdio: "inherit",
      });
      console.log(`  ✅ ${key}: set`);
    } catch (e) {
      console.error(`  ❌ ${key}: failed`);
    }
  }

  console.log("\n✅ Done! Secrets set on", WORKER);
  console.log("   Next: run 'bun run deploy:staging' to deploy\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
