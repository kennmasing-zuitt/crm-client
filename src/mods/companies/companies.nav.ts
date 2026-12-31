import type { NavEntry } from '@/lib/registry/types';

export const companiesNav: NavEntry[] = [
  {
    to: '/companies',
    label: 'Companies',
    perm: 'companies:read',
    section: 'customers',
  },
];
