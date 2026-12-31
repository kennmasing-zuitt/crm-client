import { ListFilter } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const segmentsNav: NavEntry[] = [
  {
    to: '/segments',
    label: 'Segments',
    icon: ListFilter,
    perm: 'segments:read',
    section: 'marketing',
  },
];
