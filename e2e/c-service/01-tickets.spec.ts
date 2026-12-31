import { REGULAR_ADMIN, SUPPORT_AGENT, SUPER_ADMIN, VIEWER } from '../support/accounts';
import { spendAuth } from '../support/authBudget';
import { allowGraphqlErrors } from '../support/graphql';
import { expect, test } from '../support/test';
import { clickCounter, graphqlIn, shoot } from './support';

// Live: the agent's queue, a reply that answers the SLA, an internal note, close with confirm,
// the CSAT link from the outbox, the public rating page (single use) and the closed view.
test('agent answers and closes a ticket; the requester rates it once', async ({
  as,
  visitor,
}, info) => {
  const agent = await as(SUPPORT_AGENT);
  const clicks = clickCounter();
  await agent.goto('/tickets');
  await expect(agent.getByRole('heading', { level: 1, name: 'Tickets' })).toBeVisible();
  await expect(agent.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
  await expect(agent.locator('.l-heading-facts')).toContainText(
    /\d+ tickets? · \d+ breached · \d+ at risk/,
  );
  await shoot(agent, info, 'tickets-queue');

  await agent.getByLabel('Status').selectOption('NEW');
  const row = agent.locator('tbody tr').first();
  await expect(row).toContainText('New');
  const subject = (await row.locator('td').first().textContent())!.trim();
  await clicks.click(row.locator('td').first().getByRole('link'));
  await expect(agent.getByRole('heading', { level: 1, name: subject })).toBeVisible();
  await expect(agent.locator('[data-sla]')).toHaveText(/On track|At risk|Breached/);

  await clicks.click(agent.getByRole('tab', { name: 'Internal note' }));
  await agent
    .getByRole('textbox', { name: 'Internal note', exact: true })
    .fill('Checked the release notes; matches the 4.12 issue.');
  await clicks.click(agent.getByRole('button', { name: 'Add note' }));
  await expect(agent.locator('[data-kind="Internal note"]').last()).toContainText('4.12 issue');

  await clicks.click(agent.getByRole('tab', { name: 'Reply' }));
  await agent
    .getByRole('textbox', { name: 'Reply', exact: true })
    .fill('Salamat po. We rolled the terminals back to 4.11.3.');
  await clicks.click(agent.getByRole('button', { name: 'Send reply' }));
  await expect(agent.locator('[data-kind="Reply"]').last()).toContainText('4.11.3');
  await expect(agent.locator('[data-sla]')).toHaveText(/Met|Breached/);
  await expect(agent.locator('.l-datarows').first()).toContainText('Open');
  // Without a key the AI buttons say which action is off; the visible text is the whole name.
  for (const name of ['Draft unavailable', 'Summary unavailable']) {
    const button = agent.getByRole('button', { name, exact: true });
    await expect(button).toBeDisabled();
    await expect(button).toHaveText(name);
    await expect(button).not.toHaveAttribute('aria-label');
  }
  await shoot(agent, info, 'ticket-open');

  await clicks.click(agent.getByRole('button', { name: 'Close ticket' }));
  const dialog = agent.getByRole('dialog');
  await expect(dialog).toContainText(subject);
  await clicks.click(dialog.getByRole('button', { name: 'Close ticket' }));
  await expect(agent.getByRole('heading', { name: 'Satisfaction' })).toBeVisible();
  await expect(agent.getByText('No rating yet')).toBeVisible();
  await expect(agent.getByRole('button', { name: 'Send reply' })).toHaveCount(0);
  const ticketId = agent.url().split('/').pop()!;
  console.log(`c-service clicks: queue row to closed ticket with note + reply = ${clicks.count}`);

  const admin = await as(SUPER_ADMIN);
  const outbox = await graphqlIn<{ outbox: { items: { bodyText: string }[] } }>(
    admin,
    'query CsatLink($id: ID!) { outbox(source: { kind: CSAT, id: $id }) { items { bodyText } } }',
    { id: ticketId },
  );
  const token = /\/csat\/([A-Za-z0-9_-]+)/.exec(outbox.outbox.items[0]?.bodyText ?? '')?.[1];
  expect(token, 'CSAT link in the outbox').toBeTruthy();

  // csatRequest / submitCsat share the per-address sign-in bucket (@limit AUTH): budget each call.
  const requester = await visitor();
  await spendAuth();
  await requester.goto(`/csat/${token}`);
  await expect(requester.getByRole('heading', { name: 'Rate your support' })).toBeVisible();
  await expect(requester.locator('.l-datarows')).toContainText(subject);
  await requester.locator('.tk-score-pick label', { hasText: '4' }).click();
  await expect(requester.getByRole('radio', { name: '4' })).toBeChecked();
  await requester.getByLabel('Comment').fill('Mabilis at malinaw.');
  await shoot(requester, info, 'csat');
  await spendAuth();
  await requester.getByRole('button', { name: 'Send rating' }).click();
  await expect(requester.getByRole('heading', { name: 'Rating sent' })).toBeVisible();
  allowGraphqlErrors(requester, 'CSAT_ALREADY_SUBMITTED', 'CSAT_TOKEN_INVALID');
  await spendAuth();
  await requester.reload();
  await expect(requester.getByRole('heading', { name: 'Rating already sent' })).toBeVisible();
  await spendAuth();
  await requester.goto('/csat/not-a-real-token');
  await expect(requester.getByRole('heading', { name: 'Link not valid' })).toBeVisible();

  await agent.reload();
  await expect(agent.getByText('CSAT received')).toBeVisible();
  await expect(agent.getByRole('img', { name: 'Score 4 of 5' })).toBeVisible();
  await expect(agent.getByText('Mabilis at malinaw.')).toBeVisible();
  await shoot(agent, info, 'ticket-closed');
});

test('admin opens a ticket for a contact and assigns it; a viewer only reads', async ({
  as,
}, info) => {
  const admin = await as(REGULAR_ADMIN);
  const { contacts } = await graphqlIn<{
    contacts: { items: { name: { family: string; display: string } }[] };
  }>(admin, 'query OneContact { contacts(first: 1) { items { name { family display } } } }');
  const contact = contacts.items[0]!;
  await admin.goto('/tickets');
  await admin.getByRole('button', { name: 'New ticket' }).click();
  const dialog = admin.getByRole('dialog', { name: 'New ticket' });
  await dialog.getByRole('combobox', { name: 'Requester' }).fill(contact.name.family);
  await dialog
    .getByRole('option', { name: new RegExp(contact.name.display) })
    .first()
    .click();
  await dialog.getByLabel('Subject').fill('Receipt printer offline at Lipa branch');
  await dialog
    .getByLabel('Description')
    .fill('Printer shows E-07 after the power outage this morning.');
  await dialog.getByLabel('Priority').selectOption('HIGH');
  await dialog.getByRole('button', { name: 'Open ticket' }).click();
  await expect(admin).toHaveURL(/\/tickets\/[a-f0-9]{24}$/);
  await expect(
    admin.getByRole('heading', { level: 1, name: 'Receipt printer offline at Lipa branch' }),
  ).toBeVisible();
  await expect(admin.locator('.l-heading-facts')).toContainText('Priority High');

  await admin.getByRole('button', { name: 'Assign' }).click();
  const assign = admin.getByRole('dialog');
  const select = assign.getByLabel('Assignee');
  await expect(select.locator('option:not([disabled])').nth(1)).toBeAttached();
  const options = (await select.locator('option:not([disabled])').allTextContents()).map((o) =>
    o.trim(),
  );
  const facts = (await admin.locator('.l-heading-facts').textContent()) ?? '';
  const target = options.find((name) => !facts.includes(`Assigned ${name}`));
  expect(target, 'another active agent to assign to').toBeTruthy();
  await select.selectOption({ label: target! });
  await assign.getByRole('button', { name: 'Assign' }).click();
  await expect(admin.locator('.l-heading-facts')).toContainText(`Assigned ${target}`);
  await expect(admin.getByText(`Assigned to ${target}`)).toBeVisible();

  const viewer = await as(VIEWER);
  await viewer.goto(admin.url().replace(/^https?:\/\/[^/]+/, ''));
  await expect(
    viewer.getByRole('heading', { level: 1, name: 'Receipt printer offline at Lipa branch' }),
  ).toBeVisible();
  await expect(viewer.getByRole('button', { name: /Send reply|Close ticket|Assign/ })).toHaveCount(
    0,
  );
  await viewer.goto('/tickets');
  await expect(viewer.getByRole('button', { name: 'New ticket' })).toHaveCount(0);
  await expect(viewer.getByRole('tab', { name: 'Mine' })).toHaveCount(0);
  await shoot(viewer, info, 'tickets-viewer');
});
