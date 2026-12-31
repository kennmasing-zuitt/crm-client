import { ALL_ACCOUNTS } from './support/accounts';
import { expectSignedInAs } from './support/session';
import { expect, test } from './support/test';

// Every seeded role signs in with its password and a computed authenticator code, lands on its
// home page and sees exactly its own navigation.
for (const account of ALL_ACCOUNTS) {
  test(`${account.roleLabel}: signs in and lands on ${account.home}`, async ({ as }) => {
    const page = await as(account);
    await expect(page).toHaveURL(new RegExp(`${account.home}$`));
    await expectSignedInAs(page, account.name, account.roleLabel);
    const nav = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
    await expect(nav).toHaveText(account.nav);
  });
}
