import { allowGraphqlErrors } from '../support/graphql';
import { SALES_MANAGER } from '../support/accounts';
import { expect, test } from '../support/test';

import { factCount, fill, RUN, shoot, tabCount } from './helpers';

// Live: Sales Manager (team scope) on the real s-people server and its seed (88 team contacts,
// 33 own). Counts are read before this spec adds anything.
test('Contacts: team scope, saved views, search, row height and phone layout', async ({ as }) => {
  const page = await as(SALES_MANAGER);
  await page
    .getByRole('navigation')
    .getByRole('link', { name: /^Contacts/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible();
  const all = await factCount(page, 'contacts');
  expect(all).toBe(88);
  expect(await tabCount(page, 'All contacts')).toBe(88);
  expect(await tabCount(page, 'Mine')).toBe(33);
  // Nav counts are only for actionable work (DECISIONS 20): Contacts carries none.
  await expect(page.getByRole('navigation').getByRole('link', { name: /^Contacts/ })).toHaveText(
    'Contacts',
  );
  const rows = page.getByRole('table', { name: 'Contacts' }).locator('tbody tr');
  await expect(rows).toHaveCount(20);
  await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('1–20 of 88');
  await shoot(page, 'contacts');

  await page.getByRole('tab', { name: /^Mine/ }).click();
  await expect(page).toHaveURL(/view=mine/);
  await expect(page.locator('.l-filterbar-count')).toHaveText('33 contacts');
  await page.getByRole('tab', { name: /^All contacts/ }).click();

  const firstName = (await rows.first().locator('td').first().textContent())!.trim();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('21–40 of 88');
  await expect(rows.first().locator('td').first()).not.toHaveText(firstName);
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('1–20 of 88');
  await expect(rows.first().locator('td').first()).toHaveText(firstName);

  // Find a contact in under 2 s: type a family-name prefix, the row is there.
  const target = firstName;
  const prefix = target.split(' ').at(-1)!.slice(0, 4);
  const started = Date.now();
  await page.getByLabel('Search contacts').fill(prefix);
  await expect(rows.filter({ hasText: target })).toHaveCount(1);
  await expect(page.locator('.l-filterbar-count')).not.toHaveText('88 contacts');
  const found = Date.now() - started;
  console.log(`c-people: found "${target}" by "${prefix}" in ${found} ms`);
  expect(found).toBeLessThan(2000);
  await expect(page).toHaveURL(new RegExp(`q=${prefix}`));
  await page.getByLabel('Search contacts').fill('');
  await expect(page).not.toHaveURL(/q=/);
  await expect(page.locator('.l-filterbar-count')).toHaveText('88 contacts');

  await page.getByRole('button', { name: '32' }).click();
  await expect(page.getByRole('table', { name: 'Contacts' })).toHaveClass(/is-compact/);
  await page.reload();
  await expect(page.getByRole('table', { name: 'Contacts' })).toHaveClass(/is-compact/);
  await page.getByRole('button', { name: '36' }).click();

  await page.getByLabel('Lifecycle').selectOption('CUSTOMER');
  await expect(page.locator('.l-filter-chip')).toHaveText(/Lifecycle: Customer/);
  await expect
    .poll(async () => [
      ...new Set((await rows.locator('.l-chip').allTextContents()).map((t) => t.trim())),
    ])
    .toEqual(['Customer']);
  await page.getByRole('button', { name: 'Remove Lifecycle: Customer' }).click();
  await expect(page.locator('.l-filter-chip')).toHaveCount(0);
});

test('Contacts: add (duplicate email refused), edit, Log call hand-off, archive', async ({
  as,
}) => {
  const page = await as(SALES_MANAGER);
  allowGraphqlErrors(page, 'CONTACT_EMAIL_TAKEN');
  await page.goto('/contacts');
  const emails = page.getByRole('table', { name: 'Contacts' }).locator('tbody tr td:nth-child(3)');
  await expect(emails.first()).toBeVisible();
  const taken = (await emails.allTextContents()).map((t) => t.trim()).find((t) => t.includes('@'))!;
  expect(taken).toBeTruthy();
  await page.getByRole('button', { name: 'Add contact' }).click();
  await fill(page, 'Given name', 'Liwayway');
  await fill(page, 'Family name', `Dimaculangan ${RUN}`);
  await fill(page, 'Email', taken);
  await fill(page, 'Phone', '+63 917 555 0142');
  await fill(page, 'Job title', 'Procurement head');
  await page.getByRole('dialog').getByRole('button', { name: 'Add contact' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
    'already uses this email',
  );
  await fill(page, 'Email', `liwayway.${RUN}@banahaw.ph`);
  await page.getByRole('dialog').getByRole('button', { name: 'Add contact' }).click();
  await expect(page).toHaveURL(/\/contacts\/[a-f0-9]{24}$/);
  const name = `Liwayway Dimaculangan ${RUN}`;
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect(page.locator('.l-heading-facts')).toContainText('Owner Antonio Bautista');
  await expect(page.getByRole('complementary', { name: 'Properties' })).toContainText(
    '+63 917 555 0142',
  );
  await expect(page.getByLabel('Timeline')).toContainText(/created/i);

  await page.getByRole('button', { name: 'More contact actions' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await fill(page, 'Job title', 'Chief financial officer');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.l-heading-facts')).toContainText('Chief financial officer');
  await shoot(page, 'contact');

  // Log call from the record header: 1 click to the composer on Call (+ Save = 2).
  await page.getByRole('button', { name: 'Log call' }).click();
  await expect(page.locator('[data-panel="log"] [role=tab][aria-selected=true]')).toHaveText(
    'Call',
  );
  await expect
    .poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-panel="log"]')))
    .toBe(true);

  await page.getByRole('button', { name: 'More contact actions' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await expect(page.getByRole('dialog', { name: `Archive ${name}?` })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByText(`${name} archived`)).toBeVisible();
  await page.getByLabel('Search contacts').fill('Liwayway');
  await expect(page.getByRole('table', { name: 'Contacts' })).toContainText('No contacts');
});

test('Contacts: Log call from a list row reaches the composer in 1 click', async ({ as }) => {
  const page = await as(SALES_MANAGER);
  await page.goto('/contacts');
  // Wait for a loaded data row (it links to its contact) before hovering: the action is hover-only.
  const row = page
    .getByRole('table', { name: 'Contacts' })
    .locator('tbody tr')
    .filter({ has: page.locator('a[href^="/contacts/"]') })
    .first();
  await expect(row).toBeVisible();
  await row.hover();
  await row.getByRole('button', { name: 'Log call' }).click();
  await expect(page).toHaveURL(/\/contacts\/[a-f0-9]{24}$/);
  await expect(page.locator('[data-panel="log"] [role=tab][aria-selected=true]')).toHaveText(
    'Call',
  );
  await expect
    .poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-panel="log"]')))
    .toBe(true);
});

test('Contacts: Recently active lists the most recently active first, as the server orders them', async ({
  as,
}) => {
  const page = await as(SALES_MANAGER);
  await page.goto('/contacts');
  await page.getByRole('tab', { name: 'Recently active' }).click();
  await expect(page).toHaveURL(/view=recent/);
  const res = await page.request.post('/graphql', {
    headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
    data: {
      query: `{ contacts(sort: LAST_ACTIVITY_DESC, first: 5) {
        total items { name { display } lastActivityAt } } }`,
    },
  });
  const { contacts } = (
    (await res.json()) as {
      data: {
        contacts: {
          total: number;
          items: { name: { display: string }; lastActivityAt: string | null }[];
        };
      };
    }
  ).data;
  expect(contacts.total, 'the whole team list, not a subset').toBe(88);
  const at = contacts.items.map((c) => c.lastActivityAt ?? '');
  expect(at, 'server order: latest activity first').toEqual([...at].sort().reverse());
  const rows = page.getByRole('table', { name: 'Contacts' }).locator('tbody tr');
  await expect(rows.first().locator('td').first()).toHaveText(contacts.items[0]!.name.display);
  const shown = (await rows.locator('td:first-child').allTextContents()).slice(0, 5);
  expect(shown.map((t) => t.trim())).toEqual(contacts.items.map((c) => c.name.display));
});
