import type { Page } from '@playwright/test';

import { REGULAR_ADMIN, SUPER_ADMIN } from './support/accounts';
import { expect, test } from './support/test';

// Live: every admin action leaves exactly one audit row (w5-live D1), and the Audit page names
// every event in words, refusals included (D2): no raw '<module>.<verb>' key in the Event column.
interface Reply<T> {
  data?: T;
  errors?: { extensions?: { code?: string } }[];
}

/** A GraphQL call with the signed-in page's cookies (not a page response: no errors[] check). */
async function call<T>(page: Page, query: string, variables: Record<string, unknown> = {}) {
  const res = await page.request.post('/graphql', {
    headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
    data: { query, variables },
  });
  return (await res.json()) as Reply<T>;
}
async function ok<T>(page: Page, query: string, variables: Record<string, unknown> = {}) {
  const reply = await call<T>(page, query, variables);
  expect(reply.errors ?? [], query.slice(0, 40)).toEqual([]);
  return reply.data as T;
}
const codeOf = (reply: Reply<unknown>) => reply.errors?.[0]?.extensions?.code;

const SET_STATUS = `mutation ($id: ID!, $status: AccountStatus!, $reason: String!) {
  setAccountStatus(id: $id, status: $status, reason: $reason) { id } }`;
const EVENTS = `query ($filter: AuditFilter) {
  auditEvents(filter: $filter, pageSize: 50) { items { action targetId } } }`;

test('each admin action is one audit row, and the Audit page names every event', async ({ as }) => {
  const regular = await as(REGULAR_ADMIN);
  const admin = await as(SUPER_ADMIN);
  const me = await ok<{ me: { id: string } }>(admin, '{ me { id } }');

  // Two refusals: no audit:read (PERMISSION), and the rank rule on a Super Admin (RANK).
  expect(codeOf(await call(regular, EVENTS))).toBe('FORBIDDEN');
  const reason = 'Pagsubok ng ranggo';
  const rank = await call(regular, SET_STATUS, { id: me.me.id, status: 'DISABLED', reason });
  expect(codeOf(rank)).toBe('FORBIDDEN');

  const email = `audit.${Date.now().toString(36)}@crm.local`;
  const created = await ok<{ createAccount: { account: { id: string } } }>(
    admin,
    `mutation ($input: CreateAccountInput!) {
      createAccount(input: $input) { account { id } } }`,
    { input: { email, name: { given: 'Lorna', family: 'Dizon' }, roleKey: 'VIEWER' } },
  );
  const id = created.createAccount.account.id;
  await ok(admin, SET_STATUS, { id, status: 'DISABLED', reason: 'Naka-leave' });
  await ok(admin, SET_STATUS, { id, status: 'ACTIVE', reason: 'Bumalik na' });
  await ok(admin, 'mutation ($id: ID!) { unlockAccount(id: $id) { id } }', { id });
  await ok(admin, 'mutation ($id: ID!) { resetTotp(id: $id, reason: "Bagong telepono") { id } }', {
    id,
  });
  await ok(admin, 'mutation ($id: ID!) { changeAccountRole(id: $id, roleKey: MARKETING) { id } }', {
    id,
  });

  const account = await ok<{ auditEvents: { items: { action: string; targetId: string }[] } }>(
    admin,
    EVENTS,
    { filter: { category: 'ACCOUNT' } },
  );
  expect(account.auditEvents.items.filter((e) => e.targetId === id).map((e) => e.action)).toEqual([
    'users.change-role',
    'users.reset-totp',
    'users.unlock',
    'users.set-status',
    'users.set-status',
    'users.create',
  ]);

  await admin.goto('/admin/audit');
  const table = admin.getByRole('table', { name: 'Audit events' });
  const events = table.locator('tbody tr td:first-child');
  await expect(events.first()).toHaveText('Role changed');
  await expect(events.nth(7)).toBeVisible();
  expect((await events.allInnerTexts()).slice(0, 8).map((text) => text.trim())).toEqual([
    'Role changed',
    'Authenticator reset',
    'Account unlocked',
    'Account status changed',
    'Account status changed',
    'Account created',
    'Refused: rank rule',
    'Refused: no permission',
  ]);
  // Outcome is the sixth column: the chip, then the reason (spaced by CSS, not text).
  const outcome = (row: number) => table.locator('tbody tr').nth(row).locator('td').nth(5);
  await expect(outcome(6)).toHaveText(/^Denied\s*Rank$/);
  await expect(outcome(7)).toHaveText(/^Denied\s*No permission$/);
  for (const text of await events.allInnerTexts()) {
    expect(text.trim(), 'Event column shows a label, not a key').not.toMatch(/^[a-z]+\.[a-z-]+$/);
  }
});
