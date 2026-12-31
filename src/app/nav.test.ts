import { describe, expect, it } from 'vitest';

import { roleHolds, ROLE_KEYS, type RoleKey } from '@/lib/authz/table';

import { NAV, navFor } from './nav';

// The nav of each role, read from the ONE permission table (contract/permissions.json) and the
// module nav files. The expected lists are plan C section 4 read by hand: if the table or a nav
// entry changes, this fails and names the role.
const EXPECTED: Record<RoleKey, string[]> = {
  SUPER_ADMIN: [
    'My day',
    'Tasks',
    'Contacts',
    'Companies',
    'Pipeline',
    'Forecast',
    'Tickets',
    'Segments',
    'Campaigns',
    'Outbox',
    'Trends',
    'Accounts',
    'Routing',
    'Security',
    'Audit',
  ],
  REGULAR_ADMIN: [
    'My day',
    'Tasks',
    'Contacts',
    'Companies',
    'Pipeline',
    'Forecast',
    'Tickets',
    'Segments',
    'Campaigns',
    'Outbox',
    'Trends',
    'Accounts',
    'Routing',
  ],
  SUPPORT_ADMIN: [
    'My day',
    'Tasks',
    'Contacts',
    'Companies',
    'Pipeline',
    'Forecast',
    'Tickets',
    'Segments',
    'Campaigns',
    'Outbox',
    'Trends',
    'Accounts',
  ],
  SALES_MANAGER: ['My day', 'Tasks', 'Contacts', 'Companies', 'Pipeline', 'Forecast', 'Trends'],
  SALES_REP: ['My day', 'Tasks', 'Contacts', 'Companies', 'Pipeline', 'Forecast'],
  MARKETING: ['Contacts', 'Companies', 'Segments', 'Campaigns', 'Outbox', 'Trends'],
  SUPPORT_AGENT: ['My day', 'Tasks', 'Contacts', 'Companies', 'Tickets', 'Trends'],
  VIEWER: [
    'My day',
    'Tasks',
    'Contacts',
    'Companies',
    'Pipeline',
    'Forecast',
    'Tickets',
    'Segments',
    'Campaigns',
    'Trends',
  ],
};

const labelsFor = (roleKey: RoleKey) =>
  navFor((key) => roleHolds(roleKey, key)).flatMap((group) => group.entries.map((e) => e.label));

describe('navFor (permission table x module nav files)', () => {
  it.each(ROLE_KEYS)('%s sees exactly its entries, in order', (roleKey) => {
    expect(labelsFor(roleKey)).toEqual(EXPECTED[roleKey]);
  });

  it('groups entries under section labels and leaves empty sections out', () => {
    const groups = navFor((key) => roleHolds('MARKETING', key));
    expect(groups.map((g) => g.label)).toEqual(['Customers', 'Marketing', 'Reports']);
    const admin = navFor((key) => roleHolds('SUPER_ADMIN', key)).at(-1);
    expect(admin?.label).toBe('Admin');
    expect(admin?.entries.map((e) => e.to)).toEqual([
      '/admin/accounts',
      '/admin/routing',
      '/admin/security',
      '/admin/audit',
    ]);
  });

  it('nobody holding no key sees anything', () => {
    expect(navFor(() => false)).toEqual([]);
  });

  it('every entry is frozen in the registry and listed once', () => {
    expect(Object.isFrozen(NAV)).toBe(true);
    const tos = NAV.map((entry) => entry.to);
    expect(new Set(tos).size).toBe(tos.length);
  });
});
