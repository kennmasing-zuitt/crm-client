import { createMemoryHistory, createRouter } from 'vue-router';

import { CRM, type CrmProvides } from '@/components/crm';
import type { RoleKey } from '@/lib/authz/table';
import { setTransport } from '@/lib/http/client';
import { createMockPost } from '@/lib/http/mockLink';
import { setSession, type Me } from '@/mods/auth/public';

import { ticketsMocks } from '../tickets.mocks';

// Unit-test wiring: the contract mock link with this module's mocks, a signed-in role, and the
// router + CRM provider the components expect.
export function useMocks(): void {
  setTransport(createMockPost({ tickets: ticketsMocks }));
}

export function signInAs(roleKey: RoleKey, local: string): void {
  sessionStorage.setItem(
    'crm-mock-session',
    JSON.stringify({ email: `${local}@crm.local`, stage: 'FULL' }),
  );
  const name = {
    given: 'Test',
    middle: null,
    family: local,
    suffix: null,
    display: `Test ${local}`,
  };
  const me = {
    id: `mock-${local}@crm.local`,
    email: `${local}@crm.local`,
    name,
    roleKey,
    roleLabel: roleKey,
    permissions: [],
    lastSignInAt: null,
  };
  setSession({ stage: 'FULL', me: me as unknown as Me });
}

export function plugins() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }],
  });
  const crm: CrmProvides = {
    can: () => true,
    panels: [],
    searchRecords: async () => [],
    loadOwners: async () => [],
  };
  return { global: { plugins: [router], provide: { [CRM as symbol]: crm } } };
}

/** Lets pending promises and Vue updates settle. */
export const settle = async (rounds = 4) => {
  for (let i = 0; i < rounds; i++) await new Promise((r) => setTimeout(r, 0));
};
