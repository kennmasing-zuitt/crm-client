// @vitest-environment happy-dom
import { addMocksToSchema } from '@graphql-tools/mock';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { flushPromises, mount } from '@vue/test-utils';
import { graphql } from 'graphql';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, provide } from 'vue';
import { createMemoryHistory, createRouter, RouterView, type Router } from 'vue-router';

import { CRM } from '@/components/crm/keys';
import { CONTRACT_SDL } from '@/generated/sdl';
import { mockUserId } from '@/lib/registry/mockPeople';
import { setSession, type Me } from '@/mods/auth/public';
import { companiesRoutes } from '@/mods/companies/companies.routes';
import { contactsRoutes } from '@/mods/contacts/contacts.routes';
import { dealsRoutes } from '@/mods/deals/deals.routes';
import { useCan } from '@/mods/roles/public';
import { ticketsRoutes } from '@/mods/tickets/tickets.routes';

import { MOCKS } from './mocks';
import { PANELS } from './panels';

// Record pages wired across modules (DECISIONS 20), on the mock answers every module ships:
// the header's ?compose=<kind> opens the activities composer; a saved entry reloads the record
// and its timeline (onActivityLogged); the AI summary panel shows once per record page.
type Answer = (args: Record<string, unknown>) => unknown;
const ops: string[] = [];

beforeEach(() => {
  ops.length = 0;
  const resolvers: Record<
    string,
    Record<string, (r: unknown, a: Record<string, unknown>) => unknown>
  > = { Query: {}, Mutation: {} };
  for (const mocks of Object.values(MOCKS))
    for (const root of ['Query', 'Mutation'] as const)
      for (const [field, fn] of Object.entries(mocks[root] ?? {}))
        resolvers[root]![field] = (_r, args) => (fn as Answer)(args);
  const schema = addMocksToSchema({
    schema: makeExecutableSchema({ typeDefs: CONTRACT_SDL }),
    mocks: { DateTime: () => '2026-12-31T01:30:00.000Z', Date: () => '2026-12-31' },
    resolvers,
  });
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    const { query, variables } = JSON.parse(init.body) as {
      query: string;
      variables?: Record<string, unknown>;
    };
    ops.push(/(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? '?');
    const result = await graphql({ schema, source: query, variableValues: variables ?? {} });
    const errors = result.errors?.map((e) => ({
      message: e.message,
      extensions: { code: 'INTERNAL_ERROR', ...e.extensions },
    }));
    return new Response(JSON.stringify({ data: result.data ?? null, errors }), {
      headers: { 'content-type': 'application/json' },
    });
  });
  sessionStorage.setItem(
    'crm-mock-session',
    JSON.stringify({ email: 'manager@crm.local', stage: 'FULL' }),
  );
  setSession({
    stage: 'FULL',
    me: { id: mockUserId('manager'), roleKey: 'SALES_MANAGER', email: 'manager@crm.local' } as Me,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const Host = defineComponent({
  setup() {
    provide(CRM, {
      can: useCan(),
      panels: PANELS,
      searchRecords: async () => [],
      loadOwners: async () => [],
    });
    return () => h(RouterView);
  },
});

async function open(path: string): Promise<{ router: Router }> {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [...contactsRoutes, ...companiesRoutes, ...dealsRoutes, ...ticketsRoutes],
  });
  await router.push(path);
  mount(Host, { attachTo: document.body, global: { plugins: [router] } });
  for (let i = 0; i < 6; i++) await flushPromises();
  return { router };
}
const selectedTab = () =>
  document.querySelector('[data-panel="log"] [role=tab][aria-selected=true]')?.textContent?.trim();
const saveButton = () =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('[data-composer] button')).find(
    (b) => b.textContent?.trim() === 'Save',
  )!;

describe('record pages across modules', () => {
  it.each([
    ['/contacts/mock-ct-1', 'Contact'],
    ['/companies/mock-co-1', 'Company'],
    ['/deals/mock-deal-1', 'Deal'],
  ])(
    '%s: ?compose=email opens Email once; a saved entry reloads the record and timeline',
    async (path, op) => {
      const { router } = await open(`${path}?compose=email`);
      expect(selectedTab()).toBe('Email');
      expect(router.currentRoute.value.query.compose).toBeUndefined();
      const before = {
        record: ops.filter((o) => o === op).length,
        timeline: ops.filter((o) => o === 'Timeline').length,
      };
      const subject = document.querySelector<HTMLInputElement>(
        '[data-composer] [role=tabpanel] input',
      )!;
      subject.value = 'Price list for Q1';
      subject.dispatchEvent(new Event('input'));
      saveButton().click();
      for (let i = 0; i < 6; i++) await flushPromises();
      expect(ops).toContain('LogActivity');
      expect(ops.filter((o) => o === op).length).toBe(before.record + 1);
      expect(ops.filter((o) => o === 'Timeline').length).toBe(before.timeline + 1);
    },
  );

  it.each(['/contacts/mock-ct-1', '/companies/mock-co-1', '/deals/mock-deal-1'])(
    '%s: the header Log call opens the composer on Call, again after another tab',
    async (path) => {
      await open(path);
      const logCall = () =>
        Array.from(document.querySelectorAll<HTMLButtonElement>('.l-heading-actions button'))
          .find((b) => b.textContent?.trim() === 'Log call')!
          .click();
      logCall();
      for (let i = 0; i < 4; i++) await flushPromises();
      expect(selectedTab()).toBe('Call');
      document.querySelectorAll<HTMLElement>('[data-panel="log"] [role=tab]')[3]!.click();
      await flushPromises();
      expect(selectedTab()).not.toBe('Call');
      logCall();
      for (let i = 0; i < 4; i++) await flushPromises();
      expect(selectedTab()).toBe('Call');
    },
  );

  it.each([
    '/contacts/mock-ct-1',
    '/companies/mock-co-1',
    '/deals/mock-deal-1',
    '/tickets/mock-ticket-1',
  ])('%s shows the AI summary panel exactly once', async (path) => {
    setSession({
      stage: 'FULL',
      me: { id: mockUserId('super'), roleKey: 'SUPER_ADMIN', email: 'super@crm.local' } as Me,
    });
    await open(path);
    expect(document.querySelectorAll('[data-ai-summary]')).toHaveLength(1);
  });
});

describe('mock users: one id set across modules', () => {
  it('every record owner in the mock data is an assignable owner, so owner selects show a name', async () => {
    const owners = (MOCKS.users!.Query!.assignableOwners as Answer)({}) as { id: string }[];
    const ids = new Set(owners.map((o) => o.id));
    const contacts = (MOCKS.contacts!.Query!.contacts as Answer)({ first: 100 }) as {
      items: { owner: { id: string } }[];
    };
    const deals = (MOCKS.deals!.Query!.deals as Answer)({ first: 50 }) as {
      items: { owner: { id: string } }[];
    };
    for (const row of [...contacts.items, ...deals.items]) expect(ids).toContain(row.owner.id);
    expect(ids).toContain(mockUserId('manager'));
  });
});
