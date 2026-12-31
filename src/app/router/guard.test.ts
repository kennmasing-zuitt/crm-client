import { describe, expect, it } from 'vitest';

import type { AuthState, Me } from '@/mods/auth/session';

import { decide, type Target } from './guard';

function target(fullPath: string, meta: Target['meta'] = {}, perms: Target['perms'] = []): Target {
  const [path = '', search = ''] = fullPath.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));
  return { path, fullPath, query, meta, perms };
}
function full(roleKey: Me['roleKey'], permissions: string[]): AuthState {
  const name = {
    given: 'Maria',
    middle: null,
    family: 'Santos',
    suffix: null,
    display: 'Maria Santos',
  };
  return {
    stage: 'FULL',
    me: {
      id: 'u1',
      email: 'sales-rep@crm.local',
      name,
      roleKey,
      roleLabel: 'Sales Rep',
      permissions,
      lastSignInAt: null,
    },
  };
}
const signedOut: AuthState = { stage: null, me: null };
const at = (stage: AuthState['stage']): AuthState => ({ stage, me: null });
const rep = full('SALES_REP', []);

const signIn = target('/sign-in', { stage: 'SIGNED_OUT' });
const codeStep = target('/sign-in/code', { stage: 'TOTP_CHALLENGE' });
const accounts = target('/admin/accounts', {}, ['users:read']);
const pipeline = target('/pipeline', { ownHome: true });

describe('decide (router guard)', () => {
  it('signed out: sign-in opens, a protected page goes to sign-in with a return path', () => {
    expect(decide(signIn, signedOut)).toBe(true);
    expect(decide(accounts, signedOut)).toEqual({
      path: '/sign-in',
      query: { next: '/admin/accounts' },
    });
    expect(decide(target('/', { home: true }), signedOut)).toEqual({
      path: '/sign-in',
      query: undefined,
    });
  });

  it('signed out: a later step falls back to step 1', () => {
    expect(decide(codeStep, signedOut)).toEqual({ path: '/sign-in', query: undefined });
  });

  it.each([
    ['PASSWORD_CHANGE', '/sign-in/new-password'],
    ['TOTP_ENROLMENT', '/sign-in/enrol'],
    ['TOTP_CHALLENGE', '/sign-in/code'],
  ] as const)('stage %s is held on %s', (stage, path) => {
    expect(decide(target(path, { stage }), at(stage))).toBe(true);
    expect(decide(signIn, at(stage))).toEqual({ path, query: undefined });
    expect(decide(accounts, at(stage))).toEqual({ path, query: { next: '/admin/accounts' } });
  });

  it('keeps the return path while moving between steps', () => {
    const to = target('/sign-in?next=/admin/accounts/a1', { stage: 'SIGNED_OUT' });
    expect(decide(to, at('TOTP_CHALLENGE'))).toEqual({
      path: '/sign-in/code',
      query: { next: '/admin/accounts/a1' },
    });
  });

  it('signed in: sign-in steps and "/" go to the role home', () => {
    expect(decide(signIn, rep)).toBe('/pipeline');
    expect(decide(codeStep, rep)).toBe('/pipeline');
    expect(decide(target('/', { home: true }), rep)).toBe('/pipeline');
    expect(decide(signIn, full('SUPER_ADMIN', []))).toBe('/admin/accounts');
    expect(decide(signIn, full('MARKETING', []))).toBe('/campaigns');
    expect(decide(signIn, full('SUPPORT_AGENT', []))).toBe('/tickets');
    expect(decide(signIn, full('VIEWER', []))).toBe('/overview');
  });

  it('signed in: honours a local return path and nothing else', () => {
    const local = target('/sign-in?next=/account', { stage: 'SIGNED_OUT' });
    expect(decide(local, rep)).toBe('/account');
    for (const next of ['https://evil.example', '//evil.example', '/sign-in/code', '/']) {
      const to = target(`/sign-in?next=${encodeURIComponent(next)}`, { stage: 'SIGNED_OUT' });
      expect(decide(to, rep)).toBe('/pipeline');
    }
  });

  it('signed in: checks the permission of every matched record', () => {
    expect(decide(accounts, rep)).toBe('/no-access');
    expect(decide(accounts, full('SUPPORT_ADMIN', ['users:read']))).toBe(true);
    const audit = target('/admin/audit', {}, ['audit:read-security']);
    expect(decide(audit, full('REGULAR_ADMIN', ['users:read', 'users:manage']))).toBe('/no-access');
    expect(decide(target('/account'), rep)).toBe(true);
  });

  it('signed in: a role home page opens only for the roles it is home for', () => {
    expect(decide(pipeline, rep)).toBe(true);
    expect(decide(pipeline, full('SALES_MANAGER', []))).toBe(true);
    expect(decide(pipeline, full('MARKETING', []))).toBe('/no-access');
    expect(decide(pipeline, full('SUPER_ADMIN', []))).toBe('/no-access');
  });

  it('public routes pass in every state', () => {
    const open = target('/somewhere-else', { public: true });
    expect(decide(open, signedOut)).toBe(true);
    expect(decide(open, at('TOTP_CHALLENGE'))).toBe(true);
    expect(decide(open, rep)).toBe(true);
  });

  it('treats FULL without a user as signed out', () => {
    expect(decide(accounts, { stage: 'FULL', me: null })).toEqual({
      path: '/sign-in',
      query: { next: '/admin/accounts' },
    });
  });
});
