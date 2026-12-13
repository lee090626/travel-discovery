import { defineConfig, devices } from "@playwright/test";

const port = 4174;

// `npm run test:smoke`가 먼저 빌드하고, 여기서 out/을 띄워 핵심 화면을 연다.
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  forbidOnly: true,
  retries: 0,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:" + port, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node scripts/serve-out.mjs " + port,
    url: "http://127.0.0.1:" + port,
    reuseExistingServer: false,
  },
});
