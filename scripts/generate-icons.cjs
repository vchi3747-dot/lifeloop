// Generates Android launcher icons from the website logo (public/logo.png)
// Uses sharp to resize into all required mipmap densities.
const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const SRC = path.resolve(__dirname, "../public/logo.png");
const RES_DIR = path.resolve(__dirname, "../android/app/src/main/res");

// Android icon sizes per density (legacy launcher icons)
const DENSITIES = [
  { dir: "mipmap-mdpi", size: 48 },
  { dir: "mipmap-hdpi", size: 72 },
  { dir: "mipmap-xhdpi", size: 96 },
  { dir: "mipmap-xxhdpi", size: 144 },
  { dir: "mipmap-xxxhdpi", size: 192 },
];

// Adaptive icon foreground at 108dp reference size per density
const ADAPTIVE_DENSITIES = [
  { dir: "mipmap-mdpi", size: 108 },
  { dir: "mipmap-hdpi", size: 162 },
  { dir: "mipmap-xhdpi", size: 216 },
  { dir: "mipmap-xxhdpi", size: 324 },
  { dir: "mipmap-xxxhdpi", size: 432 },
];

async function main() {
  const meta = await sharp(SRC).metadata();
  console.log(`Logo: ${meta.width}x${meta.height}, hasAlpha: ${meta.channels === 4}`);

  // --- Legacy launcher icons (pre-Android 8) ---
  // Use fit: "contain" so the entire logo fits without cropping.
  // Transparent padding preserves the logo's own alpha.
  for (const { dir, size: iconSize } of DENSITIES) {
    const outDir = path.join(RES_DIR, dir);
    if (!fs.existsSync(outDir)) {
      console.log(`Skipping ${dir} — directory not found`);
      continue;
    }

    const resized = await sharp(SRC)
      .resize({
        width: iconSize,
        height: iconSize,
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    fs.writeFileSync(path.join(outDir, "ic_launcher.png"), resized);
    fs.writeFileSync(path.join(outDir, "ic_launcher_round.png"), resized);
    console.log(`  ${iconSize}px → ${dir} (legacy icons)`);
  }

  // --- Adaptive icon foregrounds (Android 8+) ---
  // Logo fills 60% of the canvas (well within the 72dp safe zone).
  // Transparent background so the adaptive background layer shows through.
  for (const { dir, size: canvasSize } of ADAPTIVE_DENSITIES) {
    const outDir = path.join(RES_DIR, dir);
    if (!fs.existsSync(outDir)) {
      console.log(`Skipping ${dir} — directory not found`);
      continue;
    }

    const logoSize = Math.round(canvasSize * 0.6);
    const padding = Math.round((canvasSize - logoSize) / 2);

    const canvas = await sharp({
      create: {
        width: canvasSize,
        height: canvasSize,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        {
          input: await sharp(SRC)
            .resize({
              width: logoSize,
              height: logoSize,
              fit: "contain",
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            })
            .png()
            .toBuffer(),
          top: padding,
          left: padding,
        },
      ])
      .png()
      .toBuffer();

    fs.writeFileSync(path.join(outDir, "ic_launcher_foreground.png"), canvas);
    console.log(`  ${canvasSize}px → ${dir} (adaptive foreground)`);
  }

  console.log("\n✅ Icons generated successfully!");
  console.log("Next: rebuild the APK with `cd android && ./gradlew assembleDebug`");
}

main().catch((err) => {
  console.error("Failed to generate icons:", err);
  process.exit(1);
});
