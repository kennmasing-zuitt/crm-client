import { test as base, expect, type Page } from '@playwright/test';

import type { DemoAccount } from './accounts';
import { unexpectedErrors } from './graphql';
import { newContext, openSession } from './session';

interface Fixtures {
  /** A page signed in as a seeded account, in a browser context of its own. */
  as: (account: DemoAccount, options?: { fresh?: boolean }) => Promise<Page>;
  /** A page nobody is signed in on, in a browser context of its own. */
  visitor: () => Promise<Page>;
}

// Each test closes the contexts it opened, after checking that no page received a GraphQL error
// it did not expect.
async function finish(pages: Page[]): Promise<void> {
  const errors = pages.flatMap((page) => unexpectedErrors(page));
  for (const page of pages) await page.context().close();
  expect(errors, 'GraphQL errors[] received').toEqual([]);
}

export const test = base.extend<Fixtures>({
  as: async ({ browser }, use) => {
    const pages: Page[] = [];
    await use(async (account, options) => {
      const page = await openSession(browser, account, options);
      pages.push(page);
      return page;
    });
    await finish(pages);
  },
  visitor: async ({ browser }, use) => {
    const pages: Page[] = [];
    await use(async () => {
      const page = await (await newContext(browser)).newPage();
      pages.push(page);
      return page;
    });
    await finish(pages);
  },
});

export { expect } from '@playwright/test';
