import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig } from '@playwright/test';

// End-to-end suite: a real server (database crm_e2e_<run>, never dropped; seeded once per run) and
// this client served by vite. See e2e/README.md. The smoke suite (vite only) is
// playwright.smoke.config.ts.

// The runner sets these once; its workers and the two web servers inherit them.
const env = process.env;
env.E2E_PORT ??= '4204';
env.E2E_CLIENT_PORT ??= '5304';
env.E2E_CLIENT_ORIGIN = `http://localhost:${env.E2E_CLIENT_PORT}`;
env.E2E_DB ??= `crm_e2e_${Date.now().toString(36)}`;
env.E2E_STATE_DIR ??= mkdtempSync(join(tmpdir(), 'crm-e2e-'));
env.SEED_DEMO_PASSWORD ??= `Demo ${randomBytes(12).toString('base64url')} pass`;
env.SEED_TOTP_ROOT ??= randomBytes(24).toString('base64url');
const CLIENT_PORT = Number(env.E2E_CLIENT_PORT);
const SERVER_PORT = Number(env.E2E_PORT);

export default defineConfig({
  testDir: 'e2e',
  testIgnore: 'smoke/**',
  outputDir: 'test-results',
  // One worker, files in order: the specs share one seeded database and one sign-in budget.
  workers: 1,
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  // Sign-in is rate limited (10 a minute for each address), so a test may wait for the next minute.
  timeout: 300_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${CLIENT_PORT}`,
    viewport: { width: 1440, height: 900 },
    locale: 'en-PH',
    timezoneId: 'Asia/Manila',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
    // Headless Chromium from ~/.cache/ms-playwright; E2E_CHROMIUM names another binary.
    launchOptions: env.E2E_CHROMIUM ? { executablePath: env.E2E_CHROMIUM } : {},
  },
  webServer: [
    {
      command: 'node scripts/e2e-server.mjs',
      port: SERVER_PORT,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
    },
    {
      command: `npx vite --port ${CLIENT_PORT} --strictPort`,
      env: { CRM_API_PROXY: `http://localhost:${SERVER_PORT}` },
      url: `http://localhost:${CLIENT_PORT}/sign-in`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
