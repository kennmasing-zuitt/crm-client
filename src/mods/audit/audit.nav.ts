import { ScrollText } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const auditNav: NavEntry[] = [
  { to: '/admin/audit', label: 'Audit', icon: ScrollText, perm: 'audit:read', section: 'admin' },
];
