import { UserCog } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const usersNav: NavEntry[] = [
  { to: '/admin/accounts', label: 'Accounts', icon: UserCog, perm: 'users:read', section: 'admin' },
];
