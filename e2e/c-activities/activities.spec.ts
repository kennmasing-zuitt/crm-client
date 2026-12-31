import type { Page } from '@playwright/test';

import { MARKETING, SALES_REP, SUPPORT_AGENT, VIEWER } from '../support/accounts';
import { nextBusinessDay, weekdayDayMonth } from '../support/clock';
import { E2E_TODAY } from '../support/session';
import { expect, test } from '../support/test';

// c-activities live flows (real server, seeded database, browser clock at 10:00 on the run's date):
// log a call from a contact in at most 3 clicks, the follow-up prompt, My day 2 x 2 with inline
// completion, the tasks list and the read-only outbox. Screens at 1440 and 390 go to test-results.

/** Full-page screens at 1440 and 390. `fit` is the part that must not scroll sideways: the whole
 * page for pages this module owns, the composer on another module's record page. */
const shot = async (page: Page, name: string, fit?: string) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.screenshot({
      path: test.info().outputPath(`${name}-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    if (fit) {
      const box = (await page.locator(fit).boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    } else {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
};

/** Clicks counted from the contact page; typing is not a click. */
function counter(page: Page) {
  let clicks = 0;
  return {
    click: async (name: string, scope = page.locator('body')) => {
      clicks += 1;
      await scope.getByRole('button', { name, exact: true }).click();
    },
    get count() {
      return clicks;
    },
  };
}

test('Sales Rep logs a call from a contact in <=3 clicks, then sets a follow-up', async ({
  as,
}) => {
  const page = await as(SALES_REP);
  await page.goto('/contacts');
  await page.locator('table tbody tr').first().getByRole('link').first().click();
  await expect(page).toHaveURL(/\/contacts\/[^/]+$/);
  const name = (await page.getByRole('heading', { level: 1 }).textContent())!.trim();
  const composer = page.locator('[data-composer]');
  await expect(composer).toBeVisible();

  const clicks = counter(page);
  await clicks.click('Log call', page.locator('.l-heading-actions'));
  await expect(composer.getByRole('tab', { name: 'Call', selected: true })).toBeVisible();
  await expect(composer.getByLabel('Outcome')).toBeFocused();
  await clicks.click('Save', composer);
  await expect(page.locator('.l-toaster').getByRole('status')).toHaveText(/Call logged/);
  const prompt = composer.locator('[data-follow-up-prompt]');
  await expect(prompt).toContainText('Call logged');
  console.log(`log-call-clicks=${clicks.count}`);
  test.info().annotations.push({ type: 'log-call-clicks', description: String(clicks.count) });
  expect(clicks.count).toBeLessThanOrEqual(3);
  await shot(page, 'composer-prompt', '[data-composer]');

  // The middle choice: three business days after today (weekends skipped).
  const third = weekdayDayMonth(nextBusinessDay(nextBusinessDay(nextBusinessDay(E2E_TODAY))));
  await prompt.getByRole('button', { name: third, exact: true }).click();
  await expect(page.locator('.l-toaster').getByRole('status')).toHaveText(
    `Follow-up task ${third}`,
  );
  await expect(prompt).toHaveCount(0);

  await page.reload();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(
    timeline.locator('.l-timeline-entry').filter({ hasText: /call/i }).first(),
  ).toBeVisible();

  await page.goto('/tasks');
  const row = page.locator('tbody tr').filter({ hasText: 'Follow up: Connected call' }).first();
  await expect(row).toContainText(name);
  await expect(row).toContainText(third);
  await shot(page, 'tasks');
});

test('Sales Rep: the composer refuses a meeting without a subject (no request sent)', async ({
  as,
}) => {
  const page = await as(SALES_REP);
  await page.goto('/contacts');
  await page.locator('table tbody tr').first().getByRole('link').first().click();
  const composer = page.locator('[data-composer]');
  await composer.getByRole('tab', { name: 'Meeting' }).click();
  let sent = 0;
  page.on('request', (r) => r.postData()?.includes('LogActivity') && sent++);
  await composer.getByRole('button', { name: 'Save' }).click();
  await expect(composer.getByText('Required.')).toBeVisible();
  expect(sent).toBe(0);
  await composer.getByLabel('Subject').fill('Site visit, Calamba plant');
  await composer.getByLabel('Duration').fill('45');
  await composer.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.l-toaster').getByRole('status')).toHaveText('Meeting logged');
  await shot(page, 'composer-meeting', '[data-composer]');
});

test('Sales Rep: My day completes a task inline and asks for a follow-up', async ({ as }) => {
  const page = await as(SALES_REP);
  await page.goto('/today');
  await expect(page.getByRole('heading', { level: 1, name: 'My day' })).toBeVisible();
  const titles = page.locator('.a-card > h2');
  await expect(titles).toHaveText([/Tasks/, /Follow-ups/, /Stale deals/]);
  await shot(page, 'myday-rep');
  const tasks = page.locator('[aria-labelledby=myday-tasks]');
  const task = tasks.locator('[data-task]').first();
  const id = await task.getAttribute('data-task');
  const label = (await task.locator('.l-check .l-sr').textContent())!;
  const subject = label.replace(/^Done: /, '').trim();
  await task.getByRole('checkbox').check();
  const prompt = task.locator('[data-follow-up-prompt]');
  await expect(prompt).toContainText('Done:');
  await prompt.getByRole('button', { name: 'No follow-up' }).click();
  await expect(page.locator(`[data-task="${id}"]`)).toHaveCount(0);
  await page.goto('/tasks');
  await page.getByRole('tab', { name: 'Done' }).click();
  await expect(page.locator('tbody tr').filter({ hasText: subject }).first()).toBeVisible();
});

test('Viewer sees the full 2 x 2 read-only; Support Agent sees Tasks and SLA risk', async ({
  as,
}) => {
  const viewer = await as(VIEWER);
  await viewer.goto('/today');
  await expect(viewer.locator('.a-card > h2')).toHaveText([
    /Tasks/,
    /Follow-ups/,
    /Stale deals/,
    /SLA risk/,
  ]);
  await expect(viewer.getByRole('button', { name: 'Add task' })).toHaveCount(0);
  await shot(viewer, 'myday-viewer');
  const agent = await as(SUPPORT_AGENT);
  await agent.goto('/today');
  await expect(agent.locator('.a-card > h2')).toHaveText([/Tasks/, /SLA risk/]);
  await shot(agent, 'myday-agent');
});

test('Marketing reads the outbox: held messages, read-only drawer', async ({ as }) => {
  const page = await as(MARKETING);
  await page.goto('/outbox');
  await expect(page.getByRole('heading', { level: 1, name: 'Outbox' })).toBeVisible();
  const rows = page.locator('tbody tr');
  await expect(rows.first()).not.toHaveText('');
  if ((await rows.first().textContent())?.trim() === 'No messages') {
    // Only campaign sends and ticket closes (s-service) fill the outbox.
    test.info().annotations.push({ type: 'outbox', description: 'empty: no s-service data' });
    await expect(page.locator('.l-heading-facts')).toHaveText('0 held');
    await shot(page, 'outbox-empty');
    return;
  }
  await expect(rows.first()).toContainText('Held');
  await rows.first().locator('button').click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toContainText(/1 of \d+ in Outbox/);
  await expect(drawer.getByLabel('Message')).not.toBeEmpty();
  await expect(drawer.locator('input, textarea, select')).toHaveCount(0);
  await shot(page, 'outbox');
});
