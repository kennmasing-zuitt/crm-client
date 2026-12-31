import { expect, type Page, type TestInfo } from '@playwright/test';

// c-service e2e helpers: a GraphQL call with the signed-in page's cookies, and paired 1440 / 390 screenshots that also fail
// on sideways scroll.
export async function graphqlIn<T>(
  page: Page,
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  // The page's own context: same cookie jar as the signed-in tab, through the Vite proxy.
  const res = await page.request.post('/graphql', {
    headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
    data: { query, variables },
  });
  const body = (await res.json()) as { data?: unknown; errors?: { message: string }[] };
  expect(body.errors?.map((e) => e.message) ?? [], 'GraphQL errors').toEqual([]);
  return body.data as T;
}

export async function shoot(page: Page, info: TestInfo, name: string): Promise<void> {
  const size = page.viewportSize() ?? { width: 1440, height: 900 };
  // Panels load on reads of their own: shoot once the network is quiet, not mid-spinner.
  await page.waitForLoadState('networkidle');
  await page.screenshot({
    path: info.outputPath(`${name}-1440.png`),
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, `${name} fits a 390 px phone`).toBeLessThanOrEqual(0);
  await page.waitForLoadState('networkidle');
  await page.screenshot({
    path: info.outputPath(`${name}-390.png`),
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize(size);
}

/** Counts the clicks a flow takes, for the report (BRIEF task-flow targets). */
export function clickCounter() {
  let n = 0;
  return {
    click: async (target: { click: () => Promise<void> }) => {
      n += 1;
      await target.click();
    },
    get count() {
      return n;
    },
  };
}
