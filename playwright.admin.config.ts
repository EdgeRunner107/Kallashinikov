import { defineConfig } from "@playwright/test";
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3111",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-test-only",
};
export default defineConfig({
  testMatch: "**/admin.spec.ts",
  workers: 1,
  timeout: 90000,
  webServer: [
    { command: "node tests/fixture.mjs", port: 3111, timeout: 30000 },
    {
      command:
        "npm run build && node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3110",
      port: 3110,
      env,
      timeout: 120000,
    },
  ],
  use: {
    channel: "chrome",
    baseURL: "http://127.0.0.1:3110",
    reducedMotion: "reduce",
  },
});
