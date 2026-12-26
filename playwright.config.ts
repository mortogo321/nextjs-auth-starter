import { defineConfig, devices } from "@playwright/test";

/** A real browser against the running app, which signs in with the stand-in for GitHub */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  use: {
    baseURL: process.env.BETTER_AUTH_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
