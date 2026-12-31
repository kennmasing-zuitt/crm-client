import { defineConfig } from '@playwright/test';

// Smoke suite: this client served by vite alone (port 5310), no API and no mocks.
// `npm run e2e:smoke`. The full suite against a real server is playwright.config.ts.
const CLIENT_PORT = 5310;
const env = process.env;

export default defineConfig({
  testDir: 'e2e/smoke',
  outputDir: 'test-results/smoke',
  workers: 1,
  forbidOnly: true,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${CLIENT_PORT}`,
    viewport: { width: 1440, height: 900 },
    locale: 'en-PH',
    timezoneId: 'Asia/Manila',
    trace: 'retain-on-failure',
    // Headless Chromium from ~/.cache/ms-playwright; E2E_CHROMIUM names another binary.
    launchOptions: env.E2E_CHROMIUM ? { executablePath: env.E2E_CHROMIUM } : {},
  },
  webServer: {
    command: `npx vite --port ${CLIENT_PORT} --strictPort`,
    url: `http://localhost:${CLIENT_PORT}/sign-in`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
