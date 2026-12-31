import { randomBytes } from 'node:crypto';

import { SUPER_ADMIN } from './support/accounts';
import { spendAuth } from './support/authBudget';
import { submitPassword } from './support/session';
import { expect, test } from './support/test';
import { nextCode } from './support/totp';

// First sign-in of a brand-new account, live: an admin creates it (least-privileged role, the
// form's default), the person signs in with the temporary password, sets their own, scans the
// server's real QR (qrSvg) or types the setup key, confirms a code and lands home.
// Then the palette's "Go to" list. Screens of enrolment (1440, 390) and the palette. No secret
// is logged or attached.

/** A password the policy accepts: 24 random characters, never containing the product word. */
function strongPassword(): string {
  for (;;) {
    const value = randomBytes(18).toString('base64url');
    if (!value.toLowerCase().includes('crm')) return value;
  }
}

test('a new account sets its password, enrols its authenticator and lands home', async ({
  as,
  visitor,
}, testInfo) => {
  const email = `enrol.${Date.now().toString(36)}@example.ph`;
  const admin = await as(SUPER_ADMIN);
  await admin.goto('/admin/accounts/new');
  await expect(admin.getByRole('heading', { level: 1, name: 'New account' })).toBeVisible();
  await admin.getByLabel('Given name').fill('Liza');
  await admin.getByLabel('Family name').fill('Soberano');
  await admin.getByLabel('Email').fill(email);
  await admin.getByRole('button', { name: 'Create account' }).click();
  const output = admin.locator('output[aria-label="Temporary password"]');
  await expect(output).toBeVisible();
  const temporary = (await output.textContent())?.trim() ?? '';
  expect(temporary.length, 'temporary password shown once').toBeGreaterThanOrEqual(12);
  await admin.getByRole('button', { name: 'Done' }).click();

  const page = await visitor();
  await submitPassword(page, email, temporary);
  await expect(page).toHaveURL(/\/sign-in\/new-password$/);
  const password = strongPassword();
  await page.getByLabel('New password', { exact: true }).fill(password);
  await page.getByLabel('Repeat new password').fill(password);
  // This click sends two AUTH-bucket calls: setNewPassword, then the enrol page's
  // beginTotpEnrolment (contract auth.graphql @limit). Both count, or the next spec's window
  // starts two calls short (CSAT shares the bucket).
  await spendAuth(2);
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page).toHaveURL(/\/sign-in\/enrol$/);
  await expect(page.getByRole('heading', { name: 'Set up authenticator' })).toBeVisible();
  const qr = page.getByRole('img', { name: 'Authenticator QR code' });
  await expect(qr).toBeVisible();
  expect(await qr.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
  expect(await qr.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: testInfo.outputPath('enrol-1440.png'), animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await overflow(), 'enrolment panel fits a 390 px phone').toBeLessThanOrEqual(0);
  await page.screenshot({ path: testInfo.outputPath('enrol-390.png'), animations: 'disabled' });

  const key = ((await page.getByLabel('Setup key').textContent()) ?? '').replace(/\s/g, '');
  expect(key).toMatch(/^[A-Z2-7]{16,}$/);
  await spendAuth();
  await page.getByLabel('Code', { exact: true }).fill(await nextCode(email, key));
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'), { timeout: 30_000 });
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('heading', { level: 1, name: 'My day' })).toBeVisible();

  // The palette lists this reader's nav under "Go to" (DECISIONS 17) and opens a destination.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('/');
  const palette = page.getByRole('dialog', { name: 'Search' });
  const goTo = palette.getByRole('group', { name: 'Go to' });
  await expect(goTo.getByRole('option')).toHaveText([
    /^My day/,
    /^Tasks/,
    /^Contacts/,
    /^Companies/,
    /^Pipeline/,
    /^Tickets/,
    /^Segments/,
    /^Campaigns/,
    /^Forecast/,
    /^Reports/,
  ]);
  await page.screenshot({ path: testInfo.outputPath('palette-1440.png'), animations: 'disabled' });
  await page.keyboard.type('pipe');
  await expect(goTo.getByRole('option')).toHaveText([/^Pipeline/]);
  await goTo.getByRole('option', { name: /^Pipeline/ }).click();
  await expect(page).toHaveURL(/\/pipeline$/);
});
