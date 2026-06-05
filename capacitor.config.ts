import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.lifeinloop",
  appName: "LifeInLoop",
  webDir: "dist",

  // 🔧 DEV-ONLY: load the app from the Lovable preview so hot-reload works on device.
  // ⚠️ Before building a production binary (App Store / Play Store), DELETE the
  // `server` block below and run `npm run build && npx cap sync` so the app
  // bundles its own assets from `dist/`.
  server: {
    url: "https://id-preview--5d1ff65b-d3db-4ae5-921e-8d1aad75a99d.lovable.app",
    cleartext: true,
  },
};

export default config;
