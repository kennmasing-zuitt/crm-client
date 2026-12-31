import { describe, expect, it } from 'vitest';

import { roleHolds, ROLE_KEYS, type RoleKey } from '@/lib/authz/table';

import { NAV, navFor, SECTIONS } from './nav';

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
    'Tickets',
    'Segments',
    'Campaigns',
    'Outbox',
    'Forecast',
    'Reports',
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
    'Tickets',
    'Segments',
    'Campaigns',
    'Outbox',
    'Forecast',
    'Reports',
    'Accounts',
    'Routing',
  ],
  SUPPORT_ADMIN: [
    'My day',
    'Tasks',
    'Contacts',
    'Companies',
    'Pipeline',
    'Tickets',
    'Segments',
    'Campaigns',
    'Outbox',
    'Forecast',
    'Reports',
    'Accounts',
  ],
  SALES_MANAGER: ['My day', 'Tasks', 'Contacts', 'Companies', 'Pipeline', 'Forecast', 'Reports'],
  SALES_REP: ['My day', 'Tasks', 'Contacts', 'Companies', 'Pipeline', 'Forecast'],
  MARKETING: ['Contacts', 'Companies', 'Segments', 'Campaigns', 'Outbox', 'Reports'],
  SUPPORT_AGENT: ['My day', 'Tasks', 'Contacts', 'Companies', 'Tickets', 'Reports'],
  VIEWER: [
    'My day',
    'Tasks',
    'Contacts',
    'Companies',
    'Pipeline',
    'Tickets',
    'Segments',
    'Campaigns',
    'Forecast',
    'Reports',
  ],
};

const labelsFor = (roleKey: RoleKey) =>
  navFor((key) => roleHolds(roleKey, key)).flatMap((group) => group.entries.map((e) => e.label));

describe('navFor (permission table x module nav files)', () => {
  it.each(ROLE_KEYS)('%s sees exactly its entries, in order', (roleKey) => {
    expect(labelsFor(roleKey)).toEqual(EXPECTED[roleKey]);
  });

  it('draws the a1 blocks: unlabelled work, then Marketing, Insights, Admin; empty ones left out', () => {
    const groups = navFor((key) => roleHolds('MARKETING', key));
    expect(groups.map((g) => g.label)).toEqual([null, 'Marketing', 'Insights']);
    const all = navFor((key) => roleHolds('SUPER_ADMIN', key));
    expect(all.map((g) => g.label)).toEqual([null, 'Marketing', 'Insights', 'Admin']);
    expect(all[2]?.entries.map((e) => e.label)).toEqual(['Forecast', 'Reports']);
    const admin = navFor((key) => roleHolds('SUPER_ADMIN', key)).at(-1);
    expect(admin?.label).toBe('Admin');
    expect(admin?.entries.map((e) => e.to)).toEqual([
      '/admin/accounts',
      '/admin/routing',
      '/admin/security',
      '/admin/audit',
    ]);
  });

  it('counts only actionable work: My day and Tickets carry a count, no other entry does', () => {
    expect(NAV.filter((e) => e.count).map((e) => e.to)).toEqual(['/today', '/tickets']);
  });

  it('the Tickets count is for queue agents only (reply but not assign, from the table)', async () => {
    const tickets = NAV.find((e) => e.to === '/tickets')!;
    for (const roleKey of ROLE_KEYS) {
      const agent = roleHolds(roleKey, 'tickets:write') && !roleHolds(roleKey, 'tickets:assign');
      if (agent) continue;
      await expect(tickets.count!((key) => roleHolds(roleKey, key))).resolves.toBeNull();
    }
  });

  it('nobody holding no key sees anything', () => {
    expect(navFor(() => false)).toEqual([]);
  });

  it('every module section belongs to exactly one nav block', () => {
    for (const entry of NAV) {
      expect(
        SECTIONS.filter((s) => s.holds.includes(entry.section)),
        entry.to,
      ).toHaveLength(1);
    }
  });

  it('every entry is frozen in the registry and listed once', () => {
    expect(Object.isFrozen(NAV)).toBe(true);
    const tos = NAV.map((entry) => entry.to);
    expect(new Set(tos).size).toBe(tos.length);
  });
});
