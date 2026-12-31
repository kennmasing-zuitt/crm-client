import {
  MARKETING,
  REGULAR_ADMIN,
  SALES_MANAGER,
  SALES_REP,
  SUPER_ADMIN,
  SUPPORT_ADMIN,
  SUPPORT_AGENT,
  VIEWER,
  type DemoAccount,
} from './support/accounts';
import { expect, test } from './support/test';

// For each role: routes it has no permission for, and the home pages of other roles.
const CASES: { account: DemoAccount; forbidden: string[] }[] = [
  { account: SUPER_ADMIN, forbidden: ['/pipeline', '/campaigns', '/tickets', '/overview'] },
  {
    account: REGULAR_ADMIN,
    forbidden: ['/admin/audit', '/pipeline', '/campaigns', '/tickets', '/overview'],
  },
  { account: SUPPORT_ADMIN, forbidden: ['/admin/accounts/new', '/pipeline', '/overview'] },
  {
    account: SALES_MANAGER,
    forbidden: ['/admin/accounts', '/admin/accounts/new', '/admin/audit', '/campaigns', '/tickets'],
  },
  { account: SALES_REP, forbidden: ['/admin/accounts', '/admin/audit', '/overview'] },
  { account: MARKETING, forbidden: ['/admin/accounts', '/admin/audit', '/pipeline', '/tickets'] },
  { account: SUPPORT_AGENT, forbidden: ['/admin/accounts', '/admin/audit', '/pipeline'] },
  { account: VIEWER, forbidden: ['/admin/accounts', '/admin/audit', '/pipeline', '/campaigns'] },
];

for (const { account, forbidden } of CASES) {
  test(`${account.roleLabel}: forbidden routes land on /no-access`, async ({ as }) => {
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
    // The session is intact: home still opens.
    await page.goto('/');
    await expect(page).toHaveURL(home);
  });
}
