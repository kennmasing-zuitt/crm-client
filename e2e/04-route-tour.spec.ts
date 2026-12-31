import type { Page } from '@playwright/test';

import {
  MARKETING,
  SALES_MANAGER,
  SUPER_ADMIN,
  SUPPORT_AGENT,
  type DemoAccount,
} from './support/accounts';
import { spendAuth } from './support/authBudget';
import { allowGraphqlErrors } from './support/graphql';
import { expect, test } from './support/test';

// Every route of every module (wave 4 and slice 0), signed in as the role that works there (staff
// integration, DECISIONS 20): the page names itself, settles without GraphQL errors, fits a 390 px
// phone without sideways scroll, and is saved at 1440 and 390 (test-results/route-tour/*.png) for the
// look-through. Record pages open the first record their list shows.
const DIR = 'test-results/route-tour';

/** The page has drawn: its heading (not "Loading"), no spinner, no table still saying "Loading". */
async function settle(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Loading', {
    timeout: 20_000,
  });
  await expect(page.locator('.l-spinner')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('.l-empty-row', { hasText: /^\s*Loading\s*$/ })).toHaveCount(0, {
    timeout: 20_000,
  });
  // Facts lines and nav counts arrive on reads of their own: shoot once the network is quiet.
  await page.waitForLoadState('networkidle');
}

async function shoot(page: Page, name: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await settle(page);
  await page.screenshot({
    path: `${DIR}/${name}-1440.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect.soft(overflow, `${name} scrolls sideways at 390`).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${DIR}/${name}-390.png`, fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 1440, height: 900 });
}

/** Opens `path`, checks the heading, shoots it. */
async function visit(page: Page, name: string, path: string, heading?: string | RegExp) {
  await page.goto(path);
  if (heading) await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  await shoot(page, name);
}

/** From a list page, opens its first record (a link to it, else the first row) and shoots it. */
async function firstRecord(page: Page, name: string, list: string, href: RegExp) {
  await page.goto(list);
  await settle(page);
  const rows = page.locator('main tbody tr');
  // Lists draw their rows after the heading ("Loading" is a plain empty row): wait for a record.
  await expect(rows.first()).toBeVisible();
  await expect(rows.first().locator('.l-empty-row')).toHaveCount(0);
  const target = await page
    .locator('main a[href]')
    .evaluateAll(
      (els, source) =>
        els.map((el) => el.getAttribute('href')).find((h) => !!h && new RegExp(source).test(h)),
      href.source,
    );
  if (target) await page.goto(target);
  else await rows.first().click();
  await expect(page).toHaveURL((url) => href.test(url.pathname));
  await shoot(page, name);
}

/** The contact whose email is longest on the first page: the 390 px overflow case. */
async function longestEmailContact(page: Page) {
  await page.goto('/contacts');
  await settle(page);
  const rows = page.locator('main tbody tr');
  // The rows are drawn once an email shows (the first page always holds some).
  await expect(rows.filter({ hasText: '@' }).first()).toBeVisible();
  const emails = await rows.evaluateAll((trs) =>
    trs.map(
      (tr) =>
        Array.from(tr.querySelectorAll('td'), (td) => td.textContent ?? '').find((t) =>
          t.includes('@'),
        ) ?? '',
    ),
  );
  const at = emails.reduce((best, e, i) => (e.length > (emails[best]?.length ?? 0) ? i : best), 0);
  await rows.nth(at).locator('a').first().click();
  await expect(page).toHaveURL(/\/contacts\/[a-f0-9]{24}$/);
  await expect(page.getByRole('link', { name: emails[at]!.trim() })).toBeVisible();
  await shoot(page, 'contact-long-email');
}

const ROLES: [DemoAccount, (page: Page) => Promise<void>][] = [
  [
    SALES_MANAGER,
    async (page) => {
      await visit(page, 'today', '/today', 'My day');
      await visit(page, 'tasks', '/tasks', 'Tasks');
      await visit(page, 'contacts', '/contacts', 'Contacts');
      await firstRecord(page, 'contact', '/contacts', /^\/contacts\/[a-f0-9]{24}$/);
      await longestEmailContact(page);
      await visit(page, 'companies', '/companies', 'Companies');
      await firstRecord(page, 'company', '/companies', /^\/companies\/[a-f0-9]{24}$/);
      await visit(page, 'pipeline', '/pipeline', 'Pipeline');
      await visit(page, 'pipeline-table', '/pipeline?view=table', 'Pipeline');
      await firstRecord(page, 'deal', '/pipeline?view=table', /^\/deals\/[a-f0-9]{24}$/);
      await visit(page, 'forecast', '/forecast', 'Forecast');
      await visit(page, 'reports', '/reports', 'Reports');
      await page.getByRole('button', { name: 'Account' }).click();
      await page.getByRole('menuitem', { name: 'AI key' }).click();
      await expect(page.getByRole('dialog', { name: 'AI key' })).toBeVisible();
      await shoot(page, 'ai-key');
    },
  ],
  [
    SUPPORT_AGENT,
    async (page) => {
      await visit(page, 'tickets', '/tickets', 'Tickets');
      await firstRecord(page, 'ticket', '/tickets?view=all', /^\/tickets\/[a-f0-9]{24}$/);
      await visit(page, 'today-agent', '/today', 'My day');
    },
  ],
  [
    MARKETING,
    async (page) => {
      await visit(page, 'segments', '/segments', 'Segments');
      await firstRecord(page, 'segment', '/segments', /^\/segments\/[a-f0-9]{24}$/);
      await visit(page, 'segment-new', '/segments/new');
      await visit(page, 'campaigns', '/campaigns', 'Campaigns');
      await firstRecord(page, 'campaign', '/campaigns', /^\/campaigns\/[a-f0-9]{24}$/);
      await visit(page, 'campaign-new', '/campaigns/new');
      await visit(page, 'outbox', '/outbox', 'Outbox');
    },
  ],
  [
    SUPER_ADMIN,
    async (page) => {
      await visit(page, 'routing', '/admin/routing', 'Routing');
      await firstRecord(page, 'ticket-admin', '/tickets', /^\/tickets\/[a-f0-9]{24}$/);
      // The slice-0 modules (users, audit, auth) and the shell's own pages.
      await visit(page, 'accounts', '/admin/accounts', 'Accounts');
      await firstRecord(page, 'account', '/admin/accounts', /^\/admin\/accounts\/[a-f0-9]{24}$/);
      await visit(page, 'account-new', '/admin/accounts/new', 'New account');
      await visit(page, 'audit', '/admin/audit', 'Audit');
      await visit(page, 'security', '/admin/security', 'Security');
      await visit(page, 'my-account', '/account');
      await visit(page, 'sign-in-activity', '/account/activity', 'Sign-in activity');
      await visit(page, 'no-access', '/no-access');
      await visit(page, 'not-found', '/no-such-page');
    },
  ],
];

for (const [account, tour] of ROLES) {
  test(`${account.roleLabel}: every route of its modules fits 1440 and 390`, async ({ as }) => {
    await tour(await as(account));
  });
}

test('sign-in page (signed out)', async ({ visitor }) => {
  const page = await visitor();
  await visit(page, 'sign-in', '/sign-in', 'Sign in');
});

test('CSAT link page (public, outside the shell)', async ({ visitor }) => {
  const page = await visitor();
  allowGraphqlErrors(page, 'CSAT_TOKEN_INVALID');
  await spendAuth(); // csatRequest shares the sign-in (AUTH) bucket
  await page.goto('/csat/not-a-real-token');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await shoot(page, 'csat-invalid');
});
