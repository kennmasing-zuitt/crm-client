import { Building2 } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const companiesNav: NavEntry[] = [
  {
    to: '/companies',
    label: 'Companies',
    icon: Building2,
    perm: 'companies:read',
    section: 'customers',
  },
];
