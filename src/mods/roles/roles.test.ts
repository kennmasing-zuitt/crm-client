import { describe, expect, it } from 'vitest';

import { holds } from './can';
import { homeFor } from './home';
import { HOME_PAGES } from './homePages';
import {
  assistNeedsSuperKey,
  manageKeyFor,
  ROLE_KEYS,
  roleKind,
  roleLabel,
  roleOptions,
} from './labels';

describe('roles', () => {
  it('names the eight roles in two kinds', () => {
    expect(ROLE_KEYS).toEqual([
      'SUPER_ADMIN',
      'REGULAR_ADMIN',
      'SUPPORT_ADMIN',
      'SALES_MANAGER',
      'SALES_REP',
      'MARKETING',
      'SUPPORT_AGENT',
      'VIEWER',
    ]);
    expect(roleLabel('SUPPORT_ADMIN')).toBe('Support Admin');
    expect(roleKind('SALES_REP')).toBe('USER');
    expect(ROLE_KEYS.filter((key) => roleKind(key) === 'ADMIN')).toHaveLength(3);
    expect(roleOptions(['SALES_REP', 'VIEWER'])).toEqual([
      { value: 'SALES_REP', label: 'Sales Rep' },
      { value: 'VIEWER', label: 'Viewer' },
    ]);
  });

  it('sends each role to its first page', () => {
    expect(ROLE_KEYS.map((roleKey) => homeFor({ roleKey }))).toEqual([
      '/admin/accounts',
      '/admin/accounts',
      '/admin/accounts',
      '/pipeline',
      '/pipeline',
      '/campaigns',
      '/tickets',
      '/overview',
    ]);
  });

  it("every user-kind home is a home page, and every home page is some role's home", () => {
    const pages = HOME_PAGES.map((page) => page.to);
    const userHomes = ROLE_KEYS.filter((key) => roleKind(key) === 'USER').map((roleKey) =>
      homeFor({ roleKey }),
    );
    expect(userHomes.every((home) => pages.includes(home))).toBe(true);
    expect(pages.every((page) => userHomes.includes(page))).toBe(true);
  });

  it('protects only Super Admin accounts', () => {
    expect(manageKeyFor('SUPER_ADMIN')).toBe('users:manage-super-admins');
    expect(ROLE_KEYS.filter((key) => manageKeyFor(key) === 'users:manage')).toHaveLength(7);
    expect(ROLE_KEYS.filter(assistNeedsSuperKey)).toEqual(['SUPER_ADMIN']);
  });

  it('checks a permission key against the list', () => {
    expect(holds(['users:read'], 'users:read')).toBe(true);
    expect(holds(['users:read'], 'users:manage')).toBe(false);
    expect(holds(undefined, 'users:read')).toBe(false);
  });
});
