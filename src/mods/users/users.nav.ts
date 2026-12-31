import { UserCog } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/routing/nav';

export const usersNav: NavEntry[] = [
  { to: '/admin/accounts', label: 'Accounts', icon: UserCog, perm: 'users:read' },
];
