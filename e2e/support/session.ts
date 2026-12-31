import { existsSync } from 'node:fs';

import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

import type { DemoAccount } from './accounts';
import { spendAuth } from './authBudget';
import { manilaDay } from './clock';
import { e2eEnv } from './env';
import { watchGraphql } from './graphql';
import { throttleGraphql } from './requestBudget';
import { statePath } from './state';
import { demoCode } from './totp';

/**
 * The browser's clock for every page (LESSONS rule 18; e2e/support/clock.ts): the run's Manila
 * date at 10:00 Manila, then running. The server keeps its own time, so sessions and
 * authenticator codes are unaffected, and the seed and the pages agree on the date.
 */
export const E2E_NOW = e2eEnv.now;
/** E2E_NOW's Manila calendar date (what the pages call today). */
export const E2E_TODAY = manilaDay(E2E_NOW);

const onSignIn = (url: URL) => url.pathname.startsWith('/sign-in');

/** A browser context with the fixed clock and GraphQL error collection on every page. */
export async function newContext(browser: Browser, storageState?: string): Promise<BrowserContext> {
  const context = await browser.newContext(storageState ? { storageState } : {});
  await context.clock.install({ time: E2E_NOW });
  await throttleGraphql(context);
  context.on('page', watchGraphql);
  return context;
}

/** Sign-in step 1: email and password on /sign-in. */
export async function submitPassword(page: Page, email: string, password: string): Promise<void> {
  if (!page.url().endsWith('/sign-in')) await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await spendAuth();
  await page.getByRole('button', { name: 'Continue' }).click();
}

/** Types a 6-digit code into the code field; the sixth digit submits it. */
export async function typeCode(page: Page, code: string, field = '6-digit code'): Promise<void> {
  await page.getByLabel(field).fill(code);
}

/** Full sign-in of a seeded account: password, then a fresh authenticator code. */
export async function signIn(page: Page, account: DemoAccount): Promise<void> {
  await submitPassword(page, account.email, e2eEnv.demoPassword);
  await expect(page).toHaveURL(/\/sign-in\/code$/);
  // The budget first: it may wait a minute, and a code lives 30 seconds.
  await spendAuth();
  await typeCode(page, await demoCode(account.email));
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
    const context = await newContext(browser, saved);
    const page = await context.newPage();
    await page.goto('/');
    await page.waitForURL((url) => url.pathname !== '/');
    if (!onSignIn(new URL(page.url()))) return page;
    await context.close();
  }
  const context = await newContext(browser);
  const page = await context.newPage();
  await signIn(page, account);
  if (!options.fresh) await context.storageState({ path: saved });
  return page;
}

/** The name and role shown on the account button of the top bar. */
export async function expectSignedInAs(page: Page, name: string, roleLabel: string): Promise<void> {
  const account = page.getByRole('banner').getByRole('button', { name: /Account/ });
  await expect(account).toContainText(name.split(' ').at(-1)!);
  await expect(account).toContainText(roleLabel);
}
