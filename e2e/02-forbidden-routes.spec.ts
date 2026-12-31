import { NAV_PATHS, ONE_PER_ROLE } from './support/accounts';
import { expect, test } from './support/test';

// For each role, every main-nav page it does not hold (plus creating an account where it may not)
// lands on /no-access; the session stays intact.
const ALL_NAV = Object.keys(NAV_PATHS);

for (const account of ONE_PER_ROLE) {
  const forbidden = ALL_NAV.filter((label) => !account.nav.includes(label)).map(
    (l) => NAV_PATHS[l]!,
  );
  if (!['Super Admin', 'Regular Admin'].includes(account.roleLabel))
    forbidden.push('/admin/accounts/new');

  test(`${account.roleLabel}: ${forbidden.length} forbidden routes land on /no-access`, async ({
    as,
  }) => {
    const page = await as(account);
    const home = new RegExp(`${account.home}$`);
    await expect(page).toHaveURL(home);
    for (const path of forbidden) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page).toHaveURL(/\/no-access$/);
        await expect(page.getByRole('heading', { name: 'No access', level: 1 })).toBeVisible();
      });
    }
    await page.goto('/');
    await expect(page).toHaveURL(home);
  });
}
