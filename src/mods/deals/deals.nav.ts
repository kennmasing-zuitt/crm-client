import { Kanban } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const dealsNav: NavEntry[] = [
  { to: '/pipeline', label: 'Pipeline', icon: Kanban, perm: 'deals:read', section: 'sales' },
];
