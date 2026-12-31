import type { NavEntry } from '@/lib/registry/types';

export const campaignsNav: NavEntry[] = [
  {
    to: '/campaigns',
    label: 'Campaigns',
    perm: 'campaigns:read',
    section: 'marketing',
  },
];
