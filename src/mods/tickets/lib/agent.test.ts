import { describe, expect, it } from 'vitest';

import { roleHolds, ROLE_KEYS, type RoleKey } from '@/lib/authz/table';

import { isQueueAgent } from './agent';

// DECISIONS 20: "Mine" (and the Tickets nav count) for whoever can reply but cannot assign,
// read from the permission table, so a new role follows its permissions with no extra field.
describe('isQueueAgent (permission table)', () => {
  it('holds exactly for the roles with tickets:write and without tickets:assign', () => {
    const agents = ROLE_KEYS.filter((roleKey: RoleKey) =>
      isQueueAgent((key) => roleHolds(roleKey, key)),
    );
    expect(agents).toEqual(['SUPPORT_AGENT']);
  });

  it('reads the two keys, not a role name', () => {
    expect(isQueueAgent((key) => key === 'tickets:write')).toBe(true);
    expect(isQueueAgent(() => true)).toBe(false);
    expect(isQueueAgent(() => false)).toBe(false);
  });
});
