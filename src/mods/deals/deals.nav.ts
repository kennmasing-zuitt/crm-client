import type { NavEntry } from '@/lib/registry/types';

export const dealsNav: NavEntry[] = [
  { to: '/pipeline', label: 'Pipeline', perm: 'deals:read', section: 'sales' },
];
