import type { NavEntry } from '@/lib/registry/types';

export const segmentsNav: NavEntry[] = [
  {
    to: '/segments',
    label: 'Segments',
    perm: 'segments:read',
    section: 'marketing',
  },
];
