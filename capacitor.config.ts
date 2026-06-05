import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.lifeinloop",
  appName: "LifeInLoop",
  webDir: "dist",
  server: {
    url: "https://lifeinloop.lovable.app",
    cleartext: false,
  },
};

export default config;