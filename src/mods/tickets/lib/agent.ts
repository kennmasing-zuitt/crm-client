import type { PermissionKey } from '@/lib/authz/table';

/**
 * A queue agent replies to tickets but does not assign them (DECISIONS 20: derived from the
 * permission table, no RoleDef field). Agents get the queue's "Mine" view, open on it, and see
 * the Tickets nav count of their own open work.
 */
export const isQueueAgent = (can: (key: PermissionKey) => boolean): boolean =>
  can('tickets:write') && !can('tickets:assign');
