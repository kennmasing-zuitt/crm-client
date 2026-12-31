import { MARKETING, VIEWER } from '../support/accounts';
import { allowGraphqlErrors } from '../support/graphql';
import { expect, test } from '../support/test';
import { graphqlIn, shoot } from './support';

// Live: Marketing builds an AND/OR segment with a live preview that matches the server, saves it,
// writes a campaign to it and sends it after a confirm with the count; the segment is then in use.
const stamp = Date.now().toString(36);
const SEGMENT = `Customers and prospects ${stamp}`;
const CAMPAIGN = `Year-end thank you ${stamp}`;

test('marketing builds a segment, then sends a campaign to it', async ({ as }, info) => {
  const page = await as(MARKETING);
  await page.goto('/segments');
  await expect(page.getByRole('heading', { level: 1, name: 'Segments' })).toBeVisible();
  await shoot(page, info, 'segments-list');
  await page.getByRole('button', { name: 'New segment' }).click();
  await expect(page).toHaveURL(/\/segments\/new$/);
  await page.getByLabel('Name').fill(SEGMENT);
  await page.getByLabel('Condition 1 field', { exact: true }).selectOption('LIFECYCLE');
  await page.getByLabel('Condition 1 operator', { exact: true }).selectOption('NEQ');
  await page.getByLabel('Condition 1 value', { exact: true }).selectOption('CHURNED');
  await page.getByRole('button', { name: 'Add group' }).click();
  await page.getByLabel('Group 1 condition 1 field', { exact: true }).selectOption('LIFECYCLE');
  await page.getByLabel('Group 1 condition 1 operator', { exact: true }).selectOption('IN');
  const group = page.getByRole('region', { name: 'Group 1' });
  await group.getByRole('checkbox', { name: 'Customer' }).check();
  await group.getByRole('checkbox', { name: 'Prospect' }).check();

  const rule = {
    op: 'AND',
    conditions: [{ field: 'LIFECYCLE', op: 'NEQ', value: 'CHURNED' }],
    groups: [
      {
        op: 'OR',
        conditions: [{ field: 'LIFECYCLE', op: 'IN', values: ['CUSTOMER', 'PROSPECT'] }],
      },
    ],
  };
  const server = await graphqlIn<{ previewSegment: { count: number } }>(
    page,
    'query Check($rule: SegmentRuleInput!) { previewSegment(rule: $rule) { count } }',
    { rule },
  );
  expect(server.previewSegment.count).toBeGreaterThan(0);
  await expect(page.locator('[data-preview-count]')).toHaveText(
    server.previewSegment.count.toLocaleString('en-PH'),
  );
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/\/segments\/[a-f0-9]{24}$/);
  await expect(page.getByRole('heading', { level: 1, name: SEGMENT })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
  // One contacts figure on the page: the live Preview (the heading carries no stored count).
  await expect(page.locator('.l-heading-facts')).toContainText('2 conditions');
  await expect(page.locator('.l-heading-facts')).not.toContainText('contact');
  await shoot(page, info, 'segment-builder');
  const segmentUrl = new URL(page.url()).pathname;

  await page.goto('/campaigns');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await page.getByLabel('Name').fill(CAMPAIGN);
  await page.getByLabel('Segment').selectOption({ label: SEGMENT });
  await page.getByLabel('Subject').fill('Salamat sa isang taon');
  await page.getByLabel('Message').fill('Maraming salamat for a good year. See you in 2027.');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/\/campaigns\/[a-f0-9]{24}$/);
  await expect(page.locator('.l-heading-facts')).toContainText('Draft');
  await shoot(page, info, 'campaign-draft');

  await page.getByRole('button', { name: 'Send' }).click();
  const dialog = page.getByRole('dialog', { name: `Send ${CAMPAIGN}?` });
  await expect(dialog.locator('[data-recipient-count]')).toHaveText(
    server.previewSegment.count.toLocaleString('en-PH'),
  );
  await dialog.getByRole('button', { name: 'Send campaign' }).click();
  await expect(page.locator('.l-heading-facts')).toContainText(
    /Queued · Segment .+ · \d+ recipients/,
  );
  await expect(page.getByRole('button', { name: 'Send' })).toHaveCount(0);
  await expect(page.getByLabel('Subject')).toHaveCount(0);
  await shoot(page, info, 'campaign-queued');

  allowGraphqlErrors(page, 'SEGMENT_IN_USE');
  await page.goto(segmentUrl);
  await page.getByRole('button', { name: 'Delete' }).click();
  const confirm = page.getByRole('dialog', { name: `Delete ${SEGMENT}?` });
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(confirm.getByRole('alert')).not.toBeEmpty();
  await expect(page).toHaveURL(new RegExp(`${segmentUrl}$`));
});

test('a viewer reads segments and campaigns without edit controls', async ({ as }) => {
  const page = await as(VIEWER);
  await page.goto('/segments');
  await expect(page.getByRole('button', { name: 'New segment' })).toHaveCount(0);
  await page.locator('tbody tr').first().locator('a').click();
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
  await expect(page.getByLabel('Name')).toBeDisabled();
  await page.goto('/campaigns');
  await expect(page.getByRole('button', { name: 'New campaign' })).toHaveCount(0);
  await page.locator('tbody tr').first().locator('a').click();
  await expect(page.getByRole('button', { name: /Save|Send/ })).toHaveCount(0);
});
