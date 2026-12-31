import { allowGraphqlErrors } from '../support/graphql';
import { SALES_MANAGER } from '../support/accounts';
import { expect, test } from '../support/test';

import { factCount, fill, RUN, shoot, tabCount } from './helpers';

// Live: companies as the Sales Manager (team scope: 28 companies, 9 own in the seed).
test('Companies: list, filters, add (taken name refused), record, edit, archive', async ({
  as,
}) => {
  const page = await as(SALES_MANAGER);
  allowGraphqlErrors(page, 'COMPANY_NAME_TAKEN');
  await page
    .getByRole('navigation')
    .getByRole('link', { name: /^Companies/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Companies' })).toBeVisible();
  expect(await factCount(page, 'companies')).toBe(28);
  expect(await tabCount(page, 'Mine')).toBe(9);
  const table = page.getByRole('table', { name: 'Companies' });
  await expect(table).toHaveClass(/is-compact/);
  await expect(table.locator('tbody tr')).toHaveCount(20);
  await shoot(page, 'companies');

  const industry = (await table.locator('tbody tr td:nth-child(3)').first().textContent())!.trim();
  await page.getByLabel('Industry').selectOption({ label: industry });
  await expect(page.locator('.l-filter-chip')).toHaveText(new RegExp(`Industry: ${industry}`));
  await expect
    .poll(async () => [
      ...new Set(
        (await table.locator('tbody tr td:nth-child(3)').allTextContents()).map((t) => t.trim()),
      ),
    ])
    .toEqual([industry]);
  await page.getByRole('button', { name: `Remove Industry: ${industry}` }).click();

  const taken = (await table.locator('tbody tr td:first-child').first().textContent())!.trim();
  await page.getByRole('button', { name: 'Add company' }).click();
  await fill(page, 'Name', taken.toUpperCase());
  await page.getByRole('dialog').getByRole('button', { name: 'Add company' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  const name = `Siargao Surf Supply ${RUN}`;
  await fill(page, 'Name', name);
  await fill(page, 'Domain', `https://www.siargao-${RUN}.ph/about`);
  await page
    .getByRole('dialog')
    .getByLabel(/^Industry/)
    .selectOption('RETAIL');
  await fill(page, 'City', 'General Luna');
  await fill(page, 'Province', 'Surigao del Norte');
  await page.getByRole('dialog').getByRole('button', { name: 'Add company' }).click();
  await expect(page).toHaveURL(/\/companies\/[a-f0-9]{24}$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect(page.locator('.l-heading-facts')).toContainText('Retail');
  await expect(page.locator('.l-heading-facts')).toContainText('General Luna, Surigao del Norte');
  await expect(page.getByRole('complementary', { name: 'Properties' })).toContainText(
    `www.siargao-${RUN}.ph`,
  );
  await expect(page.locator('[data-panel="company-contacts"]')).toContainText('No contacts');

  await page.getByRole('button', { name: 'More company actions' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page
    .getByRole('dialog')
    .getByLabel(/^Employees/)
    .selectOption('S_11_50');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.l-heading-facts')).toContainText('11–50 employees');
  await shoot(page, 'company');

  await page.getByRole('button', { name: 'More company actions' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await page
    .getByRole('dialog', { name: `Archive ${name}?` })
    .getByRole('button', { name: 'Archive' })
    .click();
  await expect(page).toHaveURL(/\/companies$/);
  await page.getByLabel('Search companies').fill('Siargao');
  await expect(table).toContainText('No companies');
});

test('Companies: a seeded company lists its contacts; the count opens the filtered list', async ({
  as,
}) => {
  const page = await as(SALES_MANAGER);
  await page.goto('/contacts');
  const row = page
    .getByRole('table', { name: 'Contacts' })
    .locator('tbody tr')
    .filter({ has: page.locator('td:nth-child(2) a') })
    .first();
  const company = (await row.locator('td:nth-child(2)').textContent())!.trim();
  await row.locator('td:nth-child(2) a').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(company);
  const panel = page.locator('[data-panel="company-contacts"]');
  await expect(panel.locator('tbody tr').first()).not.toHaveText('Loading');
  const count = Number(await panel.locator('h2 a').textContent());
  expect(count).toBeGreaterThan(0);
  await panel.locator('h2 a').click();
  await expect(page).toHaveURL(/\/contacts\?company=/);
  await expect(page.locator('.l-filter-chip')).toHaveText(new RegExp(`Company: ${company}`));
  await expect(page.locator('.l-filterbar-count')).toHaveText(`${count} contacts`);
});
