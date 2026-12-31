import { ShieldCheck } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const authNav: NavEntry[] = [
  {
    to: '/admin/security',
    label: 'Security',
    icon: ShieldCheck,
    perm: 'security:manage',
    section: 'admin',
  },
];
