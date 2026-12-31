import { SALES_REP, VIEWER } from '../support/accounts';
import { expect, test } from '../support/test';

import { factCount, shoot, tabCount } from './helpers';

// Live: scope and masking as the server returns them (DECISIONS 13).
test('Sales Rep: own scope, so All equals Mine; may add contacts but not reassign', async ({
  as,
}) => {
  const page = await as(SALES_REP);
  await page.goto('/contacts');
  const all = await factCount(page, 'contacts');
  expect(all).toBe(27);
  expect(await tabCount(page, 'Mine')).toBe(27);
  await expect(page.getByLabel('Owner')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add contact' })).toBeVisible();
  await page.goto('/companies');
  expect(await factCount(page, 'companies')).toBe(10);
});

test('Viewer: reads masked contacts and has no write controls', async ({ as }) => {
  const page = await as(VIEWER);
  await page.goto('/contacts');
  expect(await factCount(page, 'contacts')).toBe(120);
  await expect(page.getByRole('button', { name: 'Add contact' })).toHaveCount(0);
  const rows = page.getByRole('table', { name: 'Contacts' }).locator('tbody tr');
  await expect(rows).toHaveCount(20);
  const emails = await rows.locator('td:nth-child(3)').allTextContents();
  expect(emails.some((e) => e.includes('@'))).toBe(true);
  expect(emails.filter((e) => e.includes('@')).every((e) => e.includes('•'))).toBe(true);
  await rows.filter({ hasText: '@' }).first().locator('td').first().getByRole('link').click();
  await expect(page.getByRole('heading', { level: 2, name: /Details/ })).toContainText('Masked');
  const props = page.getByRole('complementary', { name: 'Properties' });
  await expect(props.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(props.locator('dt', { hasText: 'Birth date' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Log call' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /More contact actions/ })).toHaveCount(0);
  await shoot(page, 'contact-viewer');
});
