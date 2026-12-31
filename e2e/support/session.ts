import { existsSync } from 'node:fs';

import { expect, type Browser, type Page } from '@playwright/test';

import type { DemoAccount } from './accounts';
import { spendAuth } from './authBudget';
import { e2eEnv } from './env';
import { statePath } from './state';
import { demoCode } from './totp';

const onSignIn = (url: URL) => url.pathname.startsWith('/sign-in');

/** Sign-in step 1: email and password on /sign-in. */
export async function submitPassword(page: Page, email: string, password: string): Promise<void> {
  if (!page.url().endsWith('/sign-in')) await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await spendAuth();
  await page.getByRole('button', { name: 'Continue' }).click();
}

/** Types a 6-digit code into the named code field; the sixth digit submits it. */
export async function typeCode(page: Page, field: string, code: string): Promise<void> {
  await page.getByRole('group', { name: field }).getByLabel('Digit 1 of 6').click();
  await page.keyboard.type(code);
}

/** Full sign-in of a seeded account: password, then a fresh authenticator code. */
export async function signIn(page: Page, account: DemoAccount): Promise<void> {
  await submitPassword(page, account.email, e2eEnv.demoPassword);
  await expect(page).toHaveURL(/\/sign-in\/code/);
  // The budget first: it may wait a minute, and a code lives 30 seconds.
  await spendAuth();
  await typeCode(page, '6-digit code', await demoCode(account.email));
  await page.waitForURL((url) => !onSignIn(url), { timeout: 30_000 });
}

/**
 * A page signed in as `account` in its own browser context. The session cookie of the first
 * sign-in is kept for the run and reused by later specs, because sign-ins are rate limited.
 * `fresh` always signs in and keeps nothing.
 */
export async function openSession(
  browser: Browser,
  account: DemoAccount,
  options: { fresh?: boolean } = {},
): Promise<Page> {
  const saved = statePath(`session-${account.email}.json`);
  if (!options.fresh && existsSync(saved)) {
    const context = await browser.newContext({ storageState: saved });
    const page = await context.newPage();
    await page.goto('/');
    await page.waitForURL((url) => url.pathname !== '/');
    if (!onSignIn(new URL(page.url()))) return page;
    await context.close();
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, account);
  if (!options.fresh) await context.storageState({ path: saved });
  return page;
}

/** The name and role shown in the top bar. */
export async function expectSignedInAs(page: Page, name: string, roleLabel: string): Promise<void> {
  const top = page.getByRole('banner').first();
  await expect(top).toContainText(name);
  await expect(top).toContainText(roleLabel);
}
