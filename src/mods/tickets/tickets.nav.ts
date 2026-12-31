import type { NavEntry } from '@/lib/registry/types';

export const ticketsNav: NavEntry[] = [
  { to: '/tickets', label: 'Tickets', perm: 'tickets:read', section: 'service' },
  {
    to: '/admin/routing',
    label: 'Routing',
    perm: 'tickets:configure',
    section: 'admin',
  },
];
