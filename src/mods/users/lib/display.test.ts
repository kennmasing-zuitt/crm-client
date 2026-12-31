import { describe, expect, it } from 'vitest';

import { statusBadge } from './display';

describe('statusBadge', () => {
  const later = new Date(Date.now() + 60000).toISOString();
  const earlier = new Date(Date.now() - 60000).toISOString();

  it('Disabled wins over Locked; a lock that has passed is Active', () => {
    expect(statusBadge({ status: 'DISABLED', lockedUntil: later }).label).toBe('Disabled');
    expect(statusBadge({ status: 'ACTIVE', lockedUntil: later })).toEqual({
      tone: 'danger',
      label: 'Locked',
    });
    expect(statusBadge({ status: 'ACTIVE', lockedUntil: earlier }).label).toBe('Active');
    expect(statusBadge({ status: 'ACTIVE', lockedUntil: null }).label).toBe('Active');
  });
});
