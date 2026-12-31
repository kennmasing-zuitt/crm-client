import type { Page } from '@playwright/test';

import { SALES_MANAGER, SALES_REP, SUPER_ADMIN } from '../support/accounts';
import { expect, test } from '../support/test';

// c-insights, live: forecast (by month with the graft-1 bar, by stage, scope by role), the seven
// trends, and the AI key dialog against the server's /ai/key route. The key is a fake canary
// shaped like a provider key: it is set and cleared, never used for a draft (no provider call).
// Clicks counted from the landing page are written to the test output.

const CANARY = `sk-canary-${'c1nsights'.repeat(4)}`;

/** An independent read of the live forecast (not the page's code): the oracle for the table. */
async function liveForecast(page: Page, scope: string, period = 'QUARTER') {
  const res = await page.request.post('/graphql', {
    headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
    data: {
      query: `query($p: ForecastPeriod!, $s: PipelineScope) { forecast(period: $p, scope: $s) {
        start end won weighted openTotal byMonth { month won weighted } byStage { stage count weighted } } }`,
      variables: { p: period, s: scope },
    },
  });
  const body = (await res.json()) as { data?: { forecast: LiveForecast }; errors?: unknown[] };
  expect(body.errors, 'oracle forecast query errors').toBeUndefined();
  return body.data!.forecast;
}
interface LiveForecast {
  start: string;
  end: string;
  won: number;
  weighted: number;
  openTotal: number;
  byMonth: { month: string; won: number; weighted: number }[];
  byStage: { stage: string; count: number; weighted: number }[];
}

/** Centavos as the page must write them, computed here without the client's helpers. */
const php = (centavos: number) =>
  `₱${(centavos / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** At phone width every table fits its frame: nothing hides behind a sideways scroll. */
async function tablesOverflow(page: Page): Promise<number[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('.l-table-wrap')].map((w) => w.scrollWidth - w.clientWidth),
  );
}

const cells = (page: Page, table: string, row: number) =>
  page.getByRole('table', { name: table }).locator('tbody tr').nth(row).locator('td');

test('forecast: a manager reads the team quarter, by month and by stage, in exact centavos', async ({
  as,
}, info) => {
  const page = await as(SALES_MANAGER);
  let clicks = 0;
  await page.getByRole('navigation').getByRole('link', { name: 'Forecast' }).click();
  clicks += 1;
  await expect(page.getByRole('heading', { level: 1, name: 'Forecast' })).toBeVisible();
  const team = await liveForecast(page, 'TEAM');
  expect(team.byMonth.length).toBe(3);
  expect(team.won + team.weighted, 'seeded deals reach the forecast').toBeGreaterThan(0);

  const scope = page.getByRole('group', { name: 'Scope' });
  await expect(scope.getByRole('button')).toHaveText(['Mine', 'Team']);
  await expect(scope.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-pressed', 'true');
  for (const [i, month] of team.byMonth.entries()) {
    await expect(cells(page, 'By month', i).nth(1)).toHaveText(php(month.weighted));
    await expect(cells(page, 'By month', i).nth(2)).toHaveText(php(month.won));
  }
  await expect(cells(page, 'By month', 3).nth(2)).toHaveText(php(team.won));
  for (const [i, stage] of team.byStage.entries()) {
    await expect(cells(page, 'By stage', i).nth(2)).toHaveText(String(stage.count));
    await expect(cells(page, 'By stage', i).nth(4)).toHaveText(php(stage.weighted));
  }
  await expect(cells(page, 'By stage', 4).nth(3)).toHaveText(php(team.openTotal));
  // Graft 1: each month bar carries its numbers in words, with the previous quarter's won.
  await expect(
    page.getByRole('table', { name: 'By month' }).getByRole('img').first(),
  ).toHaveAttribute(
    'aria-label',
    new RegExp(`^${php(team.byMonth[0]!.won)} won of .+ expected, Q\\d won ₱`),
  );
  await page.screenshot({ path: info.outputPath('forecast-team-1440.png'), fullPage: true });

  const mine = await liveForecast(page, 'MINE');
  await scope.getByRole('button', { name: 'Mine' }).click();
  clicks += 1;
  await expect(page).toHaveURL(/scope=MINE/);
  await expect(cells(page, 'By month', 3).nth(2)).toHaveText(php(mine.won));

  await page
    .getByRole('group', { name: 'Period length' })
    .getByRole('button', { name: 'Month' })
    .click();
  await expect(page.getByRole('table', { name: 'By month' }).locator('tbody tr')).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: info.outputPath('forecast-month-390.png'), fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, 'no sideways scroll at 390').toBeLessThanOrEqual(0);
  for (const extra of await tablesOverflow(page))
    expect(extra, 'table fits 390').toBeLessThanOrEqual(0);
  info.annotations.push({ type: 'clicks', description: `forecast team→mine: ${clicks}` });
});

test('forecast: a rep sees only their own deals, even when the URL asks for all', async ({
  as,
}) => {
  const page = await as(SALES_REP);
  await page.goto('/forecast?scope=ALL');
  await expect(page.getByRole('heading', { level: 1, name: 'Forecast' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Scope' })).toHaveCount(0);
  const mine = await liveForecast(page, 'MINE');
  await expect(cells(page, 'By month', 3).nth(2)).toHaveText(php(mine.won));
  // The fixture fails the test on any GraphQL errors[]: no FORBIDDEN was provoked.
});

test('trends: seven metrics, this period against the one before, change in words', async ({
  as,
}, info) => {
  const page = await as(SUPER_ADMIN);
  await page.getByRole('navigation').getByRole('link', { name: 'Reports' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible();
  const rows = page.getByRole('table', { name: 'Reports' }).locator('tbody tr');
  await expect(rows).toHaveCount(7);
  await expect(rows.locator('td:first-child')).toHaveText([
    'Won revenue',
    'Deals created',
    'Deals won',
    'Activities logged',
    'Tickets opened',
    'SLA met',
    'CSAT average',
  ]);
  for (const chip of await rows.locator('.l-chip').allTextContents()) {
    expect(chip.trim()).toMatch(/^(Up|Down) \d[\d,]*\.\d%$|^No change$|^No previous$/);
  }
  await page
    .getByRole('group', { name: 'Period length' })
    .getByRole('button', { name: 'Quarter' })
    .click();
  await expect(page).toHaveURL(/period=QUARTER/);
  await expect(page.getByRole('columnheader').nth(1)).toHaveText(/^Q\d 20\d\d$/);
  await page.screenshot({ path: info.outputPath('trends-quarter-1440.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: info.outputPath('trends-quarter-390.png'), fullPage: true });
  for (const extra of await tablesOverflow(page))
    expect(extra, 'table fits 390').toBeLessThanOrEqual(0);
});

test('AI key: set and clear over /ai/key; the key never reaches GraphQL or browser storage', async ({
  as,
}, info) => {
  const page = await as(SALES_MANAGER);
  const leaks: string[] = [];
  const keyPosts: string[] = [];
  page.on('request', (request) => {
    const carries = `${request.url()} ${request.postData() ?? ''}`.includes(CANARY);
    if (!carries) return;
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/ai/key') {
      keyPosts.push(request.url());
    } else leaks.push(`${request.method()} ${new URL(request.url()).pathname}`);
  });
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'AI key' }).click();
  const dialog = page.getByRole('dialog', { name: 'AI key' });
  const status = dialog.getByRole('definition').first();
  await expect(status).toHaveText('Not set');
  await dialog.getByLabel('Provider').selectOption('OPENAI');
  await dialog.getByLabel('Key', { exact: true }).fill(CANARY);
  const answer = page.waitForResponse((r) => new URL(r.url()).pathname === '/ai/key');
  await dialog.getByRole('button', { name: 'Save key' }).click();
  expect((await answer).status()).toBe(200);
  await expect(status).toHaveText('Set · OpenAI');
  await expect(dialog.getByLabel('Key', { exact: true })).toHaveValue('');
  await page.screenshot({ path: info.outputPath('ai-key-set-1440.png') });

  const stored = await page.evaluate(() => ({
    local: Object.values(localStorage).join('\n'),
    session: Object.values(sessionStorage).join('\n'),
    html: document.documentElement.outerHTML,
  }));
  expect(stored.local.includes(CANARY), 'localStorage holds the key').toBe(false);
  expect(stored.session.includes(CANARY), 'sessionStorage holds the key').toBe(false);
  expect(stored.html.includes(CANARY), 'the DOM holds the key').toBe(false);

  await dialog.getByRole('button', { name: 'Clear key' }).click();
  await expect(status).toHaveText('Not set');
  await expect(dialog.getByRole('button', { name: 'Clear key' })).toHaveCount(0);
  expect(keyPosts).toEqual([expect.stringMatching(/\/ai\/key$/)]);
  expect(leaks, 'requests other than POST /ai/key carrying the key').toEqual([]);
});
