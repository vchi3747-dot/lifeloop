/**
 * Android Build Orchestrator
 *
 * Usage:
 *   node scripts/build-android.cjs <target>
 *
 * Targets:
 *   debug       Build debug APK  (app-debug.apk)
 *   release     Build signed release APK  (app-release.apk)
 *   aab         Build Android App Bundle for Play Store  (app-release.aab)
 *   run         Build + sync + run on connected device/emulator
 *
 * Examples:
 *   node scripts/build-android.cjs debug     # → app-debug.apk
 *   node scripts/build-android.cjs release   # → app-release.apk
 *   node scripts/build-android.cjs aab       # → app-release.aab
 *   node scripts/build-android.cjs run       # → runs on device
 */

const { execSync } = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

function run(cmd, cwd = ROOT) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { cwd, stdio: "inherit" });
}

function main() {
  const target = process.argv[2];
  const valid = ["debug", "release", "aab", "run"];
  if (!valid.includes(target)) {
    console.error(`Usage: node scripts/build-android.cjs <${valid.join(" | ")}>`);
    process.exit(1);
  }

  console.log(`\n═══ Android Build: ${target} ═══\n`);

  // Step 1: Build SPA web assets
  console.log("\n── Step 1: Build SPA ──");
  run("bun run build", ROOT);

  // Step 2: Sync with Capacitor
  console.log("\n── Step 2: Sync Capacitor ──");
  run("bunx cap sync android", ROOT);

  // Step 3: Gradle build
  if (target === "debug") {
    console.log("\n── Step 3: Assemble Debug APK ──");
    run("gradlew.bat assembleDebug", path.join(ROOT, "android"));
    console.log("\n✅ Debug APK: android/app/build/outputs/apk/debug/app-debug.apk");
  } else if (target === "release") {
    console.log("\n── Step 3: Assemble Release APK ──");
    run("gradlew.bat assembleRelease", path.join(ROOT, "android"));
    console.log("\n✅ Signed Release APK: android/app/build/outputs/apk/release/app-release.apk");
  } else if (target === "aab") {
    console.log("\n── Step 3: Bundle Release AAB ──");
    run("gradlew.bat bundleRelease", path.join(ROOT, "android"));
    console.log("\n✅ Android App Bundle: android/app/build/outputs/bundle/release/app-release.aab");
  } else if (target === "run") {
    console.log("\n── Step 3: Run on device ──");
    run("bunx cap run android", ROOT);
  }
}

main();
