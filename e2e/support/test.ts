import { test as base, type Page } from '@playwright/test';

import type { DemoAccount } from './accounts';
import { openSession } from './session';

interface Fixtures {
  /** A page signed in as a seeded account, in a browser context of its own. */
  as: (account: DemoAccount, options?: { fresh?: boolean }) => Promise<Page>;
  /** A page nobody is signed in on, in a browser context of its own. */
  visitor: () => Promise<Page>;
}

// The browser lives as long as the worker, so each test closes the contexts it opened.
export const test = base.extend<Fixtures>({
  as: async ({ browser }, use) => {
    const pages: Page[] = [];
    await use(async (account, options) => {
      const page = await openSession(browser, account, options);
      pages.push(page);
      return page;
    });
    for (const page of pages) await page.context().close();
  },
  visitor: async ({ browser }, use) => {
    const pages: Page[] = [];
    await use(async () => {
      const page = await (await browser.newContext()).newPage();
      pages.push(page);
      return page;
    });
    for (const page of pages) await page.context().close();
  },
});

export { expect } from '@playwright/test';
