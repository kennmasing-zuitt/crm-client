import { Megaphone } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const campaignsNav: NavEntry[] = [
  {
    to: '/campaigns',
    label: 'Campaigns',
    icon: Megaphone,
    perm: 'campaigns:read',
    section: 'marketing',
  },
];
