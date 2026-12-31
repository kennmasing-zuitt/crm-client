import { describe, expect, it } from 'vitest';

import { emptyFilter, isFiltered, toAuditFilter } from './filters';
import { ACTION_LABEL, actionLabel, targetText } from './labels';

// Every audit action the server writes: the list in crm-server
// src/mods/audit/tests/actions.test.ts (a scan of the server's product code). Keep them equal.
const SERVER_ACTIONS = [
  'auth.lockout',
  'auth.password-change',
  'auth.sign-in',
  'auth.sign-out',
  'auth.sign-out-everywhere',
  'auth.totp',
  'auth.totp-enrol',
  'security.denied-permission',
  'security.denied-rank',
  'security.denied-scope',
  'security.settings-update',
  'users.change-role',
  'users.create',
  'users.reset-totp',
  'users.set-status',
  'users.temp-password',
  'users.unlock',
  'users.update',
  'users.view',
];

describe('toAuditFilter', () => {
  it('an empty form is an empty filter', () => {
    expect(toAuditFilter(emptyFilter())).toEqual({});
    expect(isFiltered(emptyFilter())).toBe(false);
  });

  it('a date range covers whole Manila days: from 00:00 to 23:59:59.999 (+08:00)', () => {
    const filter = toAuditFilter({ ...emptyFilter(), from: '2026-11-17', to: '2026-11-17' });
    expect(filter).toEqual({
      from: '2026-11-16T16:00:00.000Z',
      to: '2026-11-17T15:59:59.999Z',
    });
  });

  it('carries category, actor and outcome and ignores a half-typed date', () => {
    const form = { ...emptyFilter(), from: '2026-1', category: 'AUTH', actorId: 'a1' } as const;
    expect(toAuditFilter({ ...form, outcome: 'DENIED' })).toEqual({
      category: 'AUTH',
      actorId: 'a1',
      outcome: 'DENIED',
    });
    expect(isFiltered(form)).toBe(true);
  });
});

describe('labels', () => {
  it('has one short sentence-case label for every action the server writes, and no other', () => {
    expect(Object.keys(ACTION_LABEL).sort()).toEqual(SERVER_ACTIONS);
    for (const action of SERVER_ACTIONS) {
      const label = actionLabel(action);
      expect(label, action).not.toBe(action);
      expect(label, action).toMatch(/^[A-Z][a-z]*(?:[ :-]+[a-z]+)*$/);
      expect(label.length, action).toBeLessThanOrEqual(28);
    }
    expect(new Set(Object.values(ACTION_LABEL)).size).toBe(SERVER_ACTIONS.length);
  });

  it('names a known action and shows an unknown one as recorded', () => {
    expect(actionLabel('users.reset-totp')).toBe('Authenticator reset');
    expect(actionLabel('deals.move')).toBe('deals.move');
  });

  it('describes the target from what the event carries', () => {
    expect(targetText({ targetType: 'USER', targetLabel: 'Antonio Bautista' })).toBe(
      'Account · Antonio Bautista',
    );
    expect(targetText({ targetType: 'USER' })).toBe('Account');
    expect(targetText({ targetType: 'DEAL', targetLabel: 'Renewal' })).toBe('DEAL · Renewal');
    expect(targetText({})).toBe('');
  });
});
