import type { Account } from '../users.api';

export const isLocked = (account: Pick<Account, 'lockedUntil'>, now = Date.now()) =>
  account.lockedUntil != null && Date.parse(account.lockedUntil) > now;

export interface StatusBadge {
  tone: 'success' | 'danger' | 'closed';
  label: string;
}

export function statusBadge(account: Pick<Account, 'status' | 'lockedUntil'>): StatusBadge {
  if (account.status === 'DISABLED') return { tone: 'closed', label: 'Disabled' };
  if (isLocked(account)) return { tone: 'danger', label: 'Locked' };
  return { tone: 'success', label: 'Active' };
}

/** Same numbers as the server's account limits. */
export const LIMITS = {
  email: 254,
  name: 60,
  suffix: 10,
  reason: 200,
  team: 40,
  search: 100,
};
