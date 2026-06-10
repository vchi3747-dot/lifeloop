// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// SPA mode: generates a static _shell.html for Capacitor.
// After build, _shell.html is renamed to index.html in the capacitor:sync script.
const tanstackStart = {
  spa: {
    enabled: true,
    prerender: {
      outputPath: "/index.html",
    },
  },
};

export default defineConfig({ nitro: false, tanstackStart });
