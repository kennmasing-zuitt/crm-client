import DealsPanel from './components/DealsPanel.vue';

import type { PanelEntry } from '@/lib/registry/types';

export const dealsPanels: PanelEntry[] = [
  {
    id: 'deals',
    title: 'Deals',
    types: ['CONTACT', 'COMPANY'],
    requires: 'deals:read',
    order: 20,
    area: 'side',
    component: DealsPanel,
  },
];
