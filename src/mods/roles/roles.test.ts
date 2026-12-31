import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { keysOf, roleHolds, ROLE_KEYS, scopeOf } from '@/lib/authz/table';

import { homeFor } from './home';
import { assignableRoles, canActOn, roleHasTeam, roleKind, roleLabel, roleOptions } from './labels';

interface ContractRole {
  key: string;
  label: string;
  home: string;
}
const contract = JSON.parse(readFileSync('contract/permissions.json', 'utf8')) as {
  roles: ContractRole[];
};

describe('roles (from contract/permissions.json)', () => {
  it('names the eight roles in two kinds, labels from the table', () => {
    expect(ROLE_KEYS).toEqual(contract.roles.map((r) => r.key));
    expect(ROLE_KEYS.map(roleLabel)).toEqual(contract.roles.map((r) => r.label));
    expect(ROLE_KEYS.filter((k) => roleKind(k) === 'ADMIN')).toEqual([
      'SUPER_ADMIN',
      'REGULAR_ADMIN',
      'SUPPORT_ADMIN',
    ]);
    expect(ROLE_KEYS.filter(roleHasTeam)).toEqual(['SALES_MANAGER', 'SALES_REP']);
    expect(roleOptions(['VIEWER'])).toEqual([{ value: 'VIEWER', label: 'Viewer' }]);
  });

  it('the typed home of every role equals its home in the contract', () => {
    for (const role of contract.roles) {
      expect([role.key, homeFor({ roleKey: role.key as never })]).toEqual([role.key, role.home]);
    }
  });

  it('scopes follow plan C section 4 (spot rows)', () => {
    expect(scopeOf('SALES_REP', 'deals:read')).toBe('O');
    expect(scopeOf('SALES_MANAGER', 'contacts:write')).toBe('T');
    expect(scopeOf('SUPPORT_AGENT', 'tickets:write')).toBe('A');
    expect(scopeOf('SALES_REP', 'tickets:read')).toBeNull();
    expect(roleHolds('VIEWER', 'ai:use')).toBe(false);
    expect(roleHolds('SUPPORT_ADMIN', 'users:unlock')).toBe(true);
    expect(roleHolds('SUPPORT_ADMIN', 'contacts:write')).toBe(false);
    expect(keysOf('SUPER_ADMIN')).toContain('security:manage');
    expect(keysOf('REGULAR_ADMIN')).not.toContain('security:manage');
    expect(roleHolds(null, 'contacts:read')).toBe(false);
  });

  it('rank rule: strictly lower rank, Super Admin also on equal rank (graft 3)', () => {
    expect(canActOn('SUPER_ADMIN', 'SUPER_ADMIN')).toBe(true);
    expect(canActOn('REGULAR_ADMIN', 'REGULAR_ADMIN')).toBe(false);
    expect(canActOn('REGULAR_ADMIN', 'SUPER_ADMIN')).toBe(false);
    expect(canActOn('REGULAR_ADMIN', 'SUPPORT_ADMIN')).toBe(true);
    expect(canActOn('SUPPORT_ADMIN', 'REGULAR_ADMIN')).toBe(false);
    expect(canActOn('SUPPORT_ADMIN', 'SALES_REP')).toBe(true);
    expect(canActOn('SALES_MANAGER', 'SALES_REP')).toBe(false);
    expect(assignableRoles('REGULAR_ADMIN')).toEqual([
      'SUPPORT_ADMIN',
      'SALES_MANAGER',
      'SALES_REP',
      'MARKETING',
      'SUPPORT_AGENT',
      'VIEWER',
    ]);
    expect(assignableRoles('SUPER_ADMIN')).toEqual(ROLE_KEYS);
    expect(assignableRoles('VIEWER')).toEqual([]);
  });
});
