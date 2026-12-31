import { LifeBuoy, Shuffle } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const ticketsNav: NavEntry[] = [
  { to: '/tickets', label: 'Tickets', icon: LifeBuoy, perm: 'tickets:read', section: 'service' },
  {
    to: '/admin/routing',
    label: 'Routing',
    icon: Shuffle,
    perm: 'tickets:configure',
    section: 'admin',
  },
];
