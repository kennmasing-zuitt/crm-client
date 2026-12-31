import type { NavEntry } from '@/lib/registry/types';

export const usersNav: NavEntry[] = [
  { to: '/admin/accounts', label: 'Accounts', perm: 'users:read', section: 'admin' },
];
