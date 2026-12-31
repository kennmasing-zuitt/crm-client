import type { NavEntry } from '@/lib/registry/types';

export const authNav: NavEntry[] = [
  {
    to: '/admin/security',
    label: 'Security',
    perm: 'security:manage',
    section: 'admin',
  },
];
