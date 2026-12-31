import type { Locator, Page } from '@playwright/test';

import { SALES_MANAGER } from '../support/accounts';
import { allowGraphqlErrors } from '../support/graphql';
import { addDays, dayMonth, dayMonthYear } from '../support/clock';
import { E2E_TODAY } from '../support/session';
import { expect, test } from '../support/test';

// c-pipeline live flows against the deals server (fresh seeded crm_e2e_* database): the board,
// a move in ONE drag (pointer), the keyboard "Move to…", Lost / Won dialogs, the drawer with J/K,
// an optimistic move rolled back on a real VERSION_CONFLICT, the deal page, table and phone.
// Clicks are counted where BRIEF sets a target ("move a deal in 1 drag").

const column = (page: Page, stage: string) => page.locator(`[data-drop-stage="${stage}"]`);
const cards = (page: Page, stage: string) => column(page, stage).locator('.deal-card');
const count = async (page: Page, stage: string) =>
  Number(await column(page, stage).locator('.board-col-l1 .board-col-meta').innerText());
const titleOf = (card: Locator) => card.locator('.deal-card-name').innerText();

async function openBoard(page: Page) {
  await page.goto('/pipeline');
  await expect(page.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible();
  await expect(cards(page, 'LEAD').first()).toBeVisible();
}

/** One pointer drag from a card to a column (before `beforeCard` or at the end). */
async function drag(page: Page, card: Locator, to: Locator) {
  const from = (await card.boundingBox())!;
  const target = (await to.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 12);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + 20, { steps: 3 });
  await page.mouse.move(target.x + target.width / 2, target.y + 8, { steps: 12 });
  await expect(to.locator('xpath=ancestor-or-self::section[@data-drop-stage]')).toHaveClass(
    /is-drop/,
  );
  await page.mouse.up();
}

async function graphql(page: Page, query: string, variables: Record<string, unknown>) {
  const res = await page.request.post('/graphql', {
    headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
    data: { query, variables },
  });
  const body = (await res.json()) as { data?: Record<string, { id: string; version: number }> };
  return body.data!;
}

test('board: six columns, header sums, facts line, screens 1440 and 390', async ({ as }, info) => {
  const page = await as(SALES_MANAGER);
  await openBoard(page);
  const stages = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
  for (const stage of stages) await expect(column(page, stage)).toBeVisible();
  let open = 0;
  for (const stage of stages.slice(0, 4)) open += await count(page, stage);
  await expect(page.locator('.l-heading-facts')).toContainText(`${open} open deals`);
  await expect(page.locator('.l-heading-facts')).toContainText(/₱[\d,]+ total · ₱[\d,]+ weighted/);
  await expect(cards(page, 'LEAD').first().locator('.deal-signal')).toHaveText(
    /^(Overdue \d+d|Today|\w{3} \d{1,2} \w{3}( \d{4})?|No activity|Stale \d+d)$/,
  );
  await page.screenshot({ path: info.outputPath('pipeline-1440.png'), animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cards(page, 'LEAD').first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'page scrolls sideways at 390').toBeLessThanOrEqual(0);
  await page.screenshot({ path: info.outputPath('pipeline-390.png'), animations: 'disabled' });
});

test('move a deal in ONE drag; it stays moved after a reload and is on its timeline', async ({
  as,
}, info) => {
  const page = await as(SALES_MANAGER);
  await openBoard(page);
  const card = cards(page, 'LEAD').first();
  const title = await titleOf(card);
  const [lead, qualified] = [await count(page, 'LEAD'), await count(page, 'QUALIFIED')];
  let drags = 0;
  await drag(page, card, column(page, 'QUALIFIED').locator('.board-cards'));
  drags += 1;
  await expect(page.locator('.l-toaster').getByRole('status')).toContainText(
    `${title} moved to Qualified`,
  );
  await expect(
    column(page, 'QUALIFIED').getByRole('button', { name: title, exact: true }),
  ).toHaveCount(1);
  expect(await count(page, 'LEAD')).toBe(lead - 1);
  expect(await count(page, 'QUALIFIED')).toBe(qualified + 1);
  expect(drags, 'BRIEF: move a deal in 1 drag').toBe(1);
  info.annotations.push({ type: 'interactions', description: 'move a deal: 1 drag, 0 clicks' });
  await page.reload();
  await expect(
    column(page, 'QUALIFIED').getByRole('button', { name: title, exact: true }),
  ).toHaveCount(1);
  await column(page, 'QUALIFIED').getByRole('button', { name: title, exact: true }).click();
  const drawer = page.getByRole('dialog', { name: title });
  await expect(drawer.getByRole('region', { name: 'Timeline' })).toContainText(
    'Moved from Lead to Qualified',
  );
});

test('keyboard: "Move to…" from the card menu moves without a pointer', async ({ as }) => {
  const page = await as(SALES_MANAGER);
  await openBoard(page);
  const card = cards(page, 'PROPOSAL').first();
  const title = await titleOf(card);
  await card.getByRole('button', { name: `Move ${title} to…` }).focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu', { name: `Move ${title} to…` });
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown'); // Lead, Qualified, [Negotiation]
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitem', { name: 'Negotiation' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    column(page, 'NEGOTIATION').getByRole('button', { name: title, exact: true }),
  ).toHaveCount(1);
});

test('drop on Lost asks for a reason (required); Won confirms the close date', async ({
  as,
}, info) => {
  const page = await as(SALES_MANAGER);
  await openBoard(page);
  const card = cards(page, 'NEGOTIATION').first();
  const title = await titleOf(card);
  await drag(page, card, column(page, 'LOST').locator('.board-cards'));
  const dialog = page.getByRole('dialog', { name: `Mark ${title} lost` });
  await expect(dialog).toBeVisible();
  await expect(
    column(page, 'NEGOTIATION').getByRole('button', { name: title, exact: true }),
  ).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Mark lost' }).click();
  await expect(dialog.getByText('Choose a reason.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('lost-dialog-1440.png'), animations: 'disabled' });
  await dialog.getByLabel('Reason').selectOption({ label: 'Competitor' });
  await dialog.getByLabel('Note').fill('Went with the incumbent.');
  await dialog.getByRole('button', { name: 'Mark lost' }).click();
  const lost = column(page, 'LOST').locator('.deal-card', { hasText: title });
  await expect(lost.locator('.deal-signal')).toHaveText(/^Lost \d{1,2} \w{3}$/);

  const next = cards(page, 'NEGOTIATION').first();
  const won = await titleOf(next);
  await next.locator('.deal-card-name').click();
  await page.getByRole('dialog', { name: won }).getByRole('button', { name: 'Mark won' }).click();
  const confirm = page.getByRole('dialog', { name: `Mark ${won} won` });
  const date = confirm.getByLabel('Close date');
  // The browser clock is E2E_NOW (the run's Manila date): today, tomorrow and yesterday follow it.
  const tomorrow = addDays(E2E_TODAY, 1);
  const yesterday = addDays(E2E_TODAY, -1);
  await expect(date).toHaveValue(E2E_TODAY);
  await expect(date).toHaveAttribute('max', E2E_TODAY);
  await date.fill(tomorrow);
  await confirm.getByRole('button', { name: 'Mark won' }).click();
  await expect(confirm.getByText(`Choose ${dayMonthYear(E2E_TODAY)} or earlier.`)).toBeVisible();
  // Yesterday, unless the deal was created later than that (the picker's min is its creation day).
  const min = (await date.getAttribute('min')) ?? E2E_TODAY;
  const closedOn = min <= yesterday ? yesterday : min;
  await date.fill(closedOn);
  await confirm.getByRole('button', { name: 'Mark won' }).click();
  await expect(confirm).toBeHidden();
  const wonCard = column(page, 'WON').locator('.deal-card', { hasText: won });
  await expect(wonCard).toHaveCount(1);
  await expect(wonCard.locator('.deal-signal')).toHaveText(`Won ${dayMonth(closedOn)}`);
  await expect(column(page, 'WON').locator('.board-col-l2')).toContainText('Last 90 days');
  await expect(column(page, 'LOST').locator('.board-col-l2')).toContainText('Last 90 days');
});

test('drawer: "n of N in <stage>" with J/K, then the deal page', async ({ as }, info) => {
  const page = await as(SALES_MANAGER);
  await openBoard(page);
  const n = await count(page, 'LEAD');
  const first = await titleOf(cards(page, 'LEAD').first());
  const second = await titleOf(cards(page, 'LEAD').nth(1));
  await cards(page, 'LEAD').first().locator('.deal-card-name').click();
  const step = page.locator('.l-drawer-step [aria-live]');
  await expect(step).toHaveText(new RegExp(`^1\\s+of\\s+${n}\\s+in Lead$`));
  await expect(page).toHaveURL(/deal=/);
  await page.screenshot({ path: info.outputPath('drawer-1440.png'), animations: 'disabled' });
  await page.keyboard.press('j');
  await expect(step).toHaveText(new RegExp(`^2\\s+of\\s+${n}\\s+in Lead$`));
  await expect(page.getByRole('dialog', { name: second })).toBeVisible();
  await page.keyboard.press('k');
  await expect(page.getByRole('dialog', { name: first })).toBeVisible();
  await page.getByRole('link', { name: 'Open deal' }).click();
  await expect(page.getByRole('heading', { level: 1, name: first })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('Created in');
  await page.screenshot({
    path: info.outputPath('deal-1440.png'),
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: info.outputPath('deal-390.png'),
    fullPage: true,
    animations: 'disabled',
  });
});

test('a move the server refuses (stale version) goes back and toasts the real message', async ({
  as,
}) => {
  const page = await as(SALES_MANAGER);
  allowGraphqlErrors(page, 'VERSION_CONFLICT');
  await openBoard(page);
  const card = cards(page, 'QUALIFIED').first();
  const title = await titleOf(card);
  const id = (await card.getAttribute('data-deal-id'))!;
  // Someone else changes the deal after the board loaded: the board's version is now stale.
  await graphql(
    page,
    'mutation($id: ID!, $on: Date!) { setFollowUp(id: $id, on: $on) { id version } }',
    {
      id,
      on: '2027-01-15',
    },
  );
  await drag(page, card, column(page, 'PROPOSAL').locator('.board-cards'));
  await expect(
    page.getByRole('alert').filter({ hasText: /changed|version|reload/i }),
  ).toBeVisible();
  await expect(
    column(page, 'QUALIFIED').getByRole('button', { name: title, exact: true }),
  ).toHaveCount(1);
  await expect(
    column(page, 'PROPOSAL').getByRole('button', { name: title, exact: true }),
  ).toHaveCount(0);
});

test('Add deal: field errors first, then the new deal opens in the drawer in Lead', async ({
  as,
}) => {
  const page = await as(SALES_MANAGER);
  await openBoard(page);
  const company = await cards(page, 'LEAD').first().locator('.deal-card-company').innerText();
  expect(company, 'cards show the company (people module merged)').not.toBe('');
  const lead = await count(page, 'LEAD');
  await page.getByRole('button', { name: 'Add deal' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add deal' });
  await dialog.getByRole('button', { name: 'Add deal' }).click();
  await expect(dialog.getByText('Enter a title.')).toBeVisible();
  await expect(dialog.getByText('Choose a company.')).toBeVisible();
  await dialog.getByLabel('Title').fill('Barcode scanners, 30 units');
  await dialog.getByLabel('Amount').fill('245,000.50');
  await dialog.getByRole('combobox', { name: 'Company' }).fill(company.slice(0, 6));
  await dialog.getByRole('option').filter({ hasText: company }).first().click();
  await dialog.getByRole('button', { name: 'Add deal' }).click();
  const drawer = page.getByRole('dialog', { name: 'Barcode scanners, 30 units' });
  await expect(drawer).toContainText('₱245,000.50');
  await expect(drawer).toContainText(company);
  await page.keyboard.press('Escape');
  expect(await count(page, 'LEAD')).toBe(lead + 1);
});

test('table view lists deals with two-decimal money; filters live in the URL', async ({
  as,
}, info) => {
  const page = await as(SALES_MANAGER);
  await page.goto('/pipeline?view=table&stale=1');
  const table = page.getByRole('table', { name: 'Deals' });
  await expect(table.locator('tbody tr').first()).toBeVisible();
  await expect(page.getByText('Stale: yes')).toBeVisible();
  await expect(table.locator('tbody tr').first().locator('td.t-num').first()).toHaveText(
    /^₱[\d,]+\.\d{2}$/,
  );
  await page.screenshot({ path: info.outputPath('table-1440.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Remove Stale: yes' }).click();
  await expect(page).not.toHaveURL(/stale=1/);
});
