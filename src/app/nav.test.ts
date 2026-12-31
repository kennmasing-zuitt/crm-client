import { describe, expect, it } from 'vitest';

import type { PermissionKey } from '@/lib/authz/permissions';

import { navFor } from './nav';

const labels = (home: string, ...keys: PermissionKey[]) =>
  navFor((key) => keys.includes(key), home).map((entry) => entry.label);

// Key sets as in crm-server src/mods/roles/roleMap.ts.
describe('navFor', () => {
  it('Super Admin: Accounts, Audit, Activity, Account', () => {
    const nav = labels(
      '/admin/accounts',
      'users:read',
      'users:manage',
      'users:manage-super-admins',
      'users:unlock',
      'users:reset-totp',
      'audit:read',
      'audit:read-security',
    );
    expect(nav).toEqual(['Accounts', 'Audit', 'Activity', 'Account']);
  });
  it('Regular Admin: Accounts, Activity, Account', () => {
    const nav = labels(
      '/admin/accounts',
      'users:read',
      'users:manage',
      'users:unlock',
      'users:reset-totp',
    );
    expect(nav).toEqual(['Accounts', 'Activity', 'Account']);
  });
  it('Support Admin: Accounts, Audit (sign-in and account events), Activity, Account', () => {
    const nav = labels(
      '/admin/accounts',
      'users:read',
      'users:unlock',
      'users:reset-totp',
      'audit:read-security',
    );
    expect(nav).toEqual(['Accounts', 'Audit', 'Activity', 'Account']);
  });
  it.each([
    ['/pipeline', 'Pipeline'],
    ['/campaigns', 'Campaigns'],
    ['/tickets', 'Tickets'],
    ['/overview', 'Overview'],
  ])('a user whose home is %s sees %s first and no other home page', (home, label) => {
    expect(labels(home)).toEqual([label, 'Activity', 'Account']);
  });
});
