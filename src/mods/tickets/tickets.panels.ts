import TicketsPanel from './components/TicketsPanel.vue';

import type { PanelEntry } from '@/lib/registry/types';

export const ticketsPanels: PanelEntry[] = [
  {
    id: 'tickets',
    title: 'Tickets',
    types: ['CONTACT', 'COMPANY'],
    requires: 'tickets:read',
    order: 30,
    area: 'side',
    component: TicketsPanel,
  },
];
