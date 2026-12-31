import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { defineConfig } from '@playwright/test';

import { browserNowFor } from './e2e/support/clock';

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
// The browser clock (e2e/support/clock.ts): today's Manila date at 10:00, fixed once per run so
// every worker shares it. E2E_FAKE_NOW runs as if "now" were that instant: every Node process the
// runner starts (workers, seed, server) is shifted by the same offset (scripts/e2e-clock-shift.mjs).
if (env.E2E_FAKE_NOW && !env.E2E_CLOCK_SHIFT_MS) {
  const fake = Date.parse(env.E2E_FAKE_NOW);
  if (Number.isNaN(fake)) throw new Error('E2E_FAKE_NOW must be an ISO instant');
  if (fake <= Date.now()) throw new Error('E2E_FAKE_NOW must be in the future (cookie expiry)');
  env.E2E_CLOCK_SHIFT_MS = String(fake - Date.now());
  const shift = pathToFileURL(resolve('scripts/e2e-clock-shift.mjs')).href;
  env.NODE_OPTIONS = `${env.NODE_OPTIONS ?? ''} --import=${shift}`.trim();
}
env.E2E_NOW ??= browserNowFor(
  new Date(Date.now() + Number(env.E2E_CLOCK_SHIFT_MS ?? 0)),
).toISOString();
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
