import type { NavEntry } from '@/lib/registry/types';

import { isQueueAgent } from './lib/agent';
import { countMyOpenTickets } from './tickets.api';

export const ticketsNav: NavEntry[] = [
  {
    to: '/tickets',
    label: 'Tickets',
    perm: 'tickets:read',
    section: 'service',
    count: (can) => (isQueueAgent(can) ? countMyOpenTickets() : Promise.resolve(null)),
  },
  {
    to: '/admin/routing',
    label: 'Routing',
    perm: 'tickets:configure',
    section: 'admin',
  },
];
