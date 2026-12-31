import { describe, expect, it } from 'vitest';

import { emptyFilter, isFiltered, toAuditFilter } from './filters';
import { actionLabel, targetText } from './labels';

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
