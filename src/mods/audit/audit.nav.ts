import { History, ScrollText } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/routing/nav';

export const auditNav: NavEntry[] = [
  { to: '/admin/audit', label: 'Audit', icon: ScrollText, perm: 'audit:read-security' },
  { to: '/account/activity', label: 'Activity', icon: History },
];
