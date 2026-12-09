// @ts-check
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/ui",

  fullyParallel: true,

  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Os projetos compartilham o mesmo banco SQLite do backend.
  workers: 1,

  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "./tests/reports/ui" }],
  ],

  use: {
    baseURL: "http://localhost:8080",
    screenshot: "on",
    trace: "on-first-retry",
    headless: true,
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },

    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],

  webServer: {
    command:
      process.platform === "win32"
        ? ".\\gradlew.bat -PwebOnly :backend:run"
        : "./gradlew -PwebOnly :backend:run",
    url: "http://127.0.0.1:8080",
    reuseExistingServer: true,
    timeout: 120000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
