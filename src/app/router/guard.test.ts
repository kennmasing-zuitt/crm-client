import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { roleHolds, ROLE_KEYS, type RoleKey } from '@/lib/authz/table';
import type { AuthState } from '@/mods/auth/public';
import { homeFor } from '@/mods/roles/public';

import { decide, toTarget, type Target } from './guard';
import { routes } from './routes';

const router = createRouter({ history: createMemoryHistory(), routes: [...routes] });
const at = (fullPath: string): Target => toTarget(router.resolve(fullPath));

function full(roleKey: RoleKey): AuthState {
  const name = {
    given: 'Maria',
    middle: null,
    family: 'Santos',
    suffix: null,
    display: 'Maria Santos',
  };
  const me = {
    id: `u-${roleKey}`,
    email: `${roleKey}@crm.local`,
    name,
    roleKey,
    roleLabel: roleKey,
    permissions: [],
    lastSignInAt: null,
  };
  return { stage: 'FULL', me };
}
const signedOut: AuthState = { stage: null, me: null };
const stage = (s: AuthState['stage']): AuthState => ({ stage: s, me: null });

// Every app page with a permission key, as the router registry defines it.
const guarded = router
  .getRoutes()
  .filter((r) => r.meta.perm && !r.path.includes(':'))
  .map((r) => ({ path: r.path, perm: r.meta.perm! }));

describe('decide: every role x every guarded page (from the permission table)', () => {
  it.each(ROLE_KEYS)('%s: lands on its home, opens what it holds, is refused the rest', (role) => {
    const session = full(role);
    const home = homeFor({ roleKey: role });
    expect(decide(at('/sign-in'), session)).toBe(home);
    expect(decide(at('/'), session)).toBe(home);
    expect(decide(at(home), session)).toBe(true);
    for (const { path, perm } of guarded) {
      expect([path, decide(at(path), session)]).toEqual([
        path,
        roleHolds(role, perm) ? true : '/no-access',
      ]);
    }
  });

  it('there are guarded pages for every section of the nav', () => {
    expect(guarded.map((g) => g.path)).toEqual(
      expect.arrayContaining([
        '/today',
        '/contacts',
        '/pipeline',
        '/tickets',
        '/segments',
        '/admin/accounts',
        '/admin/security',
        '/admin/audit',
      ]),
    );
  });

  it('detail pages carry their list permission', () => {
    expect(decide(at('/deals/d1'), full('MARKETING'))).toBe('/no-access');
    expect(decide(at('/deals/d1'), full('SALES_REP'))).toBe(true);
    expect(decide(at('/tickets/t1'), full('SALES_MANAGER'))).toBe('/no-access');
  });
});

describe('decide: sign-in stages and public pages', () => {
  it('signed out: sign-in opens, a guarded page goes to sign-in keeping the path', () => {
    expect(decide(at('/sign-in'), signedOut)).toBe(true);
    expect(decide(at('/contacts'), signedOut)).toEqual({
      path: '/sign-in',
      query: { next: '/contacts' },
    });
    expect(decide(at('/'), signedOut)).toEqual({ path: '/sign-in', query: undefined });
    expect(decide(at('/sign-in/code'), signedOut)).toEqual({ path: '/sign-in', query: undefined });
  });

  it.each([
    ['PASSWORD_CHANGE', '/sign-in/new-password'],
    ['TOTP_ENROLMENT', '/sign-in/enrol'],
    ['TOTP_CHALLENGE', '/sign-in/code'],
  ] as const)('stage %s is held on %s', (s, path) => {
    expect(decide(at(path), stage(s))).toBe(true);
    expect(decide(at('/sign-in'), stage(s))).toEqual({ path, query: undefined });
    expect(decide(at('/admin/accounts'), stage(s))).toEqual({
      path,
      query: { next: '/admin/accounts' },
    });
  });

  it('honours a local return path only', () => {
    expect(decide(at('/sign-in?next=/contacts'), full('SALES_REP'))).toBe('/contacts');
    for (const next of ['https://evil.example', '//evil.example', '/sign-in/code', '/']) {
      expect(decide(at(`/sign-in?next=${encodeURIComponent(next)}`), full('SALES_REP'))).toBe(
        '/today',
      );
    }
  });

  it('public pages pass in every state; FULL without a user is signed out', () => {
    for (const s of [signedOut, stage('TOTP_CHALLENGE'), full('VIEWER')]) {
      expect(decide(at('/csat/abc'), s)).toBe(true);
      expect(decide(at('/no-such-page'), s)).toBe(true);
    }
    expect(decide(at('/contacts'), { stage: 'FULL', me: null })).toEqual({
      path: '/sign-in',
      query: { next: '/contacts' },
    });
  });

  it('an unknown address is public and asks for the shell (drawn only with a session)', () => {
    const notFound = router.resolve('/no-such-page');
    expect(notFound.meta).toMatchObject({ public: true, layout: 'app', title: 'Page not found' });
  });
});
