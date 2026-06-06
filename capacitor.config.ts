import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lyfelon",
  appName: "Lyfelon",
  webDir: "dist",
  server: {
    url: "https://lyfelon.in",
    cleartext: false,
  },
};

export default config;
