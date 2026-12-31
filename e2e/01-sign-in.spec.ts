import { ALL_ACCOUNTS, NAV_PATHS, ONE_PER_ROLE } from './support/accounts';
import { expectSignedInAs } from './support/session';
import { expect, test } from './support/test';

// All twelve seeded accounts sign in live (password + derived authenticator code) and land on
// their role's home with exactly their own navigation. Any GraphQL errors[] fails the test.
for (const account of ALL_ACCOUNTS) {
  test(`${account.email}: signs in and lands on ${account.home}`, async ({ as }) => {
    const page = await as(account);
    await expect(page).toHaveURL(new RegExp(`${account.home}$`));
    await expectSignedInAs(page, account.name, account.roleLabel);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.locator('.l-nav-group .l-nav-text')).toHaveText(account.nav);
  });
}

// One account per role walks every entry of its navigation: each opens, names itself in the
// heading and the window title, and answers without GraphQL errors. Screens at 1440 and 390.
for (const account of ONE_PER_ROLE) {
  test(`${account.roleLabel}: every nav entry opens`, async ({ as }, testInfo) => {
    const page = await as(account);
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const label of account.nav) {
      await test.step(label, async () => {
        // My day and Tickets may carry a count: "My day, 3" (DECISIONS 20).
        await nav.getByRole('link', { name: new RegExp(`^${label}(, [\\d,]+)?$`) }).click();
        await expect(page).toHaveURL(new RegExp(`${NAV_PATHS[label]}$`));
        await expect(
          page.getByRole('heading', { level: 1, name: label, exact: true }),
        ).toBeVisible();
        await expect(page).toHaveTitle(`${label} · CRM`);
      });
    }
    await page.goto(account.home);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const slug = account.roleLabel.toLowerCase().replaceAll(' ', '-');
    await page.screenshot({ path: testInfo.outputPath(`${slug}-1440.png`) });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${slug}-390.png`) });
  });
}
